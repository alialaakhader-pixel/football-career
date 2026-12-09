/* EL6 VIP negotiation lounge — gold + navy, stadium window */
import * as THREE from './lib/three.module.js';

function crest(){
  const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');
  g.fillStyle='#0b1650';g.fillRect(0,0,256,256);
  g.strokeStyle='#c9a03e';g.lineWidth=8;g.beginPath();g.arc(128,128,104,0,Math.PI*2);g.stroke();
  g.fillStyle='#c9a03e';g.beginPath();g.moveTo(96,158);g.lineTo(96,104);g.lineTo(118,126);g.lineTo(128,92);g.lineTo(138,126);g.lineTo(160,104);g.lineTo(160,158);g.closePath();g.fill();
  g.fillStyle='#e8b94a';g.font='900 46px Arial';g.textAlign='center';g.fillText('EL6',128,204);
  const t=new THREE.CanvasTexture(c);return t;
}
function pitchView(){
  const c=document.createElement('canvas');c.width=512;c.height=288;const g=c.getContext('2d');
  const sky=g.createLinearGradient(0,0,0,288);sky.addColorStop(0,'#0a1a3a');sky.addColorStop(.55,'#123a6b');sky.addColorStop(1,'#0b2b52');
  g.fillStyle=sky;g.fillRect(0,0,512,288);
  for(let i=0;i<40;i++){g.fillStyle='rgba(200,225,255,'+(0.15+Math.random()*0.5)+')';g.beginPath();g.arc(Math.random()*512,Math.random()*120,1.6,0,7);g.fill()}
  g.fillStyle='#1a5c2a';g.fillRect(0,196,512,92);
  g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=3;g.beginPath();g.moveTo(0,196);g.lineTo(512,196);g.stroke();
  g.fillStyle='rgba(230,240,255,.85)';
  for(let i=0;i<4;i++){g.fillRect(40+i*120,60,10,4);g.fillRect(70+i*120,84,10,4)}
  const t=new THREE.CanvasTexture(c);return t;
}

