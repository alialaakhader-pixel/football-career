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
   توسعة: 53 منزلقًا (شكل وجه/وجنتان/حواجب/عيون/أنف/فم/ذقن/فك/
   جبهة/أذنين/رقبة)، علامات (نمش/شامة بموضع/ندبة/غمازات)،
   إكسسوارات (نظارة/قرط/كاب وقبعات/عصابة رأس بألوان)، 25 preset،
   بشرة متوازنة (فاتح فاتح فعلًا وأسمر غير مظلم)، تظليل تشريحي
   (خدود/محجر عين/خطوط ابتسامة) وUVs لخامات واقعية g3d،
   واجهة بتبويبات. الحقول الجديدة افتراضياتها محايدة تمامًا.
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
function lumHex(hex){if(!isHex(hex))hex='#888888';var n=parseInt(hex.slice(1),16);
 var f=function(c){c/=255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)};
 return .2126*f(n>>16)+.7152*f((n>>8)&255)+.0722*f(n&255)}
/* ألوان مشتقة تتكيّف مع درجة البشرة: ملامح ظاهرة على الفاتح
   دون أن تتحول لبقع سوداء على الأسمر */
function derivedColors(skin){
 var L=lumHex(skin),light=L>.45,deep=L<.12;
 return {
  lip:mixHex(skin,light?'#b45a4a':deep?'#7a3527':'#a04034',light?.5:deep?.45:.48),
  mouth:mixHex(skin,'#5a2a20',light?.62:deep?.4:.52),
  mark:mixHex(skin,'#2e1c10',light?.62:deep?.34:.48),
  scar:mixHex(skin,'#e8c8b0',light?.5:deep?.34:.42),
  dimple:shade(skin,light?.74:deep?.84:.8),
  nostril:mixHex(skin,'#2a1810',light?.66:deep?.42:.55),
  cheek:mixHex(skin,'#d88a7a',light?.34:deep?.2:.27),
  eyeW:'#f7f2e9'};
}
function mixHex(a,b,t){if(!isHex(a))a='#888888';if(!isHex(b))b='#888888';
 var na=parseInt(a.slice(1),16),nb=parseInt(b.slice(1),16),o=0;
 for(var i=0;i<3;i++){var sh=16-i*8;var va=(na>>sh)&255,vb=(nb>>sh)&255;o|=(Math.round(va+(vb-va)*t)<<sh)}
 return '#'+((1<<24)+o).toString(16).slice(1)}

/* ---------- البارامترات ---------- */
var SLIDER_KEYS=['jaw','noseLen','noseWid','noseHgt','faceWid','forehead','chin','cheek',
 'eyeSize','eyeGap','browThick','browHgt','browTilt','mouthWid','lipFull','earSize','earOut',
 'hairLen','hairVol','beardLen',
 /* توسعة v15+: كلها افتراضيًا 0 (محايدة) فلا تغيّر وجوهًا محفوظة قديمة */
 'faceShape','cheekHgt','cheekPro','browCurve','browGap','eyeTilt','eyelid','eyeHgt',
 'noseBridge','noseTip','nostril','lipUpper','lipLower','mouthCorner',
 'chinWid','chinPro','jawAngle','foreheadTilt','earHgt','neckWid','neckLen',
 /* توسعة الواقعية: محايدة افتراضيًا أيضًا */
 'eyeDepth','browLen','noseCurve','smileLine','chinCleft','hairLine',
 /* توسعة تنوّع/واقعية: محايدة افتراضيًا (0) فلا تغيّر وجهًا محفوظًا */
 'eyeRound','eyeBag','mouthOpen','faceAsym','adamApple','beardDensity'];
var DEFAULT_FACE={jaw:0,noseLen:0,noseWid:0,noseHgt:0,faceWid:0,forehead:0,chin:0,cheek:0,
 eyeSize:0,eyeGap:0,browThick:0,browHgt:0,browTilt:0,mouthWid:0,lipFull:0,earSize:0,earOut:0,
 hairLen:0,hairVol:0,beardLen:0,
 faceShape:0,cheekHgt:0,cheekPro:0,browCurve:0,browGap:0,eyeTilt:0,eyelid:0,eyeHgt:0,
 noseBridge:0,noseTip:0,nostril:0,lipUpper:0,lipLower:0,mouthCorner:0,
 chinWid:0,chinPro:0,jawAngle:0,foreheadTilt:0,earHgt:0,neckWid:0,neckLen:0,
 eyeDepth:0,browLen:0,noseCurve:0,smileLine:0,chinCleft:0,hairLine:0,
 eyeRound:0,eyeBag:0,mouthOpen:0,faceAsym:0,adamApple:0,beardDensity:0,
 hairCut:0,beardStyle:0,eyeColor:'#3a2415',beardColor:'',lipColor:'',
 /* علامات مميزة (0=مطفأة) وإكسسوارات (0=بدون) */
 freckles:0,mole:0,scar:0,dimples:0,
 glassesStyle:0,glassesColor:'#1a1a1e',earring:0,earringColor:'#d8a838',
 hatStyle:0,hatColor:'#2456c8',headband:0,headbandColor:'#c82e2e'};
var GLASSES=[['none','بدون'],['round','دائرية'],['square','مربعة'],['sport','رياضية'],['sun','شمسية'],['aviator','طيّارة'],['rect','مستطيلة رفيعة'],['shield','درع رياضي'],['half','نصف إطار']];
var EARRINGS=[['none','بدون'],['hoopL','حلقة يسار'],['hoopBoth','حلقتان'],['stud','مسمار'],['drop','متدلٍّ'],['doubleStud','مسماران'],['bar','قضيب صغير']];
var HATS=[['none','بدون'],['cap','كاب'],['capBack','كاب معكوس'],['beanie','طاقية صوف'],['bucket','قبعة واسعة'],['fedora','فيدورا'],['flat','كاب مسطّح'],
 ['visor','فيزور رياضي'],['bandana','باندانا']];
var MOLES=[['none','بدون شامة'],['cheekR','خد أيمن'],['cheekL','خد أيسر'],['chin','ذقن'],
 ['forehead','جبهة'],['lip','قرب الشفة'],['nose','أنف'],
 ['cheekbone','على الوجنة'],['jawline','خط الفك']];
var MOLE_POS=[null,[.048,-.102,.062],[-.048,-.102,.062],[.02,-.178,.058],
 [-.038,-.018,.068],[.034,-.132,.066],[.014,-.096,.086],
 [.062,-.088,.052],[.058,-.166,.04]];
var HAIR_CUTS=[ /* 0-11 نفس معنى HAIR_STYLES في g3d، 12+ إضافات */
 ['classic','كلاسيك'],['fade','فيد'],['bald','حليق'],['afro','أفرو'],['mohawk','موهوك'],
 ['long','طويل'],['curly','مجعّد'],['ponytail','ذيل حصان'],['bun','كعكة'],['sideShave','حلاقة جانبية'],
 ['spiky','شائك'],['dreads','ضفائر طويلة'],['buzz','قصير جدًا'],['quiff','كويف'],['sidePart','فرق جانبي'],
 ['fringe','غرّة'],['mullet','موليت'],['slicked','مدهون للخلف'],['wavy','مموّج'],['bowl','قصّة وعاء'],
 ['flatTop','مسطّح'],['undercut','أندركت'],['longCurly','طويل مجعّد'],['cornrows','ضفائر مشدودة'],['messy','فوضوي'],
 ['curtains','ستارة وسط'],['taper','تيبر'],['frenchCrop','فرنش كروب'],
 ['sideSwept','ممشّط جانبيًا'],['wolf','وولف كت'],['braidsShort','ضفائر قصيرة'],
 ['pompadour','بومبادور'],['twoBlock','تو بلوك'],['afroFade','أفرو فيد'],['shag','شاغ طبقي']];
var BEARDS=[['none','بدون'],['full','كاملة'],['boxed','قصيرة محددة'],['goatee','لحية ذقن'],
 ['mustache','شارب فقط'],['strap','خط الفك'],['long','طويلة'],['stubble','خفيفة'],
 ['soulPatch','سول باتش'],['anchor','مرساة'],['chinCurtain','ستارة ذقن'],['mutton','سوالف عريضة'],
 ['balbo','بالبو'],['vanDyke','فان دايك']];
var EYE_COLORS=[['#3a2415','بني غامق'],['#6b4423','بني'],['#9a6b2f','عسلي'],['#b07a2a','كهرماني'],
 ['#3f7a4a','أخضر'],['#6a8a3a','زيتوني'],['#3a6ea8','أزرق'],['#5a8ac8','أزرق فاتح'],
 ['#2a9a8a','فيروزي'],['#7a8288','رمادي'],['#5a4a7a','بنفسجي'],['#14100c','أسود'],
 ['#8a5a2a','بندقي'],['#2a4a6a','كحلي'],['#4a7a8a','أزرق رمادي'],['#7a5a3a','قهوائي']];
var SKINS=['#ffe9d2','#fbe0c2','#f7d3ac','#f2c294','#ecb183','#e5a26f','#d89a63',
 '#cf8f57','#c68642','#b57a4a','#a56a3e','#96603a','#865434','#75482e','#654026','#57371f'];
var HAIR_COLORS=['#0d0d0d','#151515','#1c120c','#2e2118','#45301e','#6b4629','#8a4b1f',
 '#a86a34','#c79a42','#d8c58a','#e8e0cc','#a8342a','#c85a2a','#6b6b6b','#b8b8b8',
 '#2456c8','#2a9a8a','#3a7a3a','#c82e7a','#7a3ac8','#e8b4c8','#8ac8e8',
 '#4a2a4a','#2a6a8a','#d86a8a','#3a3f4a'];
var LIP_COLORS=[['','طبيعي'],['#b06a5a','وردي طبيعي'],['#a8503f','أحمر هادئ'],['#c82e4a','أحمر'],
 ['#8a4a3a','بني وردي'],['#d88a7a','خوخي'],['#7a3a4a','عنابي'],['#c87a8a','زهري'],
 ['#9a5a44','طيني'],['#b4785e','قرميدي فاتح'],['#a86a52','برونزي'],['#c86a5a','مرجاني']];
var ACC_COLORS=['#1a1a1e','#3a2a1a','#7a4a2a','#c82e2e','#2456c8','#19b6ff','#2a9a5a',
 '#f2c21a','#f4f1ea','#c82e7a','#d8a838','#c0c4c8','#8a5a34','#5a3a7a',
 '#0d7a6a','#e86a2a'];
