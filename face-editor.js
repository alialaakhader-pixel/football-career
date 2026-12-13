/* ============================================================
   face-editor.js — محرّر وجه مفصّل لشخصية المستخدم (EL6)
   ------------------------------------------------------------
   آلية التشويه (آمنة على الأنيميشن والأداء):
   - النماذج (rp: عظمة Head_## + Object_8 Body/Object_12 Hair،
     وCasual_Male: عظمة Head + خامات Skin/Hair) بلا morph targets،
     وكليبات rp quaternion فقط وHead.scale محذوفة من كليبات Casual،
     لذا قياس عظمة الرأس غير المنتظم آمن ولا يُسقط الشخصية.
   - الوجه = أجزاء low-poly مدمجة (merged geometry لكل خامة،
     ~7 draw calls) تُعلَّق بعظمة Head كالشعر في g3d.attachHair،
     فتتبع كل كليب بصلابة. تُقاس حدود الرأس فعليًا من رؤوس
     skinned الموزونة لعظمة Head، فتتكيّف مع أي نموذج/مقياس.
   - عرض الوجه/الجبهة/الذقن يحرّك أيضًا مقياس عظمة Head قليلًا
     (تشويه حقيقي لهندسة الرأس الأصلية) فوق الأجزاء المضافة
     (أنف/عيون/حواجب/شفاه/أذنين/خدود/فك/لحية/شعر).
   الحفظ: AVATAR.face داخل legend_av_v1 نفسه، ترحيل آمن.
   API: window.FACE_EDITOR = {open, close, params, applyTo, reset,
        cardPortraitHTML, faceSVG, save}
   ============================================================ */
