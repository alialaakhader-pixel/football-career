import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';
const PW=640,PH=1000,SC=.1;
const G={ready:false,failed:false};window.G3D=G;
let renderer,scene,cam,gltf,baseMap,texCache={},pl=[],ballM,ballShadow,markerM,camPos=new THREE.Vector3(32,30,70),camLook=new THREE.Vector3(32,0,50),clock=new THREE.Clock(),rendered=false,curKey='';
const cvs=document.getElementById('m3');
function kitTex(hex,av){
 const key=hex+(av?JSON.stringify([av.skin,av.hair,av.style]):'');
 if(texCache[key])return texCache[key];
 const img=baseMap.image,w=img.width,h=img.height;const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,0,0);
 const id=x.getImageData(0,0,w,h),d=id.data;
 const tc=new THREE.Color(hex);const th={};tc.getHSL(th);
 const hx=h=>{const n=parseInt(h.slice(1),16);return[n>>16,(n>>8)&255,n&255]};const sk=av?hx(av.skin):0,hr=av?hx(av.hair):0;
 for(let i=0;i<d.length;i+=4){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);
  if(b===mx&&b-Math.max(r,g)>.12&&mx-mn>.25){ // blue-ish kit pixel
   const l=(mx+mn)/2,s=mx-mn;
   const col=new THREE.Color().setHSL(th.h,Math.min(1,th.s*(.6+s*.5)),Math.min(.95,Math.max(.05,th.l*(.55+l*.9))));
   d[i]=col.r*255;d[i+1]=col.g*255;d[i+2]=col.b*255;continue}
  if(av){const R=d[i],Gg=d[i+1],Bb=d[i+2];
   const ds=Math.hypot(R-240,Gg-176,Bb-140),dh=Math.hypot(R-107,Gg-70,Bb-41);
   if(ds<46){const f=(R*.3+Gg*.59+Bb*.11)/(240*.3+176*.59+140*.11);d[i]=Math.min(255,sk[0]*f);d[i+1]=Math.min(255,sk[1]*f);d[i+2]=Math.min(255,sk[2]*f)}
   else if(dh<38&&R>Bb+25){const f=(R*.3+Gg*.59+Bb*.11)/(107*.3+70*.59+41*.11);const t=av.style===2?sk:hr;d[i]=Math.min(255,t[0]*f);d[i+1]=Math.min(255,t[1]*f);d[i+2]=Math.min(255,t[2]*f)}}}
 x.putImageData(id,0,0);
 const t=new THREE.CanvasTexture(c);t.flipY=baseMap.flipY;t.colorSpace=baseMap.colorSpace;t.anisotropy=2;
 texCache[key]=t;return t}
function makeChar(hex,av){
 const o=SU.clone(gltf.scene);
 o.traverse(n=>{if(n.isMesh){n.material=n.material.clone();const kt=kitTex(hex,av);n.material.map=kt;n.material.emissiveMap=kt;n.material.emissiveIntensity=.55;n.material.needsUpdate=true;n.frustumCulled=false}});
 const s=3.3/1.8;o.scale.set(s*(av?av.b:1),s*(av?av.h:1),s*(av?av.b:1));
 const g=new THREE.Group();g.add(o);
 const mixer=new THREE.AnimationMixer(o);
 const run=mixer.clipAction(gltf.animations.find(a=>a.name==='Run'));const walk=mixer.clipAction(gltf.animations.find(a=>a.name==='Walk'));
 run.play();walk.play();run.setEffectiveWeight(0);walk.setEffectiveWeight(1);
 let rleg=null;o.traverse(n=>{if(n.isBone&&n.name==='RightUpLeg')rleg=n});
 const sh=new THREE.Mesh(new THREE.CircleGeometry(1.5,16),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.03;g.add(sh);
 return{g,mixer,run,walk,rleg,rotq:rleg?rleg.quaternion.clone():null,hex,ang:0}}
let idleT=0;
function calcIdle(){
 try{const o=SU.clone(gltf.scene);const m=new THREE.AnimationMixer(o);const a=m.clipAction(gltf.animations.find(x=>x.name==='Walk'));a.play();
  let lf,rf;o.traverse(n=>{if(n.isBone){if(n.name==='LeftFoot')lf=n;if(n.name==='RightFoot')rf=n}});
  const dur=a.getClip().duration;let best=1e9,bt=0;const v1=new THREE.Vector3(),v2=new THREE.Vector3();
  for(let i=0;i<40;i++){a.time=dur*i/40;m.update(0);o.updateMatrixWorld(true);lf.getWorldPosition(v1);rf.getWorldPosition(v2);
   const sep=Math.abs(v1.z-v2.z)+Math.abs(v1.x-v2.x)*.2+Math.abs(v1.y-v2.y)*2;if(sep<best){best=sep;bt=a.time}}
  idleT=bt}catch(e){idleT=0}}
function labelSprite(name,num){
 const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d');
 x.fillStyle='#000a';x.beginPath();x.roundRect(4,8,248,80,16);x.fill();x.fillStyle='#ffcf3a';x.font='bold 30px sans-serif';x.textAlign='center';
 x.fillText((name||'').slice(0,12),128,42);x.fillStyle='#fff';x.font='bold 26px sans-serif';x.fillText('#'+num,128,76);
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));sp.scale.set(5.2,1.95,1);sp.position.y=5.4;sp.renderOrder=9;return sp}
function pitchTex(){
 const c=document.createElement('canvas');c.width=640;c.height=1000;const x=c.getContext('2d');
 for(let i=0;i<20;i++){x.fillStyle=i%2?'#2e9a4a':'#278a40';x.fillRect(0,i*50,640,50)}
 x.strokeStyle='#ffffffcc';x.lineWidth=4;x.strokeRect(4,4,632,992);x.beginPath();x.moveTo(0,500);x.lineTo(640,500);x.stroke();x.beginPath();x.arc(320,500,70,0,7);x.stroke();
 x.strokeRect(170,0,300,140);x.strokeRect(170,860,300,140);x.strokeRect(255,0,130,50);x.strokeRect(255,950,130,50);
 x.beginPath();x.arc(320,500,4,0,7);x.fill();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function ballTex(){const c=document.createElement('canvas');c.width=128;c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,128,128);x.fillStyle='#222';for(let i=0;i<10;i++){x.beginPath();x.arc((i*37)%128,(i*53)%128,12,0,7);x.fill()}return new THREE.CanvasTexture(c)}
