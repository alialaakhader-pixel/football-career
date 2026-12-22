/* football-plus.js v6 — keeper reads/commits (no telepathic sprint), real shot heights, aim respected
   v4 — مكافئات أصلية لإحساس Full Time (من غير نسخ كودها: مش مفتوحة المصدر)
   v4: طقس (مطر/غروب/كشافات) بيأثر على انزلاق الكورة والانزلاقات، إعادة هدف
   مرسومة من تسجيل حقيقي لمواضع اللاعبين والكورة، كاميرا بث تسبق الكورة،
   وتقرير شوتة بالسرعة والزاوية. كلها كود أصلي عندنا.
   v3 — إصلاح الشوت والحارس وشكل الكورة
   v3 (user: «اي كورة بتتشات شكلها وحش واي شوته بتروح في ايد الحارس»):
   engine auto-caught every shot <=285 u/s (normal shots are 220-285) and
   saveChance base was ~.92; index.html now routes sp>170 through a
   realistic saveChance and holds far less. Here: shots are placed to the
   far corner from the keeper, ball scaled to real size, glowing trail tamed.
   Fixes vs v1 (user: «فيه بعض مشاكل في الشوت»):
   1) No double Magnus: v1 rotated the ball in its own 50ms timer AND the
      engine physics rotated B.cv every frame -> curve was ~2x and jerky.
      v2 only sets B.cv once (engine integrates it), pre-rotating velocity
      by -angle/2 so the ball still ends on the aimed spot.
   2) Power/lift recalibrated: v1 multiplied an already-aimed shot by up to
      1.35 and set vh = speed*0.32*lift (up to ~144) -> ballooned over bar.
      v2 scales 0.86..1.16 and solves vh from distance so the ball arrives
      at the style's target height at the goal, clamped.
   3) Shot detection: v1 fired on any fast ball from the user (passes and
      clearances too). v2 requires speed, direction toward opponent goal,
      and no pass receiver.
   4) Curve bends toward goal centre (inside-foot) or away (outside-foot),
      not by the sign of vx.
   Plus: role animation director, crowd/floodlight atmosphere, press badge. */