(function(){
'use strict';
var W=(typeof window!=='undefined')?window:globalThis;
var AVK='legend_av_v1';
function clamp(v,a,b){v=+v;if(!isFinite(v))return a>0?a:0;return Math.max(a,Math.min(b,v))}
function isHex(s){return typeof s==='string'&&/^#[0-9a-fA-F]{6}$/.test(s)}
function shade(hex,f){if(!isHex(hex))hex='#888888';var n=parseInt(hex.slice(1),16);
 var r=Math.min(255,Math.round((n>>16)*f)),g=Math.min(255,Math.round(((n>>8)&255)*f)),b=Math.min(255,Math.round((n&255)*f));
 return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}
function mixHex(a,b,t){if(!isHex(a))a='#888888';if(!isHex(b))b='#888888';
 var na=parseInt(a.slice(1),16),nb=parseInt(b.slice(1),16),o=0;
 for(var i=0;i<3;i++){var sh=16-i*8;var va=(na>>sh)&255,vb=(nb>>sh)&255;o|=(Math.round(va+(vb-va)*t)<<sh)}
 return '#'+((1<<24)+o).toString(16).slice(1)}

/* ---------- البارامترات ---------- */
var SLIDER_KEYS=['jaw','noseLen','noseWid','noseHgt','faceWid','forehead','chin','cheek',
 'eyeSize','eyeGap','browThick','browHgt','browTilt','mouthWid','lipFull','earSize','earOut',
 'hairLen','hairVol','beardLen'];
var DEFAULT_FACE={jaw:0,noseLen:0,noseWid:0,noseHgt:0,faceWid:0,forehead:0,chin:0,cheek:0,
 eyeSize:0,eyeGap:0,browThick:0,browHgt:0,browTilt:0,mouthWid:0,lipFull:0,earSize:0,earOut:0,
 hairLen:0,hairVol:0,beardLen:0,hairCut:0,beardStyle:0,eyeColor:'#3a2415',beardColor:''};
var HAIR_CUTS=[ /* 0-11 نفس معنى HAIR_STYLES في g3d، 12+ إضافات */
 ['classic','كلاسيك'],['fade','فيد'],['bald','حليق'],['afro','أفرو'],['mohawk','موهوك'],
 ['long','طويل'],['curly','مجعّد'],['ponytail','ذيل حصان'],['bun','كعكة'],['sideShave','حلاقة جانبية'],
 ['spiky','شائك'],['dreads','ضفائر طويلة'],['buzz','قصير جدًا'],['quiff','كويف'],['sidePart','فرق جانبي'],
 ['fringe','غرّة'],['mullet','موليت'],['slicked','مدهون للخلف'],['wavy','مموّج'],['bowl','قصّة وعاء'],
 ['flatTop','مسطّح'],['undercut','أندركت'],['longCurly','طويل مجعّد'],['cornrows','ضفائر مشدودة'],['messy','فوضوي']];
var BEARDS=[['none','بدون'],['full','كاملة'],['boxed','قصيرة محددة'],['goatee','لحية ذقن'],
 ['mustache','شارب فقط'],['strap','خط الفك'],['long','طويلة'],['stubble','خفيفة']];
var EYE_COLORS=[['#3a2415','بني غامق'],['#6b4423','بني'],['#9a6b2f','عسلي'],['#3f7a4a','أخضر'],
 ['#3a6ea8','أزرق'],['#2a9a8a','فيروزي'],['#7a8288','رمادي'],['#14100c','أسود']];
var SKINS=['#f6d7b8','#f0b08c','#e3a67c','#d2a679','#c68642','#a0693a','#7a4a2a','#4a2c1a'];
var HAIR_COLORS=['#151515','#1c120c','#2e2118','#6b4629','#8a4b1f','#c79a42','#d8c58a','#a8342a','#6b6b6b','#2456c8','#c82e7a'];
var SLIDERS=[ /* [section, key, label] */
 ['الوجه','faceWid','عرض الوجه'],['الوجه','jaw','عرض الفك'],['الوجه','forehead','الجبهة'],
 ['الوجه','cheek','الخدود'],['الوجه','chin','الذقن'],
 ['الأنف','noseLen','طول الأنف'],['الأنف','noseWid','عرض الأنف'],['الأنف','noseHgt','بروز الأنف'],
 ['العيون والحواجب','eyeSize','حجم العيون'],['العيون والحواجب','eyeGap','مسافة العيون'],
 ['العيون والحواجب','browThick','سماكة الحواجب'],['العيون والحواجب','browHgt','ارتفاع الحواجب'],
 ['العيون والحواجب','browTilt','ميل الحواجب'],
 ['الفم والأذنين','mouthWid','عرض الفم'],['الفم والأذنين','lipFull','امتلاء الشفاه'],
 ['الفم والأذنين','earSize','حجم الأذنين'],['الفم والأذنين','earOut','بروز الأذنين'],
 ['الشعر واللحية','hairLen','طول الشعر'],['الشعر واللحية','hairVol','حجم الشعر'],
 ['الشعر واللحية','beardLen','طول اللحية']];

function sanitizeFace(raw,av){
 var p={},src=(raw&&typeof raw==='object')?raw:{};
 SLIDER_KEYS.forEach(function(k){p[k]=clamp(src[k]==null?0:src[k],-1,1)});
 /* ترحيل: غياب hairCut يرث av.style (0-6)، وغياب beardStyle يرث av.beard */
 p.hairCut=src.hairCut==null?clamp(av&&av.style!=null?av.style:0,0,HAIR_CUTS.length-1)
   :clamp(Math.round(src.hairCut),0,HAIR_CUTS.length-1);
 p.beardStyle=src.beardStyle==null?(av&&av.beard?1:0)
   :clamp(Math.round(src.beardStyle),0,BEARDS.length-1);
 p.eyeColor=isHex(src.eyeColor)?src.eyeColor:DEFAULT_FACE.eyeColor;
 p.beardColor=isHex(src.beardColor)?src.beardColor:'';
 return p;
}

/* ---------- هندسة الوجه (نقية، قابلة للاختبار) ----------
   إحداثيات مؤلّفة بالمتر: الأصل = مركز حدود الشعر (كما hairParts
   في g3d: ‏(0,1.672,.008)‎)، الأمام +Z. المعالم: تاج ‎.11، حاجب
   ‎-.042، عين ‎-.06، طرف أنف ‎-.108، فم ‎-.148، ذقن ‎-.19.
   الجزء: [kind,mat,x,y,z,sx,sy,sz,rx,ry,rz] والمقياس = أنصاف أبعاد. */
function hairPartsFor(cut,len,vol){
 var P=[],lenF=1+.45*len,volF=1+.22*vol;
 var cap=function(x,y,z,sx,sy,sz,rx){P.push(['cap','hair',x||0,y==null?.028:y,z==null?-.014:z,sx||.104,sy||.116,sz||.112,rx==null?-.2:rx,0,0])};
 var ball=function(x,y,z,sx,sy,sz){P.push(['ball','hair',x,y,z,sx,sy,sz,0,0,0])};
 var curl=function(x,y,z,s){P.push(['curl','hair',x,y,z,s,s,s,0,0,0])};
 var box=function(x,y,z,sx,sy,sz,rx,rz){P.push(['box','hair',x,y,z,sx,sy,sz,rx||0,0,rz||0])};
 var tail=function(x,y,z,r,l,rx,rz){P.push(['tail','hair',x,y,z,r,l,r,rx||0,0,rz||0])};
 switch(cut){
  case 0: cap(); break;
  case 1: cap(0,.04,-.014,.1,.098,.108,-.2); ball(0,.085,-.01,.088,.05,.095); break;
  case 2: break;
  case 3: cap(0,.055,-.01,.146,.14,.146,-.1); break;
  case 4: box(0,.132,-.005,.024,.108,.1,-.08); box(0,.112,.075,.022,.075,.04,-.35); box(0,.106,-.085,.022,.068,.04,.3); break;
  case 5: cap(); ball(0,-.105,-.088,.086,.19,.046);
    tail(-.098,-.07,-.02,.028,.15); tail(.098,-.07,-.02,.028,.15); break;
  case 6: cap(0,.022,-.01,.104,.11,.11);
    for(var i=0;i<7;i++){var a=i/7*Math.PI*2;curl(Math.cos(a)*.082,.098+(i%2)*.018,Math.sin(a)*.082-.01,.04)}
    curl(0,.138,-.01,.045); break;
  case 7: cap(); ball(0,.082,-.102,.042,.042,.042); tail(0,-.068,-.148,.04,.17,.42); break;
  case 8: cap(); ball(0,.145,-.055,.05,.05,.05); break;
  case 9: cap(.05,.03,-.01,.076,.112,.11,-.18); ball(.068,.082,.01,.064,.055,.1); break;
  case 10: cap(0,.012,-.01,.104,.1,.11);
    [[-.05,.02],[0,.045],[.05,.02],[-.025,-.05],[.025,-.05]].forEach(function(q){
      P.push(['cone','hair',q[0],.112,q[1],.04,.056,.04,q[1]>0?-.22:.18,0,q[0]*2.4])}); break;
  case 11: cap(0,.032,-.01,.108,.115,.114);
    for(var j=0;j<7;j++){var a2=Math.PI*j/6;
      tail(Math.cos(a2)*.102,-.115,-Math.sin(a2)*.102-.01,.021,.155,-Math.sin(a2)*.18,-Math.cos(a2)*.18)} break;
  case 12: cap(0,.048,-.012,.1,.1,.108,-.22); break;
  case 13: cap(0,.03,-.02,.102,.11,.11,-.24); ball(0,.108,.034,.078,.042,.064);
    P.push(['ball','hair',0,.1,.07,.078,.04,.045,-.5,0,0]); break;
  case 14: cap(.014,.03,-.014,.102,.114,.112,-.2); ball(-.045,.1,.02,.06,.045,.09);
    P.push(['ball','hair',.05,.095,.03,.062,.042,.085,0,0,-.25]); break;
  case 15: cap(); P.push(['ball','hair',0,.038,.082,.09,.05,.034,-.25,0,0]); break;
  case 16: cap(0,.035,-.01,.102,.108,.11,-.2); ball(0,-.09,-.09,.084,.17,.045);
    tail(-.095,-.05,-.05,.024,.11); tail(.095,-.05,-.05,.024,.11); break;
  case 17: cap(0,.032,-.032,.1,.102,.112,-.34); ball(0,-.02,-.1,.082,.09,.04); break;
  case 18: cap(0,.028,-.014,.106,.114,.112,-.2);
    for(var w2=0;w2<5;w2++)ball(-.07+w2*.035,.105+((w2%2)*.016),.045-Math.abs(w2-2)*.012,.034,.03,.04); break;
  case 19: cap(0,.002,-.008,.112,.126,.116,-.12);
    P.push(['ball','hair',0,.02,.088,.092,.042,.03,-.15,0,0]); break;
  case 20: cap(0,.02,-.012,.1,.1,.108,-.18); box(0,.122,-.008,.086,.04,.096,-.06); break;
  case 21: cap(0,.058,-.012,.096,.092,.106,-.2); ball(0,.112,-.005,.088,.05,.098);
    ball(-.092,.01,-.01,.018,.055,.085); ball(.092,.01,-.01,.018,.055,.085); break;
  case 22: cap(0,.025,-.012,.106,.112,.112,-.18);
    for(var c2=0;c2<8;c2++){var a3=c2/8*Math.PI*2;curl(Math.cos(a3)*.085,.1+(c2%2)*.02,Math.sin(a3)*.085-.012,.042)}
    [-1,1].forEach(function(s){for(var k=0;k<3;k++)curl(s*.1,-.03-k*.07,-.02,.04)});
    ball(0,-.1,-.09,.085,.16,.045); break;
  case 23: cap(0,.045,-.012,.1,.102,.11,-.22);
    for(var r2=0;r2<5;r2++)box(-.064+r2*.032,.128-Math.abs(r2-2)*.014,-.012,.011,.016,.095,-.12); break;
  case 24: cap(0,.02,-.012,.104,.108,.112,-.18);
    [[-.06,.05,.3],[.02,.07,-.2],[.07,.02,.45],[-.02,-.05,-.35],[.05,-.06,.2]].forEach(function(q){
      P.push(['cone','hair',q[0],.115,q[1],.034,.06,.034,q[1]>0?-.3:.25,0,q[2]])}); break;
  default: cap();
 }
 /* طول/حجم: الأجزاء المتدلية (y<0) تتمدد مع الطول، الكل يتضخم مع الحجم */
 return P.map(function(p){var q=p.slice();
  q[5]*=volF; q[7]*=volF; q[6]*=(1+.16*vol);
  if(q[3]<0){q[3]*=lenF; q[6]*=lenF} else q[6]*=(1+.1*len);
  return q});
}
function beardPartsFor(style,len){
 if(!style)return [];
 var P=[],lenF=1+.5*len,mat=(style===7)?'beardLight':'beard';
 var ball=function(x,y,z,sx,sy,sz){P.push(['ball',mat,x,y,z,sx,sy,sz,0,0,0])};
 var mustache=function(){[-1,1].forEach(function(s){
   P.push(['ball',mat,s*.016,-.135,.068,.017,.0055,.009,0,0,-s*.28])})};
 var full=function(k){ /* k: سماكة/امتلاء */
  ball(0,-.182,.042,.062*k,.056*k,.05*k);
  [-1,1].forEach(function(s){ball(s*.056,-.158,.026,.033*k,.052*k,.042*k);
    ball(s*.042,-.192,.032,.036*k,.04*k,.04*k)});
  ball(0,-.174,.055,.03*k,.018*k,.026*k); mustache(); };
 if(style===1)full(1);
 else if(style===2)full(.82);
 else if(style===7)full(.94);
 else if(style===6){full(1);ball(0,-.225,.04,.05,.075,.042);
   [-1,1].forEach(function(s){ball(s*.052,-.2,.028,.03,.07,.038)})}
 else if(style===3){ball(0,-.19,.048,.035,.047,.04);mustache();
   [-1,1].forEach(function(s){ball(s*.021,-.16,.06,.009,.026,.013)})}
 else if(style===4)mustache();
 else if(style===5){[-1,1].forEach(function(s){ball(s*.062,-.162,.012,.024,.03,.04);
     ball(s*.046,-.19,.028,.028,.02,.034)});ball(0,-.202,.04,.04,.018,.032)}
 /* طول اللحية: ما تحت الشفة يتمدد للأسفل */
 return P.map(function(p){var q=p.slice();
  if(q[3]<-.145){q[3]=-.145+(q[3]+.145)*lenF; q[6]*=lenF} return q});
}
function computeFace(p,av){
 p=sanitizeFace(p,av);
 var skin=isHex(av&&av.skin)?av.skin:'#d2a679';
 var hair=isHex(av&&av.hair)?av.hair:'#1c120c';
 var parts=[];
 var ball=function(mat,x,y,z,sx,sy,sz,rx,rz){parts.push(['ball',mat,x,y,z,sx,sy,sz,rx||0,0,rz||0])};
 var box=function(mat,x,y,z,sx,sy,sz,rx,rz){parts.push(['box',mat,x,y,z,sx,sy,sz,rx||0,0,rz||0])};
 /* جبهة/خدود/فك/ذقن (جلد، ضحلة لتندمج مع سطح الرأس الأصلي) */
 ball('skin',0,-.004+.008*p.forehead,.03+.008*p.forehead,
   .072*(1+.07*p.faceWid),.045*(1+.34*p.forehead),.03+.012*p.forehead);
 [-1,1].forEach(function(s){
  ball('skin',s*.052*(1+.06*p.faceWid),-.096,.036,.027*(1+.3*p.cheek),.022,.013*(1+.45*p.cheek));
  ball('skin',s*.054*(1+.32*p.jaw),-.156,.018,.03,.037,.04);            /* زاوية الفك */
  ball('skin',s*(.094+.015*p.earOut),-.072,-.002,.012,.026*(1+.38*p.earSize),
    .02*(1+.32*p.earSize),0,-s*(.12+.4*p.earOut));                       /* أذن */
 });
 ball('skin',0,-.168,.026,.06*(1+.4*p.jaw),.042,.048);                   /* الفك */
 ball('skin',0,-.19-.013*p.chin,.042+.011*p.chin,.033*(1+.18*p.jaw),
   .026*(1+.34*p.chin),.03);                                             /* الذقن */
 /* الأنف: جسر + طرف + جناحان */
 box('skin',0,-.084-.006*p.noseLen,.076+.009*p.noseHgt,.011*(1+.32*p.noseWid),
   .032*(1+.28*p.noseLen),.014*(1+.55*p.noseHgt),.14);
 ball('skin',0,-.108-.015*p.noseLen,.088+.017*p.noseHgt,.015*(1+.38*p.noseWid),
   .013,.015*(1+.45*p.noseHgt));
 [-1,1].forEach(function(s){ball('skin',s*.016*(1+.42*p.noseWid),
   -.117-.015*p.noseLen,.082+.008*p.noseHgt,.011,.009,.011)});
 /* العيون والحواجب */
 var gap=.034*(1+.32*p.eyeGap),es=1+.38*p.eyeSize;
 [-1,1].forEach(function(s){
  ball('eyeW',s*gap,-.06,.074,.0155*es,.0105*es,.009);
  ball('iris',s*gap,-.06,.082,.0076*es,.0076*es,.0045);
  ball('pupil',s*gap,-.06,.0855,.0036*es,.0036*es,.003);
  box('hair',s*gap,-.041+.013*p.browHgt,.08,.0215,.0046*(1+.65*p.browThick),
    .006,0,s*(.05+.34*p.browTilt));
 });
 /* الشفاه وخط الفم */
 var mw=1+.38*p.mouthWid,lf=p.lipFull;
 ball('lip',0,-.1425,.068,.026*mw,.007*(1+.5*lf),.01*(1+.32*lf));
 ball('lip',0,-.155-.005*lf,.066,.022*mw,.0085*(1+.55*lf),.011*(1+.32*lf));
 box('mouth',0,-.1488,.072,.024*mw,.0017,.004);
 return {
  params:p,
  headScale:[1+.09*p.faceWid+.03*p.jaw, 1+.045*p.forehead+.02*p.chin, 1+.02*p.cheek],
  parts:parts,
  hair:hairPartsFor(p.hairCut,p.hairLen,p.hairVol),
  beard:beardPartsFor(p.beardStyle,p.beardLen),
  colors:{skin:skin,hair:hair,beard:p.beardColor||shade(hair,.82),
   eye:p.eyeColor,lip:mixHex(skin,'#a8503f',.55),mouth:mixHex(skin,'#5a2a20',.7)}
 };
}

/* ---------- الحفظ/الترحيل ---------- */
function storage(){try{return W.localStorage||null}catch(e){return null}}
function readStoredAvatar(){
 var st=storage();if(!st)return null;
 try{var raw=st.getItem(AVK);if(!raw)return null;
  var o=JSON.parse(raw);return (o&&typeof o==='object')?o:null}catch(e){return null}
}
function avatar(){
 if(W.AVATAR&&typeof W.AVATAR==='object')return W.AVATAR;
 var o=readStoredAvatar()||{on:true,skin:'#d2a679',hair:'#1c120c',style:0,h:1,b:.92,num:10,kit:'#26c06a',name:''};
 W.AVATAR=o;return o;
}
function hasSavedFace(){var a=avatar();return !!(a&&a.face&&typeof a.face==='object')}
function params(){var a=avatar();return sanitizeFace(a?a.face:null,a)}
function save(face,colors){
 var a=avatar(),p=sanitizeFace(face,a);
 a.face=p;a.on=true;
 if(colors){if(isHex(colors.skin))a.skin=colors.skin;if(isHex(colors.hair))a.hair=colors.hair}
 if(p.hairCut<=6)a.style=p.hairCut;      /* توافق مع منتقي الشعر القديم */
 a.beard=p.beardStyle>0;                  /* توافق مع لحية g3d القديمة */
 var st=storage();
 try{if(st)st.setItem(AVK,JSON.stringify(a))}catch(e){}
 return p;
}
function reset(){
 var a=avatar();delete a.face;a.beard=false;
 var st=storage();
 try{if(st)st.setItem(AVK,JSON.stringify(a))}catch(e){}
 return params();
}

/* ---------- بناء مشات THREE مدمجة ---------- */
var _baseGeo=null,_baseGeoFor=null;
function baseGeos(THREE){
 if(_baseGeo&&_baseGeoFor===THREE)return _baseGeo;
 var g={
  ball:new THREE.SphereGeometry(1,12,9),
  curl:new THREE.SphereGeometry(1,7,5),
  cap:new THREE.SphereGeometry(1,16,11,0,Math.PI*2,0,1.95),
  box:new THREE.BoxGeometry(2,2,2),
  tail:new THREE.CylinderGeometry(1,.45,2,8,1,true),
  cone:new THREE.ConeGeometry(1,2,8,1,true)
 };
 _baseGeo=g;_baseGeoFor=THREE;return g;
}
function mergedMesh(THREE,parts,matName,material){
 var base=baseGeos(THREE),pos=[],nor=[];
 var m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
 parts.forEach(function(p){
  var g=base[p[0]].clone();
  e.set(p[8],p[9],p[10]);q.setFromEuler(e);
  m.compose(new THREE.Vector3(p[2],p[3],p[4]),q,new THREE.Vector3(p[5],p[6],p[7]));
  g.applyMatrix4(m);
  var ng=g.index?g.toNonIndexed():g;
  var pa=ng.attributes.position.array,na=ng.attributes.normal.array;
  for(var i=0;i<pa.length;i++)pos.push(pa[i]);
  for(var j=0;j<na.length;j++)nor.push(na[j]);
  if(ng!==g&&ng.dispose)ng.dispose();if(g.dispose)g.dispose();
 });
 var geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
 if(geo.computeBoundingSphere)geo.computeBoundingSphere();
 var mesh=new THREE.Mesh(geo,material);
 mesh.name='Face_'+matName;mesh.castShadow=false;mesh.frustumCulled=false;
 mesh.userData.noShadow=true;
 return mesh;
}
function buildFaceGroup(THREE,spec){
 var C=spec.colors;
 var mats={
  skin:new THREE.MeshStandardMaterial({color:C.skin,roughness:.55,metalness:0}),
  hair:new THREE.MeshStandardMaterial({color:C.hair,roughness:.92,metalness:0}),
  beard:new THREE.MeshStandardMaterial({color:C.beard,roughness:.95,metalness:0}),
  beardLight:new THREE.MeshStandardMaterial({color:C.beard,roughness:.95,metalness:0,transparent:true,opacity:.5}),
  eyeW:new THREE.MeshStandardMaterial({color:'#f4f1ea',roughness:.25,metalness:0}),
  iris:new THREE.MeshStandardMaterial({color:C.eye,roughness:.2,metalness:0}),
  pupil:new THREE.MeshStandardMaterial({color:'#0d0b09',roughness:.2,metalness:0}),
  lip:new THREE.MeshStandardMaterial({color:C.lip,roughness:.45,metalness:0}),
  mouth:new THREE.MeshStandardMaterial({color:C.mouth,roughness:.6,metalness:0})
 };
 var byMat={};
 spec.parts.concat(spec.hair,spec.beard).forEach(function(p){
  (byMat[p[1]]=byMat[p[1]]||[]).push(p)});
 var grp=new THREE.Group();grp.name='FaceEditor';
 Object.keys(byMat).forEach(function(k){
  if(byMat[k].length)grp.add(mergedMesh(THREE,byMat[k],k,mats[k]))});
 return grp;
}
function disposeGroup(grp){
 if(!grp||!grp.traverse)return;
 grp.traverse(function(n){
  if(n.geometry&&n.geometry.dispose)n.geometry.dispose();
  if(n.material&&n.material.dispose)n.material.dispose()});
 if(grp.parent&&grp.parent.remove)grp.parent.remove(grp);
}

/* ---------- applyTo: أي رأس/شخصية ---------- */
function findHead(root){
 var head=null;
 if(root&&root.isBone&&/head/i.test(root.name||''))return root;
 if(root&&root.traverse)root.traverse(function(n){
  if(!head&&n.isBone&&/(^|_)Head(_\d+)?$/.test(n.name||''))head=n});
 if(!head&&root&&root.traverse)root.traverse(function(n){
  if(!head&&n.isBone&&/head/i.test(n.name||''))head=n});
 return head;
}
function isHairMesh(n){
 if(!n.isMesh)return false;
 if(/^HairStyle_/.test(n.name||''))return true;
 if(n.name==='Object_12')return true;              /* شعر rp الأصلي */
 var ms=Array.isArray(n.material)?n.material:[n.material];
 return ms.some(function(m){return m&&m.name==='Hair'});
}
function measureHead(root,head,THREE){
 /* حدود الرأس من رؤوس skinned الموزونة لعظمة Head (وزن>.55) */
 var pts=[];
 try{
  root.traverse(function(n){
   if(!n.isSkinnedMesh||!n.skeleton||!n.geometry||isHairMesh(n))return;
   if(/Object_10/.test(n.name||''))return;          /* رموش */
   var bi=n.skeleton.bones.indexOf(head);if(bi<0)return;
   var si=n.geometry.attributes.skinIndex,sw=n.geometry.attributes.skinWeight,
       pa=n.geometry.attributes.position;
   if(!si||!sw||!pa)return;
   if(n.skeleton.update)n.skeleton.update();
   var v=new THREE.Vector3(),step=Math.max(1,Math.floor(pa.count/4000));
   for(var i=0;i<pa.count;i+=step){
    var idx=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)],
        wts=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)],w=0;
    for(var k=0;k<4;k++)if(idx[k]===bi)w+=wts[k];
    if(w>.55&&n.getVertexPosition){
     n.getVertexPosition(i,v);v.applyMatrix4(n.matrixWorld);
     if(isFinite(v.x+v.y+v.z))pts.push([v.x,v.y,v.z])}
   }
  });
 }catch(e){pts=[]}
 if(pts.length<24)return null;
 var pct=function(axis,q){
  var arr=pts.map(function(p){return p[axis]}).sort(function(a,b){return a-b});
  return arr[Math.min(arr.length-1,Math.max(0,Math.floor(q*arr.length)))]};
 var bb={minX:pct(0,.004),maxX:pct(0,.996),minY:pct(1,.03),maxY:pct(1,.997),
         minZ:pct(2,.004),maxZ:pct(2,.996)};
 if(!(bb.maxX>bb.minX&&bb.maxY>bb.minY&&bb.maxZ>bb.minZ))return null;
 return bb;
}
function applyTo(root,THREE,faceOverride){
 try{
  if(!root||!THREE)return false;
  var a=avatar();
  var face=(faceOverride!==undefined)?faceOverride:(a?a.face:null);
  var head=findHead(root);if(!head)return false;
  /* إزالة تطبيق سابق واستعادة الأساس قبل القياس (لا تراكم) */
  var prev=null;
  head.children.slice().forEach(function(c){if(c.name==='FaceEditor')prev=c});
  if(prev)disposeGroup(prev);
  if(head.userData.__faceBaseScale){
   var bs=head.userData.__faceBaseScale;head.scale.set(bs[0],bs[1],bs[2])}
  else head.userData.__faceBaseScale=[head.scale.x,head.scale.y,head.scale.z];
  if(!face){ /* إعادة تعيين: إظهار الشعر الأصلي من جديد */
   root.traverse(function(n){
    if(isHairMesh(n)&&n.userData.__faceHid){n.visible=true;delete n.userData.__faceHid}});
   if(root.updateMatrixWorld)root.updateMatrixWorld(true);
   return true;
  }
  var spec=computeFace(face,a);
  if(root.updateMatrixWorld)root.updateMatrixWorld(true);
  var bb=measureHead(root,head,THREE);
  var origin,scaleV;
  if(bb){
   var sx=(bb.maxX-bb.minX)/.196,sy=(bb.maxY-bb.minY)/.31,sz=(bb.maxZ-bb.minZ)/.21;
   origin=new THREE.Vector3((bb.minX+bb.maxX)/2,bb.maxY-.11*sy,(bb.minZ+bb.maxZ)/2);
   scaleV=new THREE.Vector3(sx*spec.headScale[0],sy*spec.headScale[1],sz*spec.headScale[2]);
  }else{ /* احتياطي: موضع عظمة الرأس + مقياس الجذر (نسب rp) */
   var hp=new THREE.Vector3(),ws=new THREE.Vector3();
   if(head.getWorldPosition)head.getWorldPosition(hp);
   if(root.getWorldScale)root.getWorldScale(ws);else ws.set(1,1,1);
   var u=Math.abs(ws.y)||1;
   origin=new THREE.Vector3(hp.x,hp.y+.17*u,hp.z+.01*u);
   scaleV=new THREE.Vector3(u*spec.headScale[0],u*spec.headScale[1],u*spec.headScale[2]);
  }
  /* تشويه هندسة الرأس الأصلية قليلًا بمقياس العظمة */
  var base=head.userData.__faceBaseScale;
  head.scale.set(base[0]*spec.headScale[0],base[1]*spec.headScale[1],base[2]*spec.headScale[2]);
  if(root.updateMatrixWorld)root.updateMatrixWorld(true);
  /* إخفاء الشعر الأصلي/المرفق (نستبدله بقصّة المحرّر) */
  root.traverse(function(n){
   if(isHairMesh(n)&&n.visible){n.visible=false;n.userData.__faceHid=1}});
  var grp=buildFaceGroup(THREE,spec);
  var rq=new THREE.Quaternion();
  if(root.getWorldQuaternion)root.getWorldQuaternion(rq);
  var desired=new THREE.Matrix4().compose(origin,rq,scaleV);
  new THREE.Matrix4().copy(head.matrixWorld).invert().multiply(desired)
   .decompose(grp.position,grp.quaternion,grp.scale);
  head.add(grp);
  return true;
 }catch(e){try{console.warn('FACE_EDITOR.applyTo',e)}catch(_){}return false}
}

