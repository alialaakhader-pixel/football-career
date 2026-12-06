/* ui8: Create Player — live 3D preview of the real rigged player model, appearance, personality traits, play style, background.
   Every new save field is optional and guarded so old saves keep working. */
(function(){
const css=document.createElement('style');css.textContent=`
#cp8{position:fixed;inset:0;z-index:100090;background:#07101a;color:#fff;direction:rtl;font-family:inherit;display:flex;flex-direction:column;overflow:hidden}
#cp8.land8{display:grid;grid-template-columns:1fr 46%;grid-template-rows:auto 1fr}
#cp8 .c8top{display:flex;align-items:center;gap:10px;padding:9px 12px;background:#0c1725;border-bottom:1px solid #1d2c3f;font-size:12px;flex:0 0 auto}
#cp8.land8 .c8top{grid-column:1/3;grid-row:1}
#cp8 .c8top b{font-size:15px;color:#ffd23f}
#cp8 .c8x{margin-inline-start:auto;background:#16233a;border:1px solid #2c3d70;color:#fff;border-radius:9px;padding:6px 12px;font-family:inherit;font-size:13px}
#cp8 .c8stage{position:relative;flex:1 1 auto;min-height:34%;background:radial-gradient(ellipse at 50% 28%,#1d3a5c,#070d16 78%);overflow:hidden}
#cp8.land8 .c8stage{grid-column:1;grid-row:2;min-height:0}
#cp8 .c8stage canvas{display:block;width:100%;height:100%;touch-action:none}
#cp8 .c8ld{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#9fe0b4;font-size:14px;text-align:center;padding:20px;background:#07101a}
#cp8 .c8face{position:absolute;top:8px;inset-inline-start:8px;background:#0b1626cc;border:1px solid #ffffff2e;color:#fff;border-radius:9px;padding:6px 10px;font-family:inherit;font-size:12px}
#cp8 .c8nm{position:absolute;bottom:8px;inset-inline-end:12px;text-align:end;pointer-events:none}
#cp8 .c8nm b{font-weight:800;font-size:15px;text-shadow:0 2px 8px #000}
#cp8 .c8nm small{display:block;font-weight:400;font-size:11px;opacity:.82;text-shadow:0 2px 6px #000}
#cp8 .c8panel{flex:0 0 auto;max-height:54%;overflow:auto;background:#0b1522;border-top:1px solid #1d2c3f;padding:8px 12px 16px;-webkit-overflow-scrolling:touch}
#cp8.land8 .c8panel{grid-column:2;grid-row:2;max-height:none;height:auto;border-top:0;border-inline-start:1px solid #1d2c3f}
#cp8 .tabs8{display:flex;gap:6px;position:sticky;top:0;background:#0b1522;padding:4px 0 8px;z-index:2}
#cp8 .tabs8 button{flex:1;background:#12203a;border:1px solid #22345a;color:#cfe0f5;border-radius:10px;padding:7px 2px;font-family:inherit;font-size:11.5px}
#cp8 .tabs8 button.on{background:linear-gradient(160deg,#ffe36a,#ff9a1f);color:#20180a;font-weight:800;border-color:#ffd23f}
#cp8 .row8{margin:10px 0}
#cp8 label.l8{display:block;font-size:12px;color:#9fb4cc;margin-bottom:5px}
#cp8 input[type=text]{width:100%;background:#0e1c2e;border:1px solid #22345a;color:#fff;border-radius:10px;padding:10px;font-family:inherit;font-size:14px}
#cp8 .chips8{display:flex;flex-wrap:wrap;gap:6px}
#cp8 .c8{background:#101f33;border:1px solid #22345a;color:#cfe0f5;border-radius:999px;padding:7px 11px;font-family:inherit;font-size:12.5px}
#cp8 .c8.on{background:#1f8b4c;border-color:#38d56f;color:#fff;font-weight:700}
#cp8 .sws{display:flex;gap:8px;flex-wrap:wrap}
#cp8 .sw{width:40px;height:40px;border-radius:50%;border:2px solid #ffffff33;padding:0;font-size:10px}
#cp8 .sw.on{border-color:#ffd23f;box-shadow:0 0 0 3px #ffd23f44}
#cp8 .rng{width:100%;accent-color:#38d56f}
#cp8 .val8{color:#ffd23f;font-weight:800}
#cp8 .tr8{display:flex;gap:9px;align-items:flex-start;background:#101f33;border:1px solid #22345a;border-radius:12px;padding:9px 11px;margin:6px 0;cursor:pointer}
#cp8 .tr8.on{border-color:#38d56f;background:#12281c}
#cp8 .tr8 b{font-size:13.5px}
#cp8 .tr8 small{display:block;color:#93a8bf;font-size:11.5px;line-height:1.5}
#cp8 .cnt8{font-size:12px;color:#9fb4cc;margin-bottom:4px}
#cp8 .go8{width:100%;margin-top:12px;background:linear-gradient(160deg,#3ee07a,#12934a);border:0;color:#04150b;font-weight:800;font-size:16px;padding:14px;border-radius:14px;font-family:inherit}
#cp8 .go8:disabled{opacity:.45}
#cp8 .hint8{font-size:11px;color:#7e93ab;text-align:center;margin-top:6px}
`;
document.head.appendChild(css);
function esc(s){return String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]))}
function vsize(){try{return window.__viewSize?window.__viewSize():{w:innerWidth,h:innerHeight}}catch(e){return{w:innerWidth,h:innerHeight}}}
function toast8(t){try{if(typeof toast==='function')toast(t)}catch(e){}}

