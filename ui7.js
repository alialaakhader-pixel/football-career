/* ui7: 3D negotiation room. CC0 room asset, original dialogue. Optional save fields only. */
(function(){
const css=document.createElement('style');css.textContent=`
#ng7{--fc-ball:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%201200%20700%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23071633%27%2F%3E%3Cstop%20offset%3D%27.55%27%20stop-color%3D%27%230b2a4a%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%27g%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23ffffff%27%20stop-opacity%3D%27.95%27%2F%3E%3Cstop%20offset%3D%27.35%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%27.45%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%270%27%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%27p%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%231b8244%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3Cpattern%20id%3D%27c%27%20width%3D%2716%27%20height%3D%2712%27%20patternUnits%3D%27userSpaceOnUse%27%3E%3Ccircle%20cx%3D%274%27%20cy%3D%274%27%20r%3D%272.6%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.55%27%2F%3E%3Ccircle%20cx%3D%2712%27%20cy%3D%279%27%20r%3D%272.6%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.5%27%2F%3E%3C%2Fpattern%3E%3C%2Fdefs%3E%3Crect%20width%3D%271200%27%20height%3D%27700%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cpolygon%20points%3D%27110%2C105%20430%2C360%2040%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Cpolygon%20points%3D%271090%2C105%201160%2C360%20770%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%3E%3Crect%20x%3D%2772%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%271052%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Ccircle%20cx%3D%2792%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27128%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271072%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271108%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3C%2Fg%3E%3Crect%20x%3D%270%27%20y%3D%27168%27%20width%3D%271200%27%20height%3D%27168%27%20fill%3D%27%230b1e3f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27178%27%20width%3D%271200%27%20height%3D%27142%27%20fill%3D%27url%28%23c%29%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27164%27%20width%3D%271200%27%20height%3D%278%27%20fill%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27322%27%20width%3D%271200%27%20height%3D%2718%27%20fill%3D%27%230e5c36%27%2F%3E%3Crect%20x%3D%27150%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.85%27%2F%3E%3Crect%20x%3D%27810%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.85%27%2F%3E%3Cpolygon%20points%3D%270%2C700%20190%2C340%201010%2C340%201200%2C700%27%20fill%3D%27url%28%23p%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%3E%3Cpolygon%20points%3D%27190%2C340%20330%2C340%20250%2C700%200%2C700%27%2F%3E%3Cpolygon%20points%3D%27470%2C340%20610%2C340%20610%2C700%20430%2C700%27%2F%3E%3Cpolygon%20points%3D%27750%2C340%20890%2C340%20970%2C700%20790%2C700%27%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%27none%27%20stroke%3D%27%23ffffff%27%20stroke-opacity%3D%27.55%27%20stroke-width%3D%274%27%3E%3Cpolygon%20points%3D%2770%2C682%20225%2C362%20975%2C362%201130%2C682%27%2F%3E%3Cline%20x1%3D%27600%27%20y1%3D%27362%27%20x2%3D%27600%27%20y2%3D%27682%27%2F%3E%3Cellipse%20cx%3D%27600%27%20cy%3D%27520%27%20rx%3D%27150%27%20ry%3D%2752%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%281010%2C548%29%27%3E%3Cellipse%20cx%3D%270%27%20cy%3D%2786%27%20rx%3D%2786%27%20ry%3D%2716%27%20fill%3D%27%2304140b%27%20opacity%3D%27.45%27%2F%3E%3Ccircle%20r%3D%2778%27%20fill%3D%27%23ffffff%27%2F%3E%3Cpath%20d%3D%27M0-30%2029-9%2018%2025%20-18%2025%20-29-9Z%27%20fill%3D%27%23071633%27%2F%3E%3Cpath%20d%3D%27M0-78%2014-48%20-14-48Z%20M74-24%2040-6%2029-9%2046-34Z%20M46%2063%2018%2025%2034%208%2066%2030Z%20M-46%2063%20-66%2030%20-34%208%20-18%2025Z%20M-74-24%20-46-34%20-29-9%20-40-6Z%27%20fill%3D%27%2314532d%27%2F%3E%3Ccircle%20r%3D%2778%27%20fill%3D%27none%27%20stroke%3D%27%23ffd23f%27%20stroke-width%3D%275%27%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E");position:fixed;inset:0;z-index:100100;background:linear-gradient(180deg,#071633,#04140b);color:#fff;direction:rtl;font-family:inherit}
#ng7 canvas{display:block;width:100%;height:100%}
#ng7 .cv7{position:absolute;inset:0;animation:fade7 .25s ease both}
#ng7 .vig7{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,#0000 45%,#0009 100%)}
@keyframes fade7{from{opacity:.35}to{opacity:1}} /* v18: never fully invisible */
#ng7 .fl7{position:absolute;inset:0;background:#fff;pointer-events:none;animation:fl7 .55s ease-out both}
@keyframes fl7{0%{opacity:.9}100%{opacity:0}}
#ng7 .ov7{position:absolute;inset:0;pointer-events:none}
#ng7 .ov7>*{pointer-events:auto}
#ng7 .bar7{position:absolute;top:0;left:0;right:0;display:flex;flex-wrap:wrap;gap:6px;justify-content:space-between;align-items:center;padding:10px 14px;background:linear-gradient(rgba(7,22,51,.88),rgba(7,22,51,0));font-size:13px}
#ng7 .dlg7{position:absolute;left:0;right:0;bottom:0;max-height:calc(100dvh - 64px);overflow-y:auto;overscroll-behavior:contain;padding:14px 16px calc(18px + env(safe-area-inset-bottom));background:linear-gradient(rgba(7,22,51,0),rgba(4,20,11,.94) 42%)}
#ng7 .who7{font-size:12px;color:#9fe0b4;margin-bottom:6px}
#ng7 .say7{font-size:16px;line-height:1.6;margin-bottom:10px;max-width:900px;overflow-wrap:break-word}
#ng7 .opt7{display:flex;flex-wrap:wrap;gap:8px}
#ng7 .o7{background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border:1px solid rgba(255,210,63,.4);color:#fff;border-radius:12px;padding:10px 13px;min-height:44px;font-size:13px;line-height:1.45;cursor:pointer;font-family:inherit;text-align:right;max-width:min(420px,100%);overflow-wrap:break-word}
#ng7 .o7:hover{background:linear-gradient(145deg,#12315e,#0e5c36);border-color:#ffd23f}
#ng7 .o7 b{color:#ffd23f;font-weight:800}
#ng7 .skip7{background:rgba(7,22,51,.72);border:1px solid #ffffff33;color:#fff;border-radius:10px;padding:10px 16px;min-height:44px;font-size:12px;cursor:pointer;font-family:inherit}
#ng7 .ld7{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,rgba(7,22,51,.45),rgba(4,20,11,.92));font-size:16px;font-weight:800;color:#fff;text-shadow:0 2px 10px #000}
#ng7 .end7{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;background:linear-gradient(180deg,rgba(7,22,51,.35),rgba(4,20,11,.94) 72%);gap:12px;text-align:center;padding:20px;overflow-y:auto;overscroll-behavior:contain}
#ng7 .end7 b{font-size:26px;color:#ffd23f}
@keyframes dr7{to{stroke-dashoffset:0}}
#ng7 .sg7w{width:min(72vw,340px);margin:2px auto}
#ng7 .end7>*{margin-top:auto}#ng7 .end7>*:last-child{margin-bottom:auto}
#ng7 button:focus-visible{outline:3px solid #19e3ff;outline-offset:2px}
@media (prefers-reduced-motion:reduce){#ng7 .cv7,#ng7 .fl7{animation:none}}
`;
document.head.appendChild(css);
function esc(s){return String(s==null?'':s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))}
function dom(){try{return PERS?PERS.top():'conf'}catch(e){return 'conf'}}
function rounds(club,wage,sign){
 const R=[];
 const money=n=>{const v=Math.round(wage*n);try{if(typeof fmtMoney==='function')return fmtMoney(v)}catch(e){}return '$'+v.toLocaleString('en-US')};
 if(sign){
  R.push({who:'مدير النادي',say:'أهلاً بيك في '+club+'. أول عقد ليك معانا. الرقم اللي في إيدنا '+money(1.00)+' في الأسبوع، وبنشوف إنك تستاهل أكتر لو أثبتت نفسك. قول عايز كام.',
   opts:[
    {t:'أنا واثق في نفسي. عايز أعلى من كده: '+money(1.26)+' في الأسبوع',k:'conf',wage:1.26,rel:-1,xp:12,rep:2,drift:'press_good'},
    {t:'الحمد لله على أي حاجة، المهم ألعب. '+money(1.00)+' كفاية',k:'hum',wage:1.00,rel:2,xp:8,rep:0,drift:'praise'},
    {t:'قبل أي رقم، عايز أعرف خطة الفريق معايا. وبعدين نتكلم في '+money(1.12),k:'lead',wage:1.12,rel:1,xp:10,rep:1,drift:'praise'}
   ]});
  R.push({who:'الوكيل',say:'أنا وكيلك في أول عقد ليك، وده أهم توقيع في حياتك. النادي عايز يوقّعك بأقل رقم. نضغط مع بعض ولا نمشي هادي؟',
   opts:[
    {t:'اضغط. أنا مش محتاج حد يشفق عليّ: '+money(1.20)+' في الأسبوع',k:'conf',wage:1.20,rel:-2,xp:14,rep:2,drift:'press_bad'},
    {t:'خليها هادية، أنا مش عايز مشاكل قبل أول ماتش. '+money(1.08)+' مقبول',k:'calm',wage:1.08,rel:2,xp:9,rep:0,drift:'praise'},
    {t:'اتكلم بصراحة، الجمهور يستاهل يعرف إني جاي ألعب: '+money(1.14)+' في الأسبوع',k:'media',wage:1.14,rel:-1,xp:11,rep:3,drift:'press_good'}
   ]});
  R.push({who:'مدير النادي',say:'آخر حاجة قبل ما نمضي: مدة العقد. سنتين، ولا تلاتة، ولا نحط شرط جزائي يسمح لك تمشي في أي وقت؟',
   opts:[
    {t:'سنتين وخلاص، أنا عايز أكون حر: '+money(1.16)+' في الأسبوع',k:'amb',wage:1.16,years:2,rel:0,xp:10,rep:1,drift:'press_good'},
    {t:'تلاتة، أنا مبسوط إني هنا: '+money(1.06)+' في الأسبوع',k:'hum',wage:1.06,years:3,rel:2,xp:9,rep:0,drift:'praise'},
    {t:'تلاتة بشرط جزائي، وخلّوا الباب مفتوح: '+money(1.13)+' في الأسبوع',k:'lead',wage:1.13,years:3,release:true,rel:1,xp:12,rep:1,drift:'praise'}
   ]});
  return R;
 }
 R.push({who:'مدير النادي',say:'عقدك مع '+club+' خلص خلاص. آخر رقم عندنا '+money(1.06)+' في الأسبوع. قول عايز كام.',
  opts:[
   {t:'أنا واثق في نفسي. عايز أعلى من كده: '+money(1.28)+' في الأسبوع',k:'conf',wage:1.28,rel:-1,xp:12,rep:2,drift:'press_good'},
   {t:'الحمد لله على أي حاجة، المهم ألعب. '+money(1.06)+' كفاية',k:'hum',wage:1.06,rel:2,xp:8,rep:0,drift:'praise'},
   {t:'قبل أي رقم، عايز أعرف خطة الفريق للموسم الجاي. وبعدين نتكلم في '+money(1.14),k:'lead',wage:1.14,rel:1,xp:10,rep:1,drift:'praise'}
  ]});
 R.push({who:'الوكيل',say:'الرقم اللي عرضه النادي أقل من قيمتك في السوق. أضغط معاك، ولا نمشي بهدوء؟',
  opts:[
   {t:'اضغط. أنا مش محتاج حد يشفق عليّ: '+money(1.22)+' في الأسبوع',k:'conf',wage:1.22,rel:-2,xp:14,rep:2,drift:'press_bad'},
   {t:'خليها هادية، أنا مش عايز مشاكل. '+money(1.10)+' مقبول',k:'calm',wage:1.10,rel:2,xp:9,rep:0,drift:'praise'},
   {t:'اتكلم بصراحة، الجمهور يستاهل يعرف: '+money(1.16)+' في الأسبوع',k:'media',wage:1.16,rel:-1,xp:11,rep:3,drift:'press_good'}
  ]});
 R.push({who:'مدير النادي',say:'آخر حاجة: مدة العقد. سنتين، ولا تلاتة، ولا نحط شرط جزائي يسمح لك تمشي في أي وقت؟',
  opts:[
   {t:'سنتين وخلاص، أنا عايز أكون حر: '+money(1.18)+' في الأسبوع',k:'amb',wage:1.18,years:2,rel:0,xp:10,rep:1,drift:'press_good'},
   {t:'تلاتة، أنا مبسوط هنا: '+money(1.08)+' في الأسبوع',k:'hum',wage:1.08,years:3,rel:2,xp:9,rep:0,drift:'praise'},
   {t:'تلاتة بشرط جزائي، وخلّوا الباب مفتوح: '+money(1.15)+' في الأسبوع',k:'lead',wage:1.15,years:3,release:true,rel:1,xp:12,rep:1,drift:'praise'}
  ]});
 return R;
}
function start(opts){
 const SIGN=!!(opts&&opts.mode==='sign');
 if(window.__ng7busy){if(SIGN)try{opts.done&&opts.done(opts.wage||200)}catch(e){}return}
 if(!SIGN&&(typeof S==='undefined'||!S))return;
 /* v10: the hub card allowed unlimited renegotiation — wage x1.84 per visit,
    xp/fame farmed. One negotiation per season. */
 if(!SIGN&&S.__negoSeason!=null&&S.__negoSeason===S.season){
   try{if(typeof toast==='function')toast('تفاوضت على عقدك هذا الموسم بالفعل — العقد الجديد الموسم الجاي')}catch(e){}
   return}
 window.__ng7busy=true;
 const club=(SIGN?opts.club:(typeof myClub==='function'?myClub().name:'النادي'))||'النادي';
 /* v11: a corrupt wage ("abc") flowed into rounds() as NaN money and was saved back as NaN */
 const _bw=+(SIGN?opts.wage:S.wage);const baseWage=Number.isFinite(_bw)&&_bw>0?_bw:(SIGN?200:500);
 const R=rounds(club,baseWage,SIGN);
 document.querySelectorAll('.scn,.ptScene,#pm5').forEach(e=>e.remove());
 const root=document.createElement('div');root.id='ng7';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','غرفة التفاوض');
 root.innerHTML='<div class="cv7"></div><div class="vig7"></div><div class="ov7"></div><div class="ld7" style="inset:auto;top:54px;left:12px;right:12px;padding:8px 12px;border-radius:12px;gap:10px;font-size:13px;pointer-events:none"><span id="ld7txt">غرفة التفاوض الخفيفة شغالة — تفاوض دلوقتي على طول 🎙️</span><button class="skip7" id="ld73d" style="pointer-events:auto;min-height:44px;padding:10px 14px">تشغيل الغرفة ثلاثية الأبعاد</button><button class="skip7" id="sk7ld" style="pointer-events:auto;min-height:44px;padding:10px 14px">إخفاء</button></div>';
 document.body.appendChild(root);
 let renderer,scene,cam,raf,shot=0,shotT=0,shots=null,idx=0,signCam=null,onResize=null,closed=false,finished=false;const heads=[]; /* v11: shotT/shots hoisted — ui() read them out of scope (always threw, camera never synced to the round) */
 /* v9: release the WebGL context on every exit (skip / sign / done / error).
    The old exits only removed the DOM node, leaking a context per visit.
    Cached template assets are shared and not disposed; forceContextLoss
    frees this renderer's GPU side. */
 let _closedOnce=false;
 const _esc=e=>{if(e.key==='Escape'){closeScene();if(SIGN)try{opts.done&&opts.done(baseWage)}catch(x){}}};
 document.addEventListener('keydown',_esc);
 const closeScene=()=>{if(_closedOnce)return;_closedOnce=true;closed=true;window.__ng7busy=false;try{clearTimeout(_loadTo)}catch(e){}
  ['__sigDbg','__sigFull','__ngSignBeat','__ngRoom','__ngPlayer','__signWide','__ng7Shot','__ngCam'].forEach(k=>{try{delete window[k]}catch(e){window[k]=null}}); /* v11: __ngPlayer retained the whole cloned rig after close */
  try{if(raf)cancelAnimationFrame(raf)}catch(e){}
  try{if(onResize)removeEventListener('resize',onResize)}catch(e){}try{document.removeEventListener('keydown',_esc)}catch(e){}
  try{if(renderer){renderer.dispose();renderer.forceContextLoss();renderer=null}}catch(e){}
  root.remove()};
 let sigTex=null,sigSrc=null,sigProg=0,sigOn=false,sigCache=null;
 try{const _sk=root.querySelector('#sk7ld');if(_sk)_sk.onclick=()=>{const d=root.querySelector('.ld7');if(d)d.remove()}}catch(e){} /* v15: إخفاء الشريط لا يغلق التفاوض */
 const total={wage:1,wageAmt:baseWage,years:null,release:false,rel:0,xp:0,rep:0};
 /* v14-career: الأصول 12MB+ وكانت الصفحة تتجمد دقايق قبل أي حوار. الحوار
    يظهر فورًا، والـ3D ييجي وراه لو وصل؛ التأخير/الفشل = وضع خفيف مش إغلاق. */
 /* v15: الجذر — الحوار كان يظهر فورًا لكن تحميل/فك ضغط الغرفة+البدلة
    (12MB+) على الخيط الرئيسي كان يجمد التبويب أثناء التفاوض، ومهلة
    السباق لا توقف فك الضغط الجاري. الآن: على اللمس/الضعيف وضع خفيف
    افتراضي بلا أي تحميل ثقيل والـ3D بزر صريح؛ سطح المكتب يبدأ بعد
    خمول قصير وبمهلة صارمة، والوصول بعد الإنهاء/المهلة لا يبني مشهدًا. */
 let _loadTo=0,_3dStarted=false;
 function start3D(){
  if(_3dStarted||closed||finished)return;_3dStarted=true;
  const _t=root.querySelector('#ld7txt');if(_t)_t.textContent='جاري تجهيز الغرفة ثلاثية الأبعاد… كمّل التفاوض عادي';
  const _b=root.querySelector('#ld73d');if(_b)_b.remove();
  _loadTo=setTimeout(()=>{if(closed)return;const t=root.querySelector('#ld7txt');
   if(t)t.textContent='الغرفة الخفيفة شغالة — كمّل التفاوض من غير انتظار 🎙️'},7000);
  const _imports=Promise.all([
   import('three'),
   import('three/addons/loaders/GLTFLoader.js'),
   import('three/addons/libs/meshopt_decoder.module.js'),
   import('three/addons/loaders/KTX2Loader.js'),
   import('three/addons/utils/SkeletonUtils.js')
  ]);
  const _gated=(window.CAREER_TRUTH&&CAREER_TRUTH.withDeadline)?CAREER_TRUTH.withDeadline(_imports,6000):_imports;
  _gated.then(async ([THREE,G,MK,KX,SU])=>{
  if(closed||finished)return; /* انتهى التفاوض قبل الـ3D: لا بناء ولا حلقة رندر خلف شاشة التوقيع */
  renderer=new THREE.WebGLRenderer({antialias:!(window.matchMedia&&matchMedia('(pointer:coarse)').matches)});
  const VS=(window.__viewSize?window.__viewSize():{w:innerWidth,h:innerHeight});renderer.setPixelRatio(Math.min((window.matchMedia&&matchMedia('(pointer:coarse)').matches)?1.15:1.75,(devicePixelRatio||1)*((window.ST&&ST.res)||1)));renderer.setSize(VS.w,VS.h);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=!(window.matchMedia&&matchMedia('(pointer:coarse)').matches); /* v14-career: ظلال 1024 على التابلت كانت بتجمد أول فريم */
  root.querySelector('.cv7').appendChild(renderer.domElement);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x071633);
  cam=new THREE.PerspectiveCamera(46,VS.w/VS.h,.05,120);
  scene.add(new THREE.HemisphereLight(0xffe8cc,0x3a342c,1.35));
  {const cv=document.createElement('canvas');cv.width=512;cv.height=256;const x=cv.getContext('2d');
   const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#0b1730');g.addColorStop(.55,'#0b2a4a');g.addColorStop(.8,'#14532d');g.addColorStop(1,'#2a2620');
   x.fillStyle=g;x.fillRect(0,0,512,256);
   let rr=7;const rnd=()=>{rr=(rr*1103515245+12345)%2147483648;return rr/2147483648};
   for(let i=0;i<90;i++){const bx=rnd()*512,by=90+rnd()*140,w=3+rnd()*10,h=6+rnd()*40;x.fillStyle='rgba(20,26,40,.85)';x.fillRect(bx,by,w,h);
    for(let k=0;k<5;k++){if(rnd()<.6){x.fillStyle='rgba(255,214,150,'+(.25+rnd()*.5)+')';x.fillRect(bx+1+rnd()*(w-2),by+2+rnd()*(h-4),1.5,1.5)}}}
   const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
   const bd=new THREE.Mesh(new THREE.PlaneGeometry(26,12),new THREE.MeshBasicMaterial({map:tx}));
   bd.position.set(0,4.2,-7.2);scene.add(bd);
   const bd2=bd.clone();bd2.position.set(-8.4,4.2,0);bd2.rotation.y=Math.PI/2;scene.add(bd2);
   const bd3=bd.clone();bd3.position.set(8.4,4.2,0);bd3.rotation.y=-Math.PI/2;scene.add(bd3);}
  /* v10: duplicated backdrop block removed (identical planes z-fought) */
  const key=new THREE.DirectionalLight(0xffd9a8,2.1);key.position.set(2.4,3.4,1.8);key.castShadow=true;const _sh=(window.ST&&ST.q===0)?512:1024;key.shadow.mapSize.set(_sh,_sh);key.shadow.bias=-.0012;scene.add(key);
  const rim=new THREE.DirectionalLight(0x9fc4ff,.55);rim.position.set(-3,2.4,-2.4);scene.add(rim);
  const lamp=new THREE.PointLight(0xffcf9a,18,9,2);lamp.position.set(0,2.55,0);scene.add(lamp);
  const L=new G.GLTFLoader();L.setMeshoptDecoder(MK.MeshoptDecoder);
  L.setKTX2Loader(new KX.KTX2Loader().setTranscoderPath('lib/addons/libs/basis/').detectSupport(renderer));
  if(!window.__roomSuitAssets)window.__roomSuitAssets=(async()=>{const[room,suit]=await Promise.all([
    new Promise((res,rej)=>L.load('assets/rooms/meeting.glb',res,undefined,rej)),
    new Promise((res,rej)=>L.load('assets/chars/suit_real.glb',res,undefined,rej))]);
    return{room,suit}})().catch(e=>{window.__roomSuitAssets=null;throw e});
  const __assets=await Promise.race([window.__roomSuitAssets,
    new Promise((_,rej)=>setTimeout(()=>{window.__roomSuitAssets=null;rej(new Error('assets timeout'))},6000))]); /* v15 */
  if(closed||finished){try{renderer.dispose();renderer.forceContextLoss()}catch(e){}return}
  const room=__assets.room;
  const ro=SU.clone(room.scene);
  try{ro.traverse(n=>{if(n.isMesh&&/chair/i.test(n.name)){n.material=n.material.clone();n.material.map=null;n.material.color.set('#2b3138');n.material.roughness=.9;n.material.needsUpdate=true}})}catch(e){}
  const bb=new THREE.Box3().setFromObject(ro);
  ro.position.y-=bb.min.y;scene.add(ro);
  const size=bb.getSize(new THREE.Vector3());
  const sitters=[];
  try{
   /* v11: removed a dead load — player_lo.gltf + clips.json were fetched and
      parsed on every visit to build an idle clip that was never played on a
      model that was never added to the scene; if either request failed, the
      whole try{} aborted and the room opened with nobody in it. */
   const sg=__assets.suit;
   const sbox=new THREE.Box3().setFromObject(sg.scene);const sh0=sbox.max.y-sbox.min.y||1.8;const sBase=1.80/sh0;
   const SEAT=.455;
   const poseSeat=(root,opt)=>{
    const B={};root.updateMatrixWorld(true);
    root.traverse(n=>{if(n.isBone)B[n.name]=n});
    const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0);
    const rot=(nm,axis,ang)=>{const b=B[nm];if(!b)return;b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,ang))};
    const lean=opt.leanAmt==null?.10:opt.leanAmt;
    // torso: small forward lean from bind pose (keeps the skin clean)
    rot('Spine',X,-lean*.35);rot('Spine01',X,-lean*.35);rot('Spine02',X,-lean*.3);
    // seated legs: thighs forward, knees bent, shins down, feet flat
    rot('LeftUpLeg',X,-1.42);rot('RightUpLeg',X,-1.42);
    rot('LeftLeg',X,1.40);rot('RightLeg',X,1.40);
    rot('LeftFoot',X,-.02);rot('RightFoot',X,-.02);
    const Z=new THREE.Vector3(0,0,1);
    const aZ=opt.armZ==null?.35:opt.armZ, aX=opt.armX==null?.95:opt.armX, faA=opt.faA==null?-.90:opt.faA;
    rot('LeftArm',Z,aZ);rot('RightArm',Z,-aZ);
    rot('LeftArm',X,aX);rot('RightArm',X,aX);
    rot('LeftForeArm',X,faA);rot('RightForeArm',X,faA);
    if(opt.froll){rot('LeftForeArm',Y,opt.froll);rot('RightForeArm',Y,opt.froll)}
    if(!opt.froll){rot('LeftForeArm',Y,.15);rot('RightForeArm',Y,-.15)}
    if(opt.turn){rot('Head',Y,opt.turn);rot('neck',Y,opt.turn*.3)}
    if(opt.headUp){rot('Head',X,-opt.headUp);rot('neck',X,-opt.headUp*.5)}
    root.updateMatrixWorld(true);
    const v=new THREE.Vector3();let hipY=null;
    if(B.Hips){B.Hips.getWorldPosition(v);hipY=v.y}
    const sway=[];
    ['Spine','Spine01','Head'].forEach(k=>{if(B[k])sway.push({b:B[k],q:B[k].quaternion.clone()})});
    return {hipY,sway};
   };
   const sit=(o,opt)=>{
    o.position.y=0;o.updateMatrixWorld(true);
    const r=poseSeat(o,opt);
    o.position.y=SEAT-(r.hipY==null?SEAT:r.hipY)+0.08;   // hips rest on the seat, not 8 cm inside it
    sitters.push({sway:r.sway,ph:opt.ph||0,lean:opt.lean==null?1:opt.lean});
    try{o.updateMatrixWorld(true);const hb=o.getObjectByName('Head')||o.getObjectByName('head');if(hb){const hv=new THREE.Vector3();hb.getWorldPosition(hv);heads.push({obj:o,hv})}}catch(e){}
    return o};
   const mkSuit=(x,z,rot,opt)=>{
    const o=SU.clone(sg.scene);
    o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;
     n.material=n.material.clone();
     if(n.material.color)n.material.color.lerp(new THREE.Color(opt.suit),.5);
     n.material.roughness=.78;n.material.metalness=.04});
    const sc=sBase*opt.h;o.scale.setScalar(sc);
    o.position.set(x,-sbox.min.y*sc+opt.seatY,z);o.rotation.y=rot;
    scene.add(o);
    sit(o,opt);
    return o};
   const mk=(x,z,rot,opt)=>{
    const o=SU.clone(sg.scene);
    o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;
     n.material=n.material.clone();
     if(n.material.color)n.material.color.lerp(new THREE.Color(opt.suit||'#4a5568'),.62);
     n.material.roughness=.82;n.material.metalness=.02});
    const sc=sBase*(opt.h||1.0);o.scale.setScalar(sc);
    o.position.set(x,-sbox.min.y*sc+opt.seatY,z);o.rotation.y=rot;
    scene.add(o);
    sit(o,opt);
    return o};
   const mkLook=(x,z,rot,look,opt)=>{
    const o=SU.clone(sg.scene);
    o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;
     n.material=n.material.clone();
     if(n.material.map&&typeof window.__suitLookTex==='function'){try{const tl=Object.assign({},look,{hair:(+look.style===2?(look.skin||'#c98a63'):(look.hair||'#2a1a10'))});n.material.map=window.__suitLookTex(THREE,n.material.map,tl)}catch(e){}}
     n.material.roughness=.78;n.material.metalness=.04});
    const style=Math.max(0,Math.min(6,Math.round(+look.style||0)));
    const head=o.getObjectByName('Head')||o.getObjectByName('head');
    if(head&&look.style!=null&&style!==2){
     const mat=new THREE.MeshStandardMaterial({color:look.hair||'#2a1a10',roughness:.94});
     const add=(geo,pos,scale)=>{const m=new THREE.Mesh(geo,mat);m.name='BeALegendHairStyle';m.position.set(pos[0],pos[1],pos[2]);m.scale.set(scale[0],scale[1],scale[2]);m.castShadow=true;head.add(m)};
     const sp=new THREE.SphereGeometry(1,16,12);
     if(style===0)add(sp,[0,.105,0],[.145,.075,.145]);
     if(style===1)add(sp,[0,.095,0],[.132,.050,.132]);
     if(style===3)add(sp,[0,.115,0],[.175,.145,.17]);
     if(style===4)add(new THREE.BoxGeometry(1,1,1),[0,.15,0],[.060,.20,.22]);
     if(style===5){add(sp,[0,.10,0],[.15,.08,.15]);add(sp,[-.105,-.015,0],[.052,.15,.07]);add(sp,[.105,-.015,0],[.052,.15,.07]);}
     if(style===6){add(sp,[0,.105,0],[.15,.09,.15]);for(let j=0;j<7;j++){const a=j*Math.PI*2/7;add(new THREE.SphereGeometry(.045,10,8),[Math.cos(a)*.115,.12,Math.sin(a)*.115],[1,1,1]);}}
    }
    const sc=sBase*(opt.h||1);o.scale.setScalar(sc);
    o.position.set(x,-sbox.min.y*sc+opt.seatY,z);o.rotation.y=rot;
    scene.add(o);
    sit(o,opt);
    return o};
   const tz=size.z/2;const seatY=0;
   window.__ngRoom={x:size.x,y:size.y,z:size.z,tz};
   mk(-0.85,-0.91,0.62,{suit:'#59616f',h:1.0,seatY,ph:0,turn:0.0,headUp:0.0,armZ:.15,armX:0.30,faA:-0.40,lean:0.15});
   {const lookP=(SIGN?(opts.look||{}):(S.look||{}))||{};
    // the created player sits on the same suit rig as the club man, wearing his own skin,
    // hair, height and build instead of the low-poly kit model
    const pl=mkLook(-0.82,0.80,Math.PI-0.45,
      {skin:lookP.skin||'#c98a63',hair:lookP.hair||'#2a1a10',style:(lookP.style||0),suit:'#1b2029',shirt:'#f2f4f7'},
      {h:lookP.h||1,seatY,ph:.7,lean:0.15,armZ:.15,armX:0.30,faA:-0.40,turn:0.16,headUp:-0.24});
    try{window.__ngPlayer=pl}catch(e){}
   }
   // (the club official is the mk() figure above; a second body here doubled his head)
   if(!SIGN){mkSuit(2.40,0.04,-Math.PI/2,{suit:'#3a3f4a',h:1.035,seatY,ph:1.3,turn:0.20,armZ:.35,armX:.95,faA:-.90});}
   const t=new THREE.Mesh(new THREE.BoxGeometry(.34,.012,.24),new THREE.MeshStandardMaterial({color:0xf2efe6,roughness:.9}));
   t.position.set(SIGN?-.85:-.05,.747,SIGN?-.50:-.10);t.rotation.y=.18;t.castShadow=true;scene.add(t);
  if(SIGN){const t2=t.clone();t2.position.set(-.66,.747,.36);t2.rotation.y=-.10;scene.add(t2);}
   const pen=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.16,10),new THREE.MeshStandardMaterial({color:0x14161a,roughness:.35,metalness:.4}));
   pen.position.set(SIGN?-0.46:.10,.7615,SIGN?.62:-.02);pen.rotation.z=Math.PI/2;pen.rotation.y=.5;scene.add(pen);
  if(SIGN){
   const cre=document.createElement('canvas');cre.width=1024;cre.height=512;const cx2=cre.getContext('2d');
   const gg=cx2.createLinearGradient(0,0,0,512);gg.addColorStop(0,'#0d1a33');gg.addColorStop(1,'#050a14');
   cx2.fillStyle=gg;cx2.fillRect(0,0,1024,512);
   cx2.strokeStyle='#c9a24a';cx2.lineWidth=6;cx2.strokeRect(20,20,984,472);
   cx2.textAlign='center';cx2.textBaseline='middle';
   cx2.fillStyle='#e8c05a';cx2.font='bold 72px serif';cx2.fillText('كن أسطورة',512,148);
   cx2.font='bold 52px Arial';cx2.fillText(club,512,250);
   cx2.fillStyle='#9fb4d8';cx2.font='bold 36px Arial';cx2.fillText('غرفة التوقيع',512,340);
   for(let i=0;i<8;i++){cx2.fillStyle=i%2?'rgba(27,130,68,.55)':'rgba(14,92,54,.55)';cx2.fillRect(20+i*123,428,123,64)}
   cx2.beginPath();cx2.arc(512,405,26,0,7);cx2.fillStyle='#fff';cx2.fill();cx2.strokeStyle='#ffd23f';cx2.lineWidth=4;cx2.stroke();
   cx2.beginPath();cx2.arc(512,405,9,0,7);cx2.fillStyle='#071633';cx2.fill();
   const tx3=new THREE.CanvasTexture(cre);tx3.colorSpace=THREE.SRGBColorSpace;
   const ban=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.05),new THREE.MeshStandardMaterial({map:tx3,roughness:.92}));
   ban.position.set(-2.58,1.62,-0.30);ban.rotation.y=Math.PI/2;scene.add(ban);
   const rug=new THREE.Mesh(new THREE.BoxGeometry(3.4,.02,2.8),new THREE.MeshStandardMaterial({color:0x1d2430,roughness:1}));
   rug.position.set(-0.8,.012,0);scene.add(rug);
   {const catchl=new THREE.PointLight(0xfff6e8,0.9,4.5,2);catchl.position.set(1.35,1.55,0.55);scene.add(catchl);
    const fill=new THREE.DirectionalLight(0xe6efff,0.85);fill.position.set(3.0,1.9,1.6);scene.add(fill);
    const fill2=new THREE.DirectionalLight(0xfff0d8,0.45);fill2.position.set(2.2,1.2,-2.2);scene.add(fill2);}
   // العقد مفتوح على الطاولة بين اللاعب ورئيس النادي، ومقروء من ناحية اللاعب
   {const cc=document.createElement('canvas');cc.width=1000;cc.height=760;const cg=cc.getContext('2d');
    cg.fillStyle='#f7f3e7';cg.fillRect(0,0,1000,760);
    cg.strokeStyle='#d9d2bf';cg.lineWidth=3;cg.beginPath();cg.moveTo(500,20);cg.lineTo(500,740);cg.stroke();
    cg.direction='rtl';cg.textAlign='right';
    cg.fillStyle='#141c28';cg.font='bold 52px serif';cg.fillText('عقد لاعب محترف',950,96);
    cg.font='24px sans-serif';cg.fillStyle='#4a5768';cg.fillText('بين النادي واللاعب',950,144);
    cg.fillStyle='#2a3442';cg.font='23px sans-serif';
    const lines=['مدة العقد: ثلاثة مواسم','الراتب الأسبوعي: حسب الاتفاق','بدل التوقيع: يُدفع عند التوقيع','شرط الجزاء: يُحدد بالاتفاق','حق البيع: للنادي مع إشعار اللاعب','الالتزامات: التدريب والمباريات','الحقوق: الرعاية والتأمين الطبي'];
    lines.forEach((t,i)=>{cg.fillText('• '+t,950,224+i*56)});
    cg.strokeStyle='#8a93a3';cg.lineWidth=2.5;
    cg.beginPath();cg.moveTo(620,650);cg.lineTo(880,650);cg.stroke();
    cg.beginPath();cg.moveTo(120,650);cg.lineTo(380,650);cg.stroke();
    cg.fillStyle='#6b7686';cg.font='20px sans-serif';
    cg.fillText('توقيع اللاعب',880,688);cg.fillText('توقيع النادي',380,688);
    const ctex=new THREE.CanvasTexture(cc);ctex.colorSpace=THREE.SRGBColorSpace;ctex.anisotropy=8;
    const doc=new THREE.Group();doc.position.set(-0.02,.757,0.24);doc.rotation.y=-0.30;scene.add(doc);
    const fol=new THREE.Mesh(new THREE.BoxGeometry(.56,.016,.44),new THREE.MeshStandardMaterial({color:0x16202c,roughness:.85}));
    fol.position.y=.008;doc.add(fol);
    const sheet=new THREE.Mesh(new THREE.PlaneGeometry(.50,.38),
     new THREE.MeshStandardMaterial({map:ctex,roughness:.96}));
    sheet.rotation.x=-Math.PI/2;sheet.rotation.z=Math.PI/2;sheet.position.y=.0208;doc.add(sheet);
    // توقيع اللاعب بخط اليد، ماشي على سطر توقيعه
    {const c=document.createElement('canvas');c.width=640;c.height=200;sigSrc=c;
     const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;sigTex=t;
     const sp=new THREE.Mesh(new THREE.PlaneGeometry(.20,.062),
      new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
     sp.rotation.x=-Math.PI/2;sp.rotation.z=Math.PI/2;sp.position.set(.120,.0225,-.112);doc.add(sp);}}
  }
  }catch(e){window.__ngCharErr=String(e&&e.message||e)}
  const wide=[
   {p:[-2.35,1.72,-1.75],l:[0.25,1.02,0.35]},
   {p:[0.86,1.55,-0.42],l:[0.10,1.46,-1.05]},
   {p:[0.12,1.50,-0.62],l:[0.02,1.42,1.05]},
   {p:[1.55,1.62,1.25],l:[-0.20,1.10,-0.30]}
  ];
  const faces=heads.map((h,fi)=>{const fw=new THREE.Vector3(0,0,1).applyQuaternion(h.obj.quaternion).normalize();
   const side=new THREE.Vector3(fw.z,0,-fw.x).normalize();
   const c=h.hv.clone().addScaledVector(fw,.92).addScaledVector(side,fi%2?-.22:.22);c.y=h.hv.y+.10;
   return{p:[c.x,c.y,c.z],l:[h.hv.x,h.hv.y+.01,h.hv.z]}});
  let signWide=null;
  if(SIGN){signWide={p:[2.00,1.02,-0.06],l:[-0.84,1.16,-0.06],fov:58};window.__signWide=signWide;}
  shots=[signWide||wide[0]];
  for(let i=0;i<faces.length;i++){shots.push(faces[i]);if(wide[i+1])shots.push(wide[i+1])}
  if(shots.length<2)shots.push(...wide.slice(1));
  window.__ng7Shot=i=>{shot=i;shotT=0};
  window.__ngCam=(p,l,f)=>{signCam={p:p,l:l,fov:f||null};shotT=0};
  function place(){const s=shots[shot%shots.length];cam.position.set(s.p[0],s.p[1],s.p[2]);cam.lookAt(s.l[0],s.l[1],s.l[2]);if(s.fov&&cam.fov!==s.fov){cam.fov=s.fov;cam.updateProjectionMatrix()}}
  place();
  let last=performance.now();
  const _e7=new THREE.Euler(),_q7=new THREE.Quaternion(); /* v11: reused temps, was Euler+Quaternion per sitter per frame */
  function loop(){raf=requestAnimationFrame(loop);const now=performance.now();if(document.hidden){last=now;return} /* v15: لا رندر بالخلفية */ if(now-(loop.__l||0)<30)return;loop.__l=now; /* v15: سقف 30fps لمشهد حوار */ const dt=Math.min(.05,(now-last)/1000);last=now;
   shotT+=dt;
   for(const st of sitters){const t=now/1000+st.ph;
    _e7.set(.018*Math.sin(t*.9)*st.lean,0,.012*Math.sin(t*.55));_q7.setFromEuler(_e7);
    for(const sv of st.sway){sv.b.quaternion.copy(sv.q).multiply(_q7)}
   }
   if(sigOn){sigProg=Math.min(1,sigProg+dt*0.62);sigPaint(sigProg);if(sigProg>=1)sigOn=false}
   if(signCam){
    if(signCam.fov&&cam.fov!==signCam.fov){cam.fov=signCam.fov;cam.updateProjectionMatrix()}
    const k2=Math.min(1,shotT*.14)*0.35;   // only a slight push-in, so the framing stays as set
    cam.position.set(signCam.p[0]-(signCam.p[0]-signCam.l[0])*.14*k2,signCam.p[1]-(signCam.p[1]-signCam.l[1])*.14*k2,signCam.p[2]-(signCam.p[2]-signCam.l[2])*.14*k2);
    cam.lookAt(signCam.l[0],signCam.l[1],signCam.l[2]);
   }else{
   const s=shots[shot%shots.length];
   const k=Math.min(1,shotT*.16);
   const px=s.p[0]+(s.l[0]-s.p[0])*.10*k, py=s.p[1]+(s.l[1]-s.p[1])*.06*k, pz=s.p[2]+(s.l[2]-s.p[2])*.10*k;
   cam.position.set(px,py,pz);cam.lookAt(s.l[0],s.l[1],s.l[2]);}
   renderer.render(scene,cam)}
  loop();
  let _rzT=0;onResize=()=>{clearTimeout(_rzT);_rzT=setTimeout(()=>{if(!renderer||closed)return;const V2=(window.__viewSize?window.__viewSize():{w:innerWidth,h:innerHeight});cam.aspect=V2.w/V2.h;cam.updateProjectionMatrix();renderer.setSize(V2.w,V2.h)},120)};
  addEventListener('resize',onResize);
  clearTimeout(_loadTo);const ld=root.querySelector('.ld7');if(ld)ld.remove();
  }).catch(e=>{clearTimeout(_loadTo);window.__ng7Err=String(e&&e.message||e);if(closed)return;
   const t=root.querySelector('#ld7txt');if(t)t.textContent='الغرفة الخفيفة شغالة — كمّل التفاوض من غير انتظار 🎙️';
   try{if(renderer){renderer.dispose();renderer.forceContextLoss();renderer=null}}catch(x){}});
 } /* نهاية start3D */
 try{const _b3=root.querySelector('#ld73d');if(_b3)_b3.onclick=()=>start3D()}catch(e){}
 setTimeout(()=>{if(!closed&&!finished)try{ui()}catch(e){}},0); /* الحوار فورًا دائمًا */
 try{
  const _env=(window.CAREER_TRUTH&&CAREER_TRUTH.envFromWindow)?CAREER_TRUTH.envFromWindow(window):{coarse:true};
  if(window.CAREER_TRUTH&&CAREER_TRUTH.shouldLoad3D(_env)){
   if(window.requestIdleCallback)requestIdleCallback(()=>start3D(),{timeout:1500});else setTimeout(start3D,350);
  }
 }catch(e){}
 function ui(){
  const r=R[idx];
  if(shots&&shots.length){shot=idx%shots.length;shotT=0}
  const head='<div class="bar7"><div>غرفة التفاوض — '+esc(club)+'</div><div><button class="skip7" id="sk7">تخطي</button></div></div>';
  const NM={conf:'واثق',hum:'متواضع',calm:'هادي',lead:'قيادي',media:'إعلامي',amb:'طموح'};
  /* v14-career: const opts هنا كانت تظلل opts التوقيع، فزر التخطي ينادي done على نص ويعلّق إنشاء المسيرة */
  const optsHtml=r.opts.map((o,i)=>'<button class="o7" data-i="'+i+'">'+esc(o.t)+' <b>'+(NM[o.k]||'')+'</b></button>').join('');
  root.querySelector('.ov7').innerHTML=head+'<div class="dlg7" aria-live="polite"><div class="who7">'+esc(r.who)+'</div><div class="say7">'+esc(r.say)+'</div><div class="opt7">'+optsHtml+'</div></div>';
  root.querySelector('#sk7').onclick=()=>{closeScene();
   if(SIGN)try{opts.done&&opts.done(baseWage)}catch(e){}}; /* v10: skipping signing used to hang career creation */
  let _answered=false;try{const _f=root.querySelector('.o7');if(_f)_f.focus()}catch(e){}
  root.querySelectorAll('.o7').forEach(b=>b.onclick=()=>{
   if(_answered)return;_answered=true;
   const o=r.opts[+b.dataset.i];
   /* v18: نص كل اختيار يعرض رقمًا مطلقًا (base×المعامل، مثل 236) لكن
      total.wage كان يضرب معاملات الجولات الثلاث في بعضها، فيوقّع
      200×1.28×1.22×1.18=369 بعد اختيار 236. الرقم المعروض هو الرقم
      المتفق عليه: آخر اختيار يحدد الراتب والمدة، لا حاصل الضرب. */
   total.wage=o.wage;total.wageAmt=Math.round(baseWage*o.wage);
   if(o.years){total.years=o.years;total.release=!!o.release}
   total.rel+=o.rel;total.xp+=o.xp;total.rep+=o.rep;
   try{if(window.PERS)PERS.drift(o.drift)}catch(e){}
   idx++;shot++;shotT=0;
   if(idx<R.length)ui();else sign();
  });
 }
 function sigPaint(p){
  try{
   if(!sigSrc)return;
   const g=sigSrc.getContext('2d');const W=sigSrc.width,H=sigSrc.height;
   /* v11: the full signature (text + strokes + getImageData) was repainted
      every animation frame; paint it once, then each frame is drawImage+mask. */
   if(sigCache&&p!=null){
    g.clearRect(0,0,W,H);g.drawImage(sigCache,0,0);
    if(p<1){const cw=Math.round(W*p);if(cw<W)g.clearRect(0,0,W-cw,H)}
    if(sigTex)sigTex.needsUpdate=true;
    return;
   }
   g.clearRect(0,0,W,H);
   const nm=String((opts&&opts.name)||'').trim()||'اللاعب';
   let h=0;for(let i=0;i<nm.length;i++)h=(h*31+nm.charCodeAt(i))|0;
   const rnd=()=>{h=(h*1103515245+12345)&0x7fffffff;return (h>>>8)/16777216};
   // الاسم بخط اليد ماشي على السطر من اليمين للشمال
   g.save();g.translate(612,118);g.rotate(-0.06);
   g.fillStyle='#16202c';g.textAlign='right';g.direction='rtl';
   g.font='italic 700 74px "Noto Naskh Arabic","Segoe UI",Arial,serif';
   g.fillText(nm,0,0);g.restore();
   // خط واحد متصل تحت الاسم مع ذيل سريع
   g.strokeStyle='#16202c';g.lineCap='round';g.lineJoin='round';
   g.beginPath();g.lineWidth=5;
   const y0=152;g.moveTo(600,y0);
   for(let i=1;i<=11;i++){const x=600-i*48;g.lineTo(x,y0+Math.sin(i*1.35+(rnd()*2-1))*7)}
   g.stroke();
   g.beginPath();g.lineWidth=3.5;g.moveTo(72,y0+4);g.quadraticCurveTo(46,y0-22,24,y0+6);g.stroke();
   g.beginPath();g.lineWidth=2.5;g.moveTo(560,y0-46);g.quadraticCurveTo(300,y0-64,60,y0-30);g.stroke();
   if(!sigCache){sigCache=document.createElement('canvas');sigCache.width=W;sigCache.height=H;
    sigCache.getContext('2d').drawImage(sigSrc,0,0)}
   if(p!=null&&p<1){ // مسح من اليمين للشمال: القلم بيكتب
    const cw=Math.round(W*p);
    if(cw<W){g.clearRect(0,0,W-cw,H)}
   }
   if(sigTex)sigTex.needsUpdate=true;
  }catch(e){window.__sigErr=String(e&&e.message||e)}
 }
 function startSig(){sigOn=true;sigProg=0;sigPaint(0);}
 window.__sigDbg=()=>({png:(sigSrc?sigSrc.toDataURL():null),prog:sigProg,on:sigOn});
