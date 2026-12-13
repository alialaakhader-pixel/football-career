/* commentary.js - Arabic commentary layer (event driven, lazy loaded, phone first)
   Public: window.COMM = {emit(event,opts), setEnabled(v), enabled(), ready(), debug()}
   Events: kickoff goal miss save foul offside corner half full
   Clips come from commentary/manifest.json; each event category is fetched only
   when that event first fires, then cached. Nothing is fetched on page load. */
(function(){
const MAN='commentary/manifest.json';
const PRI={goal:5,full:4,half:3,penalty:3,kickoff:2,corner:1,save:1,foul:1,offside:1,miss:1,card:1,sub:1};
const CATS=['kickoff','goal','miss','save','foul','offside','corner','half','full','penalty','card','sub'];
const LBL={goal:'هدف!',miss:'قريب جداً!',save:'تصدّى الحارس',foul:'خطأ',offside:'تسلل',corner:'ركلة ركنية',kickoff:'انطلاق المباراة',half:'نهاية الشوط الأول',full:'صافرة النهاية',penalty:'ركلة جزاء',card:'بطاقة',sub:'تبديل'};
/* Varied Arabic text commentary. Audio clips are optional: when commentary/
   has no manifest/clips (the shipped state), these lines ARE the commentary,
   shown as an on-screen caption so goals and chances always get a call. */
const LINES={
goal:['جوووول! ⚽ الشباك اهتزت والجماهير انفجرت!','هدف! تسديدة لا تُصد ولا تُرد!','يا سلام عليك! كورة في المرمى والفرحة في المدرجات!','جووول! لحظة تستاهل تتعاد ميت مرة!','هدف جميل! الدفاع اتفرج والكورة عدّت!','في الشباك! ⚽ إنهاء من طراز الكبار!','جوووول! المدرجات ولّعت من الفرحة!','هدف! دي كورة بتتدرس في مدارس الكورة!'],
goalLate:['جوووول في الوقت القاتل! ⚽⏰ دي ما بتتنسيش!','هدف في آخر الأنفاس! الجماهير مش مصدقة!','في الدقائق الأخيرة… جوووول! جنون في الملعب!'],
goalEq:['جوووول التعادل! ⚽ الماتش ولع من جديد!','هدف التعادل! رجعنا في المباراة يا بطل!','تعادل! الكورة دي غيّرت شكل الماتش كله!'],
goalWin:['جوووول الفوز! ⚽🏆 دي كورة البطولة!','هدف الحسم! خلاص… النقاط في الجيب!'],
miss:['أوووه! قريبة جداً… عدّت جنب القائم!','يا خسارة! فرصة كانت في الشباك خلاص!','تسديدة قوية بس برّه! الجماهير مسكت راسها!','قريبة! سنتيمترات بس عن الهدف!','دي كانت فرصة العمر… ضاعت!','الكورة عدّت العارضة بشعرة! آه يا قلبي!'],
save:['تصدّي خرافي من الحارس! 🧤 شالها من الشباك!','الحارس قال لأ! تصدّي يستاهل التصفيق!','يا سلام على الحارس! رد فعل من عالم تاني!','كورة كانت داخلة… والحارس طار وشالها!','تصدّي الموسم! الجماهير واقفة تصفق!'],
kickoff:['انطلقت المباراة! ⚽ يلا يا بطل، ورّينا لعبك!','صافرة البداية… والحماس في أعلى مستوى!','بدأت الحكاية! تسعين دقيقة من المتعة!','الكورة اتحركت… والمدرجات كلها عيونها عليك!'],
half:['نهاية الشوط الأول! استراحة قصيرة ونكمل الحكاية ⏸️','صافرة الشوط الأول… لسه الماتش ما خلصش!','انتهى الشوط الأول، والشوط التاني هيبقى نار!'],
full:['صافرة النهاية! 🏁 مباراة هتفضل في الذاكرة!','انتهت المباراة! شكراً على المتعة يا أبطال!','خلاص… الحكم صفّر، والجماهير بتصفق للفريقين!','نهاية المباراة! دي كانت ليلة كروية بجد!'],
corner:['ركلة ركنية! فرصة خطيرة جاية 🚩','كورنر! الكل طالع في المنطقة… خلي بالك!','ركنية جديدة، والضغط بيزيد!'],
foul:['خطأ! الحكم وقّف اللعب ✋','فاول واضح… اللعب هيقف لحظة!','تدخل عنيف، والحكم ما ترددش!'],
offside:['تسلل! 🚩 الراية اترفعت في آخر لحظة!','أوفسايد! كان متقدم بخطوة واحدة بس!','الحكم المساعد قال تسلل… الفرحة اتأجلت!'],
penalty:['ركلة جزاء! 😱 لحظة تحبس الأنفاس!','بينالتي! الملعب كله واقف على رجليه!'],
card:['بطاقة من الحكم! 🟨 لازم يهدّي لعبه شوية!','إنذار! التدخل ده كان زيادة عن اللزوم!'],
sub:['تبديل! دم جديد نازل الملعب 🔄','تغيير تكتيكي… نشوف هيعمل إيه!']};
const bags={};
function pickLine(cat,opt){
 opt=opt||{};let key=cat;
 if(cat==='goal'){if(opt.hattrick)key='goalWin';else if(opt.winner)key='goalWin';else if(opt.equalizer)key='goalEq';else if(opt.late||(opt.minute>=85))key='goalLate'}
 const pool=LINES[key]||LINES[cat]||[LBL[cat]||''];
 if(!bags[key]||!bags[key].length){bags[key]=pool.slice();
  for(let i=bags[key].length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=bags[key][i];bags[key][i]=bags[key][j];bags[key][j]=t}}
 let line=bags[key].pop();
 if(opt.name&&(cat==='goal'||cat==='miss'||cat==='save'))line=line+' — '+opt.name;
 if(opt.score)line=line+'  ('+opt.score+')';
 return line}
const S={man:null,manErr:0,clips:{},busy:{},cur:null,curPri:0,lastAt:0,cap:null,capT:0,ready:false};
function on(){try{const v=localStorage.getItem('legend_comm');return v===null?true:v==='1'}catch(e){return true}}
function setOn(v){v=!!v;if(v===on()){if(!v)stop();return}try{localStorage.setItem('legend_comm',v?'1':'0')}catch(e){}if(!v)stop();else S.lastAt=0}
function duck(v){window.__commDuck=v?1:0}
function stop(){try{if(S.cur){S.cur.pause();S.cur=null}}catch(e){}S.curPri=0;duck(false);hideCap()}
function cap(){if(S.cap)return S.cap;
 const st=document.createElement('style');st.textContent='@keyframes commPop{0%{transform:translateX(-50%) scale(.82)}55%{transform:translateX(-50%) scale(1.06)}100%{transform:translateX(-50%) scale(1)}}@media (prefers-reduced-motion:reduce){#commcap{animation:none!important}}';
 document.head.appendChild(st);
 const d=document.createElement('div');d.id='commcap';
 d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:172px;z-index:95;max-width:86vw;box-sizing:border-box;padding:10px 18px 13px;border-radius:14px;background:linear-gradient(180deg,#0b1330e8,#05080fd9);color:#fff;font:800 16px/1.75 system-ui,sans-serif;text-align:center;direction:rtl;white-space:normal;word-break:break-word;pointer-events:none;opacity:0;transition:opacity .18s;border:1px solid #c6ff3d55;box-shadow:0 8px 26px #000a;text-shadow:0 1px 3px #000';
 document.body.appendChild(d);S.cap=d;return d}
function showCap(t,cat){if(!t)return;const d=cap();d.textContent=t;
 const big=(cat==='goal'||cat==='full'||cat==='penalty');
 d.style.fontSize=big?'20px':'16px';d.style.borderColor=cat==='goal'?'#ffd23f':'#c6ff3d55';
 d.style.color=cat==='goal'?'#fff7d6':'#fff';
 d.style.animation='none';void d.offsetWidth;d.style.animation='commPop .45s ease both';
 d.style.opacity='1';S.capPri=PRI[cat]||1;S.capUntil=Date.now()+(big?5200:4200);clearTimeout(S.capT);S.capT=setTimeout(hideCap,big?5200:4200)}
function hideCap(){S.capPri=0;S.capUntil=0;try{if(S.cap)S.cap.style.opacity='0'}catch(e){}}
function abs(base,f){try{if(/^https?:|^\//.test(f))return f;return (base||'commentary/')+f}catch(e){return f}}
function norm(j){
 const ev={};let base='commentary/';
 if(!j||typeof j!=='object')return {base,ev};
 if(typeof j.base==='string')base=j.base;
 const src=j.events&&typeof j.events==='object'?j.events:(Array.isArray(j)?null:j);
 if(Array.isArray(j)){j.forEach(x=>{if(!x)return;const e=String(x.event||x.e||'');if(!e)return;(ev[e]=ev[e]||[]).push({f:x.file||x.f||'',t:x.text||x.t||''})});return {base,ev}}
 if(src)Object.keys(src).forEach(k=>{const v=src[k];if(!Array.isArray(v))return;
  ev[k]=v.map(x=>typeof x==='string'?{f:x,t:''}:{f:(x&&(x.file||x.f))||'',t:(x&&(x.text||x.t))||''}).filter(x=>x.f)});
 return {base,ev}}
function loadMan(){
 if(S.man)return Promise.resolve(S.man);
 if(S.manP)return S.manP;
 S.manP=fetch(MAN,{cache:'force-cache'}).then(r=>{if(!r.ok)throw new Error('manifest '+r.status);return r.json()})
  .then(j=>{S.man=norm(j);S.ready=true;return S.man})
  .catch(e=>{S.manErr++;S.manP=null;throw e});
 return S.manP}
function loadCat(cat){
 if(S.clips[cat])return Promise.resolve(S.clips[cat]);
 if(S.busy[cat])return S.busy[cat];
 S.busy[cat]=loadMan().then(m=>{
  const list=(m.ev[cat]||[]).filter(x=>x&&x.f);
  if(!list.length){S.clips[cat]=[];return []}
  const made=list.map(x=>{const a=new Audio();a.preload='auto';a.src=abs(m.base,x.f);a.__t=x.t||'';return a});
  S.clips[cat]=made;return made}).catch(e=>{S.clips[cat]=[];return []});
 return S.busy[cat]}
function play(cat,list){
 if(!list||!list.length)return false;
 const a=list[Math.floor(Math.random()*list.length)];
 try{a.currentTime=0;a.volume=1;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){return false}
 S.cur=a;S.curPri=PRI[cat]||1;S.lastAt=Date.now();duck(true);showCap(a.__t||pickLine(cat),cat);
 a.onended=()=>{if(S.cur===a){S.cur=null;S.curPri=0;duck(false);hideCap()}};
 a.onerror=()=>{if(S.cur===a){S.cur=null;S.curPri=0;duck(false);hideCap()}};
 return true}
function emit(cat,opt){
 try{
  if(!on())return false;
  if(CATS.indexOf(cat)<0)return false;
  const pri=PRI[cat]||1;
  if(S.cur&&pri<=(S.curPri||0))return false;
  if(!S.cur&&S.capUntil>Date.now()&&pri<(S.capPri||0))return false;
  if(S.cur&&pri>S.curPri)stop();
  if(!S.cur&&Date.now()-S.lastAt<1200&&cat!=='goal'&&cat!=='full')return false;
  const c=S.clips[cat];
  if(c&&c.length)return play(cat,c);
  /* No cached clips: show the Arabic text call right away (never wait on a
     fetch that may 404), and warm the clip cache for later events. If clips
     do exist they take over from the next event, so nothing doubles up. */
  S.lastAt=Date.now();showCap(pickLine(cat,opt),cat);
  if(!c)loadCat(cat);
  return true;
 }catch(e){return false}}
window.COMM={emit:emit,setEnabled:setOn,enabled:on,ready:()=>S.ready,debug:()=>({man:!!S.man,err:S.manErr,cats:Object.keys(S.clips),cur:S.cur?S.cur.src:'',pri:S.curPri,duck:!!window.__commDuck,on:on()}),stop:stop,preload:loadCat,line:pickLine};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
