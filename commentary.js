/* commentary.js - Arabic commentary layer (event driven, lazy loaded, phone first)
   Public: window.COMM = {emit(event,opts), setEnabled(v), enabled(), ready(), debug(),
                          stop(), preload(cat), line(cat,opt)}
   Events: kickoff goal miss save foul offside corner half full penalty card sub
           attack clearance (derived by match-sound.js from real ball state)
   Clips come from commentary/manifest.json; each event category is fetched only
   when that event first fires, then cached. Nothing is fetched on page load, and a
   missing manifest is remembered for the session instead of re-fetched per category.
   With no clips shipped, the varied Arabic text lines below ARE the commentary. */
(function(){
const MAN='commentary/manifest.json';
/* card outranks foul so the caption for one incident upgrades foul -> card instead of
   the card being swallowed by the anti-spam gap; attack/clearance never interrupt. */
const PRI={goal:5,full:4,half:3,penalty:3,kickoff:2,card:2,corner:1,save:1,foul:1,offside:1,miss:1,sub:1,attack:0,clearance:0};
/* per-category cooldowns (ms): frequent events cannot machine-gun captions */
const CD={foul:7000,offside:9000,corner:9000,sub:12000,miss:3500,save:3500,card:6000,
          attack:30000,clearance:30000,kickoff:8000,half:8000,penalty:6000};
const CATS=['kickoff','goal','miss','save','foul','offside','corner','half','full','penalty','card','sub','attack','clearance'];
const LBL={goal:'هدف!',miss:'قريب جداً!',save:'تصدّى الحارس',foul:'خطأ',offside:'تسلل',corner:'ركلة ركنية',kickoff:'انطلاق المباراة',half:'نهاية الشوط الأول',full:'صافرة النهاية',penalty:'ركلة جزاء',card:'بطاقة',sub:'تبديل',attack:'هجمة خطيرة',clearance:'تشتيت'};
const LINES={
goal:['جوووول! ⚽ الشباك اهتزت والجماهير انفجرت!','هدف! تسديدة لا تُصد ولا تُرد!','يا سلام عليك! كورة في المرمى والفرحة في المدرجات!','جووول! لحظة تستاهل تتعاد ميت مرة!','هدف جميل! الدفاع اتفرج والكورة عدّت!','في الشباك! ⚽ إنهاء من طراز الكبار!','جوووول! المدرجات ولّعت من الفرحة!','هدف! دي كورة بتتدرس في مدارس الكورة!','جوووول! ⚽⚽ دي ما بتتوقفش!','هدف عالمي! الحارس ما شافهاش أصلاً!'],
goalLate:['جوووول في الوقت القاتل! ⚽⏰ دي ما بتتنسيش!','هدف في آخر الأنفاس! الجماهير مش مصدقة!','في الدقائق الأخيرة… جوووول! جنون في الملعب!'],
goalEq:['جوووول التعادل! ⚽ الماتش ولع من جديد!','هدف التعادل! رجعنا في المباراة يا بطل!','تعادل! الكورة دي غيّرت شكل الماتش كله!'],
goalWin:['جوووول الفوز! ⚽🏆 دي كورة البطولة!','هدف الحسم! خلاص… النقاط في الجيب!'],
goalAgainst:['هدف في مرمانا… 😖 يلا نرجع، لسه في وقت!','استقبلنا هدف، بس الماتش ما خلصش!','آه… الكورة دخلت. راسنا مرفوعة ونكمّل!','هدف للخصم. الرد لازم ييجي بسرعة!'],
miss:['أوووه! قريبة جداً… عدّت جنب القائم!','يا خسارة! فرصة كانت في الشباك خلاص!','تسديدة قوية بس برّه! الجماهير مسكت راسها!','قريبة! سنتيمترات بس عن الهدف!','دي كانت فرصة العمر… ضاعت!','الكورة عدّت العارضة بشعرة! آه يا قلبي!'],
save:['تصدّي خرافي من الحارس! 🧤 شالها من الشباك!','الحارس قال لأ! تصدّي يستاهل التصفيق!','يا سلام على الحارس! رد فعل من عالم تاني!','كورة كانت داخلة… والحارس طار وشالها!','تصدّي الموسم! الجماهير واقفة تصفق!'],
kickoff:['انطلقت المباراة! ⚽ يلا يا بطل، ورّينا لعبك!','صافرة البداية… والحماس في أعلى مستوى!','بدأت الحكاية! تسعين دقيقة من المتعة!','الكورة اتحركت… والمدرجات كلها عيونها عليك!'],
half:['نهاية الشوط الأول! استراحة قصيرة ونكمل الحكاية ⏸️','صافرة الشوط الأول… لسه الماتش ما خلصش!','انتهى الشوط الأول، والشوط التاني هيبقى نار!'],
full:['صافرة النهاية! 🏁 مباراة هتفضل في الذاكرة!','انتهت المباراة! شكراً على المتعة يا أبطال!','خلاص… الحكم صفّر، والجماهير بتصفق للفريقين!','نهاية المباراة! دي كانت ليلة كروية بجد!'],
corner:['ركلة ركنية! فرصة خطيرة جاية 🚩','كورنر! الكل طالع في المنطقة… خلي بالك!','ركنية جديدة، والضغط بيزيد!','ركنية! الكل في المنطقة، دي لحظة الخطر!'],
foul:['خطأ! الحكم وقّف اللعب ✋','فاول واضح… اللعب هيقف لحظة!','تدخل عنيف، والحكم ما ترددش!','خطأ تكتيكي… الحكم شافها على طول!'],
offside:['تسلل! 🚩 الراية اترفعت في آخر لحظة!','أوفسايد! كان متقدم بخطوة واحدة بس!','الحكم المساعد قال تسلل… الفرحة اتأجلت!'],
penalty:['ركلة جزاء! 😱 لحظة تحبس الأنفاس!','بينالتي! الملعب كله واقف على رجليه!','ركلة جزاء! دي لحظة الأعصاب الحديد!'],
card:['بطاقة من الحكم! 🟨 لازم يهدّي لعبه شوية!','إنذار! التدخل ده كان زيادة عن اللزوم!','الحكم طلّع البطاقة… خلي بالك من اللي جاي!'],
sub:['تبديل! دم جديد نازل الملعب 🔄','تغيير تكتيكي… نشوف هيعمل إيه!','تبديل جديد، نشوف تأثيره على الماتش!'],
attack:['هجمة خطيرة! ⚡ الدفاع بيتراجع!','الضغط بيزيد… دي لحظة الخطر!','هجمة سريعة! الجماهير وقفت على رجليها!','بنقرب من المرمى… يلا يا بطل!'],
clearance:['تشتيت في الوقت المناسب! 🛡️','إبعاد مهم من قلب المنطقة!','الدفاع صاحي! الكورة اتشالت بعيد!']};
const bags={},lastLine={};
function shuffled(pool){const a=pool.slice();
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}
 return a}
/* live-match context index.html never passes: minute/score/scorer/conceded, read-only.
   Only trusted in the goal state, so mini-game goals keep the celebratory lines. */
function goalCtx(opt){
 const ctx={minute:opt.minute,name:opt.name,score:opt.score,
            equalizer:opt.equalizer,winner:opt.winner,late:opt.late,against:opt.against};
 try{
  const M=(typeof LM!=='undefined'&&LM)||(window.__M&&window.__M());
  if(M&&M.state==='goal'&&M.sc){
   const ut=(M.P&&M.P[M.ctrl]&&M.P[M.ctrl].t!=null)?M.P[M.ctrl].t:0;
   if(ctx.minute==null&&M.dur>0)ctx.minute=Math.min(90,Math.floor(M.t/M.dur*90));
   if(ctx.score==null)ctx.score=M.sc[0]+' - '+M.sc[1];
   if(ctx.against==null&&M.concede!=null)ctx.against=(M.concede===ut);
   if(!ctx.against){
    if(ctx.equalizer==null)ctx.equalizer=(M.sc[0]===M.sc[1]);
    if(ctx.winner==null)ctx.winner=(Math.abs(M.sc[0]-M.sc[1])===1&&ctx.minute>=80);
   }
   const sc=M.ball&&M.ball.last;
   if(ctx.name==null&&sc&&typeof sc.nm==='string'&&sc.nm&&!ctx.against)ctx.name=sc.nm;
  }
 }catch(e){}
 return ctx}
function pickLine(cat,opt){
 opt=opt||{};let key=cat,ctx=opt;
 if(cat==='goal'){ctx=goalCtx(opt);
  if(ctx.against)key='goalAgainst';
  else if(ctx.hattrick||ctx.winner)key='goalWin';
  else if(ctx.equalizer)key='goalEq';
  else if(ctx.late||ctx.minute>=85)key='goalLate'}
 const pool=LINES[key]||LINES[cat]||[LBL[cat]||''];
 if(!bags[key]||!bags[key].length){
  bags[key]=shuffled(pool);
  /* never repeat the previous line across a reshuffle (pop() takes the tail) */
  if(pool.length>1&&bags[key][bags[key].length-1]===lastLine[key]){
   const t=bags[key][bags[key].length-1];bags[key][bags[key].length-1]=bags[key][0];bags[key][0]=t}}
 let line=bags[key].pop();lastLine[key]=line;
 if(ctx.name&&(cat==='goal'||cat==='miss'||cat==='save'))line=line+' — '+ctx.name;
 if(ctx.score&&(cat==='goal'||cat==='full'||cat==='half'))line=line+'  ('+ctx.score+')';
 return line}
const S={man:null,manErr:0,manFailAt:0,clips:{},busy:{},clipBag:{},cur:null,curPri:0,
         lastAt:0,lastCat:{},cap:null,capT:0,capPri:0,capUntil:0,capCat:'',capSince:0,ready:false,duckT:0};
function on(){
 /* ST.comm is the settings source of truth; legend_comm is its persisted mirror.
    commentary.js loads after the first applySet(), so ST must win when present. */
 try{if(window.ST&&window.ST.comm!=null)return !!window.ST.comm}catch(e){}
 try{const v=localStorage.getItem('legend_comm');return v===null?true:v==='1'}catch(e){return true}}
function setOn(v){v=!!v;try{localStorage.setItem('legend_comm',v?'1':'0')}catch(e){}
 if(!v)stop();else S.lastAt=0}
function duck(v){window.__commDuck=v?1:0;
 clearTimeout(S.duckT);
 /* safety: a clip that never fires onended must not duck the crowd forever */
 if(v)S.duckT=setTimeout(()=>{duck(false)},9000)}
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
 /* reading time scales with line length, clamped so it never lingers */
 const dur=Math.max(big?4200:3000,Math.min(6000,1800+t.length*55));
 d.style.opacity='1';S.capPri=PRI[cat]||0;S.capCat=cat;S.capSince=Date.now();S.capUntil=S.capSince+dur;
 clearTimeout(S.capT);S.capT=setTimeout(hideCap,dur)}