const SKIN=[['#ffffff','طبيعي'],['#f3dcc6','فاتح'],['#e5bd97','قمحي'],['#cf9a68','زيتوني'],['#ad7245','أسمر'],['#82502e','داكن']];
const HAIR=[['#ffffff','طبيعي'],['#d8b073','أشقر'],['#9a6437','بني'],['#3a2a1c','أسود'],['#8a8a8a','رمادي']];
const TR=[
 ['conf','واثق','بتتكلم بثقة وبتحب تثبت نفسك'],
 ['hum','متواضع','بتنسب النجاح للفريق مش لنفسك'],
 ['hot','حاد المزاج','بتنفعل بسرعة وبترد بصراحة على طول'],
 ['lead','قيادي','بتاخد المسؤولية وبتوجّه زمايلك'],
 ['media','إعلامي','بتحب الأضواء والكاميرا ومبتخافش من الأسئلة'],
 ['calm','هادي','بتفكر قبل ما ترد ومش بتتسرّع'],
 ['amb','طموح','بتطلب دايمًا أكتر ومبتقنعش بالقليل']
];
const STY=[['striker','مهاجم جوه المنطقة','عايش على الأهداف والكرات البينية'],['winger','جناح سريع','على الطرف، سرعة ومراوغة'],['playmaker','صانع ألعاب','بتمرر وبتصنع وبتمسك الكرة'],['box','وسط دفاعي','بتقطع وتبني من ورا']];
const BGS=[['academy','أكاديمية الناشئين','انطلقت من أكاديمية منظمة واتعلمت الأساسيات'],['street','شوارع الحي','لعبت في الحواري، قوة ومرواغة أكتر'],['family','عيلة رياضية','حد من عيلتك كان لاعب وربّاك على الكورة'],['abroad','احتراف مبكر','سافرت صغير واتعلمت الانضباط']];
const MAXT=3;
let R=null,raf=null,root=null,cur='id',faceMode=false,spin=0,spinT=0,drag=null;
const D={name:'',nick:'',age:16,nat:'',pos:'ST',foot:'R',style:'striker',skin:0,hair:0,h:178,wt:72,traits:[],bg:'academy'};

function blank(){return !D.name.trim()}

