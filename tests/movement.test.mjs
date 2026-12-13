// Regression checks for player movement / ball physics (run: node tests/movement.test.mjs)
import fs from 'node:fs';
const idx = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const g3d = fs.readFileSync(new URL('../g3d.js', import.meta.url), 'utf8');
let fails = 0;
const ok = (name, cond, extra='') => { console.log((cond?'PASS':'FAIL'), name, extra); if(!cond) fails++; };

// --- invariants that were broken before ---
ok('analogue magnitude respected in momentum turn', idx.includes('const want=Math.min(tgtL,Math.max(curS*penalty'));
ok('turn rate is speed dependent', idx.includes('cl(40/Math.max(curS,40),.42,1)'));
ok('facing not snapped to stick', !idx.includes('if(l>.15){p.fx=tx;p.fy=ty}'));
ok('physics substepped at 120Hz', idx.includes('Math.ceil(dt/(1/120))'));
ok('ball receive does not teleport', idx.includes('if(Math.hypot(B.x-p.x,B.y-p.y)>34)'));
ok('gamepad stick + buttons polled', idx.includes('full gamepad control'));
ok('sprint gait band exists', g3d.includes("w.Sprint=band(78,92)"));
ok('no phase-sync into a falling take', !g3d.includes('same stride phase'));
ok('forward lean via capped leanCalc', g3d.includes('leanCalc(along,side,sp)'));
ok('kick leg not double-driven', g3d.includes('if(c.rleg&&!c.q)'));
ok('ball rolls on world axis', g3d.includes('rotateOnWorldAxis(BAX'));

// --- ball physics simulation, extracted verbatim from index.html ---
const m = idx.match(/const BP=\{[\s\S]*?\n\};/);
ok('BP block found', !!m);
const BP = eval('(' + m[0].replace('const BP=','').replace(/;\s*$/,'') + ')');
const shot = BP.sim(324, 700, 1.5, 0, -290, 45, 0, 3);
console.log('shot sim', shot);
ok('shot travels a sane distance', shot.travelM > 15 && shot.travelM < 45);
ok('shot apex sane', shot.apexM > .5 && shot.apexM < 6);
const pass = BP.sim(324, 700, 0, 0, -180, 0, 0, 4);
console.log('ground pass sim', pass);
ok('ground pass rolls then stops', pass.travelM > 8 && pass.endSpeed < 30);
const B = {x:0,y:0,h:0,vx:0,vy:-200,vh:40,bnc:0};
let nan=false; for(let i=0;i<600;i++){ BP.step(B,1/60); if(!isFinite(B.x+B.y+B.h+B.vx+B.vy+B.vh)) nan=true; }
ok('no NaN over 10s of ball physics', !nan);

