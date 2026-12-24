/* EL6 locker-room cutscene — built from the EL6 room designs (navy + neon blue + gold crown) */
import * as THREE from './lib/three.module.js';

const PAL={navy:0x0b1650,deep:0x050a20,neon:0x2b6bff,gold:0xc9a03e,floor:0x14161c,wood:0x2a2118};

function plate(num,clubName,kitHex){
  const c=document.createElement('canvas');c.width=128;c.height=160;const g=c.getContext('2d');
  g.fillStyle='#0b1650';g.fillRect(0,0,128,160);
  g.fillStyle=kitHex||'#2b6bff';g.fillRect(0,0,128,10);
  g.fillStyle='#e8f0ff';g.font='bold 17px Arial';g.textAlign='center';
  g.fillText(String(clubName||'النادي').slice(0,14),64,34);
  g.fillStyle='#e8b94a';g.font='bold 74px Arial';g.fillText(String(num),64,110);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function logoFloor(clubName,kitHex,kit2Hex){
  const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');
  g.fillStyle='#050a20';g.fillRect(0,0,512,512);
  /* v17: شعار الأرضية هو ناديك وطقمه، لا تاج EL6 فوق هوية النادي */
  g.strokeStyle=kitHex||'#2f80ff';g.lineWidth=14;g.beginPath();g.arc(256,256,200,0,Math.PI*2);g.stroke();
  g.strokeStyle=kit2Hex||'#ffffff';g.lineWidth=5;g.beginPath();g.arc(256,256,178,0,Math.PI*2);g.stroke();
  g.fillStyle=kitHex||'#2b6bff';
  g.beginPath();g.moveTo(176,190);g.lineTo(336,190);g.lineTo(336,300);
  g.quadraticCurveTo(336,368,256,398);g.quadraticCurveTo(176,368,176,300);g.closePath();g.fill();
  g.strokeStyle=kit2Hex||'#fff';g.lineWidth=7;g.stroke();
  g.fillStyle='#ffffff';g.font='900 54px Arial';g.textAlign='center';
  g.fillText(String(clubName||'النادي').slice(0,14),256,292);
  g.font='700 30px Arial';g.fillStyle='#ffe08a';g.fillText('غرفة الملابس',256,448);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

let busy=false;
export function play(cfg,done){
  if(busy){done&&done();return}
  busy=true;
  const cv=document.createElement('canvas');cv.id='lockerCv'; /* v15: endLive cleanup can find it */
  cv.style.cssText='position:fixed;left:0;top:0;width:'+innerWidth+'px;height:'+innerHeight+'px;z-index:99998;background:#03060f;opacity:1;transition:opacity .6s ease';
  (document.documentElement||document.body).appendChild(cv);
  const cap=document.createElement('div');cap.id='lockerCap';
  cap.style.cssText='position:fixed;left:0;top:0;width:'+innerWidth+'px;height:'+innerHeight+'px;z-index:99999;pointer-events:none;direction:rtl;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:8vh;opacity:0;transition:opacity .7s ease';
  /* v16: المشهد يعرض طقمك الملبوس فعلًا من العلّاقة واسمك، لا غرفة عامة */
  let eqKit=null,playerName='',clubName='',clubKit=null;
  try{const cs=window.EL6Career&&window.EL6Career.get&&window.EL6Career.get();
    if(cs){playerName=cs.name||'';
      const club=window.CAREER_TRUTH?CAREER_TRUTH.repairIdentity(cs):null;
      clubName=(club&&club.name)||(cs.identity&&cs.identity.club)||'';
      clubKit=window.CAREER_TRUTH?CAREER_TRUTH.clubKit(cs):null;
      const items=(window.WARD13&&window.WARD13.items)||[];
      if(window.CAREER_TRUTH)CAREER_TRUTH.applyClubKit(items,cs,window);
      eqKit=items.find(i=>cs.wardrobe&&i.id===cs.wardrobe.eq)||null;
      /* v17: لا طقم مختار أو الأساسي = طقم النادي (أحمر الأهلي/أبيض
         الزمالك)، لا أخضر افتراضي */
      if(!eqKit||eqKit.id==='home-green')eqKit=clubKit||eqKit;
    }}catch(e){}
  const escT=t=>String(t||'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
  cap.innerHTML='<div style="font-size:11px;letter-spacing:.25em;color:#e5c46e;font-weight:900">MATCHDAY'+(clubName?' • '+escT(clubName):'')+'</div><div style="font-size:clamp(20px,5vw,34px);font-weight:1000;color:#fff;text-shadow:0 6px 26px #000;margin-top:8px">غرفة الملابس'+(playerName?' — '+escT(playerName):'')+'</div><div style="font-size:13px;color:#ffe08a;margin-top:8px;text-shadow:0 3px 12px #000">'+(eqKit?'لابس: '+escT(eqKit.n):'استعداد قبل النزول…')+'</div><div style="font-size:11px;color:#c3d0e6;margin-top:6px;text-shadow:0 3px 12px #000">اضغط في أي مكان للتخطي</div>';
  (document.documentElement||document.body).appendChild(cap);

  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true})}
  catch(e){cv.remove();cap.remove();busy=false;done&&done();return} /* v16: فشل WebGL لا يترك بانل فارغًا معلقًا */
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.setSize(innerWidth,innerHeight,false);
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x03060f);
  scene.fog=new THREE.Fog(0x050a1a,11,26);
  const cam=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.05,60);

  const W=7.6,D=8.4,H=3.2;
  const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.72,metalness:.15},o));
  const glow=(c)=>new THREE.MeshBasicMaterial({color:c});
  // shell
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(W,D),mat(0x1b1f27,{roughness:.42,metalness:.25}));
  floor.rotation.x=-Math.PI/2;floor.position.set(0,0,0);scene.add(floor);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(W,H),mat(PAL.navy));
  back.position.set(0,H/2,-D/2);scene.add(back);
  const left=new THREE.Mesh(new THREE.PlaneGeometry(D,H),mat(0x081236));
  left.rotation.y=Math.PI/2;left.position.set(-W/2,H/2,0);scene.add(left);
  const right=left.clone();right.rotation.y=-Math.PI/2;right.position.x=W/2;scene.add(right);
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(W,D),mat(0x05080f));
  ceil.rotation.x=Math.PI/2;ceil.position.y=H;scene.add(ceil);
  // logo floor
  const lf=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),new THREE.MeshBasicMaterial({map:logoFloor(clubName,eqKit&&eqKit.c,eqKit&&eqKit.c2)}));
  lf.rotation.x=-Math.PI/2;lf.position.set(0,.012,.62);scene.add(lf);
  // lockers
  const lock=new THREE.Group();scene.add(lock);
  for(let i=0;i<8;i++){
    const x=-3.15+i*.9;
    const b=new THREE.Mesh(new THREE.BoxGeometry(.82,2.15,.5),mat(i%2?0x0a1030:0x0e1a52,{metalness:.35,roughness:.5}));
    b.position.set(x,1.08,-D/2+.28);lock.add(b);
    const p=new THREE.Mesh(new THREE.PlaneGeometry(.42,.52),new THREE.MeshBasicMaterial({map:plate(i+7,clubName,eqKit&&eqKit.c)}));
    p.position.set(x,1.62,-D/2+.545);lock.add(p);
    const h=new THREE.Mesh(new THREE.BoxGeometry(.06,.1,.06),mat(PAL.gold,{metalness:.8,roughness:.3}));
    h.position.set(x,1.12,-D/2+.56);lock.add(h);
  }
  // bench
  const bench=new THREE.Mesh(new THREE.BoxGeometry(4.4,.12,.7),mat(PAL.wood,{roughness:.85}));
  bench.position.set(0,.46,.9);scene.add(bench);
  for(const bx of [-1.7,1.7]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,.46,.6),mat(0x1b1b1f));leg.position.set(bx,.23,.9);scene.add(leg)}
  // neon strip
  const strip=new THREE.Mesh(new THREE.BoxGeometry(W-.4,.07,.07),new THREE.MeshBasicMaterial({color:PAL.neon}));
  strip.position.set(0,H-.22,-D/2+.06);scene.add(strip);
  const strip2=strip.clone();strip2.position.set(0,.12,-D/2+.06);scene.add(strip2);
  for(const z of [-2.2,1.2]){const pnl=new THREE.Mesh(new THREE.BoxGeometry(2.6,.08,.5),glow(0xdfe9ff));pnl.position.set(0,H-.06,z);scene.add(pnl);
   const fr=new THREE.Mesh(new THREE.BoxGeometry(2.8,.12,.66),mat(0x0a0f22));fr.position.set(0,H-.02,z);scene.add(fr)}
  const door=new THREE.Mesh(new THREE.PlaneGeometry(1.1,2.1),mat(0x070b1c,{roughness:.9}));door.rotation.y=-Math.PI/2;door.position.set(W/2-.02,1.05,2.2);scene.add(door);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(.62,.2),glow(0xe8b94a));sg.rotation.y=-Math.PI/2;sg.position.set(W/2-.03,2.3,2.2);scene.add(sg);
  const kitCol=eqKit&&/^#[0-9a-f]{6}$/i.test(eqKit.c)?parseInt(eqKit.c.slice(1),16):0xd22222;
  const kitp=new THREE.Mesh(new THREE.BoxGeometry(.62,.12,.42),mat(kitCol,{roughness:.85}));kitp.position.set(-1.1,.58,.9);scene.add(kitp);
  const kitp2=new THREE.Mesh(new THREE.BoxGeometry(.62,.05,.42),mat(eqKit&&/^#[0-9a-f]{6}$/i.test(eqKit.c2)?parseInt(eqKit.c2.slice(1),16):0xffffff,{roughness:.85}));kitp2.position.set(-1.1,.665,.9);scene.add(kitp2);
  for(const bx of [.9,1.25]){const bt=new THREE.Mesh(new THREE.BoxGeometry(.16,.09,.3),mat(0x111318,{roughness:.6,metalness:.3}));bt.position.set(bx,.565,.9);scene.add(bt)}
  // lights
  scene.add(new THREE.HemisphereLight(0xa9c6ff,0x0d1120,1.0));
  const key=new THREE.PointLight(0xcfe0ff,90,18,2);key.position.set(0,H-.5,1.0);scene.add(key);
  const rim=new THREE.PointLight(PAL.neon,42,12,2);rim.position.set(0,H-.4,-D/2+.5);scene.add(rim);
  const warm=new THREE.PointLight(0xffcf9a,18,10,2);warm.position.set(0,1.7,2.6);scene.add(warm);
  const gold=new THREE.PointLight(0xe8b94a,10,8,2);gold.position.set(W/2-.6,2.3,2.2);scene.add(gold);

  const t0=performance.now(),DUR=4.6;
  let raf=0;
  const tick=()=>{
    const k=Math.min(1,(performance.now()-t0)/1000/DUR);
    const e=k*k*(3-2*k);
    cam.position.set(-2.5+e*2.0,1.62-e*.14,4.2-e*2.6);
    cam.lookAt(0,1.02-e*.12,-D/2+.8);
    renderer.render(scene,cam);
    if(k>=1)return finish();
    raf=requestAnimationFrame(tick);
  };
  let finished=false;
  const finish=()=>{
    if(finished)return;finished=true; /* v16: تخطي مزدوج كان ينادي done مرتين */
    cancelAnimationFrame(raf);cv.removeEventListener('pointerdown',skip);
    cv.style.opacity='0';cap.style.opacity='0';
    setTimeout(()=>{try{cv.remove();cap.remove();renderer.dispose()}catch(e){}busy=false;done&&done()},620);
  };
  const skip=()=>{if(!busy)return;finish()};
  cv.addEventListener('pointerdown',skip);cap.addEventListener('pointerdown',skip);
  setTimeout(()=>{if(busy&&!finished)finish()},(DUR+1.5)*1000); /* مهلة أمان: لا تعليق أبدًا */
  requestAnimationFrame(()=>{cap.style.opacity='1'});
  tick();
}
window.LOCKER={play};
