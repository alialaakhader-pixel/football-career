/* ui8: live 3D preview inside the real Create Player screen (ui3 step 2).
   Shows the game's own rigged footballer, reacts to the existing appearance controls,
   adds a face close-up, and collects personality traits / play style / background.
   Every new save field is optional and guarded. */
(function(){
const css=document.createElement('style');css.textContent=`
#cp8stage{position:relative;height:300px;border-radius:14px;overflow:hidden;background:radial-gradient(ellipse at 50% 25%,#1d3a5c,#070d16 78%);margin:8px 0 12px;border:1px solid #22345a}
#cp8stage canvas{display:block;width:100%;height:100%;touch-action:none}
#cp8stage .cp8ld{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#9fe0b4;font-size:13px}
#cp8stage .cp8f{position:absolute;top:8px;inset-inline-start:8px;background:#0b1626cc;border:1px solid #ffffff2e;color:#fff;border-radius:9px;padding:6px 10px;font-family:inherit;font-size:12px}
#cp8stage .cp8n{position:absolute;bottom:6px;inset-inline-end:10px;font-size:12px;opacity:.85;text-shadow:0 2px 6px #000}
.cp8box{border:1px solid #2a3f8a;border-radius:12px;padding:10px;margin:10px 0;background:#0c1840}
.cp8box h4{margin:0 0 6px;font-size:13px;color:#ffd23f}
.cp8box .c8t{display:flex;gap:8px;align-items:flex-start;background:#101f33;border:1px solid #22345a;border-radius:10px;padding:8px 10px;margin:6px 0;cursor:pointer}
.cp8box .c8t.on{border-color:#38d56f;background:#12281c}
.cp8box .c8t b{font-size:13px}
.cp8box .c8t small{display:block;color:#93a8bf;font-size:11px;line-height:1.45}
.cp8box .c8cnt{font-size:11px;color:#9fb4cc;margin-bottom:4px}
`;document.head.appendChild(css);
const SKIN=[['#ffffff','طبيعي'],['#f3dcc6','فاتح'],['#e5bd97','قمحي'],['#cf9a68','زيتوني'],['#ad7245','أسمر'],['#82502e','داكن']];
const HAIR=[['#ffffff','طبيعي'],['#d8b073','أشقر'],['#9a6437','بني'],['#3a2a1c','أسود'],['#8a8a8a','رمادي']];
const TR=[['conf','واثق','بتتكلم بثقة وبتثبت نفسك'],['hum','متواضع','بتنسب النجاح للفريق'],['hot','حاد المزاج','بتنفعل بسرعة وبترد بصراحة'],['lead','قيادي','بتاخد المسؤولية وبتوجّه زمايلك'],['media','إعلامي','بتحب الأضواء والكاميرا'],['calm','هادي','بتفكر قبل ما ترد'],['amb','طموح','بتطلب دايمًا أكتر']];
const STY=[['striker','مهاجم جوه المنطقة'],['winger','جناح سريع'],['playmaker','صانع ألعاب'],['box','وسط دفاعي']];
const BGS=[['academy','أكاديمية الناشئين'],['street','شوارع الحي'],['family','عيلة رياضية'],['abroad','احتراف مبكر']];
const MAXT=3;
let R=null,raf=null,faceMode=false,drag=null,spinT=0,THREE=null,host=null;
const X={traits:[],style:'striker',bg:'academy'};

function av(){try{return window.AVATAR||{skin:'#ffffff',hair:'#ffffff',style:0,h:1,b:1}}catch(e){return{skin:'#ffffff',hair:'#ffffff',style:0,h:1,b:1}}}
function skinIdx(){const a=av();try{return Math.max(0,SKINS.indexOf(a.skin))}catch(e){return 0}}
function hairIdx(){const a=av();try{return Math.max(0,HAIRS.indexOf(a.hair))}catch(e){return 0}}

function stage(){
 if(document.getElementById('cp8stage'))return;
 const fm=document.querySelector('#nm')?document.querySelector('#nm').closest('.fm'):null;
 if(!fm)return;
 host=document.createElement('div');host.id='cp8stage';
 host.innerHTML='<div class="cp8ld" id="cp8ld">جاري تحميل مجسم اللاعب...</div><button class="cp8f" id="cp8face">👁 وجه</button><div class="cp8n" id="cp8n"></div>';
 fm.insertBefore(host,fm.firstChild);
 host.querySelector('#cp8face').onclick=()=>{faceMode=!faceMode;frame()};
 build();
}
function build(){
 Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]).then(async ([T,G])=>{
  THREE=T;
  const w=host.clientWidth||300,h=host.clientHeight||300;
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.setSize(w,h);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const scene=new THREE.Scene();
  const cam=new THREE.PerspectiveCamera(34,w/h,.03,40);
  scene.add(new THREE.HemisphereLight(0xdce9ff,0x26303c,1.25));
  const key=new THREE.DirectionalLight(0xfff0d6,2.3);key.position.set(1.8,3.0,2.4);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0015;scene.add(key);
  const rim=new THREE.DirectionalLight(0x9fc4ff,.9);rim.position.set(-2.4,2.0,-2.0);scene.add(rim);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(1.4,48),new THREE.MeshStandardMaterial({color:0x0e1a26,roughness:.95}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const g=await new Promise((res,rej)=>new G.GLTFLoader().load('assets/p/player_lo.gltf',res,undefined,rej));
  const holder=new THREE.Group();holder.add(g.scene);scene.add(holder);
  holder.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(holder);
  const h0=Math.max(.2,box.max.y-box.min.y),yMin=box.min.y;
  // relaxed stance from the T-pose bind: arms down at the sides, slight elbow bend
  const bone=(re)=>{let o=null;g.scene.traverse(n=>{if(n.isBone&&!o&&re.test(n.name))o=n});return o};
  const rot=(b,axis,ang)=>{if(b)b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,ang))};
  const Z=new THREE.Vector3(0,0,1),XA=new THREE.Vector3(1,0,0);
  const LA=bone(/LeftArm_/),RA=bone(/RightArm_/),LF=bone(/LeftForeArm_/),RF=bone(/RightForeArm_/);
  rot(LA,Z,-1.15);rot(RA,Z,1.15);rot(LA,XA,.25);rot(RA,XA,.25);
  rot(LF,Z,-.20);rot(RF,Z,.20);
  g.scene.updateMatrixWorld(true);
  const parts={};const order=['body','lash','hair','shirt','shoes','shorts','socks'];let mi=0;
  g.scene.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;n.material=n.material.clone();
   const nm=n.name||'';const byName=/Object_8$/.test(nm)?'body':/Object_10$/.test(nm)?'lash':/Object_12$/.test(nm)?'hair':/Object_14$/.test(nm)?'shirt':/Object_16$/.test(nm)?'shoes':/Object_18$/.test(nm)?'shorts':/Object_20$/.test(nm)?'socks':'';
   parts[byName||order[mi]||('m'+mi)]=n;mi++});
  const head=bone(/Head_29|Head_\d+/);let headY0=1.1;
  if(head){const p=new THREE.Vector3();head.getWorldPosition(p);headY0=p.y}
  R={renderer,scene,cam,holder,h0,yMin,parts,headY0,gscene:g.scene,sway:[]};
  ['Spine_01','Spine_02','Neck'].forEach(k=>{const b=bone(new RegExp(k+'_'));if(b)R.sway.push({b,q:b.quaternion.clone()})});
  tint();
  const cv=renderer.domElement;
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,r:holder.rotation.y};spinT=4;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!drag)return;holder.rotation.y=drag.r+(e.clientX-drag.x)*0.012});
  cv.addEventListener('pointerup',()=>{drag=null});cv.addEventListener('pointercancel',()=>{drag=null});
  let last=performance.now();
  function loop(){raf=requestAnimationFrame(loop);const now=performance.now();const dt=Math.min(.05,(now-last)/1000);last=now;
   spinT=Math.max(0,spinT-dt);
   if(!drag&&spinT<=0&&!faceMode)holder.rotation.y+=dt*.22;
   const t=now/1000;
   for(const s of R.sway){s.b.quaternion.copy(s.q);s.b.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.012*Math.sin(t*1.1),0,.008*Math.sin(t*.7),'XYZ')))}
   renderer.render(scene,cam)}
  loop();
  const ld=host.querySelector('#cp8ld');if(ld)ld.remove();
  const resize=()=>{if(!R||!host||!document.body.contains(host)){removeEventListener('resize',resize);return}
   const w2=host.clientWidth||300,h2=host.clientHeight||300;R.renderer.setSize(w2,h2);R.cam.aspect=w2/h2;frame()};
  addEventListener('resize',resize);
 }).catch(e=>{window.__cp8Err=String(e&&e.message||e);const d=host&&host.querySelector('#cp8ld');if(d)d.textContent='تعذّر تحميل المجسم'});
}
function tint(){
 if(!R)return;
 try{
  const a=av();
  const s=(a.h||1)/(R.h0||1)*1.0; // avatar h is a 0.85-1.15 multiplier on a 1.80 m base
  const sc=(1.80*(a.h||1))/(R.h0||1);
  const bw=1+(((a.b||1)-1)*0.55);
  R.holder.scale.set(sc*bw,sc,sc*bw);
  R.holder.position.y=-(R.yMin||0)*sc;
  if(R.parts.body)R.parts.body.material.color.copy(new THREE.Color(a.skin||'#ffffff'));
  const hc=new THREE.Color(a.hair||'#ffffff');
  if(R.parts.hair)R.parts.hair.material.color.copy(hc);
  if(R.parts.lash)R.parts.lash.material.color.copy(new THREE.Color(a.brow||a.hair||'#2a1a10'));
  if(R.parts.hair)R.parts.hair.visible=(a.style!==2);
  frame();
 }catch(e){window.__cp8Err=String(e&&e.message||e)}
}
function frame(){
 if(!R)return;
 const a=av();const hh=1.80*(a.h||1);
 if(faceMode){R.cam.fov=32;const sc2=hh/(R.h0||1);const fy=(R.headY0-(R.yMin||0))*sc2;
  R.cam.position.set(hh*0.05,fy+0.03,hh*0.46);R.cam.lookAt(0,fy-0.02,0)}
 else{R.cam.fov=34;const d=(hh*0.62)/Math.tan((R.cam.fov*Math.PI/180)/2);R.cam.position.set(d*0.16,hh*0.55,d*0.98);R.cam.lookAt(0,hh*0.50,0)}
 R.cam.updateProjectionMatrix();
 const n=host&&host.querySelector('#cp8n');
 if(n){const sk=SKIN[skinIdx()]||SKIN[0],hr=HAIR[hairIdx()]||HAIR[0];n.textContent='البشرة: '+sk[1]+' • الشعر: '+hr[1]}
}
function extra(){
 if(document.getElementById('cp8extra'))return;
 const go=document.getElementById('go');if(!go||!go.parentNode)return;
 const d=document.createElement('div');d.id='cp8extra';d.className='cp8box';
 d.innerHTML='<h4>🧠 شخصية اللاعب</h4><div class="c8cnt" id="cp8cnt"></div>'+TR.map(([k,n,s])=>'<div class="c8t" data-t="'+k+'"><div><b>'+n+'</b><small>'+s+'</small></div></div>').join('')+
  '<h4 style="margin-top:10px">⚽ أسلوب اللعب</h4>'+STY.map(([k,n])=>'<div class="c8t" data-s="'+k+'"><div><b>'+n+'</b></div></div>').join('')+
  '<h4 style="margin-top:10px">🏠 الخلفية</h4>'+BGS.map(([k,n])=>'<div class="c8t" data-b="'+k+'"><div><b>'+n+'</b></div></div>').join('');
  go.parentNode.insertBefore(d,go);
  d.addEventListener('click',e=>{
   const br=e.target.closest('[data-brow]');
   if(br){try{const A=window.AVATAR;A.brow=br.dataset.brow;localStorage.setItem(window.AVK||'legend_av',JSON.stringify(A))}catch(_){}tint();paint();return}
   const t=e.target.closest('[data-t]');
   if(t){const k=t.dataset.t,i=X.traits.indexOf(k);if(i>=0)X.traits.splice(i,1);else{if(X.traits.length>=MAXT){try{toast('اختار '+MAXT+' صفات بس')}catch(_){};return}X.traits.push(k)}paint();saveX();return}
   const s=e.target.closest('[data-s]');if(s){X.style=s.dataset.s;paint();saveX();return}
   const b=e.target.closest('[data-b]');if(b){X.bg=b.dataset.b;paint();saveX();return}
  });
  paint();
}
function paint(){
 const d=document.getElementById('cp8extra');if(!d)return;
 d.querySelectorAll('[data-t]').forEach(e=>e.classList.toggle('on',X.traits.includes(e.dataset.t)));
 d.querySelectorAll('[data-s]').forEach(e=>e.classList.toggle('on',X.style===e.dataset.s));
 d.querySelectorAll('[data-b]').forEach(e=>e.classList.toggle('on',X.bg===e.dataset.b));
 const bw=document.getElementById('cp8brow');if(bw){const cur=(av().brow||'#2a1a10');bw.querySelectorAll('[data-brow]').forEach(x=>x.classList.toggle('on',x.dataset.brow===cur))}
 const c=document.getElementById('cp8cnt');if(c)c.textContent='اختار من 1 لـ 3 صفات ('+X.traits.length+'/'+MAXT+') — بتفتح كلام مختلف في التفاوض والمؤتمر';
}
function saveX(){try{localStorage.setItem('legend_cpx',JSON.stringify(X))}catch(e){}}
function loadX(){try{const v=JSON.parse(localStorage.getItem('legend_cpx')||'null');if(v&&typeof v==='object'){if(Array.isArray(v.traits))X.traits=v.traits.slice(0,MAXT);if(v.style)X.style=v.style;if(v.bg)X.bg=v.bg}}catch(e){}}

/* react to the existing appearance controls in ui3's form */
document.addEventListener('click',e=>{if(e.target.closest('#cksk,#ckhr,#ckst'))setTimeout(tint,60)},true);
document.addEventListener('input',e=>{if(e.target.id==='ckh'||e.target.id==='ckb')tint()},true);
/* apply the collected choices once the career exists */
let applied=false;
function applyToSave(){
 try{
  if(applied||typeof S==='undefined'||!S||!S.clubs)return;
  if(S.traits===undefined&&X.traits.length){S.traits=X.traits.slice();applied=true}
  if(S.style===undefined)S.style=X.style;
  if(S.bg===undefined)S.bg=X.bg;
  if(S.look===undefined){const a=av();S.look={skin:a.skin,hair:a.hair,style:a.style,h:a.h,b:a.b}}
  if(applied&&typeof save==='function')save();
 }catch(e){}
}
setInterval(()=>{try{
 const onForm=!!document.getElementById('nm');
 if(onForm){stage();extra()}
 else if(document.getElementById('cp8stage')){if(raf)cancelAnimationFrame(raf);raf=null;R=null}
 applyToSave();
}catch(e){}},900);
loadX();
window.__cp8={X,tint,frame,open:()=>{stage();extra()}};
})();