var SLIDERS=[ /* [tab, key, label] */
 ['الوجه','faceShape','شكل الوجه (طويل↔عريض)'],['الوجه','faceWid','عرض الوجه'],
 ['الوجه','forehead','حجم الجبهة'],['الوجه','foreheadTilt','ميل الجبهة'],
 ['الوجه','cheek','عرض الخدود'],['الوجه','cheekHgt','ارتفاع الوجنتين'],
 ['الوجه','cheekPro','بروز الوجنتين'],['الوجه','faceAsym','عدم تناسق طبيعي خفيف'],
 ['الفك والذقن','jaw','عرض الفك'],['الفك والذقن','jawAngle','زاوية الفك'],
 ['الفك والذقن','chin','طول الذقن'],['الفك والذقن','chinWid','عرض الذقن'],
 ['الفك والذقن','chinPro','بروز الذقن'],
 ['الفك والذقن','neckWid','عرض الرقبة'],['الفك والذقن','neckLen','طول الرقبة'],
 ['الفك والذقن','chinCleft','غمازة الذقن'],['الفك والذقن','adamApple','تفاحة آدم'],
 ['الأنف','noseLen','طول الأنف'],['الأنف','noseWid','عرض الأنف'],['الأنف','noseHgt','بروز الأنف'],
 ['الأنف','noseBridge','ارتفاع الجسر'],['الأنف','noseTip','حجم الطرف'],
 ['الأنف','nostril','فتحات الأنف'],['الأنف','noseCurve','انحناء الجسر (مقعر↔محدب)'],
 ['العيون','eyeSize','حجم العيون'],['العيون','eyeGap','مسافة العيون'],
 ['العيون','eyeTilt','ميل العيون'],['العيون','eyeHgt','ارتفاع العيون'],
 ['العيون','eyelid','الجفن العلوي'],['العيون','eyeDepth','عمق العيون (بارزة↔غائرة)'],
 ['العيون','eyeRound','استدارة العيون (لوزية↔مستديرة)'],['العيون','eyeBag','انتفاخ تحت العين'],
 ['الحواجب','browThick','سماكة الحواجب'],['الحواجب','browHgt','ارتفاع الحواجب'],
 ['الحواجب','browTilt','ميل الحواجب'],['الحواجب','browCurve','انحناء الحواجب'],
 ['الحواجب','browGap','مسافة الحواجب'],['الحواجب','browLen','طول الحواجب'],
 ['الفم','mouthWid','عرض الفم'],['الفم','lipFull','امتلاء الشفاه'],
 ['الفم','lipUpper','الشفة العلوية'],['الفم','lipLower','الشفة السفلية'],
 ['الفم','mouthCorner','زوايا الفم (ابتسامة↔عبوس)'],['الفم','smileLine','خطوط الابتسامة'],
 ['الفم','mouthOpen','فتحة الفم (إظهار الأسنان)'],
 ['الأذنين','earSize','حجم الأذنين'],['الأذنين','earOut','بروز الأذنين'],
 ['الأذنين','earHgt','ارتفاع الأذنين'],
 ['الشعر واللحية','hairLen','طول الشعر'],['الشعر واللحية','hairVol','حجم الشعر'],
 ['الشعر واللحية','beardLen','طول اللحية'],['الشعر واللحية','hairLine','خط الشعر (عالٍ↔منخفض)'],
 ['الشعر واللحية','beardDensity','كثافة اللحية']];

function sanitizeFace(raw,av){
 var p={},src=(raw&&typeof raw==='object'&&!Array.isArray(raw))?raw:{};
 SLIDER_KEYS.forEach(function(k){
  p[k]=clamp(typeof src[k]==='number'||typeof src[k]==='string'?src[k]:0,-1,1)});
 var idx=function(v,max,dflt){
  return (typeof v!=='number'&&typeof v!=='string')||!isFinite(+v)?dflt
   :clamp(Math.round(+v),0,max)};
 /* ترحيل: غياب hairCut يرث av.style (0-6)، وغياب beardStyle يرث av.beard */
 p.hairCut=src.hairCut==null?clamp(av&&av.style!=null?av.style:0,0,HAIR_CUTS.length-1)
   :idx(src.hairCut,HAIR_CUTS.length-1,0);
 p.beardStyle=src.beardStyle==null?(av&&av.beard?1:0)
   :idx(src.beardStyle,BEARDS.length-1,0);
 p.eyeColor=isHex(src.eyeColor)?src.eyeColor:DEFAULT_FACE.eyeColor;
 p.beardColor=isHex(src.beardColor)?src.beardColor:'';
 p.lipColor=isHex(src.lipColor)?src.lipColor:'';
 /* علامات/إكسسوارات: غائبة في الحفظ القديم => مطفأة (محايدة) */
 p.freckles=idx(src.freckles,2,0); p.dimples=idx(src.dimples,1,0); /* 1 خفيف، 2 كثيف */
 p.scar=idx(src.scar,3,0);               /* 1 خد، 2 جبهة، 3 ذقن */
 p.mole=idx(src.mole,MOLES.length-1,0);
 p.glassesStyle=idx(src.glassesStyle,GLASSES.length-1,0);
 p.earring=idx(src.earring,EARRINGS.length-1,0);
 p.hatStyle=idx(src.hatStyle,HATS.length-1,0);
 p.headband=idx(src.headband,3,0);       /* 1 رفيعة، 2 عريضة، 3 بعقدة */
 p.glassesColor=isHex(src.glassesColor)?src.glassesColor:DEFAULT_FACE.glassesColor;
 p.earringColor=isHex(src.earringColor)?src.earringColor:DEFAULT_FACE.earringColor;
 p.hatColor=isHex(src.hatColor)?src.hatColor:DEFAULT_FACE.hatColor;
 p.headbandColor=isHex(src.headbandColor)?src.headbandColor:DEFAULT_FACE.headbandColor;
 return p;
}

/* ---------- هندسة الوجه (نقية، قابلة للاختبار) ----------
   إحداثيات مؤلّفة بالمتر: الأصل = مركز حدود الشعر (كما hairParts
   في g3d: ‏(0,1.672,.008)‎)، الأمام +Z. المعالم: تاج ‎.11، حاجب
   ‎-.042، عين ‎-.06، طرف أنف ‎-.108، فم ‎-.148، ذقن ‎-.19.
   الجزء: [kind,mat,x,y,z,sx,sy,sz,rx,ry,rz] والمقياس = أنصاف أبعاد. */