/* ---------- بورتريه SVG لبطاقة اللاعب ---------- */
function faceSVG(face,av,size){
 var a=av||avatar(),p=sanitizeFace(face|| (a?a.face:null),a);
 var skin=isHex(a&&a.skin)?a.skin:'#d2a679',hair=isHex(a&&a.hair)?a.hair:'#1c120c';
 var fw=30*(1+.16*p.faceWid),jw=fw*(.62+.2*p.jaw),chinY=86+4*p.chin;
 var gap=11*(1+.3*p.eyeGap),es=3.4*(1+.38*p.eyeSize);
 var browY=42-3*p.browHgt,tilt=3*p.browTilt,bt=1.6*(1+.65*p.browThick);
 var noseL=13*(1+.3*p.noseLen),noseW=3.4*(1+.4*p.noseWid);
 var mw=9*(1+.38*p.mouthWid),lip=2.2*(1+.55*p.lipFull);
 var ear=4.5*(1+.38*p.earSize),earX=fw+1+3*p.earOut;
 var s=[];
 s.push('<svg viewBox="0 0 100 110" width="'+(size||64)+'" height="'+Math.round((size||64)*1.1)+
   '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="وجه اللاعب">');
 s.push('<ellipse cx="'+(50-earX)+'" cy="56" rx="'+(ear*.55)+'" ry="'+ear+'" fill="'+skin+'"/>');
 s.push('<ellipse cx="'+(50+earX)+'" cy="56" rx="'+(ear*.55)+'" ry="'+ear+'" fill="'+skin+'"/>');
 s.push('<path d="M'+(50-fw)+' 34 Q'+(50-fw)+' 74 '+(50-jw)+' '+(chinY-8)+
   ' Q50 '+chinY+' '+(50+jw)+' '+(chinY-8)+' Q'+(50+fw)+' 74 '+(50+fw)+
   ' 34 Q50 '+(16-4*p.forehead)+' '+(50-fw)+' 34 Z" fill="'+skin+'"/>');
 /* لحية */
 var bc=p.beardColor||shade(hair,.82);
 if(p.beardStyle===1||p.beardStyle===2||p.beardStyle===6||p.beardStyle===7){
  var bl=p.beardStyle===6?14:6+5*p.beardLen,op=p.beardStyle===7?.45:1;
  s.push('<path d="M'+(50-fw*.92)+' 52 Q'+(50-fw*.9)+' '+(chinY+bl*.4)+' 50 '+(chinY+bl)+
   ' Q'+(50+fw*.9)+' '+(chinY+bl*.4)+' '+(50+fw*.92)+' 52 Q'+(50+jw*.8)+' 74 50 74 Q'+
   (50-jw*.8)+' 74 '+(50-fw*.92)+' 52 Z" fill="'+bc+'" opacity="'+op+'"/>');
 }else if(p.beardStyle===3){
  s.push('<ellipse cx="50" cy="'+(chinY-4)+'" rx="9" ry="'+(12+4*p.beardLen)+'" fill="'+bc+'"/>');
 }else if(p.beardStyle===5){
  s.push('<path d="M'+(50-fw*.9)+' 56 Q50 '+(chinY+8)+' '+(50+fw*.9)+
   ' 56 L'+(50+fw*.82)+' 62 Q50 '+(chinY+2)+' '+(50-fw*.82)+' 62 Z" fill="'+bc+'"/>');
 }
 if(p.beardStyle>0) /* شارب */
  s.push('<ellipse cx="50" cy="68.5" rx="'+(mw*.85)+'" ry="2.4" fill="'+bc+'"/>');
 /* أنف/فم/عيون/حواجب */
 s.push('<path d="M50 50 L'+(50-noseW)+' '+(50+noseL)+' Q50 '+(53+noseL)+' '+(50+noseW)+' '+(50+noseL)+
   '" fill="none" stroke="'+shade(skin,.72)+'" stroke-width="1.8" stroke-linecap="round"/>');
 s.push('<ellipse cx="50" cy="72" rx="'+mw+'" ry="'+lip+'" fill="'+mixHex(skin,'#a8503f',.55)+'"/>');
 [-1,1].forEach(function(sd){
  s.push('<ellipse cx="'+(50+sd*gap)+'" cy="50" rx="'+(es*1.5)+'" ry="'+es+'" fill="#f4f1ea"/>');
  s.push('<circle cx="'+(50+sd*gap)+'" cy="50" r="'+(es*.62)+'" fill="'+p.eyeColor+'"/>');
  s.push('<path d="M'+(50+sd*gap-6)+' '+(browY+ (sd<0?tilt:-tilt)*-1)+' L'+(50+sd*gap+6)+' '+
    (browY+(sd<0?-tilt:tilt)*-1)+'" stroke="'+hair+'" stroke-width="'+bt+'" stroke-linecap="round"/>');
 });
 /* شعر */
 var cut=p.hairCut,hv=1+.22*p.hairVol;
 if(cut===3)s.push('<circle cx="50" cy="26" r="'+(34*hv)+'" fill="'+hair+'"/>');
 else if(cut===4)s.push('<rect x="44" y="2" width="12" height="34" rx="5" fill="'+hair+'"/>');
 else if(cut===8||cut===7)s.push('<circle cx="50" cy="10" r="9" fill="'+hair+'"/>'+
   '<path d="M'+(50-fw-2)+' 40 Q50 '+(2-6*p.hairVol)+' '+(50+fw+2)+' 40 L'+(50+fw-4)+' 30 Q50 16 '+(50-fw+4)+' 30 Z" fill="'+hair+'"/>');
 else if(cut===5||cut===16||cut===22)
  s.push('<path d="M'+(50-fw-4)+' '+(92+8*p.hairLen)+' L'+(50-fw-4)+' 34 Q50 2 '+(50+fw+4)+' 34 L'+
   (50+fw+4)+' '+(92+8*p.hairLen)+' L'+(50+fw-6)+' '+(92+8*p.hairLen)+' L'+(50+fw-6)+' 40 Q50 18 '+
   (50-fw+6)+' 40 L'+(50-fw+6)+' '+(92+8*p.hairLen)+' Z" fill="'+hair+'"/>');
 else if(cut!==2)
  s.push('<path d="M'+(50-fw-2)+' '+(cut===19?52:38)+' Q50 '+(0-8*p.hairVol)+' '+(50+fw+2)+' '+
   (cut===19?52:38)+' L'+(50+fw-5)+' 28 Q50 '+(14-4*p.hairLen)+' '+(50-fw+5)+' 28 Z" fill="'+hair+'"/>');
 s.push('</svg>');
 return s.join('');
}
function cardPortraitHTML(card){
 try{
  var a=avatar();
  if(!a||!a.face||!card)return '';
  if(!a.name||!card.name||String(card.name)!==String(a.name))return '';
  return '<span class="fe-card-face" style="position:absolute;inset-inline-end:4px;bottom:4px;'+
   'width:46px;height:51px;pointer-events:none;filter:drop-shadow(0 2px 4px #0008)">'+
   faceSVG(a.face,a,46)+'</span>';
 }catch(e){return ''}
}