(function(root,factory){const api=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.FPLUS=api;})
(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const G=109.7, MAXV=380, U=11.18;/* v8: gravity/unit match engine BP (11.18 u/m) */
/* family: [name, power, aimHeightAtGoal, curveAngleRad] */
const FAM=[['مقوسة',0.94,20,0.40,74],['قوية',1.14,12,0.03,58],['لوب',0.80,21,0.06,96]/* v8: lob aim height under the real bar (27u) across all steps */,
['أرضية',1.06,3,0.10,20],['خارجية',0.96,17,-0.38,70],['دقيقة',0.90,19,0.26,68]];/* v6: real target heights, top corner exists (was all 0.16-0.76m) */
const NAMES=['مقوسة R2','مقوسة بعيدة','مقوسة قريبة','مقوسة علوية','مقوسة أرضية','مقوسة مزدوجة',
'صاروخية','قوية علوية','قوية أرضية','قوية مباشرة','قوية بالرأس','قوية جانبية',
'لوب الحارس','لوب ناعمة','لوب بعيدة','لوب قريبة','لوب مقوسة','لوب ساقطة',
'أرضية زاحفة','أرضية سريعة','أرضية مقوسة','أرضية قوية','أرضية دقيقة','أرضية مرتدة',
'خارجية يمين','خارجية يسار','خارجية قوية','خارجية مقوسة','خارجية علوية','خارجية أرضية',
'دقيقة زاوية','دقيقة بعيدة','دقيقة قريبة','دقيقة علوية','دقيقة أرضية','دقيقة هادئة'];
const SHOTS=NAMES.map((name,i)=>{const f=FAM[Math.floor(i/6)],k=i%6;
 return{id:'shot'+i,name,family:f[0],
  /* v8: perceptible steps (power ~3.8%/step, aimH 7%, curve 12%;
     was 1.2%/4%/7% — six near-identical degrees per family) */
  power:+(f[1]*(0.91+k*0.038)).toFixed(3),
  aimH:+Math.min(24.5,f[2]*(0.82+k*0.07)).toFixed(2),
  curve:+(f[3]*(0.70+k*0.12)).toFixed(3),
  pose:[1,7,9,10,1,9][Math.floor(i/6)],vhCap:f[4]};});
function rotate(vx,vy,a){const c=Math.cos(a),s=Math.sin(a);
 return{vx:vx*c-vy*s,vy:vx*s+vy*c};}
/* Apply a shot style to a ball the engine already aimed at goal.
   ctx: {PW,PH} pitch size. Returns true if applied. */
function applyShot(ball,style,ctx){
 if(!ball||!style)return false;
 if(ball.chip||ball.fin)return false;/* v8: never overwrite a native chip/finesse */
 const PW=(ctx&&ctx.PW)||760,PH=(ctx&&ctx.PH)||1140;
 let sp=Math.hypot(ball.vx||0,ball.vy||0);
 if(sp<150)return false;
 /* power: modest scale, hard cap so physics cap never distorts direction */
 const target=Math.min(sp*style.power,MAXV),k=target/sp;
 ball.vx*=k;ball.vy*=k;sp=target;
 /* distance/time to the goal line the ball is heading for */
 const goalY=ball.vy<0?0:PH;
 const dist=Math.abs(goalY-ball.y);
 const T=clamp(dist/Math.max(sp,1),0.12,1.6);
 /* solve launch height so ball arrives near style.aimH at goal */
 ball.h=ball.h==null?1.5:ball.h;
 ball.vh=clamp((style.aimH-ball.h+0.5*G*T*T)/T,2,style.vhCap||88);
 if(style.family==='لوب'){ball.chip=true;ball.chipOver=false;ball.lob=0}/* v10: a style chip is a placed lob, not the native chip's random over-the-bar flag */
 /* placement: bend the aim toward the far corner from the keeper so a
    shot is not fired straight into his hands (stick aim alone centres it) */
 const gk=ctx&&ctx.gk;
 if(gk&&style.family!=='لوب'){
  const goalY2=ball.vy<0?0:PH;
  const side=gk.x>=PW/2?-1:1;
  const tx=PW/2+side*36; /* v8: inside the real post (half-goal = 41) */
  const dx=tx-ball.x,dy=goalY2-ball.y,dl=Math.hypot(dx,dy)||1;
  const cur=Math.atan2(ball.vy,ball.vx),want=Math.atan2(dy,dx);
  let da=want-cur;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
  const rot=rotate(ball.vx,ball.vy,da*.4);/* v10: .65 erased most of the player's aim/error; .4 still favours the far corner */
  ball.vx=rot.vx;ball.vy=rot.vy;
 }
 /* curve: set once, engine integrates; never stack on native finesse */
 if(Math.abs(style.curve)>0.05&&!ball.cv){
  const dx=PW/2-ball.x;
  const bendSign=(dx>=0?1:-1)*(ball.vy<0?1:-1);
  const a=style.curve*bendSign;
  const pre=rotate(ball.vx,ball.vy,-a/2);
  ball.vx=pre.vx;ball.vy=pre.vy;
  const Tc=clamp(T,0.35,1.1);
  ball.cv={w:a/Tc,t:Tc};ball.fin=true;
 }
 ball._fplus=style.id;return true;
}
function isUserShot(ball,lastOwn,ctrl){
 /* v10: the 36 shot styles only ever fired for the career protagonist
    (lastOwn.user); in quick/UT matches the controlled shooter got none of
    them. The controlled player counts too. */
 if(!ball||ball.own||!lastOwn||!(lastOwn.user||lastOwn===ctrl))return false;
 if(ball.recv||ball._fpDone)return false;
 const sp=Math.hypot(ball.vx||0,ball.vy||0);
 if(sp<165)return false;
 /* toward opponent goal: team 0 attacks -y, team 1 attacks +y */
 return lastOwn.t===0?ball.vy<-60:ball.vy>60;
}
/* Role animation director: richer, realistic decisions per role */
function rolePose(p,ball){
 if(!p)return null;
 const sp=Math.hypot(p.vx||0,p.vy||0);
 const bd=ball?Math.hypot(ball.x-p.x,ball.y-p.y):999;
 const bsp=ball?Math.hypot(ball.vx||0,ball.vy||0):0;
 if(p.gk){
  if(bsp>150&&bd<210)return{pose:'keeper-dive',skty:7,hit:.45,slide:true,
   dir:ball.vx>25?1:ball.vx<-25?-1:(ball.x>=p.x?1:-1)};
  if(ball&&ball.own&&bd<120)return{pose:'keeper-rush',skty:1};
  if(bd<80)return{pose:'keeper-set',skty:10};
  return{pose:'keeper-ready',skty:0};}
 if(p.cel>0)return{pose:'celebrate',skty:1};
 if(p.lunge>0)return{pose:p.slide?'slide-tackle':'standing-tackle',skty:7};
 if(p.hit>0)return{pose:'fall',skty:9};
 if(ball&&ball.own===p)return{pose:sp>70?'sprint-dribble':sp>25?'jog-dribble':'shield',
  skty:sp>70?1:10};
 const def=p.role==='DF'||p.pos==='CB'||p.pos==='DF';
 if(def&&bd<70&&bsp>170)return{pose:'block',skty:9};
 if(def&&bd<95)return{pose:'jockey',skty:9};
 if(!def&&bd<60&&ball&&ball.own&&ball.own.t!==p.t)return{pose:'press',skty:1};
 if(sp<8)return{pose:'idle-stand',skty:0};
 if(sp<30)return{pose:'walk',skty:0};
 if(sp<62)return{pose:'jog',skty:0};
 return{pose:'sprint',skty:0};}

/* ---- v4 original equivalents: weather, replay, broadcast cam, shot report ---- */
const WEATHER={flood:{id:'flood',label:'💡 كشافات',frictionCut:0},
 evening:{id:'evening',label:'🌇 غروب',frictionCut:.06},
 rain:{id:'rain',label:'🌧️ مطر',frictionCut:.35}};/* v8: frictionCut = share of rolling friction removed; slide/hold claims dropped (were never wired) */
function weatherMods(id){return WEATHER[id]||WEATHER.flood;}
/* v8 rain: grounded loose ball keeps more pace because rolling friction
   is cut by frictionCut — a per-second effect (dt-scaled), NOT x1.06 every
   tick (that rocketed a 100 u/s ball to the 320 cap in ~2s). The ball
   still slows down, it just skids longer. Engine DECEL = 33 u/s^2. */
function applyWeatherBall(ball,mode,dt){
 if(!ball||ball.own)return false;const m=weatherMods(mode);
 if(!m.frictionCut||(ball.h||0)>2)return false;
 const sp=Math.hypot(ball.vx||0,ball.vy||0);
 if(sp<40||sp>=320)return false;
 const add=33*m.frictionCut*clamp(dt||1/30,.004,.1);
 const k=Math.min((sp+add)/sp,320/sp);ball.vx*=k;ball.vy*=k;return k>1;}
/* ring buffer of match frames for goal replay (positions only) */
function makeReplay(cap){const frames=[];cap=cap||70;
 return{push(f){frames.push(f);while(frames.length>cap)frames.shift();},
  frames:()=>frames.slice(),clear:()=>{frames.length=0;},size:()=>frames.length};}
function frameOf(M){if(!M||!M.ball)return null;
 return{bx:M.ball.x,by:M.ball.y,bh:M.ball.h||0,
  ps:(M.P||[]).map(p=>({x:p.x,y:p.y,t:p.t,gk:!!p.gk}))};}
function goalScored(prev,sc){if(!prev||!sc)return -1;
 if(sc[0]>prev[0])return 0;if(sc[1]>prev[1])return 1;return -1;}
/* broadcast camera: lead the ball by its velocity, damped (no jitter).
   v12: blend in the controlled player so he is never left out of frame,
   cap the lead, and clamp the target inside the pitch. */
function camLead(cam,ball,dt,PW,PH,ctrl){
 if(!cam||!ball)return cam;
 PW=PW||760;PH=PH||1140;/* v8: real pitch dims (was stale 648x1000 clamps) */
 let lx=ball.x+(ball.own?0:(ball.vx||0)*.34),ly=ball.y+(ball.own?0:(ball.vy||0)*.34);
 const ld=Math.hypot(lx-ball.x,ly-ball.y);
 if(ld>95){lx=ball.x+(lx-ball.x)*95/ld;ly=ball.y+(ly-ball.y)*95/ld}
 const d=ctrl?Math.hypot(ball.x-ctrl.x,ball.y-ctrl.y):0;
 const w=!ctrl?1:d<120?.58:d<260?.68:.78;
 const tx=clamp(w*lx+(1-w)*(ctrl?ctrl.x:lx),35,PW-35);
 const ty=clamp(w*ly+(1-w)*(ctrl?ctrl.y:ly),35,PH-35);
 const k=clamp((dt||.033)*3.2,0,1);
 cam.x+=(tx-cam.x)*k;cam.y+=(ty-cam.y)*k;return cam;}
/* v12 replay card: small corner card, hard duration cap. The old card was
   a full-screen overlay with a 324x300 minimap in the centre and could
   still be up after kickoff, covering live play while the clock ran. */
const REPLAY_MAX_MS=3600,REPLAY_CARD_W=168,REPLAY_CARD_H=196;
/* shot feedback: speed + how far from keeper (placement quality) */
function shotReport(ball,gk){
 const sp=Math.hypot(ball.vx||0,ball.vy||0);
 const kmh=Math.round(sp/U*3.6);/* v8: u/s -> m/s at 11.18 u/m -> km/h (was sp*.36, ~12% high) */
 let place='في النص';
 if(gk){const d=Math.abs(ball.x-gk.x);
  place=d>90?'زاوية بعيدة 🎯':d>45?'بعيدة عن الحارس':'قريبة من الحارس';}
 return{kmh,place,label:'⚽ '+kmh+' كم/س — '+place};}

const api={SHOTS,applyShot,isUserShot,rolePose,rotate,clamp,WEATHER,weatherMods,applyWeatherBall,makeReplay,frameOf,goalScored,camLead,shotReport,REPLAY_MAX_MS,REPLAY_CARD_W,REPLAY_CARD_H};
if(typeof document==='undefined')return api;
/* ---------------- browser layer ---------------- */
let sel=0;try{sel=parseInt(localStorage.getItem('el6_shot_style'),10)||0}catch(e){}
sel=((sel%36)+36)%36;
function toast2(t){try{if(window.toast)toast(t)}catch(e){}}
const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function ensureUI(){
 const mo=document.getElementById('mo');if(!mo)return;
 if(!document.getElementById('fplusShot')){
  const b=document.createElement('button');b.id='fplusShot';
  b.setAttribute('aria-label','تغيير شكل الشوت');
  b.style.cssText='position:absolute;right:8px;top:64px;z-index:9;padding:7px 11px;'+
   'border-radius:999px;border:1px solid #3dd9ff88;background:#04121fd9;color:#baf3ff;'+
   'font:900 12px system-ui;backdrop-filter:blur(5px);min-height:36px';
  const upd=()=>{const s=SHOTS[sel];
   b.textContent='🌀 '+s.name+' ('+(sel+1)+'/36)';};
  b.onclick=()=>{sel=(sel+1)%36;
   try{localStorage.setItem('el6_shot_style',sel)}catch(e){}
   upd();toast2('شكل الشوت: '+SHOTS[sel].name+' — '+SHOTS[sel].family);};
  upd();mo.appendChild(b);}
 if(!document.getElementById('fplusAtmo')){
  const v=document.createElement('div');v.id='fplusAtmo';
  v.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:2;'+
   'background:'+
   'radial-gradient(ellipse 70% 34% at 50% -6%,rgba(190,225,255,.20),transparent 70%),'+
   'repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 46px,transparent 46px 92px),'+
   'radial-gradient(circle at 50% 42%,transparent 55%,rgba(2,8,18,.40) 100%)';
  mo.appendChild(v);
  if(!reduced){
   const c=document.createElement('div');c.id='fplusCrowd';
   c.style.cssText='position:absolute;left:0;right:0;top:0;height:26px;z-index:3;'+
    'pointer-events:none;opacity:.55;overflow:hidden;white-space:nowrap;'+
    'font-size:15px;line-height:26px;text-align:center;'+
    'background:linear-gradient(180deg,rgba(4,10,24,.75),transparent)';
   c.textContent='👏 🎉 👏 📣 👏 🎉 👏 📣 👏 🎉 👏 📣 👏 🎉 👏 📣 👏 🎉 👏';
   mo.appendChild(c);
   if(!document.getElementById('fplusStyle')){
    const st=document.createElement('style');st.id='fplusStyle';
    st.textContent='@keyframes fpWave{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}'+
     '#fplusCrowd{animation:fpWave 1.6s ease-in-out infinite}';
    document.head.appendChild(st);}}}}
let weather='flood';try{weather=localStorage.getItem('el6_weather')||'flood'}catch(e){}
if(!WEATHER[weather])weather='flood';
const replay=makeReplay(70);let prevSc=null,replayAt=0,lastFrameAt=0;
let _wxKey='';
function applyWeatherLook(){
 const mo=document.getElementById('mo');if(!mo)return;
 let ov=document.getElementById('fplusWeather');
 if(!ov){ov=document.createElement('canvas');ov.id='fplusWeather';
  ov.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4';
  mo.appendChild(ov);}
 const W=mo.clientWidth||800,H=mo.clientHeight||450;
 /* v11: this ran every 33ms tick — full-canvas clear + gradient/110 rain
    strokes even for static weather and in menus. Redraw only on change;
    rain animates at ~15fps, which reads the same. */
 const _k=weather+'|'+W+'x'+H+'|'+(weather==='rain'&&!reduced?Math.floor(performance.now()/66):0);
 if(_k===_wxKey&&ov.width===W&&ov.height===H)return;
 _wxKey=_k;
 if(ov.width!==W||ov.height!==H){ov.width=W;ov.height=H;}
 const c=ov.getContext('2d');c.clearRect(0,0,W,H);
 if(weather==='evening'){const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'rgba(255,140,60,.20)');g.addColorStop(.6,'rgba(255,90,40,.05)');
  g.addColorStop(1,'rgba(20,10,40,.18)');c.fillStyle=g;c.fillRect(0,0,W,H);}
 if(weather==='rain'&&!reduced){
  c.strokeStyle='rgba(190,220,255,.55)';c.lineWidth=1.4;c.beginPath();
  const t=performance.now()/9;
  for(let i=0;i<110;i++){const x=((i*97+t*1.7)%(W+40))-20;
   const y=((i*61+t*7)%(H+30))-15;
   c.moveTo(x,y);c.lineTo(x-4,y+13);}
  c.stroke();
  c.fillStyle='rgba(30,60,110,.10)';c.fillRect(0,0,W,H);}
 const b=document.getElementById('fplusWeatherBtn');
 if(b)b.textContent=weatherMods(weather).label;}
