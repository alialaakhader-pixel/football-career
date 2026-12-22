import assert from 'node:assert';import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const idx=read('index.html'),ui4=read('ui4.js'),g3d=read('g3d.js'),fp=read('football-plus.js'),psk=read('pro-skills.js');
let FLASH=0;globalThis.flash=()=>{FLASH++};
const BP=eval('('+idx.match(/const BP=\{[\s\S]*?\n\};/)[0].replace('const BP=','').replace(/;$/,'')+')');
const GP=eval('('+idx.match(/const GP=\{[\s\S]*?\n\};/)[0].replace('const GP=','').replace(/;$/,'')+')');
const PW=760,PH=1140,GW=82,GX0=339,GX1=421,BAR=27,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const FPLUS=require('../football-plus.js'),PSK=require('../pro-skills.js');

/* ---- keeper: dive clock, plane gate, placement (Monte Carlo, seeded) ---- */
assert.match(idx,/function ai\(p,dt\)\{dt=dt\|\|1\/60/,'ai takes real dt');
assert.match(idx,/p\._dive\.t\+=dt/,'dive clock uses dt, not 1/60 per substep');
assert.ok(!idx.includes('p._dive.t+=1/60'),'old double-speed dive clock gone');
assert.match(idx,/Math\.abs\(B\.y-p\.y\)>10\)return/,'fast shot saveable only at keeper plane');
assert.match(idx,/const cn=Math\.min\(1,Math\.abs\(B\.x-PW\/2\)\/\(GW\/2\)\)/,'placement judged vs goal');
let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
function simShot(d,gx,mode='normal'){
 const px=380,py=d,gy=-6,sd={normal:1,pow:1.35,chip:.75}[mode];
 const d0=Math.hypot(gx-px,gy-py);const sp=cl(162+d0*.14+.8*38,168,238)*sd;
 const hs=Math.min(sp*BP.KICK,318),T=Math.max(.12,d0/hs);
 const aimH=mode==='pow'?6:mode==='chip'?9:cl(6+d0*.02,7,14);
 const B={x:px,y:py,h:1.5,vx:(gx-px)/d0*sp*BP.KICK,vy:(gy-py)/d0*sp*BP.KICK,
   vh:cl((aimH-1.5+.5*BP.G*T*T)/T+(mode==='chip'?17:0),3,168),chip:mode==='chip',bnc:0};
 const spot=GP.gkSpot({x:px,y:py,own:{t:0}},1,PW,PH,GX0,GX1);
 const K={x:spot.x,y:spot.y,vx:0,sp:74+75*.16};let dive=null,t=0;
 while(t<2.5){const dt=1/120;t+=dt;const spd=Math.hypot(B.vx,B.vy);
  if(spd>150&&B.vy<-60){if(!dive){const eta0=Math.abs((0-B.y)/(B.vy||1));
    if(eta0<1.6&&Math.abs(B.x+B.vx*eta0-380)<GW*.95)dive={wait:.20+rnd()*.12,tx:null,t:0}}
   if(dive){dive.t+=dt;
    if(dive.wait>0)dive.wait-=dt;
    else{if(dive.tx===null){const eta1=Math.abs((K.y-B.y)/(B.vy||1));
      const err=(rnd()-.5)*(10+spd*.035)*cl(1.05-eta1*.45,.35,1);
      dive.tx=cl(B.x+B.vx*eta1+err,GX0-16,GX1+16)}
     const aivx=cl((dive.tx-K.x)/38,-1.25,1.25);
     K.vx+=(aivx*K.sp-K.vx)*Math.min(1,dt*7.4);K.x+=K.vx*dt;
     if(dive.t>1.1)dive=null}}}
  BP.step(B,dt);BP.posts(B,PW,PH,GX0,GX1,BAR);
  const dd=Math.hypot(B.x-K.x,B.y-K.y),sp2=Math.hypot(B.vx,B.vy);
  if(dd<17&&sp2<1150&&!(sp2>170&&Math.abs(B.y-K.y)>10)){
   if(sp2>170||B.chip){if(!(B.chip&&B.h>BAR-2)){
     const cn=Math.min(1,Math.abs(B.x-380)/41);
     let pc=GP.saveChance({k:.75,corner:cn,speed:sp2,height:B.h,chip:B.chip,tired:0});
     const lat=Math.abs(B.x-K.x);
     if(lat<=6&&B.h<14)pc=Math.max(pc,.9);else if(lat>=14)pc*=.5;else if(lat>=11)pc*=.75;
     if(B.h>20&&lat>10)pc*=.35;
     return rnd()<pc?'save':'goal'}}
   else return 'save'}
  if(B.y<0)return (B.x>GX0&&B.x<GX1&&B.h<BAR)?'goal':'miss';
  if(B.y>py+80)return 'miss'}
 return 'miss'}