function stageHTML(){
 return '<div class="c8top"><b>إنشاء اللاعب</b><span style="opacity:.75">مجسم حقيقي بيتغير مع كل اختيار</span><button class="c8x" id="c8close">رجوع</button></div>'+
 '<div class="c8stage"><div class="c8ld" id="c8ld">جاري تحميل مجسم اللاعب...</div><button class="c8face" id="c8face">👁 وجه</button><div class="c8nm"><b id="c8nb"></b><small id="c8sb"></small></div></div>'+
 '<div class="c8panel"><div class="tabs8">'+[['id','الهوية'],['play','اللعب'],['look','المظهر'],['tr','الشخصية'],['bg','الخلفية']].map(([k,n])=>'<button data-t="'+k+'"'+(cur===k?' class="on"':'')+'>'+n+'</button>').join('')+'</div><div id="c8body"></div><button class="go8" id="c8go">ابدأ المسيرة ▶</button><div class="hint8">كل اللي تختاره هنا بيظهر في المشاهد والتفاوض والمؤتمر الصحفي</div></div>';
}

function panel(){
 const b=root&&root.querySelector('#c8body');if(!b)return;
 if(cur==='id'){
  b.innerHTML='<div class="row8"><label class="l8">اسم اللاعب</label><input type="text" id="i8nm" maxlength="18" placeholder="اكتب اسمك" value="'+esc(D.name)+'"></div>'+
   '<div class="row8"><label class="l8">اللقب (بيظهر في التعليق والمؤتمر)</label><input type="text" id="i8nk" maxlength="16" placeholder="مثال: الفهد" value="'+esc(D.nick)+'"></div>'+
   '<div class="row8"><label class="l8">السن عند البداية</label><div class="chips8">'+[16,17,18].map(a=>'<button class="c8'+(D.age===a?' on':'')+'" data-age="'+a+'">'+a+' سنة</button>').join('')+'</div></div>'+
   '<div class="row8"><label class="l8">الجنسية</label><div class="chips8">'+NATS.map((n,i)=>'<button class="c8'+(D.nat===n?' on':'')+'" data-nat="'+i+'">'+n+'</button>').join('')+'</div></div>';
 }else if(cur==='play'){
  b.innerHTML='<div class="row8"><label class="l8">المركز</label><div class="chips8">'+Object.keys(POS).map(k=>'<button class="c8'+(D.pos===k?' on':'')+'" data-pos="'+k+'">'+POS[k].n+'</button>').join('')+'</div></div>'+
   '<div class="row8"><label class="l8">القدم المفضلة</label><div class="chips8"><button class="c8'+(D.foot==='R'?' on':'')+'" data-foot="R">يمين</button><button class="c8'+(D.foot==='L'?' on':'')+'" data-foot="L">شمال</button></div></div>'+
   '<div class="row8"><label class="l8">أسلوب اللعب</label>'+STY.map(([k,n,d])=>'<div class="tr8'+(D.style===k?' on':'')+'" data-style="'+k+'"><div><b>'+n+'</b><small>'+d+'</small></div></div>').join('')+'</div>';
 }else if(cur==='look'){
  b.innerHTML='<div class="row8"><label class="l8">لون البشرة</label><div class="sws">'+SKIN.map(([c,n],i)=>'<button class="sw'+(D.skin===i?' on':'')+'" data-skin="'+i+'" title="'+n+'" style="background:'+c+'"></button>').join('')+'</div></div>'+
   '<div class="row8"><label class="l8">لون الشعر</label><div class="sws">'+HAIR.map(([c,n],i)=>'<button class="sw'+(D.hair===i?' on':'')+'" data-hair="'+i+'" title="'+n+'" style="background:'+c+'"></button>').join('')+'</div></div>'+
   '<div class="row8"><label class="l8">الطول <span class="val8" id="v8h">'+D.h+' سم</span></label><input class="rng" type="range" id="r8h" min="165" max="200" step="1" value="'+D.h+'"></div>'+
   '<div class="row8"><label class="l8">الوزن <span class="val8" id="v8w">'+D.wt+' كجم</span></label><input class="rng" type="range" id="r8w" min="60" max="95" step="1" value="'+D.wt+'"></div>';
 }else if(cur==='tr'){
  b.innerHTML='<div class="cnt8">اختار من 1 لـ 3 صفات — الصفات بتفتح كلام مختلف في التفاوض والمؤتمر ('+D.traits.length+'/'+MAXT+')</div>'+
   TR.map(([k,n,d])=>'<div class="tr8'+(D.traits.includes(k)?' on':'')+'" data-tr="'+k+'"><div><b>'+n+'</b><small>'+d+'</small></div></div>').join('');
 }else{
  b.innerHTML=BGS.map(([k,n,d])=>'<div class="tr8'+(D.bg===k?' on':'')+'" data-bg="'+k+'"><div><b>'+n+'</b><small>'+d+'</small></div></div>').join('');
 }
 const go=root.querySelector('#c8go');if(go)go.disabled=blank();
 syncName();
}

