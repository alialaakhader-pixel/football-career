import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';

/* Fallback 3D training (used only when the match-engine drills cannot run).
   v17 root fixes vs the old fake version:
   - a real goal with net + 4 glowing corner targets + a keeper who tracks
     and dives; goals/saves/misses are detected at the goal line, corner
     goals pay more, a save pays zero;
   - shooting/passing aim comes from the stick (push up/down to pick a
     corner / a teammate), never a random direction;
   - dribbling scores for passing THROUGH cone gates, hitting a cone is a
     penalty (the old code scored for touching cones);
   - the ball is big, ring-marked and always visible; side-on broadcast
     camera so the pitch length runs horizontally on a landscape screen;
   - quality is earned accuracy only (no free 0.25 floor). */
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let modelPromise=null;
function loadModel(){return modelPromise||(modelPromise=new Promise((resolve,reject)=>new GLTFLoader().load('assets/fb/scene.gltf',resolve,undefined,reject)))}
const DRILLS={
 shoot:{title:'إنهاء الهجمات',goal:'حرّك العصا لفوق/لتحت لاختيار الزاوية ثم اضغط تسديد',seconds:55,kind:'shoot'},
 drib:{title:'مراوغة الأقماع',goal:'عدّي من بوابات الأقماع بالترتيب من غير ما تلمس قمع',seconds:55,kind:'drib'},
 pass:{title:'دقة التمرير',goal:'وجّه العصا ناحية الزميل المضيء ثم اضغط تمرير',seconds:55,kind:'pass'},
 set:{title:'الركلات الثابتة',goal:'صوّب في الزوايا الصفراء بعيد عن الحارس',seconds:55,kind:'set'},
 phys:{title:'السرعة والتحمل',goal:'اجمع الدوائر الخضراء قبل انتهاء الوقت',seconds:50,kind:'phys'},
 pos:{title:'تحركات المركز',goal:'تحرك إلى المساحة المضيئة واستلم الكرة',seconds:55,kind:'pos'},
 team:{title:'اللعب الجماعي',goal:'مرّر للزميل المضيء ثم تحرك للمساحة التالية',seconds:55,kind:'team'}
};
const GOAL_Z=-36,GOAL_HALF=3.7,GOAL_H=4.2;
function playerFrom(gltf,color,x,z,scale=1){
 const root=SU.clone(gltf.scene);const box=new THREE.Box3().setFromObject(root),h=box.max.y-box.min.y;
 if(!Number.isFinite(h)||h<.1)return fallbackActor(color,x,z); /* v18: نموذج تالف كان يخفي اللاعب (scale=Infinity) */
 root.scale.setScalar(1.82/h*scale);
 const b=new THREE.Box3().setFromObject(root);root.position.y=-b.min.y;root.position.x=-(b.min.x+b.max.x)/2;root.position.z=-(b.min.z+b.max.z)/2;
 root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];o.material=mats.map(m=>{const n=m.clone();if(/shirt|jersey|top/i.test(n.name))n.color.set(color);return n})}}});
 const pivot=new THREE.Group();pivot.add(root);pivot.position.set(x,0,z);
 let mixer=null;if(gltf.animations?.length){mixer=new THREE.AnimationMixer(root);const clip=gltf.animations.find(a=>/run|walk/i.test(a.name))||gltf.animations[0];mixer.clipAction(clip).play()}
 return {pivot,root,mixer};
}
function makePitch(scene){
 const grass=new THREE.Mesh(new THREE.PlaneGeometry(54,76),new THREE.MeshStandardMaterial({color:0x246a39,roughness:1}));grass.rotation.x=-Math.PI/2;grass.receiveShadow=true;scene.add(grass);
 const lineMat=new THREE.MeshBasicMaterial({color:0xeaf5e9});
 function line(x,z,w,d){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),lineMat);m.rotation.x=-Math.PI/2;m.position.set(x,.012,z);scene.add(m)}
 line(0,-37,54,.16);line(0,37,54,.16);line(-27,0,.16,74);line(27,0,.16,74);line(0,0,54,.12);
 const circle=new THREE.Mesh(new THREE.RingGeometry(5.9,6.08,64),lineMat);circle.rotation.x=-Math.PI/2;circle.position.y=.02;scene.add(circle);
 for(const z of [-28,28]){line(0,z,20,.13);line(-10,z+Math.sign(z)*5,.13,10);line(10,z+Math.sign(z)*5,.13,10)}
 const standMat=new THREE.MeshStandardMaterial({color:0x283544,roughness:.85});
 for(const side of [-1,1]){const stand=new THREE.Mesh(new THREE.BoxGeometry(7,5,76),standMat);stand.position.set(side*31,2,0);scene.add(stand)}
 const goalMat=new THREE.MeshStandardMaterial({color:0xf4f4f0,roughness:.4});
 const goal=new THREE.Group();
 for(const [x,y,z,w,h,d] of [[-GOAL_HALF,GOAL_H/2,GOAL_Z,.18,GOAL_H,.18],[GOAL_HALF,GOAL_H/2,GOAL_Z,.18,GOAL_H,.18],[0,GOAL_H,GOAL_Z,GOAL_HALF*2+.2,.18,.18],[-GOAL_HALF,GOAL_H/2,GOAL_Z-2.4,.1,GOAL_H,.1],[GOAL_HALF,GOAL_H/2,GOAL_Z-2.4,.1,GOAL_H,.1],[0,GOAL_H,GOAL_Z-2.4,GOAL_HALF*2,.1,.1]]){
  const p=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),goalMat);p.position.set(x,y,z);goal.add(p)}
 const netPts=[];
 for(let i=0;i<=10;i++){const x=-GOAL_HALF+GOAL_HALF*2*i/10;netPts.push(x,0,GOAL_Z-2.4,x,GOAL_H,GOAL_Z-2.4)}
 for(let j=0;j<=6;j++){const y=GOAL_H*j/6;netPts.push(-GOAL_HALF,y,GOAL_Z-2.4,GOAL_HALF,y,GOAL_Z-2.4)}
 const netGeo=new THREE.BufferGeometry();netGeo.setAttribute('position',new THREE.Float32BufferAttribute(netPts,3));
 goal.add(new THREE.LineSegments(netGeo,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55})));
 const tgtMat=new THREE.MeshBasicMaterial({color:0xffd23a,transparent:true,opacity:.95,depthWrite:false});
 for(const [x,y] of [[-GOAL_HALF+.55,.6],[GOAL_HALF-.55,.6],[-GOAL_HALF+.55,GOAL_H-.6],[GOAL_HALF-.55,GOAL_H-.6]]){
  const t=new THREE.Mesh(new THREE.SphereGeometry(.42,16,12),tgtMat);t.position.set(x,y,GOAL_Z+.15);goal.add(t)}
 scene.add(goal);
}
function fallbackActor(color,x,z){
 const pivot=new THREE.Group();pivot.position.set(x,0,z);
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.36,.9,4,12),new THREE.MeshStandardMaterial({color,roughness:.8}));
 body.position.y=1.05;body.castShadow=true;pivot.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.25,16,12),new THREE.MeshStandardMaterial({color:0xe8b98a,roughness:.7}));
 head.position.y=1.9;head.castShadow=true;pivot.add(head);
 return {pivot,root:pivot,mixer:null,fallback:true};
}
function run(kind,onFinish){
 const cfg=DRILLS[kind]||DRILLS.shoot;
 const overlay=document.createElement('div');overlay.className='ptScene';overlay.style.cssText='position:fixed;inset:0;padding:0;background:#07130e;z-index:100050;display:block;overflow:hidden';
 const showShoot=['shoot','set'].includes(cfg.kind),showPass=['pass','team','pos'].includes(cfg.kind);
 overlay.innerHTML=`<div style="position:absolute;inset:0"><canvas id="pt3d" style="width:100%;height:100%;display:block;touch-action:none"></canvas></div>
 <div style="position:absolute;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;gap:8px;direction:rtl;pointer-events:none"><div style="background:#06150ddd;padding:10px 14px;border-radius:12px"><b>${cfg.title}</b><div id="pt3goal" style="font-size:12px;color:#c8e4ce">${cfg.goal}</div></div><div style="background:#06150ddd;padding:10px 14px;border-radius:12px;text-align:center"><b id="pt3time">${cfg.seconds}</b><div style="font-size:12px">ثانية</div></div><div style="background:#06150ddd;padding:10px 14px;border-radius:12px;text-align:center"><b id="pt3score">0</b><div style="font-size:12px">نقاط</div></div><div style="background:#06150ddd;padding:10px 14px;border-radius:12px;text-align:center"><b id="pt3att">0</b><div style="font-size:12px">محاولات</div></div><button id="pt3end" style="pointer-events:auto;border:0;border-radius:12px;padding:10px 16px;background:#a1122a;color:#fff;font-weight:900;font-family:inherit">إنهاء</button></div>
 <div style="position:absolute;bottom:14px;left:14px;right:14px;display:flex;justify-content:space-between;align-items:end;direction:ltr;pointer-events:none"><div id="pt3joy" style="pointer-events:auto;width:118px;height:118px;border:2px solid #ffffff88;border-radius:50%;background:#10271caa;position:relative;touch-action:none"><div id="pt3knob" style="position:absolute;width:48px;height:48px;border-radius:50%;background:#d8efdfaa;left:33px;top:33px"></div></div><div style="display:flex;gap:10px;pointer-events:auto;direction:rtl">${showPass?'<button id="pt3pass" style="border:0;border-radius:50%;width:68px;height:68px;background:#39bde9;color:#05202a;font-weight:900">تمرير</button>':''}${showShoot?'<button id="pt3shoot" style="border:0;border-radius:50%;width:78px;height:78px;background:#d8ed43;color:#182000;font-weight:900">تسديد</button>':''}</div></div>
 <div style="position:absolute;bottom:140px;left:0;right:0;text-align:center;color:white;text-shadow:0 2px 4px #000;font-weight:800" id="pt3hint">${cfg.goal}</div>`;
 document.body.appendChild(overlay);
 const canvas=$('#pt3d'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bc9d8);scene.fog=new THREE.Fog(0x9bc9d8,80,150);
 const camera=new THREE.PerspectiveCamera(44,1,.1,220);camera.position.set(34,17,8);
 scene.add(new THREE.HemisphereLight(0xe9f7ff,0x24452b,1.45));const sun=new THREE.DirectionalLight(0xfff1d7,2.1);sun.position.set(-15,28,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
 makePitch(scene);
 const ball=new THREE.Mesh(new THREE.SphereGeometry(.5,24,18),new THREE.MeshStandardMaterial({color:0xf4f4f4,roughness:.45}));ball.castShadow=true;scene.add(ball);
 const ballRing=new THREE.Mesh(new THREE.RingGeometry(.7,.95,32),new THREE.MeshBasicMaterial({color:0xffe84a,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide}));
 ballRing.rotation.x=-Math.PI/2;ballRing.position.y=.05;scene.add(ballRing);
 const coneMat=new THREE.MeshStandardMaterial({color:0xffa62b,roughness:.8}),gates=[];
 for(let i=0;i<7;i++){const gz=14-i*7,gx=(i%2?1:-1)*4.5;const pair=[];
  for(const off of [-2.2,2.2]){const c=new THREE.Mesh(new THREE.ConeGeometry(.55,1.25,16),coneMat.clone());c.position.set(gx+off,.62,gz);c.castShadow=true;scene.add(c);pair.push({mesh:c,hit:false})}
  gates.push({x:gx,z:gz,done:false,cones:pair})}
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1.5,.14,8,36),new THREE.MeshStandardMaterial({color:0x67f1bd,emissive:0x145f45}));
 ring.rotation.x=Math.PI/2;ring.position.y=.1;scene.add(ring);
 let actors=[],keeper=null,mates=[],active=true,score=0,actions=0,success=0,time=cfg.seconds,last=performance.now(),keys={},joy={x:0,y:0};
 let ballVel=new THREE.Vector3(),ballState='owned',passTarget=null,finished=false,raf=0,gateIdx=0;
 function addActor(a,role){a.role=role;scene.add(a.pivot);actors.push(a);return a}
 addActor(fallbackActor(0xf4f4f4,0,12),'user');
 keeper=addActor(fallbackActor(0xffd23a,0,GOAL_Z+1.6),'keeper');
 mates=[addActor(fallbackActor(0x2fbf71,-9,-8),'mate'),addActor(fallbackActor(0x2fbf71,9,-16),'mate'),addActor(fallbackActor(0x2fbf71,-6,2),'mate')];
 keeper.pivot.visible=['shoot','set'].includes(cfg.kind);
 mates.forEach(m=>m.pivot.visible=showPass);
 const hud=(id,v)=>{const e=$('#'+id);if(e)e.textContent=v};
 function scoreAdd(n,msg){score=Math.max(0,score+n);if(n>0)success++;hud('pt3score',score);hud('pt3hint',msg)}
 function resetBall(msg){const u=actors[0].pivot;ball.position.set(u.position.x,.5,u.position.z-1.5);ballVel.set(0,0,0);ballState='owned';passTarget=null;if(msg)hud('pt3hint',msg)}
 resetBall();
 function newRing(){const u=actors[0].pivot;let x=0,z=0,k=0;
  do{x=(Math.random()*2-1)*18;z=(Math.random()*2-1)*26;k++}while(Math.hypot(x-u.position.x,z-u.position.z)<11&&k<30);
  ring.position.set(x,.1,z)}
 newRing();
 function end(){if(finished)return;finished=true;active=false;cancelAnimationFrame(raf);try{ro.disconnect()}catch(e){}window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);renderer.dispose();overlay.remove();
  const target=cfg.kind==='drib'?7:(cfg.kind==='phys'||cfg.kind==='pos')?8:Math.max(1,actions);
  onFinish(clamp(success/target,0,1),{score,actions,success,seconds:Math.round(cfg.seconds-time)})}
 function down(e){keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault()}
 function up(e){keys[e.key.toLowerCase()]=false}
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);
 const endBtn=$('#pt3end');if(endBtn)endBtn.onclick=()=>end(); /* v18: إنهاء التدريب كان غير موجود أصلًا */
 const joyEl=$('#pt3joy'),knob=$('#pt3knob');
 function joyMove(e){const r=joyEl.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),k=Math.min(1,48/Math.max(1,len));joy.x=dx*k/48;joy.y=dy*k/48;knob.style.transform=`translate(${joy.x*36}px,${joy.y*36}px)`}
 joyEl.addEventListener('pointerdown',e=>{joyEl.setPointerCapture(e.pointerId);joyMove(e)});
 joyEl.addEventListener('pointermove',e=>{if(e.buttons)joyMove(e)});
 joyEl.addEventListener('pointerup',()=>{joy={x:0,y:0};knob.style.transform=''});
 function action(type){
  if(!active||ballState!=='owned')return;
  const u=actors[0].pivot;
  if(Math.hypot(ball.position.x-u.position.x,ball.position.z-u.position.z)>3.2){hud('pt3hint','اقترب من الكرة أولاً');return}
  actions++;hud('pt3att',actions); /* v18: عداد محاولات حقيقي يتحرك مع كل تسديدة/تمريرة */
  if(type==='shoot'){
   const aimX=clamp(-joy.y*3.6,-3.3,3.3);
   const dx=aimX-ball.position.x,dz=GOAL_Z-ball.position.z,l=Math.hypot(dx,dz)||1;
   ballVel.set(dx/l*25,2.4+Math.abs(joy.y)*1.6,dz/l*25);ballState='shot';
   hud('pt3hint',Math.abs(aimX)>2.4?'تصويبة في الزاوية!':'تسديدة!');
  }else{
   let best=null,bestDot=-2;
   mates.forEach(m=>{const dx=m.pivot.position.x-ball.position.x,dz=m.pivot.position.z-ball.position.z,l=Math.hypot(dx,dz)||1;
    const dot=(-dz/l)*joy.x+(dx/l)*joy.y-(l/90);
    if(dot>bestDot){bestDot=dot;best=m}});
   if(!best)return;
   passTarget=best;
   const dx=best.pivot.position.x-ball.position.x,dz=best.pivot.position.z-ball.position.z,l=Math.hypot(dx,dz)||1;
   ballVel.set(dx/l*17,1.0,dz/l*17);ballState='pass';hud('pt3hint','تمريرة!');
  }
 }
 const sb=$('#pt3shoot'),pb=$('#pt3pass');
 if(sb)sb.onclick=()=>action('shoot');
 if(pb)pb.onclick=()=>action('pass');
 function moveActor(dt){
  const u=actors[0].pivot;let sx=joy.x,sy=joy.y;
  if(keys.d||keys.arrowright)sx=1;if(keys.a||keys.arrowleft)sx=-1;
  if(keys.w||keys.arrowup)sy=-1;if(keys.s||keys.arrowdown)sy=1;
  let wx=sy,wz=-sx;const len=Math.hypot(wx,wz);if(len>1){wx/=len;wz/=len}
  const speed=7.4*(1-(window.__PTFATIGUE||0)/250);
  const pz0=u.position.z;
  u.position.x=clamp(u.position.x+wx*speed*dt,-24,24);
  u.position.z=clamp(u.position.z+wz*speed*dt,-33,33);
  if(Math.abs(wx)+Math.abs(wz)>.05)u.rotation.y=Math.atan2(wx,wz);
  if(actors[0].mixer)actors[0].mixer.update(dt*(len>.05?1.25:.35));
  return pz0;
 }
 function updateDrill(dt,pz0){
  const u=actors[0].pivot;
  if(cfg.kind==='drib'){
   const g=gates[gateIdx];
   if(g&&pz0>g.z&&u.position.z<=g.z){
    g.done=true;gateIdx++;
    if(Math.abs(u.position.x-g.x)<=2.2)scoreAdd(15,'بوابة نظيفة! '+gateIdx+'/7');
    else hud('pt3hint','فاتتك البوابة');
    if(gateIdx>=gates.length)time=Math.min(time,1);
   }
   gates.forEach(gt=>gt.cones.forEach(c=>{
    if(!c.hit&&u.position.distanceTo(c.mesh.position)<1.0){c.hit=true;c.mesh.material.color.set(0xff3b3b);scoreAdd(-5,'-5 لمست قمعاً')}}));
  }
  if(cfg.kind==='phys'||cfg.kind==='pos'){
   if(Math.hypot(u.position.x-ring.position.x,u.position.z-ring.position.z)<2.3){
    scoreAdd(12,'وصلت لنقطة الهدف!');newRing()}
  }
  if(keeper.pivot.visible){
   const tx=clamp(ball.position.x*.75,-GOAL_HALF+.6,GOAL_HALF-.6);
   const rate=ballState==='shot'?7.5:2.6;
   keeper.pivot.position.x+=(tx-keeper.pivot.position.x)*Math.min(1,dt*rate);
   keeper.pivot.rotation.z=ballState==='shot'?clamp((tx-keeper.pivot.position.x)*-.35,-.9,.9):0;
  }
  const prevZ=ball.position.z;
  if(ballState==='owned'){
   ball.position.x=u.position.x;ball.position.z=u.position.z-1.5;ball.position.y=.5;
  }else{
   ball.position.addScaledVector(ballVel,dt);
   ballVel.multiplyScalar(Math.pow(.35,dt));
   ball.position.y=Math.max(.5,ball.position.y+ballVel.y*dt);ballVel.y-=9.8*dt;
   if(ball.position.y<=.5)ballVel.y=0;
   if(ballState==='shot'){
    if(keeper.pivot.visible&&Math.hypot(ball.position.x-keeper.pivot.position.x,ball.position.z-keeper.pivot.position.z)<1.7&&ball.position.y<3.4){
     scoreAdd(0,'تصدى الحارس! صوّب في الزاوية البعيدة');resetBall();return}
    if(prevZ>GOAL_Z&&ball.position.z<=GOAL_Z){
     if(Math.abs(ball.position.x)<GOAL_HALF&&ball.position.y<GOAL_H){
      const corner=Math.abs(ball.position.x)>2.5;
      scoreAdd(corner?30:20,corner?'جوووول في الزاوية! +30':'جوووول! +20');
     }else scoreAdd(0,'خارج المرمى!');
     resetBall();return}
   }
   if(ballState==='pass'&&passTarget){
    if(Math.hypot(ball.position.x-passTarget.pivot.position.x,ball.position.z-passTarget.pivot.position.z)<1.8){
     scoreAdd(20,'تمريرة دقيقة وصلت للزميل!');resetBall();return}
   }
   if(Math.abs(ball.position.x)>26||ball.position.z<-38||ball.position.z>37||ballVel.length()<.6){
    if(ballState==='pass')scoreAdd(0,'التمريرة ما وصلتش');
    resetBall();return}
  }
  ballRing.position.x=ball.position.x;ballRing.position.z=ball.position.z;
  const rp=1+.12*Math.sin(performance.now()/160);ballRing.scale.set(rp,rp,1);
 }
 function resize(){let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h){w=window.innerWidth;h=window.innerHeight}if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=camera.aspect>=1.05?44:56;camera.updateProjectionMatrix()}
 let ro=new ResizeObserver(resize);ro.observe(canvas);resize();
 loadModel().then(gltf=>{
  if(!active)return;
  const spots=[['user',0xf4f4f4,actors[0].pivot.position.x,actors[0].pivot.position.z],
               ['keeper',0xffd23a,0,GOAL_Z+1.6],
               ['mate',0x2fbf71,-9,-8],['mate',0x2fbf71,9,-16],['mate',0x2fbf71,-6,2]];
  actors.forEach(a=>scene.remove(a.pivot));actors=[];mates=[];
  spots.forEach(([role,color,x,z])=>{
   const a=playerFrom(gltf,color,x,z,role==='user'?1:.95);a.role=role;scene.add(a.pivot);actors.push(a);
   if(role==='keeper')keeper=a;if(role==='mate')mates.push(a)});
  keeper.pivot.visible=['shoot','set'].includes(cfg.kind);
  mates.forEach(m=>m.pivot.visible=showPass);
 }).catch(e=>{console.error('3D training model load failed',e);hud('pt3hint','تعذر تحميل مجسمات اللاعبين — التمرين شغال بالمجسم الاحتياطي')});
 function loop(now){
  if(!active)return;raf=requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-last)/1000);last=now;time-=dt;
  hud('pt3time',Math.max(0,Math.ceil(time)));
  const pz0=moveActor(dt);updateDrill(dt,pz0);
  const u=actors[0].pivot;
  /* v18: في التسديد/الثابتة الكاميرا كانت مركزة على اللاعب (z=12)
     والمرمى عند z=-36 خارج الكادر = ملعب فاضي. انحياز للمرمى حتى
     اللاعب والمرمى والحارس في كادر واحد. */
  const lookZ=['shoot','set'].includes(cfg.kind)
    ?clamp(u.position.z*.42+GOAL_Z*.58,-30,10)
    :clamp(u.position.z*.72+ball.position.z*.28,-26,26);
  camera.position.lerp(new THREE.Vector3(34,17,lookZ),.08);
  camera.lookAt(-2,0,lookZ);
  mates.forEach((m,i)=>{if(m.mixer)m.mixer.update(dt*.6);m.pivot.position.x+=Math.sin(now*.0006+i*2)*dt*.8});
  renderer.render(scene,camera);
  if(time<=0)end();
 }
 resize();loop(performance.now());
}
window.G3DTraining={run,drills:DRILLS};