/* ============================================================
   واجهة المحرّر + معاينة حية (Three عبر importmap أو G3D.T،
   واحتياطي canvas ثنائي الأبعاد عند غياب WebGL)
   ============================================================ */
var PRESETS=[
 ['افتراضي',{}],
 ['فك قوي',{jaw:.75,faceWid:.3,chin:.4,browTilt:.35,cheek:.3}],
 ['ملامح ناعمة',{jaw:-.55,faceWid:-.25,cheek:.45,eyeSize:.4,lipFull:.4,noseWid:-.3}],
 ['أنف بارز',{noseLen:.7,noseHgt:.75,noseWid:.25,forehead:.3}],
 ['عيون واسعة',{eyeSize:.8,eyeGap:.35,browHgt:.4,browThick:.3}],
 ['وجه طويل',{forehead:.65,chin:.6,faceWid:-.45,jaw:-.2,noseLen:.4}]];
var ui=null; /* {root,canvas,p,skin,hair,three,renderer,scene,cam,headGrp,partsGrp,yaw,pitch,dist,raf,dirty} */

function el(tag,cls,html){var d=document.createElement(tag);if(cls)d.className=cls;
 if(html!=null)d.innerHTML=html;return d}
function injectCSS(){
 if(document.getElementById('fe-css'))return;
 var st=el('style');st.id='fe-css';
 st.textContent=[
 '#feRoot{position:fixed;inset:0;z-index:9999;overflow-y:auto;direction:rtl;',
 'background:linear-gradient(180deg,#050f2a,#0a1e46 55%,#06122e);color:#eaf2ff;',
 'font-family:system-ui,sans-serif;padding:10px 12px 90px;box-sizing:border-box}',
 '#feRoot *{box-sizing:border-box}',
 '#feHead{display:flex;align-items:center;gap:10px;margin:4px 2px 8px}',
 '#feHead h2{margin:0;font-size:22px;color:#fff}',
 '#feHead .sub{color:#9fc4ff;font-size:13px}',
 '#fePvWrap{position:sticky;top:0;z-index:2;border-radius:18px;overflow:hidden;',
 'background:radial-gradient(120% 130% at 50% 18%,#17407e 0%,#0a1e46 55%,#050f2a 100%);',
 'border:1px solid #2f7bff66;box-shadow:0 10px 30px #0009}',
 '#fePv{display:block;width:100%;height:320px;touch-action:none;cursor:grab}',
 '#feHint{position:absolute;bottom:8px;inset-inline:0;text-align:center;color:#bcd7ff;',
 'font-size:12px;pointer-events:none;text-shadow:0 1px 4px #000}',
 '.feCard{background:#0b1c40cc;border:1px solid #2456c855;border-radius:16px;',
 'padding:12px 14px;margin-top:12px}',
 '.feCard h3{margin:0 0 8px;font-size:16px;color:#7fd0ff}',
 '.feRow{display:flex;align-items:center;gap:10px;margin:10px 0}',
 '.feRow label{flex:0 0 104px;font-size:14px;color:#dbeaff}',
 '.feRow output{flex:0 0 38px;text-align:center;font-size:12px;color:#7fd0ff;',
 'background:#06122e;border-radius:8px;padding:3px 0}',
 '#feRoot input[type=range]{flex:1;height:34px;accent-color:#19b6ff;min-width:0}',
 '.feChips{display:flex;flex-wrap:wrap;gap:8px}',
 '.feChip{min-height:46px;padding:10px 14px;border-radius:999px;border:1.5px solid #2f7bff77;',
 'background:#0a1e46;color:#dbeaff;font-size:14px;cursor:pointer}',
 '.feChip.on{background:linear-gradient(135deg,#19b6ff,#2f7bff);color:#fff;border-color:#7fd0ff;',
 'font-weight:800;box-shadow:0 4px 14px #19b6ff55}',
 '.feSwatch{width:48px;height:48px;border-radius:50%;border:2.5px solid #ffffff33;cursor:pointer;padding:0}',
 '.feSwatch.on{border-color:#19b6ff;box-shadow:0 0 0 3px #19b6ff66}',
 '#feBar{position:fixed;bottom:0;inset-inline:0;z-index:3;display:flex;gap:8px;',
 'padding:10px 12px calc(10px + env(safe-area-inset-bottom));',
 'background:linear-gradient(180deg,#050f2a00,#050f2a 35%)}',
 '.feBtn{flex:1;min-height:56px;border-radius:16px;border:1.5px solid #2f7bff88;',
 'background:#0a1e46;color:#eaf2ff;font-size:16px;font-weight:700;cursor:pointer}',
 '.feBtn.primary{background:linear-gradient(135deg,#19b6ff,#2f7bff);color:#fff;border-color:#7fd0ff}',
 '.feBtn:active{transform:scale(.97)}',
 '#feOpenBtn{width:100%;min-height:56px;margin:10px 0;border-radius:16px;border:1.5px solid #7fd0ff;',
 'background:linear-gradient(135deg,#19b6ff,#2f7bff);color:#fff;font-size:17px;font-weight:800;cursor:pointer}'
 ].join('');
 document.head.appendChild(st);
}
function buildUI(){
 injectCSS();
 var root=el('div');root.id='feRoot';root.dir='rtl';root.style.display='none';
 var head=el('div');head.id='feHead';
 head.innerHTML='<div><h2>🎭 محرّر الوجه المفصّل</h2>'+
  '<div class="sub">شكّل وجه لاعبك — ينعكس في المباراة والحياة والمؤتمر والبطاقة</div></div>';
 root.appendChild(head);
 var pvWrap=el('div');pvWrap.id='fePvWrap';pvWrap.style.position='sticky';
 var canvas=el('canvas');canvas.id='fePv';
 var hint=el('div',null,'اسحب للتدوير • قرّب بإصبعين أو عجلة الفأرة');hint.id='feHint';
 pvWrap.appendChild(canvas);pvWrap.appendChild(hint);root.appendChild(pvWrap);

 var presetCard=el('div','feCard','<h3>✨ ملامح جاهزة</h3>');
 var presetChips=el('div','feChips');
 PRESETS.forEach(function(pr,i){
  var b=el('button','feChip',pr[0]);b.dataset.preset=i;presetChips.appendChild(b)});
 presetCard.appendChild(presetChips);root.appendChild(presetCard);

 /* منزلقات مجمّعة بالأقسام */
 var sliderInputs={};
 var sections={};
 SLIDERS.forEach(function(s){
  if(!sections[s[0]]){var c=el('div','feCard','<h3>'+s[0]+'</h3>');
   sections[s[0]]=c;root.appendChild(c)}
  var row=el('div','feRow');
  var lab=el('label',null,s[2]);
  var inp=el('input');inp.type='range';inp.min=-100;inp.max=100;inp.step=1;
  inp.dataset.key=s[1];inp.setAttribute('aria-label',s[2]);
  var out=el('output',null,'0');
  row.appendChild(lab);row.appendChild(inp);row.appendChild(out);
  sections[s[0]].appendChild(row);
  sliderInputs[s[1]]={inp:inp,out:out};
 });

 function chipCard(title,items,attr,swatch){
  var c=el('div','feCard','<h3>'+title+'</h3>');
  var wrap=el('div','feChips');
  items.forEach(function(it,i){
   var b;
   if(swatch){b=el('button','feSwatch');b.style.background=it[0];b.title=it[1]||it[0];
    b.setAttribute('aria-label',it[1]||it[0]);b.dataset[attr]=it[0]}
   else{b=el('button','feChip',it[1]);b.dataset[attr]=i}
   wrap.appendChild(b)});
  c.appendChild(wrap);root.appendChild(c);return wrap;
 }
 var hairWrap=chipCard('💇 قصّة الشعر ('+HAIR_CUTS.length+' قصّة)',HAIR_CUTS,'cut');
 var beardWrap=chipCard('🧔 اللحية والشارب',BEARDS,'beard');
 var eyeWrap=chipCard('👁️ لون العيون',EYE_COLORS,'eye',true);
 var skinWrap=chipCard('🎨 لون البشرة',SKINS.map(function(c){return[c,c]}),'skin',true);
 var hairColWrap=chipCard('🎨 لون الشعر',HAIR_COLORS.map(function(c){return[c,c]}),'haircol',true);

 var bar=el('div');bar.id='feBar';
 var btnSave=el('button','feBtn primary','💾 حفظ الوجه');
 var btnRand=el('button','feBtn','🎲 عشوائي');
 var btnReset=el('button','feBtn','↺ تصفير');
 var btnClose=el('button','feBtn','إغلاق');
 bar.appendChild(btnSave);bar.appendChild(btnRand);
 bar.appendChild(btnReset);bar.appendChild(btnClose);
 root.appendChild(bar);
 document.body.appendChild(root);

 ui={root:root,canvas:canvas,p:params(),skin:avatar().skin,hair:avatar().hair,
  sliderInputs:sliderInputs,hairWrap:hairWrap,beardWrap:beardWrap,eyeWrap:eyeWrap,
  skinWrap:skinWrap,hairColWrap:hairColWrap,yaw:0,pitch:.06,dist:.62,dirty:true,raf:0};

 SLIDER_KEYS.forEach(function(k){
  sliderInputs[k].inp.addEventListener('input',function(e){
   ui.p[k]=clamp(e.target.value/100,-1,1);
   /* كل منزلق له أثر مرئي فورًا: طول اللحية يفعّل لحية، وطول/حجم الشعر يلغي الحلاقة */
   if(k==='beardLen'&&ui.p.beardStyle===0)ui.p.beardStyle=1;
   if((k==='hairLen'||k==='hairVol')&&ui.p.hairCut===2)ui.p.hairCut=0;
   refreshControls();
   sliderInputs[k].out.textContent=e.target.value;markDirty()})});
 presetChips.addEventListener('click',function(e){
  var b=e.target.closest('[data-preset]');if(!b)return;
  var pr=PRESETS[+b.dataset.preset][1];
  SLIDER_KEYS.forEach(function(k){if(k in pr)ui.p[k]=pr[k];
   else if(!/hair|beard/.test(k))ui.p[k]=0});
  refreshControls();markDirty()});
 hairWrap.addEventListener('click',function(e){
  var b=e.target.closest('[data-cut]');if(!b)return;
  ui.p.hairCut=+b.dataset.cut;refreshControls();markDirty()});
 beardWrap.addEventListener('click',function(e){
  var b=e.target.closest('[data-beard]');if(!b)return;
  ui.p.beardStyle=+b.dataset.beard;refreshControls();markDirty()});
 eyeWrap.addEventListener('click',function(e){
  var b=e.target.closest('[data-eye]');if(!b)return;
  ui.p.eyeColor=b.dataset.eye;refreshControls();markDirty()});
 skinWrap.addEventListener('click',function(e){
  var b=e.target.closest('[data-skin]');if(!b)return;
  ui.skin=b.dataset.skin;refreshControls();markDirty()});
 hairColWrap.addEventListener('click',function(e){
  var b=e.target.closest('[data-haircol]');if(!b)return;
  ui.hair=b.dataset.haircol;refreshControls();markDirty()});
 btnSave.addEventListener('click',function(){
  save(ui.p,{skin:ui.skin,hair:ui.hair});
  if(typeof W.toast==='function')W.toast('تم حفظ وجه لاعبك ✔');
  close()});
 btnRand.addEventListener('click',function(){
  var r=function(){return Math.round((Math.random()*1.4-.7)*100)/100};
  ['jaw','noseLen','noseWid','noseHgt','faceWid','forehead','chin','cheek','eyeSize',
   'eyeGap','browThick','browHgt','browTilt','mouthWid','lipFull','earSize','earOut']
   .forEach(function(k){ui.p[k]=r()});
  ui.p.hairCut=Math.floor(Math.random()*HAIR_CUTS.length);
  ui.p.beardStyle=Math.floor(Math.random()*BEARDS.length);
  ui.p.eyeColor=EYE_COLORS[Math.floor(Math.random()*EYE_COLORS.length)][0];
  refreshControls();markDirty()});
 btnReset.addEventListener('click',function(){
  var cut=ui.p.hairCut;ui.p=sanitizeFace(null,avatar());ui.p.hairCut=cut;
  refreshControls();markDirty()});
 btnClose.addEventListener('click',close);
 bindDrag(canvas);
}
function refreshControls(){
 if(!ui)return;
 SLIDER_KEYS.forEach(function(k){
  var v=Math.round(clamp(ui.p[k],-1,1)*100);
  ui.sliderInputs[k].inp.value=v;ui.sliderInputs[k].out.textContent=v});
 var mark=function(wrap,attr,val){
  wrap.querySelectorAll('button').forEach(function(b){
   b.classList.toggle('on',String(b.dataset[attr])===String(val))})};
 mark(ui.hairWrap,'cut',ui.p.hairCut);
 mark(ui.beardWrap,'beard',ui.p.beardStyle);
 mark(ui.eyeWrap,'eye',ui.p.eyeColor);
 mark(ui.skinWrap,'skin',ui.skin);
 mark(ui.hairColWrap,'haircol',ui.hair);
}
function markDirty(){if(ui)ui.dirty=true}
function bindDrag(canvas){
 var pts=new Map(),lastDist=0;
 canvas.addEventListener('pointerdown',function(e){
  canvas.setPointerCapture(e.pointerId);
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY})});
 canvas.addEventListener('pointermove',function(e){
  if(!pts.has(e.pointerId))return;
  var prev=pts.get(e.pointerId);
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===1){
   ui.yaw+=(e.clientX-prev.x)*.01;
   ui.pitch=clamp(ui.pitch+(e.clientY-prev.y)*.008,-.7,.9);
  }else if(pts.size===2){
   var arr=[...pts.values()];
   var d=Math.hypot(arr[0].x-arr[1].x,arr[0].y-arr[1].y);
   if(lastDist)ui.dist=clamp(ui.dist*lastDist/d,.38,1.05);
   lastDist=d;
  }});
 var up=function(e){pts.delete(e.pointerId);if(pts.size<2)lastDist=0};
 canvas.addEventListener('pointerup',up);
 canvas.addEventListener('pointercancel',up);
 canvas.addEventListener('wheel',function(e){e.preventDefault();
  ui.dist=clamp(ui.dist*(e.deltaY>0?1.08:.92),.38,1.05)},{passive:false});
}

