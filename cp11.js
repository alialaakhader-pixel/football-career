/* cp11: press conference in real 3D, fired after a match.
   Reuses the room + suit rig from the negotiation room and the created player rig.
   Every save field is optional and guarded. */
(function(){
const css=document.createElement('style');css.textContent=`
#pc11{position:fixed;inset:0;z-index:99;background:#05080f;color:#fff;direction:rtl;font-family:inherit}
#pc11 canvas{display:block;width:100%;height:100%}
#pc11 .bar{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:linear-gradient(#000a,#0000);font-size:13px;z-index:3}
#pc11 .dlg{position:absolute;left:0;right:0;bottom:0;padding:14px 16px 18px;background:linear-gradient(#0000,#000d 42%);z-index:3}
#pc11 .who{font-size:12px;color:#ffd23f;margin-bottom:6px}
#pc11 .say{font-size:15px;line-height:1.6;margin-bottom:10px;max-width:900px}
#pc11 .opts{display:flex;flex-direction:column;gap:8px}
#pc11 .o{background:#101c3a;border:1px solid #2c3d70;color:#fff;border-radius:12px;padding:9px 13px;font-size:13px;font-family:inherit;text-align:right;cursor:pointer}
#pc11 .o b{color:#ffd23f}
#pc11 .skip{background:#0006;border:1px solid #ffffff33;color:#fff;border-radius:10px;padding:6px 12px;font-size:12px;font-family:inherit;cursor:pointer}
#pc11 .ld{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:15px;color:#9fe0b4;background:#05080f;z-index:4}
#pc11 .sum{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#000c;z-index:5;text-align:center;padding:18px}
#pc11 .sum b{font-size:24px;color:#ffd23f}
#pc11 .sum .row{font-size:14px;color:#cfe0f5}
#pc11 .sum button{margin-top:8px;background:linear-gradient(135deg,#ffb800,#ff7a00);border:0;border-radius:10px;padding:12px 20px;font-family:inherit;font-weight:800;color:#241500;font-size:14px}
#pc11 .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:2;animation:fl11 1.6s infinite}
@keyframes fl11{0%,92%{opacity:0}94%{opacity:.55}96%{opacity:0}98%{opacity:.35}100%{opacity:0}}
`;
document.head.appendChild(css);
function kitCol(){try{return S.clubs[S.club].kit||'#2a8ae8'}catch(e){return '#2a8ae8'}}
function clubName(){try{if(typeof myClub==='function')return myClub().name}catch(e){}try{return S.clubs[S.club].name}catch(e){return 'النادي'}}
function QS(){try{return S||null}catch(e){return null}}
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
function start(opts){
 if(busy)return;busy=true;
 const s=QS();
 const root=document.createElement('div');root.id='pc11';
 root.innerHTML='<div class="bar"><div>مؤتمر صحفي — '+clubName()+'</div><div><button class="skip" id="sk11">تخطي</button></div></div><div class="flash"></div><div class="dlg"></div><div class="ld">جاري تجهيز المؤتمر الصحفي...</div>';
 document.body.appendChild(root);
 let raf=0,renderer,scene,cam,shotT=0,shot=0,signCam=null,idx=0;
 const tot={xp:0,media:0,fans:0,board:0,morale:0};
 const close=(then)=>{try{if(raf)cancelAnimationFrame(raf)}catch(e){}root.remove();busy=false;then&&then()};
 root.querySelector('#sk11').onclick=()=>close(opts&&opts.done);
 Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js'),import('three/addons/libs/meshopt_decoder.module.js'),import('three/addons/loaders/KTX2Loader.js'),import('three/addons/utils/SkeletonUtils.js')]).then(async([T,G,MK,KX,SU])=>{
  const THREE=T;
  renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio((window.__APP?Math.min(3,devicePixelRatio||1):Math.min(2,devicePixelRatio||1)));renderer.setSize(innerWidth,innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  root.insertBefore(renderer.domElement,root.firstChild);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x080d16);
  cam=new THREE.PerspectiveCamera(46,innerWidth/innerHeight,.05,120);
  scene.add(new THREE.HemisphereLight(0xfff4e2,0x555a66,2.1));scene.add(new THREE.AmbientLight(0xffffff,.42));
  const key=new THREE.DirectionalLight(0xffeccc,2.6);key.position.set(1.6,3.2,0.6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0012;scene.add(key);
  const fill=new THREE.DirectionalLight(0xcfe0ff,1.25);fill.position.set(-1.4,2.4,-1.8);scene.add(fill);
  const front=new THREE.DirectionalLight(0xffffff,.85);front.position.set(0.2,2.0,2.6);scene.add(front);
  const back=new THREE.DirectionalLight(0xffffff,.9);back.position.set(0,2.6,-1.2);scene.add(back);
  const wallL=new THREE.PointLight(0xfff3e0,2.2,6);wallL.position.set(0.1,2.05,1.35);scene.add(wallL);
  const wallL2=new THREE.PointLight(0xdfe9ff,1.1,5);wallL2.position.set(-1.9,2.0,1.5);scene.add(wallL2);
  const L=new G.GLTFLoader();L.setMeshoptDecoder(MK.MeshoptDecoder);
  L.setKTX2Loader(new KX.KTX2Loader().setTranscoderPath('lib/addons/libs/basis/').detectSupport(renderer));
  const room=await new Promise((res,rej)=>L.load('assets/rooms/meeting.glb',res,undefined,rej));
  const ro=room.scene;const rb=new THREE.Box3().setFromObject(ro);ro.position.y-=rb.min.y;scene.add(ro);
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
   x.fillStyle=kitCol();x.fillRect(0,660,1536,108);
   for(let i=0;i<11;i++){x.fillStyle='#ffffff0d';x.fillRect(70+i*130,470,84,84)}
   x.fillStyle='#ffd23f';x.font='bold 46px serif';x.textAlign='center';x.fillText('كن أسطورة',500,250);x.fillText('كن أسطورة',1036,250);
   x.fillStyle='#ffffffb8';x.font='bold 27px serif';x.fillText(clubName()+' — مؤتمر صحفي',500,302);x.fillText(clubName()+' — مؤتمر صحفي',1036,302);
   x.fillStyle='#ffffff22';x.fillRect(300,415,936,3);
   drawCrest(x,150,300,1.25);drawCrest(x,1386,300,1.25);
   drawCrown(x,768,150,1.15);
   x.fillStyle='#e6e9ee';x.font='italic 900 132px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('EL 6',768,268);
   x.fillStyle='#d9aa3e';x.font='bold 26px Arial';x.fillText('B E   A   L E G E N D',768,352);
   const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
   const wall=new THREE.Mesh(new THREE.PlaneGeometry(5.4,2.7),new THREE.MeshBasicMaterial({map:tx}));
   wall.position.set(-0.1,1.62,size.z/2-0.06);wall.rotation.y=Math.PI;scene.add(wall);}
  const seatY=.455,SEAT=.455;
  const suit=await new Promise((res,rej)=>L.load('assets/chars/suit_real.glb',res,undefined,rej));
  const sbox=new THREE.Box3().setFromObject(suit.scene);const sh0=sbox.max.y-sbox.min.y||1.8;
  const mkPerson=(x,z,rot,opt)=>{
   const o=SU.clone(suit.scene);
   o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;n.material=n.material.clone();
    if(n.material.color&&opt.tint)n.material.color.lerp(new THREE.Color(opt.tint),opt.tintAmt||.22);
    n.material.roughness=.8;n.material.metalness=.03});
   const sc=(1.80*(opt.h||1))/sh0;o.scale.setScalar(sc);
   o.position.set(x,0,z);o.rotation.y=rot;scene.add(o);
   const B={};o.updateMatrixWorld(true);o.traverse(n=>{if(n.isBone)B[n.name]=n});
   const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
   const rot8=(nm,ax,an)=>{const b=B[nm];if(b)b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(ax,an))};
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
   // fingers: relaxed instead of splayed
   ['LeftHand','RightHand'].forEach(hn=>{
    Object.keys(B).filter(k=>/^(Left|Right)(Hand)?(Index|Middle|Ring|Little|Thumb)/.test(k)||/^(Left|Right)(Index|Middle|Ring|Little|Thumb)/.test(k)).forEach(k=>{
     B[k].quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(X,.24))})});
   o.updateMatrixWorld(true);
   const v=new THREE.Vector3();let hipY=null;if(B.Hips){B.Hips.getWorldPosition(v);hipY=v.y}
   o.position.y=SEAT-(hipY==null?SEAT:hipY);
   const sway=[];['Spine','Spine01','Head'].forEach(k=>{if(B[k])sway.push({b:B[k],q:B[k].quaternion.clone()})});
   const head=B.Head;const hv=new THREE.Vector3();if(head)head.getWorldPosition(hv);
   return {o,sway,head:hv};
  };
  // journalists: varied height, tint, pose and position - not a row of clones
  const JX=[-0.85,0.00,0.70,1.55];
  const JOPT=[
   {h:.97,tint:'#2b3446',lean:.22,armX:1.15,faA:-1.25,turn:.18},   // leaning in with a mic
   {h:1.03,tint:'#4a3a2c',lean:.16,armX:1.30,faA:-1.45,turn:-.22}, // writing on a pad
   {h:.94,tint:'#1f2a3d',lean:.06,armZ:.95,armX:.55,faA:-1.05,turn:.10}, // arms crossed
   {h:1.06,tint:'#3d3340',lean:.10,armX:1.05,faA:-1.10,turn:-.12}   // listening, mic down
  ];
  const ppl=[];
  for(let i=0;i<4;i++){
   const p=mkPerson(JX[i],-0.90,0,JOPT[i]);
   ppl.push(p);
  }
  // club side of the table: an official and the coach beside the player, so no chair in frame is empty
  ppl.push(mkPerson(-0.85,0.90,Math.PI,{h:1.02,tint:'#262c3a',lean:.10,armX:1.05,faA:-1.15,turn:-.20}));
  ppl.push(mkPerson(0.70,0.90,Math.PI,{h:.99,tint:'#3a3340',lean:.14,armX:1.15,faA:-1.30,turn:.16}));
  // mics + pads + cameras
  const micMat=new THREE.MeshStandardMaterial({color:0x1a1c22,roughness:.45,metalness:.55});
  const foam=new THREE.MeshStandardMaterial({color:0x2a2f38,roughness:.95});
  JX.forEach((x,i)=>{
   const base=new THREE.Mesh(new THREE.CylinderGeometry(.055,.062,.014,16),micMat);
   base.position.set(x,.747,-.45);scene.add(base);
   const stand=new THREE.Mesh(new THREE.CylinderGeometry(.008,.010,.26,10),micMat);
   stand.position.set(x,.86,-.45);stand.rotation.x=-.18;scene.add(stand);
   const head2=new THREE.Mesh(new THREE.SphereGeometry(.032,14,10),foam);
   head2.position.set(x,.995,-.40);scene.add(head2);
   if(i===1){const pad=new THREE.Mesh(new THREE.BoxGeometry(.24,.012,.32),new THREE.MeshStandardMaterial({color:0xf1ead6,roughness:.95}));
    pad.position.set(x-.12,.72,-.42);pad.rotation.y=.25;scene.add(pad);}
  });
  // two cameras behind the journalists
  [-2.85,2.85].forEach(x=>{
   const body=new THREE.Mesh(new THREE.BoxGeometry(.20,.15,.28),new THREE.MeshStandardMaterial({color:0x1b1e26,roughness:.5,metalness:.3}));
   body.position.set(x,1.12,-1.30);body.rotation.y=x>0?-1.05:1.05;scene.add(body);
   const lens=new THREE.Mesh(new THREE.CylinderGeometry(.05,.06,.11,14),micMat);
   lens.position.set(x+(x>0?-.09:.09),1.12,-1.17);lens.rotation.x=Math.PI/2;lens.rotation.z=x>0?-.2:.2;scene.add(lens);
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1.05,8),micMat);
   post.position.set(x,.55,-1.30);scene.add(post);
  });
  // the created player in the hot seat
  let playerHead=null;
  try{
   const pg=await new Promise((res,rej)=>new G.GLTFLoader().load('assets/p/player_lo.gltf',res,undefined,rej));
   const look=(s&&s.look)||{};const o=pg.scene;
   let shirt=null,bodyM=null,hairM=null,lashM=null;
   o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;n.material=n.material.clone();
    const nm=n.name||'';
    if(/Object_8$/.test(nm))bodyM=n;else if(/Object_10$/.test(nm))lashM=n;else if(/Object_12$/.test(nm))hairM=n;else if(/Object_14$/.test(nm))shirt=n});
   if(bodyM&&look.skin)bodyM.material.color.set(look.skin);
   if(hairM&&look.hair)hairM.material.color.set(look.hair);
   if(lashM&&(look.brow||look.hair))lashM.material.color.set(look.brow||look.hair);
   if(shirt)shirt.material.color.set(kitCol());
   o.updateMatrixWorld(true);
   const bb=new THREE.Box3().setFromObject(o);const ph=bb.max.y-bb.min.y||1.8;
   o.scale.setScalar(1.78*(look.h||1)/ph);
   const Bp={};o.updateMatrixWorld(true);o.traverse(n=>{if(n.isBone)Bp[n.name.replace(/^mixamorig5:?/,'').replace(/_\d+$/,'')]=n});
   const rp=(nm,ax,an)=>{const b=Bp[nm];if(b)b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(ax,an))};
   const XP=new THREE.Vector3(1,0,0),ZP=new THREE.Vector3(0,0,1);
   rp('LeftUpLeg',XP,-1.40);rp('RightUpLeg',XP,-1.40);
   rp('LeftLeg',XP,1.36);rp('RightLeg',XP,1.36);
   rp('LeftFoot',XP,-.05);rp('RightFoot',XP,-.05);
   rp('Spine',XP,-.06);rp('Spine1',XP,-.05);rp('Spine2',XP,-.04);
   const aim=(nm,ch,dir)=>{const b=Bp[nm],c=Bp[ch];if(!b||!c)return;
    b.updateWorldMatrix(true,false);c.updateWorldMatrix(true,false);
    const a1=new THREE.Vector3(),d1=new THREE.Vector3();b.getWorldPosition(a1);c.getWorldPosition(d1);
    const cur=d1.sub(a1).normalize();
    const q=new THREE.Quaternion().setFromUnitVectors(cur,dir.clone().normalize());
    const pq=new THREE.Quaternion();if(b.parent)b.parent.getWorldQuaternion(pq);
    b.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));b.updateMatrixWorld(true)};
   aim('LeftArm','LeftForeArm',new THREE.Vector3(-0.20,-1,0.26));
   aim('RightArm','RightForeArm',new THREE.Vector3(0.20,-1,0.26));
   aim('LeftForeArm','LeftHand',new THREE.Vector3(-0.08,-0.42,1));
   aim('RightForeArm','RightHand',new THREE.Vector3(0.08,-0.42,1));
   Object.keys(Bp).filter(k=>/^(Index|Middle|Ring|Little)[1234]_?$/.test(k)).forEach(k=>Bp[k].quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(XP,.28)));
   o.updateMatrixWorld(true);
   try{const g=nm=>{const b=Bp[nm];if(!b)return null;const v=new THREE.Vector3();b.getWorldPosition(v);return [+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)]};
    window.__pc11Bones=Object.keys(Bp).filter(k=>/Arm|Hand/.test(k)).slice(0,12);
    window.__pc11Limbs={L:[g('LeftArm'),g('LeftForeArm'),g('LeftHand')],R:[g('RightArm'),g('RightForeArm'),g('RightHand')]}}catch(e){}
   const pBase={};['Head','Neck','Spine','Spine1','Spine2','LeftArm','RightArm','LeftForeArm','RightForeArm'].forEach(k=>{if(Bp[k])pBase[k]=Bp[k].quaternion.clone()});
   window.__pcIdle={B:Bp,base:pBase};
   o.position.set(0.00,0,0.90);o.rotation.y=Math.PI;o.updateMatrixWorld(true);
   const hip=new THREE.Vector3();if(Bp.Hips)Bp.Hips.getWorldPosition(hip);
   o.position.y=SEAT-(Bp.Hips?hip.y:SEAT);
   scene.add(o);
   if(Bp.Head){const hv=new THREE.Vector3();Bp.Head.getWorldPosition(hv);playerHead=hv}
  }catch(e){window.__pc11CharErr=String(e&&e.message||e)}
  const jHeads=ppl.map(p=>p.head.clone());
  window.__pcJ=ppl.map((p,i)=>{const v=new THREE.Vector3();p.o.getWorldPosition(v);const h=new THREE.Vector3();if(p.head)h.copy(p.head);return {i,pos:[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)],head:[+h.x.toFixed(2),+h.y.toFixed(2),+h.z.toFixed(2)]}});
  /* cinematic director: four press-room angles, auto-cutting, drag to look, press flashes */
  const VIEWS=[
   {p:[2.02,1.50,-1.72],l:[-0.10,1.22,0.90],fov:56},   // wide over the press row
   {p:[1.75,1.78,-1.90],l:[0.02,1.05,0.90],fov:58}    // higher, tighter over the press row
  ];
  let viewI=0,viewT=0,auto=true,dragX=0,dragY=0,lookV=new THREE.Vector3(VIEWS[0].l[0],VIEWS[0].l[1],VIEWS[0].l[2]);
  try{cam.position.set(VIEWS[0].p[0],VIEWS[0].p[1],VIEWS[0].p[2]);cam.fov=VIEWS[0].fov;cam.updateProjectionMatrix();cam.lookAt(lookV)}catch(e){}
  const flashL=new THREE.PointLight(0xffffff,0,22,2);flashL.position.set(0.0,1.85,0.30);scene.add(flashL);
  const spA=new THREE.SpotLight(0xffffff,26,14,0.72,0.55,1.4);spA.position.set(-2.2,3.0,1.6);spA.target.position.set(0,1.1,0.7);scene.add(spA,spA.target);
  const spB=new THREE.SpotLight(0xfff0d8,22,14,0.78,0.5,1.4);spB.position.set(2.3,3.0,1.4);spB.target.position.set(0,1.2,0.9);scene.add(spB,spB.target);
  try{
   const cvEl=root.querySelector('canvas');
   if(cvEl){let dg=false,lx=0,ly=0;
    cvEl.style.touchAction='none';
    cvEl.addEventListener('pointerdown',e=>{dg=true;lx=e.clientX;ly=e.clientY});
    addEventListener('pointerup',()=>{dg=false});addEventListener('pointercancel',()=>{dg=false});
    addEventListener('pointermove',e=>{if(!dg)return;
     dragX=Math.max(-2.5,Math.min(2.5,dragX-(e.clientX-lx)*0.010));
     dragY=Math.max(-1.0,Math.min(1.0,dragY+(e.clientY-ly)*0.007));
     lx=e.clientX;ly=e.clientY});
   }
  }catch(e){}
  window.__pcSetRaw=(px,py,pz,lx,ly,lz,fov)=>{cam.position.set(px,py,pz);cam.fov=fov;cam.updateProjectionMatrix();lookV.set(lx,ly,lz);cam.lookAt(lookV);dragX=0;dragY=0;auto=false};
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
  function loop(){
   raf=requestAnimationFrame(loop);const now=performance.now();const dt=Math.min(.05,(now-last)/1000);last=now;shotT+=dt;
   const tI=now/1000;
   if(window.__pcIdle){const I=window.__pcIdle,B=I.B,bse=I.base;
    const rot=(k,ax,an)=>{const b=B[k];if(!b||!bse[k])return;b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(ax,an))};
    const Y=new THREE.Vector3(0,1,0),XA=new THREE.Vector3(1,0,0);
    ['Head','Neck','Spine','Spine1','Spine2','LeftArm','RightArm','LeftForeArm','RightForeArm'].forEach(k=>{if(B[k]&&bse[k])B[k].quaternion.copy(bse[k])});
    rot('Head',Y,0.085*Math.sin(tI*0.52)+0.030*Math.sin(tI*1.73));
    rot('Head',XA,0.040*Math.sin(tI*0.77+1.2));
    rot('Neck',Y,0.035*Math.sin(tI*0.52));
    rot('Spine1',XA,0.012*Math.sin(tI*1.15));
    rot('Spine2',XA,0.012*Math.sin(tI*1.15+0.7));
    rot('LeftArm',XA,0.018*Math.sin(tI*0.9));
    rot('RightArm',XA,0.018*Math.sin(tI*0.9+2.1));
    rot('LeftForeArm',XA,0.030*Math.sin(tI*0.63+0.4));
    rot('RightForeArm',XA,0.030*Math.sin(tI*0.63+2.6));
   }
   for(const p of ppl){const t=now/1000;
    for(const sv of p.sway){const e=new THREE.Euler(.016*Math.sin(t*.8),0,.010*Math.sin(t*.5),'XYZ');sv.b.quaternion.copy(sv.q).multiply(new THREE.Quaternion().setFromEuler(e))}}
   if(auto){viewT+=dt;if(viewT>5.5){viewT=0;viewI=(viewI+1)%VIEWS.length}}
   const vv=VIEWS[viewI];
   if(vv.fov&&Math.abs(cam.fov-vv.fov)>0.01){cam.fov+=(vv.fov-cam.fov)*Math.min(1,dt*3);cam.updateProjectionMatrix()}
   const tp=new THREE.Vector3(vv.p[0]+Math.sin(tI/2.5)*0.10,vv.p[1],vv.p[2]);
   cam.position.lerp(tp,1-Math.exp(-dt*1.5));
   const tl=new THREE.Vector3(vv.l[0]+dragX,vv.l[1]+dragY,vv.l[2]);
   lookV.lerp(tl,1-Math.exp(-dt*3));
   cam.lookAt(lookV);
   flashL.intensity*=Math.pow(0.001,dt*3);
   if(Math.random()<dt*1.6)flashL.intensity=90+Math.random()*140;
   renderer.render(scene,cam);
  }
  window.__pcCam=()=>[+cam.position.x.toFixed(2),+cam.position.y.toFixed(2),+cam.position.z.toFixed(2),+cam.fov.toFixed(0)];
  loop();
  addEventListener('resize',()=>{if(!renderer)return;renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()});
  const ld=root.querySelector('.ld');if(ld)ld.remove();
  ask();
 }).catch(e=>{window.__pc11Err=String(e&&e.message||e);const d=root.querySelector('.ld');if(d)d.textContent='تعذّر تحميل المؤتمر';setTimeout(()=>close(opts&&opts.done),1500)});
 function ask(){
  const q=QS_TXT[idx];if(!q){summary();return}
  shot=idx===0?0:1+((idx-1)%Math.max(1,(window.__pcShotN||4)-1));shotT=0;
  const NM={lead:'قيادي',hot:'حاد المزاج',calm:'هادي',conf:'واثق',amb:'طموح',hum:'متواضع'};
  const dlg=root.querySelector('.dlg');
  dlg.innerHTML='<div class="who">'+q.who+'</div><div class="say">'+q.q+'</div><div class="opts">'+
   q.a.map((a,i)=>'<button class="o" data-i="'+i+'">'+a[0]+' <b>'+(NM[a[1].kind]||'')+'</b></button>').join('')+'</div>';
  dlg.querySelectorAll('.o').forEach(b=>b.onclick=()=>{
   const a=q.a[+b.dataset.i][1];
   ['xp','media','fans','board','morale'].forEach(k=>{if(a[k])tot[k]+=a[k]});
   idx++;shot++;shotT=0;ask();
  });
 }
 function summary(){
  shot=1;shotT=0;
  const s=QS();
  try{
   if(s){
    s.xp=(s.xp||0)+tot.xp;
    s.fame=Math.max(0,(s.fame||0)+Math.max(-3,Math.min(4,Math.round((tot.media+tot.fans)/2))));
    s.morale=Math.max(0,Math.min(100,(s.morale==null?50:s.morale)+tot.morale));
    if(s.media==null)s.media=50;s.media=Math.max(0,Math.min(100,s.media+tot.media));
    if(s.board==null)s.board=50;s.board=Math.max(0,Math.min(100,s.board+tot.board));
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
  if(cfg&&cfg.drill)return prev.call(this,cfg,cb);
  return prev.call(this,cfg,function(result){
   const cont=()=>{if(typeof cb==='function')cb(result)};
   try{ if(window.openPress3D&&Math.random()<1) start({result:result,done:cont}); else cont(); }
   catch(e){cont()}
  });
 };
 w.__pc11=1;window.startLive=w;
})();
})();