function syncName(){
 const nb=root&&root.querySelector('#c8nb'),sb=root&&root.querySelector('#c8sb');
 if(nb)nb.textContent=D.name.trim()||'لاعبك';
 if(sb)sb.textContent=(POS[D.pos]?POS[D.pos].n:'')+' • '+D.age+' سنة • '+D.h+' سم • '+D.wt+' كجم'+(D.traits.length?' • '+D.traits.map(k=>{const t=TR.find(x=>x[0]===k);return t?t[1]:''}).join(' / '):'');
}

function wire(){
 const P=root.querySelector('.c8panel');
 P.addEventListener('click',e=>{
  const t=e.target.closest('[data-t]');if(t){cur=t.dataset.t;root.querySelectorAll('.tabs8 button').forEach(x=>x.classList.toggle('on',x.dataset.t===cur));panel();return}
  const a=e.target.closest('[data-age]');if(a){D.age=+a.dataset.age;panel();return}
  const n=e.target.closest('[data-nat]');if(n){D.nat=NATS[+n.dataset.nat];panel();return}
  const p=e.target.closest('[data-pos]');if(p){D.pos=p.dataset.pos;panel();return}
  const f=e.target.closest('[data-foot]');if(f){D.foot=f.dataset.foot;panel();return}
  const s=e.target.closest('[data-style]');if(s){D.style=s.dataset.style;panel();return}
  const sk=e.target.closest('[data-skin]');if(sk){D.skin=+sk.dataset.skin;panel();tint();return}
  const hr=e.target.closest('[data-hair]');if(hr){D.hair=+hr.dataset.hair;panel();tint();return}
  const tr=e.target.closest('[data-tr]');if(tr){const k=tr.dataset.tr;const i=D.traits.indexOf(k);
   if(i>=0)D.traits.splice(i,1);else{if(D.traits.length>=MAXT){toast8('تقدر تختار '+MAXT+' صفات بس');return}D.traits.push(k)}
   panel();return}
  const bg=e.target.closest('[data-bg]');if(bg){D.bg=bg.dataset.bg;panel();return}
 });
 P.addEventListener('input',e=>{
  if(e.target.id==='i8nm'){D.name=e.target.value;syncName();const g=root.querySelector('#c8go');if(g)g.disabled=blank();return}
  if(e.target.id==='i8nk'){D.nick=e.target.value;return}
  if(e.target.id==='r8h'){D.h=+e.target.value;const v=root.querySelector('#v8h');if(v)v.textContent=D.h+' سم';tint();syncName();return}
  if(e.target.id==='r8w'){D.wt=+e.target.value;const v=root.querySelector('#v8w');if(v)v.textContent=D.wt+' كجم';tint();syncName();return}
 });
 root.querySelector('#c8close').onclick=close;
 root.querySelector('#c8face').onclick=()=>{faceMode=!faceMode;frame()};
 root.querySelector('#c8go').onclick=finish;
}

function layout(){
 if(!root)return;const V=vsize();root.classList.toggle('land8',V.w>V.h);
 if(R&&R.renderer){
  const st=root.querySelector('.c8stage');
  const w=Math.max(80,st?st.clientWidth:V.w), h=Math.max(80,st?st.clientHeight:V.h*0.46);
  R.renderer.setSize(w,h);
  if(R.cam){R.cam.aspect=w/h}
 }
 frame();
}