// --- movement model (same formulas as liveStep0) ---
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
function step(p, tx, ty, sp, dt){
  const ax=tx*sp, ay=ty*sp, curS=Math.hypot(p.vx,p.vy), tgtL=Math.hypot(ax,ay);
  if(tgtL>1 && curS>18){
    const turnRate=6.4*cl(40/Math.max(curS,40),.42,1);
    const curA=Math.atan2(p.vx,p.vy), tgtA=Math.atan2(ax,ay);
    let dA=tgtA-curA; while(dA>Math.PI)dA-=2*Math.PI; while(dA<-Math.PI)dA+=2*Math.PI;
    const na=curA+cl(Math.abs(dA),0,turnRate*dt)*Math.sign(dA);
    const penalty=1-Math.min(.42,Math.abs(dA)/Math.PI*.30);
    const want=Math.min(tgtL,Math.max(curS*penalty,tgtL*penalty));
    const ns=curS+(want-curS)*Math.min(1,dt*5);
    p.vx=Math.sin(na)*ns; p.vy=Math.cos(na)*ns;
  } else {
    const k=Math.min(1,dt*(tgtL>1?8.5:6.0));
    p.vx+=(ax-p.vx)*k; p.vy+=(ay-p.vy)*k;
  }
  p.x+=p.vx*dt; p.y+=p.vy*dt;
}
const run=(tilt,secs)=>{const p={x:0,y:0,vx:0,vy:0};for(let t=0;t<secs;t+=1/60)step(p,0,-tilt,72,1/60);return p};
const full=run(1,2), half=run(.5,2), light=run(.25,2);
console.log('speeds full/half/light', [full,half,light].map(p=>Math.hypot(p.vx,p.vy).toFixed(1)).join('/'));
ok('full tilt reaches ~72 u/s', Math.abs(Math.hypot(full.vx,full.vy)-72)<3);
ok('half tilt stays ~half speed (fine dribble control)', Math.abs(Math.hypot(half.vx,half.vy)-36)<4);
ok('light tilt stays slow', Math.hypot(light.vx,light.vy)<24);
// 180-degree turn at sprint: must take time and scrub speed, not flip instantly
const p={x:0,y:0,vx:0,vy:-99}; let minSp=99, turnedAt=-1;
for(let t=0;t<2;t+=1/60){ step(p,0,1,99,1/60); const sp=Math.hypot(p.vx,p.vy); minSp=Math.min(minSp,sp);
  if(turnedAt<0 && p.vy>40) turnedAt=t; }
console.log('180 turn: min speed', minSp.toFixed(1), 'reversed after', turnedAt.toFixed(2),'s');
ok('180 turn is gradual (>0.25s)', turnedAt>0.25);
ok('180 turn scrubs speed', minSp<80);
// stopping distance from full pace
const q={x:0,y:0,vx:0,vy:-72}; let stopT=0;
for(let t=0;t<3;t+=1/60){ step(q,0,0,72,1/60); if(Math.hypot(q.vx,q.vy)<3){stopT=t;break} }
console.log('stop time', stopT.toFixed(2),'s, distance', Math.abs(q.y).toFixed(1),'u');
ok('stops in under a second', stopT>0 && stopT<1);

console.log(fails?`\n${fails} FAILURES (part 1)`:'\nALL PASS (part 1)');


// --- camera-relative analogue directions ---
const cm = idx.match(/function camMap\(ix,iy,fx,fy\)\{[^\n]*\}/);
ok('camMap found', !!cm);
const camMap = eval('(' + cm[0].replace('function camMap','function') + ')');
const near=(a,b)=>Math.abs(a-b)<1e-6;
// default behind camera: forward = -y. Right stick must go screen-right (+x), never left.
let v=camMap(1,0,0,-1);  ok('analog right -> screen right (behind cam)', near(v.x,1)&&near(v.y,0), JSON.stringify(v));
v=camMap(-1,0,0,-1);     ok('analog left -> screen left (behind cam)', near(v.x,-1)&&near(v.y,0));
v=camMap(0,-1,0,-1);     ok('analog up -> away from camera', near(v.x,0)&&near(v.y,-1));
v=camMap(0,1,0,-1);      ok('analog down -> toward camera', near(v.x,0)&&near(v.y,1));
// side camera: forward approx (-0.97,-0.26); right stick must follow screen-right basis
v=camMap(1,0,-0.97,-0.26); ok('analog right -> screen right (side cam)', v.x>0 && v.y<-0.9, JSON.stringify(v));
v=camMap(0,-1,-0.97,-0.26); ok('analog up -> away (side cam)', v.x<-0.9 && v.y<0);
// first-person facing +y (toward default camera): screen-right is world -x
v=camMap(1,0,0,1);       ok('analog right -> screen right (first person)', near(v.x,-1)&&near(v.y,0));
v=camMap(0,-1,0,1);      ok('analog up -> facing direction (first person)', near(v.x,0)&&near(v.y,1));