function rate(d,gx,mode){seed=7;let g=0,s=0;for(let i=0;i<400;i++){const o=simShot(d,gx+(rnd()-.5)*16,mode);if(o==='goal')g++;if(o==='save')s++}return{g:g/400,s:s/400}}
const centre=rate(140,380),corner=rate(140,416),mid=rate(140,404),longCentre=rate(320,380,'pow');
assert.ok(centre.s>.8,`centre shot at keeper mostly saved (${centre.s})`);
assert.ok(corner.g>.65,`placed corner mostly scores (${corner.g})`);
assert.ok(mid.g>centre.g+.3,`placement beats centre (${mid.g} vs ${centre.g})`);
assert.ok(longCentre.s>.7,`long centre power shot mostly saved (${longCentre.s})`);

/* ---- height gates / volley-header revival / block vs control ---- */
assert.match(idx,/const hMax=p\.gk\?30:\(B\.recv===p\?19:16\)/,'pickup height gates');
assert.match(idx,/B\.h=\(B\.h\|\|0\)>10\?B\.h\*\.55:0/,'take preserves height for volley/header');
assert.match(idx,/best\.t===B\.last\.t\|\|sp<190/,'opponent controls only below 190u/s');
assert.match(idx,/if\(p\.park\)return;\/\* v10: sent-off men cannot collect/,'park pickup excluded');
assert.match(idx,/!q\.gk&&!q\.park\)\.sort\(\(a,b\)=>dist\(a,B\)-dist\(b,B\)\)/,'park tackle excluded');
assert.match(idx,/defenders\.find\(q=>q\.tcd<=0&&dist\(q,B\)<21\)/,'second defender may challenge');

/* ---- lob / ground pass physics (formulas mirrored from doPass) ---- */
assert.match(idx,/const lobSolve=dd=>/,'lob solved jointly');
assert.match(idx,/const lead=flightT\*\(mode==='thr'\?\.96:\.92\)/,'lead by flight time');
function lob(dd,mode){const pace=mode==='hlob'?265:mode==='cross'?205:235;
 let T=cl(dd/pace,.45,1.6),SP=dd/T;if(SP>335){SP=335;T=dd/SP}
 const vh=cl(.5*BP.G*T*(mode==='hlob'?1.05:1),16,112);
 const B={x:0,y:0,h:1.2,vx:SP,vy:0,vh,bnc:0};let apex=0,t=0,hAt=null;
 while(t<4){BP.step(B,1/120);t+=1/120;apex=Math.max(apex,B.h);
  if(hAt===null&&B.x>=dd)hAt=B.h;if(B.x>dd+200)break}
 return{apexM:apex/BP.U,hAt}}
for(const dd of[160,260,380,500,620]){const r=lob(dd,'lob');
 assert.ok(r.hAt<19,`lob ${dd}u arrives collectable h=${r.hAt&&r.hAt.toFixed(1)} (was short/apex)`);
 assert.ok(r.apexM<4.5,`lob ${dd}u apex ${r.apexM.toFixed(1)}m (was 5.6m)`)}
function gpass(dd){const aM=BP.DECEL/BP.U,vArr=10;
 const SP=cl(Math.min(26,Math.sqrt(vArr*vArr+2*aM*(dd/BP.U)))*BP.U,110,320);
 const B={x:0,y:0,h:0,vx:SP,vy:0,vh:0,bnc:0};let t=0;
 while(B.x<dd&&t<5){BP.step(B,1/120);t+=1/120}return t}
