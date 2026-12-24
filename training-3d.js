import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';

const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let modelPromise=null;
function loadModel(){return modelPromise||(modelPromise=new Promise((resolve,reject)=>new GLTFLoader().load('assets/fb/scene.gltf',resolve,undefined,reject)))}
const DRILLS={
 shoot:{title:'إنهاء الهجمات',goal:'تحرك نحو الكرة وصوّب داخل المرمى',seconds:55,shots:8,kind:'shoot'},
 drib:{title:'مراوغة الأقماع',goal:'راوغ الأقماع واجمع أكبر عدد من النقاط',seconds:55,shots:0,kind:'drib'},
 pass:{title:'دقة التمرير',goal:'مرر الكرة إلى زملائك المتحركين',seconds:55,shots:8,kind:'pass'},
 set:{title:'الركلات الثابتة',goal:'وجّه الكرة نحو الزوايا وسجّل',seconds:55,shots:7,kind:'set'},
 phys:{title:'السرعة والتحمل',goal:'اجمع بوابات السرعة قبل انتهاء الوقت',seconds:50,shots:0,kind:'phys'},
 pos:{title:'تحركات المركز',goal:'تحرك إلى المساحات المحددة واستلم الكرة',seconds:55,shots:0,kind:'pos'},
 team:{title:'اللعب الجماعي',goal:'استلم ومرر ثم تحرك للمساحة التالية',seconds:55,shots:8,kind:'team'}
};
function playerFrom(gltf,color,x,z,scale=1){
 const root=SU.clone(gltf.scene);const box=new THREE.Box3().setFromObject(root),h=box.max.y-box.min.y;root.scale.setScalar(1.82/h*scale);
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
 for(const side of [-1,1]){const stand=new THREE.Mesh(new THREE.BoxGeometry(7,5,76),standMat);stand.position.set(side*30,2,0);scene.add(stand)}
 const goalMat=new THREE.MeshStandardMaterial({color:0xf4f4f0,roughness:.5});
 const goal=new THREE.Group();for(const [x,y,z,w,h,d] of [[-3.7,2.1,-36,.16,4.2,.16],[3.7,2.1,-36,.16,4.2,.16],[0,4.2,-36,7.5,.16,.16]]){const p=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),goalMat);p.position.set(x,y,z);goal.add(p)}scene.add(goal);
}
function fallbackActor(color,x,z){
 const pivot=new THREE.Group();pivot.position.set(x,0,z);
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.85,4,12),new THREE.MeshStandardMaterial({color,roughness:.8}));
 body.position.y=1.0;body.castShadow=true;pivot.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.24,16,12),new THREE.MeshStandardMaterial({color:0xe8b98a,roughness:.7}));
 head.position.y=1.82;head.castShadow=true;pivot.add(head);
 return {pivot,root:pivot,mixer:null,fallback:true};
}
function run(kind,onFinish){
 const cfg=DRILLS[kind]||DRILLS.shoot;
 const overlay=document.createElement('div');overlay.className='ptScene';overlay.style.cssText='position:fixed;inset:0;padding:0;background:#07130e;z-index:100050;display:block;overflow:hidden';
 overlay.innerHTML=`<div style="position:absolute;inset:0"><canvas id="pt3d" style="width:100%;height:100%;display:block;touch-action:none"></canvas></div>
 <div style="position:absolute;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;gap:8px;direction:rtl;pointer-events:none"><div style="background:#06150ddd;padding:10px 14px;border-radius:12px"><b>${cfg.title}</b><div id="pt3goal" style="font-size:12px;color:#c8e4ce">${cfg.goal}</div></div><div style="background:#06150ddd;padding:10px 14px;border-radius:12px;text-align:center"><b id="pt3time">${cfg.seconds}</b><div style="font-size:12px">ثانية</div></div><div style="background:#06150ddd;padding:10px 14px;border-radius:12px;text-align:center"><b id="pt3score">0</b><div style="font-size:12px">نقاط</div></div></div>
 <div style="position:absolute;bottom:14px;left:14px;right:14px;display:flex;justify-content:space-between;align-items:end;direction:ltr;pointer-events:none"><div id="pt3joy" style="pointer-events:auto;width:118px;height:118px;border:2px solid #ffffff88;border-radius:50%;background:#10271caa;position:relative;touch-action:none"><div id="pt3knob" style="position:absolute;width:48px;height:48px;border-radius:50%;background:#d8efdfaa;left:33px;top:33px"></div></div><div style="display:flex;gap:10px;pointer-events:auto;direction:rtl"><button id="pt3pass" style="border:0;border-radius:50%;width:68px;height:68px;background:#39bde9;color:#05202a;font-weight:900">تمرير</button><button id="pt3shoot" style="border:0;border-radius:50%;width:78px;height:78px;background:#d8ed43;color:#182000;font-weight:900">تسديد</button></div></div>
 <div style="position:absolute;bottom:140px;left:0;right:0;text-align:center;color:white;text-shadow:0 2px 4px #000;font-weight:800" id="pt3hint">استخدم العصا للتحرك وأزرار التمرير والتسديد</div>`;
 document.body.appendChild(overlay);
 const canvas=$('#pt3d'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,window.__APP?2.5:1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bc9d8);scene.fog=new THREE.Fog(0x9bc9d8,65,120);
 const camera=new THREE.PerspectiveCamera(48,1,.1,180);camera.position.set(0,13,19);
 scene.add(new THREE.HemisphereLight(0xe9f7ff,0x24452b,1.45));const sun=new THREE.DirectionalLight(0xfff1d7,2.1);sun.position.set(-15,28,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
 makePitch(scene);
 const ball=new THREE.Mesh(new THREE.SphereGeometry(.34,24,16),new THREE.MeshStandardMaterial({color:0xf4f4f4,roughness:.48}));ball.position.set(0,.35,10);ball.castShadow=true;scene.add(ball);
 const ballMark=new THREE.Mesh(new THREE.CircleGeometry(.43,24),new THREE.MeshBasicMaterial({color:0x07110b,transparent:true,opacity:.28}));ballMark.rotation.x=-Math.PI/2;ballMark.position.set(0,.025,10);scene.add(ballMark);
 const coneMat=new THREE.MeshStandardMaterial({color:0xffa62b,roughness:.8}),cones=[];
 for(let i=0;i<7;i++){const z=5-i*5.2,x=(i%2?1:-1)*(i<4?3.2:5.5);const c=new THREE.Mesh(new THREE.ConeGeometry(.55,1.25,16),coneMat);c.position.set(x,.62,z);c.castShadow=true;scene.add(c);cones.push({mesh:c,hit:false})}
 const rings=[];for(let i=0;i<4;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(1.3,.12,8,32),new THREE.MeshStandardMaterial({color:0x67f1bd,emissive:0x145f45}));r.position.set((i%2?1:-1)*8,.08,-i*12+5);r.rotation.x=Math.PI/2;scene.add(r);rings.push(r)}
 let actors=[fallbackActor(0xf4f4f4,0,12)],active=true,score=0,actions=0,success=0,time=cfg.seconds,last=performance.now(),keys={},joy={x:0,y:0},ballVel=new THREE.Vector3(),targetIdx=0,finished=false,modelFailed=false,raf=0;
 scene.add(actors[0].pivot);
 const hud=(id,v)=>{const e=$('#'+id);if(e)e.textContent=v};
 function scoreAdd(n,msg){score+=n;success++;hud('pt3score',score);hud('pt3hint',msg)}
 function end(){if(finished)return;finished=true;active=false;cancelAnimationFrame(raf);try{ro.disconnect()}catch(e){}window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);renderer.dispose();overlay.remove();const targetCount=cfg.kind==='drib'?7:(cfg.kind==='phys'||cfg.kind==='pos'?4:Math.max(1,actions));const accuracy=clamp(success/targetCount,0,1);onFinish(clamp(.25+accuracy*.75,0,1),{score,actions,success,seconds:cfg.seconds-time})}
 function down(e){keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault()}
 function up(e){keys[e.key.toLowerCase()]=false}
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);
 const joyEl=$('#pt3joy'),knob=$('#pt3knob');function joyMove(e){const r=joyEl.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),k=Math.min(1,48/Math.max(1,len));joy.x=dx*k/48;joy.y=dy*k/48;knob.style.transform=`translate(${joy.x*36}px,${joy.y*36}px)`}
 joyEl.addEventListener('pointerdown',e=>{joyEl.setPointerCapture(e.pointerId);joyMove(e)});joyEl.addEventListener('pointermove',e=>{if(e.buttons)joyMove(e)});joyEl.addEventListener('pointerup',()=>{joy={x:0,y:0};knob.style.transform=''});
 function action(type){if(!active)return;actions++;const dx=ball.position.x-actors[0].pivot.position.x,dz=ball.position.z-actors[0].pivot.position.z,dist=Math.hypot(dx,dz);
  if(type==='pass'||type==='shoot'){if(dist<3.8){const aim=type==='shoot'?new THREE.Vector3(-ball.position.x*.12,0,-1):new THREE.Vector3((Math.random()-.5)*.9,0,-1);ballVel.copy(aim.normalize().multiplyScalar(type==='shoot'?22:14));ballVel.y=type==='shoot'?3.8:1.1;hud('pt3hint',type==='shoot'?'تسديدة!':'تمريرة!');}else hud('pt3hint','اقترب من الكرة أولاً')}
  else hud('pt3hint','اقترب من الكرة أولاً')}
 $('#pt3shoot').onclick=()=>action('shoot');$('#pt3pass').onclick=()=>action('pass');
 function moveActor(dt){const p=actors[0].pivot;let x=joy.x,y=joy.y;if(keys.w||keys.arrowup)y=-1;if(keys.s||keys.arrowdown)y=1;if(keys.a||keys.arrowleft)x=-1;if(keys.d||keys.arrowright)x=1;const len=Math.hypot(x,y);if(len>1){x/=len;y/=len}const speed=7.2*(1-(window.__PTFATIGUE||0)/250);p.position.x=clamp(p.position.x+x*speed*dt,-24,24);p.position.z=clamp(p.position.z+y*speed*dt,-33,33);if(Math.abs(x)+Math.abs(y)>.05)p.rotation.y=Math.atan2(x,y);if(actors[0].mixer)actors[0].mixer.update(dt*(len>.05?1.25:.35))}
 function updateDrill(dt){const p=actors[0].pivot;
  if(cfg.kind==='drib'){cones.forEach(c=>{if(!c.hit&&p.position.distanceTo(c.mesh.position)<1.65){c.hit=true;c.mesh.material=coneMat; c.mesh.material.color.set(0x64e8a0);scoreAdd(12,'مراوغة ناجحة!')}})}
  if(cfg.kind==='phys'||cfg.kind==='pos'){const r=rings[targetIdx%rings.length];r.material.emissiveIntensity=.6;if(p.position.distanceTo(r.position)<2.2){scoreAdd(cfg.kind==='phys'?10:12,'وصلت إلى نقطة الهدف!');r.position.z=-38;targetIdx++;r.material.color.set(0xffdf58)}}
  if(ballVel.length()>.08){ball.position.addScaledVector(ballVel,dt);ballVel.multiplyScalar(Math.pow(.12,dt));ball.position.y=Math.max(.35,ball.position.y+ballVel.y*dt);ballVel.y-=9.8*dt;if(ball.position.y<=.35)ballVel.y=0;if(Math.abs(ball.position.x)>25||ball.position.z<-37||ball.position.z>37){ball.position.set(0,.35,10);ballVel.set(0,0,0)}}
  else{const p0=actors[0].pivot;if(ball.position.distanceTo(p0.position)<1.7){ball.position.x=p0.position.x;ball.position.z=p0.position.z-1.1}}
  if((cfg.kind==='shoot'||cfg.kind==='set')&&ball.position.z<-34&&Math.abs(ball.position.x)<4){scoreAdd(20,'جوووول! تسديدة ناجحة');ball.position.set(0,.35,10);ballVel.set(0,0,0)}
  if(cfg.kind==='pass'&&ball.position.z<-14){scoreAdd(15,'تمريرة وصلت للزميل!');ball.position.set(0,.35,10);ballVel.set(0,0,0)}
 }
 function resize(){let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h){w=window.innerWidth;h=window.innerHeight}if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 let ro=new ResizeObserver(resize);ro.observe(canvas);resize();
 loadModel().then(gltf=>{if(!active)return;actors.forEach(a=>scene.remove(a.pivot));actors=[];const colors=['#f4f4f4','#f4f4f4','#f4f4f4','#f4f4f4','#f4f4f4','#d52b3d','#d52b3d'];const positions=[[0,0,12],[-8,0,-10],[8,0,-19],[-7,0,4],[7,0,5],[-4,0,-5],[4,0,-15]];positions.forEach((v,i)=>{const a=playerFrom(gltf,colors[i],v[0],v[2],i?0.94:1);scene.add(a.pivot);actors.push(a)});if(actors.length>1){actors[1].pivot.rotation.y=Math.PI;actors[2].pivot.rotation.y=Math.PI} }).catch(e=>{console.error('3D training model load failed',e);modelFailed=true;hud('pt3hint','تعذر تحميل مجسمات اللاعبين — التمرين شغال بالمجسم الاحتياطي')});
 function loop(now){if(!active)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;time-=dt;hud('pt3time',Math.max(0,Math.ceil(time)));moveActor(dt);updateDrill(dt);
  const p=actors[0]?.pivot;if(p){camera.position.lerp(new THREE.Vector3(p.position.x*.35,12,p.position.z+18),.08);camera.lookAt(p.position.x*.25,0,p.position.z-7)}
  actors.slice(1).forEach((a,i)=>{if(a.mixer)a.mixer.update(dt*.6);if(i<4)a.pivot.position.x+=(Math.sin(now*.0005+i)*.015);else{a.pivot.position.x+=Math.sin(now*.001+i)*dt*.35;a.pivot.position.x=clamp(a.pivot.position.x,-8,8)}});
  renderer.render(scene,camera);if(time<=0)end()}
 loadModel().catch(()=>{});
 /* v16: render from frame one with the fallback actor. Waiting for the
    GLTF before the first frame left a fully black screen for the whole
    load (and forever if the model failed). */
 resize();loop(performance.now());
}
window.G3DTraining={run,drills:DRILLS};