function ensureWeatherBtn(){
 const mo=document.getElementById('mo');if(!mo)return;
 if(!document.getElementById('fplusWeatherBtn')){
  const b=document.createElement('button');b.id='fplusWeatherBtn';
  b.setAttribute('aria-label','تغيير الطقس');
  b.style.cssText='position:absolute;right:8px;top:106px;z-index:9;padding:7px 11px;'+
   'border-radius:999px;border:1px solid #ffd23f88;background:#1a1204d9;color:#ffe9a8;'+
   'font:900 12px system-ui;min-height:36px';
  b.onclick=()=>{const order=['flood','evening','rain'];
   weather=order[(order.indexOf(weather)+1)%3];
   try{localStorage.setItem('el6_weather',weather)}catch(e){}
   applyWeatherLook();
   toast2(weather==='rain'?'🌧️ مطر: الكورة بتتزحلق أطول على الأرض':
    weather==='evening'?'🌇 ماتش غروب':'💡 تحت الكشافات');};
  mo.appendChild(b);}
 applyWeatherLook();}
function showReplay(team){
 const mo=document.getElementById('mo');const frames=replay.frames();
 if(!mo||!mo.classList.contains('show')||frames.length<8)return; /* v11: goal replay could pop over the post-match screens */
 const M0=window.__M&&window.__M();
 if(M0&&M0.state&&M0.state!=='goal')return; /* v12: never cover live play */
 let ov=document.getElementById('fplusReplay');
 if(ov)ov.remove();
 ov=document.createElement('div');ov.id='fplusReplay';
 ov.style.cssText='position:absolute;left:8px;top:48px;z-index:11;width:'+REPLAY_CARD_W+'px;'+
  'display:flex;flex-direction:column;align-items:center;padding:8px;border-radius:14px;'+
  'background:rgba(2,10,20,.78);border:1px solid #ffd23f66;box-shadow:0 6px 20px #000a';
 ov.innerHTML='<div style="font:900 13px system-ui;color:#ffd23f;text-shadow:0 2px 8px #000">'+
  '📺 إعادة الهدف'+(team===0?' ⚽':'')+'</div>'+
  '<canvas width="148" height="132" style="margin-top:6px;border-radius:10px;'+
  'border:1px solid #ffd23f55;background:#0a5c2e"></canvas>'+
  '<button type="button" id="fplusReplaySkip" aria-label="تخطي إعادة الهدف" '+
  'style="margin-top:7px;width:100%;min-height:44px;border-radius:999px;border:2px solid #fff8;'+
  'background:#e22;color:#fff;font:900 14px system-ui;cursor:pointer">⏭ تخطي الإعادة</button>';
 mo.appendChild(ov);
 /* v12: hold match clock + stats (possession counters live in stats)
    for the whole card; restored values are the goal-moment snapshot. */
 const hold=M0?{t:M0.t,stats:M0.stats?Object.assign({},M0.stats):null}:null;
 let done=false;
 const finish=()=>{if(done)return;done=true;if(ov.parentNode)ov.remove()};
 ov.querySelector('#fplusReplaySkip').onclick=finish;
 const cv=ov.querySelector('canvas'),c=cv.getContext('2d');
 const W=148,H=132;
 let i=0;const t0=performance.now();
 const draw=()=>{
  if(done||!document.body.contains(ov))return;
  const M=window.__M&&window.__M();
  if(M&&M.state&&M.state!=='goal'){finish();return} /* kickoff: card goes, clock runs again */
  if(M&&hold){M.t=hold.t;if(M.stats&&hold.stats)Object.assign(M.stats,hold.stats)}
  const f=frames[Math.min(i,frames.length-1)];
  c.fillStyle='#0a5c2e';c.fillRect(0,0,W,H);
  c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=1.5;
  c.strokeRect(7,7,W-14,H-14);c.beginPath();c.moveTo(7,H/2);c.lineTo(W-7,H/2);c.stroke();
  c.beginPath();c.arc(W/2,H/2,16,0,7);c.stroke();
  const _pt=(typeof window!=='undefined'&&window.__pitch)||{};const sx=x=>7+x/(_pt.PW||760)*(W-14),sy=y=>7+y/(_pt.PH||1140)*(H-14);
  f.ps.forEach(pl=>{c.fillStyle=pl.gk?'#ffd23f':pl.t===0?'#3dd9ff':'#ff5a5a';
   c.beginPath();c.arc(sx(pl.x),sy(pl.y),pl.gk?3:2.4,0,7);c.fill();});
  c.fillStyle='#fff';c.beginPath();
  c.arc(sx(f.bx),sy(f.by),2.8+(f.bh||0)*.08,0,7);c.fill();
  c.strokeStyle='#111';c.stroke();
  i=Math.min(frames.length-1,i+Math.max(1,Math.round(frames.length/110))); /* ~1.8s playback */
  if(performance.now()-t0<REPLAY_MAX_MS-500)requestAnimationFrame(draw);
  else setTimeout(finish,500);};
 requestAnimationFrame(draw);
 setTimeout(finish,REPLAY_MAX_MS);}