assert.ok(gpass(150)<1.3,`13m ground pass ${gpass(150).toFixed(2)}s (was 1.55s)`);
assert.ok(gpass(300)<2.3,`27m ground pass ${gpass(300).toFixed(2)}s (was 2.62s)`);
assert.match(idx,/aimingAway=hasDir&&\(diry\*dir<\.15\)/,'no silent cross when aiming away');
assert.match(idx,/y:PH\/2\+dir\*160/,'keeper punt lands in other half');

/* ---- formation spaces ---- */
const FORM=[[.5,.95,'GK'],[.16,.76,'DF'],[.39,.81,'DF'],[.61,.81,'DF'],[.84,.76,'DF'],[.25,.59,'MF'],[.5,.62,'MF'],[.75,.59,'MF'],[.18,.34,'FW'],[.5,.29,'FW'],[.82,.34,'FW']];
const team=t=>FORM.map((f,i)=>({t,i,gk:i===0,role:f[2],bx:f[0],by:f[1],x:t?PW*(1-f[0]):PW*f[0],y:t?PH*(1-f[1]):PH*f[1]}));
for(const ball of[{x:380,y:570},{x:150,y:300},{x:620,y:850},{x:380,y:180}]){
 for(const t of[0,1]){const P=team(t),pts=P.filter(p=>!p.gk).map(p=>({p,...GP.form(p,ball,t===0,PW,PH,{opps:team(1-t),mates:P})}));
  const ys=pts.map(o=>o.y),len=Math.max(...ys)-Math.min(...ys);
  assert.ok(len<660,`team length ${Math.round(len)}u ball=${ball.y} t=${t} (was up to 768)`);
  let mn=1e9;for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++)
   mn=Math.min(mn,Math.hypot(pts[i].x-pts[j].x,pts[i].y-pts[j].y));
  assert.ok(mn>10,`no stacked pair (min ${mn.toFixed(0)}u) ball=${ball.x},${ball.y} t=${t}`)}}
{const P=team(0),pts=P.filter(p=>p.role==='FW').map(p=>GP.form(p,{x:380,y:570},true,PW,PH,{opps:team(1),mates:P}));
 assert.ok(Math.max(...pts.map(o=>o.y))-Math.min(...pts.map(o=>o.y))>=20,'front three staggered, not flat')}
assert.match(psk,/lineYs\[1\] != null \? lineYs\[1\] : PH \/ 2\) \+ 4/,'PSK support cap onside');
assert.match(idx,/const cap=line\+6/,'base support cap onside');
{const a=GP.pressPoint({x:379,y:400},0,1,PW,PH),b=GP.pressPoint({x:381,y:400},0,1,PW,PH);
 assert.ok(Math.abs(a.x-b.x)<3,'press point continuous across centre (no jitter flip)')}

/* ---- rules ---- */
assert.equal(GP.restartKind({x:550,y:100,team:0,PW,PH}),'penalty','foul inside real box width = penalty');
assert.equal(GP.restartKind({x:620,y:100,team:0,PW,PH}),'freeKick','foul outside box width = free kick');
assert.match(idx,/B\.last=best;B\.lastT=M\.t;\/\* v10: parry is the last touch/,'parry last touch -> corner');
assert.match(idx,/B\.last=best;B\.lastT=M\.t;\/\* v10: block = last touch/,'block last touch -> corner');
assert.match(idx,/if\(B\.offF&&B\.offF!==p\)B\.offF=null/,'stale offside flag cleared by other taker');
assert.match(idx,/B\.offF=null;\/\* v10: a shot ends any offside phase/,'shot ends offside phase');
assert.match(idx,/dribbling the owned ball over the goal line is a goal/,'owned ball over line counts');

