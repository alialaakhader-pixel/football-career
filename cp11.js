/* cp11: press conference in real 3D, fired after a match.
   Reuses the room + suit rig from the negotiation room and the created player rig.
   Every save field is optional and guarded. */
(function(){
const css=document.createElement('style');css.textContent=`
#pc11{position:fixed;inset:0;z-index:99;background:#05080f;color:#fff;direction:rtl;font-family:inherit}
#pc11 canvas{display:block;width:100%;height:100%}
#pc11 .bar{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:linear-gradient(#000a,#0000);font-size:13px;z-index:6}
#pc11 .dlg{position:absolute;left:0;right:0;bottom:0;padding:14px 16px 18px;background:linear-gradient(#0000,#000d 42%);z-index:3}
#pc11 .who{font-size:12px;color:#ffd23f;margin-bottom:6px}
#pc11 .say{font-size:15px;line-height:1.6;margin-bottom:10px;max-width:900px}
#pc11 .opts{display:flex;flex-direction:column;gap:8px}
#pc11 .o{background:#101c3a;border:1px solid #2c3d70;color:#fff;border-radius:12px;padding:9px 13px;font-size:13px;font-family:inherit;text-align:right;cursor:pointer}
#pc11 .o b{color:#ffd23f}
#pc11 .skip{background:#0006;border:1px solid #ffffff33;color:#fff;border-radius:10px;padding:6px 12px;font-size:12px;font-family:inherit;cursor:pointer}
#pc11 .ld{position:absolute;inset:0;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;font-size:15px;color:#9fe0b4;background:radial-gradient(120% 90% at 50% 0%,#16345e,#05080f 72%);z-index:4;padding:18px;text-align:center}
#pc11 .ld svg{width:min(560px,92vw);height:auto}
#pc11 .sum{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#000c;z-index:5;text-align:center;padding:18px}
#pc11 .sum b{font-size:24px;color:#ffd23f}
#pc11 .sum .row{font-size:14px;color:#cfe0f5}
#pc11 .sum button{margin-top:8px;background:linear-gradient(135deg,#ffb800,#ff7a00);border:0;border-radius:10px;padding:12px 20px;font-family:inherit;font-weight:800;color:#241500;font-size:14px}
#pc11 .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:2;animation:fl11 1.6s infinite}
@keyframes fl11{0%,92%{opacity:0}94%{opacity:.55}96%{opacity:0}98%{opacity:.35}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){#pc11 .flash{animation:none;opacity:0}}
`;
document.head.appendChild(css);
function esc(s){return String(s==null?'':s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))}
function QS(){try{return S||null}catch(e){return null}}
/* v17: هوية واحدة من career-truth — لا clubs[0] (ريال مدريد) فوق
   الأهلي/الزمالك عند أي فهرس فاسد أو قائمة مرتبة بغير الـid. */
function truthClub(){try{const s=QS();if(s&&window.CAREER_TRUTH)return CAREER_TRUTH.repairIdentity(s)}catch(e){}return null}
function kitCol(){try{const s=QS();if(s&&window.CAREER_TRUTH){const k=CAREER_TRUTH.clubKit(s);if(k)return k.c}}catch(e){}
 try{const c=truthClub();if(c&&c.kit)return c.kit}catch(e){}return '#2a8ae8'}
function clubName(){try{const c=truthClub();if(c&&c.name)return c.name}catch(e){}
 try{if(typeof myClub==='function'){const m=myClub();if(m&&m.name)return m.name}}catch(e){}
 try{const s=QS();if(s&&s.identity&&s.identity.club)return s.identity.club}catch(e){}return 'النادي'}
const QS_TXT=[
 {who:'صحفي — التلفزيون',q:'مستوى الفريق النهاردة كان أقل من المتوقع. مين المسؤول من رأيك؟',
  a:[['أنا أول واحد بيتحمّل المسؤولية. الفريق بيتحسّن وأنا جزء منه',{xp:8,media:2,fans:-1,board:1,morale:1,kind:'lead'}],
     ['المدرب هو اللي بيختار التشكيل، مش أنا',{xp:4,media:4,fans:-3,board:-3,morale:-1,kind:'hot'}],
     ['الخصم كان قوي، ومحصلناش فرصنا. هنشتغل على ده',{xp:6,media:1,fans:1,board:2,morale:2,kind:'calm'}]]},
 {who:'صحفي — الجريدة',q:'جمهورك مستني منك أكتر. إيه اللي هيتغيّر في ماتشك الجاي؟',
  a:[['هجيب أهداف. مش هتكلم كتير، هتشوفوا في الملعب',{xp:10,media:3,fans:3,board:0,morale:1,kind:'conf'}],
     ['هشتغل على التمركز واللمسة الأخيرة كل يوم في التدريب',{xp:9,media:1,fans:1,board:2,morale:2,kind:'calm'}],
     ['الفريق كله لازم يتحسّن، مش أنا لوحدي',{xp:6,media:0,fans:0,board:2,morale:3,kind:'hum'}]]},
 {who:'صحفي — الراديو',q:'فيه كلام عن عرض من نادي أكبر. تحب تقول إيه للناس؟',
  a:[['أنا مركّز مع فريقي، والباقي وكيلي بيتكلم فيه',{xp:7,media:2,fans:2,board:2,morale:0,kind:'lead'}],
     ['أي لاعب بيحلم بمستوى أعلى، وأنا مش استثناء',{xp:5,media:4,fans:-2,board:-2,morale:0,kind:'amb'}],
     ['مش بسمع الكلام ده. أنا هنا وعندي هدف مع الفريق',{xp:8,media:1,fans:3,board:1,morale:2,kind:'hum'}]]}
];
let busy=false;
/* v9: room+suit (12.9MB) parse once per session, not once per conference.
   Templates are cloned per conference (SkeletonUtils), never mutated. */
let __pcAssets=null;
/* The suit is one baked mesh with one texture: his skin tone and hair colour are painted into the
   same atlas as the fabric. These masks re-tone only the skin and hair pixels, keeping the painted
   shading, so the man in the chair has his own skin and hair instead of a stranger's. */
const __suitTexCache={};
try{window.__suitLookTex=suitLookTex}catch(e){}
/* One suit asset, several different men. The whole look is painted into a single atlas, so this
   rebuilds that atlas per person: skin tone, hair and beard colour, shirt colour and suit colour,
   each keeping the painted shading. Same mesh, visibly different people. */
function suitLookTex(TX,tex,o){
 o=o||{};
 const key=[o.skin,o.hair,o.suit,o.shirt].join('|');
 if(__suitTexCache[key])return __suitTexCache[key];
 try{
  const hx=(h)=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(h||''));if(!m)return null;const v=parseInt(m[1],16);return [(v>>16)&255,(v>>8)&255,v&255]};
  const skin=hx(o.skin)||null, hair=hx(o.hair)||null, suit=hx(o.suit)||null, shirt=hx(o.shirt)||null;
  if(!skin&&!hair&&!suit&&!shirt)return tex;
  const img=tex.image;const iw=img.width||img.videoWidth,ih=img.height||img.videoHeight;
  if(!iw||!ih)return tex;
  const w=Math.min(512,iw),h=Math.min(512,ih);
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const cx=cv.getContext('2d');cx.drawImage(img,0,0,w,h);
  const id=cx.getImageData(0,0,w,h),d=id.data;
  const isSkin=(r,g,b)=>(r>150&&r-b>38&&g>112);
  const isHair=(r,g,b)=>(r>=50&&r<170&&r-b>20&&g<120);
  const isShirt=(r,g,b)=>(r>200&&g>200&&b>200);
  const isSuit=(r,g,b)=>(b>r+8&&b>42&&!isSkin(r,g,b)&&!isHair(r,g,b));
  const L=(r,g,b)=>(0.299*r+0.587*g+0.114*b)/255;
  const sum={skin:[0,0],hair:[0,0],suit:[0,0],shirt:[0,0]};
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],l=L(r,g,b);
   if(isSkin(r,g,b)){sum.skin[0]+=l;sum.skin[1]++}
   else if(isHair(r,g,b)){sum.hair[0]+=l;sum.hair[1]++}
   else if(isShirt(r,g,b)){sum.shirt[0]+=l;sum.shirt[1]++}
   else if(isSuit(r,g,b)){sum.suit[0]+=l;sum.suit[1]++}}
  const ref={};for(const k in sum)ref[k]=sum[k][1]?sum[k][0]/sum[k][1]:0.5;
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],l=L(r,g,b);
   let c=null,rr=null;
   if(isSkin(r,g,b)){c=skin;rr=ref.skin}
   else if(isHair(r,g,b)){c=hair;rr=ref.hair}
   else if(isShirt(r,g,b)){c=shirt;rr=ref.shirt}
   else if(isSuit(r,g,b)){c=suit;rr=ref.suit}
   if(!c||!rr)continue;
   const k=Math.min(1.6,l/rr);
   d[i]=Math.min(255,c[0]*k);d[i+1]=Math.min(255,c[1]*k);d[i+2]=Math.min(255,c[2]*k)}
  cx.putImageData(id,0,0);
  const t=new TX.CanvasTexture(cv);t.colorSpace=TX.SRGBColorSpace;
  t.flipY=tex.flipY;t.wrapS=tex.wrapS;t.wrapT=tex.wrapT;t.anisotropy=4;
  __suitTexCache[key]=t;
  const _ks=Object.keys(__suitTexCache);if(_ks.length>24){const old=_ks[0];try{__suitTexCache[old].dispose()}catch(e){}delete __suitTexCache[old]}
  return t;
 }catch(e){window.__suitTintErr=String(e&&e.message||e);return tex}
}
function addRoomHair(THREE,head,look){
 if(!head||look.style==null)return;
 const style=Math.max(0,Math.min(6,Math.round(+look.style||0)));
 if(style===2)return;
 const mat=new THREE.MeshStandardMaterial({color:look.hair||'#2a1a10',roughness:.94});
 const add=(geo,pos,scale)=>{const m=new THREE.Mesh(geo,mat);m.name='BeALegendHairStyle';m.position.set(pos[0],pos[1],pos[2]);m.scale.set(scale[0],scale[1],scale[2]);m.castShadow=true;head.add(m)};
 const sp=new THREE.SphereGeometry(1,16,12);
 if(style===0)add(sp,[0,.105,0],[.145,.075,.145]);
 if(style===1)add(sp,[0,.095,0],[.132,.050,.132]);
 if(style===3)add(sp,[0,.115,0],[.175,.145,.17]);
 if(style===4)add(new THREE.BoxGeometry(1,1,1),[0,.15,0],[.060,.20,.22]);
 if(style===5){add(sp,[0,.10,0],[.15,.08,.15]);add(sp,[-.105,-.015,0],[.052,.15,.07]);add(sp,[.105,-.015,0],[.052,.15,.07]);}
 if(style===6){add(sp,[0,.105,0],[.15,.09,.15]);for(let j=0;j<7;j++){const a=j*Math.PI*2/7;add(new THREE.SphereGeometry(.045,10,8),[Math.cos(a)*.115,.12,Math.sin(a)*.115],[1,1,1]);}}
}
/* v12: وشوش وميكروفونات مرسومة (SVG أصلي) تظهر أثناء التحميل ولو تعذّر الـ3D —
   المؤتمر كان كارت نص على سواد حتى تصل الأصول. */
