// Gameplay / AI checks (run: node tests/gameplay.test.mjs)
// Extracts the real GP helpers, ai(), tactical wrapper, doPass() and doShoot()
// from index.html and simulates them headless with plain-object players.
import fs from 'node:fs';
const idx = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let fails = 0;
const ok = (name, cond, extra='') => { console.log((cond?'PASS':'FAIL'), name, extra); if(!cond) fails++; };

// ---------- static regression guards ----------
ok('AI decision timer ticks down (was never decremented)', idx.includes('p.dec=(p.dec||0)-dt'));
ok('pass press never becomes a shot', !/function doPass[\s\S]*?return doShoot/.test(idx.slice(idx.indexOf('function doPass'), idx.indexOf('function ai(p)'))));
ok('chip is no longer keeper-immune', !idx.includes('B.chip&&p.gk&&p.t!=='));
ok('lob is no longer interception-immune', !idx.includes('if(B.lob>0&&B.last&&p.t!==B.last.t)return'));
ok('tactical press rank is among own team (was always -1)', idx.includes('const mates=M.P.filter(q=>q.t===p.t&&!q.gk);\n const rank=mates'));
ok('skill beat is a front cone, not an AoE', idx.includes('((q.x-c.x)*fx+(q.y-c.y)*fy)/d>.2'));
ok('reception grace exists', idx.includes('p._grace=Math.max(p._grace||0,.38)'));

// ---------- extract GP ----------
const gpM = idx.match(/const GP=\{[\s\S]*?\n\};/);
ok('GP block found', !!gpM);
const GP = eval('(' + gpM[0].replace('const GP=','').replace(/;\s*$/,'') + ')');
const PW=648, PH=1000, GW=70, GX0=(PW-GW)/2, GX1=(PW+GW)/2;

// lane / openness / pass scoring
const opps=[{x:324,y:400}];
ok('blocked lane scores low clearance', GP.lane(324,600,324,200,opps) < 5);
ok('open lane scores high clearance', GP.lane(200,600,200,200,opps) > 100);
const base={align:1,hasDir:true,d:200,free:100,open:100,fwd:.8,mode:'ground',off:false,space:100,assist:1};
ok('open lane beats blocked lane', GP.passScore(base) > GP.passScore({...base,free:4}));
ok('aligned beats opposite direction', GP.passScore(base) > GP.passScore({...base,align:-1,fwd:-.8}));
ok('offside receiver penalised', GP.passScore(base) > GP.passScore({...base,off:true}) + 2);
ok('through ball wants space ahead', GP.passScore({...base,mode:'thr',space:150}) > GP.passScore({...base,mode:'thr',space:5}));
ok('short pass prefers close mate', GP.passScore({...base,mode:'short',d:110}) > GP.passScore({...base,mode:'short',d:420}));

// tackle fairness
const tk={dfn:.65,att:.65,front:false,behind:false,speed:40,skill:false,manual:false,slide:false,dist:16};
ok('front tackle beats from-behind steal', GP.tackleChance({...tk,front:true}) > GP.tackleChance({...tk,behind:true}) + .15);
ok('skill move protects the ball', GP.tackleChance({...tk,front:true,skill:true}) < GP.tackleChance({...tk,front:true}) - .1);
ok('manual tackle beats AI auto-tackle', GP.tackleChance({...tk,front:true,manual:true}) > GP.tackleChance({...tk,front:true}));
ok('sprinting carrier is harder to rob', GP.tackleChance({...tk,front:true,speed:105}) < GP.tackleChance({...tk,front:true,speed:30}));
ok('tackle chance bounded', GP.tackleChance({dfn:1,att:0,front:true,speed:0,manual:true,slide:true,dist:10}) <= .56
   && GP.tackleChance({dfn:0,att:1,behind:true,speed:120,skill:true,dist:30}) >= .04);

// keeper spot + saves
let spot=GP.gkSpot({x:PW/2,y:500},0,PW,PH,GX0,GX1);
ok('keeper central when ball central', Math.abs(spot.x-PW/2)<2, JSON.stringify(spot));
const spotWide=GP.gkSpot({x:90,y:760},0,PW,PH,GX0,GX1);
ok('keeper shifts toward ball side but stays in goal frame', spotWide.x<PW/2 && spotWide.x>=GX0-4, JSON.stringify(spotWide));
const spotClose=GP.gkSpot({x:PW/2,y:850,own:{t:1}},0,PW,PH,GX0,GX1);
const spotFar=GP.gkSpot({x:PW/2,y:180},0,PW,PH,GX0,GX1);
ok('keeper comes out when ball close, stays deep when far', spotClose.depth>spotFar.depth+12, spotClose.depth+' vs '+spotFar.depth);
const sv={k:.65,corner:0,speed:430,height:5,fin:false,chip:false};
ok('central shot saved more than corner shot', GP.saveChance(sv) > GP.saveChance({...sv,corner:1}) + .25);
ok('chip/finesse harder to save', GP.saveChance({...sv,chip:true}) < GP.saveChance(sv) && GP.saveChance({...sv,fin:true}) < GP.saveChance(sv));
ok('save chance bounded', GP.saveChance({k:1,corner:0,speed:200,height:0})<=.93 && GP.saveChance({k:0,corner:1,speed:900,height:40,fin:true,chip:true})>=.05);

// shot error / carrier choice
ok('pressure and distance increase shot error',
   GP.shotError({skill:.7,dist:400,pressure:30,speed:80}) > GP.shotError({skill:.7,dist:90,pressure:200,speed:20}) + 25);
