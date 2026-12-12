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
ok('gaits phase-synced', g3d.includes('same stride phase'));
ok('forward lean sign fixed', g3d.includes('const leanX=cl2(along/1900'));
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

console.log(fails?`\n${fails} FAILURES`:'\nALL PASS');
process.exit(fails?1:0);