window.__sigFull=()=>{try{sigOn=false;sigProg=1;sigPaint(1);return 'ok'}catch(e){return 'err'}};
window.__ngSignBeat=()=>{try{idx=R.length;sign();return 'ok'}catch(e){window.__sigErr2=String(e&&e.message);return 'err'}};
 let _signed=false;
 function sign(){
  if(_signed)return;_signed=true;finished=true; /* v10: double-tap multiplied wage twice */
  const wageNow=total.wageAmt; /* v18: نفس الرقم المعروض في الاختيار الأخير */
  const applyTerms=()=>{ /* المدة/الشرط المختاران يتحفظان كما اختيرا */
   if(!total.years||typeof S==='undefined'||!S)return;
   S.contract=total.years;
   S.contractTerms=Object.assign({},S.contractTerms,{years:total.years,
    releaseClause:total.release?Math.round(wageNow*52*total.years*1.2):0,
    signedYear:S.year||2026});};
  if(SIGN){
   signCam={p:[0.86,1.74,0.70],l:[-0.02,0.775,0.27],fov:29};
   startSig();
   root.querySelector('.ov7').innerHTML='<div class="bar7"><div>التوقيع — '+esc(club)+'</div></div>'+
    '<div class="end7" id="end7" style="background:linear-gradient(#0000,#000c 62%);opacity:0;transition:opacity .55s ease"><b>تم الاتفاق</b>'+
    '<div style="font-size:14px">'+esc(opts.name||'')+' • '+esc(club)+' • '+((typeof fmtMoney==='function')?fmtMoney(wageNow):'$'+wageNow.toLocaleString('en-US'))+' في الأسبوع'+(total.years?' • '+total.years+' مواسم':'')+'</div>'+
    '<svg class="sg7w" viewBox="0 0 300 80"><path d="M10 55 C 40 8, 62 82, 92 36 S 132 16, 152 56 S 192 76, 216 30 S 262 36, 292 16" stroke="#0b2a8a" stroke-width="3" fill="none" stroke-dasharray="600" stroke-dashoffset="600" style="animation:dr7 1.3s .3s forwards"/></svg>'+
    '<div style="font-size:13px;color:#9fe0b4">XP +'+total.xp+' • علاقة الإدارة '+(total.rel>=0?'+':'')+total.rel+' • سمعة +'+total.rep+'</div>'+
    '<button class="o7" id="ok7" style="margin-top:10px">ابدأ مسيرتي ▶</button></div>';
   setTimeout(()=>{const e=root.querySelector('#end7');if(e)e.style.opacity=1},1500);
   root.querySelector('#ok7').onclick=()=>{closeScene();try{opts.done&&opts.done(wageNow)}catch(e){}
    /* v10: xp/rep/rel were displayed but never applied in sign mode; done()
       creates S synchronously, so apply on top of the fresh career */
    try{if(typeof S!=='undefined'&&S){const _n=(v,d)=>{v=+v;return Number.isFinite(v)?v:d};S.wage=wageNow;applyTerms();S.xp=_n(S.xp,0)+total.xp;S.fame=Math.max(0,_n(S.fame,0)+total.rep);
     S.board=Math.max(0,Math.min(100,_n(S.board,50)+total.rel));if(typeof save==='function')save()}}catch(e){}};
   return;
  }
  root.querySelector('.ov7').innerHTML='<div class="fl7"></div><div class="bar7"><div>التوقيع — '+esc(club)+'</div></div>'+
   '<div class="end7"><b>تم التوقيع</b><div>الراتب الجديد: '+((typeof fmtMoney==='function')?fmtMoney(wageNow):'$'+wageNow.toLocaleString('en-US'))+' في الأسبوع'+(total.years?' • '+total.years+' مواسم':'')+'</div>'+
   '<div style="font-size:13px;color:#9fe0b4">XP +'+total.xp+' • علاقة الإدارة '+(total.rel>=0?'+':'')+total.rel+' • سمعة +'+total.rep+'</div>'+
   '<button class="o7" id="ok7" style="margin-top:10px">تمام</button></div>';
  try{const _n=(v,d)=>{v=+v;return Number.isFinite(v)?v:d};S.wage=wageNow;applyTerms();S.xp=_n(S.xp,0)+total.xp;S.fame=Math.max(0,_n(S.fame,0)+total.rep);S.board=Math.max(0,Math.min(100,_n(S.board,50)+total.rel));S.__negoSeason=S.season;if(typeof save==='function')save()}catch(e){}
  root.querySelector('#ok7').onclick=()=>{closeScene();try{if(S.tab==='hub')render()}catch(e){}};
 }
}
window.openNego=start;
function hook(){
 if(!window.rHub||window.rHub.__h)return;
 const old=window.rHub;
 const w=function(){old.apply(this,arguments);
  try{
   if(!(window.app&&app.appendChild))return;
   /* v14-career: الكارت كان بيتضاف كل render من غير حارس = كروت مكررة */
   ['negoCard7','lockerCard7','lockerBox7'].forEach(id=>{const e=document.getElementById(id);if(e)e.remove()});
   const c=document.createElement('button');c.type='button';c.id='negoCard7';c.className='card';c.style.cssText='display:block;width:100%;text-align:right;cursor:pointer;font-family:inherit;color:inherit';
   c.innerHTML='<h3>غرفة التفاوض</h3><div class="mut">تفاوض على عقدك مع مدير النادي ووكيلك — الحوار يفتح فورًا والغرفة ثلاثية الأبعاد تجهز وراه</div>';
   c.onclick=()=>start();
   app.appendChild(c);
   /* v14-career: غرفة الملابس كانت في rShop اللي ui2 بيحوّلها للموبايل، فمش بتتوصل.
      دلوقتي كارت واضح في الرئيسية بيفتح العلّاقة في مكانها. */
   const lc=document.createElement('button');lc.type='button';lc.id='lockerCard7';lc.className='card';lc.style.cssText='display:block;width:100%;text-align:right;cursor:pointer;font-family:inherit;color:inherit';
   lc.innerHTML='<h3>👕 غرفة الملابس</h3><div class="mut">اسحب العلّاقة واختار طقمك — اللي تلبسه بيظهر في المباراة ومجسمك</div>';
   const box=document.createElement('div');box.id='lockerBox7';box.style.display='none';
   lc.onclick=()=>{const open=box.style.display==='none';box.style.display=open?'block':'none';
    if(open&&!box.querySelector('.ward13'))wardMount(box);
    if(open)box.scrollIntoView({behavior:'smooth',block:'nearest'})};
   app.appendChild(lc);app.appendChild(box);
  }catch(e){}}
 w.__h=1;window.rHub=w;
}

