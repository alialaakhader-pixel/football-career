import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

(() => {
  'use strict';
  const STORE='el6_life_v1';
  const saved=(()=>{try{return JSON.parse(localStorage.getItem(STORE))||{}}catch(_){return {}}})();
  /* v11: numeric fields were only Math.max-guarded — a corrupt/imported save
     ("xp":"abc") made xp/popularity NaN permanently and poisoned level/save.
     Finite-or-default for everything, done[] deduped to real mission ids. */
  const _num=(v,d)=>{v=+v;return Number.isFinite(v)?v:d};
  /* v12: حراسة أنواع — indexOf/includes على قيمة غير مصفوفة (حفظ مستورد/معدّل
     أثناء اللعب) كان يرمي TypeError عند الحركة/الرسم ويجمّد الحلقة. */
  const _has=(arr,v)=>Array.isArray(arr)&&arr.indexOf(v)>=0;
  const _sv=(saved&&typeof saved==='object'&&!Array.isArray(saved))?saved:{};
  const state={xp:Math.max(0,_num(_sv.xp,0)),level:Math.max(1,Math.floor(_num(_sv.level,1))),
    done:Array.isArray(_sv.done)?[...new Set(_sv.done.filter(x=>['park','pitch','cafe','coach'].includes(x)))]:[],
    cash:Math.max(0,_num(_sv.cash,250)),popularity:Math.max(0,Math.min(1000,_num(_sv.popularity,0))),
    talked:Array.isArray(_sv.talked)?_sv.talked.filter(x=>typeof x==='string').slice(-60):[],
    photoFans:(_sv.photoFans&&typeof _sv.photoFans==='object'&&!Array.isArray(_sv.photoFans))
      ?Object.fromEntries(Object.entries(_sv.photoFans).filter(([,v])=>Number.isFinite(+v)).slice(-60)):{},
    lastRest:_num(_sv.lastRest,0),lastMeal:_num(_sv.lastMeal,0),
    lastBonus:typeof _sv.lastBonus==='string'?_sv.lastBonus:'',
    trainingShots:Math.max(0,Math.floor(_num(_sv.trainingShots,0))),
    trainingGoals:Math.max(0,Math.floor(_num(_sv.trainingGoals,0))),
    trainingStreak:Math.max(0,Math.floor(_num(_sv.trainingStreak,0))),
    target:['left','center','right'].includes(_sv.target)?_sv.target:'center',
    missionDay:typeof _sv.missionDay==='string'?_sv.missionDay:'',
    homeRested:Math.max(0,Math.floor(_num(_sv.homeRested,0))),
    homeMeals:Math.max(0,Math.floor(_num(_sv.homeMeals,0))),
    fitness:Math.max(0,Math.min(100,_num(_sv.fitness,50))),
    morale:Math.max(0,Math.min(100,_num(_sv.morale,60))),
    followers:Math.max(0,_num(_sv.followers,1200)),form:Math.max(0,Math.min(100,_num(_sv.form,50))),fanTrust:Math.max(0,Math.min(100,_num(_sv.fanTrust,50))),
    club:(_sv.club&&typeof _sv.club==='object'&&!Array.isArray(_sv.club))
      ?Object.fromEntries(Object.entries(_sv.club).filter(([,v])=>Number.isFinite(+v))) :{}};
  /* v13: طابع زمني من المستقبل (ساعة الجهاز اتغيّرت/حفظ مستورد) كان يقفل
     النوم والأكل والصور ومرافق النادي لأسابيع. أي وقت بعد الآن بدقيقة = صفر.
     والمستوى يُعاد حسابه من XP بدل تصديق رقم محفوظ أكبر من الحقيقة. */
  {const _now=Date.now(),_future=v=>v>_now+60000?0:v;
   state.lastRest=_future(state.lastRest);state.lastMeal=_future(state.lastMeal);
   for(const k in state.photoFans)state.photoFans[k]=_future(+state.photoFans[k]||0);
   for(const k in state.club)state.club[k]=_future(+state.club[k]||0);
   state.cash=Math.min(999999999,state.cash);state.xp=Math.min(999999999,state.xp);
   state.level=Math.max(1,Math.floor(state.xp/250)+1);}
  window.__EL6_LIFE_STATE=state; /* v15: ربط مصدر الحقيقة (فلوس/لياقة/شهرة/XP من S) */
  const missions=[
    {id:'park',name:'زيارة الحديقة',desc:'امشِ إلى الحديقة العامة وخذ استراحة',reward:120,x:-30,z:-34,color:0x63e68c,icon:'🌳',fame:5},
    {id:'pitch',name:'تدريب إضافي',desc:'اذهب إلى ملعب التدريب',reward:180,x:31,z:8,color:0xffd35b,icon:'⚽',fame:12},
    {id:'cafe',name:'استراحة اللاعب',desc:'قابل صديقك عند المقهى',reward:100,x:-11.5,z:9,color:0xff9b58,icon:'☕',fame:8},
    {id:'coach',name:'موعد مع المدرب',desc:'قابل المدرب بجوار النادي',reward:220,x:14.8,z:42,color:0x67c9ff,icon:'🧢',fame:18}
  ];
  const style=document.createElement('style');
  style.textContent=`
  #el6LifeBtn{position:fixed;z-index:9998;left:12px;right:auto;bottom:calc(36px + env(safe-area-inset-bottom,0px));border:2px solid #35c4ff;border-radius:13px;padding:10px 13px;background:linear-gradient(135deg,#0d3a6e,#07111f);color:#bfe9ff;font-weight:900;font:900 13px system-ui,Tahoma,sans-serif;box-shadow:0 8px 28px #000b;min-height:44px;max-width:48vw;touch-action:manipulation}#el6LifeBtn:active{transform:scale(.97)}
  /* زر «حياة اللاعب 2.0» (#el6lpBtn من career-life-plus) يُرصّ فوق زر العالم أسفل اليسار،
     حتى لا يغطي أيٌّ منهما زر «ابدأ المباراة» في البطاقة الرئيسية يمينًا على التابلت والموبايل الأفقي */
  body #el6lpBtn{left:12px;right:auto;bottom:calc(88px + env(safe-area-inset-bottom,0px));max-width:48vw;padding:8px 11px;font-size:12.5px}
  #el6Life{position:fixed;inset:0;z-index:180;background:#07111c;color:#f4f7fb;display:none;font-family:system-ui,Tahoma,sans-serif;direction:rtl}
  #el6Life.open{display:block}#el6Life canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  /* v12: الفلوس كانت آخر عنصر في flex RTL فتقع يسارًا تحت زرّي «رجوع/منظور»
     وتختفي تحتهما. الـHUD يبدأ بعد الزرّين، والكاش ثابت لا ينكمش وفوق الكل. */
  #el6Hud{position:absolute;top:env(safe-area-inset-top,8px);right:10px;left:204px;display:flex;justify-content:space-between;gap:8px;pointer-events:none;z-index:5}
  #el6Cash{flex:0 0 auto;align-self:flex-start;font-size:17px;font-weight:1000;color:#ffe08a;border-color:#d6b45b;white-space:nowrap}
  @media(max-width:760px){#el6Hud{left:10px;top:calc(env(safe-area-inset-top,8px) + 56px)}}
  .el6Panel{background:#071321d9;border:1px solid #d6b45b66;border-radius:13px;padding:9px 12px;backdrop-filter:blur(8px);box-shadow:0 5px 20px #0008}
  #el6Mission{position:absolute;top:calc(env(safe-area-inset-top,8px) + 122px);right:10px;width:min(280px,68vw);font-size:13px;line-height:1.6;z-index:4}
  @media(max-width:760px){#el6Mission{top:calc(env(safe-area-inset-top,8px) + 178px)}}
  #el6Mission b{color:#ffe08a}#el6View{position:absolute;top:12px;left:78px;border:1px solid #d8bd78;background:#17263b;color:#ffe08a;border-radius:12px;padding:10px 12px;font-weight:900;z-index:4}\n  #el6Exit{position:absolute;top:12px;left:12px;border:1px solid #ffffff55;background:#17263b;color:white;border-radius:12px;padding:10px 13px;font-weight:800}
  /* v12: شبكة الأسهم داخل صفحة RTL كانت تعكس الأعمدة: زر ◀ يظهر يمينًا و▶ يسارًا.
     اتجاه التحكم فيزيائي دائمًا LTR مهما كانت لغة الواجهة. */
  #el6Controls{direction:ltr;position:absolute;left:14px;bottom:18px;display:grid;grid-template-columns:56px 56px 56px;grid-template-rows:56px 56px;gap:5px;touch-action:none}#el6Sprint{position:absolute;left:18px;bottom:146px;border:1px solid #ffe08a;background:#152b40e8;color:#ffe08a;border-radius:13px;padding:10px 14px;font-weight:900;touch-action:none}#el6Stamina{height:5px;width:116px;background:#24394c;border-radius:9px;overflow:hidden;margin-top:5px}#el6StaminaFill{height:100%;width:100%;background:linear-gradient(90deg,#48e29b,#c5e86b);border-radius:9px;transition:width .12s}#el6World{touch-action:none}
  #el6Controls button{border:1px solid #ffffff55;background:#0b1b2dcc;color:white;border-radius:15px;font-size:22px;font-weight:900;touch-action:none}
  #el6Controls [data-move=forward]{grid-column:2;grid-row:1}#el6Controls [data-move=left]{grid-column:1;grid-row:2}#el6Controls [data-move=back]{grid-column:2;grid-row:2}#el6Controls [data-move=right]{grid-column:3;grid-row:2}
  #el6Action{position:absolute;right:18px;bottom:30px;border:0;border-radius:50%;width:78px;height:78px;background:linear-gradient(145deg,#ffe58a,#c38b2b);color:#231807;font-weight:1000;font-size:13px;box-shadow:0 5px 0 #79541d}#el6Aim{direction:ltr;position:absolute;left:50%;transform:translateX(-50%);bottom:112px;display:flex;gap:6px;padding:6px;border:1px solid #d6b45b88;border-radius:14px;background:#071321e8;z-index:3}#el6Aim button{border:1px solid #ffffff35;border-radius:10px;background:#182b40;color:#e9f2fb;padding:9px 11px;font-weight:800;font-size:12px}#el6Aim button.active{background:#e8bd59;color:#211707;border-color:#ffe08a}#el6TrainingStats{margin-top:7px;color:#d9e7f1;font-size:12px}
  #el6Toast{position:absolute;pointer-events:none;left:50%;top:43%;transform:translate(-50%,-50%);background:#071321ed;border:1px solid #ffe08a;border-radius:15px;padding:16px 20px;text-align:center;display:none;max-width:85%;font-weight:800}
  #el6Toast.show{display:block}
  #el6Loading{position:absolute;inset:0;z-index:6;display:none;flex-direction:column;gap:10px;align-items:center;justify-content:center;background:radial-gradient(120% 90% at 50% 0%,#1d3d63,#0a1a2e 70%);color:#ffe08a;font-weight:900;font-size:17px;text-align:center;padding:20px}
  #el6Loading.show{display:flex}#el6Loading small{color:#b8c9d8;font-weight:700;font-size:13px}@media(min-width:850px){#el6Controls{left:30px;bottom:30px}#el6Mission{top:86px;width:300px}}
  `;
  document.head.appendChild(style);
  /* Keep the 3D world directly reachable on both web and Android. */
  const LIFE_ENTRY_ON=true;
  const launch=document.createElement('button');launch.id='el6LifeBtn';launch.textContent='🌆 افتح عالم حياة اللاعب 3D';launch.setAttribute('aria-label','فتح عالم حياة اللاعب ثلاثي الأبعاد');
  if(LIFE_ENTRY_ON)document.body.appendChild(launch);
  const root=document.createElement('section');root.id='el6Life';root.innerHTML=`
    <canvas id="el6World"></canvas>
    <div id="el6Hud"><div class="el6Panel"><b>EL6 • حياة اللاعب</b><div id="el6Stats">المستوى 1 • XP 0 • ⭐ شهرة 0</div><div id="el6Stamina"><div id="el6StaminaFill"></div></div><small id="el6EnergyLabel" style="color:#b8c9d8">الطاقة 100%</small></div><div class="el6Panel" id="el6Cash">💰 250</div></div>
    <div id="el6Mission" class="el6Panel"><b>مهمات يوم الإجازة</b><div id="el6MissionList"></div><div id="el6TrainingStats">تدريبات التسديد: 0 • أهداف: 0</div><div style="opacity:.75">اقترب من العلامة الذهبية أو الكرة ثم اضغط تفاعل</div></div>
    <button id="el6Exit">✕ رجوع</button><button id="el6View">👁 منظور أول</button>
    <div id="el6Controls"><button data-move="forward">▲</button><button data-move="left">◀</button><button data-move="back">▼</button><button data-move="right">▶</button></div><button id="el6Sprint">🏃 ركض</button>
    <div id="el6Aim"><button data-target="left">◀ يسار</button><button data-target="center">وسط</button><button data-target="right">يمين ▶</button></div><button id="el6Action">تفاعل</button><div id="el6Toast"></div><div id="el6Loading">🌆 جاري تجهيز حيّك…<small>بنحمّل شخصيتك والشارع — ثواني وتلعب</small></div>`;
  document.body.appendChild(root);
  const $=id=>document.getElementById(id),canvas=$('el6World');
  let renderer,scene,camera,player,clock,raf=0,active=false,near=null,nearDist=1e9,toastTimer=0,lifeAssets={},playerMixer=null,playerActions={},photoBusy=false,photoCount=0,phoneProp=null,phoneHand=null,phoneArm=null,armRest=null,firstPerson=false,fpHands=null,viewYaw=0,viewPitch=0,cameraYaw=0,cameraPitch=.42,lookPointer=null,obstacles=[],npcAgents=[],traffic=[],stamina=100,dayClock=.28,sunLight=null,hemiLight=null,practiceBall=null,ballFlight=null,lastShotAt=0,practiceGoals=[],practiceKeeper=null,sprintHeld=false,homeInside=false,homeMarker=null,homeRoof=null;
  const homeDoor={x:-36,z:61.5},homeBed={x:-38.2,z:52.4},homeTable={x:-33.4,z:56.7};
  /* مرافق نادي EL6 شرق نقطة المدرب: ثلاث نقاط تفاعل أمام واجهة المبنى (x=22).
     cool = فترة الانتظار بالثواني قبل تكرار النشاط نفسه (تُحفظ في state.club). */
  const clubPoints=[
    {id:'locker',name:'غرفة الملابس',icon:'👕',action:'👕 تجهيز في غرفة الملابس',x:20.3,z:34,color:0x35c4ff,cool:180,xp:20,life:{fitness:3,morale:8},msg:'تجهزت ولبست طقم المباراة'},
    {id:'gym',name:'الجيم',icon:'💪',action:'💪 تمرين في الجيم',x:20.3,z:40,color:0x63e68c,cool:240,xp:30,life:{fitness:-6,morale:4,form:3},stamina:-15,msg:'أنهيت تمرين قوة في الجيم'},
    {id:'tunnel',name:'نفق الملعب',icon:'🏟️',action:'🏟️ ادخل نفق الملعب',x:20.3,z:46,color:0xffd35b,cool:300,xp:25,life:{fitness:2,morale:8,popularity:15,fanTrust:3},msg:'دخلت نفق الملعب وسط هتاف الجمهور'}
  ];
  let clubBuilt=false,clubGroup=null,clubMarkers=[],clubBeacon=null,nearClub=null;
  const keys={forward:false,back:false,left:false,right:false,sprint:false},vel=new THREE.Vector3(),look=new THREE.Vector3();
  const _matCache=new Map(),_geoCache=new Map();
  const mat=(c,r=.8,m=0)=>{const k=c+'_'+r+'_'+m;if(!_matCache.has(k)){const mm=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});mm.userData.shared=true;_matCache.set(k,mm)}return _matCache.get(k)};
  /* ارتفاع سطح المشي الحقيقي: اللاعب كان y=0 دائمًا فقدماه مدفونتان .18-.22م
     في الرصيف/الملعب/الحديقة/أرضية البيت. */
  function groundY(x,z){
    if(x>-41&&x<-31&&z>50&&z<60)return .24;            // أرضية البيت
    if(x>-38&&x<-34&&z>=60&&z<65)return .2;             // مدخل البيت
    if(x>19.5&&x<42.5&&z>-8&&z<24)return .22;           // ملعب التدريب
    if(x>-41&&x<-19&&z>-45&&z<-23)return .22;           // الحديقة
    if(Math.abs(x)>7.9&&Math.abs(x)<14.9)return .18;    // الرصيف
    if(x>18.4&&x<22.2&&z>30&&z<50)return .18;           // ساحة النادي
    if(Math.abs(x)<7.9)return .06;                      // الأسفلت
    return -.05;                                         // سطح الأرض نفسه (كان يطفو 11سم)
  }
  function box(parent,x,y,z,w,h,d,material){const k=w+'_'+h+'_'+d;if(!_geoCache.has(k)){const gg=new THREE.BoxGeometry(w,h,d);gg.userData.shared=true;_geoCache.set(k,gg)}const o=new THREE.Mesh(_geoCache.get(k),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
  function building(x,z,w,d,h,color,shop=false){
    obstacles.push({minX:x-w/2-.65,maxX:x+w/2+.65,minZ:z-d/2-.65,maxZ:z+d/2+.65});
    box(scene,x,h/2,z,w,h,d,mat(color));
    box(scene,x,h+.08,z,w+.35,.18,d+.35,mat(shop?0x263e59:0x354253));
    for(let yy=2.2;yy<h-1;yy+=2.5)for(let xx=-w/2+1.2;xx<w/2-.5;xx+=2.5){
      box(scene,x+xx,yy,z-d/2-.035,1.1,1.05,.08,mat(0x8fc4d7,.35,.15));
      box(scene,x+xx,yy,z-d/2-.09,1.22,.1,.1,mat(0x26394a));
    }
    if(shop){box(scene,x,1.45,z-d/2-.16,w*.58,1.6,.16,mat(0x172a3d));box(scene,x,2.45,z-d/2-.18,w*.78,.35,.2,mat(0xd3a74d));}
  }
  function tree(x,z){
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,2.6,8),mat(0x705036));trunk.position.set(x,1.3,z);trunk.castShadow=true;scene.add(trunk);
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.25,1),mat(0x28774d));crown.position.set(x,3.35,z);crown.castShadow=true;scene.add(crown);
    obstacles.push({minX:x-.24,maxX:x+.24,minZ:z-.24,maxZ:z+.24});
  }
  function lamp(x,z){
    box(scene,x,2.4,z,.12,4.8,.12,mat(0x202b39,.5,.65));
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),new THREE.MeshBasicMaterial({color:0xffe5a3}));bulb.position.set(x,4.9,z);scene.add(bulb);
    obstacles.push({minX:x-.16,maxX:x+.16,minZ:z-.16,maxZ:z+.16});
  }
  function bench(x,z){
    box(scene,x,.45,z,2.1,.12,.55,mat(0x684c32));box(scene,x,.82,z-.3,2.1,.55,.09,mat(0x684c32));
    for(const dx of [-.85,.85])box(scene,x+dx,.32,z,.12,.6,.45,mat(0x30363a));
    obstacles.push({minX:x-1.05,maxX:x+1.05,minZ:z-.38,maxZ:z+.32,h:.95}); /* v13: ارتفاعه للكاميرا */
  }
  /* شخصية إجرائية بطول واقعي ~1.75م (كانت 2.35م) — بديل people.gltf غير المرئية */
  function makePerson(color=0x2867a8,skinTone=0xc88f68){
    const g=new THREE.Group(),shirt=mat(color),skin=mat(skinTone),pants=mat(0x202c3d),shoe=mat(0x10151c);
    const torso=box(g,0,1.12,0,.46,.62,.26,shirt),head=new THREE.Mesh(new THREE.SphereGeometry(.145,16,12),skin);head.position.y=1.6;head.castShadow=true;g.add(head);
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.152,16,8,0,Math.PI*2,0,Math.PI/2),mat(0x24170f));hair.position.y=1.62;g.add(hair);
    const limbs=[];
    for(const x of [-.11,.11]){
      const leg=new THREE.Group();leg.position.set(x,.84,0);g.add(leg);
      box(leg,0,-.42,0,.15,.84,.17,pants);box(leg,0,-.79,.05,.16,.1,.3,shoe);
      const arm=new THREE.Group();arm.position.set(x*2.7,1.39,0);g.add(arm);
      box(arm,0,-.31,0,.11,.62,.12,skin);
      limbs.push(leg,arm);
    }
    g.userData.limbs=limbs;g.userData.torso=torso;return g;
  }
  function styleLifePlayer(model,av){
    const kit=new THREE.Color(av&&av.kit||window.__kitNow||'#24558a');
    const light=kit.r*.3+kit.g*.59+kit.b*.11;
    const skin=new THREE.Color(av&&av.skin||'#c98a63'),hair=new THREE.Color(av&&av.hair||'#24170f');
    model.traverse(n=>{
      if(!n.isMesh)return;
      const names={Object_8:'Body',Object_10:'Lash',Object_12:'Hair',Object_14:'Shirt',Object_16:'Shoes',Object_18:'Shorts',Object_20:'Socks'};
      const part=names[n.name]||n.name;
      n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone();
      const apply=m=>{
        if(/Shirt|Socks/.test(part))m.color.copy(kit);
        else if(/Shorts/.test(part))m.color.set(light>.42?'#17243a':'#e7e9ec');
        else if(/Shoes/.test(part))m.color.set('#17191d');
        else if(/Body/.test(part))m.color.copy(skin);
        else if(/Hair/.test(part))m.color.copy(hair);
      };
      if(Array.isArray(n.material))n.material.forEach(apply);else apply(n.material);
      n.castShadow=true;n.receiveShadow=true;
    });
  }
  let _assetsPromise=null;
  function loadLifeAssets(){if(!_assetsPromise)_assetsPromise=loadLifeAssetsOnce();return _assetsPromise}
  async function loadLifeAssetsOnce(){
    const loader=new GLTFLoader();
    const load=url=>new Promise((resolve,reject)=>loader.load(url,resolve,undefined,reject));
    /* v8: لا city.gltf (مدينة مسطحة مفرودة 125م بارتفاع 3.5م) ولا people.gltf
       (شخصيات 1.7سم بلا أنيميشن) — مبانٍ وشخصيات إجرائية بمقاييس حقيقية بدلًا منهما. */
    try{
      // G3D is a module that finishes loading asynchronously. Wait for its real player rig
      // before creating the life-mode avatar, otherwise the scene silently falls back to a boxy placeholder.
      const waitUntil=performance.now()+2500; /* v12: كان 25 ثانية سواد بانتظار G3D؛ بعدها البديل الجاهز */
      while(window.G3D&&!window.G3D.ready&&!window.G3D.failed&&performance.now()<waitUntil){
        await new Promise(resolve=>setTimeout(resolve,80));
      }
      let rp=window.G3D&&window.G3D.rp;
      if((!rp||!rp.scene)){
        // The world usually opens before any match has run, so the game engine never loaded its
        // rig. Load a real animated character here instead of leaving the boxy placeholder.
        try{
          const cg=await Promise.race([load('assets/Casual_Male.glb'),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),6000))]); /* v13: تحميل معلّق كان يجمّد شاشة التحميل للأبد */
          const clips={};(cg.animations||[]).forEach(c=>{clips[c.name]=c});
          rp={scene:cg.scene,clips};
        }catch(e){console.warn('life fallback rig',e)}
      }
      if(rp&&rp.scene){
        const model=SkeletonUtils.clone(rp.scene);
        const av=window.AVATAR&&window.AVATAR.on?window.AVATAR:(()=>{try{return JSON.parse(localStorage.getItem(window.AVK||'legend_av')||'null')}catch(_){return null}})();
        styleLifePlayer(model,av);lifeAssets._avKey=JSON.stringify(av||{});
        const b=new THREE.Box3().setFromObject(model),sz=b.getSize(new THREE.Vector3()),s=1.78/Math.max(.001,sz.y);
        const bodyWidth=av&&av.b?av.b:1,bodyHeight=av&&av.h?av.h:1;
        model.scale.set(s*bodyWidth,s*bodyHeight,s*bodyWidth);model.position.y=-b.min.y*s*bodyHeight;
        model.traverse(n=>{if(n.isBone){if(/RightHand/i.test(n.name))phoneHand=n;if(/RightArm/i.test(n.name))phoneArm=n}});
        playerMixer=new THREE.AnimationMixer(model);
        ['Idle','Walk','Run'].forEach(k=>{const clip=rp.clips&&rp.clips[k];if(clip){const a=playerMixer.clipAction(clip);a.play();a.setEffectiveWeight(k==='Idle'?1:0);playerActions[k]=a}});
        lifeAssets.player=model;
      }
    }catch(e){console.warn('player rig unavailable',e)}
  }
  function addStreetDetails(){
    // A walkable Egyptian neighbourhood street: asphalt, sidewalks, curbs and crossings.
    box(scene,0,.015,0,15,.09,150,mat(0x252b31,.96));
    for(let z=-68;z<70;z+=8){box(scene,0,.07,z, .16,.025,3.8,mat(0xe8dfc6));}
    for(const side of [-1,1]){
      box(scene,side*11.4,.09,0,7,.18,150,mat(0xb9ad98));
      box(scene,side*7.9,.13,0,.22,.22,150,mat(0x887e70));
      for(let z=-60;z<=60;z+=15){
        box(scene,side*11.4,.22,z,1.6,.16,1.6,mat(0x9b907e));
        // shop awnings and lit shop signs facing the street
        const facadeX=side*19.1;
        obstacles.push({minX:facadeX-.75,maxX:facadeX+.75,minZ:z-2.65,maxZ:z+2.65});
        box(scene,facadeX,2.45,z,1.0,.12,5.2,mat(0x293b4d));
        box(scene,facadeX-side*.12,3.35,z, .18,.72,4.8,mat([0xc18a43,0x477d85,0x9b5145,0x486b4c][Math.abs(z/15)%4]||0x477d85));
        box(scene,facadeX-side*.25,1.35,z, .14,2.4,2.1,mat(0x253746,.35,.15));
        for(const wz of [-1.45,1.45])box(scene,facadeX-side*.28,2.0,z+wz,.08,1.0,.82,mat(0x83b6c8,.22,.15));
      }
    }
    // Zebra crossing, manholes, benches and street bins.
    for(let i=0;i<7;i++)box(scene,-3+i, .085,-23, .72,.035,3.4,mat(0xe8e6db));
    const manhole=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,.035,24),mat(0x555b5e,.8,.5));manhole.position.set(4,.075,15);scene.add(manhole);
    for(const [x,z] of [[-13.6,-8],[13.6,23],[-13.6,43]]){
      bench(x,z);
      const bin= new THREE.Mesh(new THREE.CylinderGeometry(.32,.38,.9,12),mat(0x315b55));bin.position.set(x+(x<0?1:-1),.55,z+1.2);scene.add(bin);
      obstacles.push({minX:x+(x<0?1:-1)-.36,maxX:x+(x<0?1:-1)+.36,minZ:z+.84,maxZ:z+1.56,h:.92});
    }
    // Distant skyline gives the street a believable city edge without expensive geometry.
    // v8: لا مبنى أفق داخل ملعب التدريب/النادي/الحديقة/البيت.
    const keepOut=[[19,43,-9,25],[21,34,30,50],[-42,-18,-46,-22],[-42,-30,49,61]];
    for(let i=0;i<14;i++){const x=(i%2?1:-1)*(34+(i%3)*7),z=-62+Math.floor(i/2)*19,h=12+(i%4)*5;
      if(keepOut.some(([a,b,c,d])=>x+4.5>a&&x-4.5<b&&z+5.5>c&&z-5.5<d))continue;
      building(x,z,9,11,h,[0x9c9b91,0xb6a78f,0x8f9da0][i%3],i%4===0)}
  }
  function addTrafficCar(x,z,color,speed){
    const g=new THREE.Group();
    box(g,0,.62,0,1.95,.72,3.7,mat(color,.42,.22));
    box(g,0,1.08,-.28,1.52,.52,1.78,mat(0x91b8c8,.2,.12));
    for(const wx of [-.88,.88])for(const wz of [-1.18,1.18]){
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.17,14),mat(0x101419,.95));
      wheel.rotation.z=Math.PI/2;wheel.position.set(wx,.34,wz);g.add(wheel);
    }
    for(const wx of [-.68,.68]){
      const head=new THREE.Mesh(new THREE.BoxGeometry(.3,.14,.06),new THREE.MeshBasicMaterial({color:0xffe9a5}));
      head.position.set(wx,.72,1.88);g.add(head);
      const tail=new THREE.Mesh(new THREE.BoxGeometry(.3,.14,.06),new THREE.MeshBasicMaterial({color:0xc52b2b}));
      tail.position.set(wx,.72,-1.88);g.add(tail);
    }
    g.position.set(x,0,z);g.rotation.y=speed<0?Math.PI:0;scene.add(g);traffic.push({group:g,speed,wheels:g.children.filter(o=>o.geometry&&o.geometry.type==='CylinderGeometry')});
  }
  function makeFirstPersonHands(){
    const rig=new THREE.Group();
    const sleeve=mat(0x172d52,.88),skin=mat(0xb98261,.9);
    for(const side of [-1,1]){
      const arm=new THREE.Group();
      const fore=new THREE.Mesh(new THREE.CylinderGeometry(.105,.14,.58,10),sleeve);fore.rotation.x=-.22;fore.position.y=-.28;arm.add(fore);
      const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.108,.108,.09,10),mat(0xd2b36b));cuff.position.y=-.02;arm.add(cuff);
      const palm=new THREE.Mesh(new THREE.BoxGeometry(.22,.23,.105),skin);palm.position.set(0,.13,.015);arm.add(palm);
      for(let i=0;i<4;i++){const finger=new THREE.Mesh(new THREE.CylinderGeometry(.025,.03,.13,7),skin);finger.position.set((i-1.5)*.047,.29,.02);arm.add(finger)}
      const thumb=new THREE.Mesh(new THREE.CylinderGeometry(.03,.035,.12,7),skin);thumb.rotation.z=side*.7;thumb.position.set(side*.13,.13,.015);arm.add(thumb);
      arm.position.set(side*.39,-.47,-.72);arm.rotation.z=side*-.16;rig.add(arm);arm.userData.baseY=arm.position.y;arm.userData.side=side;
    }
    camera.add(rig);return rig;
  }
  function setPerspective(){
    firstPerson=!firstPerson;$('el6View').textContent=firstPerson?'🎥 منظور ثالث':'👁 منظور أول';
    if(player)player.visible=!firstPerson;
    if(firstPerson){viewYaw=cameraYaw;camera.position.set(0,1.62,0);camera.rotation.order='YXZ';camera.rotation.set(viewPitch,viewYaw,0);if(!fpHands)fpHands=makeFirstPersonHands();fpHands.visible=true;}
    else{cameraYaw=viewYaw;if(fpHands)fpHands.visible=false;camera.rotation.set(0,0,0);}
  }
  function buildWorld(){
    obstacles=[];npcAgents=[];traffic=[];practiceGoals=[];clubBuilt=false;clubGroup=null;clubMarkers=[];clubBeacon=null;nearClub=null;
    scene=new THREE.Scene();scene.background=new THREE.Color(0x91b7cf);scene.fog=new THREE.Fog(0x91b7cf,45,155);
    hemiLight=new THREE.HemisphereLight(0xcde6ff,0x4b4939,2);scene.add(hemiLight);
    sunLight=new THREE.DirectionalLight(0xffe0ad,2.1);sunLight.position.set(-35,65,-20);sunLight.castShadow=true;sunLight.shadow.mapSize.set(1024,1024);sunLight.shadow.camera.left=-34;sunLight.shadow.camera.right=34;sunLight.shadow.camera.top=34;sunLight.shadow.camera.bottom=-34;sunLight.shadow.bias=-.0004;sunLight.shadow.normalBias=.03;scene.add(sunLight.target);scene.add(sunLight);
    const ground=box(scene,0,-.4,0,150,.7,150,mat(0x9b9b83));ground.receiveShadow=true;
    box(scene,0,-.02,0,13,.08,150,mat(0x303a43));box(scene,0,.03,0,.22,.02,150,mat(0xe7d28d));
    box(scene,-12,.02,0,10,.12,150,mat(0xc0b7a2));box(scene,12,.02,0,10,.12,150,mat(0xc0b7a2));
    /* v8: مبانٍ إجرائية بارتفاعات حقيقية في قطع فارغة فقط — لا تزاحم الحديقة
       (غربًا z-45..-23) ولا ملعب التدريب/النادي (شرقًا) ولا البيت. */
    for(const [x,z,w,d,h,c,shop] of [[-29,-58,16,14,10,0xc6bba5,false],[29,-58,16,14,12,0x9daec0,false],
      [30,-38,17,18,11,0xb7a98f,true],[30,-20,16,12,9,0xa5b5c4,false],[-31,9,15,14,7,0xc9b08a,true],
      [-30,28,16,16,9,0xa8b6a4,false],[42,58,15,14,12,0xa5b5c4,false]])building(x,z,w,d,h,c,shop);
    for(let z=-65;z<=65;z+=20){tree(-15,z+6);tree(15,z-6);lamp(-8,z);lamp(8,z+9)}
    building(42,37,17,18,13,0xa5b5c4,false);
    /* ملعب تدريب 23×32م: مرمى 5×2م متناسب (كان 7.3×2.45) وكورة r=.11م
       (قطر .22م الحقيقي، كانت .68م) وخطوط ملعب حقيقية بدل شرائط السلّم. */
    box(scene,31,.12,8,23,.2,32,mat(0x28794a));
    const lineMat=mat(0xe8f1d9);
    for(const x of [19.8,42.2])box(scene,x,.24,8,.08,.03,31.6,lineMat);
    for(const z of [-7.8,23.8,8])box(scene,31,.24,z,22.4,.03,.08,lineMat);
    const circle=new THREE.Mesh(new THREE.TorusGeometry(3,.045,6,40),lineMat);circle.rotation.x=Math.PI/2;circle.position.set(31,.25,8);scene.add(circle);
    box(scene,31,.24,-1.8,13,.03,.08,lineMat);for(const x of [24.5,37.5])box(scene,x,.24,-4.8,.08,.03,6,lineMat);
    const goal=new THREE.Group(),goalMat=mat(0xf4f4ed,.35,.12);
    for(const x of [-2.5,2.5]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2,12),goalMat);post.position.set(x,1,0);goal.add(post)}
    const bar=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,5.12,12),goalMat);bar.rotation.z=Math.PI/2;bar.position.y=2;goal.add(bar);
    for(let x=-2.4;x<=2.41;x+=.6){const net=new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,0,.2),new THREE.Vector3(x,1.85,1.6)]),new THREE.LineBasicMaterial({color:0xdde5e8,transparent:true,opacity:.55}));goal.add(net)}
    goal.position.set(31,.22,-7.5);scene.add(goal);practiceGoals.push(goal);
    obstacles.push({minX:28.32,maxX:28.68,minZ:-7.68,maxZ:-7.32},{minX:33.32,maxX:33.68,minZ:-7.68,maxZ:-7.32},
      {minX:28.5,maxX:33.5,minZ:-7.72,maxZ:-7.42});
    practiceKeeper=makePerson(0xd46b34);practiceKeeper.scale.setScalar(1.02);practiceKeeper.position.set(31,.22,-6.35);scene.add(practiceKeeper);
    practiceBall=new THREE.Mesh(new THREE.SphereGeometry(.11,24,18),new THREE.MeshStandardMaterial({color:0xf7f7f2,roughness:.52}));
    const seam=new THREE.Mesh(new THREE.TorusGeometry(.11,.012,6,28),mat(0x222222,.6));practiceBall.add(seam);
    practiceBall.position.set(31,.33,13);practiceBall.castShadow=true;scene.add(practiceBall);ballFlight=null;
    /* حديقة غرب الطريق بالكامل (كانت 28×22 فوق الأسفلت عند x=0): عشب وممرات وأشجار ومقاعد */
    box(scene,-30,.12,-34,22,.2,22,mat(0x477b50));
    box(scene,-30,.23,-34,2,.03,21.6,mat(0xcbbfa3));box(scene,-30,.23,-34,21.6,.03,2,mat(0xcbbfa3));
    for(const [x,z] of [[-38,-42],[-23,-42],[-38,-26],[-23,-26],[-35,-37],[-25,-31]])tree(x,z);
    bench(-32.8,-30.5);bench(-27.2,-37.5);bench(-33,-39.5);
    /* مشاة إجرائيون مرئيون (~1.75م) يمشون على الرصيف بطول الشارع بسرعة مشي واقعية،
       بأرجل وأذرع متأرجحة في loop — بدل شخصيات people.gltf بطول 1.7سم. */
    const npcSpawns=[[-11,-48],[-12.2,-20],[11,-28],[12.2,2],[-11,18],[11,30],[-12.2,48],[12.2,-52]];
    const npcColors=[0x2867a8,0x9a4a42,0x5b6b37,0x6d54a2,0xb8862e,0x2e7d7b,0x8a3b5e,0x44546e];
    const npcSkins=[0xc88f68,0xa06a42,0xe0b08a,0x8a5636];
    for(let i=0;i<npcSpawns.length;i++){
      const npc=makePerson(npcColors[i],npcSkins[i%4]);
      const [sx,sz]=npcSpawns[i],dir=i%2?-1:1;
      npc.scale.setScalar(.96+(i%4)*.03);npc.position.set(sx,.18,sz);npc.rotation.y=dir>0?0:Math.PI;scene.add(npc);
      npc.userData.npc=true;npc.userData.fan=true;npc.userData.fanId='fan-'+i;
      const z1=THREE.MathUtils.clamp(sz+dir*26,-58,58),z2=THREE.MathUtils.clamp(sz-dir*14,-58,58);
      npcAgents.push({mesh:npc,phase:i*.8,speed:1.1+(i%3)*.15,points:[[sx,sz],[sx,z1],[sx,z2]],index:1,baseY:.18});
    }
    /* مقهى فعلي على الرصيف الغربي: ترابيزات وكراسٍ ولافتة صغيرة وصديق يلوّح،
       ومدرب واقف بجوار النادي يلوّح — علامتا المهمتين لم تعودا في نص الطريق. */
    for(const tz of [6.8,11.2]){
      const top=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.06,16),mat(0xe7dfcf));top.position.set(-13.8,.75,tz);top.castShadow=true;scene.add(top);
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.7,8),mat(0x30363a));leg.position.set(-13.8,.45,tz);scene.add(leg);
      for(const cx of [-14.55,-13.05]){box(scene,cx,.45,tz,.42,.06,.42,mat(0x684c32));box(scene,cx,.22,tz,.36,.44,.36,mat(0x543d28))}
      obstacles.push({minX:-14.85,maxX:-12.75,minZ:tz-.55,maxZ:tz+.55,h:.8});
    }
    const cafeSign=textSprite('☕ مقهى');cafeSign.position.set(-13.8,2.7,9);scene.add(cafeSign);
    const friend=makePerson(0x2e7d7b,0xa06a42);friend.position.set(-12.2,.18,9);friend.rotation.y=-Math.PI/2;scene.add(friend);
    npcAgents.push({mesh:friend,phase:1.3,speed:0,idle:true,points:[[-12.2,9],[-12.2,9]],index:1,baseY:.18});
    const coach=makePerson(0x1d4e89,0xe0b08a);coach.scale.setScalar(1.03);coach.position.set(16.4,.18,42);coach.rotation.y=-Math.PI/2;
    box(coach,0,1.72,.02,.3,.07,.3,mat(0xffd35b));box(coach,0,1.68,.22,.26,.04,.18,mat(0xffd35b));scene.add(coach);
    npcAgents.push({mesh:coach,phase:2.6,speed:0,idle:true,points:[[16.4,42],[16.4,42]],index:1,baseY:.18});
    // parked cars
    for(const [x,z,c] of [[-5.8,-19,0x315f91],[5.8,29,0x9e3434],[-5.8,48,0xd7d9dc]]){
      const car=new THREE.Group();box(car,0,.7,0,2.1,.8,4,mat(c,.4,.2));box(car,0,1.25,-.25,1.65,.55,1.8,mat(0x8fb9ca,.2,.2));
      for(const wx of [-.9,.9])for(const wz of [-1.25,1.25]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.18,14),mat(0x11151a));wheel.rotation.z=Math.PI/2;wheel.position.set(wx,.35,wz);car.add(wheel)}
      car.position.set(x,0,z);scene.add(car);
      obstacles.push({minX:x-1.55,maxX:x+1.55,minZ:z-2.25,maxZ:z+2.25});
    }
    addStreetDetails();
    buildPlayerHome();
    // علامة إرشادية رخيصة لمرافق النادي فقط — المبنى نفسه يُبنى كسولًا عند أول اقتراب (ensureClubFacilities)
    clubBeacon=new THREE.Group();
    const beaconRing=new THREE.Mesh(new THREE.TorusGeometry(1.1,.1,8,28),new THREE.MeshBasicMaterial({color:0x35c4ff}));
    beaconRing.rotation.x=Math.PI/2;beaconRing.position.y=.18;clubBeacon.add(beaconRing);
    const beaconBeam=new THREE.Mesh(new THREE.CylinderGeometry(.05,.15,2.4,10),new THREE.MeshBasicMaterial({color:0x35c4ff,transparent:true,opacity:.4}));
    beaconBeam.position.y=1.3;clubBeacon.add(beaconBeam);
    clubBeacon.position.set(20.3,0,40);scene.add(clubBeacon);
    for(const bx of[-55,55]){box(scene,bx,.55,0,.8,1.1,134,mat(0x2e5b3a));obstacles.push({minX:bx-.5,maxX:bx+.5,minZ:-67,maxZ:67,h:1.1})}
    for(const bz of[-67,67]){box(scene,-33,.55,bz,44,1.1,.8,mat(0x2e5b3a));box(scene,33,.55,bz,44,1.1,.8,mat(0x2e5b3a));
      for(const cx of[-6.8,6.8])box(scene,cx,.4,bz,.5,.8,.5,mat(0xd86a2a)); /* v13: الأقماع كانت في حارات العربيات ±3.2 فتخترقها */
      obstacles.push({minX:-55,maxX:55,minZ:bz-.5,maxZ:bz+.5,h:1.1})}
    addTrafficCar(-3.2,-58,0x285b88,6.8);addTrafficCar(3.2,22,0x9c3932,-6.1);
    player=lifeAssets.player||makePerson(0x172d52);
    if(!lifeAssets.player)player.scale.setScalar(1.05);
    /* v12: البداية كانت z=65.8 ملزوقة في سور z=67 والكاميرا خلفه عند z=74.2
       فأول فريمات من جوه/ورا هندسة بنية. البداية أبعد عن السور والكاميرا
       تُضبط فورًا على وضعها الآمن (فوق السور المنخفض) قبل أول فريم. */
    player.position.set(-36,.2,64.4);scene.add(player); // البداية قدام البيت، برّه الطريق
    camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.08,240);camera.rotation.order='YXZ';
    cameraYaw=0;cameraPitch=.42;camera.position.set(-36,1.65+Math.sin(cameraPitch)*9.2,64.4+Math.cos(cameraPitch)*9.2);
    camera.lookAt(-36,1.65,64.4);clock=new THREE.Clock();
    missions.forEach(m=>{if(_has(state.done,m.id))return;const p=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(.9,.1,8,24),mat(m.color,.4,.2));ring.rotation.x=Math.PI/2;ring.position.y=.16;p.add(ring);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.04,.13,1.9,10),new THREE.MeshBasicMaterial({color:m.color,transparent:true,opacity:.42}));beam.position.y=1.05;p.add(beam);p.position.set(m.x,0,m.z);scene.add(p);m.marker=p});
  }
  function buildPlayerHome(){
    const wall=mat(0xd6c7ad),wood=mat(0x65452f),darkWood=mat(0x342a25),glass=mat(0x7bb3c9,.22,.12);
    box(scene,-36,.12,55,10,.24,10,mat(0x9c8061));
    /* v9: a house, not a diorama — full 3.9m walls on all sides (was 0.3m
       knee walls) and a pitched roof. The roof group hides while the player
       is inside (loop) so the third-person camera still sees the interior;
       from the street it reads as a real roof with eaves and a ridge. */
    box(scene,-36,1.95,50.08,10,3.9,.2,wall);
    box(scene,-41,1.95,55,.2,3.9,10,wall);box(scene,-31,1.95,55,.2,3.9,10,wall);
    box(scene,-38.88,2.05,60,4.25,3.8,.25,wall);box(scene,-33.12,2.05,60,4.25,3.8,.25,wall);box(scene,-36,3.05,60,1.5,1.8,.25,wall); /* v13: باب 1.5م بدل 1.11م — الممر الفعّال كان 21سم بعد نصف قطر اللاعب */
    box(scene,-36.78,1.1,60,.16,2.2,.3,wood);box(scene,-35.22,1.1,60,.16,2.2,.3,wood);box(scene,-36,2.22,60,1.72,.16,.3,wood);
    {const roofMat=mat(0x8a4a38,.85),trimMat=mat(0x65452f,.8);
     homeRoof=new THREE.Group();
     for(const side of[-1,1]){
       const slab=new THREE.Mesh(new THREE.BoxGeometry(11.2,.16,6.1),roofMat);
       slab.position.set(-36,4.8,55+side*2.72);slab.rotation.x=side*.268;
       slab.castShadow=true;slab.receiveShadow=true;homeRoof.add(slab);
       const eave=new THREE.Mesh(new THREE.BoxGeometry(11.2,.14,.3),trimMat);
       eave.position.set(-36,3.95,55+side*5.55);eave.castShadow=true;homeRoof.add(eave);
     }
     const ridge=new THREE.Mesh(new THREE.BoxGeometry(11.3,.22,.65),trimMat);
     ridge.position.set(-36,5.62,55);ridge.castShadow=true;homeRoof.add(ridge);
     for(const gx of[-41, -31]){ /* gable triangles closing the roof ends */
       const shape=new THREE.Shape();shape.moveTo(-5,3.9);shape.lineTo(5,3.9);shape.lineTo(0,5.5);shape.closePath();
       const gable=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:false}),wall);
       gable.rotation.y=Math.PI/2;gable.position.set(gx,0,55);gable.castShadow=true;homeRoof.add(gable);
     }
     scene.add(homeRoof);
     /* open door leaf in the doorway instead of a bare 3.2m hole */
     const door=new THREE.Mesh(new THREE.BoxGeometry(1.05,2.15,.07),wood);
     door.position.set(-36.95,1.32,59.72);door.castShadow=true;scene.add(door);
     const knob=new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),mat(0xd7ad55,.35,.6));
     knob.position.set(-36.55,1.28,59.62);scene.add(knob);
    }
    box(scene,-40.84,2.1,53.2,.08,2.7,2.2,glass);box(scene,-31.16,2.1,53.2,.08,2.7,2.2,glass);
    box(scene,-38.25,.55,52.6,3.2,.42,2.7,mat(0xeee8db));box(scene,-38.25,.86,51.35,3.35,1.25,.22,wood);
    box(scene,-38.25,.82,52.95,3.05,.18,1.75,mat(0x31577b));
    box(scene,-39,.88,51.95,.95,.18,.55,mat(0xe7dfcf));box(scene,-37.5,.88,51.95,.95,.18,.55,mat(0xe7dfcf));
    box(scene,-33.35,.55,52.55,3.1,.65,1.25,mat(0x42617a));box(scene,-33.35,1.02,52,3.1,.65,.25,mat(0x35516a));
    box(scene,-33.35,.35,54.25,2.1,.18,1,wood);
    box(scene,-36,1.45,50.38,2.5,1.35,.12,darkWood);box(scene,-36,2.15,50.28,2.05,1.05,.08,mat(0x111a24,.18,.3));
    box(scene,-33.35,.65,57.5,3.1,.95,.65,mat(0x9a9b94));box(scene,-33.35,1.16,57.5,3.2,.12,.75,mat(0xe7dfcf));
    box(scene,-36,.72,56.8,1.35,.16,.95,wood);
    for(const x of [-36.48,-35.52])for(const z of [56.45,57.15])box(scene,x,.35,z,.09,.72,.09,wood);
    box(scene,-35.2,.27,54.5,2.7,.035,2.2,mat(0x8a6249));
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),new THREE.MeshBasicMaterial({color:0xffe6a8}));bulb.position.set(-36,2.55,55);scene.add(bulb);
    const light=new THREE.PointLight(0xffdca0,8,13);light.position.set(-36,2.4,55);scene.add(light);
    for(const [x,z] of [[-40,58],[-32,58]]){const pot=new THREE.Mesh(new THREE.CylinderGeometry(.22,.28,.42,12),mat(0x9b593b));pot.position.set(x,.48,z);scene.add(pot);const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(.48,1),mat(0x327b50));leaf.position.set(x,1,z);scene.add(leaf)}
    obstacles.push(
      {minX:-41.35,maxX:-40.65,minZ:49.8,maxZ:60.2},
      {minX:-31.35,maxX:-30.65,minZ:49.8,maxZ:60.2},
      {minX:-41.2,maxX:-30.8,minZ:49.72,maxZ:50.42},
      {minX:-41.2,maxX:-36.75,minZ:59.7,maxZ:60.35},
      {minX:-35.25,maxX:-30.8,minZ:59.7,maxZ:60.35},
      // أثاث البيت: سرير / كنبة / ترابيزة قهوة / ترابيزة أكل / كاونتر مطبخ
      {minX:-39.9,maxX:-36.6,minZ:51.2,maxZ:54,h:.95},
      {minX:-34.9,maxX:-31.8,minZ:51.8,maxZ:53.3,h:1.05},
      {minX:-34.4,maxX:-32.3,minZ:53.7,maxZ:54.8,h:.48},
      {minX:-36.7,maxX:-35.3,minZ:56.3,maxZ:57.3,h:.82},
      {minX:-34.95,maxX:-31.75,minZ:57.05,maxZ:57.95,h:.98}
    );
    box(scene,-36,.12,63,4,.16,4,mat(0xb8a68b));box(scene,-36,3.3,60.55,2.3,.38,.18,mat(0x203d59));box(scene,-36,3.3,60.42,1.9,.18,.035,mat(0xd7ad55));
    homeMarker=new THREE.Mesh(new THREE.TorusGeometry(.95,.1,8,28),mat(0xffd36b,.35,.2));homeMarker.rotation.x=Math.PI/2;homeMarker.position.set(-36,.2,62.7);scene.add(homeMarker);
  }
  /* ===== مرافق نادي EL6 — تحميل كسول (lazy) =====
     المبنى ونقاط التفاعل لا تُبنى عند بدء العالم؛ تُبنى مرة واحدة فقط عند أول اقتراب
     من منطقة النادي (أو أول محاولة تفاعل عند نقطة)، توفيرًا لنداءات الرسم والذاكرة.
     قبل البناء توجد علامة إرشادية رخيصة فقط (حلقة + شعاع) في buildWorld. */
  function nearestClubPoint(){
    if(!player)return null;let best=null,bd=3.4;
    for(const p of clubPoints){const d=Math.hypot(player.position.x-p.x,player.position.z-p.z);if(d<bd){bd=d;best=p}}
    return best;
  }
  function textSprite(text){
    const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
    g.fillStyle='rgba(4,18,38,.88)';g.strokeStyle='#35c4ff';g.lineWidth=5;g.beginPath();
    if(g.roundRect)g.roundRect(8,18,496,92,26);else g.rect(8,18,496,92);
    g.fill();g.stroke();
    g.fillStyle='#eaf7ff';g.font='900 44px system-ui,Tahoma,sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText(text,256,66);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
    sp.scale.set(2.4,.6,1);return sp;
  }
  function clubSign(){
    // لافتة هوية EL6 مولّدة بالكانفس — بلا أي textures خارجية
    const c=document.createElement('canvas');c.width=1400;c.height=240;const g=c.getContext('2d');
    const grad=g.createLinearGradient(0,0,1400,0);grad.addColorStop(0,'#041a38');grad.addColorStop(.5,'#0a3d7d');grad.addColorStop(1,'#041a38');
    g.fillStyle=grad;g.fillRect(0,0,1400,240);
    g.strokeStyle='#35c4ff';g.lineWidth=10;g.strokeRect(14,14,1372,212);
    g.fillStyle='#eaf7ff';g.textAlign='center';g.font='1000 104px system-ui,Arial,sans-serif';
    g.shadowColor='#35c4ff';g.shadowBlur=34;g.fillText('EL6 • Be a Legend',700,118);
    g.shadowBlur=0;g.fillStyle='#9fdcff';g.font='800 52px system-ui,Tahoma,sans-serif';
    g.fillText('مرافق النادي • غرفة ملابس • جيم • نفق الملعب',700,196);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    const m=new THREE.Mesh(new THREE.PlaneGeometry(10,1.72),new THREE.MeshBasicMaterial({map:tex}));
    m.position.set(21.88,7.55,40);m.rotation.y=-Math.PI/2;return m;
  }
  function ensureClubFacilities(force=false){
    if(clubBuilt||!scene||!player)return clubBuilt;
    if(!force&&Math.hypot(player.position.x-20.3,player.position.z-40)>24)return false;
    clubBuilt=true; // يُرفع العلم قبل البناء حتى لا يتكرر البناء أبدًا
    const g=new THREE.Group();clubGroup=g;scene.add(g);
    // خامات مشتركة لكل مجسمات المرافق (لا خامة جديدة لكل صندوق)
    const wall=mat(0x10233f,.72,.08),panel=mat(0x1a3f6e,.6,.12),dark=mat(0x050d1a,.9),
      glass=new THREE.MeshStandardMaterial({color:0x2e7fd9,roughness:.25,metalness:.2,emissive:0x0b3d91,emissiveIntensity:.7}),
      electric=new THREE.MeshBasicMaterial({color:0x35c4ff}),
      gold=mat(0xd7ad55,.4,.35),concrete=mat(0x8d99a6,.95),wood=mat(0x65452f),
      green=new THREE.MeshStandardMaterial({color:0x1e9e57,roughness:.8,emissive:0x0b5c2e,emissiveIntensity:.55});
    box(g,20.55,.09,40,3.7,.18,19.5,concrete); // ساحة أمامية
    box(g,27.5,4.5,40,11,9,18,wall); // جسم المبنى
    box(g,27.5,9.16,40,11.6,.32,18.6,panel); // سقف
    box(g,21.94,5.6,40,.14,1.2,16.6,glass); // شريط زجاجي مضيء
    box(g,21.9,4.85,40,.16,.16,17.6,electric); // خط إضاءة أزرق كهربائي
    box(g,21.9,9.02,40,.18,.18,18.4,electric);
    for(const z of [31.15,48.85])box(g,21.92,4.5,z,.16,9,.22,electric);
    g.add(clubSign());
    obstacles.push({minX:22,maxX:33,minZ:31,maxZ:49});
    for(const p of clubPoints){
      box(g,21.93,1.7,p.z,.16,3.4,3.3,dark); // مدخل غائر
      box(g,21.88,3.52,p.z,.18,.18,3.7,electric);
      for(const dz of [-1.72,1.72])box(g,21.9,1.7,p.z+dz,.26,3.4,.32,panel);
      box(g,21.15,.13,p.z,1.7,.26,3.8,concrete); // درجة مدخل
      const ring=new THREE.Mesh(new THREE.TorusGeometry(1.15,.11,8,28),new THREE.MeshBasicMaterial({color:p.color}));
      ring.rotation.x=Math.PI/2;ring.position.set(p.x,.2,p.z);g.add(ring);clubMarkers.push(ring);
      const beam=new THREE.Mesh(new THREE.CylinderGeometry(.05,.16,2.7,10),new THREE.MeshBasicMaterial({color:p.color,transparent:true,opacity:.4}));
      beam.position.set(p.x,1.5,p.z);g.add(beam);
      const label=textSprite(p.icon+' '+p.name);label.position.set(20.7,3.9,p.z);g.add(label);
    }
    // غرفة الملابس: خزائن + مقعد خشبي
    for(const z of [31.45,32.05]){box(g,21.55,1.15,z,.55,2.3,.55,panel);box(g,21.24,1.2,z,.06,.5,.08,gold)}
    box(g,20.85,.5,36.35,.55,.16,2.4,wood);for(const dz of [-1,1])box(g,20.85,.25,36.35+dz,.45,.5,.12,dark);
    // الجيم: رف أثقال (بار + أقراص) + جهاز مشي بسيط بشاشة
    for(const dz of [-.85,.85])box(g,21.35,.75,37.6+dz,.14,1.5,.14,dark);
    const bar=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,2.1,8),gold);bar.rotation.x=Math.PI/2;bar.position.set(21.35,1.45,37.6);g.add(bar);
    for(const dz of [-.95,-.78,.78,.95]){const plate=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.09,16),dark);plate.rotation.x=Math.PI/2;plate.position.set(21.35,1.45,37.6+dz);g.add(plate)}
    box(g,21.2,.22,42.7,.95,.22,2.1,dark);box(g,20.95,.95,41.85,.12,1.5,.12,panel);box(g,20.95,1.72,41.85,.7,.42,.1,glass);
    // نفق الملعب: قوس أوسع + ممر أخضر مضيء يقود للداخل + كشافات ساحة
    for(const dz of [-2.05,2.05])box(g,21.75,2.1,46+dz,.5,4.2,.5,panel);
    box(g,21.75,4.35,46,.5,.5,4.6,panel);box(g,21.45,4.35,46,.14,.2,4.6,electric);
    box(g,21.35,.2,46,1.9,.07,2.3,green);
    for(const z of [32.2,47.8]){box(g,19.15,2.2,z,.13,4.4,.13,dark);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.24,12,10),new THREE.MeshBasicMaterial({color:0xd8f4ff}));bulb.position.set(19.15,4.55,z);g.add(bulb)}
    const glow=new THREE.PointLight(0x2f9bff,20,27);glow.position.set(19.4,5.2,40);g.add(glow);
    // تصادم أثاث النادي: خزائن / مقعد / رف أثقال / جهاز مشي / أعمدة كشافات
    obstacles.push({minX:21.25,maxX:21.85,minZ:31.1,maxZ:32.4},{minX:20.55,maxX:21.15,minZ:35.1,maxZ:37.6,h:.62},
      {minX:21.05,maxX:21.65,minZ:36.6,maxZ:38.6,h:1.55},{minX:20.7,maxX:21.7,minZ:41.6,maxZ:43.8,h:1.8},
      {minX:18.97,maxX:19.33,minZ:32.02,maxZ:32.38},{minX:18.97,maxX:19.33,minZ:47.62,maxZ:47.98});
    if(clubBeacon){scene.remove(clubBeacon);clubBeacon=null}
    return true;
  }
  /* v16: مرافق النادي كانت تطبق التأثير مرتين — مرة عبر الحقول المربوطة
     بـS (fitness=energy/morale/popularity=fame) ومرة عبر careerApply.
     الآن مجموعة تأثير واحدة مربوطة بالمسيرة مباشرة. */
  function useClubPoint(p){
    const now=Date.now(),last=Number(state.club[p.id])||0,left=p.cool-Math.floor((now-last)/1000);
    if(last&&left>0){showToast('⏳ '+p.name+': انتظر '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' قبل تكرار النشاط');return}
    state.club[p.id]=now;
    const parts=[];
    const bump=(key,delta,label,max)=>{if(!delta)return;const b=state[key];state[key]=Math.max(0,Math.min(max,b+delta));const d=Math.round(state[key]-b);if(d)parts.push(label+' '+(d>0?'+':'')+d)};
    bump('fitness',p.life.fitness||0,'⚡ طاقة المسيرة',100);
    bump('morale',p.life.morale||0,'😊 معنويات',100);
    bump('form',p.life.form||0,'📈 فورمة',100);
    bump('fanTrust',p.life.fanTrust||0,'❤️ ثقة الجماهير',100);
    bump('popularity',p.life.popularity||0,'⭐ شهرة',1e9); /* الشهرة الموحدة S.fame بلا سقف */
    if(p.stamina){stamina=Math.max(0,Math.min(100,stamina+p.stamina));parts.push('🏃 إرهاق '+p.stamina)}
    state.xp+=p.xp;parts.push('+'+p.xp+' XP');
    const next=Math.floor(state.xp/250)+1,leveled=next>state.level;if(leveled)state.level=next;
    save();
    let msg=p.icon+' '+p.msg+' • '+parts.join(' • ')+' • مسيرتك: طاقة '+Math.round(state.fitness)+'، معنويات '+Math.round(state.morale);
    if(leveled)msg+=' • 🎉 مستوى '+next;
    showToast(msg);
  }
  const egp=n=>(window.CAREER_TRUTH&&CAREER_TRUTH.formatEGP)?CAREER_TRUTH.formatEGP(n):Math.round(+n||0).toLocaleString('en-US')+' جنيه';
  function careerId(){try{const cs=window.EL6Career&&window.EL6Career.get&&window.EL6Career.get();
    if(cs&&cs.name)return cs.name+(cs.clubs&&cs.clubs[cs.club]?' • '+cs.clubs[cs.club].name:'')}catch(_){}return 'حياة اللاعب'}
  function drawMissions(){
    $('el6MissionList').innerHTML=missions.map(m=>'<div style="margin-top:5px;'+(_has(state.done,m.id)?'opacity:.4;text-decoration:line-through':'')+'">'+m.icon+' '+m.name+' <b>+'+m.reward+' XP • +'+egp(Math.round(m.reward/8))+'</b></div>').join('')+'<div style="margin-top:6px;color:#9fdcff">🏟️ مرافق نادي EL6 شرق المدرب: غرفة ملابس • جيم • نفق ملعب — كلها تنعكس على مسيرتك</div>';
    /* v16: HUD يعرض أرقام المسيرة نفسها (مربوطة في career-truth) لا نسخة موازية */
    $('el6Stats').textContent=careerId()+' • المستوى '+state.level+' • XP '+Math.round(state.xp)+' • ⭐ شهرة '+Math.round(state.popularity)+' • 👥 '+Math.round(state.followers)+' • ⚡ طاقة '+Math.round(state.fitness)+' • 📈 فورمة '+Math.round(state.form)+' • 😊 معنويات '+Math.round(state.morale)+' • ❤️ جماهير '+Math.round(state.fanTrust)+' • '+state.done.length+'/'+missions.length+' مهمات';
    const ts=$('el6TrainingStats');if(ts)ts.textContent='تدريبات التسديد: '+state.trainingShots+' • أهداف: '+state.trainingGoals+' • أفضل سلسلة: '+state.trainingStreak;
    $('el6Cash').textContent='💰 '+egp(state.cash);
  }
  function save(){try{localStorage.setItem(STORE,JSON.stringify(state))}catch(_){}
    /* v16: إحصائيات تدريب/مهام العالم تُحفظ داخل حفظ المسيرة نفسه */
    try{const cs=window.EL6Career&&window.EL6Career.get&&window.EL6Career.get();
      if(cs&&typeof cs==='object'&&cs.name){cs.lifeStats={trainingShots:state.trainingShots,trainingGoals:state.trainingGoals,
        trainingStreak:state.trainingStreak,missionsDone:state.done.length,homeRested:state.homeRested,homeMeals:state.homeMeals};
        if(window.EL6Career.save)window.EL6Career.save()}}catch(_){}
    drawMissions()} /* v11: quota throw used to abort the interaction mid-way */
  function showToast(s){const t=$('el6Toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2400)}
  function resize(){if(!renderer||!camera)return;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
  function grantDailyBonus(){
    const now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    /* v13: المهام الأربع كانت تُنجز مرة واحدة في العمر ثم يموت المسار.
       تتجدد كل يوم (علاماتها تُبنى من done عند فتح العالم). */
    if(state.missionDay!==today){state.missionDay=today;state.done=[];save()}
    if(state.lastBonus===today)return false;
    state.lastBonus=today;state.cash+=40;state.xp+=20;state.level=Math.max(state.level,Math.floor(state.xp/250)+1);save();return true;
  }
  let _startGen=0;
  async function start(){
    if(active)return;active=true;clearTimeout(toastTimer);$('el6Toast').classList.remove('show');document.querySelectorAll('.toast').forEach(t=>t.remove()); /* v17: بداية نظيفة من التوستات */const gen=++_startGen;root.classList.add('open');launch.style.display='none';
    stamina=Math.max(5,Math.min(100,state.fitness)); /* v16: طاقة الجري تبدأ من طاقة مسيرتك لا 100 دائمًا */
    try{const cs=window.EL6Career&&window.EL6Career.get&&window.EL6Career.get();if(cs&&cs.lifeStats){state.trainingShots=Math.max(state.trainingShots,+cs.lifeStats.trainingShots||0);state.trainingGoals=Math.max(state.trainingGoals,+cs.lifeStats.trainingGoals||0);state.trainingStreak=Math.max(state.trainingStreak,+cs.lifeStats.trainingStreak||0)}}catch(_){}
    dayClock=.28; /* v12: كل فتح صباح مضيء — dayClock كان يبقى من الجلسة السابقة فيفتح ليلًا أسود */
    drawMissions();const _ld=$('el6Loading');if(_ld)_ld.classList.add('show');
    try{renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>1100&&(devicePixelRatio||1)<=1.5,alpha:false,powerPreference:'high-performance'}); /* v13: AA على تابلت DPR2 فوق pixelRatio 1.35 هدر GPU */renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;await loadLifeAssets();if(!lifeAssets.player)_assetsPromise=null; /* v13: فشل تحميل الشخصية لا يُخزّن للأبد — المحاولة الجاية تعيد التحميل */
    try{const _av=window.AVATAR&&window.AVATAR.on?window.AVATAR:JSON.parse(localStorage.getItem(window.AVK||'legend_av')||'null');const _k=JSON.stringify(_av||{});if(lifeAssets.player&&lifeAssets._avKey!==_k){styleLifePlayer(lifeAssets.player,_av);lifeAssets._avKey=_k}}catch(_){}
    if(gen!==_startGen||!active)return;const _bonus=grantDailyBonus();buildWorld();resize();drawMissions();if(_ld)_ld.classList.remove('show');$('el6Mission').style.display='block';if(_bonus)showToast('🎁 مكافأة دخول اليوم: +40 جنيه و+20 XP • مهام اليوم تجددت');loop() /* v13: التجديد قبل بناء العلامات وإلا اختفت علامات مهام اليوم الجديد */}
    catch(e){console.error(e);stop();try{if(typeof toast==='function')toast('تعذر تشغيل عالم 3D على هذا الجهاز')}catch(_){}} /* v11: partial world/renderer leaked, and the error toast sat inside the closed root */
  }
  function stop(){_startGen++;active=false;clearTimeout(toastTimer);const _t=$('el6Toast');if(_t)_t.classList.remove('show'); /* v17: توست ما يفضلش عالق للزيارة الجاية */homeInside=false;root.classList.remove('open');launch.style.display='';cancelAnimationFrame(raf);keys.forward=keys.back=keys.left=keys.right=keys.sprint=false;sprintHeld=false;lookPointer=null;
    /* v11: an open fan chat/photo panel survived stop() — photoBusy stayed true
       forever, so no fan could ever be talked to again on the next visit. */
    photoBusy=false;root.querySelectorAll(':scope > div').forEach(d=>{if(d.id!=='el6Hud'&&d.id!=='el6Mission'&&d.id!=='el6Controls'&&d.id!=='el6Aim'&&d.id!=='el6Toast')d.remove()});
    if(phoneProp&&phoneHand){try{phoneHand.remove(phoneProp)}catch(_){}}phoneProp=null;phoneHand=null;phoneArm=null;armRest=null;
    /* v9: free the world we built. Every reopen rebuilt hundreds of boxes
       with fresh geometry/materials and only renderer.dispose() ran, so GPU
       buffers accumulated per visit. The player subtree is skipped: its
       geometry is shared with the match rig template. */
    if(scene){scene.traverse(o=>{
      if(player&&o===player)return;
      let n=o,p=o.parent,inPlayer=false;while(p){if(p===player){inPlayer=true;break}p=p.parent}
      if(inPlayer)return;
      if(o.geometry&&!o.geometry.userData.shared)o.geometry.dispose();
      const ms=Array.isArray(o.material)?o.material:(o.material?[o.material]:[]);
      for(const m of ms){if(m.userData.shared)continue;if(m.map)m.map.dispose();m.dispose()}
    });scene=null}
    if(renderer){renderer.dispose();renderer=null}}
  function openFanPhoto(fanId){
    if(photoBusy)return;photoBusy=true;
    if(phoneHand){
      phoneProp=new THREE.Group();
      const body=new THREE.Mesh(new THREE.BoxGeometry(.105,.19,.012),new THREE.MeshStandardMaterial({color:0x101820,metalness:.55,roughness:.28}));
      const screen=new THREE.Mesh(new THREE.PlaneGeometry(.087,.155),new THREE.MeshStandardMaterial({color:0x315a78,emissive:0x17354a,emissiveIntensity:.45,roughness:.2}));
      screen.position.z=.007;phoneProp.add(body,screen);
      const lens=new THREE.Mesh(new THREE.CircleGeometry(.009,12),new THREE.MeshBasicMaterial({color:0x6fa8cf}));lens.position.set(.032,.075,.009);phoneProp.add(lens);
      phoneProp.position.set(0,.045,.035);phoneProp.rotation.set(-.25,0,.12);phoneHand.add(phoneProp);
      if(phoneArm){armRest=phoneArm.quaternion.clone();phoneArm.rotation.x-=.48;phoneArm.rotation.z-=.18}
    }
    const panel=document.createElement('div');panel.style.cssText='position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;background:#020812d9;padding:18px;direction:rtl';
    panel.innerHTML='<div style="width:min(420px,94vw);padding:20px;border:1px solid #d9b75f;border-radius:20px;background:linear-gradient(145deg,#172b40,#08121e);text-align:center"><div style="font-size:38px">📱</div><h3 style="color:#ffe08a">مشجع طلب صورة معاك!</h3><p style="color:#d5e1ed;line-height:1.7">المشجع بيمد لك موبايله. خد الموبايل والتقطوا صورة سوا.</p><div id="el6PhoneAnim" style="font-size:42px;margin:12px">🤳</div><button id="el6TakePhoto" style="border:0;border-radius:12px;padding:12px 20px;background:#e8bd59;color:#211707;font-weight:900;margin:5px">📸 التقط الصورة</button><button id="el6ReturnPhone" style="border:1px solid #7890a8;border-radius:12px;padding:12px 20px;background:#13263a;color:white;font-weight:800;margin:5px" disabled>إرجاع الموبايل</button></div>';
    root.appendChild(panel);
    const take=panel.querySelector('#el6TakePhoto'),back=panel.querySelector('#el6ReturnPhone'),anim=panel.querySelector('#el6PhoneAnim');
    take.onclick=()=>{take.disabled=true;anim.textContent='📱 🤳 📸';anim.animate([{transform:'translateY(0)'},{transform:'translateY(-18px) rotate(-12deg)'},{transform:'translateY(0)'}],{duration:850,easing:'ease-in-out'});back.disabled=false;showToast('اتصورت مع المشجع!')};
    back.onclick=()=>{photoCount++;const now=Date.now(),last=state.photoFans[fanId||'fan']||0;
      if(now-last>600000){state.photoFans[fanId||'fan']=now;state.xp+=35;state.cash+=20;state.popularity=Math.max(0,state.popularity+25);state.followers+=60;state.fanTrust=Math.min(100,state.fanTrust+2);save()}if(phoneProp&&phoneHand)phoneHand.remove(phoneProp);phoneProp=null;if(phoneArm&&armRest)phoneArm.quaternion.copy(armRest);armRest=null;panel.remove();photoBusy=false;showToast('رجّعت الموبايل للمشجع • +35 XP • +25 شهرة • الصور: '+photoCount)};
  }
  function openFanChat(npc){
    if(!npc||photoBusy)return;photoBusy=true;
    const id=typeof npc.userData.fanId==='string'?npc.userData.fanId:'fan-unknown',known=_has(state.talked,id);
    const lines=['شوفت ماتشكم الأخير؟ لعبك كان ممتاز!','إيه أخبار النادي؟ الجمهور مستني بطولة السنة دي.','بالتوفيق في المباراة الجاية، إحنا وراك!','خليك مركز في التمرين، الموسم لسه طويل.'];
    const line=lines[Math.abs(id.split('').reduce((a,ch)=>a+ch.charCodeAt(0),0))%lines.length];
    const panel=document.createElement('div');panel.style.cssText='position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;background:#020812d9;padding:18px;direction:rtl';
    panel.innerHTML='<div style="width:min(430px,94vw);padding:20px;border:1px solid #d9b75f;border-radius:20px;background:linear-gradient(145deg,#172b40,#08121e);text-align:center"><div style="font-size:40px">🗣️</div><h3 style="color:#ffe08a">حديث مع مشجع</h3><p style="color:#d5e1ed;line-height:1.8">"'+line+'"</p><div style="color:#9eb4c8;font-size:13px;margin:8px">'+(known?'قابلت المشجع ده قبل كده':'أول مرة تتكلم معاه')+'</div><button id="el6FanReply" style="border:0;border-radius:12px;padding:12px 16px;background:#e8bd59;color:#211707;font-weight:900;margin:5px">🤝 رد عليه</button><button id="el6FanPhoto" style="border:1px solid #7890a8;border-radius:12px;padding:12px 16px;background:#13263a;color:white;font-weight:800;margin:5px">📸 صورة معاه</button><button id="el6FanClose" style="border:0;border-radius:12px;padding:10px 16px;background:#26384a;color:white;margin:5px">إنهاء الحديث</button></div>';
    root.appendChild(panel);
    panel.querySelector('#el6FanReply').onclick=()=>{if(!known){state.talked.push(id);state.popularity=Math.max(0,state.popularity+5);state.followers+=15;state.fanTrust=Math.min(100,state.fanTrust+1);state.xp+=10;state.level=Math.max(state.level,Math.floor(state.xp/250)+1);save();showToast('كسبت احترام مشجع جديد • +5 شهرة • +10 XP')}else showToast('سعيد إنك قابلت المشجع مرة تانية!');panel.remove();photoBusy=false};
    panel.querySelector('#el6FanPhoto').onclick=()=>{panel.remove();photoBusy=false;openFanPhoto(id)};
    panel.querySelector('#el6FanClose').onclick=()=>{panel.remove();photoBusy=false};
  }
  function interact(){
    if(homeInside){
      const bedDistance=Math.hypot(player.position.x-homeBed.x,player.position.z-homeBed.z);
      const tableDistance=Math.hypot(player.position.x-homeTable.x,player.position.z-homeTable.z);
      if(player.position.z>58.7&&Math.abs(player.position.x-homeDoor.x)<2.2){
        homeInside=false;player.position.set(homeDoor.x,.2,63.1);vel.set(0,0,0);showToast('🚪 خرجت من بيتك إلى الشارع');return;
      }
      if(bedDistance<3.1){
        if(Date.now()-(state.lastRest||0)<600000){showToast('🛏️ لسه صاحي من النوم — ارجع بعد شوية');return}
        state.lastRest=Date.now();
        stamina=100;state.fitness=100;state.morale=Math.min(100,state.morale+4);state.homeRested++;state.xp+=15;state.level=Math.max(state.level,Math.floor(state.xp/250)+1);save();
        // قرار المستخدم: النوم يقدّم تاريخ المسيرة يومًا واحدًا فقط — لا جولة ولا أسبوع.
        let dayTxt='';
        try{const cs=window.EL6Career&&window.EL6Career.get&&window.EL6Career.get();
          if(cs&&typeof cs==='object'&&typeof cs.week==='number'&&'name' in cs){cs.lifeDay=(cs.lifeDay||0)+1;dayTxt=' • 📅 يوم المسيرة '+cs.lifeDay;try{window.EL6Career.save()}catch(_){}}}catch(e){}
        showToast('🛏️ استعدت طاقة مسيرتك بالكامل • معنويات +4 • +15 XP'+dayTxt);return;
      }
      if(tableDistance<2.6){
        if(Date.now()-(state.lastMeal||0)<180000){showToast('🍲 شبعان دلوقتي — استنى شوية قبل وجبة تانية');return}
        if(state.cash<25){showToast('💰 رصيدك لا يكفي لشراء وجبة (25 جنيه)');return}
        state.lastMeal=Date.now();state.cash-=25;state.homeMeals++;stamina=Math.min(100,stamina+38);state.fitness=Math.min(100,state.fitness+10);state.morale=Math.min(100,state.morale+2);state.xp+=8;save();
        showToast('🍲 تناولت وجبة بـ25 جنيه • طاقة مسيرتك +10');return;
      }
      showToast('اقترب من السرير للراحة أو من المطبخ لتناول وجبة');return;
    }
    const doorDistance=Math.hypot(player.position.x-homeDoor.x,player.position.z-homeDoor.z);
    if(doorDistance<2.4){
      homeInside=true;player.position.set(-36,.24,58.5);vel.set(0,0,0);showToast('🏠 دخلت بيتك • اقترب من السرير أو المطبخ');return;
    }
    const clubPoint=nearestClubPoint();
    if(clubPoint){ensureClubFacilities(true);useClubPoint(clubPoint);return}
    /* v13: مشجع واقف جنب علامة مهمة كان يحجب المهمة (أولوية المحادثة على كل شيء) */
    if(near&&nearDist<3&&!_has(state.done,near.id)){/* المهمة أولًا — تُنفّذ تحت */ }
    else{const fan=window.__el6NearestFan;
    if(fan&&fan.distance<3.2&&!(practiceBall&&Math.hypot(player.position.x-practiceBall.position.x,player.position.z-practiceBall.position.z)<3.6)){openFanChat(fan.npc);return}}
    if(practiceBall&&Math.hypot(player.position.x-practiceBall.position.x,player.position.z-practiceBall.position.z)<3.6&&performance.now()-lastShotAt>2200){
      lastShotAt=performance.now();const offsets={left:-1.7,center:0,right:1.7},targetX=31+offsets[state.target||'center'];
      ballFlight={start:practiceBall.position.clone(),end:new THREE.Vector3(targetX,.33,-7.6),t:0,resolved:false};
      state.trainingShots++;stamina=Math.max(0,stamina-5);save();showToast('⚽ تسديدة ناحية '+({left:'القائم الأيسر',center:'منتصف المرمى',right:'القائم الأيمن'}[state.target||'center']));return;
    }
    if(!near||nearDist>=4.5){showToast('اقترب من الكرة للتسديد، أو من مشجع/علامة مهمة للتفاعل');return}
    if(_has(state.done,near.id)){showToast('أنجزت هذه المهمة بالفعل');return}
    state.done.push(near.id);state.xp+=near.reward;state.cash+=Math.round(near.reward/8);state.popularity=Math.max(0,state.popularity+(near.fame||5));state.followers+=40;state.fanTrust=Math.min(100,state.fanTrust+3);state.morale=Math.min(100,state.morale+2);
    const next=Math.floor(state.xp/250)+1;if(next>state.level){state.level=next;showToast('🎉 مستوى جديد! وصلت للمستوى '+next)}else showToast('تمت المهمة: '+near.name+' • +'+near.reward+' XP');
    save();if(near.marker){scene.remove(near.marker);near.marker=null}near=null;
  }
  function loop(){
    if(!active||!renderer)return;raf=requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.04),speed=keys.forward||keys.back||keys.left||keys.right?8:0;
    let dx=(keys.right?1:0)-(keys.left?1:0),dz=(keys.back?1:0)-(keys.forward?1:0);const moving=!!(dx||dz);
    if(moving){const l=Math.hypot(dx,dz);dx/=l;dz/=l}
    const wantsSprint=(keys.sprint||sprintHeld)&&moving&&stamina>1;
    stamina=THREE.MathUtils.clamp(stamina+(wantsSprint?-16:13)*dt,0,100);
    const topSpeed=wantsSprint?5.5:2.2; // مشي/سبرنت واقعيان بالمتر/ث
    const moveYaw=firstPerson?viewYaw:cameraYaw,lx=dx,lz=dz;
    dx=lx*Math.cos(moveYaw)+lz*Math.sin(moveYaw);dz=-lx*Math.sin(moveYaw)+lz*Math.cos(moveYaw);
    vel.x=THREE.MathUtils.damp(vel.x,dx*topSpeed,moving?7:10,dt);
    vel.z=THREE.MathUtils.damp(vel.z,dz*topSpeed,moving?7:10,dt);
    const nextX=THREE.MathUtils.clamp(player.position.x+vel.x*dt,-55,55);
    const nextZ=THREE.MathUtils.clamp(player.position.z+vel.z*dt,-67,67);
    const blocked=(x,z)=>obstacles.some(o=>x>o.minX-.45&&x<o.maxX+.45&&z>o.minZ-.45&&z<o.maxZ+.45)||traffic.some(car=>Math.abs(x-car.group.position.x)<1.35&&Math.abs(z-car.group.position.z)<2.15);
    if(!blocked(nextX,player.position.z))player.position.x=nextX;else vel.x=0;
    if(!blocked(player.position.x,nextZ))player.position.z=nextZ;else vel.z=0;
    const _st=Math.round(stamina);if(loop._st!==_st){loop._st=_st;$('el6StaminaFill').style.width=_st+'%';$('el6EnergyLabel').textContent='طاقة الجري '+_st+'% • طاقة المسيرة '+Math.round(state.fitness)+'%'}
    player.position.y+=(groundY(player.position.x,player.position.z)-player.position.y)*Math.min(1,dt*10);
    if(Math.hypot(vel.x,vel.z)>.15)player.rotation.y=Math.atan2(vel.x,vel.z);
    if(playerMixer){
      const actualSpeed=Math.hypot(vel.x,vel.z);const target=actualSpeed<.35?'Idle':actualSpeed>3.2?'Run':'Walk';
      // Cross-fade instead of switching clips abruptly; keeps the rig grounded while accelerating.
      Object.keys(playerActions).forEach(k=>{
        const a=playerActions[k],w=a.getEffectiveWeight(),want=k===target?1:0;
        a.setEffectiveWeight(w+(want-w)*Math.min(1,dt*7));
      });
      if(playerActions[target])playerActions[target].timeScale=target==='Run'?THREE.MathUtils.clamp(actualSpeed/5,.8,1.25):target==='Walk'?THREE.MathUtils.clamp(actualSpeed/2.2,.55,1.1):.7;
      playerMixer.update(dt);
    }else if(player.userData.limbs)player.userData.limbs.forEach((limb,i)=>{limb.rotation.x=moving?Math.sin(performance.now()*.009+i*Math.PI)*.65:0});
    npcAgents.forEach(n=>{
      const limbs=n.mesh.userData.limbs;
      if(n.idle){ // واقف يلوّح (صديق المقهى / المدرب)
        if(limbs&&limbs[3])limbs[3].rotation.z=-2.3+Math.sin(performance.now()*.006+n.phase)*.45;
        n.mesh.position.y=n.baseY;return;
      }
      const p=n.points[n.index],dx=p[0]-n.mesh.position.x,dz=p[1]-n.mesh.position.z,d=Math.hypot(dx,dz);
      if(d<.22)n.index=(n.index+1)%n.points.length;
      else{n.mesh.position.x+=(dx/d)*n.speed*dt;n.mesh.position.z+=(dz/d)*n.speed*dt;n.mesh.rotation.y=Math.atan2(dx,dz)}
      const swing=Math.sin(performance.now()*.0075*(n.speed/1.2)+n.phase)*.55;
      if(limbs)limbs.forEach((limb,i)=>{limb.rotation.x=swing*((i===0||i===3)?1:-1)});
      n.mesh.position.y=n.baseY+Math.abs(Math.sin(performance.now()*.0075*(n.speed/1.2)+n.phase))*.02;
    });
    /* v13: المشاة كانوا يخترقون بعضهم واللاعب. فصل بسيط رخيص (10 وكلاء). */
    for(let i=0;i<npcAgents.length;i++){const a=npcAgents[i].mesh.position;
      const px=a.x-player.position.x,pz=a.z-player.position.z,pd=Math.hypot(px,pz);
      if(pd>.001&&pd<.85){a.x=player.position.x+px/pd*.85;a.z=player.position.z+pz/pd*.85}
      for(let j=i+1;j<npcAgents.length;j++){const b=npcAgents[j].mesh.position;
        const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
        if(d>.001&&d<.8){const push=(.8-d)/2/d;a.x-=dx*push;a.z-=dz*push;b.x+=dx*push;b.z+=dz*push}}}
    traffic.forEach(car=>{const dir=Math.sign(car.speed);
      const ahead=o=>Math.abs(o.x-car.group.position.x)<1.5&&(o.z-car.group.position.z)*dir>0&&(o.z-car.group.position.z)*dir<6;
      const blockedAhead=ahead(player.position)||npcAgents.some(n=>ahead(n.mesh.position));
      /* v13: فرملة/انطلاق تدريجيان بدل وقوف فوري من 24كم/س */
      car.v=THREE.MathUtils.damp(car.v||0,blockedAhead?0:car.speed,blockedAhead?3.2:1.4,dt);
      const v=car.v;
      car.group.position.z+=v*dt;car.wheels.forEach(w=>w.rotation.x+=v*dt/.31);
      if(car.speed>0&&car.group.position.z>76)car.group.position.z=-76;if(car.speed<0&&car.group.position.z< -76)car.group.position.z=76;});
    if(practiceKeeper){
      if(ballFlight){const tx=ballFlight.end.x,dxk=tx-practiceKeeper.position.x;
        practiceKeeper.position.x+=THREE.MathUtils.clamp(dxk,-dt*3.4,dt*3.4);
        practiceKeeper.rotation.z=THREE.MathUtils.clamp(-dxk*.55,-1.05,1.05);}
      else{practiceKeeper.position.x+=(31+Math.sin(performance.now()*.00072)*.55-practiceKeeper.position.x)*Math.min(1,dt*3);
        practiceKeeper.rotation.z*=.88;}
      practiceKeeper.userData.limbs?.forEach((limb,i)=>{limb.rotation.x=ballFlight?(i%2?-.9:.9):Math.sin(performance.now()*.008+[0,1,1,0][i]*Math.PI)*.25})}
    if(ballFlight&&practiceBall){ballFlight.t=Math.min(1,ballFlight.t+dt*1.05);const t=ballFlight.t;practiceBall.position.lerpVectors(ballFlight.start,ballFlight.end,t);practiceBall.position.y=.33+Math.sin(t*Math.PI)*1.15;practiceBall.rotation.x+=dt*8;practiceBall.rotation.z+=dt*5;if(t>=1&&!ballFlight.resolved){ballFlight.resolved=true;const savedShot=practiceKeeper&&Math.abs(practiceKeeper.position.x-ballFlight.end.x)<.85; if(savedShot){state.trainingStreak=0;showToast('🧤 الحارس تصدى للتسديدة!')}else{state.trainingGoals++;state.trainingStreak++;state.xp+=35;state.cash+=12;state.level=Math.max(state.level,Math.floor(state.xp/250)+1);showToast('🥅 جوووول! +35 XP • '+state.trainingGoals+' أهداف');}save();ballFlight=null;setTimeout(()=>{if(practiceBall&&!ballFlight)practiceBall.position.set(31,.33,13)},900)}}
    dayClock=(dayClock+dt/480)%1;const daylight=THREE.MathUtils.clamp(.5+.5*Math.sin(dayClock*Math.PI*2),0,1);
    if(sunLight){const sa=dayClock*Math.PI*2;sunLight.position.set(player.position.x+Math.cos(sa)*55,18+52*daylight,player.position.z-28);sunLight.target.position.copy(player.position);sunLight.intensity=.5+1.8*daylight;sunLight.color.setRGB(1,.72+.17*daylight,.52+.38*daylight)}
    if(hemiLight)hemiLight.intensity=.85+1.1*daylight; /* v12: أرضية إضاءة — الليل غسق مقروء لا سواد */
    if(scene.background){scene.background.setRGB(.09+.48*daylight,.13+.56*daylight,.22+.59*daylight);scene.fog.color.copy(scene.background)}
    {const _inHouse=Math.abs(player.position.x+36)<4.7&&player.position.z>50.4&&player.position.z<59.7;
     if(_inHouse!==homeInside)homeInside=_inHouse; /* v13: كان يُزامن في المنظور الثالث فقط — دخول البيت بمنظور أول = لا نوم ولا أكل */
     if(homeRoof)homeRoof.visible=!(homeInside&&!firstPerson);}
    if(firstPerson){
      camera.position.set(player.position.x,1.64,player.position.z);
      camera.rotation.set(viewPitch,viewYaw,0,'YXZ');
      if(fpHands){const bob=Math.sin(performance.now()*.009)*Math.min(1,Math.hypot(vel.x,vel.z)/4)*.025;fpHands.children.forEach(a=>{a.position.y=a.userData.baseY+bob;a.rotation.x=Math.sin(performance.now()*.009+a.userData.side)*.025})}
    }else{const target=new THREE.Vector3(player.position.x,1.65,player.position.z);
      /* v9: inside the house the camera pulls in to 4.6m (was 9.2m through
         the walls/roof) and the roof hides; outside both restore. Walking
         through the doorway counts as entering, not only the teleport. */
      const camDist=homeInside?4.6:9.2;
      let dist=camDist;
      /* v12: فحص الكاميرا كان ثنائي الأبعاد: سور بارتفاع 1.1م يسحب الكاميرا
         من 9.2م إلى 1.3م جوه الهندسة. العائق المنخفض تحت ارتفاع الكاميرا
         عند نقطة العبور لا يحجبها. */
      for(let s=.12;s<=1.001;s+=.06){const cx=player.position.x+Math.sin(cameraYaw)*Math.cos(cameraPitch)*camDist*s,
          cz=player.position.z+Math.cos(cameraYaw)*Math.cos(cameraPitch)*camDist*s,
          cy=1.65+Math.sin(cameraPitch)*camDist*s;
        if(obstacles.some(o=>!(o.h&&cy>o.h+.35)&&cx>o.minX-.25&&cx<o.maxX+.25&&cz>o.minZ-.25&&cz<o.maxZ+.25)){dist=Math.max(2.2,camDist*(s-.09));break}}
      const horizontal=Math.cos(cameraPitch)*dist;const desired=new THREE.Vector3(player.position.x+Math.sin(cameraYaw)*horizontal,1.65+Math.sin(cameraPitch)*dist+(camDist-dist)*.3,player.position.z+Math.cos(cameraYaw)*horizontal);camera.position.lerp(desired,1-Math.exp(-5.5*dt));camera.lookAt(target);}
    near=null;let best=1e9;for(const m of missions){if(_has(state.done,m.id))continue;const d=Math.hypot(player.position.x-m.x,player.position.z-m.z);if(d<best){best=d;near=m}}nearDist=best;
    let fan=null,fd=1e9;npcAgents.forEach(n=>{if(n.idle)return;const d=n.mesh.position.distanceTo(player.position);if(d<fd){fd=d;fan=n.mesh}});
    window.__el6NearestFan=fan?{npc:fan,distance:fd}:null;
    ensureClubFacilities(); // بناء كسول: لا يفعل شيئًا إلا عند أول اقتراب من منطقة النادي
    nearClub=nearestClubPoint();
    $('el6Action').style.opacity=(nearClub||fd<3.2||near&&best<4.5)?'1':'.55';
    const atBall=practiceBall&&Math.hypot(player.position.x-practiceBall.position.x,player.position.z-practiceBall.position.z)<3.6;
    const doorDistance=Math.hypot(player.position.x-homeDoor.x,player.position.z-homeDoor.z);
    const bedDistance=Math.hypot(player.position.x-homeBed.x,player.position.z-homeBed.z);
    const tableDistance=Math.hypot(player.position.x-homeTable.x,player.position.z-homeTable.z);
    if(homeInside)$('el6Action').textContent=player.position.z>58.7?'🚪 اخرج':bedDistance<3.1?'🛏️ استرح':tableDistance<2.6?'🍲 تناول وجبة':'تفاعل';
    else $('el6Action').textContent=doorDistance<2.4?'🏠 ادخل بيتك':nearClub?nearClub.action:near&&best<3?'ابدأ المهمة':atBall?'⚽ سدد الكرة':fd<3.2?'💬 تحدث مع المشجع':near&&best<4.5?'ابدأ المهمة':'تفاعل'; /* v13: نفس أولوية interact */
    missions.forEach(m=>{if(m.marker){m.marker.rotation.y+=dt*.65;const pulse=1+Math.sin(performance.now()*.003+m.x)*.055;m.marker.scale.setScalar(pulse)}});
    if(homeMarker){homeMarker.rotation.z+=dt*.55;homeMarker.scale.setScalar(1+Math.sin(performance.now()*.003)*.06)}
    clubMarkers.forEach((ring,i)=>{ring.rotation.z+=dt*.7;ring.scale.setScalar(1+Math.sin(performance.now()*.0035+i*2.1)*.07)});
    if(clubBeacon){clubBeacon.rotation.y+=dt*.6;clubBeacon.scale.setScalar(1+Math.sin(performance.now()*.003)*.06)}
    renderer.render(scene,camera);
    /* v13: جودة تكيّفية للتابلت — لو الإطارات تقيلة نخفّض الدقة ثم الظل بدل تقطيع دائم */
    if(dt>0){loop._ema=(loop._ema||dt)*.95+dt*.05;
      if(loop._ema>.034&&!loop._q1){loop._q1=1;renderer.setPixelRatio(1);resize()}
      else if(loop._ema>.05&&loop._q1&&!loop._q2){loop._q2=1;renderer.shadowMap.enabled=false;
        scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}}
  }
  const _keyMap={w:'forward',W:'forward',ArrowUp:'forward',s:'back',S:'back',ArrowDown:'back',a:'left',A:'left',ArrowLeft:'left',d:'right',D:'right',ArrowRight:'right'};
  document.addEventListener('keydown',e=>{if(!active)return;const k=typeof e.key==='string'?e.key:'';if(k==='Shift'){keys.sprint=true;return}if(_keyMap[k]){keys[_keyMap[k]]=true;e.preventDefault()}});
  document.addEventListener('keyup',e=>{const k=typeof e.key==='string'?e.key:'';if(k==='Shift'){keys.sprint=false;return}if(_keyMap[k])keys[_keyMap[k]]=false});
  root.querySelectorAll('[data-move]').forEach(b=>{const k=b.dataset.move;if(!_has(['forward','back','left','right'],k))return;const on=e=>{e.preventDefault();keys[k]=true};const off=e=>{e.preventDefault();keys[k]=false};b.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(t=>b.addEventListener(t,off))});
  canvas.addEventListener('pointerdown',e=>{if(!active)return;lookPointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(!lookPointer)return;const dx=e.clientX-lookPointer.x,dy=e.clientY-lookPointer.y;lookPointer={x:e.clientX,y:e.clientY};if(firstPerson){viewYaw-=dx*.004;viewPitch=THREE.MathUtils.clamp(viewPitch-dy*.003,-1.15,1.15)}else{cameraYaw-=dx*.006;cameraPitch=THREE.MathUtils.clamp(cameraPitch-dy*.003,.12,.82)}});
  canvas.addEventListener('pointerup',()=>lookPointer=null);canvas.addEventListener('pointercancel',()=>lookPointer=null);
  const sprintButton=$('el6Sprint');sprintButton.addEventListener('pointerdown',e=>{e.preventDefault();sprintHeld=true;sprintButton.style.transform='scale(.95)'});['pointerup','pointercancel','pointerleave'].forEach(t=>sprintButton.addEventListener(t,e=>{e.preventDefault();sprintHeld=false;sprintButton.style.transform=''}));
  launch.addEventListener('click',start);root.querySelectorAll('[data-target]').forEach(b=>{b.classList.toggle('active',b.dataset.target===state.target);b.addEventListener('click',()=>{state.target=b.dataset.target;root.querySelectorAll('[data-target]').forEach(x=>x.classList.toggle('active',x===b));save();showToast('🎯 التصويب: '+({left:'يسار',center:'المنتصف',right:'يمين'}[state.target]))})});$('el6View').addEventListener('click',()=>{if(active)setPerspective()});$('el6Exit').addEventListener('click',stop);$('el6Action').addEventListener('click',interact);addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop()});
  // خطاف اختبار/تشخيص: حالة الحياة، هل بُنيت مرافق النادي كسولًا، نقل فوري، وتفاعل برمجي
  window.__lifeDebug={
    get state(){return state},
    get clubBuilt(){return clubBuilt},
    buildClub:()=>ensureClubFacilities(true),
    teleport:(x,z)=>{if(player){player.position.set(x,0,z);vel.set(0,0,0)}return player?[player.position.x,player.position.z]:null},
    pos:()=>player?[player.position.x,player.position.z]:null,
    interact,
    points:clubPoints.map(p=>({id:p.id,name:p.name,x:p.x,z:p.z})),
    career:()=>{try{const cs=(typeof S!=='undefined')?S:null;return cs?{energy:cs.energy,morale:cs.morale}:null}catch(_){return null}},
    groundY,nearDist:()=>nearDist,missions:missions.map(m=>({id:m.id,x:m.x,z:m.z}))
  };
  drawMissions();
})();