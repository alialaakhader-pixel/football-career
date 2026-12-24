/* FIFA-style touch controls: remap, size, position, opacity, sensitivity. Saved per device. */
(function(){
const KEY='legend_ctl2';
/* Every button has two faces (FC-Mobile style): with the ball / without it.
   CTX[action] = [attackFace, defenceFace], face = [label, svgIcon, colour, darkText?].
   Hand-drawn inline SVG icons, no emoji. */
const ICO={
shoot:'<svg width="27" height="27" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#fff"/><path d="M12 7l3 2.2-1.1 3.6h-3.8L9 9.2z" fill="#14181f"/><path d="M12 3v4M20 9l-5 .2M17 19l-3.1-3.2M7 19l3.1-3.2M4 9l5 .2" stroke="#14181f" stroke-width="1.6"/></svg>',
tackle:'<svg width="26" height="26" viewBox="0 0 24 24"><circle cx="9" cy="15.5" r="5.2" fill="#fff"/><path d="M9 12.8l2 1.5-.8 2.4H7.8L7 14.3z" fill="#14181f"/><path d="M12.5 2.5l3.2 6.2 5.3 2.1-1.2 3.4-6.4-1.3-3-6.1z" fill="#fff"/></svg>',
pass:'<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h15M13 5l7 7-7 7"/></svg>',
press:'<svg width="25" height="25" viewBox="0 0 24 24"><path d="M12 1.8c.8 4.2-4.6 6.4-4.6 11a4.9 4.9 0 0 0 9.8 0c0-2.1-1-3.8-2.2-5.4-.3 1.3-1 2.2-2.1 2.8.7-3-.1-6.2-.9-8.4z" fill="#fff"/></svg>',
through:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 20 4"/><path d="M11 4h9v9"/><circle cx="5" cy="19" r="1.4" fill="currentColor" stroke="none"/></svg>',
slide:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="6.5" r="2.7" fill="#fff" stroke="none"/><path d="M7.5 9.5 13 14l8 3M13 14l-3.5 5"/><path d="M2.5 20.5h9M5.5 17h6" stroke-width="2"/></svg>',
skill:'<svg width="25" height="25" viewBox="0 0 24 24"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" fill="#fff"/></svg>',
jockey:'<svg width="25" height="25" viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.5 9-8 11C7.5 20 4 16 4 11V5z" fill="#fff"/><path d="M8.4 12l2.5 2.5 4.7-5" fill="none" stroke="#14181f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
sprint:'<svg width="25" height="25" viewBox="0 0 24 24"><path d="M13 2 5 14h6l-1 8 9-13h-6z" fill="currentColor"/></svg>',
clear:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="16" r="5" fill="#fff" stroke="none"/><path d="M8 13.4l1.9 1.4-.7 2.2H6.8l-.7-2.2z" fill="#14181f" stroke="none"/><path d="M12.5 11.5 20 4M14.5 3.5H20V9"/></svg>',
switch:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 9a8 8 0 0 1 13.4-3.2L20 8M19.5 15a8 8 0 0 1-13.4 3.2L4 16"/><path d="M20 3v5h-5M4 21v-5h5"/></svg>',
lob:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20C4 9 12 4 20 5"/><path d="M15 2l5 3-3.6 4.2"/></svg>',
power:'<svg width="24" height="24" viewBox="0 0 24 24"><path d="M13 2 5 14h6l-1 8 9-13h-6z" fill="#fff"/></svg>',
curve:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20C4 8 14 4 20 5"/><path d="M15 2l5 3-4 4"/></svg>',
driven:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l7 6-7 6M12 6l7 6-7 6"/></svg>',
short:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
slow:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>'};
const CTX={
shoot:[['شوت',ICO.shoot,'#ff6a3d'],['افتكاك',ICO.tackle,'#e83a4d']],
pass:[['تمرير',ICO.pass,'#2fbf71'],['ضغط',ICO.press,'#ff7a1a']],
through:[['بينية',ICO.through,'#35b6ff'],['انزلاق',ICO.slide,'#c2255c']],
skill:[['مهارة',ICO.skill,'#9b5cff'],['احتواء',ICO.jockey,'#159a8c']],
sprint:[['سرعة',ICO.sprint,'#e6f060',1],['تشتيت',ICO.clear,'#3a6fe8']],
switch:[['تبديل',ICO.switch,'#667aab'],['تبديل',ICO.switch,'#667aab']],
lob:[['لوب',ICO.lob,'#45b8ff'],['تشتيت',ICO.clear,'#3a6fe8']],
power:[['باور شوت',ICO.power,'#ff3d3d'],['افتكاك',ICO.tackle,'#e83a4d']],
curve:[['منحنية',ICO.curve,'#3dd9ff'],['انزلاق',ICO.slide,'#c2255c']],
driven:[['قوية',ICO.driven,'#ffa13d'],['ضغط',ICO.press,'#ff7a1a']],
short:[['قصيرة',ICO.short,'#8fd0ff'],['ضغط',ICO.press,'#ff7a1a']],
slow:[['تبطيء',ICO.slow,'#58a9d6'],['تبطيء',ICO.slow,'#58a9d6']]};
const ACT={};for(const k in CTX)ACT[k]=CTX[k][0];
const DEF={joy:{s:1,x:0,y:-46,o:1,sens:1,dead:9,vib:1,stickSprint:1},b:{bShoot:{a:'shoot',s:1,x:0,y:0,o:1},bPass:{a:'pass',s:1,x:0,y:0,o:1},bSk1:{a:'skill',s:1,x:0,y:0,o:1},bSk2:{a:'lob',s:1,x:0,y:0,o:1,h:0},bRun:{a:'sprint',s:1,x:0,y:0,o:1},bPow:{a:'power',s:.9,x:0,y:0,o:1,h:1},bCur:{a:'curve',s:.9,x:0,y:0,o:1,h:1},bThr:{a:'through',s:.9,x:0,y:0,o:1,h:1},bThrough:{a:'through',s:1,x:0,y:0,o:1},bSwitch:{a:'switch',s:1,x:0,y:0,o:1},bSlow:{a:'slow',s:1,x:0,y:0,o:1}}};
/* possession = the controlled player owns the ball (same test index.html uses);
   re-read on every tickCtx (60ms) so faces flip the moment possession changes */
function ownBall(){try{return typeof LM!=='undefined'&&!!LM&&LM.ball.own===LM.P[LM.ctrl]}catch(e){return true}}
function ctxFace(a,own){const c=CTX[a];return c?c[own?0:1]:ACT[a]}
let C;try{C=JSON.parse(localStorage.getItem(KEY));}catch(e){}
if(!C||typeof C!=='object'||!C.b||typeof C.b!=='object')C=JSON.parse(JSON.stringify(DEF));
/* v10: a corrupt/imported config (unknown action, NaN, x=99999) used to throw
   inside apply() every 60ms or park a button off-screen forever. Clamp all. */
const _cl=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?Math.max(a,Math.min(b,v)):d};
for(const k in DEF.b){const c=Object.assign({},DEF.b[k],(C.b[k]&&typeof C.b[k]==='object')?C.b[k]:{});
 if(!CTX[c.a])c.a=DEF.b[k].a;c.s=_cl(c.s,.6,1.35,1);c.o=_cl(c.o,.25,1,1);c.x=_cl(c.x,-140,140,0);c.y=_cl(c.y,-140,140,0); /* v12: 1.8x / +-220px parked buttons over each other or off-screen */c.h=c.h?1:0;C.b[k]=c}
for(const k in C.b)if(!DEF.b[k])delete C.b[k];
C.joy=Object.assign({},DEF.joy,(C.joy&&typeof C.joy==='object')?C.joy:{});
C.joy.s=_cl(C.joy.s,.6,1.4,1);C.joy.o=_cl(C.joy.o,.25,1,1);C.joy.x=_cl(C.joy.x,-120,120,0);C.joy.y=_cl(C.joy.y,-120,120,-46);C.joy.sens=_cl(C.joy.sens,.6,1.6,1);C.joy.dead=_cl(C.joy.dead,0,24,9);C.joy.vib=C.joy.vib?1:0;C.joy.stickSprint=C.joy.stickSprint===0?0:1;
if(!C.jv){C.jv=1;if(!C.joy.y)C.joy.y=-46}
let _saveT=0;const saveNow=()=>{clearTimeout(_saveT);try{localStorage.setItem(KEY,JSON.stringify(C))}catch(e){}};
const save=()=>{clearTimeout(_saveT);_saveT=setTimeout(saveNow,200)}; /* v13: slider drag wrote per tick */
addEventListener('pagehide',saveNow);
const buzz=p=>{if(window.CTL11)CTL11.buzz(p);else try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const syncSpr=()=>{if(window.CTL11)CTL11.syncSprint(IN);else IN.sprint=!!(IN.sprintBtn||IN._joySprint)};
const $=s=>document.querySelector(s);let edit=false;
let lastOwn=null,_sensSync=null;
function apply(){
 const own=ownBall(),flip=lastOwn!==null&&own!==lastOwn;lastOwn=own;
 const btEl=document.getElementById('bTackle');if(btEl&&btEl.style.display!=='none')btEl.style.display='none'; /* افتكاك lives on the shoot button now */
 const j=$('#joy');if(j){const jk=[C.joy.x,C.joy.y,C.joy.s,C.joy.o,edit?1:0].join('|');
  if(j.__ck!==jk){j.__ck=jk;j.style.transform=`translate(${C.joy.x}px,${C.joy.y}px) scale(${C.joy.s})`;j.style.transformOrigin='center';j.style.opacity=C.joy.o;j.style.outline=edit?'3px dashed #ffd24a':'';j.style.outlineOffset='4px'}
  if(window.ST){if(_sensSync!==null&&ST.joy!==_sensSync&&ST.joy!==C.joy.sens){C.joy.sens=_cl(ST.joy,.6,1.6,1);save()}ST.joy=C.joy.sens;_sensSync=C.joy.sens}
  if(window.CTL11)CTL11.setCfg({dead:C.joy.dead,vib:C.joy.vib,stickSprint:C.joy.stickSprint,sens:C.joy.sens})}
 for(const id in C.b){const b=document.getElementById(id),c=C.b[id];if(!b)continue;const A=ctxFace(c.a,own);
  const bk=[c.a,own?1:0,edit?1:0,c.h,c.x,c.y,c.s,c.o].join('|');
  if(b.__ck!==bk){b.__ck=bk;
  b.style.display=(c.h&&!edit)?'none':'';b.style.outline=edit?'2px dashed #ffffff99':'';b.style.transform=`translate(${c.x}px,${c.y}px) scale(${c.s})`;b.style.transformOrigin='center';b.style.opacity=c.o;
  b.style.background=`radial-gradient(circle at 35% 28%,#ffffff66,${A[2]}d9 52%,${A[2]}a6)`;b.style.border='2px solid #ffffffc4';b.style.color=A[3]?'#18200a':'#fff';b.style.textShadow=A[3]?'none':'0 1px 3px #000a';/* v13: no backdrop-filter on touch buttons (tablet GPU) */b.style.boxShadow=`inset 0 2px 6px #ffffff55,inset 0 -8px 16px #0005,0 8px 22px #000a,0 0 20px ${A[2]}55`}
  b.dataset.ctx=own?'atk':'def';
  const sub=(c.a==='skill'&&own)?'<span class="ctxsub">رينبو مطولًا</span>':'';
  const hh=`<span class="ctxface"><span class="ctxico">${A[1]}</span><span class="ctxlbl">${A[0]}</span>${sub}</span>`;
  if(b.__h!==hh){b.__h=hh;b.innerHTML=hh;b.setAttribute('aria-label',c.a==='switch'?'تبديل لاعب':(c.a==='skill'&&own?'مهارة — اضغط مطولًا للرينبو فليك':A[0]));b.title=b.getAttribute('aria-label')}
  if(flip&&!edit&&!c.h){b.classList.remove('ctxflip');void b.offsetWidth;b.classList.add('ctxflip');clearTimeout(b.__flipTm);b.__flipTm=setTimeout(()=>b.classList.remove('ctxflip'),400)}}
}
/* mapped actions via capture so the original handlers never fire.
   Every button has several jobs (FC-Mobile style):
   tap = main action, hold = stronger version, double-tap = alternative,
   flick/swipe = direction version (FLICK below), and all of them change
   when you do not have the ball. */
/* تشتيت only does something in doClear's contexts (poke range / loose ball
   close in our half). Outside them the button must sprint at once, not sit
   dead for the 380ms hold timer while the carrier runs away. */
function clearPlausible(){try{
 const c=LM.P[LM.ctrl],B=LM.ball;if(!c||c.gk||(c.clearCd||0)>0)return false;
 const depth=PH-B.y,d=Math.hypot(B.x-c.x,B.y-c.y);
 if(B.own&&B.own.t!==0)return d<=28&&depth<=PH*.40;
 if(!B.own)return d<=38&&depth<=PH*.55&&(B.h||0)<=20;
 return false}catch(e){return true}}
function fire(a,down){
 const own=ownBall();
 if(a==='sprint'){if(down){if(!own&&clearPlausible()){IN.clearBall=true;return}IN.sprintBtn=true;syncSpr()}else{IN.sprintBtn=false;syncSpr()}return}
 if(a==='slow'){IN.slowBtn=!!down;return}
 if(a==='switch'){if(down){const n=performance.now();if(window.CTL11&&!CTL11.switchGate(IN._swAt,n))return;IN._swAt=n;IN.switch=true;buzz(15)}return}
 if(!down)return;
 if(!own){ /* defending: tap = the face you see */
  if(a==='shoot'||a==='power')IN.tackle=true;
  else if(a==='through'||a==='curve')IN.slideTackle=true;
  else if(a==='pass'||a==='driven'||a==='short')IN.press=true;
  else if(a==='lob'||a==='sprint')IN.clearBall=true;
  else if(a==='skill')IN.switch=true;
  return}
 if(a==='shoot')IN.shoot=true;else if(a==='pass')IN.pass=true;else if(a==='lob')IN.sk2=true;
 else if(a==='skill'){/* pro skills (pro-skills.js): stick direction picks the move —
   fwd=nutmeg, back=drag&spin, side=double touch, diagonal=reverse elastico,
   neutral=contextual. Without PSK loaded the legacy contextual skill fires. */
  const g=window.PSK&&PSK.gesture('skill','tap',{x:IN.x,y:IN.y},true);
  if(g)IN.proSkill={id:g.id,src:'tap'};else IN.sk1=true}
 else if(a==='through')IN.pthr=true;else if(a==='driven')IN.pdrv=true;else if(a==='short')IN.pshort=true;else if(a==='power')IN.pow=true;else if(a==='curve')IN.crv=true;
}
function fireHold(a){
 const own=ownBall();
 if(!own){if(a==='shoot'||a==='power')IN.slideTackle=true;else if(a==='through'||a==='curve'||a==='lob')IN.clearBall=true;else IN.press=true;return}
 if(a==='shoot'||a==='power')IN.pow=true;
 else if(a==='pass')IN.pass2='lob';
 else if(a==='skill')IN.skill2='rainbow';
 else if(a==='lob'){if(window.PSK)IN.proSkill={id:'reverseElastico',src:'hold'};else IN.pass2='hlob'}
 else if(a==='through')IN.pass2='hlob';
 else fire(a,true);
}
function fireDouble(a){
 const own=ownBall();
 if(!own){if(a==='shoot'||a==='power')IN.slideTackle=true;else if(a==='through'||a==='curve'||a==='lob')IN.clearBall=true;else if(a==='pass'||a==='driven'||a==='short')IN.press=true;else IN.switch=true;return}
 if(a==='shoot')IN.shot2='chip';
 else if(a==='pass')IN.pass2='short';
 else if(a==='lob'){if(window.PSK)IN.proSkill={id:'doubleTouch',src:'double'};else IN.pass2='short'}
 else if(a==='skill'){if(window.PSK)IN.proSkill={id:'doubleRoulette',src:'double'};else IN.skill2='roulette'}
 else if(a==='through')IN.pdrv=true;
 else fire(a,true);
}
function pressEnd(b,a,ok){
 const now=performance.now(),dur=now-(b.__downAt||now);
 IN.chargeAt=0;
 if(a==='skill'&&IN.jockey){IN.jockey=false;if(!ok)return;
  if(dur>=380){buzz(25);b.__lastTap=0;return}
  if(b.__lastTap&&now-b.__lastTap<340){IN.switch=true;b.__lastTap=0;return}
  b.__lastTap=now;return}
 if(!ok)return;
 IN.chargeFrac=Math.min(1,dur/380);/* v10: hold time charges the shot/pass (bar was decoration) */
 const _pk=window.CTL11?CTL11.pressKind(dur,b.__lastTap,now):(dur>=380?'hold':(b.__lastTap&&now-b.__lastTap<340?'double':'tap'));
 if(_pk==='hold'){IN.chargeFrac=1;buzz(25);fireHold(a);b.__lastTap=0;return}
 if(_pk==='double'){fireDouble(a);b.__lastTap=0;return}
 b.__lastTap=now;fire(a,true);
}

/* 4-arrow flick menu on pass and shoot buttons */
const FLICK={pass:{up:['lob','لوب/عرضية'],down:['drv','قوية أرضية'],left:['hlob','عالية قوية'],right:['short','قصيرة']},through:{up:['hlob','بينية عالية'],down:['drv','بينية قوية'],left:['short','بينية قصيرة'],right:['thr','بينية سريعة']},skill:{up:['heelOverHead','كعب فوق الرأس'],down:['dragSpin','سحب ولف'],left:['sharpCut','قطع حاد يسار'],right:['sharpCut','قطع حاد يمين']},lob:{up:['heelOverHead','كعب فوق الرأس'],down:['doubleTouch','لمسة مزدوجة'],left:['bodyDribble','مراوغة بالجسم'],right:['sharpCut','قطع حاد']},shoot:{up:['chip','لوب مرفوعة'],right:['drv','أرضية قوية'],left:['feint','تمويه'],down:['crv','منحنية']}};
const FLICK_DEF={shoot:'انزلاق',pass:'ضغط',through:'تشتيت',skill:'تبديل',lob:'تبديل'};
/* legacy flick results when pro-skills.js is not loaded yet: buttons never go dead */
const FLICK_LEGACY={skill:{up:'push',down:'back',left:'sl',right:'sr'},lob:{up:'hlob',down:'short',left:'hlob',right:'short'}};
let flk=null;
function flDir(f,e){const dx=e.clientX-f.x0,dy=e.clientY-f.y0;if(window.CTL11)return CTL11.flickDir(dx,dy);if(Math.hypot(dx,dy)<30)return null;return Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')}
function showFl(f){if(f.el)return;const r=f.b.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,m=FLICK[f.act],R=r.width/2+22,S=40;const el=document.createElement('div');el.style.cssText='position:fixed;left:0;top:0;z-index:90;pointer-events:none;font-family:inherit';
 const rot={up:0,right:90,down:180,left:270},P={up:[0,-R],down:[0,R],left:[-R,0],right:[R,0]};const W=innerWidth,H=innerHeight,FW=84,FH=58; /* v12: 64px circles clipped long flick labels */
 el.innerHTML=Object.keys(P).map(k=>{const x=Math.max(2,Math.min(W-FW-2,cx+P[k][0]-FW/2)),y=Math.max(2,Math.min(H-FH-2,cy+P[k][1]-FH/2));
 return `<div data-k="${k}" style="position:fixed;left:${x}px;top:${y}px;width:${FW}px;height:${FH}px;padding:3px 4px;box-sizing:border-box;text-align:center;border-radius:16px;overflow:hidden;background:#0b1630d9;border:2px solid #ffffffcc;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 10px 26px #000b,0 0 18px #ffd24a33;backdrop-filter:blur(6px);transition:transform .12s ease,background .12s ease"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffd24a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${rot[k]}deg)"><path d="M12 20V5M5 11l7-7 7 7"/></svg><span style="font-size:10px;font-weight:800;line-height:1.2;margin-top:1px;overflow-wrap:break-word">${ownBall()?m[k][1]:(FLICK_DEF[f.act]||m[k][1])}</span></div>`}).join('');
 document.body.appendChild(el);f.el=el}
function hiFl(f,k){if(!f.el)return;f.el.querySelectorAll('[data-k]').forEach(d=>{const on=d.dataset.k===k;d.style.background=on?'#ffd24a':'#0b1630d9';d.style.color=on?'#000':'#fff';d.firstChild.style.stroke=on?'#000':'#ffd24a';d.style.transform=on?'scale(1.2)':''})}
function startFlick(b,e){flk={b,act:b.__a,x0:e.clientX,y0:e.clientY,el:null,tm:0};b.__fl=flk;try{b.setPointerCapture(e.pointerId)}catch(_){}}
function moveFlick(b,e){const f=b.__fl;if(!f)return;const k=flDir(f,e);if(k)showFl(f);if(k&&k!==f.k)buzz(6);f.k=k;hiFl(f,k)}
function endFlick(b,e,ok){const f=b.__fl;b.__fl=null;flk=null;if(!f)return;clearTimeout(f.tm);if(f.el)f.el.remove();if(!ok)return;const k=flDir(f,e);
 const own=ownBall();
 if(!k){pressEnd(f.b,f.act,true);return}
 const m=FLICK[f.act][k][0];
 if(!own){if(f.act==='shoot')IN.slideTackle=true;else if(f.act==='pass')IN.press=true;else if(f.act==='through')IN.clearBall=true;else IN.switch=true;return}
 if(f.act==='pass'||f.act==='through')IN.pass2=m;
 else if(f.act==='skill'||f.act==='lob'){
  if(window.PSK)IN.proSkill={id:m,src:'flick'};
  else if(f.act==='skill')IN.skill2=FLICK_LEGACY.skill[k];
  else IN.pass2=FLICK_LEGACY.lob[k]}
 else IN.shot2=m}
function wire(){
 for(const id in C.b){const b=document.getElementById(id);if(!b||b.__w)continue;b.__w=1;
  const dn=e=>{e.stopImmediatePropagation();e.preventDefault();if(edit)return;
   if(b.__pid!=null&&b.__pid!==e.pointerId)return;/* v10: second finger on the same button must not restart its tap/hold clock */
   b.__pid=e.pointerId;try{b.setPointerCapture(e.pointerId)}catch(_){}/* v10: capture so sliding off never cancels or sticks */
   b.classList.add('dn');b.style.filter='brightness(1.35)';b.__a=C.b[id].a;b.__downAt=performance.now();const _c=C.b[id];b.style.transform=`translate(${_c.x}px,${_c.y}px) scale(${_c.s}) scale(.93)`;
   if(b.__a!=='switch')buzz(8);
   if(b.__a==='slow'){fire('slow',true);return}
   if(b.__a==='switch'){fire('switch',true);return}
   if(b.__a==='sprint'){const now=performance.now(),own=ownBall();if(b.__lastTap&&now-b.__lastTap<340){if(own)IN.skill2='push';else IN.press=true;b.__lastTap=0}else b.__lastTap=now;
    fire('sprint',true); /* attacking: sprint now. defending: تشتيت sets IN.clearBall on press */
    if(!own){clearTimeout(b.__holdTm);b.__holdTm=setTimeout(()=>{IN.sprintBtn=true;syncSpr()},380)} /* keep holding = sprint */
    return}
   if(b.__a==='skill'&&!ownBall()){IN.jockey=true;return}
   if(ownBall()&&/^(shoot|pass|through|lob)$/.test(b.__a))IN.chargeAt=performance.now();
   if(FLICK[b.__a])startFlick(b,e)};
  const up=e=>{e.stopImmediatePropagation();if(edit)return;
   if(b.__pid!=null&&e.pointerId!==b.__pid)return;b.__pid=null;
   b.classList.remove('dn');b.style.filter='';const _c2=C.b[id];b.style.transform=`translate(${_c2.x}px,${_c2.y}px) scale(${_c2.s})`;const a=b.__a;b.__a=null;
   if(b.__fl){endFlick(b,e,e.type==='pointerup');return}
   if(!a)return;
   if(a==='sprint'){clearTimeout(b.__holdTm);fire('sprint',false);return}
   if(a==='slow'){fire('slow',false);return}
   if(a==='switch')return;
   pressEnd(b,a,e.type==='pointerup')};
  b.addEventListener('pointermove',e=>{if(b.__fl)moveFlick(b,e)},true);
  /* drag in edit mode */
  b.addEventListener('pointerdown',e=>{if(!edit)return;sel=id;refreshPanel();let sx=e.clientX,sy=e.clientY,ox=C.b[id].x,oy=C.b[id].y;b.setPointerCapture(e.pointerId);
   const mv=ev=>{C.b[id].x=Math.max(-140,Math.min(140,Math.round(ox+ev.clientX-sx)));C.b[id].y=Math.max(-140,Math.min(140,Math.round(oy+ev.clientY-sy)));apply()};const end=()=>{b.removeEventListener('pointermove',mv);b.removeEventListener('pointerup',end);b.removeEventListener('pointercancel',end);saveNow()};b.addEventListener('pointermove',mv);b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end)},true);
  b.addEventListener('pointerdown',dn,true);['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,up,true));
  b.addEventListener('contextmenu',e=>e.preventDefault());
  /* v13: focused button + Space/Enter was dead (pointer-only handlers) */
  b.addEventListener('keydown',e=>{if(edit||e.repeat||(e.key!==' '&&e.key!=='Enter'))return;e.preventDefault();if(b.__pid!=null)return;b.__pid='kbd';b.classList.add('dn');b.__a=C.b[id].a;b.__downAt=performance.now();
   if(b.__a==='slow')fire('slow',true);else if(b.__a==='switch')fire('switch',true);else if(b.__a==='sprint')fire('sprint',true);else if(b.__a==='skill'&&!ownBall())IN.jockey=true;else if(ownBall()&&/^(shoot|pass|through|lob)$/.test(b.__a))IN.chargeAt=performance.now()});
  b.addEventListener('keyup',e=>{if(e.key!==' '&&e.key!=='Enter')return;e.preventDefault();if(b.__pid!=='kbd')return;b.__pid=null;b.classList.remove('dn');const a=b.__a;b.__a=null;if(!a)return;
   if(a==='sprint'){fire('sprint',false);return}if(a==='slow'){fire('slow',false);return}if(a==='switch')return;pressEnd(b,a,true)});
  /* pointerleave must never cancel a touch: on touch screens the browser fires pointerleave on child
     elements before pointerup, which used to kill the flick so shoot/pass/skill did nothing */
  /* v10: pointerleave really never cancels now (the comment above said so
     while the code called up() for every non-flick button: sliding a thumb
     off sprint/slow/power killed the press). Capture delivers the up. */}
 const j=$('#joy');if(j&&!j.__w){j.__w=1;j.addEventListener('pointerdown',e=>{if(!edit)return;e.stopImmediatePropagation();sel='joy';refreshPanel();let sx=e.clientX,sy=e.clientY,ox=C.joy.x,oy=C.joy.y;j.setPointerCapture(e.pointerId);
  try{j.setPointerCapture(e.pointerId)}catch(_){}const mv=ev=>{ev.stopImmediatePropagation();C.joy.x=Math.max(-120,Math.min(120,Math.round(ox+ev.clientX-sx)));C.joy.y=Math.max(-120,Math.min(120,Math.round(oy+ev.clientY-sy)));apply()};const end=()=>{j.removeEventListener('pointermove',mv,true);j.removeEventListener('pointerup',end,true);j.removeEventListener('pointercancel',end,true);save()};j.addEventListener('pointermove',mv,true);j.addEventListener('pointerup',end,true);j.addEventListener('pointercancel',end,true)},true)}
}
let sel='bShoot',panel=null;
const NAMES={joy:'العصا',bShoot:'زر 1',bPass:'زر 2',bSk1:'زر 3',bSk2:'زر 4',bRun:'زر 5',bPow:'زر 6',bCur:'زر 7',bThr:'زر 8',bThrough:'زر 9',bSwitch:'زر 10',bSlow:'زر 11'};
function refreshPanel(){if(!panel)return;const isJ=sel==='joy',c=isJ?C.joy:C.b[sel];
 panel.innerHTML=`<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:center"><b style="color:#ffcf3a">تخصيص التحكم</b>${Object.keys(NAMES).map(k=>`<button data-s="${k}" style="padding:8px 10px;min-height:40px;border-radius:8px;border:1px solid #fff5;background:${k===sel?'#ffcf3a':'#0008'};color:${k===sel?'#000':'#fff'};font-family:inherit;font-size:12px">${NAMES[k]}</button>`).join('')}</div>
 <div style="display:grid;grid-template-columns:auto 1fr auto;gap:4px 8px;align-items:center;margin-top:6px;font-size:12px;direction:rtl">
 ${isJ?'':`<span>الوظيفة</span><select aria-label="وظيفة الزر" id="cA" style="grid-column:2/4;font-family:inherit;padding:3px">${Object.keys(ACT).map(a=>`<option value="${a}" ${c.a===a?'selected':''}>${ACT[a][0]}${CTX[a][1][0]!==ACT[a][0]?' / '+CTX[a][1][0]:''}</option>`).join('')}</select>`}
 ${isJ?'':`<span>إظهار الزر</span><input type=checkbox id="cV" ${c.h?'':'checked'} style="justify-self:start;width:20px;height:20px"><span></span>`}
 <span>الحجم</span><input type=range aria-label="الحجم" id="cS" min=".6" max="${isJ?1.4:1.35}" step=".05" value="${c.s}"><span id="vS">${c.s}</span>
 <span>الشفافية</span><input type=range aria-label="الشفافية" id="cO" min=".25" max="1" step=".05" value="${c.o}"><span id="vO">${c.o}</span>
 ${isJ?`<span>الحساسية</span><input type=range aria-label="الحساسية" id="cH" min=".6" max="1.6" step=".05" value="${c.sens}"><span id="vH">${c.sens}</span>
 <span>المنطقة الميتة</span><input type=range aria-label="المنطقة الميتة" id="cDead" min="0" max="16" step="1" value="${c.dead}"><span id="vDead">${c.dead}</span>
 <span>اهتزاز</span><input type=checkbox id="cVib" ${c.vib?'checked':''} style="justify-self:start;width:20px;height:20px"><span></span>
 <span>سرعة بدفع العصا</span><input type=checkbox id="cSS" ${c.stickSprint?'checked':''} style="justify-self:start;width:20px;height:20px"><span></span>`:''}
 </div><div style="display:flex;gap:8px;justify-content:center;margin-top:6px"><span style="font-size:11px;color:#bcd">اسحب الزر أو العصا لتغيير مكانها</span><button id="cR" style="font-family:inherit;padding:8px 12px;min-height:40px;border-radius:8px;border:1px solid #fff5;background:#0008;color:#fff">إعادة ضبط</button><button id="cD" style="font-family:inherit;padding:8px 14px;min-height:40px;border-radius:8px;border:0;background:#3fd37a;color:#000;font-weight:800">تم</button></div>`;
 const bind=(id,fn,vid)=>{const el=panel.querySelector(id);if(!el)return;el.oninput=()=>{fn(+el.value);if(vid)panel.querySelector(vid).textContent=el.value;apply();save()}};
 bind('#cS',v=>c.s=v,'#vS');bind('#cO',v=>c.o=v,'#vO');bind('#cH',v=>c.sens=v,'#vH');bind('#cDead',v=>c.dead=v,'#vDead');
 const VB=panel.querySelector('#cVib');if(VB)VB.onchange=()=>{c.vib=VB.checked?1:0;apply();save();buzz(15)};
 const SS=panel.querySelector('#cSS');if(SS)SS.onchange=()=>{c.stickSprint=SS.checked?1:0;apply();save()};
 const V=panel.querySelector('#cV');if(V)V.onchange=()=>{c.h=V.checked?0:1;apply();save()};
 const A=panel.querySelector('#cA');if(A)A.onchange=()=>{c.a=A.value;apply();save()};
 panel.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{sel=b.dataset.s;refreshPanel()});
 panel.querySelector('#cR').onclick=()=>{if(isJ)C.joy=Object.assign({},DEF.joy);else C.b[sel]=Object.assign({},DEF.b[sel]);apply();save();refreshPanel()};
 panel.querySelector('#cD').onclick=closeEdit}
let _prevPause=false;
function openEdit(){if(edit)return;edit=true;_prevPause=!!window.__pause;window.__pause=true;panel=document.createElement('div');panel.id='ctlEdit';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','تخصيص التحكم');panel.style.cssText='position:fixed;top:calc(6px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:80;width:min(94vw,460px);max-height:calc(100dvh - 12px);overflow-y:auto;overscroll-behavior:contain;background:linear-gradient(165deg,#16286ae8,#0a1530f2);border:1px solid #ffffff44;border-radius:18px;padding:10px 14px;max-width:min(94vw,460px);color:#fff;font-family:inherit;backdrop-filter:blur(14px);box-shadow:0 24px 60px #000c,inset 0 1px 0 #ffffff2e';document.body.appendChild(panel);refreshPanel();wire();apply()}
function closeEdit(){if(!edit)return;edit=false;window.__pause=_prevPause;apply();if(panel){panel.remove();panel=null}saveNow()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&edit)closeEdit()});
window.openCtlEdit=openEdit;
function mkBtn(){const mo=document.getElementById('mo');if(!mo)return;[['bPow','right:196px;bottom:156px'],['bCur','right:262px;bottom:92px'],['bThr','right:262px;bottom:164px']].forEach(([id,pos])=>{if(document.getElementById(id))return;const b=document.createElement('button');b.id=id;b.className='gb';b.style.cssText='position:absolute;width:56px;height:56px;border-radius:50%;'+pos;mo.appendChild(b)})}
let chargeEl=null;
function tickCtx(){
 const mo=document.getElementById('mo');if(!mo||!mo.classList.contains('show'))return; /* v10: no 60ms work in menus */
 if(!chargeEl){chargeEl=document.createElement('div');chargeEl.id='chargeBar';
  chargeEl.style.cssText='position:absolute;right:22px;bottom:196px;width:96px;height:12px;border-radius:6px;background:#0009;border:1px solid #ffffff88;overflow:hidden;display:none;z-index:9;pointer-events:none';
  chargeEl.innerHTML='<i style="display:block;height:100%;width:0;background:linear-gradient(90deg,#3fd37a,#ffd23f,#ff5d3d)"></i>';mo.appendChild(chargeEl)}
 const ca=(typeof IN!=='undefined')&&IN.chargeAt; /* IN is a const, never on window: the bar was dead */
 if(ca){const f=Math.min(1,(performance.now()-ca)/380);/* bar matches the 380ms hold threshold it charges toward */
  const sb=document.getElementById('bShoot'),mr=mo.getBoundingClientRect();
  if(sb){const r=sb.getBoundingClientRect();chargeEl.style.left=(r.left-mr.left)+'px';chargeEl.style.right='auto';chargeEl.style.width=r.width+'px';chargeEl.style.bottom=(mr.bottom-r.top+10)+'px'}
  chargeEl.style.display='block';chargeEl.firstChild.style.width=(f*100)+'%';
  const full=f>=1;chargeEl.style.boxShadow=full?'0 0 18px #ffd23f,0 6px 18px #000a':'0 6px 18px #000a';
  if(full&&!chargeEl.__full){chargeEl.__full=1;buzz(20)}}
 else{chargeEl.style.display='none';chargeEl.__full=0}
 if(!edit)apply();
}
function init(){mkBtn();const mo=document.getElementById('mo');if(!mo||document.getElementById('bCfg'))return;
 const b=document.createElement('button');b.id='bCfg';b.textContent='تخصيص التحكم';b.style.cssText='position:absolute;left:8px;top:252px;z-index:6;font-size:12px;min-height:40px;padding:8px 12px;border-radius:999px;background:#0a1530b8;border:1px solid #ffffff44;color:#fff;font-family:inherit;backdrop-filter:blur(8px);box-shadow:0 8px 22px #0009,inset 0 1px 0 #ffffff2e';b.onclick=openEdit;mo.appendChild(b);wire();apply()}
const css=document.createElement('style');css.textContent='#bShoot,#bPass,#bSk1,#bSk2,#bRun,#bPow,#bCur,#bThr,#bThrough,#bSwitch,#bSlow{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:0;perspective:320px;transition:filter .1s ease,box-shadow .25s ease,background .25s ease,color .2s ease}.ctxface{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;pointer-events:none;will-change:transform}.ctxico{line-height:0}.ctxlbl{font-size:11.5px;font-weight:900;line-height:1.15;white-space:nowrap}.ctxsub{font-size:8.5px;font-weight:800;line-height:1.1;white-space:nowrap;opacity:.92}.ctxico svg{width:22px;height:22px}#bShoot .ctxico svg{width:28px;height:28px}#bShoot .ctxlbl{font-size:14px}#bPass .ctxlbl{font-size:12.5px}@keyframes ctxFlip{0%{transform:rotateY(92deg) scale(.55);opacity:.15}55%{transform:rotateY(-16deg) scale(1.16);opacity:1}100%{transform:rotateY(0) scale(1);opacity:1}}.ctxflip .ctxface{animation:ctxFlip .34s cubic-bezier(.2,1.35,.4,1)}@keyframes ctxRing{0%{transform:scale(1);opacity:.85}100%{transform:scale(1.32);opacity:0}}.ctxflip::after{content:"";position:absolute;inset:0;border-radius:50%;border:3px solid #ffffffd9;pointer-events:none;animation:ctxRing .38s ease-out forwards}@media (prefers-reduced-motion:reduce){.ctxflip .ctxface,.ctxflip::after{animation:none}}#joy{filter:drop-shadow(0 10px 24px #000a)}#chargeBar{box-shadow:0 6px 18px #000a,0 0 16px #ffd23f44}';document.head.appendChild(css);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)return;
 for(const id in C.b){const b=document.getElementById(id);if(!b)continue;clearTimeout(b.__holdTm);b.__pid=null;b.__a=null;
  if(b.__fl){if(b.__fl.el)b.__fl.el.remove();b.__fl=null}b.classList.remove('dn');b.style.filter=''}
 try{IN.sprintBtn=IN.slowBtn=IN.jockey=false;IN.chargeAt=0;syncSpr()}catch(e){}});
addEventListener('load',()=>{init();wire();
 let _tries=0;const _iv=setInterval(()=>{init();wire();if(++_tries>20||document.getElementById('bCfg'))clearInterval(_iv)},1500); /* v13: was polling forever */
 const _tick=()=>{if(!document.hidden)tickCtx();setTimeout(_tick,60)};_tick()});
})();
