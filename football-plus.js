/* football-plus.js — EL6 تطوير شامل: ٣٦ شكل شوت + مقوسة ماغنوس + مخرج حركات أدوار
   + لاعبك في المؤتمر + لمسات ملعب/ديزاين. Pure logic exported for Node tests. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.FPLUS=api;})
(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* 36 shot styles: power/lift/curve(spin rad/s)/pose(skty)/family */
const FAM=[['مقوسة',1.0,.45,1.5],['قوية',1.35,.18,.05],['لوب',.72,1.5,.1],['أرضية',1.18,.04,.25],['خارجية',1.02,.32,-1.35],['دقيقة',.88,.38,.95]];
const NAMES=['مقوسة R2','مقوسة بعيدة','مقوسة قريبة','مقوسة علوية','مقوسة أرضية','مقوسة مزدوجة',
'صاروخية','قوية علوية','قوية أرضية','قوية مباشرة','قوية بالرأس','قوية جانبية',
'لوب الحارس','لوب ناعمة','لوب بعيدة','لوب قريبة','لوب مقوسة','لوب ساقطة',
'أرضية زاحفة','أرضية سريعة','أرضية مقوسة','أرضية قوية','أرضية دقيقة','أرضية مرتدة',
'خارجية يمين','خارجية يسار','خارجية قوية','خارجية مقوسة','خارجية علوية','خارجية أرضية',
'دقيقة زاوية','دقيقة بعيدة','دقيقة قريبة','دقيقة علوية','دقيقة أرضية','دقيقة هادئة'];
const SHOTS=NAMES.map((name,i)=>{const f=FAM[Math.floor(i/6)],k=i%6;
 return{id:'shot'+i,name,family:f[0],power:+(f[1]*(0.94+k*0.025)).toFixed(3),
 lift:+(f[2]*(0.9+k*0.06)).toFixed(3),curve:+(f[3]*(0.85+k*0.09)).toFixed(3),
 pose:[1,7,9,10,1,9][Math.floor(i/6)],dur:0.9+ (k%3)*0.25};});
/* Magnus curve: rotate velocity by spin, decaying; returns new vx,vy */
function magnus(vx,vy,spin,dt){const w=spin*dt,c=Math.cos(w),s=Math.sin(w);
 return{vx:vx*c-vy*s,vy:vx*s+vy*c,spin:spin*Math.exp(-dt*0.55)};}
function applyShot(ball,style,side){if(!ball||!style)return ball;
 const sp=Math.hypot(ball.vx,ball.vy);if(sp<40)return ball;
 const dir=side==null?(ball.vx>=0?1:-1):side;
 ball.vx*=style.power;ball.vy*=style.power;
 ball.vh=Math.max(ball.vh||0,sp*0.32*style.lift);
 ball.cv={w:style.curve*dir*1.15,t:style.dur};ball.fin=Math.abs(style.curve)>0.6;
 ball._fplus=style.id;return ball;}
/* Role animation director: pure decision from match state */
function rolePose(p,ball,now){
 if(!p)return null;const sp=Math.hypot(p.vx||0,p.vy||0);
 const bd=ball?Math.hypot(ball.x-p.x,ball.y-p.y):999;
 const bsp=ball?Math.hypot(ball.vx||0,ball.vy||0):0;
 if(p.gk){ if(bsp>150&&bd<190)return{pose:'keeper-dive',skty:7,hit:.45,slide:true,dir:(ball.x>=p.x?1:-1)};
   if(bd<70)return{pose:'keeper-set',skty:10}; return{pose:'keeper-ready',skty:0};}
 if(p.lunge>0)return{pose:p.slide?'slide-tackle':'standing-tackle',skty:7};
 if(p.hit>0)return{pose:'fall',skty:9};
 if(ball&&ball.own===p)return{pose:sp>70?'sprint-dribble':sp>25?'jog-dribble':'shield',skty:sp>70?1:10};
 const def=p.role==='DF'||p.pos==='CB'||p.pos==='DF';
 if(def&&bd<90)return{pose:'jockey',skty:9};
 if(sp<8)return{pose:'idle-stand',skty:0};
 if(sp<30)return{pose:'walk',skty:0};
 if(sp<62)return{pose:'jog',skty:0};
 return{pose:'sprint',skty:0};}
