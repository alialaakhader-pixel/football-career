import assert from 'node:assert';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const F=createRequire(import.meta.url)('../football-plus.js');
// placement: central shot, keeper right of centre -> ball crosses left corner area
for(const [gkX,sign] of [[338,-1],[310,1]]){
  const b={x:324,y:320,vx:0,vy:-240,h:1.5};
  F.applyShot(b,F.SHOTS[6],{gk:{x:gkX,y:30}});
  const crossX=b.x+b.vx*(320/Math.abs(b.vy));
  assert(Math.sign(crossX-324)===sign&&Math.abs(crossX-324)>18,`placed away from keeper ${crossX}`);
}
// engine: normal shots go through saveChance, realistic base, fewer holds
for(const f of ['../index-gh.html','../index-main.html']){
  const s=fs.readFileSync(new URL(f,import.meta.url),'utf8');
  assert(s.includes('(sp>170||B.chip)'),'save threshold');
  assert(s.includes('pc=.60+o.k*.20'),'save base');
  assert(s.includes('cl(.14+k*.30-sp/1050'),'hold chance');
  assert(s.includes('football-plus.js?v=20261222-3'),'cache buster');
}
// save probability sanity (formula mirrored from index.html)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const save=(corner,sp)=>clamp(.60+.75*.20-corner*.48-clamp((sp-235)/850,0,.30),.04,.88);
assert(save(0,230)>.65,'central slow mostly saved');
assert(save(.9,300)<.35,'corner fast mostly goal');
console.log('ALL PASS v3');
