import assert from 'node:assert';
import {createRequire} from 'node:module';
const F=createRequire(import.meta.url)('../football-plus.js');
assert.equal(F.SHOTS.length,36,'36 shot styles');
assert.ok(new Set(F.SHOTS.map(s=>s.name)).size===36,'unique names');
assert.ok(F.SHOTS.filter(s=>Math.abs(s.curve)>0.8).length>=12,'many curved');
const b={vx:0,vy:-200,vh:0};F.applyShot(b,F.SHOTS[0],1);
assert.ok(b.cv&&Math.abs(b.cv.w)>1,'curved shot spin');
let vx=0,vy=-200,spin=1.7;for(let i=0;i<60;i++){const m=F.magnus(vx,vy,spin,1/60);vx=m.vx;vy=m.vy;spin=m.spin}
assert.ok(Math.abs(vx)>20,'magnus bends ball sideways '+vx);
assert.equal(F.rolePose({gk:true,x:0,y:0,vx:0,vy:0},{x:50,y:-80,vx:0,vy:180}).pose,'keeper-dive');
assert.equal(F.rolePose({x:0,y:0,vx:0,vy:0,hit:.3},{x:9,y:9,vx:0,vy:0}).pose,'fall');
assert.equal(F.rolePose({x:0,y:0,vx:3,vy:0},{x:500,y:500,vx:0,vy:0}).pose,'idle-stand');
assert.equal(F.rolePose({role:'DF',x:0,y:0,vx:10,vy:0},{x:40,y:0,vx:0,vy:0,own:{}}).pose,'jockey');
console.log('ALL PASS (football-plus)');
