/* football-plus.js v3 — إصلاح الشوت والحارس وشكل الكورة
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
const G=127.5, MAXV=318;
/* family: [name, power, aimHeightAtGoal, curveAngleRad] */
const FAM=[['مقوسة',0.94,11,0.40,58],['قوية',1.14,6,0.03,46],['لوب',0.80,13,0.06,82],
['أرضية',1.06,2.5,0.10,17],['خارجية',0.96,9,-0.38,56],['دقيقة',0.90,10,0.26,52]];
const NAMES=['مقوسة R2','مقوسة بعيدة','مقوسة قريبة','مقوسة علوية','مقوسة أرضية','مقوسة مزدوجة',
'صاروخية','قوية علوية','قوية أرضية','قوية مباشرة','قوية بالرأس','قوية جانبية',
'لوب الحارس','لوب ناعمة','لوب بعيدة','لوب قريبة','لوب مقوسة','لوب ساقطة',
'أرضية زاحفة','أرضية سريعة','أرضية مقوسة','أرضية قوية','أرضية دقيقة','أرضية مرتدة',
'خارجية يمين','خارجية يسار','خارجية قوية','خارجية مقوسة','خارجية علوية','خارجية أرضية',
'دقيقة زاوية','دقيقة بعيدة','دقيقة قريبة','دقيقة علوية','دقيقة أرضية','دقيقة هادئة'];
const SHOTS=NAMES.map((name,i)=>{const f=FAM[Math.floor(i/6)],k=i%6;
 return{id:'shot'+i,name,family:f[0],
  power:+(f[1]*(0.97+k*0.012)).toFixed(3),
  aimH:+(f[2]*(0.9+k*0.04)).toFixed(2),
  curve:+(f[3]*(0.82+k*0.07)).toFixed(3),
  pose:[1,7,9,10,1,9][Math.floor(i/6)],vhCap:f[4]};});
function rotate(vx,vy,a){const c=Math.cos(a),s=Math.sin(a);
 return{vx:vx*c-vy*s,vy:vx*s+vy*c};}
/* Apply a shot style to a ball the engine already aimed at goal.
   ctx: {PW,PH} pitch size. Returns true if applied. */
function applyShot(ball,style,ctx){
 if(!ball||!style)return false;
 const PW=(ctx&&ctx.PW)||648,PH=(ctx&&ctx.PH)||1000;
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
 if(style.family==='لوب')ball.chip=true;
 /* placement: bend the aim toward the far corner from the keeper so a
    shot is not fired straight into his hands (stick aim alone centres it) */
 const gk=ctx&&ctx.gk;
 if(gk&&style.family!=='لوب'){
  const goalY2=ball.vy<0?0:PH;
  const side=gk.x>=PW/2?-1:1;
  const tx=PW/2+side*32; /* inside the post (half-goal = 35) */
  const dx=tx-ball.x,dy=goalY2-ball.y,dl=Math.hypot(dx,dy)||1;
  const cur=Math.atan2(ball.vy,ball.vx),want=Math.atan2(dy,dx);
  let da=want-cur;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
  const rot=rotate(ball.vx,ball.vy,da*.92);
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
function isUserShot(ball,lastOwn){
 if(!ball||ball.own||!lastOwn||!lastOwn.user)return false;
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
const api={SHOTS,applyShot,isUserShot,rolePose,rotate,clamp};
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
let lastOwn=null,lastShotAt=0,ballFixed=false;
function fixBallLook(){
 try{
  const G=window.G3D;if(!G||!G._ball)return;
  if(!ballFixed){ballFixed=true;
   G._ball.scale.setScalar(.76); /* .31m ball -> real .22m */
   (G.trail||[]).forEach(m=>{m.scale.setScalar(.45);
    if(m.material)m.material.opacity*=.22;});
  }
 }catch(e){}
}
function tick(){
 try{
  ensureUI();fixBallLook();
  const M=window.__M&&window.__M();if(!M||!M.ball)return;
  const B=M.ball,now=performance.now();
  if(B.own){lastOwn=B.own;B._fpDone=false;}
  if(isUserShot(B,lastOwn)&&now-lastShotAt>700){
   if(applyShot(B,SHOTS[sel],{gk:(M.P||[]).find(q=>q.gk&&lastOwn&&q.t!==lastOwn.t)})){
    B._fpDone=true;lastShotAt=now;
    if(lastOwn.skT<=0){lastOwn.skty=SHOTS[sel].pose;
     lastOwn.skT=.5;lastOwn.skDur=.5;}
    toast2('🌀 '+SHOTS[sel].name);}}
  (M.P||[]).forEach(p=>{const r=rolePose(p,B);if(!r)return;p._pose=r.pose;
   if(r.pose==='keeper-dive'&&!(p.hit>0)&&!p._fpDive){
    p._fpDive=true;p.hit=.4;p.lunge=Math.max(p.lunge||0,.35);
    p.slide=true;p.sd=r.dir;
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
function pressBadge(){
 try{
  let name='لاعبك';
  try{const raw=localStorage.getItem('legend_career')||
   localStorage.getItem('lc_save')||'';
   const o=raw?JSON.parse(raw):null;if(o&&o.name)name=o.name;}catch(e){}
  if(window.AVATAR&&window.AVATAR.name)name=window.AVATAR.name;
  document.querySelectorAll('.pp-wall,.pp-bar,[class*="press"]').forEach(el=>{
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