function pressArt(){
 const face=(x,skin,hair,shirt,mic)=>'<g transform="translate('+x+',118)"><path d="M-34 62 Q0 26 34 62 L38 92 L-38 92 Z" fill="'+shirt+'"/><circle cx="0" cy="0" r="27" fill="'+skin+'"/><path d="M-27 -6 A27 27 0 0 1 27 -6 L27 -14 A27 20 0 0 0 -27 -14 Z" fill="'+hair+'"/><circle cx="-9" cy="2" r="3" fill="#1c1410"/><circle cx="9" cy="2" r="3" fill="#1c1410"/><path d="M-7 14 Q0 19 7 14" stroke="#7a4a30" stroke-width="3" fill="none" stroke-linecap="round"/><g transform="rotate('+(x<300?-18:18)+' 30 40)"><rect x="26" y="34" width="7" height="52" rx="3" fill="#20242c"/><circle cx="29.5" cy="26" r="13" fill="#2c313a"/><rect x="15" y="44" width="29" height="24" rx="4" fill="'+mic+'"/><text x="29.5" y="61" text-anchor="middle" font-size="12" font-weight="900" fill="#fff">EL6</text></g></g>';
 return '<svg viewBox="0 0 600 230" role="img" aria-label="صحفيون وميكروفونات" style="display:block;border-radius:12px;background:linear-gradient(180deg,#12325e,#081426)">'+
  '<rect x="0" y="0" width="600" height="86" fill="#0d2a52"/>'+
  [70,190,310,430,540].map(x=>'<text x="'+x+'" y="40" text-anchor="middle" font-size="21" font-weight="900" fill="#ffd23f" opacity=".85">EL6</text><text x="'+x+'" y="64" text-anchor="middle" font-size="11" fill="#bcd6f5">BE A LEGEND</text>').join('')+
  face(105,'#c98a63','#24170f','#274b73','#c0392b')+face(245,'#a9714b','#100c08','#3d5a3a','#2471a3')+
  face(385,'#e0b08a','#4a2f18','#5b3a5e','#b7950b')+face(505,'#8a5636','#1a120a','#6e2f2f','#1e8449')+
  '<rect x="0" y="206" width="600" height="24" fill="#0a1424"/><rect x="0" y="206" width="600" height="4" fill="#ffd23f"/></svg>';
}
let _queued=null;
function pressGateKey(opts,s){
 if(opts&&opts.key)return String(opts.key);
 const r=opts&&opts.result;
 const extra=r?('match:'+r.tg+'-'+r.og):('q:'+String((opts&&opts.questions&&opts.questions[0]&&opts.questions[0].q)||'press').slice(0,60));
 try{if(window.CAREER_TRUTH)return CAREER_TRUTH.pressKey(s,extra)}catch(e){}
 return extra;
}
function start(opts){
 opts=opts||{};
 const s0=QS();
 const _gateKey=pressGateKey(opts,s0);
 /* v17: مؤتمر المباراة/الأسبوع مرة واحدة — إعادة الفتح لا تزرع إحصائيات */
 try{if(s0&&window.CAREER_TRUTH&&CAREER_TRUTH.pressClaimed(s0,_gateKey)){
   if(typeof toast==='function')toast('🎙️ عملت مؤتمر الأسبوع ده خلاص — المؤتمر الجاي بعد الماتش الجاي');
   if(opts.done)opts.done();return}}catch(e){}
 if(busy){if(!_queued||pressGateKey(_queued,QS())!==_gateKey)_queued=opts;return} /* v16: طلب مؤتمر أثناء مؤتمر آخر كان يختفي بصمت فيبدو الزر ميتًا؛ يُنتظر دوره بدل إلغائه */
 busy=true;
 const s=QS();
 const root=document.createElement('div');root.id='pc11';
 const _ltc=document.createElement('style');_ltc.id='pc11ltc';_ltc.textContent=".lt3{position:absolute;left:18px;bottom:74px;display:flex;align-items:center;gap:10px;z-index:3;pointer-events:none;background:linear-gradient(90deg,rgba(6,14,30,.92),rgba(6,14,30,.35));border-left:4px solid #ffd23f;border-radius:6px;padding:7px 14px 7px 10px;box-shadow:0 6px 20px #0008}\n.lt3 b{color:#fff;font-size:15px;letter-spacing:.2px}\n.lt3 i{color:#ffd23f;font-style:normal;font-size:12px;opacity:.95}\n@media (max-width:520px){.lt3{bottom:64px;left:10px;padding:5px 10px}.lt3 b{font-size:13px}.lt3 i{font-size:11px}}";document.head.appendChild(_ltc);
 root.innerHTML='<div class="bar"><div>مؤتمر صحفي — '+esc(clubName())+'</div><div><button class="skip" id="sk11">تخطي</button></div></div><div class="flash"></div><div class="dlg"></div><div class="lt3"><b id="lt3n"></b><i id="lt3c"></i></div><div class="ld">' + pressArt() + '<div>جاري تجهيز المؤتمر الصحفي...</div></div>';
 document.body.appendChild(root);
 document.body.classList.add('pressOn'); /* v16-cosmetic: hide version badge over answer buttons */
 try{const _n=root.querySelector('#lt3n'),_c=root.querySelector('#lt3c');const _nm=(opts&&opts.name)||(s&&s.name)||'';if(_n)_n.textContent=_nm;if(_c)_c.textContent=clubName();}catch(e){}
 let raf=0,renderer,scene,cam,shotT=0,shot=0,signCam=null,idx=0,closed=false,onResize=null;
 const tot={xp:0,media:0,fans:0,board:0,morale:0};
 /* v9: actually release the WebGL context. The old close() only removed the
    DOM node, so every conference leaked a context + GPU buffers until the
    browser started killing contexts (match/life included). Cached template
    geometry/textures are shared and deliberately NOT disposed here;
    forceContextLoss frees this renderer's GPU side. */
 let _doneFired=false;
 const close=(then)=>{if(_doneFired)return;_doneFired=true;closed=true;try{if(raf)cancelAnimationFrame(raf)}catch(e){}
  try{if(onResize)removeEventListener('resize',onResize)}catch(e){}
  try{if(window.__pcDragCleanup)window.__pcDragCleanup()}catch(e){}
  /* v10: debug hooks retained the whole scene/renderer after close */
  ['__pcNear','__pcHandAxes','__pcTryArms','__pcHands','__pcSetRaw','__pcSuit','__pcDiag','__pcHeads','__pcSnap','__pcSetView','__pcAuto','__pcView','__pcCam','__pcIdle','__pcJ','__pc11Shots','__pcShotN','__pc11Suit'].forEach(k=>{try{delete window[k]}catch(e){window[k]=null}});
  try{if(renderer){renderer.dispose();renderer.forceContextLoss();renderer=null}}catch(e){}
  try{const _s=document.getElementById('pc11ltc');if(_s)_s.remove()}catch(e){} /* v11: name-bar style was appended per conference and never removed */
  root.remove();document.body.classList.remove('pressOn');busy=false;then&&then();
  if(_queued){const q=_queued;_queued=null;setTimeout(()=>start(q),60)}};
 root.querySelector('#sk11').onclick=()=>{if(idx>0&&!_summarized)summary();else close(opts&&opts.done)}; /* v13: تخطي بعد إجابات كان يضيّع تأثيرها */
 /* v15: الأسئلة تظهر فورًا فوق مشهد الصحفيين الخفيف؛ الـ3D تحسين خلفي
    لا بوابة. على اللمس/الضعيف لا يبدأ التحميل الثقيل أصلًا (كان يجمد
    التبويب أثناء فك ضغط 12MB+) إلا بزر صريح، وبمهلة صارمة للاستيراد
    والأصول معًا — الوصول المتأخر بعد المهلة/الإنهاء لا يبني مشهدًا. */
 const _ld=root.querySelector('.ld');
 if(_ld){_ld.style.cssText='position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:flex-start;padding:52px 18px 0;z-index:1;pointer-events:none;text-align:center';
  const _can3D=!!(window.CAREER_TRUTH&&CAREER_TRUTH.shouldLoad3D(CAREER_TRUTH.envFromWindow(window)));
  _ld.innerHTML=pressArt()+'<div id="pc11mode" style="font-size:13px;color:#9fe0b4">🎙️ المؤتمر شغال — جاوب على الصحفيين'+(_can3D?'':' (نسخة خفيفة على جهازك حتى لا يتجمد)')+'</div>'+
   (_can3D?'<button id="pc113d" class="skip" style="pointer-events:auto;min-height:44px;padding:10px 16px">تشغيل الغرفة ثلاثية الأبعاد</button>':'');
  const _b=_ld.querySelector('#pc113d');if(_b)_b.onclick=()=>{ _b.remove();start3D(); };}
 let _3dStarted=false;
 function start3D(){
  if(_3dStarted||closed)return;_3dStarted=true;
  const _m=root.querySelector('#pc11mode');if(_m)_m.textContent='جاري تجهيز الغرفة ثلاثية الأبعاد… كمّل إجاباتك عادي';
  const _imports=Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js'),import('three/addons/libs/meshopt_decoder.module.js'),import('three/addons/loaders/KTX2Loader.js'),import('three/addons/utils/SkeletonUtils.js')]);
  const _gated=(window.CAREER_TRUTH&&CAREER_TRUTH.withDeadline)?CAREER_TRUTH.withDeadline(_imports,6000):_imports;
  _gated.then(async([T,G,MK,KX,SU])=>{
  if(closed||_summarized)return; /* انتهى المؤتمر قبل وصول الـ3D: لا بناء ولا حلقة */
  const THREE=T;
  renderer=new THREE.WebGLRenderer({antialias:innerWidth>1100&&(devicePixelRatio||1)<=1.5}); /* v13: AA+DPR2 على التابلت كان أثقل مشهد في اللعبة */
  renderer.setPixelRatio(Math.min(1.35,devicePixelRatio||1));renderer.setSize(innerWidth,innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  root.insertBefore(renderer.domElement,root.firstChild);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x080d16);
  cam=new THREE.PerspectiveCamera(46,innerWidth/innerHeight,.05,120);
  scene.add(new THREE.HemisphereLight(0xfff4e2,0x555a66,1.75));scene.add(new THREE.AmbientLight(0xffffff,.34));
  const key=new THREE.DirectionalLight(0xffeccc,2.6);key.position.set(1.6,3.2,0.6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0012;scene.add(key);
  const fill=new THREE.DirectionalLight(0xcfe0ff,1.25);fill.position.set(-1.4,2.4,-1.8);scene.add(fill);
  const front=new THREE.DirectionalLight(0xffffff,.85);front.position.set(0.2,2.0,2.6);scene.add(front);
  const back=new THREE.DirectionalLight(0xffffff,.9);back.position.set(0,2.6,-1.2);scene.add(back);
  const faceFill=new THREE.DirectionalLight(0xfff4e6,.75);faceFill.position.set(1.2,1.9,-1.6);faceFill.target.position.set(0,1.15,0.9);scene.add(faceFill,faceFill.target);
  const wallL=new THREE.PointLight(0xfff3e0,2.2,6);wallL.position.set(0.1,2.05,1.35);scene.add(wallL);
  const wallL2=new THREE.PointLight(0xdfe9ff,1.1,5);wallL2.position.set(-1.9,2.0,1.5);scene.add(wallL2);
  const L=new G.GLTFLoader();L.setMeshoptDecoder(MK.MeshoptDecoder);
  L.setKTX2Loader(new KX.KTX2Loader().setTranscoderPath('lib/addons/libs/basis/').detectSupport(renderer));
  if(!window.__roomSuitAssets)window.__roomSuitAssets=(async()=>{const[room,suit]=await Promise.all([
    new Promise((res,rej)=>L.load('assets/rooms/meeting.glb',res,undefined,rej)),
    new Promise((res,rej)=>L.load('assets/chars/suit_real.glb',res,undefined,rej))]);
    return{room,suit}})().catch(e=>{window.__roomSuitAssets=null;throw e});
  __pcAssets=window.__roomSuitAssets; /* v10: shared with ui7 negotiation */
   const __assets=await Promise.race([__pcAssets,new Promise((_,rej)=>setTimeout(()=>{window.__roomSuitAssets=null;rej(new Error('assets timeout'))},6000))]); /* v15: مهلة 6ث ثم خفيف نهائيًا */
  if(closed||_summarized){try{renderer.dispose();renderer.forceContextLoss()}catch(e){}return}
  const room=__assets.room;
  const ro=SU.clone(room.scene);const rb=new THREE.Box3().setFromObject(ro);ro.position.y-=rb.min.y;scene.add(ro);
  ro.traverse(n=>{if(!n.isMesh)return;const nm=String(n.name||'').toLowerCase(); /* v12: حراسة نوع قبل indexOf */
   if(/ceiling|light|lamp|wall|column|pillar/.test(nm)){
    const mats=Array.isArray(n.material)?n.material:[n.material];
    n.material=Array.isArray(n.material)?mats.map(m=>m&&m.clone?m.clone():m):(n.material&&n.material.clone?n.material.clone():n.material);
    (Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{if(!m)return;
     if(m.color&&m.color.multiplyScalar)m.color.multiplyScalar(nm.indexOf('light')>=0?0.5:0.22);
     m.roughness=1;m.metalness=0})}});
  const size=rb.getSize(new THREE.Vector3());
  // EL 6 crest + wordmark (the game's own mark)
  const drawCrown=(g,cx,cy,sc)=>{g.save();g.translate(cx,cy);g.scale(sc,sc);g.fillStyle='#e8b94a';g.strokeStyle='#8a6414';g.lineWidth=2;
   g.beginPath();g.moveTo(-34,-82);g.lineTo(-38,-108);g.lineTo(-18,-94);g.lineTo(0,-116);g.lineTo(18,-94);g.lineTo(38,-108);g.lineTo(34,-82);g.closePath();g.fill();g.stroke();
   for(const q of [[-38,-110],[0,-118],[38,-110]]){g.beginPath();g.arc(q[0],q[1],5,0,7);g.fill()}g.restore()};
  const drawCrest=(g,cx,cy,sc)=>{drawCrown(g,cx,cy,sc);g.save();g.translate(cx,cy);g.scale(sc,sc);
   g.beginPath();g.moveTo(-60,-72);g.lineTo(60,-72);g.lineTo(60,10);g.quadraticCurveTo(60,62,0,84);g.quadraticCurveTo(-60,62,-60,10);g.closePath();
   g.fillStyle='#0d1424';g.fill();g.lineWidth=7;g.strokeStyle='#d9aa3e';g.stroke();
   g.fillStyle='#e9edf2';g.font='italic 900 38px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('EL 6',0,-42);
   g.fillStyle='#fff';g.beginPath();g.arc(0,20,34,0,7);g.fill();
   g.fillStyle='#111';g.beginPath();for(let k=0;k<5;k++){const a=k/5*Math.PI*2-Math.PI/2;g.lineTo(Math.cos(a)*11,20+Math.sin(a)*11)}g.closePath();g.fill();
   for(let k=0;k<5;k++){const a=k/5*Math.PI*2-Math.PI/2;g.beginPath();g.arc(Math.cos(a)*25,20+Math.sin(a)*25,5,0,7);g.fill()}g.restore()};
  // club-branded backdrop behind the player
  {const cv=document.createElement('canvas');cv.width=1536;cv.height=768;const x=cv.getContext('2d');
   const g2=x.createLinearGradient(0,0,0,768);g2.addColorStop(0,'#0c1a34');g2.addColorStop(1,'#050a14');x.fillStyle=g2;x.fillRect(0,0,1536,768);
   x.fillStyle=kitCol();x.fillRect(0,748,1536,20);
   for(let i=0;i<11;i++){x.fillStyle='#ffffff0d';x.fillRect(70+i*130,470,84,84)}
   x.save();x.translate(768,384);x.scale(.70,.70);x.translate(-768,-384);x.translate(40,0);   // pull the mark in so the frame never clips it
   x.fillStyle='#ffd23f';x.font='bold 46px serif';x.textAlign='center';x.fillText('كن أسطورة',768,180);
   x.fillStyle='#ffffffb8';x.font='bold 27px serif';x.fillText(clubName()+' — مؤتمر صحفي',768,236);
   x.fillStyle='#ffffff22';x.fillRect(300,415,936,3);
   drawCrest(x,150,300,1.25);drawCrest(x,1386,300,1.25);
   drawCrown(x,768,96,1.10);
   x.fillStyle='#e6e9ee';x.font='italic 900 132px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('EL 6',768,330);
   x.fillStyle='#d9aa3e';x.font='bold 26px Arial';x.fillText('B E   A   L E G E N D',768,404);
   x.restore();   // end wordmark scale
   const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
   const wall=new THREE.Mesh(new THREE.PlaneGeometry(5.4,2.7),new THREE.MeshBasicMaterial({map:tx}));
   wall.position.set(-0.1,1.62,size.z/2-0.06);wall.rotation.y=Math.PI;scene.add(wall);}
  const seatY=.455,SEAT=.455;
  const suit=__assets.suit;
  {const txs=[];suit.scene.traverse(n=>{if(n.isMesh&&n.material&&n.material.map)txs.push(n.material.map)});
   await Promise.all(txs.map(t=>{try{return t.image&&t.image.decode?t.image.decode().catch(()=>{}):Promise.resolve()}catch(e){return Promise.resolve()}}))}
  const sbox=new THREE.Box3().setFromObject(suit.scene);const sh0=sbox.max.y-sbox.min.y||1.8;
  const mkPerson=(x,z,rot,opt)=>{
   const o=SU.clone(suit.scene);
   o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;n.material=n.material.clone();
    if(n.material.color&&opt.tint)n.material.color.lerp(new THREE.Color(opt.tint),opt.tintAmt||.22);
    if((opt.skin||opt.hair||opt.suit||opt.shirt)&&n.material.map)n.material.map=suitLookTex(THREE,n.material.map,Object.assign({},opt,{hair:(+opt.style===2?(opt.skin||'#c98a63'):(opt.hair||'#2a1a10'))}))
    n.material.roughness=.8;n.material.metalness=.03});
   const sc=(1.80*(opt.h||1))/sh0;const bw=1+(((opt.b||1)-1)*0.55);o.scale.set(sc*bw,sc,sc*bw);
   o.position.set(x,0,z);o.rotation.y=rot;scene.add(o);
   const B={};o.updateMatrixWorld(true);o.traverse(n=>{if(n.isBone)B[n.name]=n});
   addRoomHair(THREE,B.Head,opt);
   const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
   const rot8=(nm,ax,an)=>{const b=B[nm];if(b)b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(ax,an))};
   if(opt.headS&&B.Head)B.Head.scale.setScalar(opt.headS);
   if(opt.shoulderS&&B.LeftShoulder&&B.RightShoulder){B.LeftShoulder.scale.setScalar(opt.shoulderS);B.RightShoulder.scale.setScalar(opt.shoulderS)}
   const lean=opt.lean==null?.10:opt.lean;
   rot8('Spine',X,-lean*.35);rot8('Spine01',X,-lean*.35);rot8('Spine02',X,-lean*.3);
   rot8('LeftUpLeg',X,-1.42);rot8('RightUpLeg',X,-1.42);
   rot8('LeftLeg',X,1.40);rot8('RightLeg',X,1.40);
   rot8('LeftFoot',X,-.02);rot8('RightFoot',X,-.02);
   const aZ=opt.armZ==null?.35:opt.armZ,aX=opt.armX==null?.95:opt.armX,faA=opt.faA==null?-.90:opt.faA;
   rot8('LeftArm',Z,aZ);rot8('RightArm',Z,-aZ);
   rot8('LeftArm',X,aX);rot8('RightArm',X,aX);
   rot8('LeftForeArm',X,faA);rot8('RightForeArm',X,faA);
   if(opt.turn){rot8('Head',Y,opt.turn);rot8('neck',Y,opt.turn*.3)}
   // palms down on the table, fingers softly curled
   if(opt.froll){rot8('LeftForeArm',Y,opt.froll);rot8('RightForeArm',Y,opt.froll)}
   if(opt.roll){rot8('LeftHand',Y,opt.roll);rot8('RightHand',Y,-opt.roll)}
   // fingers: relaxed instead of splayed
   ['LeftHand','RightHand'].forEach(hn=>{
    Object.keys(B).filter(k=>/^(Left|Right)(Hand)?(Index|Middle|Ring|Little|Thumb)/.test(k)||/^(Left|Right)(Index|Middle|Ring|Little|Thumb)/.test(k)).forEach(k=>{
     B[k].quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(X,.42))})});
   o.updateMatrixWorld(true);
   const v=new THREE.Vector3();let hipY=null;if(B.Hips){B.Hips.getWorldPosition(v);hipY=v.y}
   o.position.y=SEAT-(hipY==null?SEAT:hipY)+0.08;   // hips rest on the seat, not 8 cm inside it
   const sway=[];['Spine','Spine01','Head'].forEach(k=>{if(B[k])sway.push({b:B[k],q:B[k].quaternion.clone()})});
   const head=B.Head;const hv=new THREE.Vector3();if(head)head.getWorldPosition(hv);
   return {o,sway,head:hv};
  };
  window.__pcNear=(px,py,pz,r)=>{const out=[];const v=new THREE.Vector3();scene.traverse(n=>{if(!n.isMesh)return;
   try{n.getWorldPosition(v)}catch(e){return}
   const d=Math.hypot(v.x-px,v.y-py,v.z-pz);if(d>r)return;
   out.push((n.name||n.type)+' '+v.x.toFixed(2)+','+v.y.toFixed(2)+','+v.z.toFixed(2)+' d'+d.toFixed(2)+' '+(n.geometry?n.geometry.type:''))});return out.slice(0,20)};
  window.__pcHandAxes=(ax,fa,az,roll,froll)=>{try{
   const p=mkPerson(-0.85,0.66,Math.PI,{h:1.02,skin:'#d29b6e',hair:'#2b1a10',suit:'#232a38',shirt:'#e9eef4',b:1.02,headS:1.03,lean:.18,armZ:az,armX:ax,faA:fa,roll:roll,froll:froll,turn:-.20});
   const B={};p.o.updateMatrixWorld(true);p.o.traverse(n=>{if(n.isBone)B[n.name]=n});
   const axs=(nm)=>{const b=B[nm];if(!b)return null;b.updateWorldMatrix(true,false);
    const out={};for(const k of ['x','y','z']){const v=new THREE.Vector3(k==='x'?1:0,k==='y'?1:0,k==='z'?1:0);
     v.transformDirection(b.matrixWorld);out[k]=[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)]}
    const w=new THREE.Vector3();b.getWorldPosition(w);out.p=[+w.x.toFixed(2),+w.y.toFixed(2),+w.z.toFixed(2)];return out};
   const out={L:axs('LeftHand'),R:axs('RightHand')};
   scene.remove(p.o);return out}catch(e){return {err:String(e&&e.message)}}};
  window.__pcTryArms=(ax,fa,az)=>{try{
   const p=mkPerson(-0.85,0.66,Math.PI,{h:1.02,skin:'#d29b6e',hair:'#2b1a10',suit:'#232a38',shirt:'#e9eef4',b:1.02,headS:1.03,lean:.18,armZ:az,armX:ax,faA:fa,turn:-.20});
   const B={};p.o.updateMatrixWorld(true);p.o.traverse(n=>{if(n.isBone)B[n.name]=n});
   const g=(nm)=>{const b=B[nm];if(!b)return null;const v=new THREE.Vector3();b.getWorldPosition(v);return [+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)]};
   const out={L:g('LeftHand'),R:g('RightHand'),LE:g('LeftForeArm'),RE:g('RightForeArm'),LS:g('LeftArm')};
   scene.remove(p.o);return out}catch(e){return {err:String(e&&e.message)}}};
  // journalists: varied height, tint, pose and position - not a row of clones
  const JX=[-1.18,-0.30,0.52,1.30];const JZ=[-1.10,-1.20,-1.12,-1.24];
  /* v13: الصحفيون كانوا نفس الوش والجلد والشعر (tint فقط) — لكل واحد ملامحه */
  const JOPT=[
   {h:.97,skin:'#c98a63',hair:'#24170f',suit:'#2b3446',shirt:'#e9eef4',style:0,lean:.22,armX:1.15,faA:-1.25,turn:.18},
   {h:1.03,skin:'#8a5636',hair:'#100c08',suit:'#4a3a2c',shirt:'#f4f0e6',style:1,lean:.16,armX:1.30,faA:-1.45,turn:-.22},
   {h:.94,skin:'#e0b08a',hair:'#4a2f18',suit:'#1f2a3d',shirt:'#dfe9f5',style:3,lean:.06,armZ:.95,armX:.55,faA:-1.05,turn:.10},
   {h:1.06,skin:'#a9714b',hair:'#1a120a',suit:'#3d3340',shirt:'#efe6da',style:6,lean:.10,armX:1.05,faA:-1.10,turn:-.12}
  ];
  const ppl=[];
  for(let i=0;i<4;i++){
   const p=mkPerson(JX[i],JZ[i],JOPT[i].rot||0,JOPT[i]);
   ppl.push(p);
  }
  // club side of the table: an official and the coach beside the player, so no chair in frame is empty
  ppl.push(mkPerson(-0.85,0.66,Math.PI,{h:1.02,skin:'#d29b6e',hair:'#2b1a10',suit:'#232a38',shirt:'#e9eef4',b:1.02,headS:1.03,lean:.18,armZ:.15,armX:0.30,faA:-0.40,turn:-.20}));
  ppl.push(mkPerson(0.70,0.66,Math.PI,{h:.99,skin:'#a9714b',hair:'#241407',suit:'#2b2f3a',shirt:'#f4f0e6',b:1.0,headS:.97,shoulderS:1.06,lean:.16,armZ:.15,armX:0.30,faA:-0.40,turn:.16}));
  // mics + pads + cameras
  const micMat=new THREE.MeshStandardMaterial({color:0x1a1c22,roughness:.45,metalness:.55});
  const foam=new THREE.MeshStandardMaterial({color:0x2a2f38,roughness:.95});
  const micFlags=[0xc0392b,0x2471a3,0xb7950b,0x1e8449,0x6c3483];let micI=0;
  const mkMic=(x,z,tilt)=>{
   const base=new THREE.Mesh(new THREE.CylinderGeometry(.07,.08,.016,16),micMat);
   base.position.set(x,.748,z);scene.add(base);
   const stand=new THREE.Mesh(new THREE.CylinderGeometry(.011,.013,.34,10),micMat);
   stand.position.set(x,.905,z);stand.rotation.x=tilt;scene.add(stand);
   const head2=new THREE.Mesh(new THREE.SphereGeometry(.047,16,12),foam);
   head2.position.set(x,1.085,z+(tilt<0?.07:-.07));scene.add(head2);
   /* v12: علبة قناة ملونة على كل ميكروفون — الميكروفونات كانت خيوطًا لا تُرى */
   const flag=new THREE.Mesh(new THREE.BoxGeometry(.11,.09,.11),
     new THREE.MeshStandardMaterial({color:micFlags[micI++%micFlags.length],roughness:.55}));
   flag.position.set(x,1.0,z+(tilt<0?.055:-.055));flag.rotation.x=tilt;scene.add(flag);
  };
  [-0.85,0.00,0.70].forEach(x=>mkMic(x,0.40,-0.22));
  [-0.62,0.44].forEach(x=>mkMic(x,-0.58,0.20));
  // props on the table: water, glasses, papers, a nameplate - the table was a bare slab
  const glassMat=new THREE.MeshPhysicalMaterial({color:0xdfeaf2,roughness:.06,metalness:0,transparent:true,opacity:.32});
  const waterMat=new THREE.MeshStandardMaterial({color:0x9fc7e8,roughness:.35,metalness:0,transparent:true,opacity:.55});
  const paperMat=new THREE.MeshStandardMaterial({color:0xf4f1e6,roughness:.95});
  const capMat=new THREE.MeshStandardMaterial({color:0x2a6fb0,roughness:.5});
  const bottle=(x,z)=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.032,.036,.20,14),waterMat);b.position.set(x,.845,z);scene.add(b);
   const cap=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,.026,12),capMat);cap.position.set(x,.958,z);scene.add(cap);
};
  bottle(-1.30,.26);bottle(-0.84,.27);bottle(0.30,.30);bottle(1.20,.26);
  [[-.55,.28,.3],[.55,.30,-.25],[-.2,-.45,.15],[.35,-.48,-.4]].forEach(([x,z,rot])=>{ /* v13: كانت قائمة فارغة — الورق لم يوضع أبدًا */
   const pp=new THREE.Mesh(new THREE.BoxGeometry(.21,.004,.29),paperMat);pp.position.set(x,.752,z);pp.rotation.y=rot;scene.add(pp)});
  {const plate=new THREE.Mesh(new THREE.BoxGeometry(.34,.055,.11),new THREE.MeshStandardMaterial({color:0x14181f,roughness:.55,metalness:.2}));
   plate.position.set(0,.778,0.30);scene.add(plate);
   const cv2=document.createElement('canvas');cv2.width=512;cv2.height=160;const c2=cv2.getContext('2d');
   c2.fillStyle='#0e131b';c2.fillRect(0,0,512,160);c2.fillStyle='#e8c05a';c2.font='bold 54px serif';c2.textAlign='center';c2.textBaseline='middle';
   c2.fillText('كن أسطورة',256,80);
   const tt=new THREE.CanvasTexture(cv2);tt.colorSpace=THREE.SRGBColorSpace;
   const face=new THREE.Mesh(new THREE.PlaneGeometry(.32,.10),new THREE.MeshBasicMaterial({map:tt}));
   face.position.set(0,.778,0.2445);face.rotation.y=Math.PI;scene.add(face)}
  // two cameras behind the journalists
  [-2.85,2.85].forEach(x=>{
   const body=new THREE.Mesh(new THREE.BoxGeometry(.20,.15,.28),new THREE.MeshStandardMaterial({color:0x1b1e26,roughness:.5,metalness:.3}));
   body.position.set(x,1.12,-1.30);body.rotation.y=x>0?-1.05:1.05;scene.add(body);
   const lens=new THREE.Mesh(new THREE.CylinderGeometry(.05,.06,.11,14),micMat);
   lens.position.set(x+(x>0?-.09:.09),1.12,-1.17);lens.rotation.x=Math.PI/2;lens.rotation.z=x>0?-.2:.2;scene.add(lens);
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1.05,8),micMat);
   post.position.set(x,.55,-1.30);scene.add(post);
  });
  // the created player in the hot seat: his own skin tone, hair colour, height and build, in a suit
  let playerHead=null;
  try{
   const look=(opts&&opts.look)||(s&&s.look)||{};
   const pl=mkPerson(0.00,0.66,Math.PI,{h:look.h||1,b:look.b||1,skin:look.skin||'#c98a63',hair:look.hair||'#2a1a10',style:(look.style||0),suit:'#121722',shirt:(typeof col==='function'?col(clubName()):'#26c06a'),
     lean:.12,armZ:.15,armX:0.30,faA:-0.40,turn:0});
   playerHead=pl.head;
   const Bs={};pl.o.traverse(n=>{if(n.isBone)Bs[n.name]=n});
   /* v13: أسماء العظام الحقيقية neck/Spine01/Spine02 بينما الحلقة كانت تدوّر
      Neck/Spine1/Spine2 (غير موجودة) وتضرب LeftArm كل فريم بلا إعادة ضبط —
      الذراع كانت تلتف تدريجيًا طول المؤتمر. نلتقط كل عظمة متحركة باسمها. */
   const base={};['Head','neck','Spine','Spine01','Spine02','LeftArm','RightArm','LeftForeArm','RightForeArm'].forEach(k=>{if(Bs[k])base[k]=Bs[k].quaternion.clone()});
   window.__pcIdle={B:Bs,base};
   window.__pc11Suit={skin:look.skin||null,hair:look.hair||null,h:look.h||1,b:look.b||1};
  }catch(e){window.__pc11CharErr=String(e&&e.message||e)}
  const jHeads=ppl.map(p=>p.head.clone());
  window.__pcJ=ppl.map((p,i)=>{const v=new THREE.Vector3();p.o.getWorldPosition(v);const h=new THREE.Vector3();if(p.head)h.copy(p.head);return {i,pos:[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)],head:[+h.x.toFixed(2),+h.y.toFixed(2),+h.z.toFixed(2)]}});
  /* cinematic director: four press-room angles, auto-cutting, drag to look, press flashes */
  const VIEWS=[
   {p:[0.58,1.92,-1.38],l:[-0.10,1.46,0.70],fov:50},   // over the press row, table as a band
   {p:[1.66,2.10,-1.80],l:[0.02,1.00,0.84],fov:54},   // higher, tighter over the press row
   {p:[-0.25,1.78,0.30],l:[0.05,1.22,-1.18],fov:52},  // v12: وشوش الصحفيين والميكروفونات من فوق الترابيزة
   {p:[-1.05,1.58,-0.55],l:[0.0,1.34,0.66],fov:38}    // v13: كلوز أب اللاعب (كان محسوبًا في shots ولا يُستخدم)
  ];
  let viewI=0,viewT=0,auto=true,dragX=0,dragY=0,lookV=new THREE.Vector3(VIEWS[0].l[0],VIEWS[0].l[1],VIEWS[0].l[2]);
  try{cam.position.set(VIEWS[0].p[0],VIEWS[0].p[1],VIEWS[0].p[2]);cam.fov=VIEWS[0].fov;cam.updateProjectionMatrix();cam.lookAt(lookV)}catch(e){}
  const flashL=new THREE.PointLight(0xffffff,0,22,2);flashL.position.set(0.0,1.85,0.30);scene.add(flashL);
  const spA=new THREE.SpotLight(0xffffff,11,14,0.72,0.62,1.4);spA.position.set(-2.2,3.0,1.6);spA.target.position.set(0,1.1,0.7);scene.add(spA,spA.target);
  const spB=new THREE.SpotLight(0xfff0d8,9,14,0.78,0.6,1.4);spB.position.set(2.3,3.0,1.4);spB.target.position.set(0,1.2,0.9);scene.add(spB,spB.target);
  try{
   const cvEl=root.querySelector('canvas');
   if(cvEl){let dg=false,lx=0,ly=0;
    cvEl.style.touchAction='none';
    const _pd=e=>{dg=true;lx=e.clientX;ly=e.clientY};
    const _pu=()=>{dg=false};
    const _pm=e=>{if(!dg)return;
     dragX=Math.max(-2.5,Math.min(2.5,dragX-(e.clientX-lx)*0.010));
     dragY=Math.max(-1.0,Math.min(1.0,dragY+(e.clientY-ly)*0.007));
     lx=e.clientX;ly=e.clientY};
    cvEl.addEventListener('pointerdown',_pd);
    addEventListener('pointerup',_pu);addEventListener('pointercancel',_pu);
    addEventListener('pointermove',_pm);
    window.__pcDragCleanup=()=>{removeEventListener('pointerup',_pu);removeEventListener('pointercancel',_pu);removeEventListener('pointermove',_pm);window.__pcDragCleanup=null};
   }
  }catch(e){}
  window.__pcHands=()=>{const out=[];const v=new THREE.Vector3();scene.traverse(n=>{if(!n.isBone)return;
   if(!/^(Left|Right)(Hand|ForeArm|Arm)$/.test(n.name))return;n.getWorldPosition(v);
   out.push(n.name+' '+[v.x.toFixed(2),v.y.toFixed(2),v.z.toFixed(2)].join(','))});return out};
  window.__pcSetRaw=(px,py,pz,lx,ly,lz,fov)=>{cam.position.set(px,py,pz);cam.fov=fov;cam.updateProjectionMatrix();lookV.set(lx,ly,lz);cam.lookAt(lookV);dragX=0;dragY=0;auto=false};
  window.__pcSuit=()=>{const out=[];scene.traverse(n=>{if(!n.isMesh)return;const m=n.material;out.push({n:n.name||'',mat:m&&m.type,hasMap:!!(m&&m.map),mapType:m&&m.map&&(m.map.isCanvasTexture?'canvas':'tex'),iw:m&&m.map&&m.map.image?m.map.image.width:0,col:m&&m.color?m.color.getHexString():''})});return out.filter(o=>/char|suit/i.test(o.n)||o.mapType==='canvas').slice(0,8)};
  window.__pcDiag=()=>{const out=[];scene.traverse(n=>{if(n.name&&/head/i.test(n.name)){const w=new THREE.Vector3();try{n.getWorldPosition(w)}catch(e){}out.push(n.name+'|'+(n.isBone?'bone':n.type)+'|y'+w.y.toFixed(2))}});return out};
  window.__pcHeads=()=>{const out=[];const v=new THREE.Vector3();scene.traverse(n=>{if(n.isBone&&/^Head$/i.test(n.name)){n.getWorldPosition(v);if(v.y>0.9){const q=v.clone().project(cam);if(q.z<1)out.push({x:+(q.x*.5+.5).toFixed(3),y:+(q.y*.5+.5).toFixed(3),wy:+v.y.toFixed(2),wz:+v.z.toFixed(2)})}}});return out};
  window.__pcSnap=i=>{viewI=((i%VIEWS.length)+VIEWS.length)%VIEWS.length;viewT=0;auto=false;const v=VIEWS[viewI];cam.position.set(v.p[0],v.p[1],v.p[2]);cam.fov=v.fov;cam.updateProjectionMatrix();lookV.set(v.l[0],v.l[1],v.l[2]);cam.lookAt(lookV);dragX=0;dragY=0};
  window.__pcSetView=i=>{viewI=((i%VIEWS.length)+VIEWS.length)%VIEWS.length;viewT=0;auto=false;const v=VIEWS[viewI];lookV.set(v.l[0],v.l[1],v.l[2])};
  window.__pcAuto=b=>{auto=!!b;viewT=0};
  window.__pcView=()=>({i:viewI,auto,drag:[+dragX.toFixed(2),+dragY.toFixed(2)]});
  const shots=[];
  shots.push({p:VIEWS[0].p,l:VIEWS[0].l,fov:VIEWS[0].fov});
  if(playerHead)shots.push({p:[-1.18,1.60,0.12],l:[playerHead.x,playerHead.y-.02,playerHead.z],fov:36});
  window.__pcShotN=shots.length;
  jHeads.forEach((h,i)=>{shots.push({p:[h.x+(i%2?-0.35:0.35),h.y+.06,-0.25],l:[h.x,h.y,h.z],fov:32})});
  window.__pc11Shots=shots;
  let last=performance.now();
  /* v11: reusable temps — the loop allocated ~30 Vector3/Quaternion/Euler per frame (GC hitches on tablet) */
  const _Y=new THREE.Vector3(0,1,0),_XA=new THREE.Vector3(1,0,0),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_tp=new THREE.Vector3(),_tl=new THREE.Vector3();
  function loop(){
   raf=requestAnimationFrame(loop);const now=performance.now();
   if(document.hidden){last=now;return} /* v15: لا رندر في الخلفية */
   if(now-(loop.__l||0)<30)return;loop.__l=now; /* v15: سقف ~30fps لمشهد حوار */
   const dt=Math.min(.05,(now-last)/1000);last=now;shotT+=dt;
   const tI=now/1000;
   if(window.__pcIdle){const I=window.__pcIdle,B=I.B,bse=I.base;
    const rot=(k,ax,an)=>{const b=B[k];if(!b||!bse[k])return;b.quaternion.multiply(_q.setFromAxisAngle(ax,an))};
    const Y=_Y,XA=_XA;
    Object.keys(bse).forEach(k=>{if(B[k])B[k].quaternion.copy(bse[k])});
    rot('Head',Y,0.085*Math.sin(tI*0.52)+0.030*Math.sin(tI*1.73));
    rot('Head',XA,0.040*Math.sin(tI*0.77+1.2));
    rot('neck',Y,0.035*Math.sin(tI*0.52));
    rot('Spine01',XA,0.012*Math.sin(tI*1.15));
    rot('Spine02',XA,0.012*Math.sin(tI*1.15+0.7));
    rot('LeftArm',XA,0.018*Math.sin(tI*0.9));
    rot('RightArm',XA,0.018*Math.sin(tI*0.9+2.1));
    rot('LeftForeArm',XA,0.030*Math.sin(tI*0.63+0.4));
    rot('RightForeArm',XA,0.030*Math.sin(tI*0.63+2.6));
   }
   for(const p of ppl){const t=now/1000;
    _e.set(.016*Math.sin(t*.8),0,.010*Math.sin(t*.5));_q.setFromEuler(_e);
    for(const sv of p.sway){sv.b.quaternion.copy(sv.q).multiply(_q)}}
   if(auto){viewT+=dt;if(viewT>5.5){viewT=0;viewI=(viewI+1)%VIEWS.length}}
   const vv=VIEWS[viewI];
   if(vv.fov&&Math.abs(cam.fov-vv.fov)>0.01){cam.fov+=(vv.fov-cam.fov)*Math.min(1,dt*3);cam.updateProjectionMatrix()}
   const tp=_tp.set(vv.p[0]+Math.sin(tI/2.5)*0.10,vv.p[1],vv.p[2]);
   cam.position.lerp(tp,1-Math.exp(-dt*1.5));
   const tl=_tl.set(vv.l[0]+dragX,vv.l[1]+dragY,vv.l[2]);
   lookV.lerp(tl,1-Math.exp(-dt*3));
   cam.lookAt(lookV);
   flashL.intensity*=Math.pow(0.001,dt*3);
   if(Math.random()<dt*1.6)flashL.intensity=90+Math.random()*140;
   renderer.render(scene,cam);
  }
  window.__pcCam=()=>[+cam.position.x.toFixed(2),+cam.position.y.toFixed(2),+cam.position.z.toFixed(2),+cam.fov.toFixed(0)];
  loop();
  onResize=()=>{if(!renderer)return;renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
  addEventListener('resize',onResize);
  const ld=root.querySelector('.ld');if(ld)ld.remove();
  }).catch(e=>{window.__pc11Err=String(e&&e.message||e);
   /* v15: فشل/مهلة الـ3D لا يمس المؤتمر الجاري أصلًا بالنسخة الخفيفة */
   if(closed)return;const m=root.querySelector('#pc11mode');
   if(m)m.textContent='المؤتمر بنسخة خفيفة على جهازك 🎙️ — كمّل إجاباتك';
   const b=root.querySelector('#pc113d');if(b)b.remove();
   try{if(renderer){renderer.dispose();renderer.forceContextLoss();renderer=null}}catch(x){}});
 } /* نهاية start3D */
 const _custom=(opts&&Array.isArray(opts.questions)&&opts.questions.length&&
   opts.questions.every(q=>q&&typeof q.q==='string'&&Array.isArray(q.a)&&q.a.length&&
     q.a.every(a=>Array.isArray(a)&&typeof a[0]==='string')))?opts.questions:null;
 /* v13: الأسئلة كانت ثابتة لا تعرف النتيجة — فوز كبير يُسأل «مين المسؤول عن المستوى الأقل؟».
    السؤال الأول الآن من نتيجة المباراة الفعلية (tg/og من startLive). */
 const _res=opts&&opts.result,_tg=_res?+_res.tg:NaN,_og=_res?+_res.og:NaN;
 const _ctx=(Number.isFinite(_tg)&&Number.isFinite(_og))?[
  _tg>_og?{who:'صحفي — التلفزيون',q:'فوز '+_tg+'-'+_og+' النهاردة. إيه سر الأداء ده؟',a:[
    ['الفضل للفريق كله، أنا جزء من منظومة',{xp:8,media:2,fans:3,board:2,morale:2,kind:'hum'}],
    ['أنا في أحسن حالاتي ولسه جاي أكتر',{xp:10,media:3,fans:3,board:0,morale:1,kind:'conf'}],
    ['هنحتفل النهاردة ونركز بكرة على اللي جاي',{xp:7,media:1,fans:2,board:2,morale:2,kind:'calm'}]]}
  :_tg<_og?{who:'صحفي — التلفزيون',q:'خسارة '+_tg+'-'+_og+'. مين المسؤول من رأيك؟',a:QS_TXT[0].a}
  :{who:'صحفي — التلفزيون',q:'تعادل '+_tg+'-'+_og+'. راضي عن النقطة ولا زعلان على نقطتين ضاعوا؟',a:[
    ['زعلان، كنا نقدر نكسب وهنشتغل على الإنهاء',{xp:8,media:2,fans:2,board:1,morale:1,kind:'lead'}],
    ['نقطة بره أرضنا مش وحشة، المهم منخسرش',{xp:6,media:1,fans:0,board:2,morale:1,kind:'calm'}],
    ['الحكم حرمنا من ضربة جزاء واضحة',{xp:4,media:4,fans:2,board:-2,morale:0,kind:'hot'}]]}
 ]:null;
 let _qs=_custom||(_ctx?[_ctx[0],QS_TXT[1],QS_TXT[2]]:QS_TXT);
 /* v16: حزمة مخصصة بسؤال واحد كانت تبدو «زر بس»؛ أكملها لثلاثة أسئلة */
 try{if(window.CAREER_TRUTH&&CAREER_TRUTH.pressPackFill)_qs=CAREER_TRUTH.pressPackFill(_qs,3)}catch(e){}
 /* v15: ابدأ الأسئلة الآن، والـ3D تلقائيًا فقط على جهاز غير لمسي قوي
    وبعد خمول قصير حتى لا ينافس أول رسم/لمسة */
 ask();
 try{
  const _env=(window.CAREER_TRUTH&&CAREER_TRUTH.envFromWindow)?CAREER_TRUTH.envFromWindow(window):{coarse:true};
  if(window.CAREER_TRUTH&&CAREER_TRUTH.shouldLoad3D(_env)){
   const _go=()=>{const b=root.querySelector('#pc113d');if(b)b.remove();start3D()};
   if(window.requestIdleCallback)requestIdleCallback(_go,{timeout:1500});else setTimeout(_go,350);
  }
 }catch(e){}
 function ask(){
  const q=_qs[idx];if(!q){summary();return} /* v11: one malformed question used to throw inside the click handler and wedge the conference */
  shot=idx;shotT=0;try{if(window.__pcSetView)window.__pcSetView(idx)}catch(e){} /* v13: زاوية جديدة مع كل سؤال */
  const NM={lead:'قيادي',hot:'حاد المزاج',calm:'هادي',conf:'واثق',amb:'طموح',hum:'متواضع'};
  const dlg=root.querySelector('.dlg');
  dlg.innerHTML='<div class="who">'+esc(q.who)+' • سؤال '+(idx+1)+' من '+_qs.length+'</div><div class="say">'+esc(q.q)+'</div><div class="opts">'+
   q.a.map((a,i)=>'<button class="o" data-i="'+i+'">'+esc(a[0])+' <b>'+(NM[(a[1]||{}).kind]||'')+'</b></button>').join('')+'</div>';
  let _answered=false;
  dlg.querySelectorAll('.o').forEach(b=>b.onclick=()=>{
   if(_answered)return;_answered=true; /* v10: double-tap skipped a question */
   const a=q.a[+b.dataset.i][1]||{};
   ['xp','media','fans','board','morale'].forEach(k=>{if(a[k])tot[k]+=a[k]});
   idx++;shot++;shotT=0;
   const eff=[['خبرة',a.xp],['إعلام',a.media],['جماهير',a.fans],['إدارة',a.board],['معنويات',a.morale]]
    .filter(x=>x[1]).map(x=>x[0]+' '+(x[1]>=0?'+':'')+x[1]).join(' • ');
   if(eff&&typeof toast==='function')toast('🎙️ رد فعل الصحافة: '+eff);
   ask();
  });
 }
 let _summarized=false;
 function summary(){
  if(_summarized)return;_summarized=true; /* v11: a second summary() re-applied xp/fame/board */
  shot=1;shotT=0;
  const s=QS();
  try{
   /* v17: الحجز قبل أي تأثير؛ نسخة ثانية من نفس المؤتمر تخرج بلا أرقام */
   if(s&&window.CAREER_TRUTH&&!CAREER_TRUTH.claimPress(s,_gateKey)){
     const d0=document.createElement('div');d0.className='sum';
     d0.innerHTML='<b>المؤتمر ده اتعمل خلاص 🎙️</b><div class="row">تأثيره اتحسب مرة واحدة — مفيش زيادة مكررة</div><button id="pc11ok">تمام</button>';
     root.appendChild(d0);
     d0.querySelector('#pc11ok').onclick=()=>close(opts&&opts.done);
     return;
   }
   if(opts&&typeof opts.onTotals==='function'){
    /* v16: المستدعي (عمق المسيرة) يطبق التأثير مرة واحدة على S وعمقه؛
       التطبيق هنا أيضًا كان سيضاعف XP/الشهرة/المعنويات */
    opts.onTotals({...tot});
   } else if(s){
    /* v17: صيغة تأثير واحدة من career-truth لكل المؤتمرات */
    if(window.CAREER_TRUTH)CAREER_TRUTH.applyPressTotals(s,tot);
    else{
     const _n=(v,d)=>{v=+v;return Number.isFinite(v)?v:d};
     s.xp=Math.max(0,_n(s.xp,0)+tot.xp);
     s.fame=Math.max(0,_n(s.fame,0)+Math.max(-3,Math.min(4,Math.round((tot.media+tot.fans)/2))));
     s.morale=Math.max(0,Math.min(100,_n(s.morale,50)+tot.morale));
     s.media=Math.max(0,Math.min(100,_n(s.media,50)+tot.media));
     s.board=Math.max(0,Math.min(100,_n(s.board,50)+tot.board));
     s.fanTrust=Math.max(0,Math.min(100,_n(s.fanTrust,50)+tot.fans));
     s.followers=Math.max(0,_n(s.followers,0)+tot.fans*120);
    }
    if(typeof save==='function')save();
   }
  }catch(e){}
  const line=(n,v)=>'<div class="row">'+n+' '+(v>=0?'+':'')+v+'</div>';
  const d=document.createElement('div');d.className='sum';
  d.innerHTML='<b>انتهى المؤتمر الصحفي</b>'+line('خبرة',tot.xp)+line('إعلام',tot.media)+line('جماهير',tot.fans)+line('إدارة',tot.board)+line('معنويات',tot.morale)+
   '<div class="row" style="color:#9fb4cc;font-size:12px">الكلام اللي اخترته بيتحسب في علاقتك بالنادي والجمهور</div>'+
   '<button id="pc11ok">تمام</button>';
  root.appendChild(d);
  d.querySelector('#pc11ok').onclick=()=>close(opts&&opts.done);
 }
}
window.openPress3D=start;
/* fire after a match: wrap the match launcher, run the conference, then continue */
(function(){
 const prev=window.startLive;
 if(!prev||prev.__pc11)return;
 const w=function(cfg,cb){
  if(cfg&&(cfg.drill||cfg.career===false))return prev.call(this,cfg,cb); /* v13: لا مؤتمر بعد مباراة ودية/طور سريع */
  return prev.call(this,cfg,function(result){
   const cont=()=>{if(typeof cb==='function')cb(result)};
   try{ if(window.openPress3D&&Math.random()<1) start({result:result,done:cont}); else cont(); }
   catch(e){cont()}
  });
 };
 w.__pc11=1;window.startLive=w;
})();
})();