/* ---- input: stale buffer, charge, screen aim, tablet ---- */
assert.match(idx,/if\(M\.state!=='play'\)\{IN\.shoot=IN\.pass/,'buffered taps cleared outside play');
assert.match(idx,/sp\*=0\.86\+0\.28\*cl\(IN\.chargeFrac,0,1\)/,'charge scales shot');
assert.match(idx,/SP\*=0\.88\+0\.24\*cl\(IN\.chargeFrac,0,1\)/,'charge scales pass');
assert.match(ui4,/IN\.chargeFrac=Math\.min\(1,dur\/380\)/,'ui4 sets chargeFrac');
assert.match(idx,/const aimS=CI\.basis\?cl\(CI\.x\*CI\.basis\.rx\+CI\.y\*CI\.basis\.ry,-1,1\):CI\.x/,'screen-relative shot aim');
assert.match(idx,/1-Math\.exp\(-10\*\(dt\|\|1\/60\)\)/,'camBasis frame-rate independent');
assert.match(ui4,/b\.setPointerCapture\(e\.pointerId\)/,'buttons capture pointer');
assert.ok(!/pointerleave.*up\(e\)/.test(ui4),'pointerleave never cancels a press');
assert.match(ui4,/b\.__pid!=null&&b\.__pid!==e\.pointerId/,'second finger cannot restart button clock');
assert.match(idx,/knob\.style\.transform=`translate\(\$\{kx\}px,\$\{ky\}px\)`/,'joystick knob follows delta, no jump');
assert.match(idx,/else if\(B\.own&&B\.own\.t===0&&B\.own!==c\)requestPass\(c\)/,'career pass button calls for ball');

/* ---- camera ---- */
assert.match(g3d,/const tx=PW\*SC\*\.5\+\(lx-PW\/2\)\*SC\*\.85/,'symmetric camera target');
assert.match(g3d,/const lead=B\.own\?0:\.34/,'loose-ball camera lead');
assert.match(g3d,/1-Math\.exp\(-4\.2\*dt\)/,'camera smoothing frame-rate independent');
{const SC=.111,tx=fx=>PW*SC*.5+(fx-PW/2)*SC*.85;
 assert.ok(Math.abs((tx(760)-tx(380))-(tx(380)-tx(0)))<1e-9,'camera target symmetric left/right')}

/* ---- shot styles + skills ---- */
{const ctrl={t:0,user:false},other={t:0};
 assert.ok(FPLUS.isUserShot({vx:0,vy:-300,own:null},ctrl,ctrl),'styles fire for controlled player (quick/UT)');
 assert.ok(!FPLUS.isUserShot({vx:0,vy:-300,own:null},other,ctrl),'styles do not fire for AI teammate');
 const chip=FPLUS.SHOTS.find(s=>s.family==='لوب'),B={x:380,y:200,h:1.5,vx:0,vy:-320,vh:20};
 FPLUS.applyShot(B,chip,{gk:{x:380,y:30},PW,PH});
 assert.equal(B.chip,true);assert.equal(B.chipOver,false,'style chip has no random over-bar flag')}
assert.match(fp,/da\*\.4\)/,'style placement keeps most of player aim');
assert.match(psk,/quality === 'whiff' \? \.62/,'whiff burst cut');
assert.match(psk,/quality === 'whiff' \? Math\.min\(p\._grace/,'whiff earns no tackle immunity');
assert.match(psk,/dot > s\.cone\) \{/,'freeze only inside the move cone');
{/* PSK whiff in a real trySkill/tick cycle: no defender, modest burst */
 const p={t:0,i:9,gk:false,x:380,y:500,vx:0,vy:-60,fx:0,fy:-1,str:75,stamina:100,skCd:0};
 const M={P:[p],ball:{x:380,y:493,own:p,h:0,vh:0},t:0,stats:{}};
 const r=PSK.trySkill(M,p,'doubleTouch',{input:{x:0,y:-1},rng:()=>.1,now:0,PW,PH});
 assert.ok(r.ok&&r.whiff,'whiff recognised with nobody near');
 for(let i=0;i<40;i++){M.t+=1/60;PSK.tick(M,1/60)}
 const sp=Math.hypot(p.vx,p.vy);
 assert.ok(sp<125,`whiff exit speed ${sp.toFixed(0)}u/s, not a free burst (was ~141)`);
 assert.ok((p._grace||0)<=.12,'whiff grace capped')}

/* ---- cache bumps ---- */
for(const [f,v] of[['pro-skills.js','10'],['ui4.js','11'],['g3d.js','11'],['football-plus.js','11']])
 assert.match(idx,new RegExp(f.replace('.','\\.')+'\\?v=20261222-'+v),f+' cache bump');
console.log('v10 ALL PASS');