function hideCap(){S.capPri=0;S.capUntil=0;S.capCat='';try{if(S.cap)S.cap.style.opacity='0'}catch(e){}}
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
 /* shipped state has no manifest: remember the failure instead of a 404 per category.
    Retry at most every 5 minutes (e.g. clips deployed mid-session). */
 if(S.manFailAt&&Date.now()-S.manFailAt<300000)return Promise.reject(new Error('manifest unavailable'));
 S.manP=fetch(MAN,{cache:'force-cache'}).then(r=>{if(!r.ok)throw new Error('manifest '+r.status);return r.json()})
  .then(j=>{S.man=norm(j);S.ready=true;S.manP=null;return S.man})
  .catch(e=>{S.manErr++;S.manFailAt=Date.now();S.manP=null;throw e});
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
function clipVol(){ /* voice clips obey the master slider; 0 = caption only */
 try{const m=window.ST&&window.ST.master;return m==null?1:Math.max(0,Math.min(1,+m||0))}catch(e){return 1}}
function play(cat,list,opt){
 if(!list||!list.length)return false;
 if(!S.clipBag[cat]||!S.clipBag[cat].length)S.clipBag[cat]=shuffled(list.map((_,i)=>i));
 const a=list[S.clipBag[cat].pop()];
 const vol=clipVol();
 try{a.currentTime=0;a.volume=vol;
  if(vol>0){const p=a.play();if(p&&p.catch)p.catch(()=>{})}}catch(e){return false}
 S.cur=vol>0?a:null;S.curPri=vol>0?(PRI[cat]||0):0;S.lastAt=Date.now();
 if(vol>0)duck(true);
 showCap(a.__t||pickLine(cat,opt),cat);
 a.onended=()=>{if(S.cur===a){S.cur=null;S.curPri=0;duck(false);hideCap()}};
 a.onerror=()=>{if(S.cur===a){S.cur=null;S.curPri=0;duck(false);hideCap()}};
 return true}