function hairPartsFor(cut,len,vol,hairLine){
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
  case 25: cap(0,.03,-.028,.102,.11,.108,-.3); /* ستارة وسط: فرق منتصف */
    P.push(['ball','hair',-.054,.038,.062,.052,.062,.045,-.25,0,.32]);
    P.push(['ball','hair',.054,.038,.062,.052,.062,.045,-.25,0,-.32]); break;
  case 26: cap(0,.05,-.012,.097,.094,.106,-.2); ball(0,.1,-.006,.086,.046,.096);
    ball(-.094,-.012,-.01,.014,.05,.082); ball(.094,-.012,-.01,.014,.05,.082); break;
  case 27: cap(0,.035,-.014,.101,.105,.11,-.22);
    box(0,.045,.078,.082,.032,.026,-.18); /* فرنش كروب: غرة مستقيمة */
    ball(-.096,0,-.01,.016,.052,.084); ball(.096,0,-.01,.016,.052,.084); break;
  case 28: cap(.012,.03,-.016,.102,.112,.11,-.2);
    P.push(['ball','hair',-.028,.1,.038,.078,.04,.07,-.3,0,.38]);
    P.push(['ball','hair',.045,.082,.05,.06,.034,.06,-.3,0,.3]);
    ball(-.098,-.01,-.01,.015,.055,.084); break;
  case 29: cap(0,.035,-.014,.108,.112,.114,-.18); /* وولف: طبقات */
    [-1,1].forEach(function(sd){tail(sd*.1,-.06,-.03,.026,.13);
      tail(sd*.092,-.02,.045,.022,.09)}); ball(0,-.07,-.09,.084,.13,.044);
    [[-.04,.03],[.03,.05],[0,-.05]].forEach(function(q){
      P.push(['cone','hair',q[0],.118,q[1],.032,.05,.032,q[1]>0?-.25:.2,0,q[0]*2])}); break;
  case 30: cap(0,.04,-.012,.103,.104,.11,-.2); /* ضفائر قصيرة حول الرأس */
    for(var b2=0;b2<9;b2++){var a4=Math.PI*b2/8;
      tail(Math.cos(a4)*.1,-.045,-Math.sin(a4)*.1-.008,.016,.075,
        -Math.sin(a4)*.15,-Math.cos(a4)*.15)} break;
  case 31: cap(0,.045,-.03,.1,.108,.11,-.3); /* بومبادور: حجم أمامي مرتفع */
    ball(0,.128,.028,.082,.052,.07); P.push(['ball','hair',0,.108,.075,.08,.04,.04,-.45,0,0]);
    ball(-.094,-.005,-.01,.015,.052,.084); ball(.094,-.005,-.01,.015,.052,.084); break;
  case 32: cap(0,.062,-.012,.104,.09,.11,-.2); /* تو بلوك: قمة منفصلة عن جوانب قصيرة */
    ball(0,.105,-.01,.096,.048,.1);
    ball(-.098,-.02,-.01,.012,.045,.08); ball(.098,-.02,-.01,.012,.045,.08); break;
  case 33: cap(0,.07,-.01,.122,.116,.122,-.12); /* أفرو فيد: قبة أصغر وجوانب مدمجة */
    for(var af=0;af<6;af++){var aa=af/6*Math.PI*2;curl(Math.cos(aa)*.07,.128+(af%2)*.014,Math.sin(aa)*.07-.01,.036)}
    ball(-.096,-.015,-.01,.014,.05,.082); ball(.096,-.015,-.01,.014,.05,.082); break;
  case 34: cap(0,.028,-.014,.106,.112,.112,-.18); /* شاغ: طبقات حول الوجه */
    [-1,1].forEach(function(sd){tail(sd*.102,-.045,-.01,.024,.11);
      tail(sd*.088,-.02,.05,.02,.085); tail(sd*.06,-.01,.075,.016,.06)});
    ball(0,-.06,-.09,.085,.12,.045);
    [[-.045,.04],[.04,.05],[0,-.04]].forEach(function(q){
      P.push(['cone','hair',q[0],.112,q[1],.03,.046,.03,q[1]>0?-.28:.2,0,q[0]*2.2])}); break;
  default: cap();
 }
 /* طول/حجم: الأجزاء المتدلية (y<0) تتمدد مع الطول، الكل يتضخم مع الحجم */
 return P.map(function(p,i){var q=p.slice();
  q[5]*=volF; q[7]*=volF; q[6]*=(1+.16*vol);
  if(q[3]<0){q[3]*=lenF; q[6]*=lenF} else q[6]*=(1+.1*len);
  q[3]-=.013*(hairLine||0); /* خط شعر منخفض/عالٍ */
  /* تفاوت لوني خفيف بين الخصل (vertex tint) لكسر التسطّح */
  var f=.93+.07*(((i*37)%3)/2); q[11]=[f,f,f];
  return q});
}
function beardPartsFor(style,len,density){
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
 else if(style===8){ball(0,-.166,.064,.011,.013,.01); /* سول باتش */
   ball(0,-.184,.056,.009,.012,.009)}
 else if(style===9){mustache(); /* مرساة: شارب + ذقن مدببة + خط فك */
   ball(0,-.192,.05,.026,.042,.034);ball(0,-.226,.042,.014,.026,.02);
   [-1,1].forEach(function(s){ball(s*.058,-.17,.018,.02,.026,.036);
     ball(s*.04,-.2,.034,.024,.016,.03)})}
 else if(style===10){ /* ستارة ذقن بلا شارب */
   [-1,1].forEach(function(s){ball(s*.06,-.152,.016,.028,.042,.04);
     ball(s*.048,-.19,.03,.032,.03,.036)});ball(0,-.2,.042,.046,.028,.038)}
 else if(style===12){mustache(); /* بالبو: شارب منفصل + ذقن عريضة بلا سوالف */
   ball(0,-.196,.046,.048,.044,.04);ball(0,-.172,.058,.03,.016,.024);
   [-1,1].forEach(function(s){ball(s*.04,-.186,.034,.026,.034,.036)})}
 else if(style===13){mustache(); /* فان دايك: شارب + لحية ذقن مدببة صغيرة */
   ball(0,-.19,.05,.028,.04,.034);ball(0,-.228,.042,.013,.028,.02)}
 else if(style===11){ /* سوالف عريضة بلا ذقن/شارب */
   [-1,1].forEach(function(s){ball(s*.078,-.108,.008,.026,.062,.05);
     ball(s*.07,-.162,.016,.024,.04,.042)})}
 /* طول اللحية: ما تحت الشفة يتمدد للأسفل؛ الكثافة توسّع المقطع */
 var denF=1+.18*(density||0);
 return P.map(function(p){var q=p.slice();
  q[5]*=denF; q[7]*=denF; q[6]*=(1+.08*(density||0));
  if(q[3]<-.145){q[3]=-.145+(q[3]+.145)*lenF; q[6]*=lenF} return q});
}
function marksPartsFor(p){
 var P=[];
 var ball=function(mat,x,y,z,sx,sy,sz,rz){P.push(['ball',mat,x,y,z,sx,sy,sz,0,0,rz||0])};
 if(p.freckles){ /* نمش متناثر حتمي عبر الأنف والوجنتين */
  var seed=[[0,-.1,.09],[.012,-.096,.088],[-.012,-.096,.088],[.024,-.1,.08],[-.024,-.1,.08],
   [.036,-.104,.07],[-.036,-.104,.07],[.048,-.098,.06],[-.048,-.098,.06],[.006,-.106,.09],
   [-.006,-.106,.09],[.03,-.092,.076],[-.03,-.092,.076],[.056,-.106,.05],[-.056,-.106,.05]];
  seed.forEach(function(q){ball('mark',q[0],q[1],q[2],.0022,.0022,.0012)});
  if(p.freckles===2){ /* كثيف: طبقة ثانية على الجبهة والأنف والوجنتين */
   [[-.02,-.03,.072],[.02,-.03,.072],[0,-.038,.076],[-.04,-.04,.064],[.04,-.04,.064],
    [-.062,-.09,.046],[.062,-.09,.046],[-.018,-.118,.078],[.018,-.118,.078],[0,-.09,.092]
   ].forEach(function(q){ball('mark',q[0],q[1],q[2],.0026,.0026,.0012)})}
 }
 if(p.mole&&MOLE_POS[p.mole]){var m=MOLE_POS[p.mole];
  ball('mark',m[0],m[1],m[2],.0042,.0042,.002)}
 if(p.scar===1)P.push(['box','scar',-.052,-.112,.058,.0016,.016,.0015,0,0,.5]);
 if(p.scar===2)P.push(['box','scar',.034,-.012,.07,.0016,.014,.0015,0,0,-.4]);
 if(p.scar===3)P.push(['box','scar',-.02,-.196,.058,.0016,.013,.0015,0,0,.45]);
 if(p.dimples){var mw=.026*(1+.38*p.mouthWid);
  [-1,1].forEach(function(s){ball('dimple',s*(mw+.006),-.147,.064,.0035,.005,.002)})}
 return P;
}
function accessoryPartsFor(p){
 var P=[];
 var ball=function(mat,x,y,z,sx,sy,sz,rx,rz){P.push(['ball',mat,x,y,z,sx,sy,sz,rx||0,0,rz||0])};
 var box=function(mat,x,y,z,sx,sy,sz,rx,ry,rz){P.push(['box',mat,x,y,z,sx,sy,sz,rx||0,ry||0,rz||0])};
 var ring=function(mat,x,y,z,sx,sy,sz,rx,ry,rz){P.push(['ring',mat,x,y,z,sx,sy,sz,rx||0,ry||0,rz||0])};
 if(p.glassesStyle){
  var gap=.034*(1+.32*p.eyeGap),ey=-.06+.01*p.eyeHgt,ez=.096,sun=p.glassesStyle===4;
  if(p.glassesStyle===7){ /* درع رياضي: قطعة واحدة عريضة + حزام */
   ball('lens',0,ey,ez-.002,gap+.032,.026,.007);
   box('glasses',0,ey+.026,ez,gap+.034,.004,.004);
   [-1,1].forEach(function(s){box('glasses',s*(gap+.034),ey+.01,ez-.045,.003,.003,.048,0,s*.2,0)});
  }else if(p.glassesStyle===8){ /* نصف إطار: قضيب علوي + عدسة سفلية */
   [-1,1].forEach(function(s){
    box('glasses',s*gap,ey+.016,ez,.027,.003,.003);
    ball('lens',s*gap,ey-.004,ez-.003,.024,.016,.0025);
    box('glasses',s*(gap+.03),ey+.01,ez-.045,.0026,.0026,.048,0,s*.22,0)});
   box('glasses',0,ey+.014,ez,gap-.012,.0026,.0026);
  }else{
  [-1,1].forEach(function(s){
   if(p.glassesStyle===1||sun)ring('glasses',s*gap,ey,ez,.024,.024,.024);
   else if(p.glassesStyle===5)ring('glasses',s*gap,ey-.003,ez,.023,.028,.023);
   else if(p.glassesStyle===6){ /* مستطيلة رفيعة */
    box('glasses',s*gap,ey+.013,ez,.028,.0022,.0022);box('glasses',s*gap,ey-.013,ez,.028,.0022,.0022);
    box('glasses',s*(gap-.027),ey,ez,.0022,.013,.0022);box('glasses',s*(gap+.027),ey,ez,.0022,.013,.0022);
   }else if(p.glassesStyle===2){ /* إطار مربع: ٤ قضبان */
    box('glasses',s*gap,ey+.02,ez,.026,.0028,.0028);box('glasses',s*gap,ey-.02,ez,.026,.0028,.0028);
    box('glasses',s*(gap-.024),ey,ez,.0028,.02,.0028);box('glasses',s*(gap+.024),ey,ez,.0028,.02,.0028);
   }else{ /* رياضية: شريط واحد منحني تقريبيًا */
    ball('glasses',s*gap,ey,ez-.002,.03,.017,.006,0,-s*.18)}
   if(sun)ball('lens',s*gap,ey,ez-.002,.021,.021,.004);
   else if(p.glassesStyle!==3)ball('lens',s*gap,ey,ez-.003,.02,.02,.002);
   box('glasses',s*(gap+.03),ey+.012,ez-.045,.0026,.0026,.048,0,s*.22,0); /* ذراع */
  });
  box('glasses',0,ey+.012,ez,gap-.012,.0028,.0028);                     /* جسر */
  if(p.glassesStyle===5)box('glasses',0,ey+.02,ez,gap-.01,.0022,.0022); /* جسر مزدوج طيّارة */
  }
 }
 if(p.earring){
  var sides=p.earring===2?[-1,1]:[-1];
  sides.forEach(function(s){
   var ex=s*(.096+.015*p.earOut),ey2=-.096-.008*p.earHgt;
   if(p.earring===3)ball('earring',ex,ey2+.012,.002,.005,.005,.005);
   else if(p.earring===5){ball('earring',ex,ey2+.014,.002,.0045,.0045,.0045);
     ball('earring',ex,ey2-.002,.004,.004,.004,.004)}
   else if(p.earring===6){box('earring',ex,ey2+.002,.002,.0028,.016,.0028);
     ball('earring',ex,ey2+.012,.002,.0042,.0042,.0042);
     ball('earring',ex,ey2-.008,.002,.0042,.0042,.0042)}
   else if(p.earring===4){ball('earring',ex,ey2+.012,.002,.0045,.0045,.0045);
     ball('earring',ex,ey2-.014,.002,.006,.011,.006)}
   else ring('earring',ex,ey2-.004,.002,.011,.013,.011,0,Math.PI/2,0);
  });
 }
 if(p.headband===1)ring('headband',0,.032,-.008,.104,.104,.108,Math.PI/2-.32,0,0);
 else if(p.headband===2){ /* عريضة: حلقتان متجاورتان */
  ring('headband',0,.042,-.012,.105,.105,.109,Math.PI/2-.32,0,0);
  ring('headband',0,.02,-.004,.104,.104,.108,Math.PI/2-.32,0,0);
 }else if(p.headband===3){ /* بعقدة وذيلين خلفيين */
  ring('headband',0,.032,-.008,.104,.104,.108,Math.PI/2-.32,0,0);
  ball('headband',.055,.062,-.088,.016,.014,.014);
  box('headband',.07,.005,-.1,.012,.05,.004,.25,0,-.3);
  box('headband',.038,-.002,-.102,.011,.044,.004,.3,0,.25);
 }
 if(p.hatStyle){
  if(p.hatStyle===3){ /* beanie */
   P.push(['cap','hat',0,.042,-.012,.108,.104,.114,-.18,0,0]);
   ring('hat',0,.028,-.01,.104,.104,.11,Math.PI/2-.2,0,0);
   ball('hat',0,.148,-.02,.026,.026,.026);
  }else if(p.hatStyle===5){ /* fedora */
   P.push(['cap','hat',0,.05,-.012,.096,.088,.102,-.14,0,0]);
   ball('hat',0,.026,-.01,.142,.01,.142);
   ring('hat',0,.036,-.011,.098,.098,.104,Math.PI/2-.14,0,0);
  }else if(p.hatStyle===7){ /* فيزور: شريط + مظلة أمامية فقط */
   ring('hat',0,.04,-.01,.104,.104,.11,Math.PI/2-.24,0,0);
   ball('hat',0,.038,.116,.066,.008,.05,-.2,0);
  }else if(p.hatStyle===8){ /* باندانا: غطاء مسطّح + عقدة خلفية */
   P.push(['cap','hat',0,.036,-.014,.106,.1,.112,-.2,0,0]);
   ball('hat',0,.03,-.108,.02,.018,.018);
   box('hat',-.018,-.028,-.112,.013,.052,.004,.3,0,.28);
   box('hat',.018,-.024,-.112,.013,.046,.004,.34,0,-.28);
  }else if(p.hatStyle===6){ /* flat cap */
   P.push(['ball','hat',0,.052,-.016,.104,.052,.11,-.16,0,0]);
   ball('hat',0,.032,.1,.052,.007,.04,-.18,0);
  }else if(p.hatStyle===4){ /* bucket */
   P.push(['cap','hat',0,.04,-.012,.104,.1,.11,-.16,0,0]);
   ball('hat',0,.022,-.01,.148,.012,.148);
  }else{ /* cap / capBack */
   var back=p.hatStyle===2;
   P.push(['cap','hat',0,.038,-.014,.106,.108,.114,-.2,0,0]);
   ball('hat',0,.032,back?-.128:.118,.062,.008,.052,back?.22:-.22,0);
   ball('hat',0,.138,-.014,.014,.01,.014);
  }
 }
 return P;
}
function computeFace(p,av){
 p=sanitizeFace(p,av);
 var skin=isHex(av&&av.skin)?av.skin:'#d2a679';
 var hair=isHex(av&&av.hair)?av.hair:'#1c120c';
 var parts=[];
 var ball=function(mat,x,y,z,sx,sy,sz,rx,rz,tint){
   var q=['ball',mat,x,y,z,sx,sy,sz,rx||0,0,rz||0];if(tint)q[11]=tint;parts.push(q)};
 var box=function(mat,x,y,z,sx,sy,sz,rx,rz,tint){
   var q=['box',mat,x,y,z,sx,sy,sz,rx||0,0,rz||0];if(tint)q[11]=tint;parts.push(q)};
 var SHADE=[.9,.875,.865],FLUSH=[1,.855,.815],INNER=[.93,.8,.78];
 /* شكل الوجه العام: + عريض/مربّع، - طويل/بيضاوي */
 var fs=p.faceShape, widF=1+.06*fs, lenF=1-.05*fs;
 /* جبهة/خدود/فك/ذقن (جلد، ضحلة لتندمج مع سطح الرأس الأصلي) */
 ball('skin',0,(-.004+.008*p.forehead)*lenF,.03+.008*p.forehead+.01*p.foreheadTilt,
   .072*(1+.07*p.faceWid)*widF,.045*(1+.34*p.forehead),.03+.012*p.forehead,
   -.3*p.foreheadTilt);
 [-1,1].forEach(function(s){
  ball('skin',s*.052*(1+.06*p.faceWid)*widF,(-.096+.02*p.cheekHgt)*lenF,
    .036+.014*p.cheekPro,.027*(1+.3*p.cheek+.12*p.cheekPro),.022*(1+.15*p.cheekHgt),
    .013*Math.max(.15,1+.45*p.cheek+.55*p.cheekPro));
  /* زاوية الفك: jawAngle يرفع/يخفض ويحدّد */
  ball('skin',s*.054*(1+.32*p.jaw+.1*p.jawAngle)*widF,(-.156+.016*p.jawAngle)*lenF,.018,
    .03*(1-.12*p.jawAngle),.037*(1-.18*p.jawAngle),.04);
  ball('skin',s*(.094+.015*p.earOut),-.072+.018*p.earHgt,-.002,.012,
    .026*(1+.38*p.earSize),.02*(1+.32*p.earSize),0,-s*(.12+.4*p.earOut)); /* أذن */
  ball('skin',s*(.1+.015*p.earOut),-.07+.018*p.earHgt,.004,.006,
    .015*(1+.38*p.earSize),.011*(1+.32*p.earSize),0,-s*(.12+.4*p.earOut),INNER);
  /* احمرار وجنة خفيف + خط ابتسامة (تظليل، لا بقع) */
  ball('skin',s*.05*(1+.06*p.faceWid)*widF,(-.104+.02*p.cheekHgt)*lenF,
    .047+.014*p.cheekPro,.021,.013,.006,0,0,FLUSH);
  box('skin',s*.034,(-.126)*lenF,.058,.0024,.02*(1+.55*p.smileLine),.003,0,s*.48,SHADE);
 });
 ball('skin',0,-.168*lenF,.026,.06*(1+.4*p.jaw+.14*fs),.042,.048);       /* الفك */
 ball('skin',0,(-.19-.013*p.chin)*lenF,.042+.011*p.chin+.016*p.chinPro,
   .033*(1+.18*p.jaw+.45*p.chinWid),.026*(1+.34*p.chin),.03*(1+.3*p.chinPro)); /* الذقن */
 /* رقبة (جلد، تحت الذقن؛ تندمج مع رقبة النموذج) */
 ball('skin',0,-.238-.03*p.neckLen,-.012,.04*(1+.42*p.neckWid)*(1+.04*p.adamApple),
   .05*(1+.45*p.neckLen),.04*(1+.3*p.neckWid)*(1+.07*p.adamApple));
 if(p.adamApple>.02)ball('skin',0,-.234-.028*p.neckLen,.024+.006*p.adamApple,
   .011*(1+.8*p.adamApple),.014*(1+.6*p.adamApple),.012*(1+.7*p.adamApple));
 box('skin',0,(-.196-.013*p.chin)*lenF,.068+.016*p.chinPro,.002,
   .011*(1+.6*p.chinCleft),.003,0,0,SHADE);            /* غمازة ذقن */
 ball('skin',0,-.212*lenF,.02,.045*(1+.3*p.jaw),.016,.03,0,0,SHADE); /* ظل تحت الفك */
 /* الأنف: جسر + طرف + جناحان/فتحات */
 var tipY=(-.108-.015*p.noseLen)*lenF,tipZ=.088+.017*p.noseHgt;
 box('skin',0,(-.084-.006*p.noseLen)*lenF,
   .076+.009*p.noseHgt+.01*p.noseBridge-.005*p.noseCurve,
   .011*(1+.32*p.noseWid-.18*p.noseBridge),.032*(1+.28*p.noseLen),
   .014*Math.max(.18,1+.55*p.noseHgt+.5*p.noseBridge),.14+.34*p.noseCurve);
 [-1,1].forEach(function(s){ /* ظل جانبي الجسر */
  ball('skin',s*.0135*(1+.3*p.noseWid),(-.088-.006*p.noseLen)*lenF,.07,
    .005,.026,.008,0,s*.12,SHADE)});
 ball('skin',0,tipY,tipZ+.006*p.noseTip,.015*(1+.38*p.noseWid+.4*p.noseTip),
   .013*(1+.35*p.noseTip),.015*(1+.45*p.noseHgt+.35*p.noseTip));
 [-1,1].forEach(function(s){
  ball('skin',s*.016*(1+.42*p.noseWid+.3*p.nostril),tipY-.009,
    .082+.008*p.noseHgt,.011*(1+.4*p.nostril),.009,.011);
  ball('nostril',s*.0085*(1+.5*p.nostril),tipY-.013,tipZ-.004,
    .0038*(1+.55*p.nostril),.0028*(1+.4*p.nostril),.003);
  box('skin',s*.02*(1+.4*p.noseWid),tipY-.004,.074,.0022,.011,.003,0,s*.4,SHADE);
 });
 ball('skin',0,tipY-.012,tipZ-.003,.0045,.007,.006); /* عمود الأنف */
 /* العيون والحواجب */
 var gap=.034*(1+.32*p.eyeGap),es=1+.38*p.eyeSize,eyeY=(-.06+.01*p.eyeHgt)*lenF;
 var browGap=.034*(1+.32*p.eyeGap+.34*p.browGap);
 [-1,1].forEach(function(s){
  var tilt=s*.3*p.eyeTilt,ez=-.0085*p.eyeDepth;
  var ay=s*p.faceAsym*.0028,er=p.eyeRound; /* عدم تناسق طبيعي + استدارة عين */
  ball('skin',s*gap,eyeY+ay+.002,.069+ez,.02*es,.0135*es*(1+.3*er),.006,0,tilt,SHADE); /* محجر */
  ball('eyeW',s*gap,eyeY+ay,.074+ez,.0155*es*(1-.12*er),.0105*es*(1+.45*er),.009,0,tilt);
  ball('iris',s*gap,eyeY+ay,.082+ez,.0076*es,.0076*es*(1+.3*er),.0045,0,tilt);
  ball('pupil',s*gap,eyeY+ay,.0855+ez,.0036*es,.0036*es*(1+.3*er),.003,0,tilt);
  ball('eyeW',s*gap-.0028*es,eyeY+ay+.0032*es,.0885+ez,.0017*es,.0017*es,.0012); /* لمعة */
  ball('lip',s*(gap-.0135*es),eyeY+ay-.001,.079+ez,.0026,.0022,.002);          /* مدمع */
  /* جفن علوي جلدي ينزل فوق العين + خط رموش + جفن سفلي (ينتفخ مع eyeBag) */
  ball('skin',s*gap,eyeY+ay+.0085*es*(1+.3*er)-.003*p.eyelid,.08+ez,.015*es,
    .0045+.0042*p.eyelid,.005,0,tilt);
  box('hair',s*gap,eyeY+ay+.0098*es*(1+.3*er)-.0025*p.eyelid,.0815+ez,.0145*es,.0018,.003,0,tilt+s*.07);
  ball('skin',s*gap,eyeY+ay-.0095*es*(1+.3*er),.077+ez,.013*es,
    .0032*Math.max(.3,1+.9*p.eyeBag),.004,0,tilt,
    p.eyeBag>.02?[.93,.87,.86]:[.965,.94,.93]);
  /* حاجب من ٣ مقاطع لانحناء وطول وتدرّج سماكة (داخلي أسمك) */
  for(var bi=-1;bi<=1;bi++){
   var bx=s*browGap+bi*.0145*(1+.38*p.browLen);
   var by=(-.041+.013*p.browHgt)*lenF+s*p.faceAsym*.0022+(bi===0?.006*p.browCurve:-.004*p.browCurve)
     +bi*s*.007*p.browTilt;
   var taper=bi===-s?1.18:(bi===s?.72:1);
   box('hair',bx,by,.08,.0085*(1+.32*p.browLen),
     .0046*(1+.65*p.browThick)*taper,.006,0,
     s*(.05+.34*p.browTilt)-bi*.22*p.browCurve);
  }
 });
 /* الشفاه وخط الفم وزواياه */
 var mw=1+.38*p.mouthWid,lf=p.lipFull,mouthY=-.1488*lenF,corner=.009*p.mouthCorner;
 var mOpen=Math.max(0,p.mouthOpen),mPress=Math.max(0,-p.mouthOpen); /* 0 = مغلق كما قبل، سالب = شفاه مضغوطة */
 ball('lip',0,mouthY+.0063+corner*.4,.068,.026*mw,
   .007*Math.max(.15,1+.5*lf+.65*p.lipUpper),.01*(1+.32*lf+.3*p.lipUpper),0,.12*p.mouthCorner,[.9,.88,.88]);
 [-1,1].forEach(function(s){ /* قوس كيوبيد */
  ball('lip',s*.0075*mw,mouthY+.0115+corner*.4,.07,.006*mw,
    .004*Math.max(.2,1+.5*lf+.6*p.lipUpper),.006,0,-s*.3,[.94,.92,.92])});
 box('skin',0,mouthY+.02,.064,.0035,.008,.003,0,0,SHADE); /* نثرة */
 ball('lip',0,mouthY-.0062-.005*lf-.007*mOpen+.003*mPress+corner*.25,.066,.022*mw,
   .0085*Math.max(.15,1+.55*lf+.65*p.lipLower),.011*(1+.32*lf+.3*p.lipLower),0,-.1*p.mouthCorner);
 box('mouth',0,mouthY-.002*mOpen+corner*.35,.072,.024*mw,Math.max(.0008,.0017+.0075*mOpen-.0009*mPress),.004,0,.14*p.mouthCorner);
 if(mOpen>.08)ball('eyeW',0,mouthY+.0015,.071,.019*mw,.0032*mOpen,.003); /* أسنان علوية */
 [-1,1].forEach(function(s){ /* زاويتا الفم ترتفعان/تنخفضان + عدم تناسق */
  ball('lip',s*.025*mw,mouthY+corner+s*p.faceAsym*.003,.066,.006,.0045*(1+.3*lf),.007)});
 var marks=marksPartsFor(p),acc=accessoryPartsFor(p);
 return {
  params:p,
  headScale:[1+.09*p.faceWid+.03*p.jaw+.055*fs,
             1+.045*p.forehead+.02*p.chin-.04*fs,
             1+.02*p.cheek+.015*p.cheekPro],
  parts:parts.concat(marks,acc),
  marks:marks,accessories:acc,
  hair:hairPartsFor(p.hairCut,p.hairLen,p.hairVol,p.hairLine),
  beard:beardPartsFor(p.beardStyle,p.beardLen,p.beardDensity),
  colors:Object.assign({skin:skin,hair:hair,beard:p.beardColor||shade(hair,.82),
   eye:p.eyeColor},derivedColors(skin),p.lipColor?{lip:p.lipColor}:{}, {
   glasses:p.glassesColor,lens:(p.glassesStyle===4||p.glassesStyle===7)?'#14181e':'#bcd7e8',
   earring:p.earringColor,hat:p.hatColor,headband:p.headbandColor})};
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
function emitFaceChange(){
 try{
  if(typeof W.dispatchEvent==='function'&&typeof W.CustomEvent==='function'){
   var a=avatar();
   W.dispatchEvent(new W.CustomEvent('face:change',
    {detail:{face:params(),skin:a.skin,hair:a.hair}}));
  }
 }catch(e){}
}
function save(face,colors){
 var a=avatar(),p=sanitizeFace(face,a);
 a.face=p;a.on=true;
 if(colors){if(isHex(colors.skin))a.skin=colors.skin;if(isHex(colors.hair))a.hair=colors.hair}
 if(p.hairCut<=6)a.style=p.hairCut;      /* توافق مع منتقي الشعر القديم */
 a.beard=p.beardStyle>0;                  /* توافق مع لحية g3d القديمة */
 var st=storage();
 try{if(st)st.setItem(AVK,JSON.stringify(a))}catch(e){}
 emitFaceChange();
 return p;
}
function reset(){
 var a=avatar();delete a.face;a.beard=false;
 var st=storage();
 try{if(st)st.setItem(AVK,JSON.stringify(a))}catch(e){}
 emitFaceChange();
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
  cone:new THREE.ConeGeometry(1,2,8,1,true),
  ring:THREE.TorusGeometry?new THREE.TorusGeometry(1,.09,6,22):new THREE.BoxGeometry(2,2,2)
 };
 _baseGeo=g;_baseGeoFor=THREE;return g;
}
function mergedMesh(THREE,parts,matName,material){
 var base=baseGeos(THREE),pos=[],nor=[],uv=[],col=[];
 var m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
 parts.forEach(function(p){
  var g=base[p[0]].clone();
  e.set(p[8],p[9],p[10]);q.setFromEuler(e);
  m.compose(new THREE.Vector3(p[2],p[3],p[4]),q,new THREE.Vector3(p[5],p[6],p[7]));
  g.applyMatrix4(m);
  var ng=g.index?g.toNonIndexed():g;
  var pa=ng.attributes.position.array,na=ng.attributes.normal.array;
  var ua=ng.attributes.uv?ng.attributes.uv.array:null;
  var tint=p[11]||[1,1,1];
  for(var v=0;v<pa.length/3;v++){
   pos.push(pa[v*3],pa[v*3+1],pa[v*3+2]);
   nor.push(na[v*3],na[v*3+1],na[v*3+2]);
   uv.push(ua?ua[v*2]:0,ua?ua[v*2+1]:0);
   col.push(tint[0],tint[1],tint[2]);
  }
  if(ng!==g&&ng.dispose)ng.dispose();if(g.dispose)g.dispose();
 });
 var geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 if(geo.computeBoundingSphere)geo.computeBoundingSphere();
 var mesh=new THREE.Mesh(geo,material);
 mesh.name='Face_'+matName;mesh.castShadow=false;mesh.frustumCulled=false;
 mesh.userData.noShadow=true;
 return mesh;
}
function buildFaceGroup(THREE,spec){
 var C=spec.colors;
 var mats={
  skin:new THREE.MeshStandardMaterial({color:C.skin,roughness:.55,metalness:0,vertexColors:true}),
  hair:new THREE.MeshStandardMaterial({color:C.hair,roughness:.92,metalness:0,vertexColors:true}),
  beard:new THREE.MeshStandardMaterial({color:C.beard,roughness:.95,metalness:0,vertexColors:true}),
  beardLight:new THREE.MeshStandardMaterial({color:C.beard,roughness:.95,metalness:0,transparent:true,opacity:.5}),
  eyeW:new THREE.MeshStandardMaterial({color:C.eyeW||'#f7f2e9',roughness:.22,metalness:0}),
  iris:new THREE.MeshStandardMaterial({color:C.eye,roughness:.2,metalness:0}),
  pupil:new THREE.MeshStandardMaterial({color:'#0d0b09',roughness:.2,metalness:0}),
  lip:new THREE.MeshStandardMaterial({color:C.lip,roughness:.42,metalness:0,vertexColors:true}),
  mouth:new THREE.MeshStandardMaterial({color:C.mouth,roughness:.6,metalness:0}),
  mark:new THREE.MeshStandardMaterial({color:C.mark,roughness:.7,metalness:0}),
  scar:new THREE.MeshStandardMaterial({color:C.scar,roughness:.65,metalness:0}),
  dimple:new THREE.MeshStandardMaterial({color:C.dimple,roughness:.7,metalness:0}),
  nostril:new THREE.MeshStandardMaterial({color:C.nostril,roughness:.8,metalness:0}),
  glasses:new THREE.MeshStandardMaterial({color:C.glasses,roughness:.35,metalness:.35}),
  lens:new THREE.MeshStandardMaterial({color:C.lens,roughness:.12,metalness:.1,
   transparent:true,opacity:spec.params&&(spec.params.glassesStyle===4||spec.params.glassesStyle===7)?.92:.28}),
  earring:new THREE.MeshStandardMaterial({color:C.earring,roughness:.25,metalness:.85}),
  hat:new THREE.MeshStandardMaterial({color:C.hat,roughness:.85,metalness:0}),
  headband:new THREE.MeshStandardMaterial({color:C.headband,roughness:.8,metalness:0})
 };
 var byMat={};
 spec.parts.concat(spec.hair,spec.beard).forEach(function(p){
  (byMat[p[1]]=byMat[p[1]]||[]).push(p)});
 var grp=new THREE.Group();grp.name='FaceEditor';
 Object.keys(byMat).forEach(function(k){
  if(byMat[k].length)grp.add(mergedMesh(THREE,byMat[k],k,mats[k]||mats.skin))});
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
 var dc=derivedColors(skin);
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
 if(p.beardStyle===12)s.push('<path d="M32 60 Q34 '+(chinY+8)+' 50 '+(chinY+10)+' Q66 '+(chinY+8)+' 68 60 Q60 76 50 76 Q40 76 32 60 Z" fill="'+bc+'"/>');
 else if(p.beardStyle===13)s.push('<ellipse cx="50" cy="'+(chinY+1)+'" rx="8" ry="13" fill="'+bc+'"/>');
 if(p.beardStyle===8)s.push('<ellipse cx="50" cy="78" rx="4" ry="6" fill="'+bc+'"/>');
 else if(p.beardStyle===9)s.push('<path d="M'+(50-fw*.85)+' 56 Q50 '+(chinY+10)+' '+(50+fw*.85)+
   ' 56 L'+(50+fw*.7)+' 62 Q50 '+(chinY+4)+' '+(50-fw*.7)+' 62 Z" fill="'+bc+'"/>'+
   '<ellipse cx="50" cy="'+(chinY+2)+'" rx="8" ry="12" fill="'+bc+'"/>');
 else if(p.beardStyle===10)s.push('<path d="M'+(50-fw*.92)+' 50 Q50 '+(chinY+9)+' '+(50+fw*.92)+
   ' 50 L'+(50+fw*.78)+' 60 Q50 '+(chinY+2)+' '+(50-fw*.78)+' 60 Z" fill="'+bc+'"/>');
 else if(p.beardStyle===11)[-1,1].forEach(function(sd){
   s.push('<ellipse cx="'+(50+sd*fw*.88)+'" cy="62" rx="7" ry="16" fill="'+bc+'"/>')});
 if([1,2,3,4,6,7,9,12,13].indexOf(p.beardStyle)>=0) /* شارب */
  s.push('<ellipse cx="50" cy="68.5" rx="'+(mw*.85)+'" ry="2.4" fill="'+bc+'"/>');
 [-1,1].forEach(function(sd){ /* احمرار وجنة + خط ابتسامة */
  s.push('<ellipse cx="'+(50+sd*fw*.58)+'" cy="60" rx="7" ry="4.5" fill="'+dc.cheek+'" opacity=".55"/>');
  s.push('<path d="M'+(50+sd*10)+' 60 Q'+(50+sd*13)+' 66 '+(50+sd*(mw+2))+' 71" fill="none" stroke="'+
    dc.dimple+'" stroke-width="1.3" opacity="'+(.3+.35*(p.smileLine*.5+.5))+'" stroke-linecap="round"/>')});
 s.push('<path d="M50 '+(chinY-7)+' L50 '+(chinY-1-2*p.chinCleft)+'" stroke="'+dc.dimple+
   '" stroke-width="1.4" opacity="'+(.25+.45*(p.chinCleft*.5+.5))+'" stroke-linecap="round"/>');
 /* أنف/فم/عيون/حواجب */
 s.push('<path d="M50 50 L'+(50-noseW)+' '+(50+noseL)+' Q50 '+(53+noseL)+' '+(50+noseW)+' '+(50+noseL)+
   '" fill="none" stroke="'+dc.dimple+'" stroke-width="1.8" stroke-linecap="round"/>');
 s.push('<ellipse cx="50" cy="72" rx="'+mw+'" ry="'+lip+'" fill="'+(p.lipColor||dc.lip)+'"/>');
 if(p.mouthOpen>.08){var mo=p.mouthOpen;
  s.push('<ellipse cx="50" cy="'+(72.5+2*mo)+'" rx="'+(mw*.72)+'" ry="'+(3.4*mo)+'" fill="'+dc.mouth+'"/>'+
   '<rect x="'+(50-mw*.6)+'" y="70.6" width="'+(mw*1.2)+'" height="'+(2.6*mo)+'" rx="1" fill="#f7f2e9"/>')}
 [-1,1].forEach(function(sd){
  var bl=6*(1+.38*p.browLen);
  var eyS=50+sd*p.faceAsym*1.6,erS=1+.45*p.eyeRound;
  if(p.eyeBag>.05)s.push('<ellipse cx="'+(50+sd*gap)+'" cy="'+(eyS+es*1.15)+'" rx="'+(es*1.5)+
    '" ry="'+(es*.55*p.eyeBag)+'" fill="'+dc.dimple+'" opacity=".5"/>');
  s.push('<ellipse cx="'+(50+sd*gap)+'" cy="'+(eyS-1)+'" rx="'+(es*1.8)+'" ry="'+(es*1.25*erS)+
    '" fill="'+dc.dimple+'" opacity="'+(.14+.2*(p.eyeDepth*.5+.5))+'"/>');
  s.push('<ellipse cx="'+(50+sd*gap)+'" cy="'+eyS+'" rx="'+(es*1.5*(1-.12*p.eyeRound))+'" ry="'+(es*erS)+'" fill="'+dc.eyeW+'"/>');
  s.push('<ellipse cx="'+(50+sd*gap)+'" cy="'+eyS+'" rx="'+(es*.62)+'" ry="'+(es*.62*(1+.3*p.eyeRound))+'" fill="'+p.eyeColor+'"/>');
  s.push('<circle cx="'+(50+sd*gap)+'" cy="'+eyS+'" r="'+(es*.3)+'" fill="#0d0b09"/>');
  s.push('<circle cx="'+(50+sd*gap-es*.22)+'" cy="'+(eyS-es*.28)+'" r="'+(es*.16)+'" fill="#ffffff"/>');
  s.push('<path d="M'+(50+sd*gap-es*1.45)+' '+(eyS-1)+' Q'+(50+sd*gap)+' '+(eyS-es*1.25*erS)+' '+
    (50+sd*gap+es*1.45)+' '+(eyS-1)+'" fill="none" stroke="'+hair+'" stroke-width="1.5" stroke-linecap="round"/>');
  s.push('<path d="M'+(50+sd*gap-bl)+' '+(browY+ (sd<0?tilt:-tilt)*-1)+' L'+(50+sd*gap+bl)+' '+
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
 else if(cut===25)
  s.push('<path d="M'+(50-fw-2)+' 52 Q'+(50-fw-4)+' 8 50 6 Q'+(50+fw+4)+' 8 '+(50+fw+2)+' 52 '+
   'Q'+(50+fw*.55)+' 26 50 24 Q'+(50-fw*.55)+' 26 '+(50-fw-2)+' 52 Z" fill="'+hair+'"/>');
 else if(cut===31)s.push('<path d="M'+(50-fw-2)+' 40 Q'+(50-fw-4)+' -8 50 -10 Q'+(50+fw+4)+' -8 '+(50+fw+2)+' 40 L'+(50+fw-5)+' 26 Q50 8 '+(50-fw+5)+' 26 Z" fill="'+hair+'"/>');
 else if(cut===33)s.push('<circle cx="50" cy="24" r="'+(30*hv)+'" fill="'+hair+'"/>');
 else if(cut===34)s.push('<path d="M'+(50-fw-5)+' 66 L'+(50-fw-3)+' 32 Q50 -4 '+(50+fw+3)+' 32 L'+(50+fw+5)+' 66 L'+(50+fw-4)+' 58 L'+(50+fw-5)+' 36 Q50 16 '+(50-fw+5)+' 36 L'+(50-fw+4)+' 58 Z" fill="'+hair+'"/>');
 else if(cut!==2)
  s.push('<path d="M'+(50-fw-2)+' '+(cut===19?52:38+3*p.hairLine)+' Q50 '+(0-8*p.hairVol)+' '+(50+fw+2)+' '+
   (cut===19?52:38)+' L'+(50+fw-5)+' 28 Q50 '+(14-4*p.hairLen)+' '+(50-fw+5)+' 28 Z" fill="'+hair+'"/>');
 /* علامات مميزة */
 var markC=dc.mark;
 if(p.freckles){[[42,58],[46,60],[50,59],[54,60],[58,58],[44,62],[56,62],[48,57],[52,57]]
   .forEach(function(q){s.push('<circle cx="'+q[0]+'" cy="'+q[1]+'" r="1" fill="'+markC+'" opacity=".8"/>')});
  if(p.freckles===2)[[40,38],[46,34],[54,34],[60,38],[38,64],[62,64],[50,54]]
   .forEach(function(q){s.push('<circle cx="'+q[0]+'" cy="'+q[1]+'" r="1.1" fill="'+markC+'" opacity=".85"/>')})}
 if(p.mole){var mp=[[0,0],[64,60],[36,60],[56,82],[38,34],[60,68],[54,56],[70,54],[66,78]][p.mole];
  if(mp)s.push('<circle cx="'+mp[0]+'" cy="'+mp[1]+'" r="1.8" fill="'+markC+'"/>')}
 if(p.scar===1)s.push('<path d="M34 58 L39 68" stroke="'+dc.scar+'" stroke-width="1.6" stroke-linecap="round"/>');
 if(p.scar===2)s.push('<path d="M58 28 L63 37" stroke="'+dc.scar+'" stroke-width="1.6" stroke-linecap="round"/>');
 if(p.scar===3)s.push('<path d="M43 80 L47 88" stroke="'+dc.scar+'" stroke-width="1.6" stroke-linecap="round"/>');
 if(p.dimples)[-1,1].forEach(function(sd){
  s.push('<circle cx="'+(50+sd*(mw+3))+'" cy="71" r="1.6" fill="'+dc.dimple+'"/>')});
 if(p.earring){var esides=p.earring===2?[-1,1]:[-1];
  esides.forEach(function(sd){s.push(p.earring===3
   ?'<circle cx="'+(50+sd*earX)+'" cy="61" r="2" fill="'+p.earringColor+'"/>'
   :p.earring===5?'<circle cx="'+(50+sd*earX)+'" cy="58" r="1.8" fill="'+p.earringColor+'"/>'+
     '<circle cx="'+(50+sd*earX)+'" cy="64" r="1.6" fill="'+p.earringColor+'"/>'
   :p.earring===6?'<rect x="'+(50+sd*earX-1.2)+'" y="56" width="2.4" height="11" rx="1.2" fill="'+p.earringColor+'"/>'
   :p.earring===4?'<circle cx="'+(50+sd*earX)+'" cy="60" r="1.8" fill="'+p.earringColor+'"/>'+
     '<ellipse cx="'+(50+sd*earX)+'" cy="67" rx="2.6" ry="4.4" fill="'+p.earringColor+'"/>'
   :'<circle cx="'+(50+sd*earX)+'" cy="63" r="3.4" fill="none" stroke="'+p.earringColor+'" stroke-width="1.6"/>')})}
 /* إكسسوارات فوق الشعر */
 if(p.headband){var hbW=p.headband===2?13:7;
  s.push('<path d="M'+(50-fw-1)+' 38 Q50 14 '+(50+fw+1)+' 38 L'+(50+fw+1)+' '+(38-hbW)+' Q50 '+(14-hbW)+' '+(50-fw-1)+' '+(38-hbW)+' Z" fill="'+p.headbandColor+'"/>');
  if(p.headband===3)s.push('<circle cx="'+(50+fw-2)+'" cy="26" r="4" fill="'+p.headbandColor+'"/>'+
   '<path d="M'+(50+fw-2)+' 28 l7 14 l-6 2 l-4-12 Z" fill="'+p.headbandColor+'"/>')}
 if(p.hatStyle===1||p.hatStyle===2){
  s.push('<path d="M'+(50-fw-2)+' 34 Q50 0 '+(50+fw+2)+' 34 Z" fill="'+p.hatColor+'"/>');
  if(p.hatStyle===1)s.push('<ellipse cx="50" cy="35" rx="'+(fw*.85)+'" ry="4.5" fill="'+shade(p.hatColor,.8)+'"/>');
 }else if(p.hatStyle===3){
  s.push('<path d="M'+(50-fw-2)+' 36 Q50 -2 '+(50+fw+2)+' 36 Z" fill="'+p.hatColor+'"/>'+
   '<rect x="'+(50-fw-2)+'" y="30" width="'+(2*fw+4)+'" height="7" rx="3" fill="'+shade(p.hatColor,.78)+'"/>'+
   '<circle cx="50" cy="6" r="5" fill="'+p.hatColor+'"/>');
 }else if(p.hatStyle===4){
  s.push('<path d="M'+(50-fw*.8)+' 32 Q50 2 '+(50+fw*.8)+' 32 Z" fill="'+p.hatColor+'"/>'+
   '<ellipse cx="50" cy="34" rx="'+(fw+9)+'" ry="5.5" fill="'+shade(p.hatColor,.85)+'"/>');
 }else if(p.hatStyle===5){
  s.push('<path d="M'+(50-fw*.78)+' 30 Q50 0 '+(50+fw*.78)+' 30 Z" fill="'+p.hatColor+'"/>'+
   '<rect x="'+(50-fw*.78)+'" y="24" width="'+(fw*1.56)+'" height="6" fill="'+shade(p.hatColor,.7)+'"/>'+
   '<ellipse cx="50" cy="32" rx="'+(fw+8)+'" ry="4.5" fill="'+shade(p.hatColor,.88)+'"/>');
 }else if(p.hatStyle===6){
  s.push('<path d="M'+(50-fw-1)+' 32 Q50 8 '+(50+fw+1)+' 32 Q50 24 '+(50-fw-1)+' 32 Z" fill="'+p.hatColor+'"/>'+
   '<ellipse cx="50" cy="34" rx="'+(fw*.62)+'" ry="3.6" fill="'+shade(p.hatColor,.8)+'"/>');
 }else if(p.hatStyle===7){
  s.push('<path d="M'+(50-fw-1)+' 34 Q50 16 '+(50+fw+1)+' 34 L'+(50+fw+1)+' 27 Q50 10 '+(50-fw-1)+' 27 Z" fill="'+p.hatColor+'"/>'+
   '<ellipse cx="50" cy="36" rx="'+(fw*.8)+'" ry="4.2" fill="'+shade(p.hatColor,.8)+'"/>');
 }else if(p.hatStyle===8){
  s.push('<path d="M'+(50-fw-2)+' 36 Q50 2 '+(50+fw+2)+' 36 L'+(50+fw-3)+' 29 Q50 12 '+(50-fw+3)+' 29 Z" fill="'+p.hatColor+'"/>'+
   '<circle cx="'+(50-fw-1)+'" cy="34" r="3.6" fill="'+shade(p.hatColor,.85)+'"/>');
 }
 if(p.glassesStyle===7){
  s.push('<rect x="'+(50-gap-11)+'" y="42" width="'+(2*gap+22)+'" height="15" rx="7" fill="#14181e" opacity=".92"/>'+
   '<path d="M'+(50-gap-8)+' 45 l12 9 M'+(50+2)+' 45 l12 9" stroke="#ffffff" stroke-width="2" opacity=".5"/>');
 }else if(p.glassesStyle){
  [-1,1].forEach(function(sd){
   var gx=50+sd*gap;
   if(p.glassesStyle===4)s.push('<circle cx="'+gx+'" cy="50" r="8.5" fill="#14181e" opacity=".92"/>');
   else if(p.glassesStyle===3)s.push('<rect x="'+(gx-10)+'" y="44" width="20" height="11" rx="5" fill="'+p.glassesColor+'" opacity=".85"/>');
   else if(p.glassesStyle===5)s.push('<ellipse cx="'+gx+'" cy="51" rx="8" ry="10" fill="#bcd7e8" fill-opacity=".25" stroke="'+p.glassesColor+'" stroke-width="2"/>');
   else if(p.glassesStyle===6)s.push('<rect x="'+(gx-9.5)+'" y="45" width="19" height="10" rx="2" fill="#bcd7e8" fill-opacity=".25" stroke="'+p.glassesColor+'" stroke-width="1.8"/>');
   else if(p.glassesStyle===8)s.push('<path d="M'+(gx-9)+' 44 h18" stroke="'+p.glassesColor+'" stroke-width="2.6" stroke-linecap="round"/>'+
     '<path d="M'+(gx-8.5)+' 45 a8.5 8 0 0 0 17 0 Z" fill="#bcd7e8" fill-opacity=".25" stroke="'+p.glassesColor+'" stroke-width="1.4"/>');
   else if(p.glassesStyle===2)s.push('<rect x="'+(gx-8.5)+'" y="42" width="17" height="15" rx="2" fill="#bcd7e8" fill-opacity=".25" stroke="'+p.glassesColor+'" stroke-width="2"/>');
   else s.push('<circle cx="'+gx+'" cy="50" r="8.5" fill="#bcd7e8" fill-opacity=".25" stroke="'+p.glassesColor+'" stroke-width="2"/>');
  });
  s.push('<path d="M'+(50-gap+8)+' 47 L'+(50+gap-8)+' 47" stroke="'+p.glassesColor+'" stroke-width="2"/>');
 }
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
/* [الاسم, وجه, بشرة, شعر] — وجوه مختلفة فعلًا كنقطة بداية */
var PRESETS=[
 ['افتراضي',{},'#d2a679','#1c120c'],
 ['نجم عربي',{faceShape:.25,jaw:.55,jawAngle:.5,chinPro:.35,browThick:.7,browTilt:.3,
   noseBridge:.45,noseHgt:.4,eyeSize:-.1,cheekPro:.35,hairCut:21,beardStyle:2,
   eyeColor:'#3a2415'},'#c68642','#151515'],
 ['فك قوي',{jaw:.85,jawAngle:.7,faceWid:.35,faceShape:.5,chin:.4,chinWid:.5,
   browTilt:.4,cheek:.3,neckWid:.6,hairCut:1,beardStyle:1},'#e3a67c','#2e2118'],
 ['ملامح ناعمة',{jaw:-.6,faceWid:-.3,faceShape:-.35,cheek:.45,cheekHgt:.4,eyeSize:.45,
   eyeTilt:.3,lipFull:.45,lipLower:.35,noseWid:-.35,noseTip:-.3,dimples:1,hairCut:18,
   eyeColor:'#6b4423'},'#f0b08c','#45301e'],
 ['أنف بارز',{noseLen:.75,noseHgt:.8,noseBridge:.7,noseWid:.2,forehead:.3,
   foreheadTilt:-.3,browHgt:-.2,hairCut:17,beardStyle:3},'#d2a679','#1c120c'],
 ['عيون واسعة',{eyeSize:.85,eyeGap:.35,eyeTilt:.35,browHgt:.45,browThick:.3,
   browCurve:.5,eyelid:-.4,hairCut:24,eyeColor:'#3f7a4a'},'#eab086','#6b4629'],
 ['وجه طويل',{faceShape:-.85,forehead:.65,chin:.65,faceWid:-.5,jaw:-.25,
   noseLen:.45,neckLen:.5,hairCut:14},'#f6d7b8','#8a4b1f'],
 ['وجه مستدير',{faceShape:.8,faceWid:.55,cheek:.75,cheekPro:.5,jaw:-.3,chin:-.4,
   eyeSize:.2,mouthWid:.3,dimples:1,hairCut:6,beardStyle:7},'#a0693a','#151515'],
 ['رياضي حاد',{jaw:.6,jawAngle:.85,cheekPro:.65,cheekHgt:.5,browTilt:.55,browThick:.5,
   eyeSize:-.25,eyelid:.35,noseBridge:.4,neckWid:.75,hairCut:12,beardStyle:2,
   scar:1},'#a56a3e','#0d0d0d'],
 ['شاب مجعّد',{hairCut:22,hairVol:.6,eyeSize:.3,browThick:.45,lipFull:.5,lipLower:.4,
   noseWid:.45,nostril:.4,freckles:1,mole:1,earring:1,eyeColor:'#14100c'},'#96603a','#0d0d0d'],
 ['أشقر شمالي',{faceShape:-.4,forehead:.4,browThick:-.3,browCurve:.3,eyeSize:.25,
   eyeGap:.2,noseLen:.3,noseWid:-.4,chinPro:.3,hairCut:13,hairVol:.3,
   eyeColor:'#3a6ea8',freckles:1},'#ffe9d2','#d8c58a'],
 ['مخضرم',{forehead:.5,foreheadTilt:.4,browThick:.6,browHgt:-.35,eyelid:.6,
   noseLen:.4,noseTip:.45,cheekPro:-.3,jaw:.3,hairCut:2,beardStyle:6,beardLen:.7,
   beardColor:'#b8b8b8',scar:2},'#c68642','#6b6b6b'],
 ['نجم بنظارة',{eyeSize:.15,browCurve:.4,cheekHgt:.3,mouthCorner:.35,glassesStyle:1,
   glassesColor:'#3a2a1a',hairCut:15,mole:6,eyeColor:'#9a6b2f'},'#e3a67c','#2e2118'],
 ['قمحي مصري',{faceShape:.15,jaw:.45,jawAngle:.45,browThick:.65,browLen:.4,
   noseBridge:.35,noseCurve:.25,eyeDepth:.3,cheekPro:.3,smileLine:.35,
   hairCut:26,hairLine:.2,beardStyle:10,eyeColor:'#3a2415'},'#c68642','#151515'],
 ['أسمر متوازن',{jaw:.5,cheek:.4,cheekHgt:.45,lipFull:.55,lipLower:.45,
   noseWid:.5,nostril:.45,browThick:.55,eyeSize:.15,hairCut:30,beardStyle:8,
   earring:4,eyeColor:'#14100c'},'#865434','#0d0d0d'],
 ['فاتح هادئ',{faceShape:-.3,forehead:.35,browThick:-.15,browCurve:.45,browLen:.3,
   eyeSize:.3,eyeTilt:.2,noseWid:-.3,noseCurve:-.35,chinCleft:.5,freckles:1,
   hairCut:28,hairVol:.25,eyeColor:'#5a8ac8'},'#fbe0c2','#a86a34'],
 ['ستارة شبابية',{eyeSize:.35,eyelid:.2,browHgt:-.15,mouthCorner:.3,dimples:1,
   hairCut:25,hairLen:.35,hairLine:-.2,mole:2,eyeColor:'#6b4423'},'#ecb183','#1c120c'],
 ['مرساة كلاسيك',{jaw:.65,jawAngle:.6,chinPro:.4,browTilt:.35,noseHgt:.35,
   hairCut:14,beardStyle:9,beardLen:.3,eyeColor:'#8a5a2a'},'#b57a4a','#2e2118'],
 ['طيّار واثق',{cheekPro:.5,browThick:.4,smileLine:.5,chinCleft:.35,
   glassesStyle:5,glassesColor:'#d8a838',hairCut:27,beardStyle:7,
   eyeColor:'#2a4a6a'},'#d89a63','#151515'],
 ['كابتن هادئ',{jaw:.35,jawAngle:.4,browThick:.4,browCurve:.3,eyeSize:.1,
   mouthCorner:.25,smileLine:.3,hairCut:31,beardStyle:2,beardDensity:.3,
   eyeColor:'#3a2415'},'#b57a4a','#151515'],
 ['مهاجم شرس',{jaw:.7,jawAngle:.8,browTilt:.7,browThick:.6,eyeSize:-.2,
   eyelid:.4,mouthOpen:.3,scar:3,hairCut:34,beardStyle:12,neckWid:.55,
   eyeColor:'#14100c'},'#96603a','#0d0d0d'],
 ['صانع لعب',{eyeRound:.55,eyeSize:.4,faceAsym:.3,freckles:2,mole:7,
   cheekHgt:.4,lipFull:.3,hairCut:32,eyeColor:'#9a6b2f'},'#ecb183','#2e2118'],
 ['حارس عملاق',{faceWid:.55,faceShape:.45,jaw:.6,neckWid:.9,adamApple:.7,
   browThick:.6,forehead:.3,hairCut:12,beardStyle:1,beardDensity:.5,
   eyeColor:'#6b4423'},'#f2c294','#6b4629'],
 ['نجم سوشيال',{cheekPro:.45,lipFull:.5,lipLower:.4,lipColor:'#c86a5a',
   hatStyle:8,hatColor:'#c82e2e',earring:5,hairCut:33,hairVol:.4,
   eyeColor:'#14100c'},'#75482e','#0d0d0d'],
 ['أنيق مخضرم',{forehead:.4,eyeBag:.45,browCurve:.35,noseCurve:.3,
   glassesStyle:8,glassesColor:'#3a2a1a',hairCut:14,beardStyle:13,
   beardColor:'#6b6b6b',eyeColor:'#4a7a8a'},'#d89a63','#45301e']];
function presetFace(i){
 var pr=PRESETS[clamp(Math.round(i)||0,0,PRESETS.length-1)];
 return {name:pr[0],face:sanitizeFace(pr[1],{}),skin:pr[2],hair:pr[3]};
}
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
 '#feTabs{display:flex;gap:6px;overflow-x:auto;padding:10px 2px 2px;scrollbar-width:none}',
 '#feTabs::-webkit-scrollbar{display:none}',
 '.feTab{flex:0 0 auto;min-height:44px;padding:9px 15px;border-radius:999px;',
 'border:1.5px solid #2f7bff66;background:#0a1e46;color:#bcd7ff;font-size:14px;cursor:pointer}',
 '.feTab.on{background:linear-gradient(135deg,#19b6ff,#2f7bff);color:#fff;font-weight:800;border-color:#7fd0ff}',
 '.fePanel{display:none}.fePanel.on{display:block}',
 '.feSub{color:#9fc4ff;font-size:13px;margin:10px 0 6px}',
 '#feOpenBtn{width:100%;min-height:56px;margin:10px 0;border-radius:16px;border:1.5px solid #7fd0ff;',
 'background:linear-gradient(135deg,#19b6ff,#2f7bff);color:#fff;font-size:17px;font-weight:800;cursor:pointer}'
 ].join('');
 document.head.appendChild(st);
}
var FE_TABS=[['presets','✨ جاهز'],['الوجه','🧑 الوجه'],['الفك والذقن','🦴 الفك والذقن'],
 ['الأنف','👃 الأنف'],['العيون','👁️ العيون'],['الحواجب','〰️ الحواجب'],['الفم','👄 الفم'],
 ['الأذنين','👂 الأذنين'],['الشعر واللحية','💇 الشعر واللحية'],['marks','✦ علامات'],
 ['acc','🕶️ إكسسوارات'],['colors','🎨 ألوان']];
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

 /* تبويبات + لوحات */
 var tabsBar=el('div');tabsBar.id='feTabs';root.appendChild(tabsBar);
 var panels={};
 FE_TABS.forEach(function(t,i){
  var b=el('button','feTab'+(i===0?' on':''),t[1]);b.dataset.tab=t[0];
  tabsBar.appendChild(b);
  var p=el('div','fePanel'+(i===0?' on':''));p.dataset.panel=t[0];
  panels[t[0]]=p;root.appendChild(p);
 });
 tabsBar.addEventListener('click',function(e){
  var b=e.target.closest('[data-tab]');if(!b)return;
  tabsBar.querySelectorAll('.feTab').forEach(function(x){
   x.classList.toggle('on',x===b)});
  Object.keys(panels).forEach(function(k){
   panels[k].classList.toggle('on',k===b.dataset.tab)});
 });
 function card(tab,title){
  var c=el('div','feCard','<h3>'+title+'</h3>');panels[tab].appendChild(c);return c}
 function chipRow(parent,items,field,swatch){
  var wrap=el('div','feChips');
  items.forEach(function(it,i){
   var b,val=swatch?it[0]:i;
   if(swatch){b=el('button','feSwatch');b.style.background=it[0]||'#888';
    b.title=it[1]||it[0];b.setAttribute('aria-label',it[1]||it[0]);
    if(!it[0]){b.textContent='✕';b.style.color='#fff'}}
   else b=el('button','feChip',it[1]);
   b.dataset.field=field;b.dataset.val=val;wrap.appendChild(b)});
  parent.appendChild(wrap);return wrap;
 }
 function sub(parent,text){parent.appendChild(el('div','feSub',text))}

 var presetCard=card('presets','✨ ملامح جاهزة — نقطة بداية ثم عدّل');
 var presetChips=el('div','feChips');
 PRESETS.forEach(function(pr,i){
  var b=el('button','feChip',pr[0]);b.dataset.preset=i;presetChips.appendChild(b)});
 presetCard.appendChild(presetChips);

 /* منزلقات مجمّعة بالتبويبات */
 var sliderInputs={},sections={};
 SLIDERS.forEach(function(s){
  if(!sections[s[0]])sections[s[0]]=card(s[0],s[0]);
  var row=el('div','feRow');
  var lab=el('label',null,s[2]);
  var inp=el('input');inp.type='range';inp.min=-100;inp.max=100;inp.step=1;
  inp.dataset.key=s[1];inp.setAttribute('aria-label',s[2]);
  var out=el('output',null,'0');
  row.appendChild(lab);row.appendChild(inp);row.appendChild(out);
  sections[s[0]].appendChild(row);
  sliderInputs[s[1]]={inp:inp,out:out};
 });

 var hairCard=card('الشعر واللحية','💇 قصّة الشعر ('+HAIR_CUTS.length+' قصّة)');
 chipRow(hairCard,HAIR_CUTS,'hairCut');
 var beardCard=card('الشعر واللحية','🧔 اللحية والشارب');
 chipRow(beardCard,BEARDS,'beardStyle');

 var marksCard=card('marks','✦ علامات مميزة');
 sub(marksCard,'النمش');chipRow(marksCard,[['off','بدون'],['light','خفيف'],['heavy','كثيف']],'freckles');
 sub(marksCard,'الغمازات');chipRow(marksCard,[['off','بدون'],['on','غمازات']],'dimples');
 sub(marksCard,'ندبة خفيفة');
 chipRow(marksCard,[['none','بدون'],['cheek','على الخد'],['forehead','على الجبهة'],['chin','على الذقن']],'scar');
 sub(marksCard,'شامة — اختر الموضع');chipRow(marksCard,MOLES,'mole');

 var accCard=card('acc','🕶️ نظارة');
 chipRow(accCard,GLASSES,'glassesStyle');sub(accCard,'لون الإطار');
 chipRow(accCard,ACC_COLORS.map(function(c){return[c,c]}),'glassesColor',true);
 var earCard=card('acc','💎 قرط');
 chipRow(earCard,EARRINGS,'earring');sub(earCard,'لون القرط');
 chipRow(earCard,ACC_COLORS.map(function(c){return[c,c]}),'earringColor',true);
 var hatCard=card('acc','🧢 كاب / قبعة');
 chipRow(hatCard,HATS,'hatStyle');sub(hatCard,'لون القبعة');
 chipRow(hatCard,ACC_COLORS.map(function(c){return[c,c]}),'hatColor',true);
 var bandCard=card('acc','🎽 عصابة رأس');
 chipRow(bandCard,[['off','بدون'],['thin','رفيعة'],['wide','عريضة'],['knot','بعقدة']],'headband');sub(bandCard,'لون العصابة');
 chipRow(bandCard,ACC_COLORS.map(function(c){return[c,c]}),'headbandColor',true);

 var eyeCard=card('colors','👁️ لون العيون');chipRow(eyeCard,EYE_COLORS,'eyeColor',true);
 var skinCard=card('colors','🎨 لون البشرة');
 chipRow(skinCard,SKINS.map(function(c){return[c,c]}),'__skin',true);
 var hairColCard=card('colors','🎨 لون الشعر');
 chipRow(hairColCard,HAIR_COLORS.map(function(c){return[c,c]}),'__hair',true);
 var lipCard=card('colors','👄 لون الشفاه');chipRow(lipCard,LIP_COLORS,'lipColor',true);
 var beardColCard=card('colors','🧔 لون اللحية (✕ = مثل الشعر)');
 chipRow(beardColCard,[['','مثل الشعر']].concat(
  HAIR_COLORS.map(function(c){return[c,c]})),'beardColor',true);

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
  sliderInputs:sliderInputs,yaw:0,pitch:.06,dist:.62,dirty:true,raf:0};

 SLIDER_KEYS.forEach(function(k){
  if(!sliderInputs[k])return;
  sliderInputs[k].inp.addEventListener('input',function(e){
   ui.p[k]=clamp(e.target.value/100,-1,1);
   /* كل منزلق له أثر مرئي فورًا: طول اللحية يفعّل لحية، وطول/حجم الشعر يلغي الحلاقة */
   if((k==='beardLen'||k==='beardDensity')&&ui.p.beardStyle===0)ui.p.beardStyle=1;
   if((k==='hairLen'||k==='hairVol')&&ui.p.hairCut===2)ui.p.hairCut=0;
   refreshControls();
   sliderInputs[k].out.textContent=e.target.value;markDirty()})});
 presetChips.addEventListener('click',function(e){
  var b=e.target.closest('[data-preset]');if(!b)return;
  var pr=presetFace(+b.dataset.preset);
  ui.p=pr.face;ui.skin=pr.skin;ui.hair=pr.hair;
  refreshControls();markDirty()});
 root.addEventListener('click',function(e){
  var b=e.target.closest('[data-field]');if(!b)return;
  var f=b.dataset.field,v=b.dataset.val;
  if(f==='__skin')ui.skin=v;
  else if(f==='__hair')ui.hair=v;
  else if(/Color$/.test(f))ui.p[f]=v;
  else ui.p[f]=+v;
  refreshControls();markDirty()});
 btnSave.addEventListener('click',function(){
  save(ui.p,{skin:ui.skin,hair:ui.hair});
  if(typeof W.toast==='function')W.toast('تم حفظ وجه لاعبك ✔');
  close()});
 btnRand.addEventListener('click',function(){
  var r=function(){return Math.round((Math.random()*1.4-.7)*100)/100};
  SLIDER_KEYS.forEach(function(k){if(!/hair|beard/.test(k))ui.p[k]=r()});
  ui.p.hairCut=Math.floor(Math.random()*HAIR_CUTS.length);
  ui.p.beardStyle=Math.floor(Math.random()*BEARDS.length);
  ui.p.eyeColor=EYE_COLORS[Math.floor(Math.random()*EYE_COLORS.length)][0];
  ui.p.freckles=Math.random()<.3?(Math.random()<.4?2:1):0;ui.p.dimples=Math.random()<.3?1:0;
  ui.p.scar=Math.random()<.18?1+Math.floor(Math.random()*3):0;
  ui.p.mole=Math.random()<.4?1+Math.floor(Math.random()*(MOLES.length-1)):0;
  ui.p.glassesStyle=Math.random()<.25?1+Math.floor(Math.random()*(GLASSES.length-1)):0;
  ui.p.hatStyle=Math.random()<.2?1+Math.floor(Math.random()*(HATS.length-1)):0;
  ui.p.headband=ui.p.hatStyle?0:(Math.random()<.25?1+Math.floor(Math.random()*3):0);
  ui.p.earring=Math.random()<.25?1+Math.floor(Math.random()*(EARRINGS.length-1)):0;
  ui.skin=SKINS[Math.floor(Math.random()*SKINS.length)];
  ui.hair=HAIR_COLORS[Math.floor(Math.random()*HAIR_COLORS.length)];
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
  if(!ui.sliderInputs[k])return;
  var v=Math.round(clamp(ui.p[k],-1,1)*100);
  ui.sliderInputs[k].inp.value=v;ui.sliderInputs[k].out.textContent=v});
 ui.root.querySelectorAll('[data-field]').forEach(function(b){
  var f=b.dataset.field;
  var cur=f==='__skin'?ui.skin:f==='__hair'?ui.hair:ui.p[f];
  b.classList.toggle('on',String(b.dataset.val)===String(cur))});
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
 try{var wo=W.WARDROBE&&W.WARDROBE.getOutfit&&W.WARDROBE.getOutfit();
  if(wo&&wo.colors&&isHex(wo.colors.top))kit=wo.colors.top}catch(e){}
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
  HAIR_CUTS:HAIR_CUTS,BEARDS:BEARDS,EYE_COLORS:EYE_COLORS,SKINS:SKINS,
  HAIR_COLORS:HAIR_COLORS,LIP_COLORS:LIP_COLORS,ACC_COLORS:ACC_COLORS,
  GLASSES:GLASSES,EARRINGS:EARRINGS,HATS:HATS,MOLES:MOLES,PRESETS:PRESETS,
  presetFace:presetFace,marksPartsFor:marksPartsFor,
  accessoryPartsFor:accessoryPartsFor,
  sanitizeFace:sanitizeFace,computeFace:computeFace,lumHex:lumHex,derivedColors:derivedColors,
  hairPartsFor:hairPartsFor,beardPartsFor:beardPartsFor,
  hasSavedFace:hasSavedFace,avatar:avatar}
};
})();