let lastOwn=null,lastShotAt=0,ballFixed=false;
function fixBallLook(){
 try{
  const G=window.G3D;if(!G||!G._ball)return;
  if(!ballFixed){ballFixed=true;
   G._ball.scale.setScalar(1); /* v6: g3d ball is real size now */
   (G.trail||[]).forEach(m=>{m.scale.setScalar(1);
    if(m.material)m.material.opacity*=.35;});
  }
 }catch(e){}
}
function tick(){
 try{
  /* v11: no match on screen = no work. The loop used to build UI, redraw
     weather and scan players behind every menu at 30fps. */
  const _mo=document.getElementById('mo');
  if(!_mo||!_mo.classList.contains('show')){
   if(tick._was){tick._was=false;replay.clear();prevSc=null;lastOwn=null;_wxKey='';} /* v11: no stale replay frames/score leaking into the next match */
   return;}
  tick._was=true;
  ensureUI();ensureWeatherBtn();fixBallLook();
  const M=window.__M&&window.__M();if(!M||!M.ball)return;
  const B=M.ball,now=performance.now();
  if(now-lastFrameAt>90){lastFrameAt=now;const f=frameOf(M);if(f)replay.push(f);}
  if(prevSc===null&&M.sc)prevSc=M.sc.slice();
  const gt=goalScored(prevSc,M.sc);
  if(gt>=0&&now-replayAt>3000){replayAt=now;setTimeout(()=>showReplay(gt),900);}/* v12: card ends inside the goal state, never over live play */
  if(M.sc)prevSc=M.sc.slice();
  const _pt=window.__pitch||{};const _dt=clamp((now-(tick._last||now))/1000,.008,.1);tick._last=now;
  if(M.cam)camLead(M.cam,B,.033,_pt.PW||M.PW,_pt.PH||M.PH,M.P&&M.P[M.ctrl]);
  applyWeatherBall(B,weather,_dt);
  if(B.own){lastOwn=B.own;B._fpDone=false;}
  if(isUserShot(B,lastOwn,M.P&&M.P[M.ctrl])&&now-lastShotAt>700){
   const _gk=(M.P||[]).find(q=>q.gk&&lastOwn&&q.t!==lastOwn.t);
   if(B.chip||B.fin){/* v8: native chip/finesse keeps its flight — name+report only */
    B._fpDone=true;lastShotAt=now;
    toast2('🌀 '+SHOTS[sel].name+' · '+shotReport(B,_gk).label);}
   else if(applyShot(B,SHOTS[sel],{gk:_gk,PW:_pt.PW||M.PW,PH:_pt.PH||M.PH})){
    B._fpDone=true;lastShotAt=now;
    if(lastOwn.skT<=0){lastOwn.skty=SHOTS[sel].pose;
     lastOwn.skT=.5;lastOwn.skDur=.5;}
    toast2('🌀 '+SHOTS[sel].name+' · '+shotReport(B,_gk).label);}}
  (M.P||[]).forEach(p=>{const r=rolePose(p,B);if(!r)return;p._pose=r.pose;
   if(r.pose==='keeper-dive'&&!p._fpDive){
    p._fpDive=true;p.sd=r.dir;p.gkDiveT=Math.max(p.gkDiveT||0,.5);/* v6: dive pose, no trip/slide */
    setTimeout(()=>{p._fpDive=false},1200);}
   if((r.pose==='jockey'||r.pose==='block')&&p.skT<=0&&Math.random()<.012){
    p.skty=9;p.skT=.35;p.skDur=.35;}});
 }catch(e){}
}
/* rAF-throttled: smooth on tablet, pauses when tab hidden */
let lastT=0;
function loop(t){requestAnimationFrame(loop);
 if(t-lastT<33)return;lastT=t;tick();}