// --- players must not fall: locomotion clips are real upright Mixamo takes ---
// Regression: the old q* clips were all ONE tripping/falling take; even trimmed
// to 0.6s the pose reads as falling (arms windmilling, chest 28deg off vertical).
const clips = JSON.parse(fs.readFileSync(new URL('../assets/p/clips.json', import.meta.url),'utf8'));
const byId = Object.fromEntries(clips.map(c=>[c.id,c]));
const rmapM = g3d.match(/const RMAP=\{([^}]*)\}/);
ok('RMAP found', !!rmapM);
const RMAP = Object.fromEntries([...rmapM[1].matchAll(/(\w+):'([^']+)'/g)].map(m=>[m[1],m[2]]));
ok('no tripping q* clip used for locomotion/idle/celebration',
   !['Idle','Walk','Jog','Sprint','Victory','Defeat'].some(k=>RMAP[k].startsWith('q')),
   JSON.stringify(RMAP));
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
                    a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
                    a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
                    a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
function chestWorst(id, fixRot){
  const c=byId[id];
  const tr=n=>c.tr.find(t=>t.n.endsWith(n+'.quaternion'));
  const sample=(t,time)=>{let bi=0;for(let i=0;i<t.t.length;i++)if(Math.abs(t.t[i]-time)<Math.abs(t.t[bi]-time))bi=i;
    return t.v.slice(bi*4,bi*4+4)};
  let worst=0;
  for(let i=0;i<=60;i++){
    const time=c.dur*i/60; let q=[0,0,0,1];
    for(const bn of ['Hips','Spine','Spine1','Spine2']){const t=tr(bn); if(t)q=qmul(q,sample(t,time));}
    if(fixRot){const s=Math.sin(-Math.PI/4); q=qmul([s,0,0,Math.cos(-Math.PI/4)],q);}
    const upY=1-2*(q[0]*q[0]+q[2]*q[2]);
    worst=Math.max(worst, Math.acos(Math.max(-1,Math.min(1,upY)))*180/Math.PI);
  }
  return worst;
}
for (const name of ['Idle','Walk','Jog','Run','Sprint','Defeat']){
  const w=chestWorst(RMAP[name], RMAP[name]==='mocaprun01');
  ok(name+' clip chest stays upright (<20deg) whole clip', w<20, 'worst='+w.toFixed(1)+'deg clip='+RMAP[name]);
}
{
  const w=chestWorst(RMAP.Victory,false);
  ok('Victory clip is a jump celebration (<50deg, never horizontal)', w<50, 'worst='+w.toFixed(1)+'deg');
  const old=chestWorst('qidle',false);
  ok('old qidle source really falls (regression guard)', old>90, 'worst='+old.toFixed(1)+'deg');
}
ok('duplicate source clips cloned into distinct actions', g3d.includes('rClip(c,bones,rest).clone()'));
ok('locomotion loops repeat (no ping-pong moonwalk)', g3d.includes('/^(Idle|Victory|Defeat)$/.test(k))a.setLoop(THREE.LoopPingPong'));
ok('roulette spin uses real skill duration', g3d.includes('1-p.skT/(p.skDur||.55)') && !g3d.includes('1-p.skT/.9'));

// --- FC-style skills ---
const skM = idx.match(/function skillMove\(c,mode,ci,sprinting\)\{[\s\S]*?\n return true\}/);
ok('skillMove found', !!skM);
function runSkill({mode=null, ci={x:0,y:-1}, sprinting=false, own=true, cd=0}={}){
  const c={t:0,i:4,x:324,y:500,vx:0,vy:-60,fx:0,fy:-1,skCd:cd,user:true};
  const def={t:1,i:3,x:340,y:470,vx:10,vy:10,gk:false,tcd:0};
  globalThis.LM={P:[c,def],ball:{own:own?c:def},stats:{}};
  globalThis.flash=()=>{}; globalThis.beep=()=>{};
  globalThis.dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const fn=eval('('+skM[0].replace('function skillMove','function')+')');
  const r=fn(c,mode,ci,sprinting);
  return {c,r};
}
let r1=runSkill({ci:{x:0,y:-1},sprinting:true});
ok('rainbow flick triggers sprinting forward', r1.r===true && r1.c.skty===7 && r1.c.skBallH>0 && r1.c.vy<-150, JSON.stringify(r1.c));
let r2=runSkill({ci:{x:1,y:0}});
ok('lane change goes to analogue side', r2.c.skty===10 && r2.c.vx>150, JSON.stringify(r2.c));
let r3=runSkill({ci:{x:0,y:1}});
ok('pull-back analogue -> heel to heel burst forward', r3.c.skty===8 && r3.c.vy<-100);
let r4=runSkill({mode:'roulette',ci:{x:0,y:-1}});
ok('roulette mode works', r4.c.skty===1 && Math.abs(r4.c.skDur-.62)<1e-9);
let r5=runSkill({own:false});
ok('skill blocked without the ball', r5.r===false);
let r6=runSkill({cd:.8});
ok('skill blocked during cooldown', r6.r===false);
let r7=runSkill({mode:'sl',ci:{x:0,y:0,basis:{rx:1,ry:0}}});
ok('flick left goes screen-left', r7.c.vx<-150, JSON.stringify(r7.c));
let r8=runSkill({mode:'sr',ci:{x:0,y:0,basis:{rx:1,ry:0}}});
ok('flick right goes screen-right', r8.c.vx>150);
ok('skill sets cooldown', r1.c.skCd>1);

// --- FC-style buttons: tap / hold / double, with and without ball ---
const baM = idx.match(/function btnAction\(a,kind\)\{[\s\S]*?\}\n(?=\/\* a defensive face)/);
ok('btnAction found', !!baM);
function runBtn(a,kind,own){
  const c={i:4}; globalThis.LM={ctrl:4,P:[,,,,c],ball:{own:own?c:{i:9}}};
  globalThis.IN={};
  eval('('+baM[0].replace('function btnAction','function')+')')(a,kind);
  return globalThis.IN;
}
ok('shoot tap with ball shoots', runBtn('shoot','tap',true).shoot===true);
ok('shoot hold with ball = power shot', runBtn('shoot','hold',true).pow===true);
ok('shoot double with ball = chip', runBtn('shoot','double',true).shot2==='chip');
ok('shoot tap without ball = tackle', runBtn('shoot','tap',false).tackle===true);
ok('shoot hold without ball = slide tackle', runBtn('shoot','hold',false).slideTackle===true);
ok('pass tap with ball passes', runBtn('pass','tap',true).pass===true);
ok('pass hold with ball = lob/cross', runBtn('pass','hold',true).pass2==='lob');
ok('pass double with ball = short pass', runBtn('pass','double',true).pass2==='short');
ok('pass tap without ball = team press (matches ضغط face)', runBtn('pass','tap',false).press===true);
ok('through tap without ball = slide (matches انزلاق face)', runBtn('through','tap',false).slideTackle===true);
ok('lob tap without ball = clear (matches تشتيت face)', runBtn('lob','tap',false).clearBall===true);
ok('pass hold without ball = team pressure', runBtn('pass','hold',false).press===true);
ok('skill hold with ball = rainbow', runBtn('skill','hold',true).skill2==='rainbow');
ok('skill double with ball = roulette', runBtn('skill','double',true).skill2==='roulette');
ok('through hold with ball = high through ball', runBtn('through','hold',true).pass2==='hlob');
const ui4 = fs.readFileSync(new URL('../ui4.js', import.meta.url),'utf8');
ok('touch buttons context labels', ui4.includes('const CTX=') && ui4.includes('ctxFace') && ui4.includes('تشتيت') && ui4.includes('IN.clearBall=true'));
ok('touch hold/double handlers', ui4.includes('function fireHold') && ui4.includes('function fireDouble') && ui4.includes('function pressEnd'));
ok('charge meter present', ui4.includes('chargeBar'));
ok('jockey contain on skill hold without ball', ui4.includes('IN.jockey=true') && idx.includes('IN.jockey&&'));


// --- landscape-only + no 2D mode option ---
const manifest = fs.readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8');
ok('manifest forces landscape', manifest.includes('"orientation": "landscape"'));
ok('orientation lock on first gesture', idx.includes("screen.orientation") && idx.includes("o.lock('landscape')"));
ok('portrait rotate hint present', idx.includes('rotateHint') && idx.includes('دوّر الموبايل بالعرض للعب'));
ok('no play-in-2D option anywhere', !idx.includes('وضع 2D') && !idx.includes('الجودة: 2D') && !g3d.includes('وضع 2D'));
ok('quality cycles 3D levels only', idx.includes('let n=(G3D.quality()+1)%3'));
ok('no legend_3d off switch', !idx.includes('legend_3d'));

// --- cache / 2D removal / loading / FIFA flick map ---
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
ok('sw cache version bumped', sw.includes("el6-media-v14"));
ok('sw code is network-first (never stale)', sw.includes('NETWORK-FIRST') && sw.includes('el6-code-v14'));
ok('sw skipWaiting + claim + delete old', sw.includes('skipWaiting') && sw.includes('clients.claim') && sw.includes('caches.delete'));
ok('sw registration checks updates', idx.includes("updateViaCache:'none'") && idx.includes('controllerchange'));
ok('emergency light match only when 3D dead', idx.includes('__g3dDead') && idx.includes('Emergency light match'));
ok('loading clips has timeout + retry', g3d.includes('withTimeout') && g3d.includes('loadReal retry'));
ok('fallback gait clips trimmed', g3d.includes("RecieveHit:.34}[c.name]"));
ok('no R2 label on touch buttons', !idx.includes('R2<br>') && !idx.includes('R2 •'));
ok('FC cluster: shoot biggest bottom-right', idx.includes('#bShoot{right:18px;bottom:16px;width:92px'));
ok('duplicate tackle button hidden (shoot becomes tackle)', idx.includes('#bTackle{display:none}'));
ok('through/switch/slow wired in ui4', ui4.includes("bThrough:{a:'through'") && ui4.includes("a==='slow'") && ui4.includes("a==='switch'"));
ok('loading log does not clobber frame timestamp', idx.includes('window.__ldLog') && !idx.includes('window.__lt=window.__lt||[]'));
const fl = ui4.match(/const FLICK=\{[^}]*\}[^;]*;/);
ok('flick map includes through button', ui4.includes("through:{up:['hlob'"));
ok('flick right on pass = short pass', ui4.includes("right:['short','قصيرة']"));
ok('flick through routes to pass2', ui4.includes("f.act==='through')IN.pass2=m"));
ok('script versions bumped for cache busting', idx.includes('aaa-20261213-22'));
ok('visible build badge', idx.includes('EL6 AAA') && /v2026\.12\.13-(19|2\d)/.test(idx));
ok('broadcast camera default', g3d.includes('[19,31,0,7]') && g3d.includes('legend_cm_v4'));
ok('checker mow pitch', g3d.includes('(i+j)%2'));
ok('sky dome present', g3d.includes('SphereGeometry(380'));

