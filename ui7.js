/* ui7: 3D negotiation room. CC0 room asset, original dialogue. Optional save fields only. */
(function(){
const css=document.createElement('style');css.textContent=`
#ng7{position:fixed;inset:0;z-index:100100;background:#05080f;color:#fff;direction:rtl;font-family:inherit}
#ng7 canvas{display:block;width:100%;height:100%}
#ng7 .cv7{position:absolute;inset:0}
#ng7 .ov7{position:absolute;inset:0;pointer-events:none}
#ng7 .ov7>*{pointer-events:auto}
#ng7 .bar7{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:linear-gradient(#000a,#0000);font-size:13px}
#ng7 .dlg7{position:absolute;left:0;right:0;bottom:0;padding:14px 16px 18px;background:linear-gradient(#0000,#000c 40%)}
#ng7 .who7{font-size:12px;color:#9fe0b4;margin-bottom:6px}
#ng7 .say7{font-size:16px;line-height:1.6;margin-bottom:10px;max-width:900px}
#ng7 .opt7{display:flex;flex-wrap:wrap;gap:8px}
#ng7 .o7{background:#101c3a;border:1px solid #2c3d70;color:#fff;border-radius:12px;padding:9px 13px;font-size:13px;cursor:pointer;font-family:inherit;text-align:right;max-width:420px}
#ng7 .o7:hover{background:#1a2c56;border-color:#4a6bb0}
#ng7 .o7 b{color:#ffd23f;font-weight:800}
#ng7 .skip7{background:#0006;border:1px solid #ffffff33;color:#fff;border-radius:10px;padding:6px 12px;font-size:12px;cursor:pointer;font-family:inherit}
#ng7 .ld7{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#05080f;font-size:15px;color:#9fe0b4}
#ng7 .end7{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#000b;gap:12px;text-align:center}
#ng7 .end7 b{font-size:26px;color:#ffd23f}
`;
document.head.appendChild(css);
function esc(s){return String(s||'').replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]))}
function dom(){try{return PERS?PERS.top():'conf'}catch(e){return 'conf'}}
function rounds(club){
 const R=[];
 R.push({who:'مدير النادي',say:'عقدك مع '+club+' خلص. عندنا استعداد نمدد، بس لازم نتفق على الأرقام. إيه اللي في دماغك؟',
  opts:[
   {t:'أنا واثق في نفسي: عايز راتب أعلى من اللي بتقوله',k:'conf',wage:1.28,rel:-1,xp:12,rep:2,drift:'press_good'},
   {t:'الحمد لله على أي حاجة، المهم ألعب',k:'hum',wage:1.06,rel:2,xp:8,rep:0,drift:'praise'},
   {t:'عايز أعرف مستقبل الفريق قبل أي رقم',k:'lead',wage:1.14,rel:1,xp:10,rep:1,drift:'praise'}
  ]});
 R.push({who:'الوكيل',say:'الرقم اللي طلبه النادي أقل من قيمتك في السوق. أضغط معاك ولا نمشي بهدوء؟',
  opts:[
   {t:'اضغط. أنا مش محتاج حد يشفق عليّ',k:'conf',wage:1.22,rel:-2,xp:14,rep:2,drift:'press_bad'},
   {t:'خليها هادية، مش عايز مشاكل',k:'calm',wage:1.1,rel:2,xp:9,rep:0,drift:'praise'},
   {t:'قول اللي عندك بصراحة، الجمهور يستاهل يعرف',k:'media',wage:1.16,rel:-1,xp:11,rep:3,drift:'press_good'}
  ]});
 R.push({who:'مدير النادي',say:'آخر حاجة: مدة العقد. سنتين، تلاتة، ولا نضيف شرط جزائي يسمح لك تمشي؟',
  opts:[
   {t:'سنتين وخلاص، أنا عايز أكون حر',k:'amb',wage:1.18,rel:0,xp:10,rep:1,drift:'press_good'},
   {t:'تلاتة، أنا مبسوط هنا',k:'hum',wage:1.08,rel:2,xp:9,rep:0,drift:'praise'},
   {t:'تلاتة بشرط جزائي، وخلوا الباب مفتوح',k:'lead',wage:1.15,rel:1,xp:12,rep:1,drift:'praise'}
  ]});
 return R;
}
function start(){
 if(typeof S==='undefined'||!S)return;
 const club=(typeof myClub==='function'?myClub().name:'النادي');
 const R=rounds(club);
 document.querySelectorAll('.scn,.ptScene,#pm5').forEach(e=>e.remove());
 const root=document.createElement('div');root.id='ng7';
 root.innerHTML='<div class="cv7"></div><div class="ov7"></div><div class="ld7">جاري تجهيز غرفة التفاوض...</div>';
 document.body.appendChild(root);
 let renderer,scene,cam,raf,shot=0,idx=0;
 const total={wage:1,rel:0,xp:0,rep:0};
 Promise.all([
  import('three'),
  import('three/addons/loaders/GLTFLoader.js'),
  import('three/addons/libs/meshopt_decoder.module.js'),
  import('three/addons/loaders/KTX2Loader.js'),
  import('three/addons/utils/SkeletonUtils.js')
 ]).then(async ([THREE,G,MK,KX,SU])=>{
  renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.setSize(innerWidth,innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=true;
  root.querySelector('.cv7').appendChild(renderer.domElement);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x0a0f1a);
  cam=new THREE.PerspectiveCamera(46,innerWidth/innerHeight,.05,120);
  scene.add(new THREE.HemisphereLight(0xdff0ff,0x30323a,1.15));
  const key=new THREE.DirectionalLight(0xfff2d8,1.9);key.position.set(2.6,4.2,2.2);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
  const fill=new THREE.DirectionalLight(0xa8c8ff,.7);fill.position.set(-3,2.6,-2);scene.add(fill);
  const L=new G.GLTFLoader();L.setMeshoptDecoder(MK.MeshoptDecoder);
  L.setKTX2Loader(new KX.KTX2Loader().setTranscoderPath('lib/addons/libs/basis/').detectSupport(renderer));
  const room=await new Promise((res,rej)=>L.load('assets/rooms/meeting.glb',res,undefined,rej));
  const ro=room.scene;const bb=new THREE.Box3().setFromObject(ro);
  ro.position.y-=bb.min.y;scene.add(ro);
  const size=bb.getSize(new THREE.Vector3());
  const mixers=[];
  try{
   const cg=await new Promise((res,rej)=>new G.GLTFLoader().load('assets/chars/suit.glb',res,undefined,rej));
   const base=cg.scene;const pb=new THREE.Box3().setFromObject(base);const ph=pb.max.y-pb.min.y||1.8;const sc=1.78/ph;
   const clip=(nm)=>{return (cg.animations||[]).find(a=>a.name.indexOf(nm)>=0)||null};
   const mk=(x,z,rot,col,anim)=>{
    const o=SU.clone(base);o.scale.setScalar(sc);
    o.traverse(n=>{if(n.isMesh&&n.material){n.material=n.material.clone();
      if(col&&n.material.color)n.material.color.lerp(new THREE.Color(col),.8);
      n.castShadow=true;n.frustumCulled=false}});
    o.position.set(x,-pb.min.y*sc,z);o.rotation.y=rot;scene.add(o);
    const cl=clip(anim||'Idle');
    if(cl){const mx=new THREE.AnimationMixer(o);mx.clipAction(cl).play();mixers.push(mx)}
    return o};
   const tz=size.z/2;
   mk(0,tz*.62,Math.PI,0x1b2436,'Idle');
   mk(-1.25,tz*.62,Math.PI,0x2a3550,'Idle');
   mk(0,-tz*.62,0,null,'Idle');
  }catch(e){window.__ngCharErr=String(e&&e.message||e)}
  const shots=[
   {p:[0,1.56,-1.78],l:[0,1.12,1.05]},
   {p:[1.72,1.50,1.15],l:[-0.55,1.22,-0.25]},
   {p:[-1.45,1.42,-0.95],l:[0.45,1.20,0.95]}
  ];
  function place(){const s=shots[shot%shots.length];cam.position.set(s.p[0],s.p[1],s.p[2]);cam.lookAt(s.l[0],s.l[1],s.l[2])}
  place();
  let last=performance.now();
  function loop(){raf=requestAnimationFrame(loop);const now=performance.now();const dt=Math.min(.05,(now-last)/1000);last=now;mixers.forEach(m=>m.update(dt));const s=shots[shot%shots.length];cam.lookAt(s.l[0],s.l[1],s.l[2]);renderer.render(scene,cam)}
  loop();
  addEventListener('resize',()=>{if(!renderer)return;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
  const ld=root.querySelector('.ld7');if(ld)ld.remove();
  ui();
 }).catch(e=>{const d=root.querySelector('.ld7');if(d)d.textContent='تعذّر تحميل الغرفة';setTimeout(()=>{try{root.remove()}catch(x){}},1800)});
 function ui(){
  const r=R[idx];
  const head='<div class="bar7"><div>غرفة التفاوض — '+esc(club)+'</div><div><button class="skip7" id="sk7">تخطي</button></div></div>';
  const NM={conf:'واثق',hum:'متواضع',calm:'هادي',lead:'قيادي',media:'إعلامي',amb:'طموح'};
  const opts=r.opts.map((o,i)=>'<button class="o7" data-i="'+i+'">'+esc(o.t)+' <b>'+(NM[o.k]||'')+'</b></button>').join('');
  root.querySelector('.ov7').innerHTML=head+'<div class="dlg7"><div class="who7">'+esc(r.who)+'</div><div class="say7">'+esc(r.say)+'</div><div class="opt7">'+opts+'</div></div>';
  root.querySelector('#sk7').onclick=()=>{if(raf)cancelAnimationFrame(raf);root.remove()};
  root.querySelectorAll('.o7').forEach(b=>b.onclick=()=>{
   const o=r.opts[+b.dataset.i];
   total.wage*=o.wage;total.rel+=o.rel;total.xp+=o.xp;total.rep+=o.rep;
   try{if(window.PERS)PERS.drift(o.drift)}catch(e){}
   idx++;shot++;
   if(idx<R.length)ui();else sign();
  });
 }
 function sign(){
  root.querySelector('.ov7').innerHTML='<div class="bar7"><div>التوقيع — '+esc(club)+'</div></div>'+
   '<div class="end7"><b>تم التوقيع</b><div>الراتب الجديد: '+Math.round((S.wage||500)*total.wage).toLocaleString('en-US')+' ج أسبوعياً</div>'+
   '<div style="font-size:13px;color:#9fe0b4">XP +'+total.xp+' • علاقة الإدارة '+(total.rel>=0?'+':'')+total.rel+' • سمعة +'+total.rep+'</div>'+
   '<button class="o7" id="ok7" style="margin-top:10px">تمام</button></div>';
  try{S.wage=Math.round((S.wage||500)*total.wage);S.xp=(S.xp||0)+total.xp;S.fame=Math.max(0,(S.fame||0)+total.rep);if(typeof save==='function')save()}catch(e){}
  root.querySelector('#ok7').onclick=()=>{if(raf)cancelAnimationFrame(raf);root.remove();try{if(S.tab==='hub')render()}catch(e){}};
 }
}
window.openNego=start;
function hook(){
 if(!window.rHub||window.rHub.__h)return;
 const old=window.rHub;
 const w=function(){old.apply(this,arguments);
  try{const c=document.createElement('div');c.className='card';c.style.cursor='pointer';
   c.innerHTML='<h3>غرفة التفاوض (3D)</h3><div class="mut">تفاوض على عقدك مع مدير النادي ووكيلك — كلامك بيتأثر بشخصيتك</div>';
   c.onclick=()=>start();
   if(window.app&&app.appendChild)app.appendChild(c)}catch(e){}}
 w.__h=1;window.rHub=w;
}
setTimeout(hook,400);setTimeout(hook,2500);
})();