requestAnimationFrame(loop);
/* press conference: your player front and centre, camera flashes */
let _pbRaw=null,_pbName='لاعبك';
function pressBadge(){
 try{
  if(document.hidden)return;
  const els=document.querySelectorAll('.pp-wall,.pp-bar,[class*="press"]');
  if(!els.length)return; /* v11: was JSON-parsing the whole career save every 900ms forever, press screen or not */
  let name='لاعبك';
  try{const raw=localStorage.getItem('legend_career_v1')||
   localStorage.getItem('lc_save')||'';
   if(raw===_pbRaw)name=_pbName;
   else{_pbRaw=raw;const o=raw?JSON.parse(raw):null;name=(o&&o.name)||'لاعبك';_pbName=name;}}catch(e){}
  if(window.AVATAR&&window.AVATAR.name)name=window.AVATAR.name;
  els.forEach(el=>{
   if(el.querySelector&&!el.querySelector('.fplus-press')){
    const d=document.createElement('div');d.className='fplus-press';
    d.style.cssText='position:absolute;left:50%;top:12px;transform:translateX(-50%);'+
     'z-index:8;background:linear-gradient(135deg,#0b2a4a,#123f6e);color:#fff;'+
     'border:1px solid #ffd23f88;border-radius:999px;padding:7px 16px;'+
     'font:900 14px system-ui;box-shadow:0 8px 24px #0009;white-space:nowrap';
    d.textContent='🎙️📸 '+name+' — نجم المؤتمر';
    el.appendChild(d);}});
 }catch(e){}
}
setInterval(pressBadge,900);
api.selected=()=>SHOTS[sel];
api.select=i=>{sel=((i%36)+36)%36;
 try{localStorage.setItem('el6_shot_style',sel)}catch(e){}
 return SHOTS[sel];};
return api;});