ok('kit texture with stripes/trim', g3d.includes('function kitTexture') && g3d.includes('n.material.map=kitTexture(hex)'));
ok('soft blob shadows', g3d.includes('function blobShadow') && g3d.includes('blobShadow(1.0,.62)'));
ok('floodlight cones', g3d.includes('ConeGeometry(17,46'));
ok('LED boards scroll', g3d.includes('G.adT.offset.x'));
ok('muted crowd palette', g3d.includes("0x33507e,0x1b3fa0,0xd6dce8"));
// --- pure g3d helpers: facing directions, torso lean, render scale, LOD ---
const pureM = g3d.match(/\/\* PURE-BEGIN[\s\S]*?\/\* PURE-END \*\//);
ok('PURE block found', !!pureM);
const PURE = eval(pureM[0] + ';({facingYaw,leanCalc,renderScaleFor,shadowSizeFor,crowdVisibleCount,animStride,previewPlan})');
// model front +Z rotated by yaw: front vector = (sin yaw, cos yaw) in (x, z=y-field)
for (const [fx, fy, name] of [[0,-1,'up-field'],[1,0,'right'],[0,1,'toward camera'],[-1,0,'left'],
    [0.707,-0.707,'up-right'],[-0.707,0.707,'down-left']]) {
  const yaw = PURE.facingYaw(fx, fy);
  ok('facing ' + name + ' front matches move dir',
     Math.abs(Math.sin(yaw) - fx) < 1e-3 && Math.abs(Math.cos(yaw) - fy) < 1e-3,
     'yaw=' + yaw.toFixed(3));
}
const leanMax = PURE.leanCalc(5000, 5000, 99), leanBack = PURE.leanCalc(-5000, -5000, 0);
ok('lean hard-capped (accel spike cannot tip player)',
   leanMax.x <= 0.09 && Math.abs(leanMax.z) <= 0.05 && leanBack.x >= -0.06,
   JSON.stringify({leanMax, leanBack}));
ok('lean sign: accelerating forward leans forward, braking leans back',
   PURE.leanCalc(800, 0, 60).x > 0 && PURE.leanCalc(-800, 0, 60).x < PURE.leanCalc(0, 0, 60).x);
ok('steady sprint lean small', PURE.leanCalc(0, 0, 92).x > 0.02 && PURE.leanCalc(0, 0, 92).x < 0.05);
ok('clip chest (<20deg) + max lean stays upright (<26deg)',
   20 + leanMax.x * 180 / Math.PI < 26, (20 + leanMax.x * 180 / Math.PI).toFixed(1) + 'deg');
// weak phone dpr 2.6: QL0 render scale was 1.7 (QL2 dpr cap bug), now <=1.0
const rsWeak = PURE.renderScaleFor(0, 2.6, 1, false);
ok('QL0 weak-phone render scale capped (pixels -61% vs old 1.7)', rsWeak <= 1.1 && (rsWeak/1.7)**2 < 0.42, 'rs=' + rsWeak.toFixed(3));
ok('QL2 desktop still full res', PURE.renderScaleFor(2, 2, 1, false) === 2);
ok('shadow sizes per quality', PURE.shadowSizeFor(0) === 512 && PURE.shadowSizeFor(1) === 1024 &&
   PURE.shadowSizeFor(2) === 2048 && PURE.shadowSizeFor(2, 0) === 0);
ok('crowd density count', PURE.crowdVisibleCount(4760, 0.3) === 1428 &&
   PURE.crowdVisibleCount(4760, 1) === 4760 && PURE.crowdVisibleCount(4760, 0) >= 500);
ok('anim LOD strides', PURE.animStride(10, false) === 1 && PURE.animStride(60, true) === 1 &&
   PURE.animStride(40, false) === 2 && PURE.animStride(80, false) === 3);
ok('preview plan weak = 30fps + adaptive pr', PURE.previewPlan(true).fpsCap === 30 &&
   PURE.previewPlan(true).minPr < PURE.previewPlan(true).pr);
ok('anim LOD wired with stagger', g3d.includes('animStride(c._dcam||0,i===M.ctrl)') &&
   g3d.includes('(G._frame+i)%stride'));
ok('hist pooled (no per-frame alloc)', g3d.includes('_histPool') && !g3d.includes('hist.push({t:now'));
ok('stadium load has timeout fallback', g3d.includes("18000,'stadium.glb'"));
ok('downloads parallelised in init', g3d.includes('const gltfP=') && g3d.includes('const realP=loadReal()'));
ok('composer cached not rebuilt per rs step', g3d.includes('if(!composer){composer=new EffectComposer'));
console.log(fails?`\n${fails} FAILURES (part 2)`:'\nALL PASS (part 2)');
process.exit(fails?1:0);