function tint(){
 if(!R)return;
 try{
  const sk=new THREE.Color(SKIN[D.skin][0]),hr=new THREE.Color(HAIR[D.hair][0]);
  if(R.body)R.body.material.color.copy(sk);
  if(R.hair)R.hair.material.color.copy(hr);
  if(R.lash)R.lash.material.color.copy(hr);
  const s=(D.h/100)/(R.h0||1.78);
  const bw=1+((D.wt-72)/72)*0.16;
  R.holder.scale.set(s*bw,s,s*bw);
  R.holder.position.y=-(R.yMin||0)*s;
  frame();
 }catch(e){window.__cp8Err=String(e&&e.message||e)}
}

function frame(){
 if(!R)return;
 const h=D.h/100,asp=(R.renderer&&R.cam)?R.cam.aspect:1;
 R.cam.aspect=asp;
 if(faceMode){R.cam.fov=30;R.cam.position.set(h*0.06,h*0.94,h*0.34);R.cam.lookAt(0,h*0.93,0)}
 else{R.cam.fov=34;const d=(h*0.60)/Math.tan((R.cam.fov*Math.PI/180)/2);R.cam.position.set(d*0.30,h*0.56,d*0.95);R.cam.lookAt(0,h*0.52,0)}
 R.cam.updateProjectionMatrix();
}

function build(){
 const ld=root.querySelector('#c8ld');
 Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]).then(async ([THREE,G])=>{
  window.THREE=window.THREE||THREE;
  const V=vsize();
  const W=V.w>V.h?V.w*0.54:V.w, H=V.w>V.h?V.h:Math.max(160,V.h*0.46);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.setSize(W,H);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  root.querySelector('.c8stage').appendChild(renderer.domElement);
  const scene=new THREE.Scene();
  const cam=new THREE.PerspectiveCamera(34,W/H,.05,60);
  scene.add(new THREE.HemisphereLight(0xdce9ff,0x24303c,1.15));
  const key=new THREE.DirectionalLight(0xfff0d6,2.2);key.position.set(2.0,3.2,2.2);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0012;scene.add(key);
  const rim=new THREE.DirectionalLight(0x9fc4ff,.85);rim.position.set(-2.6,2.2,-2.2);scene.add(rim);
  const fill=new THREE.DirectionalLight(0xffe6c4,.45);fill.position.set(-1.6,1.2,2.6);scene.add(fill);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(1.5,64),new THREE.MeshStandardMaterial({color:0x101d2b,roughness:.92,metalness:.02}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.02,1.06,64),new THREE.MeshBasicMaterial({color:0x2f6a4a,transparent:true,opacity:.55}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.002;scene.add(ring);
  const g=await new Promise((res,rej)=>new G.GLTFLoader().load('assets/p/player_lo.gltf',res,undefined,rej));
  const holder=new THREE.Group();holder.add(g.scene);scene.add(holder);
  holder.updateMatrixWorld(true);
  let box=new THREE.Box3().setFromObject(holder);let sz=box.getSize(new THREE.Vector3());
  if(sz.y<sz.z*1.2){holder.rotation.x=-Math.PI/2;holder.updateMatrixWorld(true);box=new THREE.Box3().setFromObject(holder);sz=box.getSize(new THREE.Vector3())}
  const h0=Math.max(.2,box.max.y-box.min.y);const yMin=box.min.y;
  const parts={};const order=['body','lash','hair','shirt','shoes','shorts','socks'];let mi=0;
  g.scene.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;n.receiveShadow=false;
   n.material=n.material.clone();
   const nm=n.name||'';
   const byName=/Object_8$/.test(nm)?'body':/Object_10$/.test(nm)?'lash':/Object_12$/.test(nm)?'hair':/Object_14$/.test(nm)?'shirt':/Object_16$/.test(nm)?'shoes':/Object_18$/.test(nm)?'shorts':/Object_20$/.test(nm)?'socks':'';
   const tag=byName||order[mi]||('m'+mi);
   parts[tag]=n;mi++;});
  window.__cp8Parts=Object.keys(parts);
  R={renderer,scene,cam,holder,h0,yMin,parts,body:parts.body,hair:parts.hair,lash:parts.lash,mix:null};
  if(g.animations&&g.animations.length){
   try{const c0=g.animations[0];const c1=new THREE.AnimationClip(c0.name,c0.duration,c0.tracks.filter(t=>/quaternion$/.test(t.name)));
    R.mix=new THREE.AnimationMixer(g.scene);R.mix.clipAction(c1).play()}catch(e){}
  }
  tint();
  const cv=renderer.domElement;
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,r:holder.rotation.y};spinT=3;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!drag)return;holder.rotation.y=drag.r+(e.clientX-drag.x)*0.012});
  cv.addEventListener('pointerup',()=>{drag=null});
  cv.addEventListener('pointercancel',()=>{drag=null});
  let last=performance.now();
  function loop(){raf=requestAnimationFrame(loop);const now=performance.now();const dt=Math.min(.05,(now-last)/1000);last=now;
   if(R.mix)R.mix.update(dt);
   spinT=Math.max(0,spinT-dt);
   if(!drag&&spinT<=0&&!faceMode)holder.rotation.y+=dt*0.22;
   renderer.render(scene,cam)}
  loop();
  addEventListener('resize',layout);
  if(ld)ld.remove();
 }).catch(e=>{window.__cp8Err=String(e&&e.message||e);const d=root.querySelector('#c8ld');if(d)d.innerHTML='تعذّر تحميل المجسم<br><small style="opacity:.7">تقدر تختار كل حاجة وتكمل عادي</small>'});
}