ok('power shot is wilder than finesse',
   GP.shotError({skill:.7,dist:200,pressure:100,speed:40,mode:'pow'}) > GP.shotError({skill:.7,dist:200,pressure:100,speed:40,mode:'crv'}));
ok('close central carrier shoots, deep pressured carrier passes',
   GP.carrierChoice({gd:120,off:20,pressure:120}).shoot > .5
   && GP.carrierChoice({gd:520,off:150,pressure:35}).pass > .5
   && GP.carrierChoice({gd:520,off:150,pressure:35}).shoot < .1);

// formation shape
const mkP=(t,i,role,bx,by)=>({t,i,role,bx,by,x:t?PW*(1-bx):PW*bx,y:t?PH*(1-by):PH*by,vx:0,vy:0,fx:0,fy:t?1:-1,gk:role==='GK',sp:72,str:70,stamina:100,dec:0,tcd:0,skCd:0});
const wide=mkP(0,7,'MF',.75,.59);
const fAtt=GP.form(wide,{x:PW/2,y:420},true,PW,PH), fDef=GP.form(wide,{x:PW/2,y:420},false,PW,PH);
ok('attacking shape wider and higher than defending shape', fAtt.x>fDef.x && fAtt.y<fDef.y, JSON.stringify({fAtt,fDef}));
const fw=mkP(0,9,'FW',.5,.29);
ok('forward drops back when defending (recovery)', GP.form(fw,{x:PW/2,y:500},false,PW,PH).y > GP.form(fw,{x:PW/2,y:500},true,PW,PH).y + 80);
const mfC=mkP(0,6,'MF',.5,.62), fwC=mkP(0,9,'FW',.5,.29);
ok('centre players staggered, not stacked', Math.abs(GP.form(mfC,{x:PW/2,y:500},true,PW,PH).x-GP.form(fwC,{x:PW/2,y:500},true,PW,PH).x)>40);
ok('shape shifts to ball side', GP.form(wide,{x:520,y:500},false,PW,PH).x > GP.form(wide,{x:130,y:500},false,PW,PH).x + 40);

// press points
const carrier={x:200,y:600,vx:0,vy:0};
const pp0=GP.pressPoint(carrier,0,0,PW,PH), pp1=GP.pressPoint(carrier,1,0,PW,PH);
ok('presser goal-side/inside, cover deeper toward goal', pp0.y>carrier.y && pp0.x>carrier.x && pp1.y>pp0.y+25, JSON.stringify({pp0,pp1}));

// ---------- extract ai() + tactical wrapper and simulate a full team ----------
const FORM=[[.5,.95,'GK'],[.16,.76,'DF'],[.39,.81,'DF'],[.61,.81,'DF'],[.84,.76,'DF'],[.25,.59,'MF'],[.5,.62,'MF'],[.75,.59,'MF'],[.18,.34,'FW'],[.5,.29,'FW'],[.82,.34,'FW']];
function buildMatch(ballPos, ownerTeam){
  const P=[];
  for(const t of [0,1]) FORM.forEach((f,i)=>P.push(mkP(t,i,f[2],f[0],f[1])));
  const ball={x:ballPos.x,y:ballPos.y,vx:0,vy:0,h:0,vh:0,own:null,last:null,lastT:-9,prev:null,pt:0,recv:null};
  const owner=P.find(p=>p.t===ownerTeam&&p.role==='MF'&&p.i===6);
  owner.x=ball.x; owner.y=ball.y; ball.own=owner; ball.last=owner;
  return {cfg:{diff:1},P,ball,ctrl:4,t:0,callCd:0,stats:{},pwOn:{ss:0}};
}
let shootCalls=0, passCalls=0, skillCalls=0;
globalThis.PW=PW; globalThis.PH=PH; globalThis.GW=GW; globalThis.GX0=GX0; globalThis.GX1=GX1;
globalThis.GP=GP; globalThis.ST={tactic:0,assist:1,offside:0};
globalThis.cl=(v,a,b)=>Math.max(a,Math.min(b,v));
globalThis.dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
globalThis.flash=()=>{}; globalThis.beep=()=>{}; globalThis.shake=()=>{};
globalThis.document={getElementById:()=>({style:{},appendChild(){}}),
  createElement:()=>({style:{}}),body:{appendChild(){}}};