let busy=false,done=false;
export function play(cb){
  if(busy||done){cb&&cb();return}
  busy=true;
  const cv=document.createElement('canvas');
  cv.style.cssText='position:fixed;left:0;top:0;width:'+innerWidth+'px;height:'+innerHeight+'px;z-index:99998;background:#05070f;opacity:1;transition:opacity .6s ease';
  const cap=document.createElement('div');
  cap.style.cssText='position:fixed;left:0;top:0;width:'+innerWidth+'px;height:'+innerHeight+'px;z-index:99999;pointer-events:none;direction:rtl;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:9vh;opacity:0;transition:opacity .7s ease;background:linear-gradient(transparent 45%,rgba(3,6,15,.72))';
  cap.innerHTML='<div style="font-size:10px;letter-spacing:.4em;color:#e5c46e;font-weight:900">EL6 • BOARD ROOM</div><div style="font-size:clamp(20px,5vw,34px);font-weight:1000;color:#fff;text-shadow:0 6px 26px #000;margin-top:8px">غرفة VIP</div><div style="font-size:12px;color:#c3d0e6;margin-top:8px;text-shadow:0 3px 12px #000">التفاوض على العقد…</div>';
  const root=document.documentElement||document.body;
  root.appendChild(cv);root.appendChild(cap);

  const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.setSize(innerWidth,innerHeight,false);
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x05070f);
  const cam=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.05,60);
  const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:.2},o));
  const glow=c=>new THREE.MeshBasicMaterial({color:c});

  const W=8,D=7.4,H=3.1;
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(W,D),mat(0x241a12,{roughness:.45,metalness:.25}));
  fl.rotation.x=-Math.PI/2;scene.add(fl);
  const bk=new THREE.Mesh(new THREE.PlaneGeometry(W,H),mat(0x0b1650));bk.position.set(0,H/2,-D/2);scene.add(bk);
  const lf=new THREE.Mesh(new THREE.PlaneGeometry(D,H),mat(0x091136));lf.rotation.y=Math.PI/2;lf.position.set(-W/2,H/2,0);scene.add(lf);
  const rt=new THREE.Mesh(new THREE.PlaneGeometry(D,H),mat(0x0d1c4e));rt.rotation.y=-Math.PI/2;rt.position.set(W/2,H/2,0);scene.add(rt);
  const ce=new THREE.Mesh(new THREE.PlaneGeometry(W,D),mat(0x0a0d18));ce.rotation.x=Math.PI/2;ce.position.y=H;scene.add(ce);
  // gold trim
  for(const y of [.12,H-.18]){const tr=new THREE.Mesh(new THREE.BoxGeometry(W-.2,.05,.05),glow(0xc9a03e));tr.position.set(0,y,-D/2+.05);scene.add(tr)}
  // crest
  const cr=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({map:crest()}));
  cr.position.set(0,1.95,-D/2+.03);scene.add(cr);
  // window with stadium
  const win=new THREE.Mesh(new THREE.PlaneGeometry(3.6,1.7),new THREE.MeshBasicMaterial({map:pitchView()}));
  win.rotation.y=-Math.PI/2;win.position.set(W/2-.03,1.75,-.6);scene.add(win);
  for(let i=0;i<4;i++){const mull=new THREE.Mesh(new THREE.BoxGeometry(.05,1.75,.06),mat(0x1a1a22));mull.position.set(W/2-.05,1.75,-2.4+i*.9);scene.add(mull)}
  // sofa
  const sofa=new THREE.Group();scene.add(sofa);
  const seat=new THREE.Mesh(new THREE.BoxGeometry(2.8,.42,.95),mat(0x111a28,{roughness:.9}));seat.position.set(-1.1,.5,-1.4);sofa.add(seat);
  const back=new THREE.Mesh(new THREE.BoxGeometry(2.8,.72,.22),mat(0x0d1522,{roughness:.9}));back.position.set(-1.1,.98,-1.85);sofa.add(back);
  for(const ax of [-2.35,.15]){const arm=new THREE.Mesh(new THREE.BoxGeometry(.24,.62,.95),mat(0x0d1522));arm.position.set(ax,.62,-1.4);sofa.add(arm)}
  // table + contract
  const tb=new THREE.Mesh(new THREE.BoxGeometry(1.7,.09,.9),mat(0x0e0b08,{roughness:.25,metalness:.4}));tb.position.set(-2.35,.62,.1);scene.add(tb);
  const paper=new THREE.Mesh(new THREE.PlaneGeometry(.5,.34),glow(0xf3f6ff));paper.rotation.x=-Math.PI/2;paper.position.set(-2.5,.675,.05);scene.add(paper);
  const pen=new THREE.Mesh(new THREE.BoxGeometry(.16,.02,.02),glow(0xd8dde8));pen.position.set(-2.05,.68,.16);scene.add(pen);
  for(const cx of [-1.9,-1.1,-.3]){const cu=new THREE.Mesh(new THREE.BoxGeometry(.62,.16,.8),mat(0x16233a,{roughness:.95}));cu.position.set(cx,.79,-1.42);sofa.add(cu)}
  // trophy cabinet
  const cab=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.5,.4),mat(0x0a0f26,{metalness:.5,roughness:.35}));cab.position.set(2.9,.85,-D/2+.3);scene.add(cab);
  for(let i=0;i<3;i++){const cup=new THREE.Mesh(new THREE.CylinderGeometry(.13,.09,.26,14),mat(0xc9a03e,{metalness:.9,roughness:.25}));cup.position.set(2.35+i*.55,1.32,-D/2+.32);scene.add(cup)}
  // lights
  scene.add(new THREE.HemisphereLight(0xc7d6ff,0x120e0a,.75));
  const k=new THREE.PointLight(0xffd9a8,46,14,2);k.position.set(-1.2,H-.4,.4);scene.add(k);
  const k2=new THREE.PointLight(0x9dc0ff,35,12,2);k2.position.set(2.6,2.2,1.2);scene.add(k2);
  const k3=new THREE.PointLight(0xe8b94a,18,9,2);k3.position.set(0,1.4,-D/2+1);scene.add(k3);

  const t0=performance.now(),DUR=4.2;
  let raf=0;
  const finish=()=>{
    cancelAnimationFrame(raf);cv.removeEventListener('pointerdown',skip);
    cv.style.opacity='0';cap.style.opacity='0';
    setTimeout(()=>{try{cv.remove();cap.remove();renderer.dispose()}catch(e){}busy=false;done=true;cb&&cb()},620);
  };
  const skip=()=>{if(busy)finish()};
  const tick=()=>{
    const k=Math.min(1,(performance.now()-t0)/1000/DUR);const e=k*k*(3-2*k);
    cam.position.set(-3.1+e*1.4,1.95-e*.15,3.5-e*1.5);
    cam.lookAt(-.7,1.25-e*.05,-D/2+1.2);
    renderer.render(scene,cam);
    if(k>=1)return finish();
    raf=requestAnimationFrame(tick);
  };
  cv.addEventListener('pointerdown',skip);cap.addEventListener('pointerdown',skip);
  requestAnimationFrame(()=>{cap.style.opacity='1'});
  tick();
}
window.VIP={play};