function close(){
 if(raf)cancelAnimationFrame(raf);raf=null;
 try{if(R&&R.renderer){R.renderer.dispose();R.renderer.forceContextLoss&&R.renderer.forceContextLoss()}}catch(e){}
 R=null;faceMode=false;spinT=0;
 if(root){root.remove();root=null}
 try{if(typeof render==='function')render()}catch(e){}
}

function finish(){
 if(blank()){toast8('اكتب اسم اللاعب أولاً');cur='id';panel();return}
 const nm=D.name.trim();
 try{
  if(typeof newCareer!=='function')throw new Error('no newCareer');
  newCareer(nm,D.pos,D.nat||NATS[0]);
  S.name=nm;
  if(D.nick.trim())S.nick=D.nick.trim();
  S.age=D.age||16;
  S.foot=D.foot;
  S.style=D.style;
  S.bg=D.bg;
  S.look={skin:D.skin,hair:D.hair,h:D.h,wt:D.wt};
  S.traits=D.traits.slice(0,MAXT);
  // play style + background give a small, honest starting edge
  const add=(k,v)=>{if(S.a&&typeof S.a[k]==='number')S.a[k]=Math.min(99,S.a[k]+v)};
  if(D.style==='winger'){add('pace',3);add('drib',2)}
  if(D.style==='striker'){add('shoot',3);add('phys',1)}
  if(D.style==='playmaker'){add('pass',3);add('drib',1)}
  if(D.style==='box'){add('def',3);add('phys',2)}
  if(D.bg==='street'){add('drib',2);add('phys',2)}
  if(D.bg==='academy'){add('pass',2);add('def',2)}
  if(D.bg==='family'){add('shoot',2);add('pace',1)}
  if(D.bg==='abroad'){add('pace',2);add('pass',1)}
  if(typeof save==='function')save();
  close();
  try{toast8('بالتوفيق يا '+nm+' ⚽')}catch(e){}
 }catch(e){window.__cp8Err=String(e&&e.message||e);toast8('حصل خطأ، حاول تاني')}
}

function open(){
 if(root)return;
 const V=vsize();
 root=document.createElement('div');root.id='cp8';
 if(V.w>V.h)root.className='land8';
 root.innerHTML=stageHTML();
 document.body.appendChild(root);
 D.nat=D.nat||NATS[0];
 wire();panel();build();
}
window.openCreate=open;
window.CP8={open,close,D,traits:()=>TR};
// expose the look so scenes can dress the same character
window.__playerLook=()=>{try{return (S&&S.look)||{skin:0,hair:0,h:178,wt:72}}catch(e){return{skin:0,hair:0,h:178,wt:72}}};
})();
