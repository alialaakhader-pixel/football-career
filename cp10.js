/* cp10: short cinematic right after the career is created — the created player,
   in his club's kit colours, standing on the pitch for the first time.
   Runs once (S.cine1). Fully guarded: any failure removes itself and never blocks the hub. */
(function(){
const css=document.createElement('style');css.textContent=`
#cp10{position:fixed;inset:0;z-index:98;background:#05080f;overflow:hidden}
#cp10 canvas{display:block;width:100%;height:100%}
#cp10 .c10t{position:absolute;inset-inline:0;top:8%;text-align:center;pointer-events:none;text-shadow:0 4px 24px #000}
#cp10 .c10t small{display:block;color:#ffd23f;font-size:12px;letter-spacing:3px;opacity:.9}
#cp10 .c10t h2{margin:6px 0 4px;font-size:26px;color:#fff}
#cp10 .c10t b{font-size:15px;color:#ffd23f}
#cp10 .c10s{position:absolute;inset-inline:0;bottom:16%;text-align:center;color:#cfe0f5;font-size:13px;opacity:.85}
#cp10 .c10k{position:absolute;top:12px;inset-inline-end:12px;background:#0b1626cc;border:1px solid #ffffff33;color:#fff;border-radius:9px;padding:7px 12px;font-family:inherit;font-size:12px;cursor:pointer}
#cp10.fade{opacity:0;transition:opacity .7s}
`;
document.head.appendChild(css);
let busy=false;
function clubName(){try{if(typeof myClub==='function')return myClub().name}catch(e){}try{return S.clubs[S.club].name}catch(e){return ''}}
function kit(){try{return (S.clubs[S.club].kit||'#2a8ae8')}catch(e){return '#2a8ae8'}}
function done(d){try{S.cine1=1;if(typeof save==='function')save()}catch(e){}d.classList.add('fade');setTimeout(()=>d.remove(),720)}
function start(){
 if(busy)return;busy=true;
 const d=document.createElement('div');d.id='cp10';
 d.innerHTML='<canvas></canvas><div class="c10t"><small>كن أسطورة</small><h2>أول مرة في الملعب</h2><b>'+(S.name||'')+' • '+clubName()+'</b></div><div class="c10s">الملعب فاضي... والجمهور مستني</div><button class="c10k">تخطي ›</button>';
 document.body.appendChild(d);
 const cv=d.querySelector('canvas');
 d.querySelector('.c10k').onclick=()=>{try{cancelAnimationFrame(raf)}catch(e){};done(d)};
 let raf=0;
 Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]).then(async ([T,G])=>{
  const THREE=T;
  const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});
  renderer.setPixelRatio((window.__APP?Math.min(3,devicePixelRatio||1):Math.min(2,devicePixelRatio||1)));
  const W=()=>d.clientWidth||360,H=()=>d.clientHeight||640;
  renderer.setSize(W(),H(),false);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x060a12);scene.fog=new THREE.Fog(0x060a12,14,42);
  const cam=new THREE.PerspectiveCamera(38,W()/H(),.05,80);
  // pitch: striped turf with real line work, generated so nothing heavy loads
  const c2=document.createElement('canvas');c2.width=256;c2.height=1024;const x2=c2.getContext('2d');
  x2.fillStyle='#123d22';x2.fillRect(0,0,256,1024);
  for(let i=0;i<16;i++){x2.fillStyle=i%2?'#17492a':'#123d22';x2.fillRect(0,i*64,256,64)}
  const tex=new THREE.CanvasTexture(c2);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(6,6);tex.anisotropy=4;
  const pitch=new THREE.Mesh(new THREE.PlaneGeometry(60,90),new THREE.MeshStandardMaterial({map:tex,roughness:.92}));
  pitch.rotation.x=-Math.PI/2;pitch.receiveShadow=true;scene.add(pitch);
  // lines: centre circle + centre spot, drawn as thin rings on the turf
  const lineMat=new THREE.MeshBasicMaterial({color:0xdfe9e2,transparent:true,opacity:.55});
  const circle=new THREE.Mesh(new THREE.RingGeometry(9.1,9.25,64),lineMat);circle.rotation.x=-Math.PI/2;circle.position.y=.01;scene.add(circle);
  const spot=new THREE.Mesh(new THREE.CircleGeometry(.18,24),lineMat);spot.rotation.x=-Math.PI/2;spot.position.y=.012;scene.add(spot);
  // floodlights: four cold spots from the stands + warm rim
  const amb=new THREE.HemisphereLight(0x40597f,0x14251a,1.5);scene.add(amb);
  const mk=(x,y,z,i,col)=>{const l=new THREE.SpotLight(col,i,60,.6,.45,1.4);l.position.set(x,y,z);l.target.position.set(0,1,0);l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0015;scene.add(l);scene.add(l.target);return l};
  mk(-9,13,7,1200,0xdce9ff);mk(9,13,7,1200,0xdce9ff);mk(0,12,-12,850,0xbfd4ff);
  const rim=new THREE.DirectionalLight(0xffd9a0,1.1);rim.position.set(2,4,-6);scene.add(rim);
  const g=await new Promise((res,rej)=>new G.GLTFLoader().load('assets/p/player_lo.gltf',res,undefined,rej));
  const holder=new THREE.Group();holder.add(g.scene);scene.add(holder);
  const box=new THREE.Box3().setFromObject(holder);const h0=Math.max(.2,box.max.y-box.min.y);const yMin=box.min.y;
  const bone=re=>{let o=null;g.scene.traverse(n=>{if(n.isBone&&!o&&re.test(n.name))o=n});return o};
  const rot=(b,axis,a)=>{if(b)b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,a))};
  const Z=new THREE.Vector3(0,0,1),XA=new THREE.Vector3(1,0,0);
  const LA=bone(/LeftArm_/),RA=bone(/RightArm_/),LF=bone(/LeftForeArm_/),RF=bone(/RightForeArm_/);
  /* Aim the arms by measuring where the upper arm actually points in the bind pose and
     rotating it to a natural down-and-slightly-out rest direction. The old code rotated by a
     fixed angle, which overshot on this rig and folded both hands into the middle of the body. */
  const aimArm=(up,lo,tx,ty,tz)=>{
   if(!up||!lo)return;
   up.updateWorldMatrix(true,false);lo.updateWorldMatrix(true,false);
   const p1=new THREE.Vector3(),p2=new THREE.Vector3();
   up.getWorldPosition(p1);lo.getWorldPosition(p2);
   const cur=p2.clone().sub(p1);
   if(cur.lengthSq()<1e-8)return;
   cur.normalize();
   const R=new THREE.Quaternion().setFromUnitVectors(cur,new THREE.Vector3(tx,ty,tz).normalize());
   const P=new THREE.Quaternion();
   (up.parent||g.scene).getWorldQuaternion(P);
   up.quaternion.premultiply(P.clone().invert().multiply(R).multiply(P));
   up.updateMatrixWorld(true);
  };
  aimArm(LA,LF,-.22,-1,.06);aimArm(RA,RF,.22,-1,.06);
  rot(LF,XA,-.28);rot(RF,XA,-.28);
  g.scene.updateMatrixWorld(true);
  const look=(()=>{try{return S.look||{}}catch(e){return{}}})();
  let shirt=null,hair=null,lash=null,body=null;
  g.scene.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;n.receiveShadow=true;n.material=n.material.clone();
   const nm=n.name||'';
   if(/Object_8$/.test(nm))body=n;else if(/Object_10$/.test(nm))lash=n;else if(/Object_12$/.test(nm))hair=n;else if(/Object_14$/.test(nm))shirt=n});
  const sc=1.80*(look.h||1)/h0;
  holder.scale.setScalar(sc);holder.position.y=-yMin*sc;
  if(body&&look.skin)body.material.color.set(look.skin);
  if(hair&&look.hair)hair.material.color.set(look.hair);
  if(lash&&(look.brow||look.hair))lash.material.color.set(look.brow||look.hair);
  if(shirt)shirt.material.color.set(kit());
  holder.position.z=.6;
  const head=bone(/Head_\d+/);const hp=new THREE.Vector3();if(head)head.getWorldPosition(hp);
  const sway=[];['Spine_01','Spine_02','Neck'].forEach(k=>{const b=bone(new RegExp(k+'_'));if(b)sway.push({b,q:b.quaternion.clone()})});
  const t0=performance.now();
  const tick=()=>{
   const t=(performance.now()-t0)/1000;
   // slow dolly-orbit from a low angle, pushing in towards the player
   const k=Math.min(1,t/6.5);
   const ang=-0.55+k*0.55, dist=6.6-k*1.5, hgt=1.35+k*0.25;
   cam.position.set(Math.sin(ang)*dist, hgt, Math.cos(ang)*dist+0.6);
   cam.lookAt(0,1.25,0.6);
   for(const s of sway){s.b.quaternion.copy(s.q);s.b.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.02*Math.sin(t*1.3),0,.012*Math.sin(t*.9),'XYZ')))}
   renderer.render(scene,cam);
   if(t>7.2){done(d);return}
   raf=requestAnimationFrame(tick);
  };
  tick();
  addEventListener('resize',()=>{renderer.setSize(W(),H(),false);cam.aspect=W()/H();cam.updateProjectionMatrix()});
 }).catch(e=>{window.__c10Err=String(e&&e.message||e);d.remove();busy=false});
}
setInterval(()=>{try{
 if(busy)return;
 if(!window.S||S.cine1)return;
 if(S.tab!=='hub')return;
 if(document.querySelector('.scn')||document.querySelector('.mdl'))return;
 start();
}catch(e){}},900);
window.__c10={start};
})();
