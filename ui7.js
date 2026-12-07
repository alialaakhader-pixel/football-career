/* ui7: 3D negotiation room. CC0 room asset, original dialogue. Optional save fields only. */
(function(){
const css=document.createElement('style');css.textContent=`
#ng7{position:fixed;inset:0;z-index:100100;background:#05080f;color:#fff;direction:rtl;font-family:inherit}
#ng7 canvas{display:block;width:100%;height:100%}
#ng7 .cv7{position:absolute;inset:0;animation:fade7 .6s ease both}
#ng7 .vig7{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,#0000 45%,#0009 100%)}
@keyframes fade7{from{opacity:0}to{opacity:1}}
#ng7 .fl7{position:absolute;inset:0;background:#fff;pointer-events:none;animation:fl7 .55s ease-out both}
@keyframes fl7{0%{opacity:.9}100%{opacity:0}}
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
@keyframes dr7{to{stroke-dashoffset:0}}
#ng7 .sg7w{width:min(72vw,340px);margin:2px auto}
`;
document.head.appendChild(css);
function esc(s){return String(s||'').replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]))}
function dom(){try{return PERS?PERS.top():'conf'}catch(e){return 'conf'}}
function rounds(club,wage,sign){
 const R=[];
 const money=n=>{const v=Math.round(wage*n);try{if(typeof fmtMoney==='function')return fmtMoney(v)}catch(e){}return '$'+v.toLocaleString('en-US')};
 if(sign){
  R.push({who:'مدير النادي',say:'أهلاً بيك في '+club+'. أول عقد ليك معانا. الرقم اللي في إيدنا '+money(1.00)+' في الأسبوع، وبنشوف إنك تستاهل أكتر لو أثبتت نفسك. قول عايز كام.',
   opts:[
    {t:'أنا واثق في نفسي. عايز أعلى من كده: '+money(1.26)+' في الأسبوع',k:'conf',wage:1.26,rel:-1,xp:12,rep:2,drift:'press_good'},
    {t:'الحمد لله على أي حاجة، المهم ألعب. '+money(1.00)+' كفاية',k:'hum',wage:1.00,rel:2,xp:8,rep:0,drift:'praise'},
    {t:'قبل أي رقم، عايز أعرف خطة الفريق معايا. وبعدين نتكلم في '+money(1.12),k:'lead',wage:1.12,rel:1,xp:10,rep:1,drift:'praise'}
   ]});
  R.push({who:'الوكيل',say:'أنا وكيلك في أول عقد ليك، وده أهم توقيع في حياتك. النادي عايز يوقّعك بأقل رقم. نضغط مع بعض ولا نمشي هادي؟',
   opts:[
    {t:'اضغط. أنا مش محتاج حد يشفق عليّ: '+money(1.20)+' في الأسبوع',k:'conf',wage:1.20,rel:-2,xp:14,rep:2,drift:'press_bad'},
    {t:'خليها هادية، أنا مش عايز مشاكل قبل أول ماتش. '+money(1.08)+' مقبول',k:'calm',wage:1.08,rel:2,xp:9,rep:0,drift:'praise'},
    {t:'اتكلم بصراحة، الجمهور يستاهل يعرف إني جاي ألعب: '+money(1.14)+' في الأسبوع',k:'media',wage:1.14,rel:-1,xp:11,rep:3,drift:'press_good'}
   ]});
  R.push({who:'مدير النادي',say:'آخر حاجة قبل ما نمضي: مدة العقد. سنتين، ولا تلاتة، ولا نحط شرط جزائي يسمح لك تمشي في أي وقت؟',
   opts:[
    {t:'سنتين وخلاص، أنا عايز أكون حر: '+money(1.16)+' في الأسبوع',k:'amb',wage:1.16,rel:0,xp:10,rep:1,drift:'press_good'},
    {t:'تلاتة، أنا مبسوط إني هنا: '+money(1.06)+' في الأسبوع',k:'hum',wage:1.06,rel:2,xp:9,rep:0,drift:'praise'},
    {t:'تلاتة بشرط جزائي، وخلّوا الباب مفتوح: '+money(1.13)+' في الأسبوع',k:'lead',wage:1.13,rel:1,xp:12,rep:1,drift:'praise'}
   ]});
  return R;
 }
 R.push({who:'مدير النادي',say:'عقدك مع '+club+' خلص خلاص. آخر رقم عندنا '+money(1.06)+' في الأسبوع. قول عايز كام.',
  opts:[
   {t:'أنا واثق في نفسي. عايز أعلى من كده: '+money(1.28)+' في الأسبوع',k:'conf',wage:1.28,rel:-1,xp:12,rep:2,drift:'press_good'},
   {t:'الحمد لله على أي حاجة، المهم ألعب. '+money(1.06)+' كفاية',k:'hum',wage:1.06,rel:2,xp:8,rep:0,drift:'praise'},
   {t:'قبل أي رقم، عايز أعرف خطة الفريق للموسم الجاي. وبعدين نتكلم في '+money(1.14),k:'lead',wage:1.14,rel:1,xp:10,rep:1,drift:'praise'}
  ]});
 R.push({who:'الوكيل',say:'الرقم اللي عرضه النادي أقل من قيمتك في السوق. أضغط معاك، ولا نمشي بهدوء؟',
  opts:[
   {t:'اضغط. أنا مش محتاج حد يشفق عليّ: '+money(1.22)+' في الأسبوع',k:'conf',wage:1.22,rel:-2,xp:14,rep:2,drift:'press_bad'},
   {t:'خليها هادية، أنا مش عايز مشاكل. '+money(1.10)+' مقبول',k:'calm',wage:1.10,rel:2,xp:9,rep:0,drift:'praise'},
   {t:'اتكلم بصراحة، الجمهور يستاهل يعرف: '+money(1.16)+' في الأسبوع',k:'media',wage:1.16,rel:-1,xp:11,rep:3,drift:'press_good'}
  ]});
 R.push({who:'مدير النادي',say:'آخر حاجة: مدة العقد. سنتين، ولا تلاتة، ولا نحط شرط جزائي يسمح لك تمشي في أي وقت؟',
  opts:[
   {t:'سنتين وخلاص، أنا عايز أكون حر: '+money(1.18)+' في الأسبوع',k:'amb',wage:1.18,rel:0,xp:10,rep:1,drift:'press_good'},
   {t:'تلاتة، أنا مبسوط هنا: '+money(1.08)+' في الأسبوع',k:'hum',wage:1.08,rel:2,xp:9,rep:0,drift:'praise'},
   {t:'تلاتة بشرط جزائي، وخلّوا الباب مفتوح: '+money(1.15)+' في الأسبوع',k:'lead',wage:1.15,rel:1,xp:12,rep:1,drift:'praise'}
  ]});
 return R;
}
function start(opts){
 const SIGN=!!(opts&&opts.mode==='sign');
 if(!SIGN&&(typeof S==='undefined'||!S))return;
 const club=SIGN?opts.club:(typeof myClub==='function'?myClub().name:'النادي');
 const baseWage=SIGN?(opts.wage||200):(S.wage||500);
 const R=rounds(club,baseWage,SIGN);
 document.querySelectorAll('.scn,.ptScene,#pm5').forEach(e=>e.remove());
 const root=document.createElement('div');root.id='ng7';
 root.innerHTML='<div class="cv7"></div><div class="vig7"></div><div class="ov7"></div><div class="ld7">جاري تجهيز غرفة التفاوض...</div>';
 document.body.appendChild(root);
 let renderer,scene,cam,raf,shot=0,idx=0,signCam=null;const heads=[];
 const total={wage:1,rel:0,xp:0,rep:0};
 Promise.all([
  import('three'),
  import('three/addons/loaders/GLTFLoader.js'),
  import('three/addons/libs/meshopt_decoder.module.js'),
  import('three/addons/loaders/KTX2Loader.js'),
  import('three/addons/utils/SkeletonUtils.js')
 ]).then(async ([THREE,G,MK,KX,SU])=>{
  renderer=new THREE.WebGLRenderer({antialias:true});
  const VS=(window.__viewSize?window.__viewSize():{w:innerWidth,h:innerHeight});renderer.setPixelRatio((window.__APP?Math.min(3,devicePixelRatio||1):Math.min(2,devicePixelRatio||1)));renderer.setSize(VS.w,VS.h);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=true;
  root.querySelector('.cv7').appendChild(renderer.domElement);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x0a0f1a);
  cam=new THREE.PerspectiveCamera(46,VS.w/VS.h,.05,120);
  scene.add(new THREE.HemisphereLight(0xffe8cc,0x3a342c,1.35));
  {const cv=document.createElement('canvas');cv.width=512;cv.height=256;const x=cv.getContext('2d');
   const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#0b1730');g.addColorStop(.55,'#243a55');g.addColorStop(.8,'#7a6a52');g.addColorStop(1,'#2a2620');
   x.fillStyle=g;x.fillRect(0,0,512,256);
   let rr=7;const rnd=()=>{rr=(rr*1103515245+12345)%2147483648;return rr/2147483648};
   for(let i=0;i<90;i++){const bx=rnd()*512,by=90+rnd()*140,w=3+rnd()*10,h=6+rnd()*40;x.fillStyle='rgba(20,26,40,.85)';x.fillRect(bx,by,w,h);
    for(let k=0;k<5;k++){if(rnd()<.6){x.fillStyle='rgba(255,214,150,'+(.25+rnd()*.5)+')';x.fillRect(bx+1+rnd()*(w-2),by+2+rnd()*(h-4),1.5,1.5)}}}
   const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
   const bd=new THREE.Mesh(new THREE.PlaneGeometry(26,12),new THREE.MeshBasicMaterial({map:tx}));
   bd.position.set(0,4.2,-7.2);scene.add(bd);
   const bd2=bd.clone();bd2.position.set(-8.4,4.2,0);bd2.rotation.y=Math.PI/2;scene.add(bd2);
   const bd3=bd.clone();bd3.position.set(8.4,4.2,0);bd3.rotation.y=-Math.PI/2;scene.add(bd3);}
  {const cv=document.createElement('canvas');cv.width=512;cv.height=256;const x=cv.getContext('2d');
   const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#0b1730');g.addColorStop(.55,'#243a55');g.addColorStop(.8,'#7a6a52');g.addColorStop(1,'#2a2620');
   x.fillStyle=g;x.fillRect(0,0,512,256);
   let rr=7;const rnd=()=>{rr=(rr*1103515245+12345)%2147483648;return rr/2147483648};
   for(let i=0;i<90;i++){const bx=rnd()*512,by=90+rnd()*140,w=3+rnd()*10,h=6+rnd()*40;x.fillStyle='rgba(20,26,40,.85)';x.fillRect(bx,by,w,h);
    for(let k=0;k<5;k++){if(rnd()<.6){x.fillStyle='rgba(255,214,150,'+(.25+rnd()*.5)+')';x.fillRect(bx+1+rnd()*(w-2),by+2+rnd()*(h-4),1.5,1.5)}}}
   const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
   const mat=new THREE.MeshBasicMaterial({map:tx});
   const bd=new THREE.Mesh(new THREE.PlaneGeometry(26,12),mat);
   bd.position.set(0,4.2,-7.2);scene.add(bd);
   const bd2=bd.clone();bd2.position.set(-8.4,4.2,0);bd2.rotation.y=Math.PI/2;scene.add(bd2);
   const bd3=bd.clone();bd3.position.set(8.4,4.2,0);bd3.rotation.y=-Math.PI/2;scene.add(bd3);}
  const key=new THREE.DirectionalLight(0xffd9a8,2.1);key.position.set(2.4,3.4,1.8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0012;scene.add(key);
  const rim=new THREE.DirectionalLight(0x9fc4ff,.55);rim.position.set(-3,2.4,-2.4);scene.add(rim);
  const lamp=new THREE.PointLight(0xffcf9a,18,9,2);lamp.position.set(0,2.55,0);scene.add(lamp);
  const L=new G.GLTFLoader();L.setMeshoptDecoder(MK.MeshoptDecoder);
  L.setKTX2Loader(new KX.KTX2Loader().setTranscoderPath('lib/addons/libs/basis/').detectSupport(renderer));
  const room=await new Promise((res,rej)=>L.load('assets/rooms/meeting.glb',res,undefined,rej));
  const ro=room.scene;const bb=new THREE.Box3().setFromObject(ro);
  ro.position.y-=bb.min.y;scene.add(ro);
  const size=bb.getSize(new THREE.Vector3());
  const mixers=[];const sitters=[];
  try{
   const [pg,cj]=await Promise.all([
     new Promise((res,rej)=>new G.GLTFLoader().load('assets/p/player_lo.gltf',res,undefined,rej)),
     fetch('assets/p/clips.json').then(r=>r.json())
   ]);
   const bones={};let hips=null;
   pg.scene.traverse(n=>{if(n.isBone){const k=n.name.replace(/^mixamorig5/,'').replace(/_\d+$/,'');bones[k]=n.name;if(k==='Hips')hips=n}});
   const rest=hips?hips.position.toArray():[0,0,0];
   const RC=(id)=>{const c=cj.find(x=>x.id===id);if(!c)return null;
     const tr=c.tr.map(t=>{const k=t.n.split('.');const b=bones[k[0].replace('mixamorig','')];if(!b)return null;
       if(k[1]==='position'){const v=new Float32Array(t.v.length);for(let i=0;i<v.length;i+=3){v[i]=rest[0];v[i+1]=t.v[i+1]*.01;v[i+2]=rest[2]}return new THREE.VectorKeyframeTrack(b+'.position',t.t,v)}
       return new THREE.QuaternionKeyframeTrack(b+'.quaternion',t.t,Float32Array.from(t.v))}).filter(Boolean);
     return new THREE.AnimationClip(c.id,c.dur,tr)};
   const idleClip=RC('c63fff66');
   const pb=new THREE.Box3().setFromObject(pg.scene);const ph=pb.max.y-pb.min.y||1.8;
   const base=1.78/ph;
   const suitOf=(n)=>{const RN={Object_8:'Body',Object_10:'Lash',Object_12:'Hair',Object_14:'Shirt',Object_16:'Shoes',Object_18:'Shorts',Object_20:'Socks'};return RN[n.name]||n.name};
   const sg=await new Promise((res,rej)=>L.load('assets/chars/suit_real.glb',res,undefined,rej));
   const sbox=new THREE.Box3().setFromObject(sg.scene);const sh0=sbox.max.y-sbox.min.y||1.8;const sBase=1.80/sh0;
   const SEAT=.455;
   const V3=(x,y,z)=>new THREE.Vector3(x,y,z).normalize();
   const makeRig=(root)=>{
    const B={},AX={},QR={};
    root.updateMatrixWorld(true);
    root.traverse(n=>{if(n.isBone){B[n.name]=n;QR[n.name]=n.quaternion.clone()}});
    for(const k in B){const b=B[k];const ch=b.children.filter(c=>c.isBone)[0];if(!ch)continue;
     const wp=new THREE.Vector3(),cp=new THREE.Vector3();b.getWorldPosition(wp);ch.getWorldPosition(cp);
     const dir=cp.sub(wp);if(dir.lengthSq()<1e-9)continue;
     const Qp=new THREE.Quaternion();b.parent.getWorldQuaternion(Qp);
     AX[k]=dir.normalize().applyQuaternion(Qp.clone().multiply(QR[k])).normalize();}
    const aim=(name,dir)=>{
     const b=B[name],ax=AX[name];if(!b||!ax)return;
     b.parent.updateWorldMatrix(true,false);
     const Qp=new THREE.Quaternion();b.parent.getWorldQuaternion(Qp);
     const v=ax.clone().applyQuaternion(Qp.clone().multiply(QR[name])).normalize();
     const R=new THREE.Quaternion().setFromUnitVectors(v,dir.clone().normalize());
     b.quaternion.copy(Qp.clone().invert().multiply(R).multiply(Qp).multiply(QR[name]));
     b.updateMatrixWorld(true)};
    const twist=(name,ang)=>{
     const b=B[name];if(!b)return;
     b.parent.updateWorldMatrix(true,false);
     const Qp=new THREE.Quaternion();b.parent.getWorldQuaternion(Qp);
     const Qy=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ang);
     b.quaternion.copy(Qp.clone().invert().multiply(Qy).multiply(Qp).multiply(b.quaternion.clone()));
     b.updateMatrixWorld(true)};
    return {B,aim,twist};
   };
   const poseSeat=(root,opt)=>{
    const B={};root.updateMatrixWorld(true);
    root.traverse(n=>{if(n.isBone)B[n.name]=n});
    const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0);
    const rot=(nm,axis,ang)=>{const b=B[nm];if(!b)return;b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,ang))};
    const lean=opt.leanAmt==null?.10:opt.leanAmt;
    // torso: small forward lean from bind pose (keeps the skin clean)
    rot('Spine',X,-lean*.35);rot('Spine01',X,-lean*.35);rot('Spine02',X,-lean*.3);
    // seated legs: thighs forward, knees bent, shins down, feet flat
    rot('LeftUpLeg',X,-1.42);rot('RightUpLeg',X,-1.42);
    rot('LeftLeg',X,1.40);rot('RightLeg',X,1.40);
    rot('LeftFoot',X,-.02);rot('RightFoot',X,-.02);
    const Z=new THREE.Vector3(0,0,1);
    const aZ=opt.armZ==null?.35:opt.armZ, aX=opt.armX==null?.95:opt.armX, faA=opt.faA==null?-.90:opt.faA;
    rot('LeftArm',Z,aZ);rot('RightArm',Z,-aZ);
    rot('LeftArm',X,aX);rot('RightArm',X,aX);
    rot('LeftForeArm',X,faA);rot('RightForeArm',X,faA);
    rot('LeftForeArm',Y,.15);rot('RightForeArm',Y,-.15);
    if(opt.turn){rot('Head',Y,opt.turn);rot('neck',Y,opt.turn*.3)}
    if(opt.headUp){rot('Head',X,-opt.headUp);rot('neck',X,-opt.headUp*.5)}
    root.updateMatrixWorld(true);
    const v=new THREE.Vector3();let hipY=null;
    if(B.Hips){B.Hips.getWorldPosition(v);hipY=v.y}
    const sway=[];
    ['Spine','Spine01','Head'].forEach(k=>{if(B[k])sway.push({b:B[k],q:B[k].quaternion.clone()})});
    return {hipY,sway};
   };
   const sit=(o,opt)=>{
    o.position.y=0;o.updateMatrixWorld(true);
    const r=poseSeat(o,opt);
    o.position.y=SEAT-(r.hipY==null?SEAT:r.hipY);
    sitters.push({sway:r.sway,ph:opt.ph||0,lean:opt.lean==null?1:opt.lean});
    try{o.updateMatrixWorld(true);const hb=o.getObjectByName('Head')||o.getObjectByName('head');if(hb){const hv=new THREE.Vector3();hb.getWorldPosition(hv);heads.push({obj:o,hv})}}catch(e){}
    return o};
   const mkSuit=(x,z,rot,opt)=>{
    const o=SU.clone(sg.scene);
    o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;
     n.material=n.material.clone();
     if(n.material.color)n.material.color.lerp(new THREE.Color(opt.suit),.5);
     n.material.roughness=.78;n.material.metalness=.04});
    const sc=sBase*opt.h;o.scale.setScalar(sc);
    o.position.set(x,-sbox.min.y*sc+opt.seatY,z);o.rotation.y=rot;
    scene.add(o);
    sit(o,opt);
    return o};
   const mk=(x,z,rot,opt)=>{
    const o=SU.clone(sg.scene);
    o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;
     n.material=n.material.clone();
     if(n.material.color)n.material.color.lerp(new THREE.Color(opt.suit||'#4a5568'),.62);
     n.material.roughness=.82;n.material.metalness=.02});
    const sc=sBase*(opt.h||1.0);o.scale.setScalar(sc);
    o.position.set(x,-sbox.min.y*sc+opt.seatY,z);o.rotation.y=rot;
    scene.add(o);
    sit(o,opt);
    return o};
   const tz=size.z/2;const seatY=0;
   window.__ngRoom={x:size.x,y:size.y,z:size.z,tz};
   mk(-0.85,-0.91,0.0,{suit:'#59616f',h:1.0,seatY,ph:0,turn:0.10,armZ:.55,armX:1.05,faA:-1.15});
   {const o=pg.scene;
    const look=(SIGN?(opts.look||{}):(S.look||{}))||{};
    const kit=SIGN?(opts.kit||'#2a8ae8'):(()=>{try{return S.clubs[S.club].kit||'#2a8ae8'}catch(e){return '#2a8ae8'}})();
    let shirt=null,bodyM=null,hairM=null,lashM=null;
    o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;n.material=n.material.clone();
     const nm=n.name||'';
     if(/Object_8$/.test(nm))bodyM=n;else if(/Object_10$/.test(nm))lashM=n;else if(/Object_12$/.test(nm))hairM=n;else if(/Object_14$/.test(nm))shirt=n});
    if(bodyM&&look.skin)bodyM.material.color.set(look.skin);
    if(hairM&&look.hair)hairM.material.color.set(look.hair);
    if(lashM&&(look.brow||look.hair))lashM.material.color.set(look.brow||look.hair);
    if(shirt)shirt.material.color.set(kit);
    o.updateMatrixWorld(true);
    const bbP=new THREE.Box3().setFromObject(o);const phP=bbP.max.y-bbP.min.y||1.8;
    const scP=1.78*(look.h||1)/phP;o.scale.setScalar(scP);
    const Bp={};o.updateMatrixWorld(true);o.traverse(n=>{if(n.isBone)Bp[n.name.replace(/^mixamorig5:?/,'').replace(/_\d+$/,'')]=n});
    const rotP=(nm,axis,ang)=>{const b=Bp[nm];if(b)b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,ang))};
    const XP=new THREE.Vector3(1,0,0),ZP=new THREE.Vector3(0,0,1);
    const QRp={},AXp={};
    for(const k in Bp)QRp[k]=Bp[k].quaternion.clone();
    for(const k in Bp){const b=Bp[k];const ch=b.children.filter(c=>c.isBone)[0];if(!ch)continue;
     const wp=new THREE.Vector3(),cp2=new THREE.Vector3();b.getWorldPosition(wp);ch.getWorldPosition(cp2);
     const dir=cp2.sub(wp);if(dir.lengthSq()<1e-9)continue;
     const Qq=new THREE.Quaternion();b.parent.getWorldQuaternion(Qq);
     AXp[k]=dir.normalize().applyQuaternion(Qq.clone().multiply(QRp[k]).invert()).normalize()}
    const aimP=(name,dx,dy,dz)=>{const b=Bp[name],ax=AXp[name];if(!b||!ax)return;
     b.parent.updateWorldMatrix(true,false);
     const Qq=new THREE.Quaternion();b.parent.getWorldQuaternion(Qq);
     const v=ax.clone().applyQuaternion(Qq.clone().multiply(QRp[name])).normalize();
     const R=new THREE.Quaternion().setFromUnitVectors(v,new THREE.Vector3(dx,dy,dz).normalize());
     b.quaternion.copy(Qq.clone().invert().multiply(R).multiply(Qq).multiply(QRp[name]));
     b.updateMatrixWorld(true)};
    // seated on the chair: thighs forward, knees bent, feet flat, hands resting on the table
    rotP('LeftUpLeg',XP,-1.40);rotP('RightUpLeg',XP,-1.40);
    rotP('LeftLeg',XP,1.36);rotP('RightLeg',XP,1.36);
    rotP('LeftFoot',XP,-.05);rotP('RightFoot',XP,-.05);
    rotP('Spine',XP,-.06);rotP('Spine1',XP,-.05);rotP('Spine2',XP,-.04);
    aimP('LeftArm',.10,-.185,.221);aimP('RightArm',-.10,-.185,.221);
    aimP('LeftForeArm',-.02,-.04,.24);aimP('RightForeArm',.02,-.04,.24);
    rotP('Head',new THREE.Vector3(0,1,0),-.10);
    o.updateMatrixWorld(true);
    o.position.set(-0.82,0,0.80);o.rotation.y=Math.PI;
    o.updateMatrixWorld(true);
    const hip=new THREE.Vector3();if(Bp.Hips)Bp.Hips.getWorldPosition(hip);
    o.position.y=SEAT-(Bp.Hips?hip.y:SEAT);
    o.updateMatrixWorld(true);
    try{const hw=(n)=>{const b=Bp[n];if(!b)return null;const v=new THREE.Vector3();b.getWorldPosition(v);return [+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3)]};
     window.__ngHands={L:hw('LeftHand'),R:hw('RightHand'),LS:hw('LeftArm'),RS:hw('RightArm'),LFA:hw('LeftForeArm'),RFA:hw('RightForeArm')}}catch(e){}
    scene.add(o);
    try{window.__pp={pos:o.position.toArray(),sc:o.scale.toArray(),vis:o.visible,par:!!o.parent,rot:o.rotation.y}}catch(e){}
    const swayP=[];['Spine','Spine1','Spine2','Head'].forEach(k=>{if(Bp[k])swayP.push({b:Bp[k],q:Bp[k].quaternion.clone()})});
    sitters.push({sway:swayP,ph:.7,lean:1});
    try{const hb=Bp.Head;if(hb){const hv=new THREE.Vector3();hb.getWorldPosition(hv);heads.push({obj:o,hv})}}catch(e){}
   }
   if(SIGN){mkSuit(-0.85,-0.90,0.0,{suit:'#3a3f4a',h:1.035,seatY,ph:1.3,turn:0.14,armZ:.35,armX:.95,faA:-.90,headUp:.16});}
   else{mkSuit(2.40,0.04,-Math.PI/2,{suit:'#3a3f4a',h:1.035,seatY,ph:1.3,turn:0.20,armZ:.35,armX:.95,faA:-.90});}
   const t=new THREE.Mesh(new THREE.BoxGeometry(.34,.012,.24),new THREE.MeshStandardMaterial({color:0xf2efe6,roughness:.9}));
   t.position.set(SIGN?-.85:-.05,.747,SIGN?-.50:-.10);t.rotation.y=.18;t.castShadow=true;scene.add(t);
  if(SIGN){const t2=t.clone();t2.position.set(-.66,.747,.36);t2.rotation.y=-.10;scene.add(t2);}
   const pen=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.16,10),new THREE.MeshStandardMaterial({color:0x14161a,roughness:.35,metalness:.4}));
   pen.position.set(SIGN?-.50:.10,.762,SIGN?.42:-.02);pen.rotation.z=Math.PI/2;pen.rotation.y=.5;scene.add(pen);
  }catch(e){window.__ngCharErr=String(e&&e.message||e)}
  const wide=[
   {p:[-2.35,1.72,-1.75],l:[0.25,1.02,0.35]},
   {p:[0.86,1.55,-0.42],l:[0.10,1.46,-1.05]},
   {p:[0.12,1.50,-0.62],l:[0.02,1.42,1.05]},
   {p:[1.55,1.62,1.25],l:[-0.20,1.10,-0.30]}
  ];
  const faces=heads.map((h,fi)=>{const fw=new THREE.Vector3(0,0,1).applyQuaternion(h.obj.quaternion).normalize();
   const side=new THREE.Vector3(fw.z,0,-fw.x).normalize();
   const c=h.hv.clone().addScaledVector(fw,.92).addScaledVector(side,fi%2?-.22:.22);c.y=h.hv.y+.10;
   return{p:[c.x,c.y,c.z],l:[h.hv.x,h.hv.y+.01,h.hv.z]}});
  let signWide=null;
  if(SIGN){signWide={p:[-0.35,1.95,2.75],l:[-0.86,1.00,-0.50],fov:50};window.__signWide=signWide;}
  const shots=[signWide||wide[0]];
  for(let i=0;i<faces.length;i++){shots.push(faces[i]);if(wide[i+1])shots.push(wide[i+1])}
  if(shots.length<2)shots.push(...wide.slice(1));
  window.__ng7Shot=i=>{shot=i;shotT=0};
  window.__ngCam=(p,l)=>{signCam={p:p,l:l};shotT=0};
  function place(){const s=shots[shot%shots.length];cam.position.set(s.p[0],s.p[1],s.p[2]);cam.lookAt(s.l[0],s.l[1],s.l[2])}
  place();
  let last=performance.now();
  let shotT=0;
  function loop(){raf=requestAnimationFrame(loop);const now=performance.now();const dt=Math.min(.05,(now-last)/1000);last=now;
   mixers.forEach(m=>m.update(dt));shotT+=dt;
   for(const st of sitters){const t=performance.now()/1000+st.ph;
    for(const sv of st.sway){const e=new THREE.Euler(.018*Math.sin(t*.9)*st.lean,0,.012*Math.sin(t*.55),'XYZ');
     sv.b.quaternion.copy(sv.q).multiply(new THREE.Quaternion().setFromEuler(e))}
   }
   if(signCam){
    if(signCam.fov&&cam.fov!==signCam.fov){cam.fov=signCam.fov;cam.updateProjectionMatrix()}
    const k2=Math.min(1,shotT*.14);
    cam.position.set(signCam.p[0]-(signCam.p[0]-signCam.l[0])*.14*k2,signCam.p[1]-(signCam.p[1]-signCam.l[1])*.14*k2,signCam.p[2]-(signCam.p[2]-signCam.l[2])*.14*k2);
    cam.lookAt(signCam.l[0],signCam.l[1],signCam.l[2]);
   }else{
   const s=shots[shot%shots.length];
   const k=Math.min(1,shotT*.16);
   const px=s.p[0]+(s.l[0]-s.p[0])*.10*k, py=s.p[1]+(s.l[1]-s.p[1])*.06*k, pz=s.p[2]+(s.l[2]-s.p[2])*.10*k;
   cam.position.set(px,py,pz);cam.lookAt(s.l[0],s.l[1],s.l[2]);}
   renderer.render(scene,cam)}
  loop();
  addEventListener('resize',()=>{if(!renderer)return;const V2=(window.__viewSize?window.__viewSize():{w:innerWidth,h:innerHeight});cam.aspect=V2.w/V2.h;cam.updateProjectionMatrix();renderer.setSize(V2.w,V2.h)});
  const ld=root.querySelector('.ld7');if(ld)ld.remove();
  ui();
 }).catch(e=>{const d=root.querySelector('.ld7');if(d)d.textContent='تعذّر تحميل الغرفة';setTimeout(()=>{try{root.remove()}catch(x){}},1800)});
 function ui(){
  const r=R[idx];
  try{shot=idx%shots.length;shotT=0}catch(e){}
  const head='<div class="bar7"><div>غرفة التفاوض — '+esc(club)+'</div><div><button class="skip7" id="sk7">تخطي</button></div></div>';
  const NM={conf:'واثق',hum:'متواضع',calm:'هادي',lead:'قيادي',media:'إعلامي',amb:'طموح'};
  const opts=r.opts.map((o,i)=>'<button class="o7" data-i="'+i+'">'+esc(o.t)+' <b>'+(NM[o.k]||'')+'</b></button>').join('');
  root.querySelector('.ov7').innerHTML=head+'<div class="dlg7"><div class="who7">'+esc(r.who)+'</div><div class="say7">'+esc(r.say)+'</div><div class="opt7">'+opts+'</div></div>';
  root.querySelector('#sk7').onclick=()=>{if(raf)cancelAnimationFrame(raf);root.remove()};
  root.querySelectorAll('.o7').forEach(b=>b.onclick=()=>{
   const o=r.opts[+b.dataset.i];
   total.wage*=o.wage;total.rel+=o.rel;total.xp+=o.xp;total.rep+=o.rep;
   try{if(window.PERS)PERS.drift(o.drift)}catch(e){}
   idx++;shot++;shotT=0;
   if(idx<R.length)ui();else sign();
  });
 }
 function sign(){
  if(SIGN){
   const wageNow=Math.round(baseWage*total.wage);
   signCam={p:[0.95,1.22,0.80],l:[0.02,0.74,-0.10]};
   root.querySelector('.ov7').innerHTML='<div class="bar7"><div>التوقيع — '+esc(club)+'</div></div>'+
    '<div class="end7" style="background:linear-gradient(#0000,#000c 62%)"><b>تم الاتفاق</b>'+
    '<div style="font-size:14px">'+esc(opts.name||'')+' • '+esc(club)+' • '+((typeof fmtMoney==='function')?fmtMoney(wageNow):'$'+wageNow.toLocaleString('en-US'))+' في الأسبوع</div>'+
    '<svg class="sg7w" viewBox="0 0 300 80"><path d="M10 55 C 40 8, 62 82, 92 36 S 132 16, 152 56 S 192 76, 216 30 S 262 36, 292 16" stroke="#0b2a8a" stroke-width="3" fill="none" stroke-dasharray="600" stroke-dashoffset="600" style="animation:dr7 1.3s .3s forwards"/></svg>'+
    '<div style="font-size:13px;color:#9fe0b4">XP +'+total.xp+' • علاقة الإدارة '+(total.rel>=0?'+':'')+total.rel+' • سمعة +'+total.rep+'</div>'+
    '<button class="o7" id="ok7" style="margin-top:10px">ابدأ مسيرتي ▶</button></div>';
   root.querySelector('#ok7').onclick=()=>{if(raf)cancelAnimationFrame(raf);root.remove();try{opts.done&&opts.done(wageNow)}catch(e){}};
   return;
  }
  root.querySelector('.ov7').innerHTML='<div class="fl7"></div><div class="bar7"><div>التوقيع — '+esc(club)+'</div></div>'+
   '<div class="end7"><b>تم التوقيع</b><div>الراتب الجديد: '+((typeof fmtMoney==='function')?fmtMoney(Math.round((S.wage||500)*total.wage)):'$'+Math.round((S.wage||500)*total.wage).toLocaleString('en-US'))+' في الأسبوع</div>'+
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