function goalMesh(z,dir){
 const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:0xffffff});
 const w=130*SC,h=3.4,d=3;
 [[-w/2,0],[w/2,0]].forEach(([x])=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,h),m);p.position.set(x,h/2,0);g.add(p)});
 const bar=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,w),m);bar.rotation.z=Math.PI/2;bar.position.y=h;g.add(bar);
 const net=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.25}));net.position.set(0,h/2,dir*d/2);g.add(net);
 g.position.set(PW/2*SC,0,z);return g}
G.dbg=()=>pl;G.init=async function(){
 try{
  scene=new THREE.Scene();scene.background=new THREE.Color(0x0a1830);scene.fog=new THREE.Fog(0x0a1830,70,170);
  renderer=new THREE.WebGLRenderer({canvas:cvs,antialias:false,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
  cam=new THREE.PerspectiveCamera(48,360/600,.5,300);
  scene.add(new THREE.HemisphereLight(0xffffff,0x3a6a3a,1.5));const dl=new THREE.DirectionalLight(0xffffff,1.6);dl.position.set(20,50,30);scene.add(dl);
  const pit=new THREE.Mesh(new THREE.PlaneGeometry(PW*SC,PH*SC),new THREE.MeshBasicMaterial({map:pitchTex()}));pit.rotation.x=-Math.PI/2;pit.position.set(PW*SC/2,0,PH*SC/2);scene.add(pit);
  const out=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshBasicMaterial({color:0x14502a}));out.rotation.x=-Math.PI/2;out.position.set(PW*SC/2,-.05,PH*SC/2);scene.add(out);
  // ad boards + stands
  const adM=new THREE.MeshStandardMaterial({color:0x1a8a4a,emissive:0x0b3a1c});
  [[PW*SC/2,-3,PW*SC+8,1.2,.3],[PW*SC/2,PH*SC+3,PW*SC+8,1.2,.3]].forEach(([x,z,w,h,d])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),adM);b.position.set(x,h/2,z);scene.add(b)});
  [[-3,PH*SC/2],[PW*SC+3,PH*SC/2]].forEach(([x,z])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(.3,1.2,PH*SC+8),adM);b.position.set(x,.6,z);scene.add(b)});
  const standM=new THREE.MeshStandardMaterial({color:0x223a66});
  [[-8,PH*SC/2,1],[PW*SC+8,PH*SC/2,-1]].forEach(([x,z,s])=>{const st=new THREE.Mesh(new THREE.BoxGeometry(10,12,PH*SC+30),standM);st.position.set(x+s*(-1),5,z);st.rotation.z=s*.35;scene.add(st)});
  [[PW*SC/2,-10],[PW*SC/2,PH*SC+10]].forEach(([x,z])=>{const st=new THREE.Mesh(new THREE.BoxGeometry(PW*SC+30,12,10),standM);st.position.set(x,5,z);scene.add(st)});
  scene.add(goalMesh(0,-1));scene.add(goalMesh(PH*SC,1));
  ballM=new THREE.Mesh(new THREE.SphereGeometry(.75,16,12),new THREE.MeshStandardMaterial({map:ballTex()}));scene.add(ballM);
  ballShadow=new THREE.Mesh(new THREE.CircleGeometry(.8,12),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.4,depthWrite:false}));ballShadow.rotation.x=-Math.PI/2;ballShadow.position.y=.04;scene.add(ballShadow);
  markerM=new THREE.Mesh(new THREE.ConeGeometry(.55,1.2,4),new THREE.MeshBasicMaterial({color:0xffe84a}));markerM.rotation.x=Math.PI;scene.add(markerM);
  gltf=await new Promise((res,rej)=>new GLTFLoader().load('assets/player.glb',res,undefined,rej));
  baseMap=null;gltf.scene.traverse(n=>{if(n.isMesh&&n.material.map)baseMap=n.material.map});
  if(!baseMap)throw new Error('no map');
  calcIdle();G.ready=true;
 }catch(e){G.failed=true;G.err=e.message;console.warn('3D unavailable',e)}};