globalThis.doShoot=()=>{shootCalls++};
globalThis.doPass=()=>{passCalls++;return true};
globalThis.skillMove=()=>{skillCalls++;return true};
const aiM=idx.match(/function ai\(p\)\{[\s\S]*?\n(?=function goal\(team\))/);
ok('ai() found', !!aiM);
const aiBase=eval('('+aiM[0].replace('function ai','function')+')');
const wrapM=idx.match(/const _el6BaseAI=ai;\nai=function\(p\)\{[\s\S]*?\n\};\n(?=\/\* offside \*\/)/);
ok('tactical wrapper found', !!wrapM);
const aiFull=eval('(function(){const _el6BaseAI=aiBase;'+wrapM[0].replace('const _el6BaseAI=ai;\nai=function','const aiFull=function')+';return aiFull})()');

function simulate(M, secs){
  globalThis.LM=M;
  const dt=1/30;
  for(let t=0;t<secs;t+=dt){
    M.t+=dt;
    for(const p of M.P){
      if(p===M.ball.own || (p.t===0&&p.i===M.ctrl)) { p.aiv=null; continue; }
      aiFull(p);
      if(p.aiv){ p.vx=p.aiv.x*p.sp*(p.aiv.s?1.38:1); p.vy=p.aiv.y*p.sp*(p.aiv.s?1.38:1); }
      else { p.vx=0; p.vy=0; }
      p.x=GP.clamp(p.x+p.vx*dt,8,PW-8); p.y=GP.clamp(p.y+p.vy*dt,8,PH-8);
      p.aiv=null;
    }
  }
  return M;
}
// team 0 has the ball in midfield: shape should stretch, lines ordered, nobody stacked
{
  const M=simulate(buildMatch({x:PW/2,y:470},0),7);
  globalThis.LM=M;
  const mine=M.P.filter(p=>p.t===0&&!p.gk), theirs=M.P.filter(p=>p.t===1&&!p.gk);
  const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
  const yOf=(arr,role)=>avg(arr.filter(p=>p.role===role).map(p=>p.y));
  ok('no NaN after 7s simulation', M.P.every(p=>isFinite(p.x+p.y)));
  ok('attacking lines ordered FW ahead of MF ahead of DF', yOf(mine,'FW')<yOf(mine,'MF')-40 && yOf(mine,'MF')<yOf(mine,'DF')-40,
     [yOf(mine,'FW'),yOf(mine,'MF'),yOf(mine,'DF')].map(v=>v.toFixed(0)).join('/'));
  const xs=mine.map(p=>p.x), spread=Math.max(...xs)-Math.min(...xs);
  ok('attacking team uses the width', spread>330, 'spread='+spread.toFixed(0));
  let minPair=1e9;
  for(let i=0;i<M.P.length;i++)for(let j=i+1;j<M.P.length;j++)
    minPair=Math.min(minPair,Math.hypot(M.P[i].x-M.P[j].x,M.P[i].y-M.P[j].y));
  ok('no two players stacked on one spot', minPair>16,'minPair='+minPair.toFixed(1));
  const pressers=theirs.slice().sort((a,b)=>Math.hypot(a.x-M.ball.x,a.y-M.ball.y)-Math.hypot(b.x-M.ball.x,b.y-M.ball.y));
  ok('nearest defender presses the carrier', Math.hypot(pressers[0].x-M.ball.x,pressers[0].y-M.ball.y)<85,
     'd='+Math.hypot(pressers[0].x-M.ball.x,pressers[0].y-M.ball.y).toFixed(0));
  ok('defending team stays compact-ish', (Math.max(...theirs.map(p=>p.y))-Math.min(...theirs.map(p=>p.y)))<620);
  const gk0=M.P.find(p=>p.t===0&&p.gk), gk1=M.P.find(p=>p.t===1&&p.gk);
  ok('keepers stay in/near their goal frame', Math.abs(gk0.x-PW/2)<70 && gk0.y>PH-90 && Math.abs(gk1.x-PW/2)<70 && gk1.y<90,
     JSON.stringify({gk0:[gk0.x|0,gk0.y|0],gk1:[gk1.x|0,gk1.y|0]}));
}
// team 1 attacks: team 0 must recover goal-side, forwards track back
{
  const M=simulate(buildMatch({x:PW/2,y:640},1),7);
  const mine=M.P.filter(p=>p.t===0&&!p.gk);
  const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
  const fwY=avg(mine.filter(p=>p.role==='FW').map(p=>p.y));
  ok('forwards track back when defending', fwY>360,'fwY='+fwY.toFixed(0));
  const dfs=mine.filter(p=>p.role==='DF');
  ok('back line goal-side of the ball', avg(dfs.map(p=>p.y))>640,'dfY='+avg(dfs.map(p=>p.y)).toFixed(0));
}
// carrier decisions actually happen now (dec ticks): close carrier shoots sometimes,
// pressured deep carrier passes sometimes, over repeated trials
{
  let shots=0,passes=0;
  for(let i=0;i<160;i++){
    const M=buildMatch({x:PW/2,y:850},1); globalThis.LM=M;
    const c=M.ball.own; c.dec=-1; c.skCd=9;
    aiFull(c);
  }
  shots=shootCalls; passes=passCalls;
  ok('AI carrier near goal shoots', shots>55,'shots='+shots+'/160');
  shootCalls=0; passCalls=0;
  for(let i=0;i<160;i++){
    const M=buildMatch({x:PW/2,y:760},1); globalThis.LM=M;
    const c=M.ball.own; c.dec=-1; c.skCd=9;
    const press=M.P.find(p=>p.t===0&&p.role==='MF'); press.x=c.x+28; press.y=c.y-20;
    aiFull(c);
  }
  ok('AI carrier under pressure passes', passCalls>38,'passes='+passCalls+'/160 shots='+shootCalls);
}

// ---------- extract doPass / doShoot ----------
globalThis.BP={DECEL:65,G:127.5,KICK:1.45};
globalThis.PSD={ground:{spd:1},lob:{spd:.9},through:{spd:1.25},driven:{spd:1.4},cross:{spd:1.1}};
globalThis.PID={lob:'lob',hlob:'lob',thr:'through',drv:'driven',short:'ground'};
globalThis.SHT={normal:{powerMul:1,lift:.3,curve:0},power:{powerMul:1.35,lift:.2,curve:0},
  finesse:{powerMul:.9,lift:.4,curve:.7},chip:{powerMul:.75,lift:1.4,curve:0},lowDriven:{powerMul:1.15,lift:.05,curve:.1}};
globalThis.SID={normal:'normal',pow:'power',crv:'finesse',chip:'chip',drv:'lowDriven'};
globalThis.LIFTK=.55; globalThis.IN={x:0,y:0};
globalThis.skill=()=>({sh:.7,pa:.75});
globalThis.markOff=()=>{};
globalThis.release=p=>{const B=globalThis.LM.ball;B.own=null;B.prev=p;B.last=p;B.recv=null};
const passM=idx.match(/function doPass\(p,ix,iy,auto,lob,mode\)\{[\s\S]*?\n(?=function ai\(p\))/);
const doPassReal=eval('('+passM[0].replace('function doPass','function')+')');
const shootM=idx.match(/function doShoot\(p,mode,aimX\)\{[\s\S]*?\n(?=function doPass)/);
const doShootReal=eval('('+shootM[0].replace('function doShoot','function')+')');

function passScenario(){
  const M=buildMatch({x:324,y:600},0); globalThis.LM=M;
  const c=M.ball.own; M.ctrl=c.i;
  return {M,c};
}
{ // blocked straight lane vs open side mate, stick pointing forward
  const {M,c}=passScenario();
  const blocked=M.P.find(p=>p.t===0&&p.i===9); blocked.x=324; blocked.y=400;
  const open=M.P.find(p=>p.t===0&&p.i===7); open.x=470; open.y=430;
  M.P.filter(p=>p.t===0&&p!==c&&p!==blocked&&p!==open).forEach(p=>{p.x=60;p.y=900});
  const opp=M.P.find(p=>p.t===1&&p.i===6); opp.x=324; opp.y=500;
  M.P.filter(p=>p.t===1&&p!==opp&&!p.gk).forEach(p=>{p.x=60;p.y=120});
  const r=doPassReal(c,0,-1,false,false);
  ok('pass avoids the blocked lane', r===true && M.ball.recv===open, 'recv i='+(M.ball.recv&&M.ball.recv.i));
  ok('pass ball travels toward receiver', M.ball.vy<0 && Math.hypot(M.ball.vx,M.ball.vy)>90);
}
{ // short pass to a very close mate is allowed
  const {M,c}=passScenario();
  const close=M.P.find(p=>p.t===0&&p.i===5); close.x=360; close.y=575;
  M.P.filter(p=>p.t===0&&p!==c&&p!==close).forEach(p=>{p.x=60;p.y=900});
  const r=doPassReal(c,1,-.4,false,false,'short');
  ok('short pass finds close mate', r===true && M.ball.recv===close);
}
{ // no mates: returns false, does not shoot
  const {M,c}=passScenario();
  M.P=M.P.filter(p=>p===c||p.t===1);
  const before=shootCalls;
  const r=doPassReal(c,0,-1,false,false);
  ok('no receiver -> no pass, no shot', r===false && shootCalls===before && M.ball.own===c);
}
{ // through ball leads the runner forward
  const {M,c}=passScenario();
  const fw=M.P.find(p=>p.t===0&&p.i===9); fw.x=340; fw.y=420; fw.vx=0; fw.vy=-55;
  M.P.filter(p=>p.t===0&&p!==c&&p!==fw).forEach(p=>{p.x=60;p.y=900});
  M.P.filter(p=>p.t===1&&!p.gk).forEach(p=>{p.x=90;p.y=180});
  const r=doPassReal(c,0,-1,false,false,'thr');
  ok('through ball played into space ahead', r===true && M.ball.recv===fw && M.ball.vy<-140,
     'vy='+M.ball.vy.toFixed(0));
}
{ // shooting: close placed shot stays low, long shot struck harder, AI finesse side
  const M=buildMatch({x:324,y:110},1); globalThis.LM=M;
  const c=M.ball.own; c.t=0; // shoot at top goal
  doShootReal(c,undefined,0);
  const closeVh=M.ball.vh, closeSp=Math.hypot(M.ball.vx,M.ball.vy);
  const M2=buildMatch({x:324,y:430},1); globalThis.LM=M2;
  const c2=M2.ball.own; c2.t=0;
  doShootReal(c2,undefined,0);
  ok('long shot struck harder than close shot', Math.hypot(M2.ball.vx,M2.ball.vy)>closeSp+15,
     closeSp.toFixed(0)+' -> '+Math.hypot(M2.ball.vx,M2.ball.vy).toFixed(0));
  ok('close shot does not balloon', closeVh<62,'vh='+closeVh.toFixed(0));
  const M3=buildMatch({x:190,y:170},1); globalThis.LM=M3;
  const c3=M3.ball.own; c3.t=0; globalThis.IN.x=-1; // user stick must not steer AI finesse
  doShootReal(c3,'crv');
  ok('AI finesse curls to far corner regardless of user stick', M3.ball.vx>0,'vx='+M3.ball.vx.toFixed(0));
  globalThis.IN.x=0;
  const M4=buildMatch({x:324,y:150},1); globalThis.LM=M4;
  const c4=M4.ball.own; c4.t=0;
  doShootReal(c4,'chip',0);
  ok('chip launch height sane', M4.ball.vh>25 && M4.ball.vh<120,'vh='+M4.ball.vh.toFixed(0));
}


// ---------- round 2: set pieces, fatigue, difficulty, fouls, AI choices ----------
// static wiring guards
ok('fatigue is effort-based in the engine', idx.includes('GP.fatigue({stamina:p.stamina,effort:'));
ok('half-time stamina recovery', idx.includes('p.stamina=cl((p.stamina==null?100:p.stamina)+16,0,100)'));
ok('difficulty delegates to diffProfile', idx.includes('window.AIM=()=>GP.diffProfile(ST.ai).str'));
ok('slide tackle reaches referee as slide', idx.includes("window.__ref(c,'slide')"));
ok('no offside from corner/throw/goal-kick/penalty',
   idx.includes("['corner','throw','goalKick','penalty'].includes(LM.setPiece.kind)"));
ok('offside restart is a proper free kick', idx.includes("setupSetPiece('freeKick',q.t,q,spot);M.state='kick'"));

// fatigue: effort drains, rest recovers, keepers barely tire, bounded
const fat=(st,effort,secs,gk)=>{let v=st;for(let t=0;t<secs;t+=.1)v=GP.fatigue({stamina:v,effort,gk,dt:.1});return v};
ok('sprint drains fast, run drains slow, jog recovers',
   fat(100,1.38,10)<62 && fat(100,.9,30)>70 && fat(100,.9,30)<82 && fat(60,.5,10)>64,
   [fat(100,1.38,10),fat(100,.9,30),fat(60,.5,10)].map(v=>v.toFixed(0)).join('/'));
ok('idle recovers and stamina is bounded', fat(95,0,10)===100 && fat(5,1.38,30)===0);
ok('keeper tires far slower than an outfielder', fat(100,1.38,10,true)>fat(100,1.38,10)+25);

// difficulty: brains first (decide faster, err less), modest strength bump
const dp=[0,1,2,3].map(l=>GP.diffProfile(l));
ok('difficulty profile monotonic', dp.every((d,i)=>i===0||(d.str>dp[i-1].str&&d.dec<dp[i-1].dec&&d.err<dp[i-1].err&&d.press>dp[i-1].press)));
ok('normal difficulty is neutral', dp[1].str===1&&dp[1].dec===1&&dp[1].err===1);
ok('legendary is not pure stat inflation', dp[3].str<=1.2&&dp[3].err<.7);

// carrier choice: role, angle, cross, open man, tired legs
ok('forward shoots more than defender from same spot',
   GP.carrierChoice({gd:190,off:30,pressure:90,role:'FW'}).shoot>
   GP.carrierChoice({gd:190,off:30,pressure:90,role:'DF'}).shoot+.12);
ok('wide carrier crosses instead of blasting',
   GP.carrierChoice({gd:230,off:240,pressure:90,role:'FW'}).cross>.35 &&
   GP.carrierChoice({gd:230,off:20,pressure:90,role:'FW'}).cross===0 &&
   GP.carrierChoice({gd:230,off:240,pressure:90,role:'FW'}).shoot<
   GP.carrierChoice({gd:230,off:20,pressure:90,role:'FW'}).shoot);
ok('open man ahead and tired legs favour the pass',
   GP.carrierChoice({gd:300,off:60,pressure:70,openAhead:true}).pass>
   GP.carrierChoice({gd:300,off:60,pressure:70}).pass+.1 &&
   GP.carrierChoice({gd:190,off:30,pressure:90,stamina:20}).shoot<
   GP.carrierChoice({gd:190,off:30,pressure:90,stamina:95}).shoot);
ok('AI pass score prefers forward over backward',
   GP.passScore({...base,auto:true,fwd:.9})>GP.passScore({...base,auto:true,fwd:-.9})+1);

// tired legs everywhere
ok('tired tackler/keeper/shooter all worse',
   GP.tackleChance({...tk,front:true,tired:.8})<GP.tackleChance({...tk,front:true})-.05 &&
   GP.saveChance({...sv,tired:.8})<GP.saveChance(sv)-.04 &&
   GP.shotError({skill:.7,dist:200,pressure:100,speed:40,tired:.8})>
   GP.shotError({skill:.7,dist:200,pressure:100,speed:40})*1.2);

// fouls / restarts / set-piece spots (pure)
ok('slide from behind fouls far more than clean front tackle',
   GP.foulCall({slide:true,behind:true,ballDist:30,speed:100}).foul>
   GP.foulCall({slide:false,front:true,ballDist:10,speed:40}).foul+.4 &&
   GP.foulCall({slide:true,behind:true,ballDist:30}).card>GP.foulCall({slide:false,front:true}).card);
ok('foul chance bounded', GP.foulCall({slide:true,behind:true,ballDist:60,speed:200}).foul<=.85 &&
   GP.foulCall({front:true,ballDist:5}).foul>=.02);
ok('restart kind: penalty in box, free kick outside, both ends',
   GP.restartKind({x:324,y:120,team:0,PW,PH})==='penalty' &&
   GP.restartKind({x:324,y:880,team:1,PW,PH})==='penalty' &&
   GP.restartKind({x:324,y:420,team:0,PW,PH})==='freeKick' &&
   GP.restartKind({x:60,y:120,team:0,PW,PH})==='freeKick');
ok('penalty spots mirrored', GP.penaltySpot(0,PW,PH).y===112 && GP.penaltySpot(1,PW,PH).y===PH-112);
for(const team of [0,1]){
  const sp=GP.setPieceSpots('corner',team,PW,PH,-1), gy=team===0?0:PH;
  const avg=a=>a.reduce((s2,v)=>s2+Math.abs(v.y-gy),0)/a.length;
  ok('corner spots team '+team+': in pitch, target in box, defenders goal-side',
     [...sp.attack,...sp.defend,sp.target].every(q=>q.x>=0&&q.x<=PW&&q.y>=0&&q.y<=PH) &&
     Math.abs(sp.target.y-gy)<150 && avg(sp.defend)<avg(sp.attack)-12,
     'def '+avg(sp.defend).toFixed(0)+' atk '+avg(sp.attack).toFixed(0));
  const pen=GP.setPieceSpots('penalty',team,PW,PH,1);
  ok('penalty spots team '+team+': everyone outside the box',
     [...pen.attack,...pen.defend].every(q=>Math.abs(q.y-gy)>185));
}

// extract set-piece engine functions and simulate restarts
const setupM=idx.match(/function setupSetPiece\(kind,team,taker,spot\)\{[\s\S]*?\n(?=function awardFoul)/);
const awardM=idx.match(/function awardFoul\(offender,victim\)\{[\s\S]*?\n(?=function foulCheck)/);
const foulM=idx.match(/function foulCheck\(c,kind\)\{[\s\S]*?\n(?=try\{window\.__foul)/);
const outM=idx.match(/function out\(\)\{[\s\S]*?\n(?=function flash)/);
ok('set-piece functions found', !!(setupM&&awardM&&foulM&&outM));
globalThis.setupSetPiece=eval('('+setupM[0].replace('function setupSetPiece','function')+')');
globalThis.awardFoul=eval('('+awardM[0].replace('function awardFoul','function')+')');
const foulCheckReal=eval('('+foulM[0].replace('function foulCheck','function')+')');
const outReal=eval('('+outM[0].replace('function out','function')+')');

{ // corner: box routine is set up, then play pauses for the delivery
  const M=buildMatch({x:640,y:-4},1); globalThis.LM=M; M.state='play';
  outReal();
  const atk=M.P.filter(q=>q.t===0&&q._sp), def=M.P.filter(q=>q.t===1&&q._sp);
  ok('corner awarded to attacking team with taker at the flag',
     M.setPiece&&M.setPiece.kind==='corner'&&M.setPiece.team===0&&M.state==='kick'&&
     M.ball.own===M.setPiece.taker&&M.ball.x>PW-30&&M.ball.y<40);
  ok('corner: attackers in the box, defenders goal-side of them',
     atk.length>=4&&atk.every(q=>q.y<190)&&def.length>=4&&
     def.reduce((s2,q)=>s2+q.y,0)/def.length<atk.reduce((s2,q)=>s2+q.y,0)/atk.length,
     'atk '+atk.length+' def '+def.length);
}
{ // AI corner taker actually delivers; AI penalty taker shoots; box holds spots
  shootCalls=0; passCalls=0;
  const M=buildMatch({x:14,y:982},1); globalThis.LM=M; M.state='play'; M.t=5;
  const taker=M.ball.own;
  M.setPiece={kind:'corner',team:1,taker,target:{x:324,y:898},deliverAt:0};
  aiFull(taker);
  ok('AI corner taker crosses it in', passCalls===1&&M.setPiece===null,'passes='+passCalls);
  const M2=buildMatch({x:324,y:888},1); globalThis.LM=M2; M2.state='play'; M2.t=5;
  M2.setPiece={kind:'penalty',team:1,taker:M2.ball.own,target:{x:324,y:PH},deliverAt:0};
  aiFull(M2.ball.own);
  ok('AI penalty taker shoots', shootCalls===1,'shots='+shootCalls);
  const M3=buildMatch({x:14,y:982},1); globalThis.LM=M3; M3.state='play';
  const def=M3.P.find(q=>q.t===0&&q.role==='DF');
  def._sp={x:300,y:820};
  M3.setPiece={kind:'corner',team:1,taker:M3.ball.own,deliverAt:99};
  aiFull(def);
  ok('defender holds his box spot during a corner', !!def.aiv&&def.aiv.y>0,
     JSON.stringify(def.aiv));
}
{ // foul in the box = penalty, keeper on line, rest outside; foul outside = free kick + wall
  const M=buildMatch({x:324,y:500},0); globalThis.LM=M; M.state='play';
  const victim=M.P.find(q=>q.t===0&&q.i===9); victim.x=324; victim.y=120;
  const offender=M.P.find(q=>q.t===1&&q.role==='DF');
  const r=awardFoul(offender,victim);
  const gk=M.P.find(q=>q.t===1&&q.gk);
  const atkSpots=M.P.filter(q=>q.t===0&&q._sp);
  ok('foul in box awards a penalty at the spot',
     r===true&&M.setPiece.kind==='penalty'&&M.ball.x===324&&M.ball.y===112&&M.state==='kick'&&
     M.ball.own.role==='FW'&&M.stats.fouls===1);
  ok('penalty: keeper on his line, attackers outside the box',
     gk._sp&&gk.y===16&&atkSpots.length>=4&&atkSpots.every(q=>q.y>190));
  const M2=buildMatch({x:324,y:500},0); globalThis.LM=M2; M2.state='play';
  const v2=M2.P.find(q=>q.t===0&&q.i===6); v2.x=324; v2.y=420;
  const o2=M2.P.find(q=>q.t===1&&q.role==='DF');
  awardFoul(o2,v2);
  const wall=M2.P.filter(q=>q.t===1&&q._sp&&q.y<420&&q.y>300);
  ok('foul outside box: free kick with a wall goal-side',
     M2.setPiece.kind==='freeKick'&&M2.ball.y===420&&wall.length>=3,
     'wall='+wall.length);
}
{ // referee: clean front tackle plays on, slide from behind whistles; 2nd yellow = red
  const realRandom=Math.random;
  const M=buildMatch({x:324,y:500},1); globalThis.LM=M; M.state='play';
  const carrier=M.ball.own; carrier.fx=0; carrier.fy=1;
  const tackler=M.P.find(q=>q.t===0&&q.role==='DF'); tackler.x=324; tackler.y=478;
  Math.random=()=>0.99;
  ok('no whistle when the challenge is clean', foulCheckReal(tackler,'tackle')===false&&M.state==='play');
  Math.random=()=>0;
  ok('slide from behind whistles a free kick', foulCheckReal(tackler,'slide')===true&&M.state==='kick');
  const M2=buildMatch({x:324,y:500},0); globalThis.LM=M2; M2.state='play';
  const v=M2.P.find(q=>q.t===0&&q.i===9); v.x=324; v.y=420;
  const off=M2.P.find(q=>q.t===1&&q.role==='DF'); off._yc=1; off._foulSlide=true; off._foulBehind=true;
  Math.random=()=>0;
  awardFoul(off,v);
  ok('second yellow sends the offender off to the sideline', off.park===1&&off.x===PW-8);
  Math.random=realRandom;
}
{ // AI auto pass goes forward to the open man ahead
  const {M,c}=passScenario();
  const fwdMate=M.P.find(p=>p.t===0&&p.i===9); fwdMate.x=324; fwdMate.y=420;
  const backMate=M.P.find(p=>p.t===0&&p.i===5); backMate.x=324; backMate.y=770;
  M.P.filter(p=>p.t===0&&p!==c&&p!==fwdMate&&p!==backMate).forEach(p=>{p.x=60;p.y=900});
  M.P.filter(p=>p.t===1&&!p.gk).forEach(p=>{p.x=90;p.y=180});
  const r=doPassReal(c,0,0,true,false);
  ok('AI auto pass finds the forward man', r===true&&M.ball.recv===fwdMate,
     'recv i='+(M.ball.recv&&M.ball.recv.i));
}


// ---------- round 3: clearance, tackle vs slide, press/contain ----------
ok('IN.clearBall is consumed by the engine', idx.includes('if(IN.clearBall){IN.clearBall=false;if(c&&!c.gk)doClear(c,CI.x,CI.y)}'));
ok('standing tackle stays on his feet (no Roll/slide flag)',
   idx.includes("c._tk='tackle';c.lunge=.22;c.tcd=.75;c.slide=0"));
ok('slide reach longer than tackle reach', idx.includes("controlled._tk==='slide'?46:28"));
ok('slide recovery longer than tackle recovery',
   idx.includes("challenger._tk==='slide'?1.5:.75") && idx.includes('c.tcd=1.55'));
ok('team press has a cooldown and roles the AI reads',
   idx.includes('M.pressCd=4.5') && idx.includes('p._pressUntil&&M.t<p._pressUntil'));
ok('AI clears under pressure in his own third', idx.includes('if(doClear(p,(p.x<PW/2?-1:1)*.7,dir))return'));

// clearance planner: safe direction, wing, power, height
const cl0=GP.clearance({x:324,y:850,team:0,PW,PH,ix:0,iy:0,opps:[]});
ok('clearance goes forward and wide, not central',
   cl0.dy<-.55 && Math.abs(cl0.tx-PW/2)>90 && cl0.ty<850-240, JSON.stringify(cl0));
ok('clearance power and height are safe but sane',
   cl0.speed>=240&&cl0.speed<=296&&cl0.vh>=80&&cl0.vh<=98&&cl0.speed*cl0.flight*.82>260,
   'spd='+cl0.speed.toFixed(0)+' vh='+cl0.vh.toFixed(0)+' flight='+cl0.flight.toFixed(2));
const clBack=GP.clearance({x:324,y:850,team:0,PW,PH,ix:0,iy:1,opps:[]});
ok('stick pointing at own goal never aims the clearance backward', clBack.dy<-.4,'dy='+clBack.dy.toFixed(2));
ok('stick biases the clearance side',
   GP.clearance({x:324,y:850,team:0,PW,PH,ix:-1,iy:-.4,opps:[]}).tx<PW/2 &&
   GP.clearance({x:324,y:850,team:0,PW,PH,ix:1,iy:-.4,opps:[]}).tx>PW/2);
const clBlocked=GP.clearance({x:324,y:850,team:0,PW,PH,ix:0,iy:0,
  opps:[{x:545,y:540},{x:455,y:500},{x:560,y:465}]});
ok('clearance avoids the crowded wing', clBlocked.tx<PW/2,'tx='+clBlocked.tx.toFixed(0));
const clT1=GP.clearance({x:324,y:150,team:1,PW,PH,ix:0,iy:0,opps:[]});
ok('clearance mirrored for team 1', clT1.dy>.55&&clT1.ty>150+240,JSON.stringify(clT1));

// parry goes wide
const pv0=GP.parry({x:340,kx:324,team:0,PW,speed:430});
const pv1=GP.parry({x:300,kx:324,team:1,PW,speed:430});
ok('keeper parry is wide and away from goal, both ends',
   Math.abs(pv0.vx)>Math.abs(pv0.vy)&&pv0.vy<0&&pv0.vx>0&&pv1.vy>0&&pv1.vx<0,
   JSON.stringify({pv0,pv1}));

// slide is a gamble, standing tackle is precise
ok('slide beats standing tackle front-on, loses from behind',
   GP.tackleChance({...tk,dfn:.95,att:.4,front:true,slide:true})>GP.tackleChance({...tk,dfn:.95,att:.4,front:true}) &&
   GP.tackleChance({...tk,dfn:.95,att:.4,behind:true,slide:true})<GP.tackleChance({...tk,dfn:.95,att:.4,behind:true}));
ok('slide precision decays faster with distance than a standing tackle',
   (GP.tackleChance({...tk,front:true,slide:true,dist:14})-GP.tackleChance({...tk,front:true,slide:true,dist:44}))>
   (GP.tackleChance({...tk,front:true,dist:14})-GP.tackleChance({...tk,front:true,dist:44})));

// extract doClear and simulate its contexts
const clearM=idx.match(/function doClear\(p,ix,iy\)\{[\s\S]*?\n(?=function endLive)/);
ok('doClear found', !!clearM);
globalThis.vib=()=>{}; globalThis.window={};
const doClearReal=eval('('+clearM[0].replace('function doClear','function')+')');
{ // own ball deep: cleared forward/wide/high, cooldown spent
  const M=buildMatch({x:324,y:850},0); globalThis.LM=M;
  const c=M.ball.own; M.ctrl=c.i;
  const r=doClearReal(c,0,0), sp=Math.hypot(M.ball.vx,M.ball.vy);
  ok('own ball in defensive third is cleared safe',
     r===true&&M.ball.own===null&&M.ball.vy<-140&&Math.abs(M.ball.vx)>60&&
     sp>=230&&sp<=300&&M.ball.vh>=80&&M.ball.lob>0&&c.clearCd>0&&c.kk>0,
     'v='+M.ball.vx.toFixed(0)+','+M.ball.vy.toFixed(0)+' vh='+M.ball.vh.toFixed(0));
  const vx=M.ball.vx;
  ok('clearance cooldown blocks an instant repeat',
     doClearReal(c,0,0)===false&&M.ball.vx===vx);
}
{ // own ball upfield: nothing happens, no cooldown spent
  const M=buildMatch({x:324,y:300},0); globalThis.LM=M;
  const c=M.ball.own;
  ok('clearance upfield does nothing absurd',
     doClearReal(c,0,-1)===false&&M.ball.own===c&&!(c.clearCd>0));
}
{ // opponent far away: no lunge, no cooldown, carrier untouched
  const M=buildMatch({x:324,y:850},1); globalThis.LM=M;
  const p=M.P.find(q=>q.t===0&&q.role==='DF'); p.x=324; p.y=600; p.vx=p.vy=0;
  const carrier=M.ball.own;
  ok('clearance vs a far opponent does nothing',
     doClearReal(p,0,-1)===false&&M.ball.own===carrier&&p.vx===0&&p.vy===0&&!(p.clearCd>0)&&!p.lunge);
}
{ // loose ball: close clears first-time, far does nothing
  const M=buildMatch({x:200,y:830},0); globalThis.LM=M;
  const p=M.P.find(q=>q.t===0&&q.role==='DF'); p.x=215; p.y=845;
  M.ball.own=null; M.ball.vx=40; M.ball.vy=60; M.ball.h=4;
  ok('loose ball close by is cleared first-time',
     doClearReal(p,0,0)===true&&M.ball.vy<-120&&M.ball.vh>=75,
     'vy='+M.ball.vy.toFixed(0)+' vh='+M.ball.vh.toFixed(0));
  const M2=buildMatch({x:200,y:830},0); globalThis.LM=M2;
  const p2=M2.P.find(q=>q.t===0&&q.role==='DF'); p2.x=200; p2.y=650;
  M2.ball.own=null;
  ok('loose ball far away is not teleported to', doClearReal(p2,0,0)===false&&!(p2.clearCd>0));
}
{ // opponent close in the box: poke-clear wins it away, never keeps possession;
  // a miss leaves the carrier with the ball and slows the defender
  const realRandom=Math.random;
  const M=buildMatch({x:324,y:850},1); globalThis.LM=M;
  const carrier=M.ball.own; carrier.fx=0; carrier.fy=1;
  const p=M.P.find(q=>q.t===0&&q.role==='DF'); p.x=324; p.y=872; M.ctrl=p.i;
  Math.random=()=>0;
  ok('poke-clear takes the ball away from a close carrier',
     doClearReal(p,0,0)===true&&M.ball.own===null&&M.ball.own!==p&&M.ball.vy<-120);
  const M2=buildMatch({x:324,y:850},1); globalThis.LM=M2;
  const carrier2=M2.ball.own; carrier2.fx=0; carrier2.fy=1;
  const p2=M2.P.find(q=>q.t===0&&q.role==='DF'); p2.x=324; p2.y=872; p2.vx=0; p2.vy=-60; M2.ctrl=p2.i;
  Math.random=()=>0.999;
  ok('missed poke-clear leaves carrier in possession, defender slowed',
     doClearReal(p2,0,0)===false&&M2.ball.own===carrier2&&Math.abs(p2.vy)<40&&p2.clearCd>0);
  Math.random=realRandom;
}
{ // teammate has it: clear button must not steal his ball
  const M=buildMatch({x:324,y:850},0); globalThis.LM=M;
  const mate=M.ball.own;
  const p=M.P.find(q=>q.t===0&&q.role==='DF'); p.x=340; p.y=860;
  ok('clearance never takes a teammate\'s ball',
     doClearReal(p,0,0)===false&&M.ball.own===mate&&!(p.clearCd>0));
}

console.log(fails?`\n${fails} FAILURES`:'\nALL PASS (gameplay)');
process.exit(fails?1:0);