/* ===== v13 career wardrobe rail (original design) =====
   A locker-room rail in the career office: drag/swipe the rail, pieces
   turn to face you near the centre, tap one for details, buy with career
   money, equip applies the real home-kit colour + shirt pattern
   (legend_hk / legend_kp, read by openLive) and the avatar kit.
   State lives in S.wardrobe {owned:[],eq} so save/export carries it. */
const WARD_ITEMS=[
 {id:'home-green',n:'طقم البيت الأخضر',c:'#26c06a',c2:'#0d5c33',pat:0,price:0,tag:'الأساسي'},
 {id:'stripes-red',n:'أحمر بخطوط طولية',c:'#d33a2c',c2:'#ffffff',pat:1,price:900,tag:'كلاسيك'},
 {id:'hoops-blue',n:'أزرق بخطوط عرضية',c:'#2277cc',c2:'#ffffff',pat:2,price:1200,tag:'كلاسيك'},
 {id:'sash-gold',n:'وشاح ذهبي',c:'#141a2e',c2:'#ffd23f',pat:3,price:1800,tag:'أنيق'},
 {id:'white-away',n:'أبيض خارجي',c:'#f2f2f2',c2:'#2277cc',pat:1,price:1500,tag:'خارجي'},
 {id:'purple-night',n:'بنفسجي ليلي',c:'#7a3fd1',c2:'#19e3ff',pat:2,price:2400,tag:'ليلي'},
 {id:'sand-68',n:'بيج رملي',c:'#d9c3a0',c2:'#8a6a3b',pat:0,price:2000,tag:'تراثي'},
 {id:'black-gold',n:'أسود بذهبي',c:'#111111',c2:'#ffd23f',pat:3,price:3500,tag:'فاخر'}
];
function wardState(){
 if(typeof S==='undefined'||!S)return null;
 if(!S.wardrobe||typeof S.wardrobe!=='object'||Array.isArray(S.wardrobe))S.wardrobe={owned:[],eq:null};
 if(!Array.isArray(S.wardrobe.owned))S.wardrobe.owned=[];
 S.wardrobe.owned=[...new Set(S.wardrobe.owned.filter(id=>WARD_ITEMS.some(i=>i.id===id)))];
 if(!S.wardrobe.owned.includes('home-green'))S.wardrobe.owned.unshift('home-green');
 if(!WARD_ITEMS.some(i=>i.id===S.wardrobe.eq))S.wardrobe.eq=null;
 return S.wardrobe;
}
function wardJersey(it){
 const pat=it.pat===1?`<path d="M38 18v64M50 16v68M62 18v64" stroke="${it.c2}" stroke-width="7"/>`
  :it.pat===2?`<path d="M24 40h52M24 56h52M24 72h52" stroke="${it.c2}" stroke-width="7"/>`
  :it.pat===3?`<path d="M28 20L72 78" stroke="${it.c2}" stroke-width="13"/>`:'';
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M35 14 18 26l8 16 8-5v47h32V37l8 5 8-16-17-12a15 9 0 0 1-30 0z" fill="${it.c}" stroke="#00000055" stroke-width="2"/><clipPath id="wc-${it.id}"><path d="M35 14 18 26l8 16 8-5v47h32V37l8 5 8-16-17-12a15 9 0 0 1-30 0z"/></clipPath><g clip-path="url(#wc-${it.id})">${pat}</g><path d="M35 14a15 9 0 0 0 30 0" fill="none" stroke="${it.c2}" stroke-width="4"/></svg>`;
}
function wardMount(app){
 const w=wardState();if(!w||!app)return;
 if(app.querySelector&&app.querySelector('.ward13'))return; /* v14-career: لا علّاقة مكررة */
 const cssId='ward13css';
 if(!document.getElementById(cssId)){
  const st=document.createElement('style');st.id=cssId;st.textContent=`
  .ward13{overflow:hidden}
  .ward13 .railwrap{position:relative;margin:6px -14px 0;padding:26px 0 4px;background:linear-gradient(180deg,#1a2440,#0b1224);border-block:1px solid var(--line)}
  .ward13 .railbar{position:absolute;top:20px;left:0;right:0;height:6px;border-radius:3px;background:linear-gradient(180deg,#e8eef7,#8d9bc0 55%,#5a6a8a);box-shadow:0 3px 8px #000a}
  .ward13 .rail{display:flex;gap:14px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;padding:0 42%;scrollbar-width:none;-webkit-overflow-scrolling:touch;cursor:grab}
  .ward13 .rail::-webkit-scrollbar{display:none}
  .ward13 .rail:active{cursor:grabbing}
  .ward13 .piece{flex:none;width:104px;scroll-snap-align:center;background:none;border:0;padding:0;font-family:inherit;color:var(--tx);perspective:420px}
  .ward13 .hanger{display:block;width:34px;height:22px;margin:0 auto;border:3px solid #c8d4ea;border-bottom:0;border-radius:18px 18px 0 0;position:relative}
  .ward13 .hanger:after{content:"";position:absolute;left:50%;top:-13px;width:3px;height:13px;background:#c8d4ea;transform:translateX(-50%)}
  .ward13 .garment{display:block;transform-origin:50% 0;transition:transform .18s ease-out;filter:drop-shadow(0 10px 12px #000a)}
  .ward13 .garment svg{width:104px;height:104px;display:block}
  .ward13 .piece b{display:block;font-size:12px;margin-top:2px;overflow-wrap:break-word}
  .ward13 .piece small{color:var(--mut);font-size:11px}
  .ward13 .piece.sel .garment{filter:drop-shadow(0 0 14px #ffd23f88)}
  .ward13 .piece .badge{display:inline-block;padding:1px 8px;border-radius:999px;font-size:10px;font-weight:800;background:#0a2213;border:1px solid var(--line);color:var(--o)}
  .ward13 .piece .badge.eq{background:var(--gold);color:#2a1a00;border-color:var(--gold)}
  .ward13 .navb{position:absolute;top:44%;z-index:2;width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:#0b1224dd;color:#fff;font-size:20px;font-family:inherit}
  .ward13 .detail{margin-top:10px}
  .ward13 .wardtop{display:flex;gap:14px;align-items:stretch;margin-top:10px}
  .ward13 .preview{flex:0 0 148px;max-width:42vw;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#0a1428}
  .ward13 .preview .cap{padding:6px 8px;font-size:11px;text-align:center;color:var(--mut)}
  .ward13 .wardtop .detail{flex:1;margin-top:0;align-self:center}
  @media(max-width:560px){.ward13 .preview{flex-basis:118px}}
  @media (prefers-reduced-motion:reduce){.ward13 .garment{transition:none}}`;
  document.head.appendChild(st);
 }
 let selId=w.eq||'home-green';
 const money=n=>(typeof fmtMoney==='function'?fmtMoney(n):'$'+n);
 const card=document.createElement('div');card.className='card ward13';
 card.innerHTML=`<h3>غرفة الملابس</h3><div class="mut">اسحب العلّاقة واختار طقمك — معاينتك بالطقم المختار على طول، واللي تلبسه بيظهر في المباراة ومجسمك</div>
  <div class="wardtop"><div class="preview" aria-live="polite"></div><div class="detail" aria-live="polite"></div></div>
  <div class="railwrap"><div class="railbar"></div>
   <button type="button" class="navb" data-dir="1" style="right:6px" aria-label="القطعة السابقة">›</button>
   <button type="button" class="navb" data-dir="-1" style="left:6px" aria-label="القطعة التالية">‹</button>
   <div class="rail" role="listbox" aria-label="أطقم غرفة الملابس">${WARD_ITEMS.map(it=>`
    <button type="button" class="piece" role="option" data-id="${it.id}" aria-selected="false" aria-label="${esc(it.n)}">
     <span class="hanger"></span><span class="garment">${wardJersey(it)}</span>
     <b>${esc(it.n)}</b><small>${esc(it.tag)}</small><br><span class="badge" data-badge></span>
    </button>`).join('')}</div></div>`;
 app.appendChild(card);
 const rail=card.querySelector('.rail'),detail=card.querySelector('.detail');
 const pieces=[...card.querySelectorAll('.piece')];
 function badges(){
  pieces.forEach(b=>{const it=WARD_ITEMS.find(i=>i.id===b.dataset.id),bd=b.querySelector('[data-badge]');
   const owned=w.owned.includes(it.id),eq=w.eq===it.id;
   bd.textContent=eq?'لابسه دلوقتي':owned?'عندك':money(it.price);
   bd.classList.toggle('eq',eq);
   b.classList.toggle('sel',b.dataset.id===selId);
   b.setAttribute('aria-selected',b.dataset.id===selId?'true':'false')});
 }
 function drawDetail(){
  const it=WARD_ITEMS.find(i=>i.id===selId),owned=w.owned.includes(it.id),eq=w.eq===it.id;
  /* v15: معاينة لاعب حقيقية بالطقم المختار (وش/شعر/رقم/اسم) تتحدث مع الاختيار */
  const pv=card.querySelector('.preview');
  if(pv)pv.innerHTML=((window.CAREER_TRUTH&&CAREER_TRUTH.kitPreviewSVG)
    ?CAREER_TRUTH.kitPreviewSVG(it,window.AVATAR||{},(typeof S!=='undefined'&&S&&S.name)||'')
    :wardJersey(it))+'<div class="cap">'+esc(it.n)+(eq?' • لابسه دلوقتي':' • معاينة')+'</div>';
  const afford=(+S.money||0)>=it.price;
  detail.innerHTML=`<div class="row" style="align-items:center"><div style="flex:1"><b>${esc(it.n)}</b>
    <div class="mut">${owned?'في دولابك':'السعر '+money(it.price)+' • رصيدك '+money(+S.money||0)}</div></div>
   ${eq?'<span class="tag">لابسه دلوقتي</span>'
     :owned?'<button type="button" class="btn" data-act="equip" style="width:auto;padding:12px 20px;margin:0;min-height:48px">البسه</button>'
     :`<button type="button" class="btn alt" data-act="buy" ${afford?'':'disabled'} style="width:auto;padding:12px 20px;margin:0;min-height:48px">${afford?'اشتري والبس':'فلوسك مش كفاية'}</button>`}
   </div>`;
  const btn=detail.querySelector('[data-act]');if(!btn)return;
  btn.onclick=()=>{
   if(btn.dataset.act==='buy'){
    if((+S.money||0)<it.price)return;
    S.money-=it.price;w.owned.push(it.id);
    S.morale=Math.min(100,(+S.morale||60)+3);
    if(it.price>=2400)S.fame=(+S.fame||0)+1;
   }
   w.eq=it.id;
   try{localStorage.setItem('legend_hk',it.c);localStorage.setItem('legend_kp',String(it.pat));
    if(window.AVATAR){window.AVATAR.kit=it.c;localStorage.setItem('legend_av_v1',JSON.stringify(window.AVATAR))}}catch(e){}
   if(typeof save==='function')save();
   if(typeof toast==='function')toast('لبست: '+it.n);
   badges();drawDetail();
  };
 }
 function select(id,scroll){
  selId=id;badges();drawDetail();
  if(scroll){const b=pieces.find(x=>x.dataset.id===id);
   if(b)b.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',inline:'center',block:'nearest'})}
 }
 pieces.forEach(b=>b.onclick=()=>select(b.dataset.id,true));
 card.querySelectorAll('.navb').forEach(b=>b.onclick=()=>{
  const i=WARD_ITEMS.findIndex(x=>x.id===selId),d=+b.dataset.dir;
  const nx=WARD_ITEMS[Math.max(0,Math.min(WARD_ITEMS.length-1,i+d))];
  select(nx.id,true)});
 /* drag-to-scroll (mouse) + centre piece turns to face you */
 let drag=null;
 rail.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;drag={x:e.clientX,l:rail.scrollLeft,moved:false}});
 rail.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;
  if(Math.abs(dx)>6)drag.moved=true;rail.scrollLeft=drag.l-dx});
 const endDrag=()=>{setTimeout(()=>drag=null,0)};
 rail.addEventListener('pointerup',endDrag);rail.addEventListener('pointercancel',endDrag);
 rail.addEventListener('click',e=>{if(drag&&drag.moved){e.stopPropagation();e.preventDefault()}},true);
 let raf=0;
 const face=()=>{raf=0;const mid=rail.getBoundingClientRect().left+rail.clientWidth/2;
  pieces.forEach(b=>{const r=b.getBoundingClientRect(),d=(r.left+r.width/2-mid)/Math.max(1,rail.clientWidth/2);
   const g=b.querySelector('.garment');
   g.style.transform=`rotateY(${Math.max(-62,Math.min(62,d*62))}deg) scale(${1-Math.min(.16,Math.abs(d)*.16)})`})};
 rail.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(face)},{passive:true});
 badges();drawDetail();
 requestAnimationFrame(()=>{const b=pieces.find(x=>x.dataset.id===selId);
  if(b)b.scrollIntoView({inline:'center',block:'nearest'});face()});
}
window.WARD13={mount:wardMount,items:WARD_ITEMS,_state:wardState};

setTimeout(hook,400);setTimeout(hook,2500);
})();