G.setup=function(M){
 pl.forEach(p=>scene.remove(p.g));pl=[];
 const av=window.AVATAR&&window.AVATAR.on?window.AVATAR:null;
 const ai=M.cfg.career?M.cfg.userSlot:(M.cfg.formH?M.cfg.formH.findIndex(f=>f[0]==='FW'):-1);
 M.P.forEach((p,i)=>{const hex=p.gk?(p.t?'#ff9a1f':'#8a6cff'):(p.t?M.cfg.awayKit:M.cfg.homeKit);const mine=av&&i===ai&&p.t===0;const c=makeChar(normHex(hex),mine?av:null);if(mine&&(av.name||av.num)){c.g.add(labelSprite(av.name,av.num))}scene.add(c.g);pl.push(c)});
 curKey=M;camPos.set(32,28,PH*SC*.7);}
function normHex(h){const c=new THREE.Color();try{c.set(h)}catch(e){c.set('#d33')}return '#'+c.getHexString()}
function resize(){const w=cvs.clientWidth||360,h=cvs.clientHeight||600;const pr=Math.min(window.devicePixelRatio||1,2);if(cvs.width!==Math.round(w*pr)||cvs.height!==Math.round(h*pr)){renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}}
G.render=function(M){
 if(curKey!==M)G.setup(M);
 resize();const dt=Math.min(.05,clock.getDelta());
 M.P.forEach((p,i)=>{const c=pl[i];const sp=Math.hypot(p.vx,p.vy);
  c.g.position.set(p.x*SC,0,p.y*SC);
  const target=Math.atan2(p.fx,p.fy);let d=target-c.ang;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;c.ang+=d*Math.min(1,dt*12);c.g.rotation.y=c.ang;
  const rw=cl2((sp-60)/90,0,1),ww=sp>12?1-rw:0;
  c.run.setEffectiveWeight(rw);c.walk.setEffectiveWeight(sp>12?Math.max(ww,.001):1);
  const ts=sp>12?cl2(sp/140,.5,1.9):0;c.mixer.timeScale=ts;if(sp<=12){c.walk.time=idleT;c.run.time=0}c.mixer.update(dt);if(sp<=12)c.walk.time=idleT;
  if(c.rleg&&p.kk>0){p.kk-=dt;const k=Math.sin((1-p.kk/.3)*Math.PI);c.rleg.rotateX(-k*1.3)}
 });
 const B=M.ball;ballM.position.set(B.x*SC,.75,B.y*SC);ballM.rotation.x+=Math.hypot(B.vx,B.vy)*SC*dt*.8+.02;ballShadow.position.x=B.x*SC;ballShadow.position.z=B.y*SC;
 const c=M.P[M.ctrl];if(c){markerM.visible=true;markerM.position.set(c.x*SC,5.2+Math.sin(performance.now()/180)*.3,c.y*SC);markerM.rotation.y+=.08}
 const fx=B.own?B.own.x:B.x,fy=B.own?B.own.y:B.y;
 const tx=fx*SC*.85+PW*SC*.15,tz=fy*SC;
 camLook.x+=(tx-camLook.x)*Math.min(1,dt*4);camLook.z+=(tz-8-camLook.z)*Math.min(1,dt*4);
 cam.position.set(camLook.x*.9+PW*SC*.05,24,camLook.z+32);cam.lookAt(camLook.x,0,camLook.z-4);
 renderer.render(scene,cam)};
const cl2=(v,a,b)=>Math.max(a,Math.min(b,v));
G.init();

G.preview=function(canvas,av,hex){
 if(!G.ready)return null;
 const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));r.outputColorSpace=THREE.SRGBColorSpace;
 const sc=new THREE.Scene();const cm=new THREE.PerspectiveCamera(30,canvas.clientWidth/canvas.clientHeight,.1,100);cm.position.set(0,2.6,9.5);cm.lookAt(0,2.2,0);
 sc.add(new THREE.HemisphereLight(0xffffff,0x446644,1.6));const dl=new THREE.DirectionalLight(0xffffff,1.5);dl.position.set(3,6,5);sc.add(dl);
 const c=makeChar(normHex(hex||'#26c06a'),av);c.walk.time=idleT;c.mixer.timeScale=0;sc.add(c.g);
 const fl=new THREE.Mesh(new THREE.CircleGeometry(2.5,32),new THREE.MeshBasicMaterial({color:0x14502a}));fl.rotation.x=-Math.PI/2;sc.add(fl);
 let on=true;const loop=()=>{if(!on||!canvas.isConnected){r.dispose();return}c.g.rotation.y+=.012;c.walk.time=idleT;c.mixer.update(0);r.setSize(canvas.clientWidth,canvas.clientHeight,false);cm.aspect=canvas.clientWidth/canvas.clientHeight;cm.updateProjectionMatrix();r.render(sc,cm);requestAnimationFrame(loop)};loop();
 return()=>{on=false}};