/* ---------- معاينة Three ---------- */
function loadThree(cb){
 if(W.G3D&&W.G3D.T)return cb(W.G3D.T);
 try{
  import('three').then(function(m){cb(m)}).catch(function(){cb(null)});
 }catch(e){cb(null)}
}
function buildPreviewHead(THREE){
 /* رأس بدائي متناسق + أجزاء الوجه نفسها المستعملة في اللعبة */
 var grp=new THREE.Group();
 var skullGeo=new THREE.SphereGeometry(1,28,20);
 var pa=skullGeo.attributes.position;
 for(var i=0;i<pa.count;i++){ /* تسطيح مقدمة الوجه */
  var z=pa.getZ(i);if(z>0)pa.setZ(i,Math.pow(z,.72))}
 skullGeo.computeVertexNormals();
 var skinMat=new THREE.MeshStandardMaterial({color:'#d2a679',roughness:.55,metalness:0});
 var skull=new THREE.Mesh(skullGeo,skinMat);
 skull.scale.set(.102,.12,.105);skull.position.set(0,-.005,-.025);
 var lower=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),skinMat);
 lower.scale.set(.082,.072,.084);lower.position.set(0,-.12,-.012);
 var neck=new THREE.Mesh(new THREE.CylinderGeometry(.042,.05,.12,14),skinMat);
 neck.position.set(0,-.245,-.015);
 var kitMat=new THREE.MeshStandardMaterial({color:'#123a7a',roughness:.8,metalness:0});
 var shoulders=new THREE.Mesh(new THREE.SphereGeometry(1,24,14),kitMat);
 shoulders.scale.set(.21,.085,.1);shoulders.position.set(0,-.335,-.01);
 var collar=new THREE.Mesh(new THREE.TorusGeometry(.055,.014,8,24),
  new THREE.MeshStandardMaterial({color:'#19b6ff',roughness:.6,metalness:0}));
 collar.rotation.x=Math.PI/2.3;collar.position.set(0,-.29,-.005);
 grp.add(skull);grp.add(lower);grp.add(neck);grp.add(shoulders);grp.add(collar);
 grp.userData.skinMat=skinMat;grp.userData.kitMat=kitMat;
 return grp;
}
function initPreview(){
 if(ui.renderer||ui.previewFailed)return;
 loadThree(function(THREE){
  if(!THREE){ui.previewFailed=true;return}
  try{
   var renderer=new THREE.WebGLRenderer({canvas:ui.canvas,antialias:true,alpha:true});
   renderer.setPixelRatio(Math.min(W.devicePixelRatio||1,2));
   if(THREE.SRGBColorSpace)renderer.outputColorSpace=THREE.SRGBColorSpace;
   if(THREE.NoToneMapping!==undefined)renderer.toneMapping=THREE.NoToneMapping;
   var scene=new THREE.Scene();
   var cam=new THREE.PerspectiveCamera(32,1,.05,10);
   /* إضاءة متوازنة صادقة لدرجات البشرة: محيطة + مفتاح + ملء */
   scene.add(new THREE.HemisphereLight(0xffffff,0x33415e,.95));
   var key=new THREE.DirectionalLight(0xfff2e0,1.55);key.position.set(.6,.8,1);scene.add(key);
   var fill=new THREE.DirectionalLight(0xcfe4ff,.75);fill.position.set(-.8,.25,.9);scene.add(fill);
   var rim=new THREE.DirectionalLight(0x7fd0ff,.8);rim.position.set(0,.5,-1);scene.add(rim);
   var headGrp=buildPreviewHead(THREE);scene.add(headGrp);
   ui.THREE=THREE;ui.renderer=renderer;ui.scene=scene;ui.cam=cam;
   ui.headGrp=headGrp;ui.dirty=true;
  }catch(e){ui.previewFailed=true}
 });
}
function rebuildPreviewParts(){
 var THREE=ui.THREE;if(!THREE)return;
 var spec=computeFace(ui.p,{skin:ui.skin,hair:ui.hair});
 if(ui.partsGrp){disposeGroup(ui.partsGrp);ui.partsGrp=null}
 ui.partsGrp=buildFaceGroup(THREE,spec);
 ui.headGrp.add(ui.partsGrp);
 ui.headGrp.scale.set(spec.headScale[0],spec.headScale[1],spec.headScale[2]);
 ui.headGrp.userData.skinMat.color.set(ui.skin);
 var kit=avatar().kit;
 if(isHex(kit))ui.headGrp.userData.kitMat.color.set(kit);
}
function drawPreview2D(){
 /* احتياطي: بورتريه SVG على canvas عند غياب WebGL/Three */
 var c=ui.canvas,ctx=c.getContext&&c.getContext('2d');if(!ctx)return;
 var w=c.clientWidth||360,h=c.clientHeight||320;
 if(c.width!==w*2){c.width=w*2;c.height=h*2}
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,w,h);
 var img=new Image();
 img.onload=function(){ctx.drawImage(img,w/2-110,10,220,242)};
 img.src='data:image/svg+xml;charset=utf-8,'+
  encodeURIComponent(faceSVG(ui.p,{skin:ui.skin,hair:ui.hair,name:''},220));
}
function previewLoop(){
 if(!ui||ui.root.style.display==='none')return;
 ui.raf=requestAnimationFrame(previewLoop);
 var c=ui.canvas,w=c.clientWidth,h=c.clientHeight;
 if(!w||!h)return;
 if(ui.previewFailed){if(ui.dirty){ui.dirty=false;drawPreview2D()}return}
 if(!ui.renderer)return;
 if(ui.dirty){ui.dirty=false;try{rebuildPreviewParts()}catch(e){ui.previewFailed=true;drawPreview2D();return}}
 ui.renderer.setSize(w,h,false);
 ui.cam.aspect=w/h;ui.cam.updateProjectionMatrix();
 ui.headGrp.rotation.y=ui.yaw;ui.headGrp.rotation.x=ui.pitch*.55;
 ui.cam.position.set(0,-.045,ui.dist);
 ui.cam.lookAt(0,-.055,0);
 ui.renderer.render(ui.scene,ui.cam);
}
function open(){
 if(typeof document==='undefined')return;
 if(!ui)buildUI();
 ui.p=params();ui.skin=avatar().skin||'#d2a679';ui.hair=avatar().hair||'#1c120c';
 ui.yaw=0;ui.pitch=.06;ui.dist=.67;ui.dirty=true;
 refreshControls();
 ui.root.style.display='block';ui.root.scrollTop=0;
 initPreview();previewLoop();
}
function close(){
 if(!ui)return;
 ui.root.style.display='none';
 if(ui.raf)cancelAnimationFrame(ui.raf);
}

