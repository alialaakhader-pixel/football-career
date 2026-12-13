import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

(() => {
  'use strict';
  const STORE='el6_life_v1';
  const saved=(()=>{try{return JSON.parse(localStorage.getItem(STORE))||{}}catch(_){return {}}})();
  const state={xp:Math.max(0,saved.xp||0),level:Math.max(1,saved.level||1),done:saved.done||[],cash:saved.cash||250,popularity:Math.max(0,Math.min(1000,saved.popularity||0)),talked:saved.talked||[],lastBonus:saved.lastBonus||'',trainingShots:Math.max(0,saved.trainingShots||0),trainingGoals:Math.max(0,saved.trainingGoals||0),trainingStreak:Math.max(0,saved.trainingStreak||0),target:['left','center','right'].includes(saved.target)?saved.target:'center',homeRested:Math.max(0,saved.homeRested||0),homeMeals:Math.max(0,saved.homeMeals||0),fitness:Number.isFinite(saved.fitness)?Math.max(0,Math.min(100,saved.fitness)):50,morale:Number.isFinite(saved.morale)?Math.max(0,Math.min(100,saved.morale)):60,club:(saved.club&&typeof saved.club==='object'&&!Array.isArray(saved.club))?saved.club:{}};
  const missions=[
    {id:'park',name:'زيارة الحديقة',desc:'امشِ إلى الحديقة العامة وخذ استراحة',reward:120,x:0,z:-34,color:0x63e68c,icon:'🌳',fame:5},
    {id:'pitch',name:'تدريب إضافي',desc:'اذهب إلى ملعب التدريب',reward:180,x:31,z:8,color:0xffd35b,icon:'⚽',fame:12},
    {id:'cafe',name:'استراحة اللاعب',desc:'قابل صديقك عند المقهى',reward:100,x:-31,z:9,color:0xff9b58,icon:'☕',fame:8},
    {id:'coach',name:'موعد مع المدرب',desc:'قابل المدرب بجوار النادي',reward:220,x:0,z:42,color:0x67c9ff,icon:'🧢',fame:18}
  ];
  const style=document.createElement('style');
  style.textContent=`
  #el6LifeBtn{position:fixed;z-index:9998;left:12px;right:auto;bottom:calc(36px + env(safe-area-inset-bottom,0px));border:2px solid #35c4ff;border-radius:13px;padding:10px 13px;background:linear-gradient(135deg,#0d3a6e,#07111f);color:#bfe9ff;font-weight:900;font:900 13px system-ui,Tahoma,sans-serif;box-shadow:0 8px 28px #000b;min-height:44px;max-width:48vw;touch-action:manipulation}#el6LifeBtn:active{transform:scale(.97)}
  /* زر «حياة اللاعب 2.0» (#el6lpBtn من career-life-plus) يُرصّ فوق زر العالم أسفل اليسار،
     حتى لا يغطي أيٌّ منهما زر «ابدأ المباراة» في البطاقة الرئيسية يمينًا على التابلت والموبايل الأفقي */
  body #el6lpBtn{left:12px;right:auto;bottom:calc(88px + env(safe-area-inset-bottom,0px));max-width:48vw;padding:8px 11px;font-size:12.5px}
  #el6Life{position:fixed;inset:0;z-index:180;background:#07111c;color:#f4f7fb;display:none;font-family:system-ui,Tahoma,sans-serif;direction:rtl}
  #el6Life.open{display:block}#el6Life canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
  #el6Hud{position:absolute;top:env(safe-area-inset-top,8px);right:10px;left:10px;display:flex;justify-content:space-between;gap:8px;pointer-events:none}
  .el6Panel{background:#071321d9;border:1px solid #d6b45b66;border-radius:13px;padding:9px 12px;backdrop-filter:blur(8px);box-shadow:0 5px 20px #0008}
  #el6Mission{position:absolute;top:75px;right:10px;width:min(280px,68vw);font-size:13px;line-height:1.6}
  #el6Mission b{color:#ffe08a}#el6View{position:absolute;top:12px;left:78px;border:1px solid #d8bd78;background:#17263b;color:#ffe08a;border-radius:12px;padding:10px 12px;font-weight:900;z-index:4}\n  #el6Exit{position:absolute;top:12px;left:12px;border:1px solid #ffffff55;background:#17263b;color:white;border-radius:12px;padding:10px 13px;font-weight:800}
  #el6Controls{position:absolute;left:14px;bottom:18px;display:grid;grid-template-columns:56px 56px 56px;grid-template-rows:56px 56px;gap:5px;touch-action:none}#el6Sprint{position:absolute;left:18px;bottom:146px;border:1px solid #ffe08a;background:#152b40e8;color:#ffe08a;border-radius:13px;padding:10px 14px;font-weight:900;touch-action:none}#el6Stamina{height:5px;width:116px;background:#24394c;border-radius:9px;overflow:hidden;margin-top:5px}#el6StaminaFill{height:100%;width:100%;background:linear-gradient(90deg,#48e29b,#c5e86b);border-radius:9px;transition:width .12s}#el6World{touch-action:none}
  #el6Controls button{border:1px solid #ffffff55;background:#0b1b2dcc;color:white;border-radius:15px;font-size:22px;font-weight:900;touch-action:none}
  #el6Controls [data-move=forward]{grid-column:2;grid-row:1}#el6Controls [data-move=left]{grid-column:1;grid-row:2}#el6Controls [data-move=back]{grid-column:2;grid-row:2}#el6Controls [data-move=right]{grid-column:3;grid-row:2}
  #el6Action{position:absolute;right:18px;bottom:30px;border:0;border-radius:50%;width:78px;height:78px;background:linear-gradient(145deg,#ffe58a,#c38b2b);color:#231807;font-weight:1000;font-size:13px;box-shadow:0 5px 0 #79541d}#el6Aim{position:absolute;right:14px;bottom:120px;display:flex;gap:6px;padding:6px;border:1px solid #d6b45b88;border-radius:14px;background:#071321e8;z-index:3}#el6Aim button{border:1px solid #ffffff35;border-radius:10px;background:#182b40;color:#e9f2fb;padding:9px 11px;font-weight:800;font-size:12px}#el6Aim button.active{background:#e8bd59;color:#211707;border-color:#ffe08a}#el6TrainingStats{margin-top:7px;color:#d9e7f1;font-size:12px}
  #el6Toast{position:absolute;left:50%;top:43%;transform:translate(-50%,-50%);background:#071321ed;border:1px solid #ffe08a;border-radius:15px;padding:16px 20px;text-align:center;display:none;max-width:85%;font-weight:800}
  #el6Toast.show{display:block}@media(min-width:850px){#el6Controls{left:30px;bottom:30px}#el6Mission{top:86px;width:300px}}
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
    <div id="el6Aim"><button data-target="left">◀ يسار</button><button data-target="center">وسط</button><button data-target="right">يمين ▶</button></div><button id="el6Action">تفاعل</button><div id="el6Toast"></div>`;
  document.body.appendChild(root);
  const $=id=>document.getElementById(id),canvas=$('el6World');
  let renderer,scene,camera,player,clock,raf=0,active=false,near=null,toastTimer=0,lifeAssets={},playerMixer=null,playerActions={},photoBusy=false,photoCount=0,phoneProp=null,phoneHand=null,phoneArm=null,armRest=null,firstPerson=false,fpHands=null,viewYaw=0,viewPitch=0,cameraYaw=0,cameraPitch=.42,lookPointer=null,obstacles=[],npcAgents=[],traffic=[],stamina=100,dayClock=.28,sunLight=null,hemiLight=null,practiceBall=null,ballFlight=null,lastShotAt=0,practiceGoals=[],practiceKeeper=null,sprintHeld=false,homeInside=false,homeMarker=null;
  const homeDoor={x:-36,z:61.5},homeBed={x:-38.2,z:52.4},homeTable={x:-33.4,z:56.7};
  /* مرافق نادي EL6 شرق نقطة المدرب: ثلاث نقاط تفاعل أمام واجهة المبنى (x=22).
     cool = فترة الانتظار بالثواني قبل تكرار النشاط نفسه (تُحفظ في state.club). */
  const clubPoints=[
    {id:'locker',name:'غرفة الملابس',icon:'👕',action:'👕 تجهيز في غرفة الملابس',x:20.3,z:34,color:0x35c4ff,cool:180,xp:20,life:{morale:8},career:{energy:3,morale:6},msg:'تجهزت ولبست طقم المباراة'},
    {id:'gym',name:'الجيم',icon:'💪',action:'💪 تمرين في الجيم',x:20.3,z:40,color:0x63e68c,cool:240,xp:30,life:{fitness:6,morale:2},career:{energy:-6,morale:2},stamina:-15,msg:'أنهيت تمرين قوة في الجيم'},
    {id:'tunnel',name:'نفق الملعب',icon:'🏟️',action:'🏟️ ادخل نفق الملعب',x:20.3,z:46,color:0xffd35b,cool:300,xp:25,life:{morale:6,popularity:15},career:{energy:2,morale:8},msg:'دخلت نفق الملعب وسط هتاف الجمهور'}
  ];
  let clubBuilt=false,clubGroup=null,clubMarkers=[],clubBeacon=null,nearClub=null;
  const keys={forward:false,back:false,left:false,right:false,sprint:false},vel=new THREE.Vector3(),look=new THREE.Vector3();
  const mat=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  function box(parent,x,y,z,w,h,d,material){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
  /* ===== بيانات نقية (بلا THREE) — تُختبر في tests/life-fp.test.mjs =====
     LIFE_FP_PURE_START */
  // تدرّج بشرة متوازن: الأفتح فاتح فعلًا، والأدكن غنيّ دافئ (r>g>b) لا مسطّح/رمادي
  const LIFE_SKIN=['#f2cf9f','#f0c9a2','#e2b088','#cf9768','#b57a4e','#8f5a36','#653d24','#422818'];
  const LIFE_HAIR=['#17100c','#2a1a10','#4a2e1a','#7a5230','#b98b4e','#8a8a8a','#a83c1e','#e3d3a8'];
  const LIFE_HAIR_STYLES=['cap','fade','afro','long','bun','mohawk','curly','bald','hat'];
  const LIFE_SHIRTS=[0x2867a8,0x9a4a42,0x5b6b37,0x6d54a2,0xd4a017,0x1f8a70,0xe8e4da,0x27324a,0xc25e7a,0x3a7ca5];
  const LIFE_PANTS=[0x202c3d,0x3d3d44,0x6b5a44,0x2e4a3a,0x7a7f87,0x4a2e3a,0x1c1c22,0x8a6d4f];
  const LIFE_SHOES=[0x10151c,0xf2f2f2,0x8a2f1a,0x24558a,0x3a3a3a,0xd4a017];
  // ملف NPC حتمي متنوّع: أول 8 يغطّون تدرّج البشرة كله بترتيب مخلوط، ولا يتكرر الشكل
  function npcProfile(i){
    i=Math.abs(Math.floor(i)||0);
    const skinOrder=[2,6,0,4,7,1,5,3];
    const skinIdx=skinOrder[(i+Math.floor(i/8)*3)%8];
    return {
      skin:LIFE_SKIN[skinIdx],skinIdx,
      hair:LIFE_HAIR[(i*3+1)%LIFE_HAIR.length],
      hairStyle:LIFE_HAIR_STYLES[(i*4+Math.floor(i/9))%LIFE_HAIR_STYLES.length], // أول 9 = كل القصات
      shirt:LIFE_SHIRTS[(i*7+2)%LIFE_SHIRTS.length],
      pants:LIFE_PANTS[(i*5+1)%LIFE_PANTS.length],
      shoes:LIFE_SHOES[(i*5)%LIFE_SHOES.length],
      height:.93+((i*37)%13)/13*.14,          // 0.93..1.07
      build:.88+((i*53)%11)/11*.30,           // 0.88..1.18 (نحيف..عريض)
      longSleeves:i%3!==0,
      shorts:i%4===1,
      stripe:i%3===1
    };
  }
  // أوضاع اليدين في المنظور الأول: raise=ارتفاع الظهور، center=تقارب لوسط الشاشة،
  // fwd=امتداد للأمام، curl=انقباض الأصابع (0 مفتوحة..1 قبضة)، liftR=رفع إضافي لليمنى
  const FP_POSES={
    idle:   {raise:0,   center:0,   fwdL:0,   fwdR:0,   curlL:.25,curlR:.25,liftR:0,  liftL:0},
    ready:  {raise:.38, center:.15, fwdL:.1,  fwdR:.1,  curlL:.3, curlR:.3, liftR:0,  liftL:0},
    reach:  {raise:.78, center:.35, fwdL:.15, fwdR:1,   curlL:.3, curlR:.12,liftR:.35,liftL:0},
    grab:   {raise:.82, center:.4,  fwdL:.3,  fwdR:.85, curlL:.55,curlR:.9, liftR:.3, liftL:.1},
    hold:   {raise:.72, center:.75, fwdL:.45, fwdR:.45, curlL:.8, curlR:.8, liftR:.08,liftL:.08},
    phone:  {raise:.8,  center:.92, fwdL:.5,  fwdR:.5,  curlL:.72,curlR:.72,liftR:.16,liftL:.16},
    door:   {raise:.85, center:.3,  fwdL:.05, fwdR:.95, curlL:.3, curlR:.92,liftR:.42,liftL:0},
    sign:   {raise:.78, center:.7, fwdL:.55, fwdR:.55, curlL:.45,curlR:.68,liftR:.2, liftL:.14},
    wave:   {raise:.95, center:.1,  fwdL:0,   fwdR:.25, curlL:.3, curlR:.05,liftR:.95,liftL:0},
    gesture:{raise:.8,  center:.3,  fwdL:.35, fwdR:.6,  curlL:.2, curlR:.18,liftR:.45,liftL:.25}
  };
  const FP_ACTIONS=Object.keys(FP_POSES).filter(a=>a!=='idle'&&a!=='ready');
  function normalizeFpAction(a){return (typeof a==='string'&&FP_ACTIONS.includes(a))?a:'reach'}
  /* LIFE_FP_PURE_END */

  // خامات/هندسات مشتركة (أداء): لا خامة جديدة لكل مجسّم
  const _matCache=new Map(),_geoCache=new Map();
  function sharedMat(color,rough=.8){
    const k=color+'|'+rough;
    if(!_matCache.has(k))_matCache.set(k,new THREE.MeshStandardMaterial({color,roughness:rough,metalness:0}));
    return _matCache.get(k);
  }
  // بشرة: sheen دافئ خفيف يمنع تسطّح الدرجات الداكنة في الظل ويُبقي الفاتحة نظيفة
  function skinMat(color){
    const k='skin|'+color;
    if(!_matCache.has(k))_matCache.set(k,new THREE.MeshPhysicalMaterial({color,roughness:.58,metalness:0,sheen:.4,sheenRoughness:.6,sheenColor:new THREE.Color(0xffc9a3)}));
    return _matCache.get(k);
  }
  function capsuleGeo(r,len){const k='cap'+r+'_'+len;if(!_geoCache.has(k))_geoCache.set(k,new THREE.CapsuleGeometry(r,Math.max(.001,len),3,10));return _geoCache.get(k)}
  function sphereGeo(r){const k='sph'+r;if(!_geoCache.has(k))_geoCache.set(k,new THREE.SphereGeometry(r,14,11));return _geoCache.get(k)}
  function mesh(parent,geo,material,x=0,y=0,z=0,shadow=true){
    const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;
  }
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
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,2,8),mat(0x705036));trunk.position.set(x,1,z);scene.add(trunk);
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.25,1),mat(0x28774d));crown.position.set(x,2.7,z);crown.castShadow=true;scene.add(crown);
  }
  function lamp(x,z){
    box(scene,x,2.4,z,.12,4.8,.12,mat(0x202b39,.5,.65));
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),new THREE.MeshBasicMaterial({color:0xffe5a3}));bulb.position.set(x,4.9,z);scene.add(bulb);
  }
  /* شخصية حياة بنسب واقعية (~1.78م): رأس/رقبة/جذع مدبّب/أذرع بمفصل كوع/أرجل بركبة،
     وجه بسيط (عينان/أنف/حاجبان/فم/أذنان)، شعر/قصات وملابس وبنية متنوعة عبر opts.
     التوافق: userData.limbs=[رجل يسار، ذراع يسار، رجل يمين، ذراع يمين] كما كانت. */
  function makePerson(color=0x2867a8,opts={}){
    const prof=Object.assign(npcProfile(opts.seed||0),opts);
    if(opts.shirt===undefined&&color!==undefined)prof.shirt=color;
    const g=new THREE.Group();
    const skin=skinMat(prof.skin),hairM=sharedMat(prof.hair,.92),
      shirt=sharedMat(prof.shirt,.78),pants=sharedMat(prof.pants,.85),
      shoe=sharedMat(prof.shoes,.5),dark=sharedMat(0x1a1210,.6);
    const B=prof.build;
    // ---- أرجل: ورك -> فخذ -> ركبة -> ساق -> حذاء ----
    const legs=[],knees=[];
    for(const side of [-1,1]){
      const hip=new THREE.Group();hip.position.set(side*.095*B,.92,0);g.add(hip);
      const thighM=prof.shorts?skin:pants;
      mesh(hip,capsuleGeo(.072*B,.30),prof.shorts?shirt:pants,0,-.17,0); // شورت/بنطلون علوي
      if(prof.shorts)mesh(hip,capsuleGeo(.062*B,.16),skin,0,-.36,0);
      const knee=new THREE.Group();knee.position.y=-.44;hip.add(knee);
      mesh(knee,capsuleGeo(.052*B,.30),prof.shorts?skin:pants,0,-.19,0);
      const foot=mesh(knee,new THREE.BoxGeometry(.095,.085,.27),shoe,0,-.435,.05);
      mesh(knee,sphereGeo(.048),shoe,0,-.435,.17,false).scale.set(1,.85,1); // مقدمة حذاء مستديرة
      legs.push(hip);knees.push(knee);
    }
    // ---- جذع علوي (محور عند الخصر للانحناء/التنفس) ----
    const upper=new THREE.Group();upper.position.y=.98;g.add(upper);
    const U=y=>y-.98;
    const hips=mesh(upper,new THREE.CylinderGeometry(.135*B,.125*B,.20,12),pants,0,U(.97),0);hips.scale.z=.72;
    const torso=mesh(upper,new THREE.CylinderGeometry(.158*B,.122*B,.54,14),shirt,0,U(1.25),0);torso.scale.z=.66;
    const chest=mesh(upper,sphereGeo(.155*B),shirt,0,U(1.44),0);chest.scale.set(1,.72,.66);
    if(prof.stripe){const band=mesh(upper,new THREE.CylinderGeometry(.148*B,.14*B,.07,14),sharedMat(0xf4f1e8,.7),0,U(1.33),0,false);band.scale.z=.68}
    const collar=mesh(upper,new THREE.TorusGeometry(.062,.018,8,16),sharedMat(0x1c2733,.8),0,U(1.52),0,false);
    collar.rotation.x=Math.PI/2;
    mesh(upper,new THREE.CylinderGeometry(.042,.048,.11,10),skin,0,U(1.56),0,false); // رقبة
    // ---- رأس ووجه ----
    const head=new THREE.Group();head.position.y=U(1.60);upper.add(head);
    const skull=mesh(head,sphereGeo(.115),skin,0,.075,0);skull.scale.set(.92,1.12,.98);
    const jaw=mesh(head,sphereGeo(.082),skin,0,-.012,.018,false);jaw.scale.set(.86,.82,.88);
    for(const side of [-1,1]){
      mesh(head,sphereGeo(.0115),dark,side*.040,.088,.104,false);                    // عين
      const brow=mesh(head,new THREE.BoxGeometry(.034,.007,.008),hairM,side*.040,.118,.106,false);
      brow.rotation.z=side*-.08;
      const ear=mesh(head,sphereGeo(.021),skin,side*.104,.062,0,false);ear.scale.set(.45,.8,.65);
    }
    const nose=mesh(head,new THREE.ConeGeometry(.016,.045,8),skin,0,.048,.112,false);
    nose.rotation.x=Math.PI/2.25;
    mesh(head,new THREE.BoxGeometry(.036,.007,.006),sharedMat(0x7a4438,.6),0,-.018,.098,false); // فم
    // ---- شعر / قبعة ----
    const hairCapGeo=(r,theta)=>{const k='hair'+r+'_'+theta;
      if(!_geoCache.has(k))_geoCache.set(k,new THREE.SphereGeometry(r,16,12,0,Math.PI*2,0,theta));
      return _geoCache.get(k)};
    const capHair=(r,y,z,sy=1,theta=1.85)=>{
      const h=mesh(head,hairCapGeo(r,theta),hairM,0,y,z,false);
      h.scale.set(.97,sy,1.02);h.rotation.x=-.20;return h}; // خط شعر أمامي مرتفع
    switch(prof.hairStyle){
      case 'bald':break;
      case 'fade':capHair(.118,.108,-.010,.85,1.55);break;
      case 'afro':{const a=capHair(.150,.155,-.028,1.0,2.05);a.scale.x=1.06;break}
      case 'long':capHair(.122,.102,-.014,.98,1.95);
        {const back=mesh(head,capsuleGeo(.085,.26),hairM,0,-.10,-.085,false);back.scale.z=.55}break;
      case 'bun':capHair(.121,.106,-.012,.92,1.8);mesh(head,sphereGeo(.052),hairM,0,.205,-.075,false);break;
      case 'mohawk':{const m=mesh(head,new THREE.BoxGeometry(.035,.11,.21),hairM,0,.185,-.005,false);m.rotation.x=-.06}break;
      case 'curly':for(const [x,y,z] of [[0,.165,0],[-.07,.14,.03],[.07,.14,.03],[-.05,.15,-.06],[.05,.15,-.06],[0,.155,.062]])
        mesh(head,sphereGeo(.052),hairM,x,y,z,false);break;
      case 'hat':{const hatM=sharedMat(prof.shirt,.7);
        const dome=mesh(head,hairCapGeo(.124,1.45),hatM,0,.108,-.005,false);dome.scale.set(.98,.82,1.02);dome.rotation.x=-.08;
        const brim=mesh(head,new THREE.CylinderGeometry(.105,.115,.014,14),hatM,0,.105,.13,false);brim.scale.z=.75}break;
      default:capHair(.122,.104,-.014,.96); // cap
    }
    // ---- أذرع: كتف -> عضد -> كوع -> ساعد -> يد ----
    const arms=[],elbows=[];
    for(const side of [-1,1]){
      const sh=new THREE.Group();sh.position.set(side*.205*B,U(1.46),0);upper.add(sh);
      const cap=mesh(sh,sphereGeo(.072*B),shirt,0,-.01,0);cap.scale.set(1,1.05,1); // كمّ/كتف
      mesh(sh,capsuleGeo(.050*B,.20),prof.longSleeves?shirt:skin,0,-.16,0);
      const el=new THREE.Group();el.position.y=-.29;sh.add(el);
      mesh(el,capsuleGeo(.042*B,.19),prof.longSleeves?shirt:skin,0,-.13,0);
      const hand=mesh(el,sphereGeo(.045),prof.gloves?sharedMat(prof.gloves,.6):skin,0,-.295,.005,false);
      hand.scale.set(.82,1.25,.45);
      sh.rotation.z=side*.07; // ابتعاد طبيعي خفيف عن الجسم
      arms.push(sh);elbows.push(el);
    }
    g.scale.set(1,prof.height,1); // العرض مضمّن في النسب أصلًا
    g.userData.limbs=[legs[0],arms[0],legs[1],arms[1]];
    g.userData.parts={upper,head,torso,arms,elbows,legs,knees};
    g.userData.profile=prof;
    return g;
  }
  /* حركة طبيعية بلا سقوط: مشي بأرجحة متقابلة + ثني كوع/ركبة، وقوف بتنفس،
     جلوس بثني ورك/ركبة وتأرجح ساق، وتلويح عند الاقتراب. phase يتقدم مع السرعة. */
  function animatePerson(g,mode,phase,t,opts={}){
    const P=g&&g.userData&&g.userData.parts;if(!P)return;
    const {upper,head,arms,elbows,legs,knees}=P;
    if(mode==='sit'){
      legs[0].rotation.x=legs[1].rotation.x=-1.28;
      knees[0].rotation.x=1.12+Math.sin(t*1.7)*.10;      // تأرجح ساق هادئ
      knees[1].rotation.x=1.12+Math.sin(t*1.7+1.4)*.10;
      upper.rotation.x=.06+Math.sin(t*.9)*.015;
      head.rotation.x=opts.phone?.38:.08+Math.sin(t*.5)*.05;
      if(opts.phone){arms[0].rotation.x=-.55;arms[1].rotation.x=-.55;arms[0].rotation.z=.35;arms[1].rotation.z=-.35;
        elbows[0].rotation.x=elbows[1].rotation.x=-.85}
      else if(opts.wave){arms[1].rotation.z=2.45+Math.sin(t*6.5)*.38;arms[1].rotation.x=0;elbows[1].rotation.x=-.15;
        arms[0].rotation.x=-.18;arms[0].rotation.z=.07;elbows[0].rotation.x=-.35}
      else{arms[0].rotation.x=-.22+Math.sin(t*.8)*.04;arms[1].rotation.x=-.22+Math.cos(t*.8)*.04;
        arms[0].rotation.z=.12;arms[1].rotation.z=-.12;elbows[0].rotation.x=elbows[1].rotation.x=-.4}
      return;
    }
    const speed=opts.speed||0,amp=Math.min(.58,speed*.34),sw=Math.sin(phase)*amp;
    legs[0].rotation.x=sw;legs[1].rotation.x=-sw;
    knees[0].rotation.x=Math.max(0,-Math.cos(phase))*.75*Math.min(1,speed);
    knees[1].rotation.x=Math.max(0,Math.cos(phase))*.75*Math.min(1,speed);
    upper.position.y=.98+Math.abs(Math.sin(phase))*.022*Math.min(1,speed)+Math.sin(t*1.6)*.004;
    upper.rotation.x=Math.min(.14,speed*.035);           // ميل أمامي خفيف مع السرعة
    upper.rotation.y=Math.sin(phase)*.07*Math.min(1,speed);
    head.rotation.y=opts.lookYaw||Math.sin(t*.45)*.16;
    head.rotation.x=opts.phone?.34:Math.sin(t*.7)*.04;
    if(opts.wave){
      arms[1].rotation.z=2.5+Math.sin(t*6.5)*.4;arms[1].rotation.x=0;elbows[1].rotation.x=-.12;
      arms[0].rotation.x=-sw*.75;arms[0].rotation.z=.07;elbows[0].rotation.x=-.3;
    }else if(opts.phone){
      arms[0].rotation.x=-.5;arms[1].rotation.x=-.5;arms[0].rotation.z=.3;arms[1].rotation.z=-.3;
      elbows[0].rotation.x=elbows[1].rotation.x=-.9;
    }else{
      arms[0].rotation.x=-sw*.8;arms[1].rotation.x=sw*.8;
      arms[0].rotation.z=.07;arms[1].rotation.z=-.07;
      elbows[0].rotation.x=-.28-Math.abs(Math.cos(phase))*.32*Math.min(1,speed);
      elbows[1].rotation.x=-.28-Math.abs(Math.sin(phase))*.32*Math.min(1,speed);
    }
  }
  // تلوين NPC من نموذج GLTF (إن وُجد) ببشرة/شعر/ملابس متنوعة — دفاعي بالاسم، بلا كسر عند الغياب
  function restyleNpcClone(npc,prof){
    try{npc.traverse(n=>{
      if(!n.isMesh)return;
      const name=((n.name||'')+' '+(n.material&&n.material.name||'')).toLowerCase();
      const apply=m=>{if(!m||!m.color)return;
        if(/skin|body|head|face|hand|arm|leg/.test(name)&&!/shirt|pants|cloth/.test(name)){m.color.set(prof.skin);m.roughness=.58}
        else if(/hair/.test(name))m.color.set(prof.hair);
        else if(/shirt|top|cloth|jacket/.test(name))m.color.set(prof.shirt);
        else if(/pants|trouser|short|skirt/.test(name))m.color.set(prof.pants);
        else if(/shoe|boot/.test(name))m.color.set(prof.shoes);
      };
      n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone();
      if(Array.isArray(n.material))n.material.forEach(apply);else apply(n.material);
      n.castShadow=true;n.receiveShadow=true;
    })}catch(_){}
  }
  function avatarLook(){
    try{
      const av=(window.AVATAR&&window.AVATAR.on)?window.AVATAR
        :JSON.parse(localStorage.getItem(window.AVK||'legend_av')||'null');
      return av&&typeof av==='object'?av:null;
    }catch(_){return null}
  }
  /* محرّر الوجه (face-editor.js، عامل آخر): تطبيق دفاعي على شخصية المستخدم فقط.
     إن غاب أو رمى خطأً لا يتأثر وضع الحياة؛ يُعاد النداء عند كل بناء للعالم. */
  function applyFaceEditor(root){
    try{
      if(root&&window.FACE_EDITOR&&typeof window.FACE_EDITOR.applyTo==='function'){
        window.FACE_EDITOR.applyTo(root,THREE);return true;
      }
    }catch(e){console.warn('FACE_EDITOR applyTo failed',e)}
    return false;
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
        else if(/Body/.test(part)){m.color.copy(skin);m.roughness=.55;
          const lum=skin.r*.3+skin.g*.59+skin.b*.11;
          if(m.emissive)m.emissive.copy(skin).multiplyScalar(.10*(1-lum));}
        else if(/Hair/.test(part))m.color.copy(hair);
      };
      if(Array.isArray(n.material))n.material.forEach(apply);else apply(n.material);
      n.castShadow=true;n.receiveShadow=true;
    });
  }
  async function loadLifeAssets(){
    const loader=new GLTFLoader();
    const load=url=>new Promise((resolve,reject)=>loader.load(url,resolve,undefined,reject));
    await Promise.all([
      load('assets/models/life/city.gltf').then(g=>lifeAssets.city=g).catch(e=>console.warn('city asset',e)),
      load('assets/models/life/people.gltf').then(g=>lifeAssets.people=g).catch(e=>console.warn('people asset',e))
    ]);
    try{
      // G3D is a module that finishes loading asynchronously. Wait for its real player rig
      // before creating the life-mode avatar, otherwise the scene silently falls back to a boxy placeholder.
      const waitUntil=performance.now()+25000;
      while(window.G3D&&!window.G3D.ready&&!window.G3D.failed&&performance.now()<waitUntil){
        await new Promise(resolve=>setTimeout(resolve,80));
      }
      const rp=window.G3D&&window.G3D.rp;
      if(rp&&rp.scene){
        const model=SkeletonUtils.clone(rp.scene);
        const av=window.AVATAR&&window.AVATAR.on?window.AVATAR:(()=>{try{return JSON.parse(localStorage.getItem(window.AVK||'legend_av')||'null')}catch(_){return null}})();
        styleLifePlayer(model,av);
        const b=new THREE.Box3().setFromObject(model),sz=b.getSize(new THREE.Vector3()),s=2.05/Math.max(.001,sz.y);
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
    const manhole=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,.035,24),mat(0x555b5e,.8,.5));manhole.rotation.x=Math.PI/2;manhole.position.set(4,.09,15);scene.add(manhole);
    for(const [x,z] of [[-13,-8],[13,23],[-13,43]]){
      box(scene,x,.65,z,2.1,.14,.55,mat(0x684c32));for(const dx of [-.8,.8])box(scene,x+dx,.35,z,.12,.65,.12,mat(0x30363a));
      const bin= new THREE.Mesh(new THREE.CylinderGeometry(.32,.38,.9,12),mat(0x315b55));bin.position.set(x+(x<0?1:-1),.55,z+1.2);scene.add(bin);
    }
    // Distant skyline gives the street a believable city edge without expensive geometry.
    for(let i=0;i<14;i++){const x=(i%2?1:-1)*(34+(i%3)*7),z=-62+Math.floor(i/2)*19,h=12+(i%4)*5;building(x,z,9,11,h,[0x9c9b91,0xb6a78f,0x8f9da0][i%3],i%4===0)}
  }
  function collectPeople(){
    const root=lifeAssets.people&&lifeAssets.people.scene;if(!root)return [];
    const found=[],seen=new Set();
    root.traverse(o=>{
      if(!o.isGroup||!/^\d{2}_person(?:\.\d+)?$/.test(o.name))return;
      const id=o.name.slice(0,2);if(seen.has(id))return;
      seen.add(id);found.push(o);
    });
    return found.slice(0,6);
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
      head.position.set(wx,.72,-1.88);g.add(head);
      const tail=new THREE.Mesh(new THREE.BoxGeometry(.3,.14,.06),new THREE.MeshBasicMaterial({color:0xc52b2b}));
      tail.position.set(wx,.72,1.88);g.add(tail);
    }
    g.position.set(x,0,z);g.rotation.y=speed<0?Math.PI:0;scene.add(g);traffic.push({group:g,speed});
  }
  /* ===== يدان المنظور الأول =====
     تظهران فقط عند التفاعل (اقتراب/إمساك/باب/هاتف/توقيع/تلويح) وتنخفضان بهدوء غير ذلك.
     كفّ بعضلات إبهام، أصابع بثلاثة مفاصل وأظافر، إبهام بمفصلين، ساعد وكمّ بلون الطقم،
     ولون بشرة المستخدم من AVATAR. واجهة عامل المناطق: window.LIFE_FP (أسفل الملف). */
  const fp={action:null,t0:0,until:0,hold:false,pending:null,near:false,
    cur:Object.assign({},FP_POSES.idle)};
  function fpSkinColor(){const av=avatarLook();return (av&&av.skin)||'#c98a63'}
  function makeFpHand(side,skin,nail,sleeve){
    const arm=new THREE.Group();
    // ساعد + كمّ (يمتد لأسفل/نحو الكاميرا خارج الشاشة)
    const fore=new THREE.Group();fore.rotation.x=-.52;arm.add(fore);
    mesh(fore,capsuleGeo(.052,.16),sleeve,0,-.30,0,false);
    const cuff=mesh(fore,new THREE.CylinderGeometry(.056,.056,.05,12),sharedMat(0xd2b36b,.55),0,-.205,0,false);
    cuff.material=cuff.material.clone();cuff.material.depthTest=false;
    mesh(fore,capsuleGeo(.040,.12),skin,0,-.125,0,false);
    const wrist=mesh(fore,sphereGeo(.037),skin,0,-.04,0,false);wrist.scale.set(1,1,.72);
    // يد: كفّ + عضلات + أصابع مفصلية + أظافر (ظهر اليد +Z نحو الكاميرا، الكف -Z)
    const hand=new THREE.Group();hand.rotation.x=-.16;hand.rotation.y=side*-.10;arm.add(hand);
    const palm=mesh(hand,capsuleGeo(.041,.046),skin,0,.045,0,false);palm.scale.set(1.04,1,.44);
    const thenar=mesh(hand,sphereGeo(.030),skin,-side*.027,.026,-.008,false);thenar.scale.set(.8,1.3,.55);
    const hypo=mesh(hand,sphereGeo(.024),skin,side*.029,.030,-.006,false);hypo.scale.set(.75,1.15,.5);
    const fingerSpecs=[
      {len:[.036,.025,.020],r:.0092},{len:[.040,.028,.021],r:.0095},
      {len:[.037,.026,.020],r:.0090},{len:[.029,.020,.016],r:.0078}];
    const fingers=[];
    fingerSpecs.forEach((spec,i)=>{
      const base=new THREE.Group();
      base.position.set(side*[-.0315,-.0105,.0105,.0315][i],.092,.002);
      base.rotation.z=side*(i-1.5)*.045; // انتشار طبيعي خفيف
      hand.add(base);
      mesh(base,sphereGeo(spec.r*1.18),skin,0,0,.002,false); // مفصل/برجمة
      const joints=[];let parent=base;
      spec.len.forEach((L,j)=>{
        const joint=new THREE.Group();if(j>0)joint.position.y=spec.len[j-1];
        parent.add(joint);joints.push(joint);
        const r=spec.r*(1-j*.13);
        mesh(joint,capsuleGeo(r,Math.max(.004,L-r*1.1)),skin,0,L/2,0,false);
        if(j<2)mesh(joint,sphereGeo(r*1.08),skin,0,L,0,false);
        if(j===2){ // ظفر على ظهر السلامية الأخيرة
          const n=mesh(joint,sphereGeo(.0076),nail,0,L*.60,r*.80,false);
          n.scale.set(.95,1.4,.38);n.rotation.x=.28;
        }
        parent=joint;
      });
      fingers.push(joints);
    });
    // إبهام بمفصلين من قاعدة الكف نحو الداخل
    const thumbBase=new THREE.Group();thumbBase.position.set(-side*.040,.030,-.004);
    thumbBase.rotation.z=side*.68;thumbBase.rotation.x=-.30;hand.add(thumbBase);
    const thumbJoints=[];let tp=thumbBase;
    [.034,.028].forEach((L,j)=>{
      const joint=new THREE.Group();if(j>0)joint.position.y=.034;
      tp.add(joint);thumbJoints.push(joint);
      const r=.0105-j*.0015;
      mesh(joint,capsuleGeo(r,Math.max(.004,L-r*1.1)),skin,0,L/2,0,false);
      if(j===1){const n=mesh(joint,sphereGeo(.0082),nail,0,L*.58,r*.80,false);n.scale.set(1,1.35,.38);n.rotation.x=.28}
      tp=joint;
    });
    arm.userData={side,hand,fingers,thumbBase,thumbJoints};
    return arm;
  }
  function makeFirstPersonHands(){
    const rig=new THREE.Group();
    const skinC=new THREE.Color(fpSkinColor());
    const skin=skinMat(fpSkinColor()).clone();
    skin.depthTest=false;skin.userData.fpSkin=true;
    const nail=new THREE.MeshPhysicalMaterial({color:skinC.clone().lerp(new THREE.Color(0xf4dcc9),.6),
      roughness:.35,sheen:.5,sheenColor:new THREE.Color(0xffe4d0)});
    nail.depthTest=false;nail.userData.fpNail=true;
    const av=avatarLook();
    const sleeve=new THREE.MeshStandardMaterial({color:new THREE.Color((av&&av.kit)||window.__kitNow||'#24558a').multiplyScalar(.75),roughness:.85});
    sleeve.depthTest=false;sleeve.userData.fpSleeve=true;
    const left=makeFpHand(-1,skin,nail,sleeve),right=makeFpHand(1,skin,nail,sleeve);
    rig.add(left,right);
    // هاتف يُمسك باليدين (وضع phone)
    const phone=new THREE.Group();
    const pbody=mesh(phone,new THREE.BoxGeometry(.078,.158,.009),
      new THREE.MeshStandardMaterial({color:0x101820,metalness:.5,roughness:.3}),0,0,0,false);
    const screen=mesh(phone,new THREE.PlaneGeometry(.068,.144),
      new THREE.MeshBasicMaterial({color:0x8fd4f2}),0,0,.006,false);
    for(let i=0;i<3;i++)mesh(phone,new THREE.PlaneGeometry(.05-i*.009,.009),
      new THREE.MeshBasicMaterial({color:0xffffff}),-.004,.045-i*.03,.007,false);
    mesh(phone,new THREE.CircleGeometry(.007,12),new THREE.MeshBasicMaterial({color:0xffffff}),0,-.058,.007,false);
    phone.rotation.x=-.30;phone.visible=false;rig.add(phone);
    // ورقة وقلم (وضع sign): اليسرى تمسك الورقة واليمنى تكتب
    const paper=new THREE.Group();
    mesh(paper,new THREE.PlaneGeometry(.17,.115),
      new THREE.MeshStandardMaterial({color:0xf6f1e2,roughness:.9,side:THREE.DoubleSide}),0,0,0,false);
    for(let i=0;i<4;i++)mesh(paper,new THREE.PlaneGeometry(.13,.004),
      new THREE.MeshBasicMaterial({color:0x9aa4ae}),0,.035-i*.022,.002,false);
    paper.rotation.x=-1.02;paper.visible=false;rig.add(paper);
    const pen=new THREE.Group();
    mesh(pen,new THREE.CylinderGeometry(.0055,.0055,.125,8),
      new THREE.MeshStandardMaterial({color:0x14335e,roughness:.35,metalness:.3}),0,0,0,false);
    const tip=mesh(pen,new THREE.ConeGeometry(.0055,.02,8),
      new THREE.MeshStandardMaterial({color:0xd2b36b,metalness:.6,roughness:.3}),0,-.072,0,false);
    tip.rotation.x=Math.PI;
    pen.position.set(-.012,.075,-.018);pen.rotation.set(.5,0,.55);pen.visible=false;
    right.userData.hand.add(pen);
    // إضاءة ملء دافئة قصيرة المدى حتى تُقرأ البشرة بكل درجاتها دون إضاءة العالم
    const fill=new THREE.PointLight(0xffe2c4,.55,2.4,2);fill.position.set(0,.12,-.15);rig.add(fill);
    rig.traverse(n=>{if(n.isMesh){n.renderOrder=30;n.frustumCulled=false;
      if(n.material&&n.material.depthTest!==false){n.material=n.material.clone();n.material.depthTest=false}}});
    rig.userData={left,right,phone,paper,pen};
    rig.visible=false;
    return rig;
  }
  let fpColorKey='';
  function refreshFpColors(){
    if(!fpHands)return;
    const av=avatarLook(),key=fpSkinColor()+'|'+((av&&av.kit)||window.__kitNow||'');
    if(key===fpColorKey)return;fpColorKey=key;
    const skinC=new THREE.Color(fpSkinColor());
    fpHands.traverse(n=>{
      const m=n.material;if(!m||!m.userData)return;
      if(m.userData.fpSkin)m.color.copy(skinC);
      else if(m.userData.fpNail)m.color.copy(skinC).lerp(new THREE.Color(0xf4dcc9),.6);
      else if(m.userData.fpSleeve)m.color.set((av&&av.kit)||window.__kitNow||'#24558a').multiplyScalar(.75);
    });
  }
  function ensureFpHands(){
    if(!camera)return null;
    if(!fpHands)fpHands=makeFirstPersonHands();
    if(fpHands.parent!==camera)camera.add(fpHands);
    refreshFpColors();
    return fpHands;
  }
  /* إظهار اليدين لفعل تفاعل. action: reach|grab|hold|phone|door|sign|wave|gesture
     opts: {dur: مللي ثانية قبل الانخفاض (افتراضي 2200), hold: إبقاء حتى hideHands()}
     يعيد false إن لم نكن في المنظور الأول (يُحفظ كطلب معلّق لثوانٍ عند التبديل إليه). */
  function showHands(action,opts={}){
    try{
      action=normalizeFpAction(action);
      if(!active||!firstPerson){fp.pending={action,opts:opts||{},at:performance.now()};return false}
      ensureFpHands();
      fp.action=action;fp.t0=performance.now();
      fp.hold=!!(opts&&opts.hold);
      fp.until=fp.t0+Math.max(300,(opts&&opts.dur)||2200);
      return true;
    }catch(_){return false}
  }
  function hideHands(){fp.action=null;fp.pending=null;return true}
  function updateFpHands(dt){
    if(!fpHands)return;
    const now=performance.now();
    const explicit=fp.action&&(fp.hold||now<fp.until);
    if(fp.action&&!explicit)fp.action=null;
    const target=explicit?FP_POSES[fp.action]:(firstPerson&&fp.near?FP_POSES.ready:FP_POSES.idle);
    const k=1-Math.exp(-7*dt);
    for(const key in fp.cur)fp.cur[key]+=(target[key]-fp.cur[key])*k;
    const c=fp.cur,elapsed=explicit?(now-fp.t0)/1000:0;
    // تجاوزات حركية حسب الفعل: إمساك بعد مدّ، لفّ مقبض باب، كتابة، تلويح
    let curlL=c.curlL,curlR=c.curlR,twistR=0,waveZ=0,signX=0,signY=0;
    if(explicit&&fp.action==='reach')curlR=.12+Math.min(1,Math.max(0,elapsed-.42)/.35)*.78;
    if(explicit&&fp.action==='door'){twistR=Math.sin(Math.min(1,elapsed/1.1)*Math.PI)*.85;curlR=.92}
    if(explicit&&fp.action==='sign'){signX=Math.sin(elapsed*7.5)*.016;signY=Math.cos(elapsed*7.5)*.007}
    if(explicit&&fp.action==='wave')waveZ=Math.sin(elapsed*6.8)*.38;
    const speedF=Math.min(1,Math.hypot(vel.x,vel.z)/4);
    const bob=Math.sin(now*.009)*speedF*.02*(c.raise>.05?1:0);
    const sway=Math.sin(now*.0045)*speedF*.008;
    for(const arm of [fpHands.userData.left,fpHands.userData.right]){
      const side=arm.userData.side;
      const fwd=side<0?c.fwdL:c.fwdR,lift=side<0?c.liftL:c.liftR;
      arm.position.set(
        side*(.38-.31*c.center)+sway+(side>0?signX:0),
        -.66+.40*c.raise+lift*.22+bob*(side<0?1:-.7)+(side>0?signY:0),
        -.58-.17*fwd);
      arm.rotation.set(.42-.62*c.raise-(side>0?twistR*.35:0),
        side*(.28-.22*c.center),
        side*-.10+(side>0?waveZ:0)+(side>0?twistR*.5:0));
      const curl=side<0?curlL:curlR;
      arm.userData.fingers.forEach((joints,i)=>{
        const f=curl*(0.92+i*.05); // الخنصر ينقبض أكثر قليلًا
        joints.forEach((joint,j)=>{joint.rotation.x=-f*[1.12,.95,.68][j]});
      });
      arm.userData.thumbBase.rotation.z=side*(.68-.34*curl);
      arm.userData.thumbJoints.forEach((joint,j)=>{joint.rotation.x=-curl*[.55,.7][j]});
    }
    const {phone,paper,pen}=fpHands.userData;
    phone.visible=explicit&&fp.action==='phone'&&c.raise>.35;
    if(phone.visible)phone.position.set(0,-.64+.40*c.raise+c.liftR*.22,-.56);
    paper.visible=explicit&&fp.action==='sign'&&c.raise>.35;
    pen.visible=paper.visible;
    if(paper.visible)paper.position.set(-.075,-.63+.40*c.raise,-.55);
    fpHands.visible=firstPerson&&(c.raise>.03||!!explicit);
  }
  function setPerspective(on){
    const want=typeof on==='boolean'?on:!firstPerson;
    if(want===firstPerson&&active)return firstPerson;
    firstPerson=want;$('el6View').textContent=firstPerson?'🎥 منظور ثالث':'👁 منظور أول';
    if(player)player.visible=!firstPerson;
    if(firstPerson){
      viewYaw=cameraYaw;camera.position.set(player?player.position.x:0,1.64,player?player.position.z:0);
      camera.rotation.order='YXZ';camera.rotation.set(viewPitch,viewYaw,0);
      ensureFpHands();
      if(fp.pending&&performance.now()-fp.pending.at<5000)showHands(fp.pending.action,fp.pending.opts);
      fp.pending=null;
    }else{cameraYaw=viewYaw;hideHands();if(fpHands)fpHands.visible=false;camera.rotation.set(0,0,0)}
    return firstPerson;
  }
  function buildWorld(){
    obstacles=[];npcAgents=[];traffic=[];clubBuilt=false;clubGroup=null;clubMarkers=[];clubBeacon=null;nearClub=null;
    scene=new THREE.Scene();scene.background=new THREE.Color(0x91b7cf);scene.fog=new THREE.Fog(0x91b7cf,45,155);
    hemiLight=new THREE.HemisphereLight(0xcde6ff,0x6a5138,2);scene.add(hemiLight);
    sunLight=new THREE.DirectionalLight(0xffe0ad,2.1);sunLight.position.set(-35,65,-20);sunLight.castShadow=true;sunLight.shadow.mapSize.set(1024,1024);sunLight.shadow.camera.left=-70;sunLight.shadow.camera.right=70;sunLight.shadow.camera.top=70;sunLight.shadow.camera.bottom=-70;scene.add(sunLight);
    const ground=box(scene,0,-.4,0,150,.7,150,mat(0x9b9b83));ground.receiveShadow=true;
    box(scene,0,-.02,0,13,.08,150,mat(0x303a43));box(scene,0,.03,0,.22,.02,150,mat(0xe7d28d));
    box(scene,-12,.02,0,10,.12,150,mat(0xc0b7a2));box(scene,12,.02,0,10,.12,150,mat(0xc0b7a2));
    if(lifeAssets.city){
      const city=SkeletonUtils.clone(lifeAssets.city.scene),cb=new THREE.Box3().setFromObject(city),cs=cb.getSize(new THREE.Vector3());
      const scale=125/Math.max(cs.x,cs.z,1);city.scale.setScalar(scale);city.position.set(0,-cb.min.y*scale,0);
      city.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true}});scene.add(city);
    }else{
      for(let z=-65;z<=65;z+=20){building(-27,z,15,16,9+(z%3)*.4,0xc6bba5,z%40===0);building(27,z,15,16,11,0x9daec0,z%40!==0)}
    }
    for(let z=-65;z<=65;z+=20){tree(-15,z+6);tree(15,z-6);lamp(-8,z);lamp(8,z+9)}
    building(-42,-34,14,18,8,0xc9b08a,true);building(42,37,17,18,13,0xa5b5c4,false);
    // small training pitch and neighborhood park
    box(scene,31,.12,8,23,.2,32,mat(0x28794a));for(let z=-6;z<23;z+=3)box(scene,31,.23,z,22,.025,.035,mat(0xe8f1d9));
    // Playable training pitch with a goal frame, net and a physical football.
    for(const x of [19.8,42.2])box(scene,x,.25,8,.055,.08,32,mat(0xf4f0dc));
    for(const z of [-7.8,23.8])box(scene,31,.25,z,22,.08,.055,mat(0xf4f0dc));
    const goal=new THREE.Group(),goalMat=mat(0xf4f4ed,.35,.12);
    for(const x of [-3.65,3.65]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,2.45,12),goalMat);post.position.set(x,1.22,0);goal.add(post)}
    const bar=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,7.3,12),goalMat);bar.rotation.z=Math.PI/2;bar.position.y=2.42;goal.add(bar);
    for(let x=-3.5;x<=3.5;x+=.7){const net=new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,0,.2),new THREE.Vector3(x,2.3,2.2)]),new THREE.LineBasicMaterial({color:0xdde5e8,transparent:true,opacity:.55}));goal.add(net)}
    goal.position.set(31,0,-7.5);scene.add(goal);practiceGoals.push(goal);
    practiceKeeper=makePerson(0xd46b34,{seed:5,gloves:0xf2f2f2,shorts:true,longSleeves:false,build:1.08,height:.97});practiceKeeper.position.set(31,0,-6.35);scene.add(practiceKeeper);
    practiceBall=new THREE.Mesh(new THREE.SphereGeometry(.34,24,18),new THREE.MeshStandardMaterial({color:0xf7f7f2,roughness:.52}));practiceBall.position.set(31,.36,13);practiceBall.castShadow=true;scene.add(practiceBall);ballFlight=null;
    box(scene,0,.12,-34,28,.2,22,mat(0x477b50));for(let i=0;i<7;i++)tree(-11+i*3.6,-40+(i%2)*9);
    const people=collectPeople();
    const npcSpawns=[[-9,-12],[-4,-15],[3,-11],[9,-17],[-12,19],[12,26],[-6,38],[7,43]];
    for(let i=0;i<npcSpawns.length;i++){
      const prof=npcProfile(i);let npc;
      if(people.length){
        npc=SkeletonUtils.clone(people[i%people.length]);
        restyleNpcClone(npc,prof);
        const bb=new THREE.Box3().setFromObject(npc),ss=bb.getSize(new THREE.Vector3()),sc=1.72/Math.max(ss.y,.01);
        npc.scale.set(sc*prof.build,sc*prof.height,sc*prof.build);npc.position.y=-bb.min.y*sc*prof.height;
      }else npc=makePerson(prof.shirt,Object.assign({seed:i},prof));
      const [sx,sz]=npcSpawns[i];npc.position.set(sx,npc.position.y,sz);scene.add(npc);
      npc.userData.npc=true;npc.userData.fan=true;npc.userData.fanId='fan-'+i;
      const lane=i%2===0?1:-1;
      npcAgents.push({mesh:npc,phase:i*1.7,speed:.55+(i%3)*.16,mode:'walk',profile:prof,
        points:[[sx,sz],[sx+lane*(1.8+i%2),sz+2.8],[sx-lane*1.1,sz+5.2]],index:1,baseY:npc.position.y});
    }
    // جالسون على مقاعد الشارع (أحدهما على هاتفه) — إيماءات طبيعية وتلويح عند الاقتراب
    for(const [i,bx,bz,face,phone] of [[8,-13,-8,1,false],[9,13,23,-1,true]]){
      const prof=npcProfile(i);
      const npc=makePerson(prof.shirt,Object.assign({seed:i},prof));
      npc.position.set(bx,.66-.92*prof.height,bz+face*.10); // الورك على حافة المقعد، وجهه على طول الشارع
      npc.rotation.y=face>0?0:Math.PI;
      scene.add(npc);
      npc.userData.npc=true;npc.userData.fan=true;npc.userData.fanId='fan-'+i;
      npcAgents.push({mesh:npc,phase:i*1.7,speed:0,mode:'sit',phone,profile:prof,
        points:[[bx,bz]],index:0,baseY:npc.position.y,faceYaw:npc.rotation.y});
    }
    // parked cars
    for(const [x,z,c] of [[-6,-19,0x315f91],[6,29,0x9e3434],[-7,48,0xd7d9dc]]){
      const car=new THREE.Group();box(car,0,.7,0,2.1,.8,4,mat(c,.4,.2));box(car,0,1.25,-.25,1.65,.55,1.8,mat(0x8fb9ca,.2,.2));
      for(const wx of [-.9,.9])for(const wz of [-1.25,1.25]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.18,14),mat(0x11151a));wheel.rotation.z=Math.PI/2;wheel.position.set(wx,.35,wz);car.add(wheel)}
      car.position.set(x,0,z);scene.add(car);
      obstacles.push({minX:x-1.55,maxX:x+1.55,minZ:z-2.25,maxZ:z+2.25});
    }
    addStreetDetails();
    buildPlayerHome();
    // علامة إرشادية رخيصة لمرافق النادي فقط — المبنى نفسه يُبنى كسولًا عند أول اقتراب (ensureClubFacilities)
    clubBeacon=new THREE.Group();
    const beaconRing=new THREE.Mesh(new THREE.TorusGeometry(1.5,.13,8,28),new THREE.MeshBasicMaterial({color:0x35c4ff}));
    beaconRing.rotation.x=Math.PI/2;beaconRing.position.y=.18;clubBeacon.add(beaconRing);
    const beaconBeam=new THREE.Mesh(new THREE.CylinderGeometry(.06,.2,3.2,10),new THREE.MeshBasicMaterial({color:0x35c4ff,transparent:true,opacity:.4}));
    beaconBeam.position.y=1.7;clubBeacon.add(beaconBeam);
    clubBeacon.position.set(20.3,0,40);scene.add(clubBeacon);
    addTrafficCar(-3.2,-58,0x285b88,5.2);addTrafficCar(3.2,22,0x9c3932,-4.4);
    if(lifeAssets.player)player=lifeAssets.player;
    else{
      const av=avatarLook();
      const hairStyles=['cap','fade','bald','afro','mohawk','long','curly'];
      player=makePerson(new THREE.Color((av&&av.kit)||window.__kitNow||'#24558a').getHex(),{
        seed:3,skin:(av&&av.skin)||'#c98a63',hair:(av&&av.hair)||'#24170f',
        hairStyle:hairStyles[Math.max(0,Math.min(6,Math.round((av&&av.style)||0)))],
        pants:0x17243a,shoes:0x17191d,shorts:true,longSleeves:false,
        height:(av&&av.h)||1,build:(av&&av.b)||1});
    }
    player.position.set(0,0,55);player.visible=true;scene.add(player);
    applyFaceEditor(player); // دفاعي: وجه المستخدم من محرّر الوجه إن وُجد
    camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.08,240);
    camera.position.set(0,5,64);camera.rotation.order='YXZ';
    scene.add(camera); // ضروري حتى تُرسم يدا المنظور الأول (أطفال الكاميرا)
    firstPerson=false;fpHands=null;fpColorKey='';hideHands();fp.cur=Object.assign({},FP_POSES.idle);
    const viewBtn=$('el6View');if(viewBtn)viewBtn.textContent='👁 منظور أول';
    clock=new THREE.Clock();
    missions.forEach(m=>{if(state.done.includes(m.id))return;const p=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(1.25,.13,8,24),mat(m.color,.4,.2));ring.rotation.x=Math.PI/2;ring.position.y=.16;p.add(ring);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.05,.18,2.6,10),new THREE.MeshBasicMaterial({color:m.color,transparent:true,opacity:.42}));beam.position.y=1.4;p.add(beam);p.position.set(m.x,0,m.z);scene.add(p);m.marker=p});
  }
  function buildPlayerHome(){
    const wall=mat(0xd6c7ad),wood=mat(0x65452f),darkWood=mat(0x342a25),glass=mat(0x7bb3c9,.22,.12);
    box(scene,-36,.12,55,10,.24,10,mat(0x9c8061));
    box(scene,-36,.27,50.08,10,.3,.2,wall);
    box(scene,-41,.27,55,.2,.3,10,wall);box(scene,-31,.27,55,.2,.3,10,wall);
    box(scene,-39.3,2.05,60,3.4,3.8,.25,wall);box(scene,-32.7,2.05,60,3.4,3.8,.25,wall);
    box(scene,-37.6,2.05,60,.18,4,.3,wood);box(scene,-34.4,2.05,60,.18,4,.3,wood);box(scene,-36,4.02,60,3.4,.18,.3,wood);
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
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),new THREE.MeshBasicMaterial({color:0xffe6a8}));bulb.position.set(-36,3.95,55);scene.add(bulb);
    const light=new THREE.PointLight(0xffdca0,8,13);light.position.set(-36,3.65,55);scene.add(light);
    for(const [x,z] of [[-40,58],[-32,58]]){const pot=new THREE.Mesh(new THREE.CylinderGeometry(.22,.28,.42,12),mat(0x9b593b));pot.position.set(x,.48,z);scene.add(pot);const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(.48,1),mat(0x327b50));leaf.position.set(x,1,z);scene.add(leaf)}
    obstacles.push(
      {minX:-41.35,maxX:-40.65,minZ:49.8,maxZ:60.2},
      {minX:-31.35,maxX:-30.65,minZ:49.8,maxZ:60.2},
      {minX:-41.2,maxX:-30.8,minZ:49.72,maxZ:50.42},
      {minX:-41.2,maxX:-37.55,minZ:59.7,maxZ:60.35},
      {minX:-34.45,maxX:-30.8,minZ:59.7,maxZ:60.35}
    );
    box(scene,-36,.12,63,4,.16,4,mat(0xb8a68b));box(scene,-36,3.3,60.55,3.1,.5,.18,mat(0x203d59));box(scene,-36,3.3,60.42,2.65,.25,.035,mat(0xd7ad55));
    homeMarker=new THREE.Mesh(new THREE.TorusGeometry(1.25,.13,8,28),mat(0xffd36b,.35,.2));homeMarker.rotation.x=Math.PI/2;homeMarker.position.set(-36,.2,62.7);scene.add(homeMarker);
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
    sp.scale.set(4.6,1.15,1);return sp;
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
    const m=new THREE.Mesh(new THREE.PlaneGeometry(14.5,2.5),new THREE.MeshBasicMaterial({map:tex}));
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
      const label=textSprite(p.icon+' '+p.name);label.position.set(20.7,4.35,p.z);g.add(label);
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
    if(clubBeacon){scene.remove(clubBeacon);clubBeacon=null}
    return true;
  }
  /* تكامل محروس مع حالة المسيرة العالمية S (قد تكون null أو غائبة):
     يعدّل energy/morale ضمن 0..100 ويستدعي save() العالمية — وأي فشل لا يكسر وضع الحياة. */
  function careerApply(dEnergy,dMorale){
    try{
      const cs=(typeof S!=='undefined')?S:null;
      if(!cs||typeof cs!=='object')return null;
      const out={energy:0,morale:0};
      if(typeof cs.energy==='number'){const b=cs.energy;cs.energy=Math.max(0,Math.min(100,b+dEnergy));out.energy=Math.round(cs.energy-b)}
      if(typeof cs.morale==='number'){const b=cs.morale;cs.morale=Math.max(0,Math.min(100,b+dMorale));out.morale=Math.round(cs.morale-b)}
      if(typeof globalThis.save==='function')globalThis.save();
      return out;
    }catch(_){return null}
  }
  function useClubPoint(p){
    const now=Date.now(),last=Number(state.club[p.id])||0,left=p.cool-Math.floor((now-last)/1000);
    if(last&&left>0){showToast('⏳ '+p.name+': انتظر '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' قبل تكرار النشاط');return}
    state.club[p.id]=now;
    const parts=[];
    const bump=(key,delta,label,max)=>{if(!delta)return;const b=state[key];state[key]=Math.max(0,Math.min(max,b+delta));const d=Math.round(state[key]-b);if(d)parts.push(label+' '+(d>0?'+':'')+d)};
    bump('fitness',p.life.fitness||0,'💪 لياقة',100);
    bump('morale',p.life.morale||0,'😊 معنويات',100);
    bump('popularity',p.life.popularity||0,'⭐ شهرة',1000);
    if(p.stamina){stamina=Math.max(0,Math.min(100,stamina+p.stamina));parts.push('🏃 إرهاق '+p.stamina)}
    state.xp+=p.xp;parts.push('+'+p.xp+' XP');
    const next=Math.floor(state.xp/250)+1,leveled=next>state.level;if(leveled)state.level=next;
    save();
    const car=careerApply(p.career.energy||0,p.career.morale||0);
    let msg=p.icon+' '+p.msg+' • '+parts.join(' • ');
    if(car)msg+=' • مسيرة: طاقة '+(car.energy>=0?'+':'')+car.energy+'، معنويات '+(car.morale>=0?'+':'')+car.morale;
    if(leveled)msg+=' • 🎉 مستوى '+next;
    showToast(msg);
  }
  function drawMissions(){
    $('el6MissionList').innerHTML=missions.map(m=>'<div style="margin-top:5px;'+(state.done.includes(m.id)?'opacity:.4;text-decoration:line-through':'')+'">'+m.icon+' '+m.name+' <b>+'+m.reward+' XP</b></div>').join('')+'<div style="margin-top:6px;color:#9fdcff">🏟️ مرافق نادي EL6 شرق المدرب: غرفة ملابس • جيم • نفق ملعب</div>';
    $('el6Stats').textContent='المستوى '+state.level+' • XP '+state.xp+' • ⭐ شهرة '+state.popularity+' • 💪 لياقة '+state.fitness+' • 😊 معنويات '+state.morale+' • '+state.done.length+'/'+missions.length+' مهمات';
    const ts=$('el6TrainingStats');if(ts)ts.textContent='تدريبات التسديد: '+state.trainingShots+' • أهداف: '+state.trainingGoals+' • أفضل سلسلة: '+state.trainingStreak;
    $('el6Cash').textContent='💰 '+state.cash;
  }
  function save(){localStorage.setItem(STORE,JSON.stringify(state));drawMissions()}
  function showToast(s){const t=$('el6Toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2400)}
  function resize(){if(!renderer||!camera)return;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
  function grantDailyBonus(){
    const now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    if(state.lastBonus===today)return false;
    state.lastBonus=today;state.cash+=40;state.xp+=20;state.level=Math.max(state.level,Math.floor(state.xp/250)+1);save();return true;
  }
  async function start(){
    if(active)return;active=true;root.classList.add('open');launch.style.display='none';
    try{renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>700,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;await loadLifeAssets();buildWorld();resize();drawMissions();$('el6Mission').style.display='block';if(grantDailyBonus())showToast('🎁 مكافأة دخول اليوم: +40 عملة و+20 XP');loop()}
    catch(e){active=false;root.classList.remove('open');launch.style.display='';showToast('تعذر تشغيل عالم 3D على هذا الجهاز');console.error(e)}
  }
  function stop(){active=false;homeInside=false;hideHands();fp.near=false;root.classList.remove('open');launch.style.display='';cancelAnimationFrame(raf);keys.forward=keys.back=keys.left=keys.right=keys.sprint=false;sprintHeld=false;lookPointer=null;if(renderer){renderer.dispose();renderer=null}}
  function openFanPhoto(){
    if(photoBusy)return;photoBusy=true;showHands('phone',{hold:true});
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
    back.onclick=()=>{photoCount++;state.xp+=35;state.cash+=20;state.popularity=Math.min(1000,state.popularity+25);save();if(phoneProp&&phoneHand)phoneHand.remove(phoneProp);phoneProp=null;if(phoneArm&&armRest)phoneArm.quaternion.copy(armRest);armRest=null;panel.remove();photoBusy=false;showHands('phone',{dur:1500});showToast('رجّعت الموبايل للمشجع • +35 XP • +25 شهرة • الصور: '+photoCount)};
  }
  function openFanChat(npc){
    if(!npc||photoBusy)return;photoBusy=true;showHands('gesture',{dur:2600});
    const id=npc.userData.fanId||'fan-unknown',known=state.talked.includes(id);
    const lines=['شوفت ماتشكم الأخير؟ لعبك كان ممتاز!','إيه أخبار النادي؟ الجمهور مستني بطولة السنة دي.','بالتوفيق في المباراة الجاية، إحنا وراك!','خليك مركز في التمرين، الموسم لسه طويل.'];
    const line=lines[Math.abs(id.split('').reduce((a,ch)=>a+ch.charCodeAt(0),0))%lines.length];
    const panel=document.createElement('div');panel.style.cssText='position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;background:#020812d9;padding:18px;direction:rtl';
    panel.innerHTML='<div style="width:min(430px,94vw);padding:20px;border:1px solid #d9b75f;border-radius:20px;background:linear-gradient(145deg,#172b40,#08121e);text-align:center"><div style="font-size:40px">🗣️</div><h3 style="color:#ffe08a">حديث مع مشجع</h3><p style="color:#d5e1ed;line-height:1.8">"'+line+'"</p><div style="color:#9eb4c8;font-size:13px;margin:8px">'+(known?'قابلت المشجع ده قبل كده':'أول مرة تتكلم معاه')+'</div><button id="el6FanReply" style="border:0;border-radius:12px;padding:12px 16px;background:#e8bd59;color:#211707;font-weight:900;margin:5px">🤝 رد عليه</button><button id="el6FanPhoto" style="border:1px solid #7890a8;border-radius:12px;padding:12px 16px;background:#13263a;color:white;font-weight:800;margin:5px">📸 صورة معاه</button><button id="el6FanClose" style="border:0;border-radius:12px;padding:10px 16px;background:#26384a;color:white;margin:5px">إنهاء الحديث</button></div>';
    root.appendChild(panel);
    panel.querySelector('#el6FanReply').onclick=()=>{if(!known){state.talked.push(id);state.popularity=Math.min(1000,state.popularity+5);state.xp+=10;state.level=Math.max(state.level,Math.floor(state.xp/250)+1);save();showToast('كسبت احترام مشجع جديد • +5 شهرة • +10 XP')}else showToast('سعيد إنك قابلت المشجع مرة تانية!');panel.remove();photoBusy=false};
    panel.querySelector('#el6FanPhoto').onclick=()=>{panel.remove();photoBusy=false;openFanPhoto()};
    panel.querySelector('#el6FanClose').onclick=()=>{panel.remove();photoBusy=false};
  }
  function interact(){
    if(homeInside){
      const bedDistance=Math.hypot(player.position.x-homeBed.x,player.position.z-homeBed.z);
      const tableDistance=Math.hypot(player.position.x-homeTable.x,player.position.z-homeTable.z);
      if(player.position.z>58.7&&Math.abs(player.position.x-homeDoor.x)<2.2){
        showHands('door');homeInside=false;player.position.set(homeDoor.x,0,63.1);vel.set(0,0,0);showToast('🚪 خرجت من بيتك إلى الشارع');return;
      }
      if(bedDistance<3.1){
        showHands('reach');stamina=100;state.homeRested++;state.xp+=15;state.level=Math.max(state.level,Math.floor(state.xp/250)+1);save();
        showToast('🛏️ استعدت طاقتك بالكامل • +15 XP');return;
      }
      if(tableDistance<2.6){
        if(state.cash<25){showToast('💰 رصيدك لا يكفي لشراء وجبة (25 عملة)');return}
        showHands('hold');state.cash-=25;state.homeMeals++;stamina=Math.min(100,stamina+38);state.xp+=8;save();
        showToast('🍲 تناولت وجبة واستعدت بعض الطاقة');return;
      }
      showToast('اقترب من السرير للراحة أو من المطبخ لتناول وجبة');return;
    }
    const doorDistance=Math.hypot(player.position.x-homeDoor.x,player.position.z-homeDoor.z);
    if(doorDistance<4.2){
      showHands('door');homeInside=true;player.position.set(-36,0,56.8);vel.set(0,0,0);showToast('🏠 دخلت بيتك • اقترب من السرير أو المطبخ');return;
    }
    const clubPoint=nearestClubPoint();
    if(clubPoint){ensureClubFacilities(true);showHands(clubPoint.id==='tunnel'?'wave':'grab');useClubPoint(clubPoint);return}
    const fan=window.__el6NearestFan;
    if(fan&&fan.distance<5){showHands('gesture');openFanChat(fan.npc);return}
    if(practiceBall&&Math.hypot(player.position.x-practiceBall.position.x,player.position.z-practiceBall.position.z)<3.6&&performance.now()-lastShotAt>2200){
      hideHands();lastShotAt=performance.now();const offsets={left:-2.25,center:0,right:2.25},targetX=31+offsets[state.target||'center'];
      ballFlight={start:practiceBall.position.clone(),end:new THREE.Vector3(targetX,.38,-7.05),t:0,resolved:false};
      state.trainingShots++;stamina=Math.max(0,stamina-5);save();showToast('⚽ تسديدة ناحية '+({left:'القائم الأيسر',center:'منتصف المرمى',right:'القائم الأيمن'}[state.target||'center']));return;
    }
    if(!near){showToast('اقترب من الكرة للتسديد، أو من مشجع/علامة مهمة للتفاعل');return}
    if(state.done.includes(near.id)){showToast('أنجزت هذه المهمة بالفعل');return}
    showHands(near.id==='coach'?'sign':near.id==='cafe'?'hold':near.id==='park'?'wave':'grab');state.done.push(near.id);state.xp+=near.reward;state.cash+=Math.round(near.reward/8);state.popularity=Math.min(1000,state.popularity+(near.fame||5));
    const next=Math.floor(state.xp/250)+1;if(next>state.level){state.level=next;showToast('🎉 مستوى جديد! وصلت للمستوى '+next)}else showToast('تمت المهمة: '+near.name+' • +'+near.reward+' XP');
    save();if(near.marker){scene.remove(near.marker);near.marker=null}near=null;
  }
  function loop(){
    if(!active||!renderer)return;raf=requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.04),speed=keys.forward||keys.back||keys.left||keys.right?8:0;
    let dx=(keys.right?1:0)-(keys.left?1:0),dz=(keys.back?1:0)-(keys.forward?1:0);if(firstPerson){const lx=dx,lz=dz;dx=lx*Math.cos(viewYaw)+lz*Math.sin(viewYaw);dz=-lx*Math.sin(viewYaw)+lz*Math.cos(viewYaw)}const moving=!!(dx||dz);
    if(moving){const l=Math.hypot(dx,dz);dx/=l;dz/=l}
    const wantsSprint=(keys.sprint||sprintHeld)&&moving&&stamina>1;
    stamina=THREE.MathUtils.clamp(stamina+(wantsSprint?-25:13)*dt,0,100);
    const topSpeed=wantsSprint?8.8:4.8;
    const moveYaw=firstPerson?viewYaw:cameraYaw,lx=dx,lz=dz;
    dx=lx*Math.cos(moveYaw)+lz*Math.sin(moveYaw);dz=-lx*Math.sin(moveYaw)+lz*Math.cos(moveYaw);
    vel.x=THREE.MathUtils.damp(vel.x,dx*topSpeed,moving?7:10,dt);
    vel.z=THREE.MathUtils.damp(vel.z,dz*topSpeed,moving?7:10,dt);
    const nextX=THREE.MathUtils.clamp(player.position.x+vel.x*dt,-55,55);
    const nextZ=THREE.MathUtils.clamp(player.position.z+vel.z*dt,-67,67);
    const blocked=(x,z)=>obstacles.some(o=>x>o.minX-.45&&x<o.maxX+.45&&z>o.minZ-.45&&z<o.maxZ+.45)||traffic.some(car=>Math.abs(x-car.group.position.x)<1.35&&Math.abs(z-car.group.position.z)<2.15);
    if(!blocked(nextX,player.position.z))player.position.x=nextX;else vel.x=0;
    if(!blocked(player.position.x,nextZ))player.position.z=nextZ;else vel.z=0;
    $('el6StaminaFill').style.width=stamina.toFixed(0)+'%';$('el6EnergyLabel').textContent='الطاقة '+Math.round(stamina)+'%';
    if(Math.hypot(vel.x,vel.z)>.15)player.rotation.y=Math.atan2(vel.x,vel.z);
    if(playerMixer){
      const actualSpeed=Math.hypot(vel.x,vel.z);const target=actualSpeed<.35?'Idle':actualSpeed>6?'Run':'Walk';
      // Cross-fade instead of switching clips abruptly; keeps the rig grounded while accelerating.
      Object.keys(playerActions).forEach(k=>{
        const a=playerActions[k],w=a.getEffectiveWeight(),want=k===target?1:0;
        a.setEffectiveWeight(w+(want-w)*Math.min(1,dt*7));
      });
      if(playerActions[target])playerActions[target].timeScale=target==='Run'?1.12:target==='Walk'?.82:.7;
      playerMixer.update(dt);
    }else if(player.userData.parts){
      const spd=Math.hypot(vel.x,vel.z);
      player.userData.walkPhase=(player.userData.walkPhase||0)+dt*(2.2+spd*1.55)*Math.min(1,spd);
      animatePerson(player,'walk',player.userData.walkPhase,performance.now()/1000,{speed:spd});
    }
    const nowS=performance.now()/1000;
    npcAgents.forEach(n=>{
      const distP=n.mesh.position.distanceTo(player.position);
      const nearPlayer=distP<4.2;
      if(n.mode==='sit'){
        // جالس: يلوّح إن اقترب اللاعب، وإلا هاتف/استرخاء مع تأرجح ساق
        n.mesh.rotation.y=nearPlayer?Math.atan2(player.position.x-n.mesh.position.x,player.position.z-n.mesh.position.z):n.faceYaw;
        animatePerson(n.mesh,'sit',0,nowS+n.phase,{phone:n.phone&&!nearPlayer,wave:nearPlayer&&!n.phone});
        return;
      }
      if(nearPlayer){
        // يتوقف ويلتفت للاعب ويلوّح — بلا انزلاق أو سقوط
        const targetYaw=Math.atan2(player.position.x-n.mesh.position.x,player.position.z-n.mesh.position.z);
        let dy=targetYaw-n.mesh.rotation.y;while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;
        n.mesh.rotation.y+=dy*Math.min(1,dt*6);
        animatePerson(n.mesh,'walk',n.phase,nowS+n.phase,{speed:0,wave:distP<3.9});
        n.mesh.position.y=n.baseY;
        return;
      }
      const p=n.points[n.index],dx=p[0]-n.mesh.position.x,dz=p[1]-n.mesh.position.z,d=Math.hypot(dx,dz);
      if(d<.22)n.index=(n.index+1)%n.points.length;
      else{
        n.mesh.position.x+=(dx/d)*n.speed*dt;n.mesh.position.z+=(dz/d)*n.speed*dt;
        const targetYaw=Math.atan2(dx,dz);
        let dy=targetYaw-n.mesh.rotation.y;while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;
        n.mesh.rotation.y+=dy*Math.min(1,dt*5);
        n.phase+=dt*(2.2+n.speed*2.6);
      }
      n.mesh.position.y=n.baseY; // القدم على الأرض دائمًا؛ الارتداد داخل الجذع فقط
      animatePerson(n.mesh,'walk',n.phase,nowS+n.phase,{speed:n.speed});
    });
    traffic.forEach(car=>{car.group.position.z+=car.speed*dt;if(car.speed>0&&car.group.position.z>76)car.group.position.z=-76;if(car.speed<0&&car.group.position.z< -76)car.group.position.z=76;});
    if(practiceKeeper){practiceKeeper.position.x=31+Math.sin(performance.now()*.00072)*1.65;
      animatePerson(practiceKeeper,'walk',performance.now()*.004,nowS,{speed:.35});
      const kp=practiceKeeper.userData.parts;
      if(kp){kp.arms[0].rotation.z=.55+Math.sin(nowS*3)*.08;kp.arms[1].rotation.z=-.55-Math.cos(nowS*3)*.08;
        kp.arms[0].rotation.x=kp.arms[1].rotation.x=-.35;kp.elbows[0].rotation.x=kp.elbows[1].rotation.x=-.25}}
    if(ballFlight&&practiceBall){ballFlight.t=Math.min(1,ballFlight.t+dt*1.05);const t=ballFlight.t;practiceBall.position.lerpVectors(ballFlight.start,ballFlight.end,t);practiceBall.position.y=.36+Math.sin(t*Math.PI)*2.05;practiceBall.rotation.x+=dt*8;practiceBall.rotation.z+=dt*5;if(t>=1&&!ballFlight.resolved){ballFlight.resolved=true;const savedShot=practiceKeeper&&Math.abs(practiceKeeper.position.x-ballFlight.end.x)<1.05; if(savedShot){state.trainingStreak=0;showToast('🧤 الحارس تصدى للتسديدة!')}else{state.trainingGoals++;state.trainingStreak++;state.xp+=35;state.cash+=12;state.level=Math.max(state.level,Math.floor(state.xp/250)+1);showToast('🥅 جوووول! +35 XP • '+state.trainingGoals+' أهداف');}save();ballFlight=null;setTimeout(()=>{if(practiceBall&&!ballFlight)practiceBall.position.set(31,.36,13)},900)}}
    dayClock=(dayClock+dt/210)%1;const daylight=THREE.MathUtils.clamp(.5+.5*Math.sin(dayClock*Math.PI*2),0,1);
    if(sunLight){sunLight.intensity=.3+1.95*daylight;sunLight.color.setRGB(1,.72+.17*daylight,.52+.38*daylight)}
    if(hemiLight)hemiLight.intensity=.78+1.25*daylight; // قاعدة أعلى: بشرة مقروءة ليلًا أيضًا
    if(scene.background){scene.background.setRGB(.035+.53*daylight,.065+.62*daylight,.13+.68*daylight);scene.fog.color.copy(scene.background)}
    if(firstPerson){
      camera.position.set(player.position.x,1.64,player.position.z);
      camera.rotation.set(viewPitch,viewYaw,0,'YXZ');
    }else{const target=new THREE.Vector3(player.position.x,1.65,player.position.z);const horizontal=Math.cos(cameraPitch)*9.2;const desired=new THREE.Vector3(player.position.x+Math.sin(cameraYaw)*horizontal,1.65+Math.sin(cameraPitch)*9.2,player.position.z+Math.cos(cameraYaw)*horizontal);camera.position.lerp(desired,1-Math.exp(-5.5*dt));camera.lookAt(target);}
    near=null;let best=1e9;for(const m of missions){if(state.done.includes(m.id))continue;const d=Math.hypot(player.position.x-m.x,player.position.z-m.z);if(d<best){best=d;near=m}}
    let fan=null,fd=1e9;npcAgents.forEach(n=>{const d=n.mesh.position.distanceTo(player.position);if(d<fd){fd=d;fan=n.mesh}});
    window.__el6NearestFan=fan?{npc:fan,distance:fd}:null;
    ensureClubFacilities(); // بناء كسول: لا يفعل شيئًا إلا عند أول اقتراب من منطقة النادي
    nearClub=nearestClubPoint();
    $('el6Action').style.opacity=(nearClub||fd<5||near&&best<4.5)?'1':'.55';
    const atBall=practiceBall&&Math.hypot(player.position.x-practiceBall.position.x,player.position.z-practiceBall.position.z)<3.6;
    const doorDistance=Math.hypot(player.position.x-homeDoor.x,player.position.z-homeDoor.z);
    const bedDistance=Math.hypot(player.position.x-homeBed.x,player.position.z-homeBed.z);
    const tableDistance=Math.hypot(player.position.x-homeTable.x,player.position.z-homeTable.z);
    fp.near=!!(nearClub||fd<4.2||(near&&best<4.5)||atBall||
      doorDistance<4.2||(homeInside&&(bedDistance<3.1||tableDistance<2.6)));
    if(firstPerson){ensureFpHands();updateFpHands(dt)}
    if(homeInside)$('el6Action').textContent=player.position.z>58.7?'🚪 اخرج':bedDistance<3.1?'🛏️ استرح':tableDistance<2.6?'🍲 تناول وجبة':'تفاعل';
    else $('el6Action').textContent=doorDistance<4.2?'🏠 ادخل بيتك':nearClub?nearClub.action:fd<5?'💬 تحدث مع المشجع':atBall?'⚽ سدد الكرة':near&&best<4.5?'ابدأ المهمة':'تفاعل';
    missions.forEach(m=>{if(m.marker){m.marker.rotation.y+=dt*.65;const pulse=1+Math.sin(performance.now()*.003+m.x)*.055;m.marker.scale.setScalar(pulse)}});
    if(homeMarker){homeMarker.rotation.z+=dt*.55;homeMarker.scale.setScalar(1+Math.sin(performance.now()*.003)*.06)}
    clubMarkers.forEach((ring,i)=>{ring.rotation.z+=dt*.7;ring.scale.setScalar(1+Math.sin(performance.now()*.0035+i*2.1)*.07)});
    if(clubBeacon){clubBeacon.rotation.y+=dt*.6;clubBeacon.scale.setScalar(1+Math.sin(performance.now()*.003)*.06)}
    renderer.render(scene,camera);
  }
  document.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Shift'){keys.sprint=true;return}const map={w:'forward',ArrowUp:'forward',s:'back',ArrowDown:'back',a:'left',ArrowLeft:'left',d:'right',ArrowRight:'right'};if(map[e.key]){keys[map[e.key]]=true;e.preventDefault()}});
  document.addEventListener('keyup',e=>{if(e.key==='Shift'){keys.sprint=false;return}const map={w:'forward',ArrowUp:'forward',s:'back',ArrowDown:'back',a:'left',ArrowLeft:'left',d:'right',ArrowRight:'right'};if(map[e.key])keys[map[e.key]]=false});
  root.querySelectorAll('[data-move]').forEach(b=>{const k=b.dataset.move;const on=e=>{e.preventDefault();keys[k]=true};const off=e=>{e.preventDefault();keys[k]=false};b.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(t=>b.addEventListener(t,off))});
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
    // تشخيص المنظور الأول/الشخصيات (لقطات واختبارات)
    setView:(v={})=>{try{
      if(typeof v.fp==='boolean')setPerspective(v.fp);
      if(Number.isFinite(v.yaw)){viewYaw=v.yaw;cameraYaw=v.yaw}
      if(Number.isFinite(v.pitch))viewPitch=v.pitch;
      if(Number.isFinite(v.cameraPitch))cameraPitch=v.cameraPitch;
      return {firstPerson,viewYaw,viewPitch,cameraYaw,cameraPitch};
    }catch(_){return null}},
    snapHands:()=>{fp.cur=Object.assign({},FP_POSES[fp.action]||FP_POSES.idle);if(fpHands)updateFpHands(.016);return fp.cur.raise},
    hands:()=>({action:fp.action,raise:+fp.cur.raise.toFixed(3),near:fp.near,
      visible:!!(fpHands&&fpHands.visible),firstPerson}),
    npcs:()=>npcAgents.map(n=>({id:n.mesh.userData.fanId,mode:n.mode,
      x:+n.mesh.position.x.toFixed(2),z:+n.mesh.position.z.toFixed(2),
      skin:n.profile&&n.profile.skin,hairStyle:n.profile&&n.profile.hairStyle,
      shirt:n.profile&&n.profile.shirt,height:n.profile&&+n.profile.height.toFixed(2),
      build:n.profile&&+n.profile.build.toFixed(2)}))
  };
  /* ===== واجهة عامل المناطق (life-areas.js) — يدا المنظور الأول =====
     LIFE_FP.showHands(action, opts?)  action: 'reach'|'grab'|'hold'|'phone'|'door'|'sign'|'wave'|'gesture'
        opts: {dur:ms قبل الانخفاض (افتراضي 2200), hold:true للإبقاء حتى hideHands()}
        مثال توقيع عقد: LIFE_FP.setFirstPerson(true); LIFE_FP.showHands('sign',{dur:3200});
        مثال هاتف المنزل: LIFE_FP.showHands('phone',{hold:true}); ... LIFE_FP.hideHands();
        يعيد false خارج المنظور الأول/الحياة (ويُحفظ الطلب 5 ثوانٍ عند التبديل للمنظور الأول).
     LIFE_FP.hideHands()               إنزال اليدين بهدوء
     LIFE_FP.setFirstPerson(on?)       تبديل/ضبط المنظور، يعيد الحالة الحالية
     LIFE_FP.isFirstPerson()           هل نحن في المنظور الأول؟
     LIFE_FP.state()                   {active, firstPerson, action, raise, nearInteractable}
     LIFE_FP.actions / .skins / .npcProfile(i)   بيانات للمناطق والاختبارات
     LIFE_FP.applyFace()               إعادة تطبيق FACE_EDITOR على شخصية المستخدم دفاعيًا
     كل الدوال دفاعية: لا ترمي أبدًا، وفعل مجهول يتحول إلى 'reach'. */
  window.LIFE_FP={
    version:'el6-life-fp-1',
    actions:FP_ACTIONS.slice(),
    skins:LIFE_SKIN.slice(),
    npcProfile:i=>{try{return npcProfile(i)}catch(_){return null}},
    showHands:(action,opts)=>showHands(action,opts),
    hideHands:()=>hideHands(),
    setFirstPerson:on=>{try{return active?setPerspective(on):firstPerson}catch(_){return firstPerson}},
    isFirstPerson:()=>!!firstPerson,
    state:()=>({active,firstPerson,action:fp.action,raise:+fp.cur.raise.toFixed(3),nearInteractable:fp.near}),
    applyFace:()=>applyFaceEditor(player)
  };
  drawMissions();
})();