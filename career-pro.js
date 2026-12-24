/* Career PRO: tactical manager mode, phone hub, 11-player tactics and signing cinematic */
(function(){
'use strict';
var KEY='legend_manager_pro_v1',Q=function(s){return typeof document!=='undefined'?document.querySelector(s):null},F={
'4-3-3':[['GK',50,94],['LB',16,76],['CB',39,81],['CB',61,81],['RB',84,76],['CM',25,57],['DM',50,62],['CM',75,57],['LW',18,32],['ST',50,27],['RW',82,32]],
'4-2-3-1':[['GK',50,94],['LB',16,76],['CB',39,81],['CB',61,81],['RB',84,76],['DM',35,63],['DM',65,63],['LW',20,40],['CAM',50,43],['RW',80,40],['ST',50,24]],
'4-4-2':[['GK',50,94],['LB',16,76],['CB',39,81],['CB',61,81],['RB',84,76],['LM',15,53],['CM',39,58],['CM',61,58],['RM',85,53],['ST',38,29],['ST',62,29]],
'3-5-2':[['GK',50,94],['CB',25,80],['CB',50,83],['CB',75,80],['LM',12,55],['CM',34,62],['DM',50,57],['CM',66,62],['RM',88,55],['ST',36,28],['ST',64,28]]};
var RN={GK:'حارس',LB:'ظهير أيسر',CB:'قلب دفاع',RB:'ظهير أيمن',DM:'ارتكاز',CM:'وسط',CAM:'صانع لعب',LM:'جناح أيسر',RM:'جناح أيمن',LW:'جناح أيسر',RW:'جناح أيمن',ST:'مهاجم'};
var POS=['GK','LB','CB','CB','RB','DM','CM','CM','LW','ST','RW'],N=['عمر سامي','آدم ناصر','يوسف عادل','كريم حسن','زياد محمود','مروان علي','سيف خالد','حمزة طارق','مالك إبراهيم','إياد مصطفى','أنس أحمد','رامي فؤاد','باسم رجب','حازم شريف','فارس أمين','ياسين نبيل','علي مراد','طارق جلال'],CL=['الأهلي','الزمالك','بيراميدز','المصري','الإسماعيلي','الاتحاد السكندري','سموحة','إنبي','طلائع الجيش','غزل المحلة'] /* v17: دوري المدرب مصري — لا ريال/أوروبا فوق الأهلي والزمالك في جدول واحد */;
var rand=(a,b)=>Math.floor(a+Math.random()*(b-a+1)),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
function fresh(){var r=N.map((n,i)=>({id:'p'+i,name:n,pos:POS[i%11],ovr:rand(62,82),age:rand(18,29),value:rand(5,90)*100000,wage:rand(3,18)*1000,stamina:100,goals:0,assists:0}));return{club:CL[0],season:2026,week:1,formation:'4-3-3',style:'متوازن',press:55,tempo:55,width:55,line:52,budget:65000000,roster:r,xi:r.slice(0,11).map(p=>p.id),bench:r.slice(11,16).map(p=>p.id),inbox:[{t:'مرحباً بك يا مدير',d:'تم تعيينك مديراً فنياً. جهّز تشكيلتك وابدأ الموسم.'}],wins:0,draws:0,losses:0,history:[]}}
var M;try{M=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(!M||!M.roster)M=fresh();
function save(){try{localStorage.setItem(KEY,JSON.stringify(M))}catch(e){}}
function migrateManager(){
 /* v17: حفظ قديم بنادٍ أوروبي/جدول مختلط يُرحَّل لهوية الدوري المصري،
    ونادي المدرب يتبع نادي مسيرتك لو كان في الدوري نفسه */
 if(CL.indexOf(M.club)<0){
  var careerClubName=null;
  try{var cs=(typeof S!=='undefined'&&S)?S:null;
   if(cs&&typeof window!=='undefined'&&window.CAREER_TRUTH){var rc=CAREER_TRUTH.repairIdentity(cs);if(rc)careerClubName=rc.name}}catch(e){}
  M.club=CL.indexOf(careerClubName)>=0?careerClubName:CL[0];
 }
 var tableNames=Array.isArray(M.table)?M.table.map(function(x){return x&&x.name}):[];
 if(!Array.isArray(M.table)||M.table.length!==CL.length||CL.some(function(c){return tableNames.indexOf(c)<0}))
  M.table=CL.map(function(c,i){return{name:c,pts:0,gf:0,ga:0,pl:0,str:64+((i*7)%22)}});
 M.table.forEach(function(r){['pts','gf','ga','pl'].forEach(function(k){r[k]=Math.max(0,Math.round(+r[k]||0))});
  r.pts=Math.min(r.pts,r.pl*3)}); /* نقاط لا تتجاوز مباريات ملعوبة */
 if(!Array.isArray(M.market))M.market=[];if(typeof M.marketWeek!=='number')M.marketWeek=-1;
 M.roster.forEach(function(p){if(typeof p.morale!=='number')p.morale=60;if(typeof p.form!=='number')p.form=50;if(typeof p.apps!=='number')p.apps=0});
 if(!Array.isArray(M.bench))M.bench=[];if(!Array.isArray(M.inbox))M.inbox=[];if(!Array.isArray(M.history))M.history=[];return M}
migrateManager();
function starters(){return M.xi.map(id=>M.roster.find(p=>p.id===id)).filter(Boolean)}
function avg(a){return Math.round(a.reduce((s,p)=>s+p.ovr,0)/Math.max(1,a.length))}
function css(){if(Q('#careerProCSS'))return;var s=document.createElement('style');s.id='careerProCSS';s.textContent=
'#careerProBtn,#phoneProBtn{display:none!important;position:fixed;z-index:48;left:12px;border:1px solid #ffffff40;border-radius:14px;padding:9px 13px;background:linear-gradient(135deg,#ffd23f,#7fd4a8);color:#07101b;font-weight:900;font-size:13px;box-shadow:0 8px 24px #0008}#careerProBtn{bottom:158px}#phoneProBtn{bottom:108px;background:linear-gradient(145deg,#12315e,#0e5c36);color:#eef3ff;border-color:#7fd4a8}#proLayer{position:fixed;inset:0;z-index:120;background:radial-gradient(ellipse at 50% 0,#1c3670,#060b18 68%);color:#f2f6ff;overflow:auto;direction:rtl;font-family:inherit}.proWrap{max-width:1050px;margin:auto;padding:16px 13px 36px}.proTop{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;top:0;z-index:4;background:linear-gradient(90deg,rgba(7,22,51,.95),rgba(14,92,54,.92));padding:10px;border:1px solid #27365e;border-radius:14px;backdrop-filter:blur(12px)}.proGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.proCard{background:linear-gradient(145deg,#162448,#0b1224);border:1px solid #2a3b68;border-radius:16px;padding:14px;margin:10px 0;box-shadow:0 8px 26px #0005}.proBtn{border:0;border-radius:11px;padding:10px 14px;font-weight:900;background:linear-gradient(135deg,#ffe98a,#1b8244);color:#07101b;font:inherit;cursor:pointer}.proBtn.alt{background:linear-gradient(135deg,#46eaff,#218ac4)}.proBtn.dark{background:linear-gradient(145deg,#12315e,#0b3d27);color:#eef5ff;border:1px solid #30436f}.proBtn:disabled{opacity:.4}.proMuted{color:#9baed5;font-size:13px}.proStat{font-size:30px;font-weight:1000;color:#ffe98a}.proPitch{height:420px;position:relative;border:2px solid #b4e5c0;border-radius:12px;overflow:hidden;background:repeating-linear-gradient(0deg,#16733b 0 40px,#1b8244 40px 80px)}.proPitch:before{content:"";position:absolute;inset:50% 0 auto;height:1px;background:#ffffff8a}.proPitch:after{content:"";position:absolute;width:100px;height:100px;border:1px solid #ffffff88;border-radius:50%;left:50%;top:50%;transform:translate(-50%,-50%)}.proSlot{position:absolute;transform:translate(-50%,-50%);width:54px;text-align:center;font-size:10px;text-shadow:0 2px 4px #000;font-weight:900;background:none;border:0;color:#fff}.proShirt{width:32px;height:36px;margin:auto;border-radius:9px 9px 5px 5px;background:linear-gradient(135deg,#ffe98a,#159b5c);border:2px solid #fff;display:grid;place-items:center;color:#07101b}.proPlayer,.proNotif{padding:10px;border:1px solid #30436f;border-radius:10px;background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));margin:7px 0}.proPhone{max-width:470px;margin:14px auto;background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border:8px solid #202a43;border-radius:32px;padding:14px;min-height:70vh}.proPhone .proNotif{padding:12px}.proPhone p{margin:5px 0}.proFieldList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}#transferCine{position:fixed;inset:0;z-index:200;background:radial-gradient(circle at 50% 35%,#274a88,#050812 72%);display:flex;align-items:center;justify-content:center;padding:16px;overflow:hidden}.tcBox{width:min(94vw,620px);text-align:center;position:relative}.tcSpot{width:170px;height:170px;margin:0 auto 10px;border-radius:50%;background:radial-gradient(circle,#ffffff35,#7fd4a818 50%,transparent 70%);display:grid;place-items:center;animation:tcPulse 1.6s infinite}.tcPlayer{font-size:92px;filter:drop-shadow(0 12px 20px #0009);animation:tcWalk 1.4s ease-in-out infinite alternate}.tcPaper{background:linear-gradient(135deg,#fff7dd,#d6c49a);color:#211c12;padding:15px;border-radius:8px;max-width:440px;margin:12px auto;box-shadow:0 18px 50px #000a;animation:tcPaper .8s both}.tcSign{font-family:cursive;font-size:36px;color:#123b85;border-bottom:2px solid #a08d65;display:inline-block;min-width:180px;transform:rotate(-8deg);animation:tcInk 1.1s 1s both}.tcConf{position:absolute;inset:-10vh -10vw;pointer-events:none;background:repeating-conic-gradient(#ffd23f 0 5deg,transparent 5deg 18deg);opacity:0;animation:tcBurst .9s 1.5s forwards;mask-image:radial-gradient(circle,transparent 0 18%,#000 80%)}@keyframes tcPulse{50%{transform:scale(1.08);box-shadow:0 0 55px #7fd4a855}}@keyframes tcWalk{to{transform:translateY(-8px) rotate(-3deg)}}@keyframes tcPaper{from{opacity:0;transform:translateY(30px) rotate(6deg)}to{opacity:1;transform:rotate(-1deg)}}@keyframes tcInk{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}@keyframes tcBurst{to{opacity:.25;transform:rotate(35deg) scale(1.3)}}.proSmartphone{position:relative;max-width:440px;min-height:calc(100dvh - 34px);height:auto;margin:12px auto 20px;padding:12px 12px 18px;border:7px solid #28334d;border-radius:34px;background:linear-gradient(165deg,#101c35,#080e1d 62%);box-shadow:0 25px 80px #000b,inset 0 0 0 1px #ffffff20;display:flex;flex-direction:column}.phoneStatus{display:flex;justify-content:space-between;padding:0 8px 10px;color:#dce8ff;font-size:11px}.phoneHead{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff18;padding:8px 2px 12px}.phoneHead>div{display:flex;flex-direction:column;text-align:center;letter-spacing:1px}.phoneHead small,.phoneIdentity small{display:block;color:#9caed0;font-size:10px;letter-spacing:0}.phoneHead .proBtn{padding:3px 11px;font-size:23px}.phoneAvatar{font-size:24px}.phoneIdentity{display:flex;align-items:center;gap:10px;padding:14px 5px;position:relative;overflow:hidden}.phoneAvatarBig{width:43px;height:43px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#d9ff6a,#24b8d8);font-size:23px}.phoneIdentity>div:nth-child(2){flex:1}.phoneOnline{font-size:9px;color:#8effb1}.phoneWelcome{padding:12px 5px}.phoneWelcome small,.phonePageTitle small{color:#b7d0ff}.phoneWelcome h2,.phonePageTitle h2{margin:5px 0;font-size:23px}.phoneWelcome p,.phonePageTitle p{margin:0;color:#9baed5;font-size:12px}.phoneStats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0 16px}.phoneStats>div{background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border:1px solid #31466b;border-radius:12px;padding:10px 3px;text-align:center}.phoneStats b,.phoneStats small{display:block}.phoneStats b{font-size:19px;color:#ffe98a}.phoneStats small{font-size:9px;color:#a9bbdc}.phoneSectionTitle{font-weight:900;margin:15px 4px 9px}.phoneApps{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.phoneApps button{border:1px solid #293e63;border-radius:14px;background:linear-gradient(145deg,#1a2b4b,#101b32);color:#fff;padding:12px 4px;display:flex;flex-direction:column;align-items:center;gap:5px;font:inherit}.phoneApps i{font-style:normal;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(135deg,#ffd23f,#19b5d2);color:#07101b;font-size:21px}.phoneApps b{font-size:11px}.phoneApps small{font-size:9px;color:#9baed5}.phoneCard,.phoneAgent,.phoneCalendar{background:linear-gradient(140deg,#1b2b4a,#101a30);border:1px solid #2c4166;border-radius:14px;padding:13px;margin:10px 0;color:#f1f6ff}.phoneCard p,.phoneAgent p{font-size:12px;color:#aebfdf;margin:7px 0 0;line-height:1.7}.phoneNav{display:grid;grid-template-columns:repeat(5,1fr);gap:3px;margin-top:auto;padding:10px 0 4px;border-top:1px solid #ffffff18}.phoneNav button{border:0;background:transparent;color:#93a7cb;display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 0;font:inherit}.phoneNav button.on{color:#ffe98a}.phoneNav span{font-size:19px}.phoneNav small{font-size:9px}.phoneHomeBar{width:90px;height:4px;border-radius:9px;background:#b8c8e8;margin:8px auto 0}.phonePageTitle{padding:13px 4px}.phoneMessage{display:flex;align-items:flex-start;gap:10px;background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border:1px solid #2a3d60;border-radius:13px;padding:12px;margin:8px 0}.phoneMessage>div:nth-child(2){flex:1}.phoneMessage b{font-size:13px}.phoneMessage p{font-size:11px;color:#b3c2df;line-height:1.6;margin:5px 0}.phoneMessage small{font-size:9px;color:#8399bf}.phoneMsgIcon{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:linear-gradient(145deg,#12315e,#0e5c36);font-size:18px}.phoneAction{width:100%;border:0;border-radius:12px;padding:12px;background:linear-gradient(135deg,#ffe98a,#1b8244);font:inherit;font-weight:900;color:#07101b;margin:10px 0}.phoneEmpty{padding:28px 12px;text-align:center;color:#9baed5;background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border-radius:13px;font-size:12px}.phoneAgent{text-align:center;padding:20px}.phoneAgentAvatar{font-size:44px}.phoneAgent b,.phoneAgent small{display:block}.phoneAgent small{color:#9baed5;margin-top:4px}.phoneClubHero,.phoneCalendar{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:25px 12px;background:radial-gradient(circle at 50% 0,#284d73,#101a30 75%);border:1px solid #355276;border-radius:16px}.phoneClubHero{font-size:42px}.phoneClubHero b{font-size:20px}.phoneClubHero small,.phoneCalendar small{font-size:11px;color:#a9bbdc}.phoneCalendar b{font-size:16px}.phonePageTitle{margin-bottom:4px}.proSmartphone #phoneScreen{flex:1;min-height:260px}.proSmartphone button{cursor:pointer}.proPhone.proSmartphone{color:#f3f7ff}#matchCine{position:fixed;inset:0;z-index:260;background:radial-gradient(ellipse at 50% 35%,#245b47 0,#0a1b25 48%,#03070d 100%);display:grid;place-items:center;overflow:hidden;padding:18px;text-align:center;color:#fff}#matchCine:before,#matchCine:after{content:"";position:absolute;left:-15%;right:-15%;height:30vh;background:linear-gradient(90deg,transparent,#ffe98a22,transparent);transform:rotate(-13deg);animation:cineSweep 3s ease-in-out infinite}#matchCine:before{top:-8vh}#matchCine:after{bottom:-8vh;animation-delay:1s}.cineLights{position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 10%,#ffe98a0b 10.2% 10.5%,transparent 10.7% 22%);mask-image:linear-gradient(transparent,#000)}.cineContent{position:relative;width:min(94vw,720px);padding:28px 18px;border:1px solid #ffffff30;border-radius:24px;background:linear-gradient(145deg,#122a24eF,#07101beF);box-shadow:0 25px 100px #000c;animation:cineIn .6s both}.cineTag{color:#ffe98a;letter-spacing:3px;font-size:11px;font-weight:1000}.cineLogos{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;margin:24px 0}.cineLogos>div{display:flex;flex-direction:column;gap:10px}.cineLogos span{font-size:52px;filter:drop-shadow(0 8px 15px #000)}.cineLogos b{font-size:clamp(15px,3vw,24px)}.cineLogos strong{font-size:23px;color:#ffe98a}.cineContent h1{font-size:clamp(25px,6vw,42px);margin:10px 0}.cineContent p{color:#b9c9c5}.cineProgress{height:4px;background:#ffffff20;border-radius:9px;margin:24px auto 18px;max-width:330px;overflow:hidden}.cineProgress i{display:block;height:100%;width:0;background:#ffe98a;animation:cineLoad 3.2s linear forwards}.cineScore{display:flex;align-items:center;justify-content:center;gap:18px;flex-wrap:wrap;margin:22px 0}.cineScore b{font-size:clamp(34px,8vw,58px);color:#ffe98a}.cineScore span{font-size:14px;color:#d8e4e0}#goalCine{position:absolute;inset:0;z-index:180;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(circle,#ffd23f38,transparent 65%);text-align:center;animation:goalPop .45s both}#goalCine .goalFlash{font-size:clamp(58px,15vw,110px);font-weight:1000;letter-spacing:8px;color:#ffe98a;text-shadow:0 8px 35px #000,0 0 35px #ffe98a;transform:skew(-8deg)}#goalCine .goalText{font-size:clamp(18px,4vw,30px);font-weight:1000;text-shadow:0 4px 15px #000}#goalCine .goalSub{font-size:12px;color:#e5f2e7;margin-top:8px;text-shadow:0 3px 9px #000}@keyframes cineIn{from{opacity:0;transform:scale(.94) translateY(20px)}to{opacity:1;transform:none}}@keyframes cineSweep{50%{transform:translateX(20%) rotate(-13deg);opacity:.4}}@keyframes cineLoad{to{width:100%}}@keyframes goalPop{from{opacity:0;transform:scale(1.1)}to{opacity:1;transform:scale(1)}}@media(max-width:650px){.proGrid,.proFieldList{grid-template-columns:1fr}.proPitch{height:380px}#careerProBtn{bottom:152px}#phoneProBtn{bottom:102px}}.cineStats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-width:520px;margin:6px auto 4px}.cineStats div{background:#ffffff10;border:1px solid #ffffff22;border-radius:12px;padding:9px 4px}.cineStats b{display:block;font-size:22px;color:#ffe98a;line-height:1.15}.cineStats small{font-size:11px;color:#b9c9c5}.cineVerdict{font-size:15px;font-weight:800;color:#ffe98a;margin:10px 0 2px}.cineTip{font-size:13px;color:#cfe8d8;line-height:1.9;max-width:430px;margin:14px auto 0;background:#ffffff0d;border:1px solid #ffffff1f;border-radius:12px;padding:9px 14px}.repBar{display:grid;grid-template-columns:34px 1fr 92px 1fr 34px;gap:8px;align-items:center;margin:9px 0;font-size:13px}.repBar .tr{height:8px;background:linear-gradient(90deg,#0b1e3f,#12315e);border-radius:5px;overflow:hidden;display:flex}.repBar .tr i{display:block;height:100%;background:linear-gradient(90deg,#35d06a,#ffd23f)}.repBar .tr.away{justify-content:flex-end}.repBar .tr.away i{background:linear-gradient(90deg,#ff9d2e,#ff5d6c)}@media(max-width:650px){.cineStats{grid-template-columns:repeat(2,1fr)}}';s.textContent+=':root{--fc-ball:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%201200%20700%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23071633%27%2F%3E%3Cstop%20offset%3D%27.55%27%20stop-color%3D%27%230b2a4a%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%27g%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23ffffff%27%20stop-opacity%3D%27.95%27%2F%3E%3Cstop%20offset%3D%27.35%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%27.45%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%270%27%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%27p%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%231b8244%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3Cpattern%20id%3D%27c%27%20width%3D%2716%27%20height%3D%2712%27%20patternUnits%3D%27userSpaceOnUse%27%3E%3Ccircle%20cx%3D%274%27%20cy%3D%274%27%20r%3D%272.6%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.55%27%2F%3E%3Ccircle%20cx%3D%2712%27%20cy%3D%279%27%20r%3D%272.6%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.5%27%2F%3E%3C%2Fpattern%3E%3C%2Fdefs%3E%3Crect%20width%3D%271200%27%20height%3D%27700%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cpolygon%20points%3D%27110%2C105%20430%2C360%2040%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Cpolygon%20points%3D%271090%2C105%201160%2C360%20770%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%3E%3Crect%20x%3D%2772%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%271052%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Ccircle%20cx%3D%2792%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27128%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271072%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271108%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3C%2Fg%3E%3Crect%20x%3D%270%27%20y%3D%27168%27%20width%3D%271200%27%20height%3D%27168%27%20fill%3D%27%230b1e3f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27178%27%20width%3D%271200%27%20height%3D%27142%27%20fill%3D%27url%28%23c%29%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27164%27%20width%3D%271200%27%20height%3D%278%27%20fill%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27322%27%20width%3D%271200%27%20height%3D%2718%27%20fill%3D%27%230e5c36%27%2F%3E%3Crect%20x%3D%27150%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.85%27%2F%3E%3Crect%20x%3D%27810%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.85%27%2F%3E%3Cpolygon%20points%3D%270%2C700%20190%2C340%201010%2C340%201200%2C700%27%20fill%3D%27url%28%23p%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%3E%3Cpolygon%20points%3D%27190%2C340%20330%2C340%20250%2C700%200%2C700%27%2F%3E%3Cpolygon%20points%3D%27470%2C340%20610%2C340%20610%2C700%20430%2C700%27%2F%3E%3Cpolygon%20points%3D%27750%2C340%20890%2C340%20970%2C700%20790%2C700%27%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%27none%27%20stroke%3D%27%23ffffff%27%20stroke-opacity%3D%27.55%27%20stroke-width%3D%274%27%3E%3Cpolygon%20points%3D%2770%2C682%20225%2C362%20975%2C362%201130%2C682%27%2F%3E%3Cline%20x1%3D%27600%27%20y1%3D%27362%27%20x2%3D%27600%27%20y2%3D%27682%27%2F%3E%3Cellipse%20cx%3D%27600%27%20cy%3D%27520%27%20rx%3D%27150%27%20ry%3D%2752%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%281010%2C548%29%27%3E%3Cellipse%20cx%3D%270%27%20cy%3D%2786%27%20rx%3D%2786%27%20ry%3D%2716%27%20fill%3D%27%2304140b%27%20opacity%3D%27.45%27%2F%3E%3Ccircle%20r%3D%2778%27%20fill%3D%27%23ffffff%27%2F%3E%3Cpath%20d%3D%27M0-30%2029-9%2018%2025%20-18%2025%20-29-9Z%27%20fill%3D%27%23071633%27%2F%3E%3Cpath%20d%3D%27M0-78%2014-48%20-14-48Z%20M74-24%2040-6%2029-9%2046-34Z%20M46%2063%2018%2025%2034%208%2066%2030Z%20M-46%2063%20-66%2030%20-34%208%20-18%2025Z%20M-74-24%20-46-34%20-29-9%20-40-6Z%27%20fill%3D%27%2314532d%27%2F%3E%3Ccircle%20r%3D%2778%27%20fill%3D%27none%27%20stroke%3D%27%23ffd23f%27%20stroke-width%3D%275%27%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E");--fc-player:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%201200%20700%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23071633%27%2F%3E%3Cstop%20offset%3D%27.55%27%20stop-color%3D%27%230b2a4a%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%27g%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23ffffff%27%20stop-opacity%3D%27.95%27%2F%3E%3Cstop%20offset%3D%27.35%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%27.45%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%270%27%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%27p%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%231b8244%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3Cpattern%20id%3D%27c%27%20width%3D%2716%27%20height%3D%2712%27%20patternUnits%3D%27userSpaceOnUse%27%3E%3Ccircle%20cx%3D%274%27%20cy%3D%274%27%20r%3D%272.6%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.55%27%2F%3E%3Ccircle%20cx%3D%2712%27%20cy%3D%279%27%20r%3D%272.6%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.5%27%2F%3E%3C%2Fpattern%3E%3C%2Fdefs%3E%3Crect%20width%3D%271200%27%20height%3D%27700%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cpolygon%20points%3D%27110%2C105%20430%2C360%2040%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Cpolygon%20points%3D%271090%2C105%201160%2C360%20770%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%3E%3Crect%20x%3D%2772%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%271052%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Ccircle%20cx%3D%2792%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27128%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271072%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271108%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3C%2Fg%3E%3Crect%20x%3D%270%27%20y%3D%27168%27%20width%3D%271200%27%20height%3D%27168%27%20fill%3D%27%230b1e3f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27178%27%20width%3D%271200%27%20height%3D%27142%27%20fill%3D%27url%28%23c%29%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27164%27%20width%3D%271200%27%20height%3D%278%27%20fill%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27322%27%20width%3D%271200%27%20height%3D%2718%27%20fill%3D%27%230e5c36%27%2F%3E%3Crect%20x%3D%27150%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.85%27%2F%3E%3Crect%20x%3D%27810%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.85%27%2F%3E%3Cpolygon%20points%3D%270%2C700%20190%2C340%201010%2C340%201200%2C700%27%20fill%3D%27url%28%23p%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%3E%3Cpolygon%20points%3D%27190%2C340%20330%2C340%20250%2C700%200%2C700%27%2F%3E%3Cpolygon%20points%3D%27470%2C340%20610%2C340%20610%2C700%20430%2C700%27%2F%3E%3Cpolygon%20points%3D%27750%2C340%20890%2C340%20970%2C700%20790%2C700%27%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%27none%27%20stroke%3D%27%23ffffff%27%20stroke-opacity%3D%27.55%27%20stroke-width%3D%274%27%3E%3Cpolygon%20points%3D%2770%2C682%20225%2C362%20975%2C362%201130%2C682%27%2F%3E%3Cline%20x1%3D%27600%27%20y1%3D%27362%27%20x2%3D%27600%27%20y2%3D%27682%27%2F%3E%3Cellipse%20cx%3D%27600%27%20cy%3D%27520%27%20rx%3D%27150%27%20ry%3D%2752%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%28205%2C455%29%27%20fill%3D%27%2304140b%27%20opacity%3D%27.72%27%3E%3Cellipse%20cx%3D%278%27%20cy%3D%27218%27%20rx%3D%27105%27%20ry%3D%2717%27%2F%3E%3Ccircle%20cx%3D%270%27%20cy%3D%27-118%27%20r%3D%2727%27%2F%3E%3Cpath%20d%3D%27M-22-92h46l12%2096-24%204-4%2092-30%204-8-88-38%2076-28-12%2044-86-14-92-58-58%2020-22%2052%2048%2022-8%2024%206%2050-52%2022%2020-56%2060Z%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%28318%2C650%29%27%3E%3Ccircle%20r%3D%2734%27%20fill%3D%27%23fff%27%2F%3E%3Cpath%20d%3D%27M0-13%2013-4%208%2011-8%2011-13-4Z%27%20fill%3D%27%23071633%27%2F%3E%3Ccircle%20r%3D%2734%27%20fill%3D%27none%27%20stroke%3D%27%23ffd23f%27%20stroke-width%3D%273%27%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E");--fc-trophy:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%201200%20700%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23071633%27%2F%3E%3Cstop%20offset%3D%27.55%27%20stop-color%3D%27%230b2a4a%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%27g%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23ffffff%27%20stop-opacity%3D%27.95%27%2F%3E%3Cstop%20offset%3D%27.35%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%27.45%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%270%27%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%27p%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%231b8244%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3Cpattern%20id%3D%27c%27%20width%3D%2716%27%20height%3D%2712%27%20patternUnits%3D%27userSpaceOnUse%27%3E%3Ccircle%20cx%3D%274%27%20cy%3D%274%27%20r%3D%272.6%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.55%27%2F%3E%3Ccircle%20cx%3D%2712%27%20cy%3D%279%27%20r%3D%272.6%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.5%27%2F%3E%3C%2Fpattern%3E%3C%2Fdefs%3E%3Crect%20width%3D%271200%27%20height%3D%27700%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cpolygon%20points%3D%27110%2C105%20430%2C360%2040%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Cpolygon%20points%3D%271090%2C105%201160%2C360%20770%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%3E%3Crect%20x%3D%2772%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%271052%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Ccircle%20cx%3D%2792%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27128%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271072%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271108%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3C%2Fg%3E%3Crect%20x%3D%270%27%20y%3D%27168%27%20width%3D%271200%27%20height%3D%27168%27%20fill%3D%27%230b1e3f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27178%27%20width%3D%271200%27%20height%3D%27142%27%20fill%3D%27url%28%23c%29%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27164%27%20width%3D%271200%27%20height%3D%278%27%20fill%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27322%27%20width%3D%271200%27%20height%3D%2718%27%20fill%3D%27%230e5c36%27%2F%3E%3Crect%20x%3D%27150%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.85%27%2F%3E%3Crect%20x%3D%27810%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.85%27%2F%3E%3Cpolygon%20points%3D%270%2C700%20190%2C340%201010%2C340%201200%2C700%27%20fill%3D%27url%28%23p%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%3E%3Cpolygon%20points%3D%27190%2C340%20330%2C340%20250%2C700%200%2C700%27%2F%3E%3Cpolygon%20points%3D%27470%2C340%20610%2C340%20610%2C700%20430%2C700%27%2F%3E%3Cpolygon%20points%3D%27750%2C340%20890%2C340%20970%2C700%20790%2C700%27%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%27none%27%20stroke%3D%27%23ffffff%27%20stroke-opacity%3D%27.55%27%20stroke-width%3D%274%27%3E%3Cpolygon%20points%3D%2770%2C682%20225%2C362%20975%2C362%201130%2C682%27%2F%3E%3Cline%20x1%3D%27600%27%20y1%3D%27362%27%20x2%3D%27600%27%20y2%3D%27682%27%2F%3E%3Cellipse%20cx%3D%27600%27%20cy%3D%27520%27%20rx%3D%27150%27%20ry%3D%2752%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%28600%2C300%29%27%3E%3Cellipse%20cx%3D%270%27%20cy%3D%27190%27%20rx%3D%27150%27%20ry%3D%2722%27%20fill%3D%27%2304140b%27%20opacity%3D%27.4%27%2F%3E%3Cpath%20d%3D%27M-82-120h164v34c0%2072-34%20118-82%20118s-82-46-82-118Z%27%20fill%3D%27%23ffd23f%27%2F%3E%3Cpath%20d%3D%27M-82-104c-62-8-74%2062-18%2088l10-26c-32-16-28-44%208-40ZM82-104c62-8%2074%2062%2018%2088l-10-26c32-16%2028-44-8-40Z%27%20fill%3D%27%23e8b91f%27%2F%3E%3Crect%20x%3D%27-16%27%20y%3D%2730%27%20width%3D%2732%27%20height%3D%2762%27%20fill%3D%27%23e8b91f%27%2F%3E%3Crect%20x%3D%27-62%27%20y%3D%2792%27%20width%3D%27124%27%20height%3D%2726%27%20rx%3D%276%27%20fill%3D%27%23071633%27%2F%3E%3Cpath%20d%3D%27M0-92l13%2027%2030%204-22%2021%205%2030-26-14-26%2014%205-30-22-21%2030-4Z%27%20fill%3D%27%23ffffff%27%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E");}#proLayer{background:linear-gradient(180deg,rgba(7,22,51,.68),rgba(4,20,11,.93) 70%),var(--fc-ball);background-size:cover;background-position:center top}.proTop{background:linear-gradient(90deg,rgba(7,22,51,.95),rgba(14,92,54,.92));border-color:rgba(255,210,63,.4)}.proCard{background:radial-gradient(420px 180px at 88% -40px,rgba(255,210,63,.14),transparent 65%),linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border-color:rgba(255,210,63,.3)}.proPlayer,.proNotif{background:linear-gradient(145deg,rgba(18,49,94,.94),rgba(11,61,39,.92));border-color:rgba(255,255,255,.16)}.proBtn{background:linear-gradient(135deg,#ffe98a,#ffd23f 45%,#1b8244);color:#071633}.proBtn.alt{background:linear-gradient(135deg,#1b8244,#0b2a4a);color:#fff}.proBtn.dark{background:linear-gradient(145deg,#12315e,#0b3d27);border-color:rgba(255,210,63,.4)}#phoneProBtn{background:linear-gradient(145deg,#12315e,#0e5c36);border-color:#ffd23f}#careerProBtn{background:linear-gradient(135deg,#ffd23f,#1b8244)}.proStat,.cineScore b,.cineLogos strong,.cineTag{color:#ffd23f}.proPitch{background:radial-gradient(ellipse at 50% 45%,rgba(255,255,255,.14),transparent 55%),repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 52px,transparent 52px 104px),repeating-linear-gradient(0deg,#16733b 0 40px,#1b8244 40px 80px);border-color:#ffd23f;box-shadow:inset 0 0 60px rgba(4,20,11,.55)}.proShirt{background:linear-gradient(135deg,#ffe98a,#1b8244)}.proPhone{background:linear-gradient(180deg,rgba(7,22,51,.72),rgba(4,20,11,.94)),var(--fc-ball);background-size:cover;background-position:center;border-color:#12315e}.proSmartphone{background:linear-gradient(180deg,rgba(7,22,51,.6),rgba(4,20,11,.95) 62%),var(--fc-player);background-size:cover;background-position:center 30%;border-color:#12315e}.phoneStats>div,.phoneMessage,.phoneEmpty{background:linear-gradient(145deg,rgba(18,49,94,.94),rgba(11,61,39,.92));border-color:rgba(255,255,255,.16)}.phoneStats b{color:#ffd23f}.phoneNav button.on{color:#ffd23f}.phoneApps i{background:linear-gradient(135deg,#ffe98a,#1b8244);color:#071633}.phoneAvatarBig{background:linear-gradient(135deg,#ffe98a,#1b8244)}.phoneMsgIcon{background:linear-gradient(145deg,#12315e,#0e5c36);border:1px solid rgba(255,210,63,.4)}.phoneAction{background:linear-gradient(135deg,#ffe98a,#ffd23f 45%,#1b8244);color:#071633}.phoneCard,.phoneAgent,.phoneCalendar{background:linear-gradient(145deg,rgba(18,49,94,.94),rgba(11,61,39,.92));border-color:rgba(255,210,63,.3)}.phoneClubHero,.phoneCalendar{background:linear-gradient(180deg,rgba(7,22,51,.45),rgba(4,20,11,.88)),var(--fc-ball);background-size:cover;background-position:center 65%}#transferCine{background:linear-gradient(180deg,rgba(7,22,51,.4),rgba(4,20,11,.9) 75%),var(--fc-trophy);background-size:cover;background-position:center}.tcSpot{background:radial-gradient(circle,rgba(255,255,255,.4),rgba(255,210,63,.18) 50%,transparent 70%)}#matchCine{background:linear-gradient(180deg,rgba(7,22,51,.42),rgba(4,20,11,.92) 78%),var(--fc-player);background-size:cover;background-position:center}.cineContent{background:linear-gradient(160deg,rgba(11,30,63,.92),rgba(7,22,51,.9) 55%,rgba(14,92,54,.88));border-color:rgba(255,210,63,.45)}.cineProgress i{background:linear-gradient(90deg,#1b8244,#ffd23f)}#goalCine{background:radial-gradient(circle at 18% 22%,rgba(255,210,63,.5) 0 4px,transparent 5px),radial-gradient(circle at 82% 18%,rgba(255,255,255,.55) 0 4px,transparent 5px),radial-gradient(circle at 68% 78%,rgba(53,208,106,.5) 0 4px,transparent 5px),radial-gradient(circle at 28% 82%,rgba(255,210,63,.45) 0 4px,transparent 5px),radial-gradient(circle,rgba(255,210,63,.28),transparent 65%)}#goalCine .goalFlash{color:#ffd23f;text-shadow:0 8px 35px #000,0 0 35px rgba(255,210,63,.8)}.repBar .tr{background:linear-gradient(90deg,#0b1e3f,#12315e)}.repBar .tr i{background:linear-gradient(90deg,#1b8244,#ffd23f)}';document.head.appendChild(s)}
function layer(html){var o=Q('#proLayer');if(o)o.remove();o=document.createElement('div');o.id='proLayer';o.innerHTML=html;document.body.appendChild(o);return o}
function base(title,body){return '<div class="proWrap"><div class="proTop"><button class="proBtn dark" id="proBack">↩ رجوع</button><b>'+title+'</b><span class="proMuted">⚽ PRO</span></div>'+body+'</div>'}
function toast(t){var e=Q('#proToast');if(e)e.remove();e=document.createElement('div');e.id='proToast';e.textContent=t;e.style.cssText='position:fixed;z-index:250;top:16px;left:50%;transform:translateX(-50%);background:#ffd23f;color:#06101b;padding:12px 18px;border-radius:12px;font-weight:900';document.body.appendChild(e);setTimeout(()=>e.remove(),2200)}
function close(){var o=Q('#proLayer');if(o)o.remove()}
function openManager(){save();var body='<div class="proCard"><div class="proMuted">النادي الحالي • الموسم '+M.season+'/'+(M.season+1)+'</div><h2>'+M.club+'</h2><div class="proGrid"><div><div class="proMuted">قوة الأساسيين</div><div class="proStat">'+avg(starters())+'</div></div><div><div class="proMuted">ميزانية الانتقالات</div><div class="proStat" style="font-size:22px">'+(M.budget/1e6).toFixed(1)+'M</div></div><div><div class="proMuted">السجل</div><b>'+M.wins+' فوز • '+M.draws+' تعادل • '+M.losses+' خسارة</b></div><div><div class="proMuted">الخطة</div><b>'+M.formation+' • '+M.style+'</b></div></div></div>';
body+='<div class="proGrid"><div class="proCard"><h3>🧠 التكتيك والتمركز</h3><label>الخطة</label><select id="pFormation" style="width:100%;padding:10px;background:linear-gradient(145deg,#12315e,#0b3d27);color:#fff;border:1px solid #3b5184;border-radius:9px">'+Object.keys(F).map(k=>'<option '+(M.formation===k?'selected':'')+'>'+k+'</option>').join('')+'</select><label>أسلوب اللعب</label><select id="pStyle" style="width:100%;padding:10px;background:linear-gradient(145deg,#12315e,#0b3d27);color:#fff;border:1px solid #3b5184;border-radius:9px">'+['متوازن','استحواذ','ضغط عالٍ','مرتدات سريعة','دفاع متأخر'].map(k=>'<option '+(M.style===k?'selected':'')+'>'+k+'</option>').join('')+'</select>';
[['press','الضغط'],['tempo','سرعة اللعب'],['width','عرض الملعب'],['line','خط الدفاع']].forEach(a=>body+='<label>'+a[1]+': <b id="v_'+a[0]+'">'+M[a[0]]+'</b></label><input type="range" min="0" max="100" value="'+M[a[0]]+'" data-tac="'+a[0]+'" style="width:100%;accent-color:#ffd23f">');
migrateManager();var sortedTable=M.table.slice().sort(function(a,b){return b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf});
 var squadMorale=Math.round(M.roster.reduce(function(s,p){return s+(p.morale||60)},0)/Math.max(1,M.roster.length));
 var xiChem=Math.round(starters().reduce(function(s,p){return s+((p.morale||60)+(p.form||50))/2},0)/Math.max(1,starters().length));
 body+='<div class="proGrid"><div class="proCard"><h3>📊 جدول الدوري</h3>'+sortedTable.map(function(t,i){return '<div style="display:flex;justify-content:space-between;margin:4px 0;'+(t.name===M.club?'color:#ffd23f;font-weight:900':'')+'"><span>'+(i+1)+'. '+t.name+'</span><b>'+t.pts+' نقطة • '+t.pl+' مباراة</b></div>'}).join('')+'</div>'+
 '<div class="proCard"><h3>🧪 غرفة الملابس</h3><p class="proMuted">معنويات القائمة '+squadMorale+'% • كيمياء الأساسيين '+xiChem+'%<br>فاتورة الرواتب الأسبوعية '+dMoney(M.roster.reduce(function(s,p){return s+(p.wage||0)},0))+' تُخصم كل جولة من الميزانية.</p><p class="proMuted">الهداف: '+((M.roster.slice().sort(function(a,b){return (b.goals||0)-(a.goals||0)})[0]||{}).name||'—')+' • الأكثر صناعة: '+((M.roster.slice().sort(function(a,b){return (b.assists||0)-(a.assists||0)})[0]||{}).name||'—')+'</p></div></div>';
 body+='<button class="proBtn" id="saveTac">حفظ التكتيك</button></div><div class="proCard"><h3>📋 التشكيل الأساسي — 11 لاعباً</h3><div class="proPitch" id="proPitch"></div><div class="proMuted">اضغط على لاعب لتغييره في المركز.</div></div></div><div class="proCard"><div style="display:flex;justify-content:space-between;gap:8px"><h3>👥 قائمة الفريق ('+M.roster.length+' لاعب)</h3><button class="proBtn alt" id="openMarket">سوق الانتقالات</button></div><div class="proFieldList" id="proRoster"></div></div><div class="proGrid"><div class="proCard"><h3>🏟️ إدارة النادي</h3><p class="proMuted">قراراتك التكتيكية تؤثر على نتيجة كل مباراة.</p><button class="proBtn" id="managerMatch">▶ خوض المباراة التالية</button></div><div class="proCard"><h3>📱 هاتف المدرب</h3><p class="proMuted">رسائل الإدارة والكشافين وتقارير المباريات.</p><button class="proBtn alt" id="managerPhone">فتح الهاتف</button></div></div>';
var d=layer(base('مهنة المدرب',body));d.querySelector('#proBack').onclick=close;
d.querySelector('#pFormation').onchange=e=>{M.formation=e.target.value;M.xi=F[M.formation].map((_,i)=>M.xi[i]||M.roster[i].id);save();openManager()};
d.querySelector('#pStyle').onchange=e=>{M.style=e.target.value;save()};
d.querySelectorAll('[data-tac]').forEach(e=>e.oninput=()=>{M[e.dataset.tac]=+e.value;d.querySelector('#v_'+e.dataset.tac).textContent=e.value});
d.querySelector('#saveTac').onclick=()=>{save();toast('تم حفظ التكتيك')};
var pitch=d.querySelector('#proPitch');F[M.formation].forEach((slot,i)=>{var p=M.roster.find(q=>q.id===M.xi[i])||M.roster[i],b=document.createElement('button');b.className='proSlot';b.style.left=slot[1]+'%';b.style.top=slot[2]+'%';b.innerHTML='<div class="proShirt">'+(i+1)+'</div>'+p.name.split(' ')[0]+'<br><small>'+(RN[slot[0]]||slot[0])+' • '+p.ovr+'</small>';b.onclick=()=>{var list=M.roster.map((q,j)=>j+' — '+q.name+' ('+q.pos+') • '+q.ovr).join('\n'),v=prompt('اكتب رقم اللاعب من القائمة:\\n'+list);if(v===null)return;var n=+v;if(!Number.isInteger(n)||!M.roster[n])return;var other=M.xi.indexOf(M.roster[n].id);if(other>=0)[M.xi[i],M.xi[other]]=[M.xi[other],M.xi[i]];else M.xi[i]=M.roster[n].id;save();openManager()};pitch.appendChild(b)});
var list=d.querySelector('#proRoster');M.roster.forEach(p=>{var e=document.createElement('div');e.className='proPlayer';
 e.innerHTML='<b>'+p.name+'</b><br><small class="proMuted">'+(RN[p.pos]||p.pos)+' • '+p.age+' سنة • '+p.ovr+' OVR • ⚽'+(p.goals||0)+' 🎯'+(p.assists||0)+'<br>معنويات '+Math.round(p.morale||60)+'% • فورمة '+Math.round(p.form||50)+'% • لياقة '+Math.round(p.stamina)+'% • راتب '+dMoney((p.wage||0))+'</small><br><span>'+(M.xi.includes(p.id)?'⭐ أساسي':M.bench.includes(p.id)?'بديل':'احتياطي')+'</span> ';
 var tb=document.createElement('button');tb.className='proBtn dark';tb.style.cssText='padding:6px 10px;font-size:12px';
 tb.textContent=M.xi.includes(p.id)?'إلى الدكة':'تصعيد للأساسيين';
 tb.onclick=function(){
  if(M.xi.includes(p.id)){var benchP=M.roster.find(function(q){return M.bench.indexOf(q.id)>=0&&M.xi.indexOf(q.id)<0});
   if(!benchP){toast('لا بديل متاح');return}
   M.xi[M.xi.indexOf(p.id)]=benchP.id;M.bench=M.bench.filter(function(id){return id!==benchP.id});M.bench.push(p.id);
  }else{var weakest=starters().slice().sort(function(a,b){return a.ovr-b.ovr})[0];
   if(weakest){M.xi[M.xi.indexOf(weakest.id)]=p.id;M.bench=M.bench.filter(function(id){return id!==p.id});if(M.bench.indexOf(weakest.id)<0)M.bench.push(weakest.id)}}
  p.morale=cl((p.morale||60)+(M.xi.includes(p.id)?3:-3),5,98);save();openManager()};
 e.appendChild(tb);list.appendChild(e)});
d.querySelector('#openMarket').onclick=openMarket;d.querySelector('#managerPhone').onclick=openPhone;d.querySelector('#managerMatch').onclick=playMatch}
function cinematic(p,done){var old=Q('#transferCine');if(old)old.remove();var d=document.createElement('div');d.id='transferCine';d.innerHTML='<div class="tcConf"></div><div class="tcBox"><div class="proMuted">TRANSFER DAY • إعلان رسمي</div><div class="tcSpot"><div class="tcPlayer">⚽</div></div><h1>مرحباً بك في '+M.club+'</h1><div style="color:#ffd23f;font-weight:900;font-size:22px">'+p.name+'</div><div class="tcPaper"><h2>عقد احتراف رسمي</h2><p>اللاعب: <b>'+p.name+'</b> • المركز: <b>'+(RN[p.pos]||p.pos)+'</b></p><p>مدة العقد: 4 مواسم • قيمة الصفقة: '+dMoney(p.value)+'</p><div class="tcSign">'+p.name.split(' ')[0]+' ✍</div><div style="color:#247b3b;font-weight:1000">تم التوقيع ✓</div></div><button class="proBtn" id="tcContinue">اعتماد الصفقة</button></div>';document.body.appendChild(d);d.querySelector('#tcContinue').onclick=()=>{d.remove();done()};setTimeout(()=>{if(d.isConnected)d.querySelector('#tcContinue').textContent='اعتماد الصفقة ✓'},1800)}
function openMarket(){migrateManager();if(M.marketWeek!==M.week||!M.market.length){M.market=Array.from({length:8},(_,i)=>({id:'t'+M.season+'_'+i,name:N[rand(0,N.length-1)]+' '+['النجار','السيد','فتحي','منصور'][rand(0,3)],pos:POS[rand(0,10)],ovr:rand(65,91),age:rand(17,28),value:rand(1,18)*1e6,wage:rand(4,28)*1000,morale:65,form:55,apps:0}));M.marketWeek=M.week;save()}var targets=M.market;var d=layer(base('سوق الانتقالات','<div class="proCard"><h3>💼 كشافة النادي</h3><div class="proMuted">ميزانيتك '+dMoney(M.budget)+' • فاتورة الرواتب الأسبوعية '+dMoney(M.roster.reduce(function(s,p){return s+(p.wage||0)},0))+' • أهداف الكشافة تتجدد كل جولة</div></div><div id="marketList"></div>'));d.querySelector('#proBack').onclick=openManager;var list=d.querySelector('#marketList');targets.forEach(p=>{var c=document.createElement('div');c.className='proCard';c.innerHTML='<h3>'+p.name+'</h3><div class="proMuted">'+(RN[p.pos]||p.pos)+' • '+p.age+' سنة • تقييم '+p.ovr+'</div><div class="proMuted">قيمة الصفقة '+(p.value/1e6).toFixed(1)+'M • راتب '+(p.wage/1000)+'K</div><button class="proBtn" '+(M.budget<p.value?'disabled':'')+'>تفاوض وضم اللاعب</button>';c.querySelector('button').onclick=()=>{if(M.budget<p.value)return toast('الميزانية لا تكفي');cinematic(p,()=>{M.budget-=p.value;M.market=M.market.filter(function(x){return x!==p});M.roster.push(p);M.bench.push(p.id);M.inbox.unshift({t:'صفقة جديدة: '+p.name,d:'انضم اللاعب إلى '+M.club+' بعد توقيع العقد.'});save();toast('تم تسجيل اللاعب رسمياً');openManager()})};list.appendChild(c)})}
function playMatch(){var strength=avg(starters()),opp=rand(61,88),tac=(M.style==='ضغط عالٍ'?2:M.style==='استحواذ'?1.5:M.style==='مرتدات سريعة'?1.2:0)+(M.press-50)/18+(M.tempo-50)/30,home=rand(0,1),chance=cl(.5+(strength-opp)/90+tac/35+(home?.08:0),.12,.86),win=Math.random()<chance,draw=!win&&Math.random()<.22,score=win?[rand(1,4),rand(0,1)]:draw?[rand(0,2),rand(0,2)]:[rand(0,1),rand(1,4)];if(draw)score[1]=score[0];M.wins+=win?1:0;M.draws+=draw?1:0;M.losses+=!win&&!draw?1:0;M.week++;M.budget+=win?750000:draw?300000:100000;M.history.unshift({week:M.week-1,score:score,opp:opp,win:win,draw:draw});M.inbox.unshift({t:'نتيجة الجولة '+(M.week-1)+': '+score[0]+' - '+score[1],d:'قوة فريقك '+strength+' • قوة الخصم '+opp+'. '+(win?'فوز مهم!':draw?'تعادل.':'خسارة، راجع خطتك.')});var xiNow=starters();
 for(var gi=0;gi<score[0];gi++){var scorer=xiNow[rand(7,10)]||xiNow[rand(0,10)];if(scorer){scorer.goals=(scorer.goals||0)+1;scorer.morale=cl((scorer.morale||60)+5,0,100)}
  var maker=xiNow[rand(4,10)];if(maker&&maker!==scorer)maker.assists=(maker.assists||0)+1}
 xiNow.forEach(function(p){p.apps=(p.apps||0)+1;p.form=cl((p.form||50)+(win?5:draw?1:-5),5,98);p.morale=cl((p.morale||60)+(win?4:draw?0:-4),5,98)});
 var wageBill=M.roster.reduce(function(s,p){return s+(p.wage||0)},0);M.budget=Math.max(0,M.budget-wageBill);
 migrateManager();var myRow=M.table.find(function(t){return t.name===M.club})||M.table[0];
 var oppRow=M.table.filter(function(t){return t!==myRow})[rand(0,M.table.length-2)];
 function applyRow(row,gf,ga){row.pl++;row.gf+=gf;row.ga+=ga;row.pts+=gf>ga?3:gf===ga?1:0}
 applyRow(myRow,score[0],score[1]);if(oppRow)applyRow(oppRow,score[1],score[0]);
 M.table.forEach(function(t){if(t===myRow||t===oppRow)return;var gf=rand(0,3),ga=rand(0,3);applyRow(t,gf,ga)});
 M.roster.forEach(p=>{var played=M.xi.indexOf(p.id)>=0;p.stamina=cl(p.stamina+(played?-rand(8,20):rand(10,22)),35,100)});
 save();var poss=cl(Math.round(50+(strength-opp)*0.7+(M.style==='استحواذ'?8:M.style==='ضغط عالٍ'?4:M.style==='مرتدات سريعة'?-6:0)+rand(-4,4)),28,72),sh=[Math.max(score[0]+rand(2,8),score[0]),Math.max(score[1]+rand(2,8),score[1])],onT=[Math.min(sh[0],score[0]+rand(0,4)),Math.min(sh[1],score[1]+rand(0,4))];
 var bar=function(a,label,b){var tot=Math.max(1,a+b);return '<div class="repBar"><b>'+a+'</b><div class="tr"><i style="width:'+Math.round(a/tot*100)+'%"></i></div><span class="proMuted">'+label+'</span><div class="tr away"><i style="width:'+Math.round(b/tot*100)+'%"></i></div><b>'+b+'</b></div>'};
 var report='<div class="proCard"><h3 style="text-align:center">📊 إحصائيات المباراة</h3>'+bar(poss,'الاستحواذ %',100-poss)+bar(sh[0],'التسديدات',sh[1])+bar(onT[0],'على المرمى',onT[1])+'<p class="proMuted" style="text-align:center">'+(win?'خطتك اشتغلت: سيطرت على إيقاع المباراة.':draw?'مباراة متكافئة — تفصيلة صغيرة كانت هتحسمها.':'الخصم كان أخطر على المرمى؛ راجع التكتيك والتشكيل.')+'</p></div>';
 var d=layer(base('تقرير المباراة','<div class="proCard" style="text-align:center"><div class="proMuted">نهاية المباراة • '+M.club+'</div><div style="font-size:54px;font-weight:1000;color:#ffd23f;margin:12px">'+score[0]+' — '+score[1]+'</div><h2>'+(win?'🏆 فوز تكتيكي!':draw?'تعادل':'هزيمة')+'</h2><p class="proMuted">تقييم التشكيل '+strength+' • الخصم '+opp+'</p></div>'+report+'<button class="proBtn" id="afterMatch">متابعة</button>'));d.querySelector('#proBack').onclick=openManager;d.querySelector('#afterMatch').onclick=openManager}
function openPhone(){var d=layer('<div class="proPhone"><div class="proTop"><button class="proBtn dark" id="proBack">رجوع</button><b>📱 هاتف المدرب</b><span>🔋 98%</span></div><div style="text-align:center;padding:18px"><div style="font-size:38px">📲</div><h2>'+M.club+'</h2><div class="proMuted">الموسم '+M.season+' • الأسبوع '+M.week+'</div></div><button class="proBtn" id="phoneMarket" style="width:100%">📨 سوق الانتقالات</button>'+M.inbox.slice(0,12).map(x=>'<div class="proNotif"><b>'+x.t+'</b><p class="proMuted">'+x.d+'</p></div>').join('')+'<button class="proBtn dark" id="clearMsgs" style="width:100%">مسح الإشعارات</button></div>');d.querySelector('#proBack').onclick=openManager;d.querySelector('#phoneMarket').onclick=openMarket;d.querySelector('#clearMsgs').onclick=()=>{M.inbox=[];save();openPhone()}}
function phoneEsc(v){return String(v??'').replace(/[&<>"']/g,function(c){return c==='&'?'&amp;':c==='<'?'&lt;':c==='>'?'&gt;':c==='"'?'&quot;':'&#39;'})}
function phoneData(){try{return JSON.parse(localStorage.getItem('legend_player_phone_v1'))||{messages:[]}}catch(e){return{messages:[]}}}
function playerPhone(view){
 var s=typeof S!=='undefined'&&S?S:null,store=phoneData(),name=s?s.name:'لاعب جديد',club=s?dClub(s).name:'أكاديمية الناشئين',age=s?s.age:16;
 var tabs=[['home','⌂','الرئيسية'],['messages','✉','الرسائل'],['agent','♙','الوكيل'],['club','⚽','النادي'],['calendar','▦','المواعيد']];
 var d=layer('<div class="proPhone proSmartphone"><div class="phoneStatus"><span>9:41 ◉</span><span>◈ 5G ▰</span></div><div class="phoneHead"><button class="proBtn dark" id="phoneClose">×</button><div><b>FC MOBILE</b><small>مركز اللاعب الذكي</small></div><span class="phoneAvatar">⚽</span></div><div class="phoneIdentity"><div class="phoneGlow"></div><div class="phoneAvatarBig">👤</div><div><b>'+phoneEsc(name)+'</b><small>'+phoneEsc(club)+' • '+age+' سنة</small></div><span class="phoneOnline">● متصل</span></div><main id="phoneScreen"></main><nav class="phoneNav">'+tabs.map(t=>'<button data-pv="'+t[0]+'"><span>'+t[1]+'</span><small>'+t[2]+'</small></button>').join('')+'</nav><div class="phoneHomeBar"></div></div>');
 function go(v){
  var screen=d.querySelector('#phoneScreen'),unread=store.messages.filter(x=>!x.read).length;
  d.querySelectorAll('[data-pv]').forEach(b=>b.classList.toggle('on',b.dataset.pv===v));
  var stats=s?'<div class="phoneStats"><div><b>'+(s.st?.goals||0)+'</b><small>أهداف</small></div><div><b>'+(s.st?.ast||0)+'</b><small>صناعة</small></div><div><b>'+(s.st?.apps||0)+'</b><small>مباريات</small></div><div><b>'+(typeof me==='function'?me():'—')+'</b><small>التقييم</small></div></div>':'<div class="phoneEmpty">ابدأ مهنة لاعب لعرض إحصائياتك الحقيقية هنا.</div>';
  if(v==='home')screen.innerHTML='<div class="phoneWelcome"><small>مساء الخير يا بطل 👋</small><h2>جاهز للخطوة التالية؟</h2><p>كل تفاصيل مسيرتك في مكان واحد.</p></div>'+stats+'<div class="phoneSectionTitle">تطبيقاتك</div><div class="phoneApps"><button data-open="messages"><i>✉</i><b>الرسائل</b><small>'+unread+' غير مقروءة</small></button><button data-open="agent"><i>♙</i><b>الوكيل</b><small>عقود وعروض</small></button><button data-open="club"><i>⚽</i><b>النادي</b><small>الفريق والإدارة</small></button><button data-open="calendar"><i>▦</i><b>المواعيد</b><small>المباراة القادمة</small></button><button data-open="news"><i>◉</i><b>الأخبار</b><small>موجز الكرة</small></button><button data-open="profile"><i>◎</i><b>ملفي</b><small>بيانات اللاعب</small></button><button data-open="depth"><i>🎯</i><b>عمق المسيرة</b><small>أهداف وكيمياء وعقد</small></button></div><div class="phoneCard"><b>💡 نصيحة اليوم</b><p>التزم بالتدريب وحافظ على طاقتك؛ الأداء الجيد يرفع تقييمك وفرص مشاركتك.</p></div>';
  else if(v==='messages'){var msgs=store.messages.length?store.messages.map((m,i)=>'<article class="phoneMessage"><div class="phoneMsgIcon">'+(m.icon||'✉')+'</div><div><b>'+phoneEsc(m.title)+'</b><p>'+phoneEsc(m.body)+'</p><small>'+phoneEsc(m.time||'اليوم')+'</small></div><span>'+(m.read?'':'●')+'</span></article>').join(''):'<div class="phoneEmpty">لا توجد رسائل جديدة الآن.</div>';screen.innerHTML='<div class="phonePageTitle"><small>صندوق الوارد</small><h2>الرسائل</h2><p>تحديثات النادي والوكيل والعروض.</p></div>'+msgs+'<button class="phoneAction" id="phoneReadAll">تحديد الكل كمقروء</button>';
   store.messages.forEach(m=>m.read=true);localStorage.setItem('legend_player_phone_v1',JSON.stringify(store));
  }
  else if(v==='agent'){var ad=s?dEnsure(s):null,ac=ad?dContractSync(s,ad):null;
   var aAvg=s&&s.st&&s.st.apps?(s.st.rat/s.st.apps).toFixed(2):'—';
   var advice=!s?'ابدأ مهنة لاعب أولاً حتى أتابع أداءك وعقدك.':
     ad.injury?'أنت مصاب ('+phoneEsc(ad.injury.type)+') — ركّز على التأهيل، وسأحمي موقفك التعاقدي.':
     (+aAvg>=7.4?'أرقامك قوية (متوسط '+aAvg+') — وقت مناسب لطلب زيادة أو سماع عروض.':
      +aAvg>=6.7?'مستواك ثابت (متوسط '+aAvg+') — سلسلة مباريات قوية ترفع قيمتك التفاوضية.':
      'تحتاج رفع متوسطك ('+aAvg+') قبل أي تفاوض جاد على الراتب.');
   screen.innerHTML='<div class="phonePageTitle"><small>إدارة مسيرتك</small><h2>وكيلك الرياضي</h2><p>عقود ومكافآت وتفاوض حقيقي.</p></div><div class="phoneAgent"><div class="phoneAgentAvatar">🤵</div><b>مروان — وكيل اللاعبين</b><small>متاح لمتابعة مسيرتك</small><p>'+advice+'</p></div>'+
   (s?'<div class="phoneCard"><b>📑 عقدك الحالي</b><p>الراتب: '+dMoney(dNum(s.wage,0))+' أسبوعياً • متبقي '+ac.yearsLeft+' سنوات</p><p>مكافأة هدف '+dMoney(ac.goalBonus)+' • صناعة '+dMoney(ac.assistBonus)+' • فوز '+dMoney(ac.winBonus)+'</p><p>ثقة الإدارة '+Math.round(ad.boardTrust)+'% • ثقة المدرب '+Math.round(ad.coachTrust)+'%</p></div>'+
   '<button class="phoneAction" id="phoneDemandRaise">طلب زيادة راتب عبر الوكيل</button><button class="phoneAction" data-open="depth" style="background:linear-gradient(135deg,#46eaff,#218ac4)">فتح ملف العقد والمكافآت</button>'
   :'<button class="phoneAction" id="phoneAskAgent">طلب تقييم من الوكيل</button>');}
  else if(v==='club'){var cd=s?dEnsure(s):null;
   screen.innerHTML='<div class="phonePageTitle"><small>غرفة الملابس</small><h2>'+phoneEsc(club)+'</h2><p>حالتك الحقيقية داخل الفريق.</p></div><div class="phoneClubHero">🏟️<b>'+phoneEsc(club)+'</b><small>ناديك الحالي</small></div>'+
   (s?'<div class="phoneCard"><b>حالتك داخل الفريق</b><p>المركز: '+phoneEsc(D_POS_AR[s.pos]||s.pos)+' • معنوياتك '+Math.round(s.morale)+'% • طاقتك '+Math.round(s.energy)+'%</p><p>كيمياء الفريق '+Math.round(cd.chemistry)+'% • معنويات الفريق '+Math.round(cd.teamMorale)+'%</p><p>ثقة المدرب '+Math.round(cd.coachTrust)+'% • ثقة الإدارة '+Math.round(cd.boardTrust)+'%'+(cd.injury?'</p><p>🤕 مصاب: '+phoneEsc(cd.injury.type)+' — تأهيل '+Math.round(cd.injury.progress)+'%':'')+'</p></div><button class="phoneAction" data-open="depth">عمق المسيرة: أهداف وعقد وصحافة</button>'
   :'<div class="phoneEmpty">ابدأ مسيرتك لعرض حالة فريقك.</div>');}
  else if(v==='calendar'){var fxList=s?dFixtures(s).filter(function(f){return f.status!=='played'}).slice(0,5):[];
   var myPos=s?(dTable(s).find(function(x){return x.mine})||{}).pos:null;
   var scout=s?dScout(s,dEnsure(s)):null;
   screen.innerHTML='<div class="phonePageTitle"><small>جدول الموسم</small><h2>المواعيد</h2><p>مركزك في الدوري: '+(myPos||'—')+'</p></div>'+
   (fxList.length?fxList.map(function(f){return '<div class="phoneMessage"><div class="phoneMsgIcon">'+(f.status==='next'?'⏭':'📅')+'</div><div><b>ج'+f.round+' • '+phoneEsc(f.label)+'</b><p>قوة الخصم '+f.oppStr+(f.status==='next'&&scout?' • خطورة '+scout.threat+'% — '+scout.verdict:'')+'</p></div></div>'}).join(''):'<div class="phoneEmpty">لا مباريات قادمة في الجدول.</div>')+
   '<button class="phoneAction" data-open="depth">الجدول الكامل وكشف الخصم</button>';}
  else if(v==='news'){var dn=s?dEnsure(s):null;
   screen.innerHTML='<div class="phonePageTitle"><small>موجز الكرة</small><h2>أخبارك</h2><p>عناوين حقيقية من مسيرتك: مباريات وجوائز وإصابات وأهداف.</p></div>'+
   (dn&&dn.pressQ?'<div class="phoneCard" style="border:1px solid #ffd23f"><b>🎙️ مؤتمر صحفي بانتظارك</b><p>'+phoneEsc(dn.pressQ.q)+'</p><button class="phoneAction" data-open="depth-news">الرد على الصحافة</button></div>':'')+
   (dn&&dn.news.length?dn.news.slice(0,10).map(function(n){return '<div class="phoneMessage"><div class="phoneMsgIcon">'+n.icon+'</div><div><b>'+phoneEsc(n.title)+'</b><p>'+phoneEsc(n.body)+'</p><small>موسم '+n.season+' • جولة '+(dNum(n.week,0)+1)+'</small></div></div>'}).join(''):'<div class="phoneEmpty">لا أخبار بعد — العب مباراة وستبدأ العناوين.</div>');}
  else screen.innerHTML='<div class="phonePageTitle"><small>بياناتك</small><h2>ملف اللاعب</h2></div>'+stats+'<div class="phoneCard"><b>'+phoneEsc(name)+'</b><p>النادي: '+phoneEsc(club)+'</p><p>العمر: '+age+'</p><p>المركز: '+(s&&typeof POS!=='undefined'?phoneEsc(POS[s.pos]?.n||s.pos):'—')+'</p></div>';
  var read=d.querySelector('#phoneReadAll');if(read)read.onclick=()=>{store.messages.forEach(m=>m.read=true);localStorage.setItem('legend_player_phone_v1',JSON.stringify(store));go('messages')};
  var ask=d.querySelector('#phoneAskAgent');if(ask)ask.onclick=()=>{store.messages.unshift({title:'تقييم الوكيل',body:'تم استلام طلبك. واصل التدريب والمشاركة وسنراجع تطورك بعد المباراة القادمة.',icon:'🤵',time:'الآن',read:false});localStorage.setItem('legend_player_phone_v1',JSON.stringify(store));go('messages')};
  screen.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{if(b.dataset.open==='depth'){openDepth('overview')}else if(b.dataset.open==='depth-news'){openDepth('news')}else go(b.dataset.open)});
  var pdr=d.querySelector('#phoneDemandRaise');if(pdr)pdr.onclick=()=>{var res=dDemandRaise(s);toast(res.ok?'الإدارة قدمت عرضاً مضاداً — راجعه في ملف العقد':res.reason);go('agent')};
 }
 var fromCareer=!!(Q('#nav')&&getComputedStyle(Q('#nav')).display!=='none');d.querySelector('#phoneClose').onclick=()=>{close();if(fromCareer&&typeof render==='function')render();else if(window.homeScreen)window.homeScreen()};
 d.querySelectorAll('[data-pv]').forEach(b=>b.onclick=()=>go(b.dataset.pv));
 go(view||'home');
}
function matchIntro(cfg,done){
 var d=document.createElement('div');d.id='matchCine';d.innerHTML='<div class="cineLights"></div><div class="cineContent"><div class="cineTag">MATCHDAY • PRESENTATION</div><div class="cineLogos"><div><span>🏟️</span><b>'+phoneEsc(cfg.homeName||'الفريق الأول')+'</b></div><strong>VS</strong><div><span>🛡️</span><b>'+phoneEsc(cfg.awayName||'الفريق الثاني')+'</b></div></div><h1>ليلة كروية جديدة</h1><p>الجماهير في المدرجات… والأنظار على أرض الملعب</p><div class="cineProgress"><i></i></div><div class="cineTip">💡 '+pickTip()+'</div><button class="proBtn" id="cineSkip">تخطي المقدمة ▶</button></div>';
 document.body.appendChild(d);var timer=setTimeout(done,3200);d.querySelector('#cineSkip').onclick=function(){clearTimeout(timer);done()};
}
var TIPS_PRO=['مرّر بدري قبل ما الضغط يقفل عليك — التمريرة السريعة بتفتح الملعب كله.','الركض السريع بيستهلك لياقتك؛ استخدمه في اللحظة الصح بس.','سدّد من زاوية مفتوحة بدل التسديد في الزحمة.','المراوغة على الجنب فرصة، وفي نص الملعب مخاطرة — اختار مكانك صح.','تابع أهداف المدرب: تحقيقها بيرفع ثقته فيك وفرص مشاركتك.','بعد الماتش بص على إحصائياتك هنا: هي اللي بتقولك تطوّر إيه الأسبوع الجاي.'];
function pickTip(){return TIPS_PRO[Math.floor(Math.random()*TIPS_PRO.length)]}
function resultStats(r){
 var st=(r&&r.stats)||null;if(!st)return '';
 var acc=st.pa>0?Math.round((st.pc||0)/st.pa*100)+'%':'—';
 var tiles=[[st.g||0,'أهدافك ⚽'],[st.a||0,'صناعة 🎯'],[st.sh||0,'تسديدات'],[st.pa||0,'تمريرات'],[acc,'دقة التمرير'],[st.tk||0,'تدخلات'],[st.touch||0,'لمسات'],[st.lost||0,'فقدت الكورة']];
 var verdict=(st.g>=3)?'🌟 هاتريك! ليلة الأساطير يا بطل':(st.g>=2)?'⭐⭐ نجم المباراة بلا منازع':(st.g===1&&st.a>=1)?'⭐ هدف وصناعة — مباراة متكاملة':(st.g===1)?'⚽ هدف يتحط في سيرتك الذاتية':(st.a>=1)?'🎯 صانع لعب حقيقي النهاردة':(st.sh>=3)?'🔥 كنت قريب كذا مرة — الهدف جاي':(st.tk>=3)?'🛡️ جدار دفاعي النهاردة':'💪 مجهود محترم — الماتش الجاي فرصتك';
 return '<div class="cineVerdict">'+verdict+'</div><div class="cineStats">'+tiles.map(function(t){return '<div><b>'+t[0]+'</b><small>'+t[1]+'</small></div>'}).join('')+'</div>'}
function showResultCine(cfg,r,done){
 var d=document.createElement('div');d.id='matchCine';var win=r.tg>r.og,draw=r.tg===r.og;
 d.innerHTML='<div class="cineLights"></div><div class="cineContent"><div class="cineTag">FULL TIME • نهاية المباراة</div><h1>'+(win?'انتصار مستحق 🏆':draw?'تعادل مثير 🤝':'صافرة النهاية')+'</h1><div class="cineScore"><span>'+phoneEsc(cfg.homeName||'فريقك')+'</span><b>'+r.tg+' — '+r.og+'</b><span>'+phoneEsc(cfg.awayName||'الخصم')+'</span></div>'+resultStats(r)+'<p>لحظة حاسمة في مشوارك الكروي</p><button class="proBtn" id="cineContinue">متابعة</button></div>';
 document.body.appendChild(d);d.querySelector('#cineContinue').onclick=function(){d.remove();done()};
}
function watchGoalMoments(){
 if(window.__goalCineWatcher)return;window.__goalCineWatcher=true;
 var last='',timer=0;
 var observer=new MutationObserver(function(){
  var msg=Q('#msg3');if(!msg)return;var t=msg.textContent||'';
  if(t&&t!==last&&/جوووول|سجلت أنت|هدف بتمريرتك/.test(t)){
   last=t;var old=Q('#goalCine');if(old)old.remove();var o=document.createElement('div');o.id='goalCine';o.innerHTML='<div class="goalFlash">GOAL</div><div class="goalText">⚽ '+phoneEsc(t)+'</div><div class="goalSub">'+['اهتزاز المدرجات • لحظة لا تُنسى','الجماهير واقفة على رجليها! ⚽','دي كورة تتحط في متحف الأهداف!','صوت المدرجات وصل للسما!'][Math.floor(Math.random()*4)]+'</div>';var target=Q('#mo')||document.body;target.appendChild(o);clearTimeout(timer);timer=setTimeout(()=>o.remove(),2300);
  }
 });
 observer.observe(document.body,{childList:true,subtree:true,characterData:true});
}
function hookTransfer(){document.addEventListener('click',function(e){var b=e.target.closest('button[data-o]');if(!b||!b.onclick||b.dataset.cineBusy)return;var fn=b.onclick;b.onclick=null;b.dataset.cineBusy='1';e.preventDefault();e.stopImmediatePropagation();var s=typeof S!=='undefined'?S:null,n=s?s.name:'لاعبك',desc=b.textContent.trim();var d=document.createElement('div');d.id='transferCine';d.innerHTML='<div class="tcConf"></div><div class="tcBox"><div class="proMuted">OFFICIAL SIGNING</div><div class="tcSpot"><div class="tcPlayer">🏃‍♂️</div></div><h1>لحظة توقيع تاريخية</h1><div style="font-size:23px;color:#ffd23f;font-weight:1000">'+n+'</div><div class="tcPaper"><h2>عقد احتراف</h2><p>'+desc+'</p><div class="tcSign">'+n.split(' ')[0]+' ✍</div><div style="color:#247b3b;font-weight:1000">تم التوقيع ✓</div></div><button class="proBtn" id="tcContinue">إكمال الانتقال</button></div>';document.body.appendChild(d);d.querySelector('#tcContinue').onclick=()=>{d.remove();delete b.dataset.cineBusy;b.onclick=fn;fn.call(b)};setTimeout(()=>{if(d.isConnected)d.querySelector('#tcContinue').textContent='اعتماد التوقيع ✓'},1800)},true)}
/* ================= Career Depth v15 =================
   أنظمة مسيرة عميقة محفوظة داخل S.depth (ترحيل آمن من أي حفظ قديم):
   أهداف موسم ديناميكية • معنويات/كيمياء/ثقة مدرب وإدارة • أخبار وصحافة تفاعلية
   عقود ومكافآت أداء وتفاوض • إصابات وتأهيل بخطط • XP وسمات وأسلوب لعب
   جوائز شهرية/موسمية • منافسون وسباق هدافين • جدول بمناطق وكشف خصم.
   كل نظام يؤثر فعلياً: مال/معنويات/شهرة/طاقة/قدرات في ctx + modifiers() للمباراة. */
var DEPTH_V=15;
var D_ATTRS=['pace','shoot','pass','drib','def','phys'];
var D_ATTR_AR={pace:'السرعة',shoot:'التسديد',pass:'التمرير',drib:'المراوغة',def:'الدفاع',phys:'القوة'};
var D_POS_AR={GK:'حارس',CB:'قلب دفاع',RB:'ظهير أيمن',LB:'ظهير أيسر',DM:'ارتكاز',CM:'وسط',CAM:'صانع لعب',W:'جناح',LW:'جناح أيسر',RW:'جناح أيمن',ST:'مهاجم'};
var D_TRAITS={
 finisher:{n:'قنّاص',d:'+تسديد فعّال داخل المنطقة',need:'10 أهداف في موسم'},
 creator:{n:'صانع فرص',d:'+صناعة وتمرير حاسم',need:'8 صناعات في موسم'},
 dribbler:{n:'مراوغ خطير',d:'+تجاوز المدافعين',need:'مراوغة 82+ و5 أهداف'},
 wall:{n:'جدار دفاعي',d:'+تدخلات وشباك نظيفة',need:'6 شباك نظيفة في موسم'},
 engine:{n:'محرك لا يهدأ',d:'+تحمل وتغطية ملعب',need:'30 مشاركة في موسم'},
 leader:{n:'قائد غرفة الملابس',d:'+كيمياء ومعنويات الفريق',need:'كيمياء 75+ و20 مشاركة'},
 clutch:{n:'رجل اللحظات الحاسمة',d:'+أداء في المباريات المتقاربة',need:'5 أهداف في انتصارات بفارق هدف'},
 ironman:{n:'رجل حديدي',d:'-خطر إصابة',need:'25 مشاركة دون إصابة'},
 speedster:{n:'صاروخ',d:'+انطلاقات خلف الدفاع',need:'سرعة 86+'},
 veteran:{n:'خبرة السنين',d:'+هدوء وثبات تقييم',need:'عمر 30+ و100 مشاركة مسيرة'}};
var D_RIVAL_NAMES=['كريم الشاذلي','سامح رضوان','طارق البلتاجي','حسام الدين علي','وليد النجار','أيمن السعدني','محمود القاضي','شريف العربي','نبيل الحداد','رامي الشناوي'];
function dNum(v,d){v=+v;return Number.isFinite(v)?v:d}
function dCl(v,a,b){return Math.max(a,Math.min(b,dNum(v,a)))}
function dHash(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function dRng(seed){var a=dHash(seed);return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function dPick(rng,arr){return arr[Math.min(arr.length-1,Math.floor(rng()*arr.length))]}
function dClub(ctx){
 /* v17: محلّل هوية واحد — لا clubs[0] (ريال مدريد) بديلًا عن ناديك */
 try{if(ctx&&typeof window!=='undefined'&&window.CAREER_TRUTH){
  var rc=CAREER_TRUTH.repairIdentity(ctx);if(rc)return rc}}catch(e){}
 if(ctx&&Array.isArray(ctx.clubs)){
  var byId=ctx.clubs.filter(function(c){return c&&+c.id===+ctx.club})[0];
  if(byId)return byId;
  var idName=ctx.identity&&ctx.identity.club;
  var byName=idName?ctx.clubs.filter(function(c){return c&&c.name===idName})[0]:null;
  if(byName)return byName;
 }
 return{name:(ctx&&ctx.identity&&ctx.identity.club)||'ناديك',tier:2,str:55}}
function dTier(ctx){return dCl(dClub(ctx).tier==null?2:dClub(ctx).tier,0,2)}
function dOvr(ctx){var a=(ctx&&ctx.a)||{},w={ST:[.2,.35,.05,.2,0,.2],W:[.3,.2,.15,.3,0,.05],CAM:[.1,.2,.35,.25,0,.1],CM:[.1,.1,.3,.15,.2,.15],CB:[.1,0,.1,.05,.45,.3],GK:[0,0,.1,0,.6,.3]}[ctx&&ctx.pos]||[.15,.15,.25,.15,.15,.15];
 return Math.round(D_ATTRS.reduce(function(s,k,i){return s+dNum(a[k],50)*w[i]},0))}
function dWage(ctx){return Math.max(50,dNum(ctx&&ctx.wage,200))}
function dNews(D,icon,title,body,kind){D.news.unshift({id:'n'+(++D.seq),icon:icon,title:title,body:body,kind:kind||'info',week:D.weekSeen,season:D.season,read:false});if(D.news.length>40)D.news.length=40}
function dLedger(D,label,amount){if(!amount)return;D.ledger.unshift({label:label,amount:Math.round(amount),week:D.weekSeen,season:D.season});if(D.ledger.length>60)D.ledger.length=60;
 if(amount>0)D.totals.bonusPaid+=Math.round(amount);else D.totals.spent+=Math.round(-amount)}
function dPay(ctx,D,label,amount){amount=Math.round(amount);if(!amount)return 0;ctx.money=Math.max(0,dNum(ctx.money,0)+amount);dLedger(D,label,amount);return amount}

/* --- أهداف الموسم الديناميكية --- */
function dGenObjectives(ctx,D){
 var tier=dTier(ctx),ovr=dOvr(ctx),pos=ctx.pos||'ST',atk=['ST','W'].indexOf(pos)>=0,mid=['CAM','CM'].indexOf(pos)>=0;
 var wage=dWage(ctx),week=dNum(ctx.week,0),left=Math.max(4,38-week),prorate=left/38;
 var goals=Math.max(2,Math.round((atk?9+ovr/6:mid?5+ovr/12:2)*(1.25-tier*.22)*prorate));
 var ast=Math.max(2,Math.round((mid?8:atk?5:3)*(1.2-tier*.2)*prorate));
 var ratT=Math.round((6.6+Math.max(0,ovr-60)*.02+(2-tier)*.12)*10)/10;
 var apps=Math.min(left,Math.max(6,Math.round(left*.72)));
 var posT=tier===0?4:tier===1?3:2;
 var cs=Math.max(3,Math.round(10*prorate));
 var list=[
  {id:'obj_goals',kind:'goals',src:'coach',t:'سجّل '+goals+' هدفاً هذا الموسم',target:goals,reward:Math.round(wage*6)},
  {id:'obj_ast',kind:'assists',src:'coach',t:'اصنع '+ast+' أهداف',target:ast,reward:Math.round(wage*5)},
  {id:'obj_rat',kind:'rating',src:'board',t:'متوسط تقييم '+ratT.toFixed(1)+' أو أعلى',target:ratT,reward:Math.round(wage*6)},
  {id:'obj_apps',kind:'apps',src:'board',t:'شارك في '+apps+' مباراة',target:apps,reward:Math.round(wage*4)},
  {id:'obj_pos',kind:'teamPos',src:'board',t:'أنهِ الموسم ضمن أول '+posT, target:posT,reward:Math.round(wage*8)}];
 if(!atk)list.push({id:'obj_cs',kind:'cleanSheets',src:'coach',t:'حقق '+cs+' شباك نظيفة',target:cs,reward:Math.round(wage*5)});
 list.push({id:'obj_fans',kind:'fanTrust',src:'personal',t:'ارفع ثقة الجماهير إلى 70%',target:70,reward:Math.round(wage*3)});
 return list.map(function(o){o.current=0;o.status='active';o.stretched=false;o.reviewed=false;o.deadline=38;return o});
}
function dObjCurrent(ctx,D,o){
 var st=ctx.st||{};
 if(o.kind==='goals')return dNum(st.goals,0);
 if(o.kind==='assists')return dNum(st.ast,0);
 if(o.kind==='apps')return dNum(st.apps,0);
 if(o.kind==='rating')return st.apps?Math.round(dNum(st.rat,0)/st.apps*10)/10:0;
 if(o.kind==='cleanSheets')return dNum(D.seasonStats.cleanSheets,0);
 if(o.kind==='fanTrust')return Math.round(dNum(ctx.fanTrust,50));
 if(o.kind==='teamPos'){var t=dTable(ctx);var me=t.find(function(x){return x.mine});return me?me.pos:99}
 return 0;
}
function dObjMet(ctx,D,o){var c=dObjCurrent(ctx,D,o);return o.kind==='teamPos'?c<=o.target:c>=o.target}
function dObjProgress(ctx,D,o){
 if(o.kind==='teamPos'){var c=dObjCurrent(ctx,D,o);return dCl(o.target/Math.max(1,c),0,1)}
 return dCl(dObjCurrent(ctx,D,o)/Math.max(.01,o.target),0,1);
}
/* مراجعة منتصف الموسم: المتفوق يُرفع هدفه بمكافأة إضافية، والمتعثر يحصل هدف إنقاذ */
function dReviewObjectives(ctx,D,events){
 D.objectives.forEach(function(o){
  if(o.status!=='active'||o.reviewed||o.kind==='teamPos'||o.kind==='rating')return;
  var p=dObjProgress(ctx,D,o);o.reviewed=true;
  if(p>=.8){var cur=dObjCurrent(ctx,D,o);var add=Math.max(1,Math.round(o.target*.35),Math.ceil(cur-o.target)+2);o.target+=add;o.stretched=true;o.reward=Math.round(o.reward*1.6);
   o.t='هدف ممتد: '+dObjLabel(o);
   dNews(D,'🎯','الإدارة رفعت سقف طموحك','أداؤك الممتاز جعل الهدف أكبر: '+o.t+' — والمكافأة زادت إلى '+dMoney(o.reward)+'.','objective');
   events.push({type:'objectiveStretch',id:o.id,target:o.target});}
  else if(p<=.22&&!D.objectives.some(function(x){return x.id==='obj_rescue'})){
   D.objectives.push({id:'obj_rescue',kind:'contrib',src:'coach',t:'هدف إنقاذ: 4 مساهمات تهديفية في النصف الثاني',target:4,current:0,reward:Math.round(dWage(ctx)*4),status:'active',stretched:false,reviewed:true,deadline:38,baseContrib:dNum((ctx.st||{}).goals,0)+dNum((ctx.st||{}).ast,0)});
   dNews(D,'🛟','فرصة جديدة من المدرب','المدرب منحك هدف إنقاذ قابلاً للتحقيق لاستعادة الثقة.','objective');
   events.push({type:'objectiveRescue'});}
 });
}
function dObjLabel(o){
 return {goals:'سجّل '+o.target+' هدفاً',assists:'اصنع '+o.target+' أهداف',apps:'شارك في '+o.target+' مباراة',
  cleanSheets:'حقق '+o.target+' شباك نظيفة',fanTrust:'ثقة جماهير '+o.target+'%',contrib:o.target+' مساهمات تهديفية'}[o.kind]||o.t;
}
function dCheckObjectives(ctx,D,events,seasonEnd){
 D.objectives.forEach(function(o){
  if(o.status!=='active')return;
  if(o.kind==='contrib')o.current=Math.max(0,dNum((ctx.st||{}).goals,0)+dNum((ctx.st||{}).ast,0)-dNum(o.baseContrib,0));
  else o.current=dObjCurrent(ctx,D,o);
  var met=o.kind==='contrib'?o.current>=o.target:dObjMet(ctx,D,o);
  /* أهداف المركز/التقييم تُحسم نهاية الموسم فقط حتى لا تُدفع مبكراً ثم تضيع */
  if(met&&(seasonEnd||(o.kind!=='teamPos'&&o.kind!=='rating'))){
   o.status='done';var paid=dPay(ctx,D,'مكافأة هدف: '+o.t,o.reward);
   D.boardTrust=dCl(D.boardTrust+4,0,100);D.coachTrust=dCl(D.coachTrust+3,0,100);
   ctx.morale=dCl(dNum(ctx.morale,60)+3,0,100);
   dNews(D,'✅','حققت هدفاً موسمياً',o.t+' — مكافأة '+dMoney(paid)+' دخلت حسابك.','objective');
   events.push({type:'objectiveDone',id:o.id,paid:paid});
  }else if(seasonEnd){
   o.status='failed';D.boardTrust=dCl(D.boardTrust-3,0,100);
   dNews(D,'❌','هدف لم يتحقق',o.t+' — الإدارة ستراجع توقعاتها الموسم القادم.','objective');
   events.push({type:'objectiveFailed',id:o.id});
  }
 });
}

/* --- المنافسون وسباق الموسم --- */
function dGenRivals(ctx,D){
 var rng=dRng((ctx.name||'player')+'|rivals|'+dNum(ctx.season,1));
 var mates=Array.isArray(ctx.clubs)?ctx.clubs.filter(function(c){return c.tier===dTier(ctx)&&c.id!==ctx.club}):[];
 var pos=ctx.pos||'ST',atk=['ST','W'].indexOf(pos)>=0;
 return D_RIVAL_NAMES.slice(0,5).map(function(name,i){
  var club=mates.length?mates[Math.floor(rng()*mates.length)]:{name:'نادي منافس',str:60};
  var str=dCl(dNum(club.str,60)+Math.round(rng()*10-5),40,92);
  return{id:'rv'+i,name:name,club:club.name,pos:pos,str:str,
   goals:0,assists:0,apps:0,rating:6.4,form:50,
   goalRate:atk?.16+str/300:.05+str/600,astRate:.08+str/500};
 });
}
function dSimRivals(ctx,D,rng){
 D.rivals.forEach(function(r){
  r.apps++;
  if(rng()<r.goalRate)r.goals++;if(rng()<r.goalRate*.35)r.goals++;
  if(rng()<r.astRate)r.assists++;
  var rt=6.2+rng()*1.6+(r.str-65)*.015;
  r.rating=Math.round(((r.rating*(r.apps-1))+rt)/r.apps*100)/100;
  r.form=dCl(r.form+(rt-6.8)*7+(50-r.form)*.08,5,98);
 });
}
function dRace(ctx,D){
 var st=ctx.st||{};
 var rows=D.rivals.map(function(r){return{name:r.name,club:r.club,goals:r.goals,assists:r.assists,rating:r.rating,form:Math.round(r.form),mine:false}});
 rows.push({name:ctx.name||'أنت',club:dClub(ctx).name,goals:dNum(st.goals,0),assists:dNum(st.ast,0),
  rating:st.apps?Math.round(dNum(st.rat,0)/st.apps*100)/100:0,form:Math.round(dNum(ctx.form,50)),mine:true});
 rows.sort(function(a,b){return b.goals-a.goals||b.assists-a.assists||b.rating-a.rating});
 rows.forEach(function(r,i){r.pos=i+1});return rows;
}

/* --- الجدول والجدول الزمني وكشف الخصم --- */
function dPlayedFixtures(ctx){
 return (Array.isArray(ctx&&ctx.fixtures)?ctx.fixtures:[]).filter(function(f){
  return f&&Array.isArray(f.score)&&f.score.length>=2&&
   Number.isFinite(+f.score[0])&&Number.isFinite(+f.score[1])});
}
function dTable(ctx){
 if(!ctx||!Array.isArray(ctx.clubs)||!ctx.clubs.length)return[];
 var tier=dTier(ctx),me=dClub(ctx);
 /* v17: صف ناديك يُشتق من نتائج مبارياتك المسجلة نفسها (مصدر واحد)،
    فلا يقول الجدول لعبت ٥ والمباريات تقول ٣. بقية الصفوف من الحفظ
    مع سقف منطقي: النقاط لا تتجاوز ٣×المباريات. */
 var played=dPlayedFixtures(ctx),my=null;
 if(played.length){
  my={pl:played.length,pts:0,gf:0,ga:0};
  played.forEach(function(f){
   var gf=f.home?+f.score[0]:+f.score[1],ga=f.home?+f.score[1]:+f.score[0];
   my.gf+=gf;my.ga+=ga;my.pts+=gf>ga?3:gf===ga?1:0});
 }
 var rows=ctx.clubs.filter(function(c){return c.tier===tier}).map(function(c){
  var mine=+c.id===+me.id||c.name===me.name;
  var pl=mine&&my?my.pl:Math.max(0,Math.round(dNum(c.pl,0)));
  var pts=mine&&my?my.pts:Math.min(pl*3,Math.max(0,Math.round(dNum(c.pts,0))));
  var gf=mine&&my?my.gf:Math.max(0,Math.round(dNum(c.gf,0)));
  var ga=mine&&my?my.ga:Math.max(0,Math.round(dNum(c.ga,0)));
  return{id:c.id,name:c.name,str:dNum(c.str,55),pl:pl,pts:pts,gf:gf,ga:ga,
   gd:gf-ga,mine:mine};
 }).sort(function(a,b){return b.pts-a.pts||b.gd-a.gd||b.gf-a.gf||b.str-a.str});
 rows.forEach(function(r,i){r.pos=i+1;
  r.zone=i===0?'بطل':i<4?'قاري':i>=rows.length-2?'هبوط':i>=rows.length-4?'خطر':'وسط';
  r.gapLeader=rows[0].pts-r.pts;
  r.gapAbove=i?rows[i-1].pts-r.pts:0;r.gapBelow=i<rows.length-1?r.pts-rows[i+1].pts:0;});
 return rows;
}
function dOpp(ctx,f){
 if(!ctx||!Array.isArray(ctx.clubs)||!f)return{name:'خصم',str:55};
 return ctx.clubs.filter(function(c){return c&&+c.id===+f.opp})[0]||
  (ctx.clubs[f.opp]&&+ctx.clubs[f.opp].id===+f.opp?ctx.clubs[f.opp]:{name:'خصم',str:55});
}
function dFixtures(ctx){
 if(!ctx||!Array.isArray(ctx.fixtures))return[];
 var me=dClub(ctx).name;
 /* v17: الحالة من وجود النتيجة لا من رقم الأسبوع — أسبوع متقدم بلا
    نتائج كان يعرض مباريات «لعبت» بلا نتيجة، ونتيجة مسجلة بعد
    الأسبوع كانت تظهر «قادمة». القادمة هي أول مباراة بلا نتيجة. */
 var nextIdx=ctx.fixtures.findIndex(function(f){
  return !(f&&Array.isArray(f.score)&&f.score.length>=2)});
 return ctx.fixtures.map(function(f,i){
  var opp=dOpp(ctx,f);
  var hasScore=!!(f&&Array.isArray(f.score)&&f.score.length>=2);
  return{round:i+1,opp:opp.name,oppStr:dNum(opp.str,55),home:!!f.home,
   label:f.home?me+' × '+opp.name:opp.name+' × '+me,
   score:hasScore?[+f.score[0],+f.score[1]]:null,
   status:hasScore?'played':i===nextIdx?'next':'upcoming'};
 });
}
function dScout(ctx,D){
 var fxList=Array.isArray(ctx.fixtures)?ctx.fixtures:[];
 var fxIdx=fxList.findIndex(function(f){return !(f&&Array.isArray(f.score)&&f.score.length>=2)});
 var fx=fxIdx>=0?fxList[fxIdx]:null;
 if(!fx)return null;
 var opp=dOpp(ctx,fx);
 var table=dTable(ctx),oppRow=table.find(function(x){return x.id===fx.opp}),myRow=table.find(function(x){return x.mine});
 var last=null;
 (ctx.fixtures||[]).forEach(function(f,i){if(f.opp===fx.opp&&Array.isArray(f.score))last={round:i+1,score:f.score.slice(),home:!!f.home}});
 var diff=dNum(dClub(ctx).str,55)-dNum(opp.str,55)+(fx.home?3:-3);
 var threat=dCl(Math.round(50-diff*3.2),5,95);
 return{opp:opp.name,oppStr:dNum(opp.str,55),home:!!fx.home,round:fxIdx+1,
  oppPos:oppRow?oppRow.pos:null,myPos:myRow?myRow.pos:null,oppPts:oppRow?oppRow.pts:null,
  threat:threat,lastMeeting:last,
  verdict:threat>=68?'خصم خطير — العب بتوازن ولا تفتح الملعب بدري':threat<=38?'أنت المرشح الأقوى — اضغط من أول دقيقة':'مباراة متكافئة — التفاصيل الصغيرة هتحسمها',
  focus:fx.home?'استغل الأرض والجمهور وابدأ ضاغطاً':'امتص ضغط البداية والعب على التحولات'};
}

/* --- العقد والمكافآت --- */
function dGenContract(ctx){
 var wage=dWage(ctx),tier=dTier(ctx);
 return{wage:wage,yearsLeft:Math.max(0,dNum(ctx.contract,1)),
  goalBonus:Math.round(wage*.18),assistBonus:Math.round(wage*.12),
  winBonus:Math.round(wage*.10),cleanSheetBonus:Math.round(wage*.08),
  appearanceFee:Math.round(wage*.06),loyaltyBonus:Math.round(wage*3),
  releaseClause:Math.round(wage*260*(3-tier)),signedSeason:dNum(ctx.season,1),
  lastRaiseWeek:-99,counter:null,raises:0};
}
function dContractSync(ctx,D){
 var c=D.contract;
 c.yearsLeft=Math.max(0,dNum(ctx.contract,c.yearsLeft));
 /* لو تغيّر الراتب من نظام آخر (انتقال/تجديد) حدّث المكافآت تناسبياً */
 if(Math.abs(dWage(ctx)-c.wage)>1&&!c.counter){
  var ratio=dWage(ctx)/Math.max(1,c.wage);
  ['goalBonus','assistBonus','winBonus','cleanSheetBonus','appearanceFee','loyaltyBonus','releaseClause']
   .forEach(function(k){c[k]=Math.round(c[k]*ratio)});
  c.wage=dWage(ctx);
 }
 return c;
}

/* --- الإصابات والتأهيل --- */
var D_INJURIES=[{type:'شد عضلي',min:1,max:2},{type:'التواء كاحل',min:2,max:4},{type:'إجهاد أوتار',min:2,max:5},
 {type:'تمزق عضلي',min:4,max:7},{type:'إصابة ركبة',min:6,max:12}];
var D_REHAB={rest:{n:'راحة تامة',cost:0,speed:1,relapse:.01,d:'الأأمن: تعافٍ طبيعي دون تكلفة'},
 physio:{n:'علاج طبيعي مكثف',cost:.8,speed:1.45,relapse:.04,d:'أسرع بتكلفة أسبوعية من راتبك'},
 intensive:{n:'برنامج عودة سريعة',cost:1.6,speed:1.9,relapse:.13,d:'الأسرع لكن خطر الانتكاس أعلى'}};
function dInjuryRisk(ctx,D,starter){
 var energy=dNum(ctx.energy,70),phys=dNum((ctx.a||{}).phys,50),age=dNum(ctx.age,18);
 var risk=.012+(starter?.012:.004)+Math.max(0,55-energy)*.0016+Math.max(0,55-phys)*.0007+Math.max(0,age-29)*.004;
 if(D.traits.indexOf('ironman')>=0)risk*=.55;
 if(D.playstyle.archetype==='dribbler')risk*=1.15;
 return dCl(risk,.004,.16);
}
function dRollInjury(ctx,D,rng,starter,events){
 if(dNum(ctx.injury,0)>0||D.injury)return null;
 if(rng()>=dInjuryRisk(ctx,D,starter))return null;
 var sev=rng(),idx=sev<.5?0:sev<.78?1+Math.floor(rng()*2):sev<.94?3:4;
 var t=D_INJURIES[idx],weeks=t.min+Math.floor(rng()*(t.max-t.min+1));
 D.injury={type:t.type,weeksLeft:weeks,totalWeeks:weeks,fitness:dCl(72-weeks*4,25,70),
  plan:'rest',progress:0,sinceWeek:dNum(ctx.week,0),relapses:0};
 ctx.injury=weeks;ctx.morale=dCl(dNum(ctx.morale,60)-6,0,100);
 dNews(D,'🤕','إصابة: '+t.type,'التشخيص الأولي: غياب نحو '+weeks+' أسابيع. اختر خطة التأهيل من شاشة العمق.','injury');
 events.push({type:'injury',injuryType:t.type,weeks:weeks});
 return D.injury;
}
function dSyncInjury(ctx,D){
 var ext=Math.max(0,Math.round(dNum(ctx.injury,0)));
 if(ext>0&&!D.injury){ /* إصابة فرضها نظام آخر: تبنّاها بدل تجاهلها */
  D.injury={type:'إصابة عضلية',weeksLeft:ext,totalWeeks:ext,fitness:dCl(74-ext*4,30,72),plan:'rest',progress:0,sinceWeek:dNum(ctx.week,0),relapses:0};
 }
 if(D.injury){
  /* نظام خارجي صفّر الإصابة: نبقي السجل حتى نبضة الأسبوع لتُعلن العودة وتُطبق اللياقة */
  D.injury.weeksLeft=ext;
 }
 return D.injury;
}

/* --- التطور: XP وسمات وأسلوب لعب --- */
function dArchetype(D){
 var p=D.playstyle.points,best='balanced',bv=18;
 Object.keys(p).forEach(function(k){if(p[k]>bv){bv=p[k];best=k}});
 return best;
}
var D_ARCH={balanced:'متكامل',poacher:'قنّاص منطقة',creator:'صانع لعب',dribbler:'مراوغ',wall:'صخرة دفاعية',engine:'محرك وسط'};
function dCheckTraits(ctx,D,events){
 var st=ctx.st||{},career=ctx.career||{},a=ctx.a||{};
 var cond={
  finisher:dNum(st.goals,0)>=10,creator:dNum(st.ast,0)>=8,
  dribbler:dNum(a.drib,0)>=82&&dNum(st.goals,0)>=5,
  wall:D.seasonStats.cleanSheets>=6,engine:dNum(st.apps,0)>=30,
  leader:D.chemistry>=75&&dNum(st.apps,0)>=20,
  clutch:D.seasonStats.clutchGoals>=5,
  ironman:D.seasonStats.appsSinceInjury>=25,
  speedster:dNum(a.pace,0)>=86,
  veteran:dNum(ctx.age,0)>=30&&(dNum(career.apps,0)+dNum(st.apps,0))>=100};
 Object.keys(cond).forEach(function(k){
  if(cond[k]&&D.traits.indexOf(k)<0){D.traits.push(k);
   dNews(D,'🌟','سمة جديدة: '+D_TRAITS[k].n,D_TRAITS[k].d+' — ستنعكس على أدائك في المباريات.','trait');
   events.push({type:'trait',trait:k});}
 });
}
function dGainXp(ctx,D,amount,events){
 var gain=Math.max(0,Math.round(amount));
 D.xp+=gain;
 /* v16: XP العمق كان جزيرة عن XP المسيرة/الحياة؛ الإجمالي واحد في S.xp
    وD.xp يبقى تقدم المستوى الحالي فقط */
 if(ctx&&typeof ctx==='object')ctx.xp=Math.max(0,dNum(ctx.xp,0))+gain;
 var need=120+D.level*80;
 while(D.xp>=need){D.xp-=need;D.level++;D.skillPoints++;
  dNews(D,'⬆️','مستوى جديد: '+D.level,'حصلت على نقطة مهارة — طوّر قدرة من شاشة التطور.','level');
  events.push({type:'levelUp',level:D.level});need=120+D.level*80;}
}

/* --- الصحافة التفاعلية --- */
var D_PRESS=[
 {q:'الصحافة تسألك عن مستواك الأخير، ترد بإيه؟',a:[
  {t:'الفريق كله يستحق الإشادة',e:{chem:4,morale:2,press:3,fan:2}},
  {t:'أنا في أفضل حالاتي والجاي أحسن',e:{chem:-2,morale:3,press:1,fame:2,fan:1}},
  {t:'لسه عندي كتير أقدمه للنادي',e:{chem:2,coach:3,press:3,fan:3}}]},
 {q:'شائعات انتقال لأندية أكبر تتصدر العناوين. تعليقك؟',a:[
  {t:'تركيزي كامل مع ناديّ الحالي',e:{chem:3,board:4,fan:4,press:2}},
  {t:'كل لاعب يحلم بالخطوة الأكبر',e:{chem:-3,board:-4,fame:3,fan:-3,press:0}},
  {t:'وكِيلي يتولى هذه الأمور',e:{chem:0,board:-1,fame:1,press:-1}}]},
 {q:'سؤال عن علاقتك بالمدرب وقراراته الفنية:',a:[
  {t:'أثق في المدرب تماماً',e:{coach:5,chem:2,press:2}},
  {t:'أتمنى دقائق أكثر لإثبات نفسي',e:{coach:-4,morale:2,fame:2,press:0}},
  {t:'نناقش كل شيء داخل غرفة الملابس',e:{coach:2,chem:3,press:3}}]},
 {q:'الجماهير تنتظر وعداً منك قبل الجولات الحاسمة:',a:[
  {t:'هنقاتل على كل نقطة',e:{fan:5,morale:3,chem:2,press:2}},
  {t:'أعدكم بأهداف أكثر',e:{fan:3,morale:2,fame:2,press:0}},
  {t:'الكلام في الملعب بس',e:{fan:2,coach:2,press:3}}]}];
function dMaybePress(ctx,D,rng,result,events){
 if(D.pressQ)return;
 var notable=result.rating>=8||result.rating<=5.6||result.goals>=2||(dNum(ctx.week,0)%6===5);
 if(!notable||rng()<.35)return;
 var idx=Math.floor(rng()*D_PRESS.length);
 D.pressQ={id:'pq'+(++D.seq),q:D_PRESS[idx].q,answers:D_PRESS[idx].a.map(function(x){return x.t}),
  effects:D_PRESS[idx].a.map(function(x){return x.e}),week:dNum(ctx.week,0)};
 dNews(D,'🎙️','مؤتمر صحفي بانتظارك',D.pressQ.q+' — ردّك هيأثر على غرفة الملابس والجماهير.','press');
 events.push({type:'pressQuestion',id:D.pressQ.id});
}

/* --- إنشاء/ترحيل الحالة --- */
function dFresh(ctx){
 var D={v:DEPTH_V,season:dNum(ctx&&ctx.season,1),weekSeen:dNum(ctx&&ctx.week,0),seq:0,
  teamMorale:55,chemistry:50,coachTrust:50,boardTrust:55,pressRep:50,
  objectives:[],contract:null,injury:null,traits:[],xp:0,level:1,skillPoints:0,focus:null,
  playstyle:{points:{poacher:0,creator:0,dribbler:0,wall:0,engine:0},archetype:'balanced'},
  news:[],pressQ:null,awards:[],rivals:[],form5:[],ledger:[],
  month:{key:'',apps:0,goals:0,assists:0,rating:0,cleanSheets:0,awarded:[]},
  seasonStats:{cleanSheets:0,clutchGoals:0,appsSinceInjury:0,wins:0,draws:0,losses:0},
  totals:{bonusPaid:0,spent:0,matches:0,pressAnswered:0,challengesDone:0,sponsorPaid:0,fanActions:0},
  weekly:{key:'',challenges:[]},sponsor:null,sponsorOffers:[],sponsorOfferWeek:-99,
  agent:{lastScoutWeek:-99,interests:[],transferRequest:false,interestedClub:null},
  fan:{last:{}},load:'balanced',captain:false,captainOffer:false,captainDeclinedWeek:-99,
  lifeWeek:{key:'',counts:{}},
  lastMatchKey:'',lastWeekKey:'',lastSeasonKey:''};
 D.contract=dGenContract(ctx||{});
 D.objectives=dGenObjectives(ctx||{},D);
 D.rivals=dGenRivals(ctx||{},D);
 return D;
}
function dMigrate(ctx){
 if(!ctx||typeof ctx!=='object')ctx={};
 var raw=(ctx.depth&&typeof ctx.depth==='object'&&!Array.isArray(ctx.depth))?ctx.depth:null;
 var D=dFresh(ctx);
 if(raw){
  ['teamMorale','chemistry','coachTrust','boardTrust','pressRep'].forEach(function(k){D[k]=dCl(raw[k],0,100)||D[k]});
  D.seq=Math.max(0,Math.round(dNum(raw.seq,0)));
  D.xp=Math.max(0,dNum(raw.xp,0));D.level=Math.max(1,Math.round(dNum(raw.level,1)));
  D.skillPoints=Math.max(0,Math.round(dNum(raw.skillPoints,0)));
  if(D_ATTRS.indexOf(raw.focus)>=0)D.focus=raw.focus;
  if(Array.isArray(raw.traits))D.traits=raw.traits.filter(function(t){return D_TRAITS[t]});
  if(Array.isArray(raw.news))D.news=raw.news.filter(function(n){return n&&n.title}).slice(0,40);
  if(Array.isArray(raw.awards))D.awards=raw.awards.filter(function(a){return a&&a.title}).slice(0,80);
  if(Array.isArray(raw.ledger))D.ledger=raw.ledger.filter(function(x){return x&&x.label}).slice(0,60);
  if(Array.isArray(raw.form5))D.form5=raw.form5.filter(function(x){return 'WDL'.indexOf(x)>=0}).slice(0,5);
  if(raw.totals&&typeof raw.totals==='object')Object.keys(D.totals).forEach(function(k){D.totals[k]=Math.max(0,dNum(raw.totals[k],0))});
  if(raw.seasonStats&&typeof raw.seasonStats==='object')Object.keys(D.seasonStats).forEach(function(k){D.seasonStats[k]=Math.max(0,dNum(raw.seasonStats[k],0))});
  if(raw.month&&typeof raw.month==='object'){D.month.key=String(raw.month.key||'');
   ['apps','goals','assists','rating','cleanSheets'].forEach(function(k){D.month[k]=Math.max(0,dNum(raw.month[k],0))});
   if(Array.isArray(raw.month.awarded))D.month.awarded=raw.month.awarded.slice(0,12);}
  if(raw.playstyle&&raw.playstyle.points)Object.keys(D.playstyle.points).forEach(function(k){
   D.playstyle.points[k]=dCl(raw.playstyle.points[k],0,999)});
  D.playstyle.archetype=dArchetype(D);
  /* أهداف محفوظة من نفس الموسم تُحترم؛ موسم جديد = أهداف جديدة */
  if(Array.isArray(raw.objectives)&&raw.objectives.length&&dNum(raw.season,-1)===dNum(ctx.season,1)){
   D.objectives=raw.objectives.filter(function(o){return o&&o.kind&&o.t}).map(function(o){
    o.target=Math.max(.01,dNum(o.target,1));o.reward=Math.max(0,dNum(o.reward,0));
    if(['active','done','failed'].indexOf(o.status)<0)o.status='active';return o;});
  }
  if(raw.contract&&typeof raw.contract==='object'){
   Object.keys(D.contract).forEach(function(k){
    if(k==='counter')return;
    if(typeof D.contract[k]==='number')D.contract[k]=Math.max(k==='lastRaiseWeek'?-99:0,dNum(raw.contract[k],D.contract[k]));});
   if(raw.contract.counter&&typeof raw.contract.counter==='object'&&dNum(raw.contract.counter.wage,0)>0)
    D.contract.counter={wage:Math.round(raw.contract.counter.wage),years:Math.max(1,Math.round(dNum(raw.contract.counter.years,2)))};
  }
  if(raw.injury&&typeof raw.injury==='object'&&dNum(ctx.injury,0)>0){
   D.injury={type:String(raw.injury.type||'إصابة عضلية'),weeksLeft:Math.round(dNum(ctx.injury,1)),
    totalWeeks:Math.max(1,Math.round(dNum(raw.injury.totalWeeks,dNum(ctx.injury,1)))),
    fitness:dCl(raw.injury.fitness,20,100),plan:D_REHAB[raw.injury.plan]?raw.injury.plan:'rest',
    progress:dCl(raw.injury.progress,0,100),sinceWeek:dNum(raw.injury.sinceWeek,0),
    relapses:Math.max(0,Math.round(dNum(raw.injury.relapses,0)))};
  }
  if(raw.pressQ&&raw.pressQ.q&&Array.isArray(raw.pressQ.answers))D.pressQ=raw.pressQ;
  if(Array.isArray(raw.rivals)&&raw.rivals.length&&dNum(raw.season,-1)===dNum(ctx.season,1)){
   D.rivals=raw.rivals.filter(function(r){return r&&r.name}).map(function(r){
    ['goals','assists','apps'].forEach(function(k){r[k]=Math.max(0,Math.round(dNum(r[k],0)))});
    r.rating=dCl(r.rating,4,10);r.form=dCl(r.form,0,100);
    r.goalRate=dCl(r.goalRate,.01,.6);r.astRate=dCl(r.astRate,.01,.6);return r;});
   if(!D.rivals.length)D.rivals=dGenRivals(ctx,D);
  }
  if(raw.weekly&&typeof raw.weekly==='object'&&Array.isArray(raw.weekly.challenges))
   D.weekly={key:String(raw.weekly.key||''),challenges:raw.weekly.challenges.filter(function(c){return c&&c.kind&&c.t}).slice(0,3)
    .map(function(c){c.target=Math.max(.01,dNum(c.target,1));c.cur=Math.max(0,dNum(c.cur,0));
     c.reward=Math.max(0,dNum(c.reward,0));c.done=!!c.done;return c})};
  if(raw.sponsor&&typeof raw.sponsor==='object'&&raw.sponsor.name&&dNum(raw.sponsor.weeksLeft,0)>0)
   D.sponsor={name:String(raw.sponsor.name),pay:Math.max(0,Math.round(dNum(raw.sponsor.pay,0))),
    weeksLeft:Math.round(dNum(raw.sponsor.weeksLeft,1)),fameMin:dCl(raw.sponsor.fameMin,0,100)};
  if(Array.isArray(raw.sponsorOffers))D.sponsorOffers=raw.sponsorOffers.filter(function(o){return o&&o.name}).slice(0,3)
   .map(function(o){return{name:String(o.name),pay:Math.max(0,Math.round(dNum(o.pay,0))),
    weeks:Math.max(1,Math.round(dNum(o.weeks,8))),bonus:Math.max(0,Math.round(dNum(o.bonus,0))),fameMin:dCl(o.fameMin,0,100)}});
  D.sponsorOfferWeek=Math.round(dNum(raw.sponsorOfferWeek,-99));
  if(raw.agent&&typeof raw.agent==='object'){
   D.agent.lastScoutWeek=Math.round(dNum(raw.agent.lastScoutWeek,-99));
   if(Array.isArray(raw.agent.interests))D.agent.interests=raw.agent.interests.filter(function(x){return x&&x.club}).slice(0,3)
    .map(function(x){return{club:String(x.club),clubId:x.clubId==null?null:x.clubId,
     wage:Math.max(0,Math.round(dNum(x.wage,0))),expiresWeek:Math.round(dNum(x.expiresWeek,0))}});
   D.agent.transferRequest=!!raw.agent.transferRequest&&D.agent.interests.length>0;
   D.agent.interestedClub=raw.agent.interestedClub==null?null:raw.agent.interestedClub;}
  if(raw.fan&&raw.fan.last&&typeof raw.fan.last==='object')
   Object.keys(raw.fan.last).forEach(function(k){D.fan.last[k]=Math.round(dNum(raw.fan.last[k],-99))});
  if(D_LOAD[raw.load])D.load=raw.load;
  D.captain=!!raw.captain;D.captainOffer=!!raw.captainOffer&&!D.captain;
  D.captainDeclinedWeek=Math.round(dNum(raw.captainDeclinedWeek,-99));
  D.lastMatchKey=String(raw.lastMatchKey||'');D.lastWeekKey=String(raw.lastWeekKey||'');
  D.lastSeasonKey=String(raw.lastSeasonKey||'');
 }
 D.season=dNum(ctx.season,1);D.weekSeen=dNum(ctx.week,0);
 dContractSync(ctx,D);dSyncInjury(ctx,D);
 ctx.depth=D;
 return D;
}
function dEnsure(ctx){
 if(ctx&&ctx.depth&&ctx.depth.v===DEPTH_V&&Array.isArray(ctx.depth.objectives)){
  var D=ctx.depth; /* حقول طبقة العمق الإضافية: تُستكمل دون مسح أي تقدم محفوظ */
  if(!D.weekly||!Array.isArray(D.weekly.challenges))D.weekly={key:'',challenges:[]};
  if(D.sponsor===undefined)D.sponsor=null;
  if(!Array.isArray(D.sponsorOffers))D.sponsorOffers=[];
  if(D.sponsorOfferWeek==null)D.sponsorOfferWeek=-99;
  if(!D.agent||typeof D.agent!=='object')D.agent={lastScoutWeek:-99,interests:[],transferRequest:false,interestedClub:null};
  if(!Array.isArray(D.agent.interests))D.agent.interests=[];
  if(!D.fan||typeof D.fan!=='object'||!D.fan.last)D.fan={last:{}};
  if(!D_LOAD[D.load])D.load='balanced';
  if(D.captain==null)D.captain=false;
  if(D.captainOffer==null)D.captainOffer=false;
  if(D.captainDeclinedWeek==null)D.captainDeclinedWeek=-99;
  if(!D.lifeWeek||typeof D.lifeWeek!=='object')D.lifeWeek={key:'',counts:{}};
  if(!D.lifeWeek.counts)D.lifeWeek.counts={};
  ['challengesDone','sponsorPaid','fanActions'].forEach(function(k){if(D.totals[k]==null)D.totals[k]=0});
  return D;
 }
 return dMigrate(ctx);
}
function dPersist(ctx){
 try{if(typeof S!=='undefined'&&ctx===S&&typeof window!=='undefined'&&typeof window.save==='function')window.save()}catch(e){}
}

/* --- أحداث المباراة --- */
function dOnMatch(ctx,result,opts){
 opts=opts||{};var D=dEnsure(ctx),events=[];
 var rng=opts.rng||Math.random;
 var r={gf:dNum(result&&result.gf,0),ga:dNum(result&&result.ga,0),goals:dNum(result&&result.goals,0),
  assists:dNum(result&&result.assists,0),rating:dCl(result&&result.rating,3,10),
  starter:!!(result&&result.starter),minutes:dNum(result&&result.minutes,(result&&result.starter)?90:30),
  stats:(result&&result.stats)||{}};
 var key=[dNum(ctx.season,1),dNum(ctx.week,0),r.gf,r.ga,r.goals,r.assists,r.rating].join('|');
 if(!opts.force&&D.lastMatchKey===key)return{events:[],duplicate:true,depth:D};
 D.lastMatchKey=key;D.totals.matches++;
 var win=r.gf>r.ga,draw=r.gf===r.ga,cs=r.ga===0;
 D.form5.unshift(win?'W':draw?'D':'L');D.form5=D.form5.slice(0,5);
 if(win)D.seasonStats.wins++;else if(draw)D.seasonStats.draws++;else D.seasonStats.losses++;
 if(cs)D.seasonStats.cleanSheets++;
 if(win&&r.gf-r.ga===1)D.seasonStats.clutchGoals+=r.goals;
 D.seasonStats.appsSinceInjury++;
 /* معنويات وكيمياء وثقة: مكاسب متناقصة عند القمة حتى لا تنفجر القيم */
 function bump(k,delta){var cur=D[k];D[k]=dCl(cur+delta*(delta>0?(100-cur)/70:cur/70+.3),0,100)}
 bump('teamMorale',win?6:draw?1:-6);
 bump('chemistry',(r.starter?1.6:.4)+(win?2.2:draw?.4:-1.6)+(r.assists?1:0));
 bump('coachTrust',(r.rating-6.7)*3.2+(r.starter?.6:-.4));
 bump('boardTrust',win?2.4:draw?.3:-2.6);
 ctx.morale=dCl(dNum(ctx.morale,60)+(win?2:draw?0:-2)+(r.rating>=8?2:r.rating<5.8?-2:0),0,100);
 /* مكافآت العقد */
 var c=dContractSync(ctx,D),paid=0;
 paid+=dPay(ctx,D,'مكافأة أهداف ×'+r.goals,c.goalBonus*r.goals);
 paid+=dPay(ctx,D,'مكافأة صناعة ×'+r.assists,c.assistBonus*r.assists);
 if(win)paid+=dPay(ctx,D,'مكافأة فوز',c.winBonus);
 if(cs&&['GK','CB','RB','LB','DM','CM'].indexOf(ctx.pos)>=0)paid+=dPay(ctx,D,'مكافأة شباك نظيفة',c.cleanSheetBonus);
 paid+=dPay(ctx,D,'بدل مشاركة',c.appearanceFee);
 if(paid)events.push({type:'bonuses',paid:paid});
 /* XP وأسلوب لعب */
 var xp=(18+r.minutes*.35+Math.max(0,r.rating-6)*14+r.goals*22+r.assists*16+(win?10:0))*(D_LOAD[D.load]||D_LOAD.balanced).xp;
 dGainXp(ctx,D,xp,events);
 var pp=D.playstyle.points,st=r.stats;
 pp.poacher+=r.goals*6+dNum(st.sh,0)*.8;
 pp.creator+=r.assists*6+dNum(st.pa,0)*.12;
 pp.dribbler+=dNum(st.dr,0)*3+dNum(st.drib,0)*2;
 pp.wall+=(cs?5:0)+dNum(st.tk,0)*2.2;
 pp.engine+=r.minutes*.05+dNum(st.touch,0)*.06;
 Object.keys(pp).forEach(function(k){pp[k]=Math.round(dCl(pp[k]*.995,0,999)*10)/10});
 D.playstyle.archetype=dArchetype(D);
 /* شهرية */
 var mk=dNum(ctx.season,1)+':'+Math.floor(dNum(ctx.week,0)/4);
 if(D.month.key!==mk)D.month={key:mk,apps:0,goals:0,assists:0,rating:0,cleanSheets:0,awarded:D.month.awarded};
 D.month.apps++;D.month.goals+=r.goals;D.month.assists+=r.assists;D.month.rating+=r.rating;
 if(cs)D.month.cleanSheets++;
 /* أخبار وصحافة وإصابة وأهداف وسمات */
 if(r.goals>=2)dNews(D,'⚽','ليلة كبيرة: '+r.goals+' أهداف','الصحافة تتحدث عن أدائك بعد الفوز/المباراة الأخيرة وتقييم '+r.rating.toFixed(1)+'.','match');
 else if(win)dNews(D,'🏆','فوز يرفع المعنويات','غرفة الملابس في حالة ممتازة والكيمياء وصلت '+Math.round(D.chemistry)+'%.','match');
 else if(!draw&&r.rating<5.8)dNews(D,'📉','ضغط إعلامي متزايد','أداء باهت وضعك تحت المجهر؛ المباراة القادمة فرصة للرد.','match');
 dWeeklyProgress(ctx,D,'goals',r.goals,events);
 dWeeklyProgress(ctx,D,'assists',r.assists,events);
 dWeeklyProgress(ctx,D,'rating',r.rating,events);
 if(win)dWeeklyProgress(ctx,D,'win',1,events);
 if(cs)dWeeklyProgress(ctx,D,'cleanSheet',1,events);
 dMaybePress(ctx,D,rng,r,events);
 dRollInjury(ctx,D,rng,r.starter,events);
 if(dNum(ctx.week,0)>=17&&dNum(ctx.week,0)<=20)dReviewObjectives(ctx,D,events);
 dCheckObjectives(ctx,D,events,false);
 dCheckTraits(ctx,D,events);
 dPersist(ctx);
 return{events:events,paid:paid,depth:D};
}

/* --- نبضة أسبوعية: انجراف، تأهيل، منافسون، جوائز شهرية، تركيز تدريبي --- */
function dOnWeek(ctx,opts){
 opts=opts||{};var D=dEnsure(ctx),events=[],rng=opts.rng||Math.random;
 var key=dNum(ctx.season,1)+':'+dNum(ctx.week,0);
 if(!opts.force&&D.lastWeekKey===key)return{events:[],duplicate:true,depth:D};
 D.lastWeekKey=key;D.weekSeen=dNum(ctx.week,0);
 ['teamMorale','chemistry','coachTrust','boardTrust','pressRep'].forEach(function(k){
  D[k]=dCl(D[k]+(52-D[k])*.06,0,100)});
 /* تأهيل */
 dSyncInjury(ctx,D);
 if(D.injury){
  var plan=D_REHAB[D.injury.plan]||D_REHAB.rest;
  var cost=Math.round(dWage(ctx)*plan.cost);
  if(cost>0&&dNum(ctx.money,0)>=cost)dPay(ctx,D,'تكلفة تأهيل: '+plan.n,-cost);
  else if(cost>0){D.injury.plan='rest';plan=D_REHAB.rest;
   dNews(D,'💸','توقف العلاج المدفوع','رصيدك لا يكفي لخطة التأهيل؛ عدت للراحة التامة.','injury');}
  var total=Math.max(1,D.injury.totalWeeks);
  D.injury.progress=dCl(D.injury.progress+(100/total)*plan.speed,0,100);
  D.injury.fitness=dCl(D.injury.fitness+9*plan.speed,20,100);
  if(rng()<plan.relapse&&D.injury.progress<92){
   D.injury.relapses++;D.injury.progress=dCl(D.injury.progress-28,0,100);
   D.injury.fitness=dCl(D.injury.fitness-14,20,100);
   ctx.injury=Math.max(1,Math.round(dNum(ctx.injury,1))+1);D.injury.weeksLeft=ctx.injury;
   D.seasonStats.appsSinceInjury=0;
   dNews(D,'⚠️','انتكاسة في التأهيل','العودة المتعجلة كلّفتك أسبوعاً إضافياً. خفّف الحمل أو غيّر الخطة.','injury');
   events.push({type:'relapse'});
  }else if(D.injury.progress>=100||dNum(ctx.injury,0)<=0){
   var back=D.injury;D.injury=null;ctx.injury=0;
   ctx.form=dCl(dNum(ctx.form,50)+(back.fitness>=85?3:-4),0,100);
   ctx.energy=dCl(Math.max(dNum(ctx.energy,60),back.fitness),0,100);
   dNews(D,'✅','عودة من الإصابة','أنهيت برنامج التأهيل ولياقتك '+Math.round(back.fitness)+'%. المدرب يراقب جاهزيتك.','injury');
   events.push({type:'recovered',fitness:Math.round(back.fitness)});
  }
 }
 /* تركيز تدريبي: نمو صغير متناقص نحو الإمكانات */
 if(D.focus&&ctx.a&&dNum(ctx.injury,0)===0){
  var cur=dNum(ctx.a[D.focus],50),pot=dNum(ctx.pot,85),age=dNum(ctx.age,18);
  var gain=(age<=23?.16:age<=28?.09:.04)*(D_LOAD[D.load]||D_LOAD.balanced).focus;
  if(cur<pot){ctx.a[D.focus]=Math.round(Math.min(pot,cur+gain)*10)/10;
   events.push({type:'focusGain',attr:D.focus,value:ctx.a[D.focus]});}
 }
 dSponsorWeek(ctx,D,events);
 if(D.agent.interests.length&&dNum(ctx.week,0)>Math.max.apply(null,D.agent.interests.map(function(x){return x.expiresWeek}))){
  D.agent.interests=[];
  if(D.agent.transferRequest){D.agent.transferRequest=false;D.agent.interestedClub=null;
   D.boardTrust=dCl(D.boardTrust+1,0,100);
   dNews(D,'⌛','انتهى اهتمام الأندية','لم يتحول الاهتمام لعرض رسمي؛ تركيزك يعود لفريقك الحالي.','contract');}
  events.push({type:'agentInterestExpired'});
 }
 dMaybeCaptain(ctx,D,events);
 dEnsureWeekly(ctx,D); /* تحديات الأسبوع الجديد جاهزة فور نهاية المباراة */
 dSimRivals(ctx,D,rng);
 /* جائزة شهرية كل 4 جولات */
 var monthIdx=Math.floor(Math.max(0,dNum(ctx.week,0)-1)/4);
 var mk=dNum(ctx.season,1)+':'+monthIdx;
 if(dNum(ctx.week,0)>0&&dNum(ctx.week,0)%4===0&&D.month.awarded.indexOf(mk)<0){
  D.month.awarded.push(mk);
  var m=D.month,avg=m.apps?m.rating/m.apps:0;
  var rivalBest=D.rivals.reduce(function(b,r){return Math.max(b,r.rating)},0);
  var won=null;
  if(m.apps>=3&&avg>=7.55&&avg>=rivalBest-.15)won={title:'لاعب الشهر',icon:'🏅'};
  else if(m.apps>=3&&dNum(ctx.age,99)<=21&&avg>=7.15)won={title:'أفضل لاعب شاب في الشهر',icon:'🌱'};
  else if(m.goals>=4)won={title:'هداف الشهر',icon:'👟'};
  else if(m.cleanSheets>=3&&['GK','CB','RB','LB','DM','CM'].indexOf(ctx.pos)>=0)won={title:'أفضل مدافع في الشهر',icon:'🛡️'};
  if(won){
   var bonus=dPay(ctx,D,'جائزة '+won.title,dWage(ctx)*2);
   ctx.fame=dNum(ctx.fame,0)+4;ctx.followers=Math.max(0,dNum(ctx.followers,1200)+Math.round(300+ctx.fame*8));
   ctx.fanTrust=dCl(dNum(ctx.fanTrust,50)+4,0,100);
   D.awards.unshift({title:won.title,icon:won.icon,season:dNum(ctx.season,1),week:dNum(ctx.week,0),detail:'متوسط '+avg.toFixed(2)+' • '+m.goals+' أهداف'});
   dNews(D,won.icon,'جائزة شهرية: '+won.title,'مكافأة '+dMoney(bonus)+' وانتشار أكبر بين الجماهير.','award');
   events.push({type:'monthlyAward',title:won.title,paid:bonus});
  }
  D.month={key:dNum(ctx.season,1)+':'+Math.floor(dNum(ctx.week,0)/4),apps:0,goals:0,assists:0,rating:0,cleanSheets:0,awarded:D.month.awarded};
 }
 dPersist(ctx);
 return{events:events,depth:D};
}

/* --- نهاية الموسم --- */
function dOnSeasonEnd(ctx,opts){
 opts=opts||{};var D=dEnsure(ctx),events=[];
 var key='season:'+dNum(ctx.season,1);
 if(!opts.force&&D.lastSeasonKey===key)return{events:[],duplicate:true,depth:D};
 D.lastSeasonKey=key;
 dCheckObjectives(ctx,D,events,true);
 var st=ctx.st||{},avg=st.apps?dNum(st.rat,0)/st.apps:0;
 var race=dRace(ctx,D),myRace=race.find(function(x){return x.mine});
 var table=dTable(ctx),myRow=table.find(function(x){return x.mine});
 var awards=[];
 function award(title,icon,detail,mult){
  var paid=dPay(ctx,D,'جائزة '+title,dWage(ctx)*mult);
  ctx.fame=dNum(ctx.fame,0)+Math.round(mult*1.6);
  D.awards.unshift({title:title,icon:icon,season:dNum(ctx.season,1),week:38,detail:detail});
  if(Array.isArray(ctx.awards))ctx.awards.push(icon+' '+title+' '+dNum(ctx.year,2026));
  awards.push({title:title,paid:paid});events.push({type:'seasonAward',title:title,paid:paid});
 }
 if(st.apps>=12&&avg>=7.7)award('أفضل لاعب في الموسم','⭐','متوسط تقييم '+avg.toFixed(2),8);
 if(myRace&&myRace.pos===1&&myRace.goals>=6)award('هداف الدوري','👟',myRace.goals+' أهداف في سباق الهدافين',7);
 if(D.rivals.every(function(r){return dNum(st.ast,0)>=r.assists})&&dNum(st.ast,0)>=6)
  award('أفضل صانع ألعاب','🎯',dNum(st.ast,0)+' صناعات',6);
 if(dNum(ctx.age,99)<=21&&avg>=7.1&&st.apps>=12)award('أفضل لاعب شاب','🌱','موسم اختراق بمتوسط '+avg.toFixed(2),5);
 if(avg>=7.3&&st.apps>=15)award('تشكيلة الموسم','🧩','ضمن أفضل 11 لاعباً',4);
 if(myRow&&myRow.pos===1){
  var champ=dPay(ctx,D,'مكافأة بطولة الدوري',dWage(ctx)*10);
  D.chemistry=dCl(D.chemistry+8,0,100);D.teamMorale=dCl(D.teamMorale+10,0,100);
  dNews(D,'🏆','بطل الدوري!','مكافأة البطولة '+dMoney(champ)+' والمدينة كلها تحتفل.','award');
  events.push({type:'championBonus',paid:champ});
 }
 /* مكافأة ولاء + تجديد تلقائي للأهداف والمنافسين للموسم التالي عند بدايته */
 if(dContractSync(ctx,D).yearsLeft>0)dPay(ctx,D,'مكافأة ولاء سنوية',D.contract.loyaltyBonus);
 dCheckTraits(ctx,D,events);
 var summary={pos:myRow?myRow.pos:null,avg:Math.round(avg*100)/100,awards:awards,
  objectives:D.objectives.map(function(o){return{t:o.t,status:o.status,reward:o.reward}}),
  racePos:myRace?myRace.pos:null};
 D.seasonStats={cleanSheets:0,clutchGoals:0,appsSinceInjury:D.seasonStats.appsSinceInjury,wins:0,draws:0,losses:0};
 D.form5=[];D.month={key:'',apps:0,goals:0,assists:0,rating:0,cleanSheets:0,awarded:[]};
 /* الموسم التالي: المنسّق يرفع ctx.season ثم ينادي ensure؛ نجهّز هنا لو رفعه فعلاً */
 D._pendingSeasonReset=true;
 dPersist(ctx);
 return{events:events,summary:summary,depth:D};
}
function dNewSeason(ctx){
 var D=dEnsure(ctx);
 D.season=dNum(ctx.season,1);D.objectives=dGenObjectives(ctx,D);D.rivals=dGenRivals(ctx,D);
 D._pendingSeasonReset=false;D.lastWeekKey='';D.lastMatchKey='';
 dNews(D,'🆕','أهداف موسم جديد','الإدارة والمدرب حددا أهدافك للموسم '+D.season+'. راجعها في شاشة العمق.','objective');
 dPersist(ctx);return D;
}

/* --- أفعال اللاعب --- */
function dAnswerPress(ctx,choice){
 var D=dEnsure(ctx);if(!D.pressQ)return{ok:false,reason:'لا يوجد مؤتمر صحفي الآن'};
 var e=(D.pressQ.effects||[])[choice];if(!e)return{ok:false,reason:'اختيار غير صالح'};
 D.chemistry=dCl(D.chemistry+dNum(e.chem,0),0,100);
 D.coachTrust=dCl(D.coachTrust+dNum(e.coach,0),0,100);
 D.boardTrust=dCl(D.boardTrust+dNum(e.board,0),0,100);
 D.pressRep=dCl(D.pressRep+dNum(e.press,0),0,100);
 ctx.morale=dCl(dNum(ctx.morale,60)+dNum(e.morale,0),0,100);
 ctx.fame=Math.max(0,dNum(ctx.fame,0)+dNum(e.fame,0));
 ctx.fanTrust=dCl(dNum(ctx.fanTrust,50)+dNum(e.fan,0),0,100);
 if(e.fan>0)ctx.followers=Math.max(0,dNum(ctx.followers,1200)+e.fan*45);
 var answer=D.pressQ.answers[choice];D.pressQ=null;D.totals.pressAnswered++;
 dWeeklyProgress(ctx,D,'press',1,[]);
 dNews(D,'🎙️','تصريحك يتصدر العناوين','«'+answer+'» — رد فعل الجماهير وغرفة الملابس ظهر فوراً في مؤشراتك.','press');
 dPersist(ctx);return{ok:true,answer:answer,effects:e};
}
function dDemandRaise(ctx,opts){
 opts=opts||{};var D=dEnsure(ctx),rng=opts.rng||Math.random,c=dContractSync(ctx,D);
 if(c.counter)return{ok:false,reason:'عندك عرض مضاد بانتظار ردك'};
 var weekKey=dNum(ctx.season,1)*100+dNum(ctx.week,0);
 if(weekKey-c.lastRaiseWeek<8)return{ok:false,reason:'الإدارة طلبت الانتظار قبل إعادة التفاوض'};
 var st=ctx.st||{},avg=st.apps?dNum(st.rat,0)/st.apps:6.5;
 var merit=dCl((avg-6.6)*.35+(dNum(st.goals,0)+dNum(st.ast,0))*.012+(D.boardTrust-50)*.004+(D.coachTrust-50)*.003,0,.85);
 var tierCap=[9000,3800,1500][dTier(ctx)]*(0.7+dOvr(ctx)/100);
 if(dWage(ctx)>=tierCap)return{ok:false,reason:'راتبك عند سقف النادي الحالي — الانتقال لنادٍ أكبر هو الخطوة التالية'};
 c.lastRaiseWeek=weekKey;
 if(rng()<merit){
  var pct=.18+merit*.5,newWage=Math.min(Math.round(tierCap),Math.round(dWage(ctx)*(1+pct)/10)*10);
  c.counter={wage:newWage,years:Math.max(2,Math.min(5,c.yearsLeft+1))};
  dNews(D,'📑','عرض عقد محسّن','الإدارة تعرض '+dMoney(newWage)+' أسبوعياً لمدة '+c.counter.years+' سنوات. اقبل أو ارفض من شاشة العقد.','contract');
  dPersist(ctx);return{ok:true,counter:c.counter,merit:Math.round(merit*100)};
 }
 D.boardTrust=dCl(D.boardTrust-4,0,100);ctx.morale=dCl(dNum(ctx.morale,60)-3,0,100);
 dNews(D,'🚫','رفضت الإدارة طلب الزيادة','رسالة الإدارة: أثبت نفسك أكثر أولاً. ثقة الإدارة اهتزت قليلاً.','contract');
 dPersist(ctx);return{ok:false,reason:'رفضت الإدارة — حسّن أرقامك وحاول بعد 8 جولات',merit:Math.round(merit*100)};
}
function dRespondCounter(ctx,accept){
 var D=dEnsure(ctx),c=D.contract;if(!c.counter)return{ok:false,reason:'لا يوجد عرض'};
 if(accept){
  ctx.wage=c.counter.wage;ctx.contract=c.counter.years;
  if(ctx.contractTerms){ctx.contractTerms.years=c.counter.years;ctx.contractTerms.signedYear=dNum(ctx.year,2026)}
  c.wage=0;c.counter=null;c.raises++;dContractSync(ctx,D);
  D.boardTrust=dCl(D.boardTrust+3,0,100);ctx.morale=dCl(dNum(ctx.morale,60)+6,0,100);
  dNews(D,'✍️','وقّعت عقداً جديداً','راتبك الآن '+dMoney(ctx.wage)+' أسبوعياً ومكافآت الأداء ارتفعت معه.','contract');
 }else{
  c.counter=null;D.boardTrust=dCl(D.boardTrust-2,0,100);
  dNews(D,'↩️','رفضت العرض المضاد','ستكمل بعقدك الحالي؛ باب التفاوض يفتح لاحقاً.','contract');
 }
 dPersist(ctx);return{ok:true,accepted:!!accept,wage:ctx.wage};
}
function dChooseRehab(ctx,plan){
 var D=dEnsure(ctx);dSyncInjury(ctx,D);
 if(!D.injury)return{ok:false,reason:'لست مصاباً الآن'};
 if(!D_REHAB[plan])return{ok:false,reason:'خطة غير معروفة'};
 D.injury.plan=plan;
 dNews(D,'🏥','خطة تأهيل: '+D_REHAB[plan].n,D_REHAB[plan].d+'. التقدم الحالي '+Math.round(D.injury.progress)+'%.','injury');
 dPersist(ctx);return{ok:true,plan:plan};
}
function dSpendSkill(ctx,attr){
 var D=dEnsure(ctx);
 if(D_ATTRS.indexOf(attr)<0)return{ok:false,reason:'قدرة غير معروفة'};
 if(D.skillPoints<1)return{ok:false,reason:'لا نقاط مهارة — العب وارتقِ بمستواك'};
 if(!ctx.a)ctx.a={};
 var cur=dNum(ctx.a[attr],50),pot=dNum(ctx.pot,90);
 if(cur>=Math.min(99,pot+4))return{ok:false,reason:'وصلت سقف إمكاناتك في '+D_ATTR_AR[attr]};
 D.skillPoints--;ctx.a[attr]=Math.round(Math.min(99,cur+1)*10)/10;
 dNews(D,'📈','تطورت '+D_ATTR_AR[attr],'أصبحت '+ctx.a[attr]+' بعد استثمار نقطة مهارة.','level');
 dPersist(ctx);return{ok:true,attr:attr,value:ctx.a[attr],left:D.skillPoints};
}
function dSetFocus(ctx,attr){
 var D=dEnsure(ctx);
 if(attr!==null&&D_ATTRS.indexOf(attr)<0)return{ok:false,reason:'قدرة غير معروفة'};
 D.focus=attr;dPersist(ctx);
 return{ok:true,focus:attr};
}
function dOnTraining(ctx,kind,quality){
 var D=dEnsure(ctx),events=[];
 var q=dCl(quality==null?.7:quality,0,1);
 dGainXp(ctx,D,10+q*22,events);
 var map={shoot:'poacher',pass:'creator',dribble:'dribbler',defend:'wall',fitness:'engine'};
 if(map[kind])D.playstyle.points[map[kind]]=dCl(D.playstyle.points[map[kind]]+2+q*4,0,999);
 D.playstyle.archetype=dArchetype(D);
 D.coachTrust=dCl(D.coachTrust+q*1.5,0,100);
 if(q>=.55)dWeeklyProgress(ctx,D,'training',1,events);
 dPersist(ctx);return{events:events,depth:D};
}


/* ================= طبقة عمق إضافية: تحديات أسبوعية • رعايات • وكيل • جماهير • حمل • كابتن =================
   كلها محفوظة داخل S.depth بحقول إضافية فقط (حفظ قديم يُستكمل في dEnsure/dMigrate).
   الخطافات القائمة: onMatch/onWeek/onTraining/answerPress تحدّث التحديات تلقائياً؛
   applyLife(kind) خطاف life-areas؛ transferState() خطاف شاشة الانتقالات عند المنسّق. */
var D_LOAD={full:{n:'حمل كامل',risk:1.25,stam:.03,focus:1.3,xp:1.1,d:'نمو أسرع وXP أكثر، لكن خطر الإصابة أعلى'},
 balanced:{n:'حمل متوازن',risk:1,stam:0,focus:1,xp:1,d:'الوضع الطبيعي'},
 managed:{n:'إدارة حمل',risk:.62,stam:-.02,focus:.6,xp:.95,d:'حماية من الإصابة على حساب سرعة النمو'}};
var D_SPONSORS=[{name:'سبورت لاين',mul:.8,weeks:8},{name:'نجوم الملاعب',mul:1,weeks:12},{name:'قمة برو',mul:1.3,weeks:16}];
var D_FAN={meet:{n:'لقاء الجماهير والتوقيعات',icon:'✍️',cool:2,cost:0,fan:4,morale:3,followers:260},
 charity:{n:'زيارة خيرية لمستشفى الأطفال',icon:'❤️',cool:4,cost:1.5,fan:6,morale:5,press:4,followers:420},
 social:{n:'بث مباشر مع المتابعين',icon:'📱',cool:1,cost:0,fan:2,morale:1,fame:1,followers:180},
 academy:{n:'تدريب ناشئي الأكاديمية',icon:'🌱',cool:3,cost:.5,fan:3,morale:4,coach:3,followers:150}};
function dWeekKey(ctx){return dNum(ctx.season,1)+':'+dNum(ctx.week,0)}
function dWeekNum(ctx){return dNum(ctx.season,1)*100+dNum(ctx.week,0)}
/* --- تحديات الأسبوع: 3 مهام بذرة ثابتة، تُدفع مكافأتها فور إكمالها مرة واحدة --- */
function dGenWeekly(ctx,D){
 var rng=dRng((ctx.name||'player')+'|weekly|'+dWeekKey(ctx));
 var wage=dWage(ctx),pos=ctx.pos||'ST',def=['GK','CB','RB','LB','DM'].indexOf(pos)>=0;
 var pool=[
  {kind:'goals',t:'سجّل هدفاً هذا الأسبوع',target:1,reward:Math.round(wage*.7)},
  {kind:'assists',t:'اصنع هدفاً هذا الأسبوع',target:1,reward:Math.round(wage*.6)},
  {kind:'rating',t:'حقق تقييم 7.2+ في مباراة الأسبوع',target:7.2,reward:Math.round(wage*.55)},
  {kind:'win',t:'اخرج فائزاً من مباراة الأسبوع',target:1,reward:Math.round(wage*.45)},
  {kind:'training',t:'أكمل حصة تدريبية بجودة عالية',target:1,reward:Math.round(wage*.35)},
  {kind:'fan',t:'تواصل مع جماهيرك هذا الأسبوع',target:1,reward:Math.round(wage*.3)},
  {kind:'press',t:'رد على الصحافة هذا الأسبوع',target:1,reward:Math.round(wage*.3)}];
 if(def)pool.push({kind:'cleanSheet',t:'حافظ على شباك نظيفة هذا الأسبوع',target:1,reward:Math.round(wage*.6)});
 var picked=[];
 while(picked.length<3&&pool.length){var i=Math.floor(rng()*pool.length);picked.push(pool.splice(i,1)[0])}
 D.weekly={key:dWeekKey(ctx),challenges:picked.map(function(c){
  return{kind:c.kind,t:c.t,target:c.target,cur:0,reward:c.reward,done:false}})};
 return D.weekly;
}
function dEnsureWeekly(ctx,D){
 if(!D.weekly||D.weekly.key!==dWeekKey(ctx))dGenWeekly(ctx,D);
 return D.weekly;
}
function dWeeklyProgress(ctx,D,kind,amount,events){
 dEnsureWeekly(ctx,D);
 D.weekly.challenges.forEach(function(c){
  if(c.done||c.kind!==kind)return;
  c.cur=kind==='rating'?Math.max(c.cur,amount):c.cur+amount;
  if(c.cur>=c.target){
   c.done=true;D.totals.challengesDone++;
   var paid=dPay(ctx,D,'تحدي أسبوعي: '+c.t,c.reward);
   D.coachTrust=dCl(D.coachTrust+1.5,0,100);
   dGainXp(ctx,D,25,events||[]);
   dNews(D,'🏅','أكملت تحدياً أسبوعياً',c.t+' — مكافأة '+dMoney(paid)+' و25 XP.','objective');
   if(events)events.push({type:'weeklyChallenge',kind:kind,paid:paid});
  }
 });
}
/* --- الرعايات: عروض حسب الشهرة، دفع أسبوعي مشروط بالحفاظ على الشهرة --- */
function dSponsorOffers(ctx){
 var D=dEnsure(ctx);
 if(D.sponsor)return{ok:false,reason:'عندك راعٍ نشط: '+D.sponsor.name};
 if(D.sponsorOffers.length)return{ok:true,offers:D.sponsorOffers};
 if(dWeekNum(ctx)-D.sponsorOfferWeek<4)return{ok:false,reason:'الشركات تراجع ملفك — جرّب بعد أسابيع قليلة'};
 var fame=dCl(ctx.fame,0,100),wage=dWage(ctx);
 D.sponsorOfferWeek=dWeekNum(ctx);
 D.sponsorOffers=D_SPONSORS.map(function(sp,i){
  var pay=Math.min(Math.round(wage*.45),Math.round(wage*(.10+fame/100*.22)*sp.mul/10)*10);
  return{name:sp.name,pay:Math.max(30,pay),weeks:sp.weeks,bonus:Math.max(30,pay)*2,
   fameMin:Math.max(0,Math.round(fame*.55)+i*6)};
 });
 dNews(D,'🤝','عروض رعاية جديدة','ثلاث شركات تريد اسمك على منتجاتها. قارن الدفع والمدة وشرط الشهرة في تبويب العقد.','contract');
 dPersist(ctx);return{ok:true,offers:D.sponsorOffers};
}
function dAcceptSponsor(ctx,idx){
 var D=dEnsure(ctx),o=D.sponsorOffers[idx];
 if(D.sponsor)return{ok:false,reason:'عندك راعٍ نشط بالفعل'};
 if(!o)return{ok:false,reason:'عرض غير موجود — اطلب عروضاً أولاً'};
 D.sponsor={name:o.name,pay:o.pay,weeksLeft:o.weeks,fameMin:o.fameMin};
 D.sponsorOffers=[];
 var bonus=dPay(ctx,D,'مكافأة توقيع رعاية '+o.name,o.bonus);
 ctx.fame=dNum(ctx.fame,0)+2;
 ctx.followers=Math.max(0,dNum(ctx.followers,1200)+300);
 ctx.morale=dCl(dNum(ctx.morale,60)+3,0,100);
 dNews(D,'✍️','وقّعت عقد رعاية مع '+o.name,dMoney(o.pay)+' أسبوعياً لمدة '+o.weeks+' أسابيع، بشرط بقاء شهرتك '+o.fameMin+'+ وإلا يُخفَّض الدفع للنصف.','contract');
 dPersist(ctx);return{ok:true,sponsor:D.sponsor,bonus:bonus};
}
function dTerminateSponsor(ctx){
 var D=dEnsure(ctx);if(!D.sponsor)return{ok:false,reason:'لا راعٍ نشط'};
 var penalty=Math.min(dNum(ctx.money,0),D.sponsor.pay*2),name=D.sponsor.name;
 if(penalty)dPay(ctx,D,'شرط إنهاء رعاية '+name,-penalty);
 D.sponsor=null;D.pressRep=dCl(D.pressRep-3,0,100);
 dNews(D,'↩️','أنهيت عقد رعاية '+name,'دفعت شرط الإنهاء '+dMoney(penalty)+' وتأثرت صورتك الإعلامية قليلاً.','contract');
 dPersist(ctx);return{ok:true,penalty:penalty};
}
function dSponsorWeek(ctx,D,events){
 if(!D.sponsor)return;
 var full=dCl(ctx.fame,0,100)>=D.sponsor.fameMin;
 var pay=Math.round(D.sponsor.pay*(full?1:.5));
 dPay(ctx,D,'رعاية '+D.sponsor.name+(full?'':' (مخفّضة: الشهرة تحت الشرط)'),pay);
 D.totals.sponsorPaid+=pay;
 if(!full)dNews(D,'📉','راعيك خفّض الدفع','شهرتك تحت شرط '+D.sponsor.fameMin+'+ — العب وتألق أو تواصل مع الجماهير لاستعادتها.','contract');
 events.push({type:'sponsorPay',paid:pay,full:full});
 D.sponsor.weeksLeft--;
 if(D.sponsor.weeksLeft<=0){
  dNews(D,'🏁','انتهى عقد رعاية '+D.sponsor.name,'يمكنك طلب عروض جديدة من تبويب العقد.','contract');
  D.sponsor=null;D.sponsorOfferWeek=dWeekNum(ctx)-4; /* عروض جديدة متاحة فوراً بعد الانتهاء الطبيعي */
 }
}
/* --- الوكيل: اهتمام أندية حقيقي يرفع قوتك التفاوضية، وطلب انتقال له ثمن --- */
function dAgentScout(ctx,opts){
 opts=opts||{};var D=dEnsure(ctx),rng=opts.rng||Math.random;
 if(dWeekNum(ctx)-D.agent.lastScoutWeek<6)return{ok:false,reason:'وكيلك جسّ السوق مؤخراً — انتظر قبل إعادة المحاولة'};
 D.agent.lastScoutWeek=dWeekNum(ctx);
 var tier=dTier(ctx),ovr=dOvr(ctx);
 var pool=(Array.isArray(ctx.clubs)?ctx.clubs:[]).filter(function(c){
  return c.id!==ctx.club&&dNum(c.tier,2)<=tier&&dNum(c.str,55)>=dNum(dClub(ctx).str,55)-4});
 pool.sort(function(a,b){return dNum(b.str,0)-dNum(a.str,0)});
 var count=ovr>=72?3:ovr>=62?2:1;
 D.agent.interests=pool.slice(0,Math.max(count,pool.length?1:0)).slice(0,3).map(function(c){
  var cap=[9000,3800,1500][dCl(c.tier,0,2)]*(0.7+ovr/100);
  return{club:c.name,clubId:c.id==null?null:c.id,
   wage:Math.min(Math.round(cap),Math.round(dWage(ctx)*(1.25+rng()*.6)/10)*10),
   expiresWeek:dNum(ctx.week,0)+4};
 });
 if(D.agent.interests.length)
  dNews(D,'📞','وكيلك: أندية تراقبك',D.agent.interests.map(function(x){return x.club}).join('، ')+
   ' — الاهتمام يرفع قوتك التفاوضية، وإبداء الرغبة في الرحيل يهز ثقة الإدارة.','contract');
 else dNews(D,'📞','وكيلك: لا اهتمام جدي بعد','ارفع مستواك وتقييمك وسيتحرك السوق.','contract');
 dPersist(ctx);return{ok:true,interests:D.agent.interests};
}
function dSetTransferRequest(ctx,on,clubId){
 var D=dEnsure(ctx);
 if(on&&!D.agent.interests.length)return{ok:false,reason:'لا اهتمام من أندية بعد — اطلب من وكيلك جسّ السوق'};
 if(on&&!D.agent.transferRequest){
  D.agent.transferRequest=true;D.agent.interestedClub=clubId==null?null:clubId;
  D.boardTrust=dCl(D.boardTrust-4,0,100);D.coachTrust=dCl(D.coachTrust-3,0,100);
  ctx.fanTrust=dCl(dNum(ctx.fanTrust,50)-2,0,100);
  ctx.morale=dCl(dNum(ctx.morale,60)+2,0,100);
  dNews(D,'🧳','أبديت رغبتك في خطوة جديدة','الإدارة والمدرب لم يعجبهما التوقيت، لكن موقفك التفاوضي صار أقوى.','contract');
 }else if(!on&&D.agent.transferRequest){
  D.agent.transferRequest=false;D.agent.interestedClub=null;
  D.boardTrust=dCl(D.boardTrust+2,0,100);
  dNews(D,'🏠','أعلنت بقاءك وتركيزك','سحبت طلب الانتقال واستعدت بعض ثقة الإدارة.','contract');
 }
 dPersist(ctx);return{ok:true,transferRequest:D.agent.transferRequest};
}
function dTransferState(ctx){ /* خطاف المنسّق: شاشة الانتقالات تقرأ الاهتمام/الطلب من هنا */
 var D=dEnsure(ctx);
 return{interests:D.agent.interests.slice(),transferRequest:!!D.agent.transferRequest,
  interestedClub:D.agent.interestedClub,leverage:dContractOutlook(ctx,D).leverage};
}
/* --- أفعال الجماهير: تكلفة/انتظار/عائد متناقص عند القمة --- */
function dFanAction(ctx,kind){
 var D=dEnsure(ctx),a=D_FAN[kind];
 if(!a)return{ok:false,reason:'نشاط غير معروف'};
 var last=D.fan.last[kind]==null?-99:D.fan.last[kind];
 if(dWeekNum(ctx)-last<a.cool)return{ok:false,reason:a.n+' متاح بعد '+(a.cool-(dWeekNum(ctx)-last))+' أسبوع'};
 var cost=Math.round(dWage(ctx)*a.cost);
 if(cost>dNum(ctx.money,0))return{ok:false,reason:'رصيدك لا يكفي ('+dMoney(cost)+')'};
 if(cost)dPay(ctx,D,a.n,-cost);
 D.fan.last[kind]=dWeekNum(ctx);D.totals.fanActions++;
 var scale=(100-dCl(ctx.fanTrust,0,100))/70+.25; /* مكاسب متناقصة كلما اقتربت من القمة */
 var fanGain=Math.max(1,Math.round(a.fan*scale));
 ctx.fanTrust=dCl(dNum(ctx.fanTrust,50)+fanGain,0,100);
 ctx.morale=dCl(dNum(ctx.morale,60)+a.morale,0,100);
 if(a.press)D.pressRep=dCl(D.pressRep+a.press,0,100);
 if(a.coach)D.coachTrust=dCl(D.coachTrust+a.coach,0,100);
 if(a.fame)ctx.fame=dNum(ctx.fame,0)+a.fame;
 var fol=Math.round(a.followers*(0.6+dCl(ctx.fame,0,100)/100));
 ctx.followers=Math.max(0,dNum(ctx.followers,1200)+fol);
 var events=[];dWeeklyProgress(ctx,D,'fan',1,events);
 dNews(D,a.icon,a.n,'ثقة الجماهير +'+fanGain+' و+'+fol.toLocaleString('en-US')+' متابع.','press');
 dPersist(ctx);return{ok:true,kind:kind,cost:cost,fanGain:fanGain,followers:fol};
}
/* --- إدارة الحمل وشارة الكابتن --- */
function dSetLoad(ctx,plan){
 var D=dEnsure(ctx);
 if(!D_LOAD[plan])return{ok:false,reason:'خطة حمل غير معروفة'};
 D.load=plan;dPersist(ctx);return{ok:true,load:plan};
}
function dMaybeCaptain(ctx,D,events){
 if(D.captain||D.captainOffer)return;
 var apps=Math.max(dNum((ctx.st||{}).apps,0),dNum((ctx.career||{}).apps,0));
 if(apps>=20&&D.chemistry>=68&&D.coachTrust>=65&&dNum(ctx.age,18)>=21&&
    dWeekNum(ctx)-D.captainDeclinedWeek>=10){
  D.captainOffer=true;
  dNews(D,'©️','المدرب يعرض عليك شارة الكابتن','قيادتك في غرفة الملابس لفتت الأنظار. اقبل أو ارفض من خطة الأسبوع.','objective');
  events.push({type:'captainOffer'});
 }
}
function dRespondCaptain(ctx,accept){
 var D=dEnsure(ctx);
 if(!D.captainOffer)return{ok:false,reason:'لا عرض شارة الآن'};
 D.captainOffer=false;
 if(accept){
  D.captain=true;D.chemistry=dCl(D.chemistry+4,0,100);D.coachTrust=dCl(D.coachTrust+3,0,100);
  ctx.fanTrust=dCl(dNum(ctx.fanTrust,50)+3,0,100);
  ctx.morale=dCl(dNum(ctx.morale,60)+4,0,100);
  dNews(D,'©️','أنت كابتن الفريق','شارة القيادة على ذراعك: كيمياء وثقة أعلى وأداء أثبت في اللحظات الصعبة.','objective');
 }else{
  D.captainDeclinedWeek=dWeekNum(ctx);D.coachTrust=dCl(D.coachTrust-2,0,100);
  dNews(D,'↩️','اعتذرت عن شارة الكابتن','فضّلت التركيز على لعبك؛ المدرب تفهم لكنه خاب أمله قليلاً.','objective');
 }
 dPersist(ctx);return{ok:true,captain:D.captain};
}
/* --- خطاف مناطق الحياة: أثر مسيرة محدود بسقف أسبوعي حتى لا يُزرع --- */
function dApplyLife(ctx,kind){
 var D=dEnsure(ctx),key=dWeekKey(ctx);
 if(D.lifeWeek.key!==key)D.lifeWeek={key:key,counts:{}};
 var used=D.lifeWeek.counts[kind]||0;
 if(used>=2)return{ok:false,reason:'سقف الأسبوع لهذا النشاط',kind:kind};
 var out={ok:true,kind:kind};
 if(kind==='fan'){ctx.fanTrust=dCl(dNum(ctx.fanTrust,50)+2,0,100);out.fanTrust=2}
 else if(kind==='media'){ctx.fame=dNum(ctx.fame,0)+1;D.pressRep=dCl(D.pressRep+2,0,100);out.fame=1;out.pressRep=2}
 else if(kind==='study'){D.coachTrust=dCl(D.coachTrust+1,0,100);out.coachTrust=1}
 else if(kind==='medical'){
  dSyncInjury(ctx,D);
  if(D.injury){D.injury.progress=dCl(D.injury.progress+4,0,100);
   D.injury.fitness=dCl(D.injury.fitness+3,20,100);out.rehabProgress=4}
  else{ctx.energy=dCl(dNum(ctx.energy,70)+2,0,100);out.energy=2}
 }else return{ok:false,reason:'نوع غير معروف',kind:kind};
 D.lifeWeek.counts[kind]=used+1;
 dPersist(ctx);return out;
}

/* --- معدّلات المباراة والحياة --- */
function dModifiers(ctx){
 var D=dEnsure(ctx);dSyncInjury(ctx,D);
 var chem=(D.chemistry-50)/50,mor=(D.teamMorale-50)/50,coach=(D.coachTrust-50)/50;
 var teamXg=1+chem*.035+mor*.025;
 var oppXg=1-chem*.02-mor*.012;
 var rating=chem*.12+coach*.10;
 var stamina=1+(D.traits.indexOf('engine')>=0?.06:0)+(D_LOAD[D.load]||D_LOAD.balanced).stam;
 var shoot=1,pass=1,drib=1,def=1,pace=1;
 if(D.traits.indexOf('finisher')>=0)shoot+=.05;
 if(D.traits.indexOf('creator')>=0)pass+=.05;
 if(D.traits.indexOf('dribbler')>=0)drib+=.05;
 if(D.traits.indexOf('wall')>=0)def+=.05;
 if(D.traits.indexOf('speedster')>=0)pace+=.04;
 if(D.traits.indexOf('leader')>=0){teamXg+=.015;rating+=.05}
 if(D.traits.indexOf('clutch')>=0)rating+=.06;
 if(D.traits.indexOf('veteran')>=0)rating+=.05;
 if(D.captain){rating+=.06;teamXg+=.01}
 var arch=D.playstyle.archetype;
 if(arch==='poacher')shoot+=.03;else if(arch==='creator')pass+=.03;
 else if(arch==='dribbler')drib+=.03;else if(arch==='wall')def+=.03;
 else if(arch==='engine')stamina+=.03;
 return{available:dNum(ctx.injury,0)<=0,fitness:D.injury?Math.round(D.injury.fitness):100,
  teamXgMul:Math.round(dCl(teamXg,.90,1.10)*1000)/1000,
  oppXgMul:Math.round(dCl(oppXg,.92,1.08)*1000)/1000,
  ratingBonus:Math.round(dCl(rating,-.35,.45)*100)/100,
  staminaMul:Math.round(dCl(stamina,.9,1.15)*1000)/1000,
  shootMul:shoot,passMul:pass,dribMul:drib,defMul:def,paceMul:pace,
  injuryRisk:Math.round(dCl(dInjuryRisk(ctx,D,true)*(D_LOAD[D.load]||D_LOAD.balanced).risk,.003,.2)*1000)/1000,
  load:D.load,captain:!!D.captain,
  starterTrust:Math.round(D.coachTrust),chemistry:Math.round(D.chemistry),
  teamMorale:Math.round(D.teamMorale),archetype:arch,archetypeAr:D_ARCH[arch]};
}
function dSnapshot(ctx){
 var D=dEnsure(ctx);
 return{depth:D,modifiers:dModifiers(ctx),
  objectives:D.objectives.map(function(o){var c=o.kind==='contrib'?o.current:dObjCurrent(ctx,D,o);
   return{id:o.id,t:o.t,kind:o.kind,src:o.src,target:o.target,current:c,
    progress:Math.round(dObjProgress(ctx,D,o)*100),status:o.status,reward:o.reward,stretched:!!o.stretched}}),
  table:dTable(ctx),fixtures:dFixtures(ctx),scout:dScout(ctx,D),race:dRace(ctx,D),
  contract:dContractSync(ctx,D),news:D.news,pressQ:D.pressQ,awards:D.awards,
  traits:D.traits.map(function(t){return{id:t,n:D_TRAITS[t].n,d:D_TRAITS[t].d}}),
  injury:D.injury,level:D.level,xp:D.xp,xpNeed:120+D.level*80,skillPoints:D.skillPoints,
  plan:dWeeklyPlan(ctx,D),legacy:dLegacy(ctx,D),contractOutlook:dContractOutlook(ctx,D),awardOutlook:dAwardOutlook(ctx,D),
  weekly:dEnsureWeekly(ctx,D),sponsor:D.sponsor,sponsorOffers:D.sponsorOffers,
  agent:D.agent,fan:D.fan,load:D.load,captain:!!D.captain,captainOffer:!!D.captainOffer};
}


/* --- خطة الأسبوع والإرث وتوقعات الجوائز/العقد وأسئلة صحفية سياقية --- */
function dLegacy(ctx,D){
 D=D||dEnsure(ctx);var car=ctx.career||{},st=ctx.st||{};
 /* v17: career = مواسم سابقة وst = الموسم الحالي؛ الإجمالي مجموعهما
    كما تعرضه شاشة الإحصائيات، لا أحدهما بديلًا عن الآخر */
 var apps=dNum(car.apps,0)+dNum(st.apps,0),goals=dNum(car.goals,0)+dNum(st.goals,0),ast=dNum(car.ast,0)+dNum(st.ast,0);
 var score=Math.round(apps*2+goals*14+ast*9+(D.awards||[]).length*90+(D.traits||[]).length*55+
   Math.max(0,dNum(D.level,1)-1)*35+dCl(ctx.fame,0,100)*2+dNum(D.totals&&D.totals.matches,0)*1.5);
 var tiers=[[0,'واعد 🌱'],[250,'نجم صاعد ⭐'],[700,'نجم الفريق 🔥'],[1500,'أيقونة النادي 🏟️'],[3000,'أسطورة حية 👑'],[5500,'خالد في التاريخ 🏆']];
 var tier=tiers[0][1],next=null;
 for(var i=0;i<tiers.length;i++){if(score>=tiers[i][0])tier=tiers[i][1];else{next={at:tiers[i][0],name:tiers[i][1]};break}}
 var prev=0;for(var j=0;j<tiers.length;j++)if(score>=tiers[j][0])prev=tiers[j][0];
 return{score:score,tier:tier,next:next,
  progress:next?Math.round(dCl((score-prev)/Math.max(1,next.at-prev)*100,0,100)):100,
  apps:apps,goals:goals,assists:ast,awards:(D.awards||[]).length,traits:(D.traits||[]).length};
}
function dContractOutlook(ctx,D){
 D=D||dEnsure(ctx);var c=dContractSync(ctx,D),st=ctx.st||{};
 var apps=Math.max(1,dNum(st.apps,0)),avg=dNum(st.rat,0)/apps;
 var contrib=(dNum(st.goals,0)+dNum(st.ast,0))/apps;
 var leverage=Math.round(dCl(18+(avg-6)*22+contrib*26+(D.boardTrust-50)*.35+(D.coachTrust-50)*.25+
   (c.yearsLeft<=1?16:c.yearsLeft===2?7:0)-Math.max(0,dNum(ctx.age,20)-31)*3+
   ((D.agent&&D.agent.interests.length)?8:0)+((D.agent&&D.agent.transferRequest)?5:0),0,100));
 var market=Math.max(60,Math.round(dWage(ctx)*(0.72+leverage/100*0.85)/10)*10);
 return{leverage:leverage,marketWage:market,yearsLeft:c.yearsLeft,releaseClause:c.releaseClause,
  expiryRisk:c.yearsLeft<=1?'عالٍ — عقدك يقترب من النهاية':c.yearsLeft===2?'متوسط':'منخفض',
  advice:leverage>=62?'موقفك التفاوضي قوي: اطلب زيادة أو تجديداً الآن':
   leverage>=42?'ارفع تقييمك ومساهماتك قليلاً ثم تفاوض':'ركّز على الأداء قبل طلب الزيادة حتى لا تخسر ثقة الإدارة'};
}
function dAwardOutlook(ctx,D){
 D=D||dEnsure(ctx);var race=dRace(ctx,D),me=race.find(function(r){return r.mine})||{pos:6,goals:0,rating:6};
 var st=ctx.st||{},apps=Math.max(1,dNum(st.apps,0)),avg=dNum(st.rat,0)/apps;
 var month=D.month||{},mAvg=month.apps?dNum(month.rating,0)/month.apps:avg;
 var topChance=Math.round(dCl(88-(me.pos-1)*17+(avg-7)*12,2,96));
 var monthChance=Math.round(dCl((mAvg-6.4)*38+dNum(month.goals,0)*7+dNum(month.assists,0)*4,2,95));
 return{racePos:me.pos,goals:me.goals,avgRating:Math.round(avg*10)/10,
  topScorerChance:topChance,monthlyChance:monthChance,
  verdict:topChance>=60?'أنت في قلب سباق الهدافين — حافظ على فورمتك':
   topChance>=32?'قريب من المنافسة؛ هدفان متتاليان يغيّران الصورة':'السباق بعيد حالياً؛ ركّز على التقييم والصناعة'};
}
function dWeeklyPlan(ctx,D){
 D=D||dEnsure(ctx);var items=[],add=function(id,icon,title,detail,tab,urgency){
  items.push({id:id,icon:icon,title:title,detail:detail,tab:tab,urgency:urgency})};
 if(D.pressQ)add('press','🎙️','رد على المؤتمر الصحفي',D.pressQ.q,'news',100);
 if(D.injury)add('rehab','🏥','أكمل خطة التأهيل','متبقي نحو '+Math.round(dNum(ctx.injury,0))+' أسابيع • التقدم '+Math.round(D.injury.progress)+'%','rehab',95);
 if(dNum(ctx.energy,100)<45&&!D.injury)add('rest','🔋','طاقتك منخفضة ('+Math.round(ctx.energy)+'%)','النوم والعلاج في وضع الحياة يرفعان طاقتك ويقللان خطر الإصابة','rehab',85);
 var week=dNum(ctx.week,0),left=Math.max(1,38-week);
 (D.objectives||[]).filter(function(o){return o.status==='active'}).forEach(function(o){
  var prog=dObjProgress(ctx,D,o),pace=week/38;
  if(prog>=0.8)add('obj-near-'+o.id,'🎯','هدف على وشك التحقق: '+o.t,'أنجزت '+Math.round(prog*100)+'% — مكافأته '+dMoney(Math.round(o.reward)),'objectives',80);
  else if(week>=10&&prog<pace-0.28)add('obj-risk-'+o.id,'⚠️','هدف في خطر: '+o.t,'تقدمك '+Math.round(prog*100)+'% والموسم تجاوز '+Math.round(pace*100)+'% — تبقّى '+left+' جولة','objectives',72);
 });
 if(D.skillPoints>0)add('skill','📈','عندك '+D.skillPoints+' نقطة مهارة غير مستثمرة','طوّر قدرة الآن لتظهر في المباراة القادمة','develop',70);
 var co=dContractOutlook(ctx,D);
 if(co.yearsLeft<=1)add('contract-expiry','📑','عقدك ينتهي قريباً','قوتك التفاوضية '+co.leverage+'% وقيمتك السوقية التقديرية '+dMoney(co.marketWage)+' أسبوعياً','contract',88);
 else if(co.leverage>=68)add('raise','💰','لحظة مناسبة لطلب زيادة','قوتك التفاوضية '+co.leverage+'% — '+co.advice,'contract',64);
 var sc=dScout(ctx,D);
 if(sc&&sc.threat>=70)add('scout','🔭','خصم خطير قادم: '+sc.opp,'مؤشر الخطورة '+sc.threat+'% — '+sc.focus,'overview',60);
 if(!D.focus&&!D.injury)add('focus','🧭','اختر تركيزاً تدريبياً','التركيز ينمّي قدرة أسبوعياً نحو إمكاناتك','develop',45);
 if(D.captainOffer)add('captain','©️','المدرب يعرض عليك شارة الكابتن','قرار قيادي يرفع الكيمياء وثقة المدرب والجماهير','plan',92);
 var wk=dEnsureWeekly(ctx,D).challenges.filter(function(c){return !c.done});
 if(wk.length)add('weekly','🏅','تحديات الأسبوع: '+(3-wk.length)+'/3 منجزة',wk.map(function(c){return c.t}).join(' • '),'plan',58);
 if(D.sponsor&&D.sponsor.weeksLeft<=2)add('sponsor-end','🤝','عقد رعايتك يقترب من النهاية',D.sponsor.name+' — متبقي '+D.sponsor.weeksLeft+' أسبوع','contract',62);
 if(D.agent&&D.agent.interests.length)add('agent','📞','أندية تراقبك: '+D.agent.interests.map(function(x){return x.club}).join('، '),'الاهتمام ينتهي في الجولة '+(Math.max.apply(null,D.agent.interests.map(function(x){return x.expiresWeek}))+1)+' — استخدمه في التفاوض أو أبدِ رغبتك','contract',66);
 var ao=dAwardOutlook(ctx,D);
 if(ao.topScorerChance>=55)add('race','👟','أنت #'+ao.racePos+' في سباق الهدافين','فرصة اللقب التقديرية '+ao.topScorerChance+'% — '+ao.verdict,'awards',55);
 if(!items.length)add('steady','✅','أسبوع مستقر','لا مهام عاجلة — العب، تدرّب، وحافظ على كيمياء الفريق','overview',10);
 items.sort(function(a,b){return b.urgency-a.urgency});
 var objSeen=0; /* لا نغرق الخطة بالأهداف: أهم هدفين فقط */
 return items.filter(function(it){if(it.id.indexOf('obj-')===0)return ++objSeen<=2;return true}).slice(0,6);
}
function dPressPack(ctx,D){
 D=D||dEnsure(ctx);var st=ctx.st||{},apps=Math.max(1,dNum(st.apps,0)),avg=dNum(st.rat,0)/apps;
 var co=dContractOutlook(ctx,D),ao=dAwardOutlook(ctx,D),qs=[];
 var ans=function(lead,conf,hum){return[[lead,{morale:5,media:2,board:2,fans:2,xp:8}],
  [conf,{morale:1,media:5,fans:4,xp:8}],[hum,{morale:6,media:1,board:3,fans:3,xp:8}]]};
 if(D.injury)qs.push({who:'صحفي — الشؤون الطبية',q:'إصابتك ('+D.injury.type+') مقلقة للجمهور. متى تعود؟',
  a:ans('ألتزم بخطة التأهيل وأعود جاهزاً 100%','سأعود أقوى مما كنت','أشكر الطاقم الطبي والجمهور على الدعم')});
 if(avg>=7.4&&dNum(st.apps,0)>=3)qs.push({who:'صحفي — التلفزيون',q:'تقييمك '+avg.toFixed(1)+' وفورمتك نارية. سرّ التألق؟',
  a:ans('الفضل للفريق والمدرب قبل أي شيء','لسه عندي أكثر، استعدوا','شغل يومي وتركيز في التدريب')});
 else if(dNum(st.apps,0)>=4&&avg<6.5)qs.push({who:'صحفي — الجريدة',q:'أداؤك تراجع مؤخراً. هل فقدت مكانك الأساسي؟',
  a:ans('أتحمل المسؤولية وأعمل على العودة','الانتقاد لا يهزني، الرد في الملعب','كل لاعب يمر بفترة صعبة وستنتهي')});
 if(co.yearsLeft<=1)qs.push({who:'صحفي — سوق الانتقالات',q:'عقدك يقترب من النهاية. باقٍ أم راحل؟',
  a:ans('تركيزي مع فريقي ووكيلـي يدير الملف','من يريدني عليه أن يدفع قيمتي','أحب هذا النادي وجمهوره')});
 if(ao.racePos<=3&&ao.goals>0)qs.push({who:'صحفي — الإحصائيات',q:'أنت #'+ao.racePos+' في سباق الهدافين بـ'+ao.goals+' أهداف. اللقب هدفك؟',
  a:ans('أهدافي تخدم الفريق أولاً','اللقب لي إن شاء الله','المنافسة الشريفة ترفع مستوانا كلنا')});
 var sc=dScout(ctx,D);
 if(sc)qs.push({who:'صحفي — المؤتمر الفني',q:'المباراة القادمة ضد '+sc.opp+' (خطورة '+sc.threat+'%). خطتكم؟',
  a:ans('درسنا الخصم ونحترمه، لكننا نلعب للفوز','سنفرض أسلوبنا من أول دقيقة','مباراة صعبة وجماهيرنا سلاحنا')});
 if(!qs.length)qs.push({who:'صحفي — التلفزيون',q:'إيه رسالتك للجمهور هذا الأسبوع؟',
  a:ans('هنقاتل على كل نقطة','استعدوا لموسم كبير','شكراً لدعمكم الدائم')});
 /* v16: الحزمة الشرطية كانت تخرج بسؤال واحد غالبًا = «زر بس».
    أكملها لثلاثة أسئلة على الأقل بإجابات وتأثيرات حقيقية. */
 if(typeof window!=='undefined'&&window.CAREER_TRUTH&&CAREER_TRUTH.pressPackFill)
  return CAREER_TRUTH.pressPackFill(qs,3);
 var fill=D_PRESS.map(function(x){return{who:'صحفي — المؤتمر',q:x.q,
  a:x.a.map(function(y){return[y.t,{morale:dNum(y.e.morale,0),media:dNum(y.e.press,0),
   board:dNum(y.e.board,0),fans:dNum(y.e.fan,0),xp:8}]})}});
 for(var i=0;qs.length<3&&i<fill.length;i++)
  if(!qs.some(function(q){return q.q===fill[i].q}))qs.push(fill[i]);
 return qs.slice(0,4);
}

/* --- واجهة عمق المسيرة: كل زر ينفّذ فعلاً حقيقياً --- */
function dCtx(){return (typeof S!=='undefined'&&S&&Array.isArray(S.clubs))?S:null}
function dBar(v,color){return '<div style="height:8px;background:#0b1e3f;border-radius:5px;overflow:hidden;margin:4px 0"><i style="display:block;height:100%;width:'+dCl(v,0,100)+'%;background:'+(color||'linear-gradient(90deg,#1b8244,#ffd23f)')+'"></i></div>'}
function dMoney(n){/* v16: عملة واحدة — جنيه في كل الشاشات */
 if(typeof window!=='undefined'&&window.CAREER_TRUTH&&CAREER_TRUTH.formatEGP)return CAREER_TRUTH.formatEGP(n);
 return Math.round(dNum(n,0)).toLocaleString('en-US')+' جنيه'}
function openDepth(view){
 css();
 var ctx=dCtx();
 if(!ctx){
  var d0=layer(base('عمق المسيرة','<div class="proCard" style="text-align:center"><h3>ابدأ مهنة لاعب أولاً</h3><p class="proMuted">أهداف الموسم والكيمياء والعقود والصحافة تظهر هنا بمجرد بدء مسيرتك.</p><button class="proBtn" id="depthHome">العودة للرئيسية</button></div>'));
  d0.querySelector('#proBack').onclick=close;
  d0.querySelector('#depthHome').onclick=function(){close();if(window.homeScreen)window.homeScreen()};
  return;
 }
 var D=dEnsure(ctx);
 if(D._pendingSeasonReset&&D.season!==dNum(ctx.season,1))dNewSeason(ctx);
 view=view||'overview';
 var snap=dSnapshot(ctx),mod=snap.modifiers;
 var tabs=[['overview','🏠 نظرة'],['plan','🧭 خطة الأسبوع'],['objectives','🎯 الأهداف'],['news','📰 صحافة'],['contract','📑 العقد'],
  ['rehab','🏥 التأهيل'],['develop','📈 التطور'],['awards','🏅 الجوائز'],['table','📊 الجدول والمنافسون']];
 var unread=D.news.filter(function(n){return !n.read}).length;
 var body='<div class="proCard" style="display:flex;flex-wrap:wrap;gap:6px">'+tabs.map(function(t){
   return '<button class="proBtn '+(view===t[0]?'':'dark')+'" data-dtab="'+t[0]+'" style="padding:8px 10px;font-size:12px">'+t[1]+(t[0]==='news'&&unread?' ('+unread+')':'')+(t[0]==='news'&&D.pressQ?' 🎙️':'')+'</button>'}).join('')+'</div>';
 if(view==='overview'){
  var sc=snap.scout,myRow=snap.table.find(function(x){return x.mine});
  body+='<div class="proGrid"><div class="proCard"><h3>🧪 كيمياء الفريق '+Math.round(D.chemistry)+'%</h3>'+dBar(D.chemistry)+
   '<p class="proMuted">معنويات الفريق '+Math.round(D.teamMorale)+'% • ثقة المدرب '+Math.round(D.coachTrust)+'% • ثقة الإدارة '+Math.round(D.boardTrust)+'% • سمعة صحفية '+Math.round(D.pressRep)+'%</p>'+
   '<p class="proMuted">آخر 5: '+(D.form5.join(' ')||'—')+' • مركزك في الدوري: '+(myRow?myRow.pos:'—')+' ('+(myRow?myRow.zone:'')+')</p></div>'+
   '<div class="proCard"><h3>⚙️ تأثيرك على المباراة القادمة</h3><p class="proMuted">هجوم فريقك ×'+mod.teamXgMul+' • هجوم الخصم ×'+mod.oppXgMul+'<br>مكافأة تقييم '+(mod.ratingBonus>=0?'+':'')+mod.ratingBonus+' • تحمل ×'+mod.staminaMul+'<br>أسلوب لعبك: <b style="color:#ffd23f">'+mod.archetypeAr+'</b> • خطر إصابة '+Math.round(mod.injuryRisk*100)+'%</p></div></div>';
  if(sc)body+='<div class="proCard"><h3>🔭 كشف الخصم القادم — الجولة '+sc.round+'</h3><p><b>'+phoneEsc(sc.opp)+'</b> ('+(sc.home?'على أرضك':'خارج أرضك')+') • قوة '+sc.oppStr+' • مركز '+sc.oppPos+' • '+sc.oppPts+' نقطة</p>'+dBar(sc.threat,'linear-gradient(90deg,#ffd23f,#ff5d6c)')+'<p class="proMuted">مؤشر الخطورة '+sc.threat+'% — '+sc.verdict+'<br>التركيز المقترح: '+sc.focus+(sc.lastMeeting?'<br>آخر مواجهة (ج'+sc.lastMeeting.round+'): '+sc.lastMeeting.score.join(' - '):'')+'</p></div>';
  body+='<div class="proCard"><h3>🎯 أهدافك باختصار</h3>'+snap.objectives.map(function(o){
    return '<div style="margin:7px 0"><span>'+(o.status==='done'?'✅':o.status==='failed'?'❌':'⬜')+' '+phoneEsc(o.t)+'</span> <b style="float:left">'+o.current+'/'+o.target+'</b>'+dBar(o.progress)+'</div>'}).join('')+'</div>';
  if(D.pressQ)body+='<div class="proCard" style="border-color:#ffd23f"><h3>🎙️ مؤتمر صحفي بانتظارك</h3><p>'+phoneEsc(D.pressQ.q)+'</p><button class="proBtn" data-dtab="news">رد على الصحافة الآن</button></div>';
  if(D.injury)body+='<div class="proCard" style="border-color:#ff5d6c"><h3>🤕 مصاب: '+phoneEsc(D.injury.type)+'</h3><p class="proMuted">متبقي نحو '+Math.round(ctx.injury)+' أسابيع • تقدم التأهيل '+Math.round(D.injury.progress)+'% • لياقة '+Math.round(D.injury.fitness)+'%</p><button class="proBtn alt" data-dtab="rehab">إدارة خطة التأهيل</button></div>';
 }
 else if(view==='objectives'){
  body+='<div class="proCard"><h3>🎯 أهداف الموسم الديناميكية</h3><p class="proMuted">تتفوق؟ الإدارة ترفع الهدف والمكافأة في منتصف الموسم. تتعثر؟ المدرب يمنحك هدف إنقاذ. المكافأة تُدفع فور التحقق (المركز والتقييم نهاية الموسم).</p>'+
   snap.objectives.map(function(o){
    return '<div class="proPlayer"><b>'+(o.status==='done'?'✅':o.status==='failed'?'❌':'🎯')+' '+phoneEsc(o.t)+'</b>'+(o.stretched?' <span style="color:#ffd23f">⬆ ممتد</span>':'')+
     '<br><small class="proMuted">المصدر: '+({board:'الإدارة',coach:'المدرب',personal:'شخصي'}[o.src]||o.src)+' • المكافأة '+dMoney(o.reward)+' • التقدم '+o.current+'/'+o.target+' ('+o.progress+'%)</small>'+dBar(o.progress)+'</div>'}).join('')+'</div>';
 }
 else if(view==='news'){
  if(D.pressQ)body+='<div class="proCard" style="border-color:#ffd23f"><h3>🎙️ مؤتمر صحفي</h3><p>'+phoneEsc(D.pressQ.q)+'</p>'+
   D.pressQ.answers.map(function(a,i){return '<button class="proBtn dark" data-press="'+i+'" style="display:block;width:100%;margin:7px 0;text-align:right">'+phoneEsc(a)+'</button>'}).join('')+
   '<p class="proMuted">كل رد يغيّر الكيمياء/الثقة/الجماهير فعلياً.</p></div>';
  body+='<div class="proCard"><div style="display:flex;justify-content:space-between;align-items:center"><h3>📰 موجز أخبار مسيرتك</h3><button class="proBtn alt" id="depthReadNews">تحديد الكل كمقروء</button></div>'+
   (D.news.length?D.news.map(function(n){return '<div class="proNotif" style="'+(n.read?'opacity:.65':'')+'"><b>'+n.icon+' '+phoneEsc(n.title)+'</b><p class="proMuted">'+phoneEsc(n.body)+'</p><small class="proMuted">موسم '+n.season+' • جولة '+(dNum(n.week,0)+1)+'</small></div>'}).join(''):'<p class="proMuted">لا أخبار بعد — العب مباراة وستبدأ العناوين.</p>')+'</div>';
 }
 else if(view==='contract'){
  var c=snap.contract;
  body+='<div class="proCard"><h3>📑 عقدك مع '+phoneEsc(dClub(ctx).name)+'</h3><div class="proGrid">'+
   '<div>الراتب الأسبوعي<div class="proStat" style="font-size:22px">'+dMoney(ctx.wage)+'</div></div>'+
   '<div>سنوات متبقية<div class="proStat" style="font-size:22px">'+c.yearsLeft+'</div></div>'+
   '<div>مكافأة الهدف<b style="display:block">'+dMoney(c.goalBonus)+'</b></div>'+
   '<div>مكافأة الصناعة<b style="display:block">'+dMoney(c.assistBonus)+'</b></div>'+
   '<div>مكافأة الفوز<b style="display:block">'+dMoney(c.winBonus)+'</b></div>'+
   '<div>شباك نظيفة<b style="display:block">'+dMoney(c.cleanSheetBonus)+'</b></div>'+
   '<div>بدل مشاركة<b style="display:block">'+dMoney(c.appearanceFee)+'</b></div>'+
   '<div>مكافأة ولاء سنوية<b style="display:block">'+dMoney(c.loyaltyBonus)+'</b></div></div>'+
   '<p class="proMuted">الشرط الجزائي: '+dMoney(c.releaseClause)+' • إجمالي مكافآت قبضتها: '+dMoney(D.totals.bonusPaid)+'</p>';
  if(c.counter)body+='<div class="proPlayer" style="border-color:#ffd23f"><b>عرض الإدارة المضاد:</b> '+dMoney(c.counter.wage)+' أسبوعياً × '+c.counter.years+' سنوات<div style="margin-top:8px;display:flex;gap:8px"><button class="proBtn" id="depthAcceptCounter">قبول وتوقيع ✍️</button><button class="proBtn dark" id="depthRejectCounter">رفض</button></div></div>';
  else body+='<button class="proBtn" id="depthDemandRaise">طلب زيادة راتب من الإدارة</button><p class="proMuted">نجاح الطلب يعتمد على تقييمك ومساهماتك وثقة الإدارة والمدرب، وله فترة انتظار 8 جولات.</p>';
  body+='</div><div class="proCard"><h3>🧾 سجل المكافآت والمصروفات</h3>'+
   (D.ledger.length?D.ledger.slice(0,15).map(function(x){return '<div style="display:flex;justify-content:space-between;margin:5px 0"><span>'+phoneEsc(x.label)+'</span><b style="color:'+(x.amount>=0?'#7fd4a8':'#ff8a94')+'">'+(x.amount>=0?'+':'')+dMoney(x.amount)+'</b></div>'}).join(''):'<p class="proMuted">لا حركات بعد.</p>')+'</div>'+
   '<div class="proCard"><h3>🤝 الرعاية</h3>'+
   (D.sponsor?'<p><b>'+phoneEsc(D.sponsor.name)+'</b> — '+dMoney(D.sponsor.pay)+' أسبوعياً • متبقي '+D.sponsor.weeksLeft+' أسبوع<br><small class="proMuted">شرط الشهرة '+D.sponsor.fameMin+'+ وإلا يُخفَّض الدفع للنصف. إجمالي ما قبضته من الرعايات: '+dMoney(D.totals.sponsorPaid)+'</small></p><button class="proBtn dark" id="depthEndSponsor">إنهاء الرعاية (شرط '+dMoney(D.sponsor.pay*2)+')</button>'
    :D.sponsorOffers.length?D.sponsorOffers.map(function(o,i){return '<div class="proPlayer"><b>'+phoneEsc(o.name)+'</b><br><small class="proMuted">'+dMoney(o.pay)+' أسبوعياً × '+o.weeks+' أسابيع • مكافأة توقيع '+dMoney(o.bonus)+' • شرط شهرة '+o.fameMin+'+</small><br><button class="proBtn" data-sponsor="'+i+'" style="margin-top:6px">توقيع مع '+phoneEsc(o.name)+'</button></div>'}).join('')
    :'<p class="proMuted">لا راعٍ حالياً. العروض تكبر مع شهرتك ('+Math.round(dCl(ctx.fame,0,100))+').</p><button class="proBtn" id="depthSponsorOffers">طلب عروض رعاية</button>')+'</div>'+
   '<div class="proCard"><h3>📞 وكيلك وسوق الانتقالات</h3>'+
   (D.agent.interests.length?D.agent.interests.map(function(x){return '<div class="proPlayer"><b>'+phoneEsc(x.club)+'</b> يراقبك<br><small class="proMuted">راتب تقديري '+dMoney(x.wage)+' أسبوعياً • الاهتمام حتى الجولة '+(x.expiresWeek+1)+'</small>'+(D.agent.transferRequest?'':'<br><button class="proBtn alt" data-interest="'+(x.clubId==null?'':x.clubId)+'" style="margin-top:6px">إبداء رغبة في الانتقال</button>')+'</div>'}).join('')+
     (D.agent.transferRequest?'<p class="proMuted">طلب الانتقال معلن — قوتك التفاوضية أعلى وثقة الإدارة أقل.</p><button class="proBtn dark" id="depthWithdrawTransfer">سحب طلب الانتقال وإعلان البقاء</button>':'<p class="proMuted">الاهتمام وحده يرفع قوتك التفاوضية دون إغضاب الإدارة.</p>')
    :'<p class="proMuted">لا اهتمام مسجل من أندية أخرى.</p>')+
   '<div style="margin-top:8px"><button class="proBtn" id="depthAgentScout">اطلب من وكيلك جسّ السوق</button></div></div>';
 }
 else if(view==='rehab'){
  if(D.injury){
   body+='<div class="proCard"><h3>🤕 '+phoneEsc(D.injury.type)+'</h3><p class="proMuted">متبقي نحو '+Math.round(ctx.injury)+' أسابيع • انتكاسات: '+D.injury.relapses+'</p>'+
    '<div>تقدم التأهيل '+Math.round(D.injury.progress)+'%'+dBar(D.injury.progress)+'</div>'+
    '<div>اللياقة '+Math.round(D.injury.fitness)+'%'+dBar(D.injury.fitness,'linear-gradient(90deg,#46eaff,#1b8244)')+'</div></div>'+
    '<div class="proGrid">'+Object.keys(D_REHAB).map(function(k){var p=D_REHAB[k];
     return '<div class="proCard"><h3>'+p.n+'</h3><p class="proMuted">'+p.d+'<br>التكلفة الأسبوعية: '+(p.cost?dMoney(dWage(ctx)*p.cost):'مجاني')+' • سرعة ×'+p.speed+' • خطر انتكاس '+Math.round(p.relapse*100)+'%</p>'+
     '<button class="proBtn '+(D.injury.plan===k?'':'dark')+'" data-rehab="'+k+'" '+(D.injury.plan===k?'disabled':'')+'>'+(D.injury.plan===k?'الخطة الحالية ✓':'اختيار هذه الخطة')+'</button></div>'}).join('')+'</div>';
  }else{
   body+='<div class="proCard"><h3>✅ سليم وجاهز</h3><p class="proMuted">لياقتك '+Math.round(dNum(ctx.energy,100))+'% • خطر إصابتك في المباراة القادمة '+Math.round(mod.injuryRisk*100)+'% (يرتفع مع الإرهاق وينخفض مع القوة البدنية وسمة رجل حديدي).</p>'+
    '<p class="proMuted">مشاركات متتالية دون إصابة: '+D.seasonStats.appsSinceInjury+'/25 نحو سمة «رجل حديدي».</p></div>';
  }
 }
 if(view==='rehab'){
  body+='<div class="proCard"><h3>⚖️ خطة الحمل التدريبي</h3><p class="proMuted">توازن حقيقي بين النمو وخطر الإصابة — ينعكس على معدّلات المباراة ونمو تركيزك.</p><div class="proGrid">'+
   Object.keys(D_LOAD).map(function(k){var L=D_LOAD[k];
    return '<div class="proPlayer"><b>'+L.n+'</b><br><small class="proMuted">'+L.d+'<br>خطر إصابة ×'+L.risk+' • نمو تركيز ×'+L.focus+'</small><br><button class="proBtn '+(D.load===k?'':'dark')+'" data-load="'+k+'" '+(D.load===k?'disabled':'')+' style="margin-top:6px">'+(D.load===k?'خطتك الحالية ✓':'اختيار '+L.n)+'</button></div>'}).join('')+'</div></div>';
 }
 else if(view==='develop'){
  body+='<div class="proCard"><h3>📈 المستوى '+D.level+' • نقاط مهارة: '+D.skillPoints+'</h3>'+
   '<div>XP '+Math.round(D.xp)+'/'+snap.xpNeed+dBar(D.xp/snap.xpNeed*100)+'</div>'+
   '<p class="proMuted">أسلوب لعبك الحالي: <b style="color:#ffd23f">'+mod.archetypeAr+'</b> — يتشكل من أفعالك في المباريات والتدريب ويمنح مكافأة حقيقية.</p>'+
   '<div class="proGrid">'+D_ATTRS.map(function(k){
    return '<div class="proPlayer"><b>'+D_ATTR_AR[k]+': '+dNum((ctx.a||{})[k],50)+'</b>'+dBar(dNum((ctx.a||{})[k],50))+
     '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="proBtn" data-skill="'+k+'" '+(D.skillPoints<1?'disabled':'')+' style="padding:7px 10px;font-size:12px">تطوير +1</button>'+
     '<button class="proBtn '+(D.focus===k?'':'dark')+'" data-focus="'+k+'" style="padding:7px 10px;font-size:12px">'+(D.focus===k?'تركيزك الحالي ✓':'تركيز تدريبي')+'</button></div></div>'}).join('')+'</div>'+
   (D.focus?'<button class="proBtn dark" id="depthClearFocus">إلغاء التركيز التدريبي</button>':'')+
   '<p class="proMuted">التركيز التدريبي ينمّي القدرة أسبوعياً نحو إمكاناتك ('+dNum(ctx.pot,85)+') ما دمت سليماً.</p></div>'+
   '<div class="proCard"><h3>🌟 سماتك</h3>'+(snap.traits.length?snap.traits.map(function(t){
     return '<div class="proPlayer"><b>'+t.n+'</b><br><small class="proMuted">'+t.d+'</small></div>'}).join(''):'<p class="proMuted">لا سمات بعد.</p>')+
   '<h4>سمات قادمة</h4>'+Object.keys(D_TRAITS).filter(function(k){return D.traits.indexOf(k)<0}).map(function(k){
     return '<div style="margin:5px 0"><b>'+D_TRAITS[k].n+'</b> <small class="proMuted">'+D_TRAITS[k].need+' — '+D_TRAITS[k].d+'</small></div>'}).join('')+'</div>';
 }
 else if(view==='plan'){
  var lg=snap.legacy,co2=snap.contractOutlook,ao2=snap.awardOutlook;
  body+='<div class="proCard"><h3>🧭 خطة أسبوعك — مرتبة بالأولوية</h3><p class="proMuted">كل بند زر حقيقي ينقلك لمكان تنفيذه.</p>'+
   snap.plan.map(function(it){return '<button class="proBtn dark" data-dplan="'+it.tab+'" style="display:block;width:100%;margin:7px 0;text-align:right">'+it.icon+' <b>'+phoneEsc(it.title)+'</b><br><small>'+phoneEsc(it.detail)+'</small></button>'}).join('')+'</div>'+
   (D.captainOffer?'<div class="proCard" style="border-color:#ffd23f"><h3>©️ عرض شارة الكابتن</h3><p class="proMuted">المدرب يثق في قيادتك. القبول يرفع الكيمياء وثقة المدرب والجماهير ويمنحك ثباتاً في المباريات.</p><div style="display:flex;gap:8px"><button class="proBtn" id="depthCaptainYes">أقبل الشارة ©️</button><button class="proBtn dark" id="depthCaptainNo">أعتذر</button></div></div>':'')+
   '<div class="proCard"><h3>🏅 تحديات هذا الأسبوع</h3><p class="proMuted">ثلاث مهام تتجدد كل جولة — مكافأتها و25 XP تُدفع فور إكمالها.</p>'+
   snap.weekly.challenges.map(function(c){return '<div class="proPlayer"><b>'+(c.done?'✅':'⬜')+' '+phoneEsc(c.t)+'</b><br><small class="proMuted">المكافأة '+dMoney(c.reward)+(c.kind==='rating'?' • أفضل تقييم: '+c.cur:' • التقدم '+Math.min(c.cur,c.target)+'/'+c.target)+'</small>'+dBar(c.done?100:c.cur/c.target*100)+'</div>'}).join('')+'</div>'+
   '<div class="proCard"><h3>❤️ جماهيرك (ثقة '+Math.round(dNum(ctx.fanTrust,50))+'%)</h3><p class="proMuted">أنشطة حقيقية بتكلفة وانتظار — العائد يتناقص كلما اقتربت من قمة الثقة.</p>'+
   Object.keys(D_FAN).map(function(k){var a=D_FAN[k],last=D.fan.last[k]==null?-99:D.fan.last[k],wait=a.cool-(dWeekNum(ctx)-last),cost=Math.round(dWage(ctx)*a.cost);
    return '<button class="proBtn dark" data-fan="'+k+'" '+(wait>0||cost>dNum(ctx.money,0)?'disabled':'')+' style="display:block;width:100%;margin:7px 0;text-align:right">'+a.icon+' <b>'+a.n+'</b><br><small>'+(cost?'التكلفة '+dMoney(cost)+' • ':'مجاني • ')+(wait>0?'متاح بعد '+wait+' أسبوع':'متاح الآن')+'</small></button>'}).join('')+'</div>'+
   '<div class="proGrid"><div class="proCard"><h3>👑 إرثك: '+lg.tier+'</h3><p class="proMuted">نقاط الإرث '+lg.score.toLocaleString('en-US')+' • '+lg.apps+' مباراة • '+lg.goals+' هدف • '+lg.assists+' صناعة • '+lg.awards+' جائزة • '+lg.traits+' سمة</p>'+dBar(lg.progress)+
   '<p class="proMuted">'+(lg.next?'اللقب القادم: '+lg.next.name+' عند '+lg.next.at.toLocaleString('en-US')+' نقطة ('+lg.progress+'%)':'وصلت أعلى لقب في التاريخ 🏆')+'</p></div>'+
   '<div class="proCard"><h3>🏅 توقعات الجوائز</h3><p class="proMuted">سباق الهدافين: #'+ao2.racePos+' • فرصة اللقب '+ao2.topScorerChance+'%<br>جائزة الشهر: '+ao2.monthlyChance+'% • متوسط تقييمك '+ao2.avgRating+'<br>'+ao2.verdict+'</p>'+dBar(ao2.topScorerChance,'linear-gradient(90deg,#ffd23f,#ff9d2e)')+'</div>'+
   '<div class="proCard"><h3>📑 موقفك التعاقدي</h3><p class="proMuted">قوة تفاوضية '+co2.leverage+'% • قيمة سوقية تقديرية '+dMoney(co2.marketWage)+' أسبوعياً<br>متبقي '+co2.yearsLeft+' موسم • خطر الانتهاء: '+co2.expiryRisk+'<br>'+co2.advice+'</p>'+dBar(co2.leverage)+
   '<button class="proBtn" data-dplan="contract">فتح ملف العقد</button></div>'+
   '<div class="proCard"><h3>🎙️ مؤتمر صحفي كامل</h3><p class="proMuted">أسئلة مولّدة من حالتك الحالية: فورمة، إصابة، عقد، سباق هدافين، والخصم القادم — بشخصيتك ويديك في المنظور الأول.</p>'+
   '<button class="proBtn" id="depthFullPress">ابدأ المؤتمر الصحفي 🎙️</button></div></div>';
 }
 else if(view==='awards'){
  var race=snap.race;
  body+='<div class="proCard"><h3>🏅 جوائزك</h3>'+
   (D.awards.length?D.awards.map(function(a){return '<div class="proPlayer"><b>'+a.icon+' '+phoneEsc(a.title)+'</b><br><small class="proMuted">موسم '+a.season+' • '+phoneEsc(a.detail||'')+'</small></div>'}).join(''):'<p class="proMuted">جوائز شهرية كل 4 جولات وموسمية نهاية الموسم — أداؤك يقرر.</p>')+'</div>'+
   '<div class="proCard"><h3>👟 سباق الهدافين والمنافسون</h3>'+race.map(function(r){
    return '<div class="proPlayer" style="'+(r.mine?'border-color:#ffd23f':'')+'"><b>'+r.pos+'. '+phoneEsc(r.name)+(r.mine?' (أنت)':'')+'</b><br><small class="proMuted">'+phoneEsc(r.club)+' • '+r.goals+' أهداف • '+r.assists+' صناعة • تقييم '+r.rating+' • فورمة '+r.form+'%</small></div>'}).join('')+'</div>';
 }
 else if(view==='table'){
  body+='<div class="proCard"><h3>📊 جدول الدوري</h3><div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px;text-align:center">'+
   '<tr class="proMuted"><th>#</th><th style="text-align:right">النادي</th><th>لعب</th><th>نقاط</th><th>له</th><th>عليه</th><th>+/-</th><th>المنطقة</th></tr>'+
   snap.table.map(function(r){
    var zoneColor=r.zone==='بطل'?'#ffd23f':r.zone==='قاري'?'#46eaff':r.zone==='هبوط'?'#ff5d6c':r.zone==='خطر'?'#ff9d2e':'#9baed5';
    return '<tr style="'+(r.mine?'background:rgba(255,210,63,.14);font-weight:900':'')+'"><td>'+r.pos+'</td><td style="text-align:right">'+phoneEsc(r.name)+'</td><td>'+r.pl+'</td><td><b>'+r.pts+'</b></td><td>'+r.gf+'</td><td>'+r.ga+'</td><td>'+(r.gd>0?'+':'')+r.gd+'</td><td style="color:'+zoneColor+'">'+r.zone+'</td></tr>'}).join('')+
   '</table></div><p class="proMuted">الفارق عن المتصدر لفريقك: '+(snap.table.find(function(x){return x.mine})||{}).gapLeader+' نقطة</p></div>'+
   '<div class="proCard"><h3>📅 جدول مبارياتك</h3>'+snap.fixtures.map(function(f){
    return '<div style="display:flex;justify-content:space-between;margin:6px 0;'+(f.status==='next'?'color:#ffd23f;font-weight:900':'')+'"><span>ج'+f.round+' • '+phoneEsc(f.label)+(f.status==='next'?' ⏭ القادمة':'')+'</span><b>'+(f.score?f.score.join(' - '):'قوة الخصم '+f.oppStr)+'</b></div>'}).join('')+'</div>';
 }
 var d=layer(base('🎯 عمق المسيرة — '+phoneEsc(ctx.name||'لاعب'),body));
 d.querySelector('#proBack').onclick=function(){close();if(typeof render==='function')render()};
 d.querySelectorAll('[data-dtab]').forEach(function(b){b.onclick=function(){openDepth(b.dataset.dtab)}});
 d.querySelectorAll('[data-dplan]').forEach(function(b){b.onclick=function(){openDepth(b.dataset.dplan)}});
 var fp=d.querySelector('#depthFullPress');if(fp)fp.onclick=function(){
   /* v17: المؤتمر الكامل مرة واحدة في الأسبوع — الزر كان قابلًا
      للتكرار بلا حد فيزرع XP/شهرة/متابعين كل ضغطة */
   var pressGateKey=(typeof window!=='undefined'&&window.CAREER_TRUTH)
     ?CAREER_TRUTH.pressKey(ctx,'full'):('s'+dNum(ctx.season,1)+':w'+dNum(ctx.week,0)+':full');
   if(typeof window!=='undefined'&&window.CAREER_TRUTH&&CAREER_TRUTH.pressClaimed(ctx,pressGateKey)){
     toast('🎙️ عملت مؤتمر الأسبوع ده خلاص — المؤتمر الجاي بعد الماتش الجاي');return;
   }
   var qs=dPressPack(ctx,D);
   /* v16: مشهد كامل دائمًا (3+ أسئلة)؛ أي فشل في مشهد cp11 يقع على
      مشهد خفيف بأسئلة/إجابات/تأثير بدل زر ميت، والتأثير يُطبق مرة
      واحدة على S وعمق المسيرة معًا عبر onTotals. */
   var totalsApplied=false;
   var applyTotals=function(tot,claimHere){
     if(totalsApplied)return;totalsApplied=true;
     tot=tot||{};
     if(window.CAREER_TRUTH){
       /* cp11 حجز المفتاح قبل onTotals؛ المشهد الخفيف يحجز هنا */
       var applied=claimHere?CAREER_TRUTH.applyPressTotals(ctx,tot,pressGateKey):true;
       if(!applied){toast('🎙️ المؤتمر ده اتحسب خلاص — مفيش زيادة مكررة');return;}
     }
     else{ctx.xp=Math.max(0,dNum(ctx.xp,0)+dNum(tot.xp,0));
       ctx.morale=dCl(dNum(ctx.morale,60)+dNum(tot.morale,0),0,100);
       ctx.fanTrust=dCl(dNum(ctx.fanTrust,50)+dNum(tot.fans,0),0,100);}
     D.pressRep=dCl(D.pressRep+dNum(tot.media,0),0,100);
     D.boardTrust=dCl(D.boardTrust+dNum(tot.board,0),0,100);
     if(dNum(tot.morale,0)>0)D.chemistry=dCl(D.chemistry+2,0,100);
     D.totals.pressAnswered++;
     dWeeklyProgress(ctx,D,'press',1,[]);
     dNews(D,'🎙️','مؤتمر صحفي كامل','تصريحاتك وصلت للجمهور وغرفة الملابس والإدارة.','press');
     dPersist(ctx);
     try{if(window.EL6Career)EL6Career.save()}catch(e){}
   };
   var lightScene=function(){
     var idx=0,tot={xp:0,media:0,fans:0,board:0,morale:0};
     var step=function(){
       if(idx>=qs.length){applyTotals(tot,true);toast('انتهى المؤتمر الصحفي 🎙️');openDepth('plan');return;}
       var q=qs[idx];
       var dd=layer(base('🎙️ مؤتمر صحفي — سؤال '+(idx+1)+' من '+qs.length,
         '<div class="proCard"><p class="proMuted">'+phoneEsc(q.who||'صحفي')+'</p><h3>'+phoneEsc(q.q)+'</h3>'+
         q.a.map(function(a,i){return '<button class="proBtn dark" data-pa="'+i+'" style="display:block;width:100%;margin:7px 0;text-align:right">'+phoneEsc(a[0])+'</button>'}).join('')+
         '<p class="proMuted">كل رد يغيّر معنوياتك وشهرتك وثقة الجمهور والإدارة فعليًا.</p></div>'));
       dd.querySelector('#proBack').onclick=function(){if(idx>0)applyTotals(tot,true);openDepth('plan')};
       var answered=false;
       dd.querySelectorAll('[data-pa]').forEach(function(b){b.onclick=function(){
         if(answered)return;answered=true;
         var e=q.a[+b.dataset.pa][1]||{};
         ['xp','media','fans','board','morale'].forEach(function(k){tot[k]+=+(e[k]||0)});
         idx++;step();
       }});
     };
     step();
   };
   close();
   if(typeof window.openPress3D==='function'){
     try{
       window.openPress3D({questions:qs,name:ctx.name,key:pressGateKey,onTotals:applyTotals,
         done:function(){openDepth('plan')}});
       return;
     }catch(e){/* يقع للمشهد الخفيف تحت */}
   }
   lightScene();
 };
 d.querySelectorAll('[data-press]').forEach(function(b){b.onclick=function(){
   var res=dAnswerPress(ctx,+b.dataset.press);toast(res.ok?'نُشر تصريحك وتأثرت المؤشرات 🎙️':res.reason);openDepth('news')}});
 var rn=d.querySelector('#depthReadNews');if(rn)rn.onclick=function(){D.news.forEach(function(n){n.read=true});dPersist(ctx);openDepth('news')};
 var dr=d.querySelector('#depthDemandRaise');if(dr)dr.onclick=function(){
   var res=dDemandRaise(ctx);toast(res.ok?'الإدارة قدمت عرضاً مضاداً 📑':res.reason);openDepth('contract')};
 var ac=d.querySelector('#depthAcceptCounter');if(ac)ac.onclick=function(){
   var res=dRespondCounter(ctx,true);toast(res.ok?'وقّعت عقدك الجديد ✍️':res.reason);openDepth('contract')};
 var rc=d.querySelector('#depthRejectCounter');if(rc)rc.onclick=function(){
   dRespondCounter(ctx,false);toast('رفضت العرض المضاد');openDepth('contract')};
 d.querySelectorAll('[data-rehab]').forEach(function(b){b.onclick=function(){
   var res=dChooseRehab(ctx,b.dataset.rehab);toast(res.ok?'بدأت خطة التأهيل 🏥':res.reason);openDepth('rehab')}});
 d.querySelectorAll('[data-skill]').forEach(function(b){b.onclick=function(){
   var res=dSpendSkill(ctx,b.dataset.skill);toast(res.ok?'طوّرت '+D_ATTR_AR[res.attr]+' إلى '+res.value+' 📈':res.reason);openDepth('develop')}});
 d.querySelectorAll('[data-focus]').forEach(function(b){b.onclick=function(){
   dSetFocus(ctx,b.dataset.focus);toast('تركيزك التدريبي: '+D_ATTR_AR[b.dataset.focus]);openDepth('develop')}});
 d.querySelectorAll('[data-fan]').forEach(function(b){b.onclick=function(){
   var res=dFanAction(ctx,b.dataset.fan);toast(res.ok?'ثقة الجماهير +'+res.fanGain+' ❤️':res.reason);openDepth('plan')}});
 var cy=d.querySelector('#depthCaptainYes');if(cy)cy.onclick=function(){dRespondCaptain(ctx,true);toast('أنت كابتن الفريق ©️');openDepth('plan')};
 var cn=d.querySelector('#depthCaptainNo');if(cn)cn.onclick=function(){dRespondCaptain(ctx,false);toast('اعتذرت عن الشارة');openDepth('plan')};
 var so=d.querySelector('#depthSponsorOffers');if(so)so.onclick=function(){
   var res=dSponsorOffers(ctx);toast(res.ok?'وصلتك عروض رعاية 🤝':res.reason);openDepth('contract')};
 d.querySelectorAll('[data-sponsor]').forEach(function(b){b.onclick=function(){
   var res=dAcceptSponsor(ctx,+b.dataset.sponsor);toast(res.ok?'وقّعت عقد الرعاية ✍️':res.reason);openDepth('contract')}});
 var es=d.querySelector('#depthEndSponsor');if(es)es.onclick=function(){
   var res=dTerminateSponsor(ctx);toast(res.ok?'أنهيت الرعاية':'لا راعٍ نشط');openDepth('contract')};
 var ag=d.querySelector('#depthAgentScout');if(ag)ag.onclick=function(){
   var res=dAgentScout(ctx);toast(res.ok?(res.interests.length?'أندية تراقبك 📞':'لا اهتمام جدي بعد'):res.reason);openDepth('contract')};
 d.querySelectorAll('[data-interest]').forEach(function(b){b.onclick=function(){
   var res=dSetTransferRequest(ctx,true,b.dataset.interest===''?null:+b.dataset.interest);
   toast(res.ok?'أبديت رغبتك في الانتقال 🧳':res.reason);openDepth('contract')}});
 var wt=d.querySelector('#depthWithdrawTransfer');if(wt)wt.onclick=function(){
   dSetTransferRequest(ctx,false);toast('أعلنت بقاءك 🏠');openDepth('contract')};
 d.querySelectorAll('[data-load]').forEach(function(b){b.onclick=function(){
   var res=dSetLoad(ctx,b.dataset.load);toast(res.ok?'خطة الحمل: '+D_LOAD[res.load].n:res.reason);openDepth('rehab')}});
 var cf=d.querySelector('#depthClearFocus');if(cf)cf.onclick=function(){dSetFocus(ctx,null);openDepth('develop')};
}
var CAREER_DEPTH={version:DEPTH_V,ensure:dEnsure,migrate:dMigrate,newSeason:dNewSeason,
 onMatch:dOnMatch,onWeek:dOnWeek,onSeasonEnd:dOnSeasonEnd,onTraining:dOnTraining,
 modifiers:dModifiers,snapshot:dSnapshot,objectives:function(ctx){return dSnapshot(ctx).objectives},
 table:dTable,fixtures:dFixtures,scout:function(ctx){return dScout(ctx,dEnsure(ctx))},
 race:function(ctx){return dRace(ctx,dEnsure(ctx))},
 answerPress:dAnswerPress,demandRaise:dDemandRaise,respondCounter:dRespondCounter,
 chooseRehab:dChooseRehab,spendSkill:dSpendSkill,setFocus:dSetFocus,open:openDepth,
 weeklyPlan:function(ctx){return dWeeklyPlan(ctx)},legacy:function(ctx){return dLegacy(ctx)},
 pressPack:function(ctx){return dPressPack(ctx)},awardOutlook:function(ctx){return dAwardOutlook(ctx)},
 contractOutlook:function(ctx){return dContractOutlook(ctx)},
 weeklyChallenges:function(ctx){return dEnsureWeekly(ctx,dEnsure(ctx)).challenges},
 sponsorOffers:dSponsorOffers,acceptSponsor:dAcceptSponsor,terminateSponsor:dTerminateSponsor,
 agentScout:dAgentScout,setTransferRequest:dSetTransferRequest,transferState:dTransferState,
 fanAction:dFanAction,fanActions:D_FAN,setLoad:dSetLoad,loadPlans:D_LOAD,
 respondCaptain:dRespondCaptain,applyLife:dApplyLife,
 serialize:function(ctx){return JSON.stringify(dEnsure(ctx))},
 restore:function(ctx,json){try{ctx.depth=JSON.parse(json)}catch(e){ctx.depth=null}return dMigrate(ctx)},
 _test:{fresh:dFresh,rng:dRng,traits:D_TRAITS,rehab:D_REHAB,injuryRisk:dInjuryRisk}};
if(typeof window!=='undefined')window.CAREER_DEPTH=CAREER_DEPTH;

function install(){
 css();
 // Main screen: make Player Career prominent and expose the upgraded phone.
 if(window.homeScreen&&!window.homeScreen.__careerProWrapped){
  var oldHome=window.homeScreen;
  var home=function(){oldHome.apply(this,arguments);
   var playerTile=Q('#t2');if(playerTile){playerTile.innerHTML='<span>⚽</span><b>مهنة لاعب</b><small>ابدأ رحلتك من الأكاديمية إلى النجومية</small>';playerTile.style.border='1px solid #ffe98a';playerTile.style.background='linear-gradient(135deg,#1b3d2c,#122a20)';playerTile.onclick=function(){if(typeof openCareer==='function')openCareer();else if(typeof render==='function')render()}}
   var grid=Q('#app .grid2');if(grid&&!Q('#playerPhoneTile')){var a=document.createElement('div');a.className='tile';a.id='playerPhoneTile';a.innerHTML='<span>📱</span><b>هاتف اللاعب</b><small>رسائل • وكيل • النادي • المواعيد</small>';a.onclick=()=>playerPhone('home');grid.appendChild(a)}
   var side=Q('.mn .gr > div:nth-child(2)');if(side&&!Q('#managerMenuEntry')){var m=document.createElement('div');m.className='li';m.id='managerMenuEntry';m.innerHTML='<i>🧠</i><div><b>مهنة المدرب</b><small>إدارة النادي • التشكيل • التكتيك والانتقالات</small></div>';m.onclick=openManager;side.appendChild(m)}
  };
  home.__careerProWrapped=true;window.homeScreen=home;
 }
 if(window.rHub&&!window.rHub.__phoneWrapped){
  var oldHub=window.rHub;
  var hub=function(){oldHub.apply(this,arguments);var hero=Q('#app .card.hero');if(hero&&!Q('#careerPhoneShortcut')){var b=document.createElement('button');b.className='btn alt';b.id='careerPhoneShortcut';b.textContent='📱 افتح هاتف اللاعب';b.style.margin='8px 0';b.onclick=()=>playerPhone('home');hero.insertAdjacentElement('afterend',b);if(!Q('#careerDepthShortcut')){var db=document.createElement('button');db.className='btn';db.id='careerDepthShortcut';db.textContent='🎯 عمق المسيرة: أهداف • كيمياء • عقد • صحافة';db.style.margin='8px 0';db.onclick=function(){openDepth('overview')};b.insertAdjacentElement('afterend',db)}}};
  hub.__phoneWrapped=true;window.rHub=hub;
 }
 // Cinematic match entrance and post-match presentation.
 if(window.startLive&&!window.startLive.__cinematicWrapped){
  var oldStart=window.startLive;
  var start=function(cfg,cb){if(cfg&&cfg.drill)return oldStart.call(this,cfg,cb);
   var played=false,begin=function(){if(played)return;played=true;var o=Q('#matchCine');if(o)o.remove();oldStart.call(this,cfg,function(result){showResultCine(cfg,result,function(){if(typeof cb==='function')cb(result)})})}.bind(this);
   matchIntro(cfg,begin);
  };
  start.__cinematicWrapped=true;window.startLive=start;
 }
 watchGoalMoments();
 hookTransfer()
}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install()}
window.FootballCareerPro={openManager:openManager,openPhone:openPhone,openMarket:openMarket,openPlayerPhone:playerPhone,openDepth:openDepth,depth:CAREER_DEPTH,formations:F};
})();