const api={SHOTS,magnus,applyShot,rolePose,clamp};
if(typeof document==='undefined')return api;
/* ---------- browser hooks ---------- */
let sel=+(localStorage.getItem('el6_shot_style')||0)%SHOTS.length;
function toast2(t){try{if(window.toast)toast(t)}catch(e){}}
function ensureBtn(){const mo=document.getElementById('mo');if(!mo||document.getElementById('fplusShot'))return;
 const b=document.createElement('button');b.id='fplusShot';
 b.style.cssText='position:absolute;right:8px;top:64px;z-index:9;padding:6px 10px;border-radius:999px;border:1px solid #3dd9ff88;background:#04121fd9;color:#baf3ff;font:900 12px system-ui;backdrop-filter:blur(5px)';
 const upd=()=>b.textContent='🌀 '+SHOTS[sel].name+' ('+(sel+1)+'/36)';
 b.onclick=()=>{sel=(sel+1)%SHOTS.length;localStorage.setItem('el6_shot_style',sel);upd();toast2('شكل الشوت: '+SHOTS[sel].name)};
 upd();mo.appendChild(b);
 const v=document.createElement('div');v.id='fplusVig';
 v.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:2;background:radial-gradient(circle at 50% 42%,transparent 55%,rgba(2,8,18,.38) 100%)';
 mo.appendChild(v);}
let lastShotAt=0,lastOwn=null;
function tick(){try{ensureBtn();
 const M=window.__M&&window.__M();if(!M||!M.ball)return;
 const B=M.ball,now=performance.now();
 if(B.own)lastOwn=B.own;
 const sp=Math.hypot(B.vx||0,B.vy||0);
 /* fresh shot by user player: apply selected style once */
 if(!B.own&&lastOwn&&lastOwn.user&&sp>130&&now-lastShotAt>900&&B._fplusAt!==lastOwn){
   applyShot(B,SHOTS[sel],B.vx>=0?1:-1);B._fplusAt=lastOwn;lastShotAt=now;
   if(lastOwn.skT<=0){lastOwn.skty=SHOTS[sel].pose;lastOwn.skT=.5;lastOwn.skDur=.5}
   toast2('🌀 '+SHOTS[sel].name);}
 if(B.own)B._fplusAt=null;
 /* Magnus decay while curved */
 if(B.cv&&B.cv.t>0){const m=magnus(B.vx,B.vy,B.cv.w,1/60);B.vx=m.vx;B.vy=m.vy;B.cv.w=m.spin}
 /* role poses (visual hooks only) */
 (M.P||[]).forEach(p=>{const r=rolePose(p,B,now);if(!r)return;p._pose=r.pose;
   if(r.pose==='keeper-dive'&&!(p.hit>0)){p.hit=.4;p.lunge=Math.max(p.lunge||0,.35);p.slide=true;p.sd=r.dir}
   if(r.pose==='jockey'&&p.skT<=0&&Math.random()<.01){p.skty=9;p.skT=.35;p.skDur=.35}});
 }catch(e){}}
setInterval(tick,50);
/* press conference: your player, by name, front and centre */
function pressBadge(){try{
 const els=document.querySelectorAll('.pp-wall,.pp-bar,[class*="press"]');
 let name='لاعبك';try{const raw=localStorage.getItem('legend_career')||localStorage.getItem('lc_save')||'';
  const o=raw?JSON.parse(raw):null;if(o&&o.name)name=o.name;}catch(e){}
 if(window.AVATAR&&window.AVATAR.name)name=window.AVATAR.name;
 els.forEach(el=>{if(el.querySelector&&!el.querySelector('.fplus-press')){
  const d=document.createElement('div');d.className='fplus-press';
  d.style.cssText='position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:8;background:linear-gradient(135deg,#0b2a4a,#123f6e);color:#fff;border:1px solid #ffd23f88;border-radius:999px;padding:7px 16px;font:900 14px system-ui;box-shadow:0 8px 24px #0009;white-space:nowrap';
  d.textContent='🎙️ '+name+' — نجم المؤتمر';el.appendChild(d);}});
}catch(e){}}
setInterval(pressBadge,800);
api.selected=()=>SHOTS[sel];api.select=i=>{sel=((i%36)+36)%36;localStorage.setItem('el6_shot_style',sel);return SHOTS[sel]};
return api;});