/* ============================================================
   خطافات دفاعية ذاتية (من هذا الملف فقط)
   ============================================================ */
function injectAvatarButton(){
 try{
  var sv=document.getElementById('sv');
  if(!sv||document.getElementById('feOpenBtn'))return;
  injectCSS();
  var b=el('button',null,'🎭 محرّر الوجه المفصّل — أنف، فك، عيون، لحية، شعر…');
  b.id='feOpenBtn';b.type='button';
  b.addEventListener('click',function(){open()});
  sv.parentNode.insertBefore(b,sv);
 }catch(e){}
}
function hookCardHTML(){
 try{
  if(typeof W.cardHTML!=='function'||W.cardHTML.__feWrapped)return;
  var orig=W.cardHTML;
  var wrapped=function(c,sm,fitR){
   var html=orig(c,sm,fitR);
   try{
    var port=cardPortraitHTML(c);
    if(port&&typeof html==='string'&&html.slice(-6)==='</div>')
     html=html.slice(0,-6)+port+'</div>';
   }catch(e){}
   return html;
  };
  wrapped.__feWrapped=true;
  W.cardHTML=wrapped;
 }catch(e){}
}
var _lastFaceHash='';
function hookMatch(){
 /* شخصية المستخدم في المباراة تحمل Sprite الاسم/الرقم (labelSprite) */
 try{
  if(document.hidden||!hasSavedFace())return;
  var G=W.G3D;if(!G||!G.T||typeof G.dbg!=='function')return;
  var hash=JSON.stringify(avatar().face)+avatar().skin+avatar().hair;
  var pl=G.dbg();if(!pl||!pl.length)return;
  pl.forEach(function(c){
   if(!c||!c.g)return;
   var mine=false;
   c.g.traverse(function(n){if(n.isSprite)mine=true});
   if(!mine)return;
   if(c.g.userData.__feHash===hash)return;
   if(applyTo(c.g,G.T))c.g.userData.__feHash=hash;
  });
  _lastFaceHash=hash;
 }catch(e){}
}
function initHooks(){
 if(typeof document==='undefined')return;
 try{
  injectAvatarButton();hookCardHTML();
  if(typeof MutationObserver!=='undefined'){
   var mo=new MutationObserver(function(){injectAvatarButton();hookCardHTML()});
   mo.observe(document.body,{childList:true,subtree:true});
  }
  setInterval(hookMatch,1500);
 }catch(e){}
}
if(typeof document!=='undefined'){
 if(document.readyState==='loading')
  document.addEventListener('DOMContentLoaded',initHooks);
 else initHooks();
}

W.FACE_EDITOR={
 open:open,close:close,params:params,applyTo:applyTo,reset:reset,save:save,
 cardPortraitHTML:cardPortraitHTML,faceSVG:faceSVG,
 _core:{DEFAULT_FACE:DEFAULT_FACE,SLIDERS:SLIDERS,SLIDER_KEYS:SLIDER_KEYS,
  HAIR_CUTS:HAIR_CUTS,BEARDS:BEARDS,EYE_COLORS:EYE_COLORS,
  sanitizeFace:sanitizeFace,computeFace:computeFace,
  hairPartsFor:hairPartsFor,beardPartsFor:beardPartsFor,
  hasSavedFace:hasSavedFace,avatar:avatar}
};
})();