function emit(cat,opt){
 try{
  if(!on())return false;
  if(CATS.indexOf(cat)<0)return false;
  const pri=PRI[cat]||0,now=Date.now();
  if(CD[cat]&&S.lastCat[cat]&&now-S.lastCat[cat]<CD[cat])return false;
  const capLive=S.capUntil>now;
  const finalWhistle=(cat==='full'||cat==='half');         /* never buried under a goal caption */
  if(S.cur&&pri<=S.curPri&&!finalWhistle)return false;     /* voice clip playing */
  if(capLive&&pri<S.capPri&&!finalWhistle)return false;    /* lesser event, caption busy */
  if(capLive&&pri===S.capPri&&cat===S.capCat)return false;/* same event repeating */
  if(capLive&&pri===S.capPri&&now-S.capSince<2200)return false; /* let equal events be read */
  /* global anti-spam gap, except genuine upgrades (goal, card-over-foul, penalty…) */
  if(now-S.lastAt<1200&&!(capLive&&pri>S.capPri)&&cat!=='goal'&&cat!=='full')return false;
  if(S.cur&&(pri>S.curPri||finalWhistle))stop();
  S.lastCat[cat]=now;S.lastAt=now;
  const c=S.clips[cat];
  if(c&&c.length)return play(cat,c,opt);
  /* No cached clips: show the Arabic text call right away (never wait on a
     fetch that may 404), and warm the clip cache for later events. If clips
     do exist they take over from the next event, so nothing doubles up. */
  showCap(pickLine(cat,opt),cat);
  if(!c)loadCat(cat);
  return true;
 }catch(e){return false}}
window.COMM={emit:emit,setEnabled:setOn,enabled:on,ready:()=>S.ready,
 debug:()=>({man:!!S.man,err:S.manErr,cats:Object.keys(S.clips),cur:S.cur?S.cur.src:'',pri:S.curPri,capCat:S.capCat,duck:!!window.__commDuck,on:on()}),
 stop:stop,preload:loadCat,line:pickLine};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
