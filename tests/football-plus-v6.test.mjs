import assert from 'node:assert';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const clips=JSON.parse(read('../assets/p/clips.json'));
const byId=Object.fromEntries(clips.map(c=>[c.id,c]));
// legal realistic moves present, broken q* take removed
for(const id of ['gf_kick','gf_pass','gf_slide','gf_trip','gf_celebrate','gf_sad','gf_header','gf_throw','gf_dribble','gf_bicycle','ua_idle','ua_walk','ua_jog','ua_sprint','ua_roll','ua_jump','ua_hit','ua_dance'])
  assert(byId[id],'missing clip '+id);
assert(!clips.some(c=>c.id.startsWith('q')),'broken q clips removed');
// quaternion tracks normalised, times monotonic, hips height sane
for(const c of clips.filter(c=>/^(gf|ua)_/.test(c.id))){
  assert(c.dur>0.2&&c.dur<3.2,c.id+' dur');
  for(const t of c.tr){
    for(let i=1;i<t.t.length;i++)assert(t.t[i]>t.t[i-1],c.id+' times');
    if(t.n.endsWith('.quaternion')){
      assert.strictEqual(t.v.length,t.t.length*4,c.id+' quat len');
      for(let i=0;i<t.v.length;i+=4){
        const n=Math.hypot(t.v[i],t.v[i+1],t.v[i+2],t.v[i+3]);
        assert(Math.abs(n-1)<0.01,c.id+' quat norm '+n);
      }
    }
    if(t.n==='mixamorigHips.position'){
      const ys=t.v.filter((_,i)=>i%3===1);
      assert(Math.min(...ys)>0&&Math.max(...ys)<130,c.id+' hipsY '+Math.min(...ys)+'..'+Math.max(...ys));
    }
  }
}
// UA loops close cleanly (<2deg first vs last on every bone)
for(const id of ['ua_idle','ua_walk','ua_jog','ua_sprint','ua_dance']){
  for(const t of byId[id].tr.filter(t=>t.n.endsWith('.quaternion'))){
    const a=t.v.slice(0,4),b=t.v.slice(-4);
    const d=Math.abs(a.reduce((s,v,i)=>s+v*b[i],0));
    assert(2*Math.acos(Math.min(1,d))*180/Math.PI<2,id+' loop gap '+t.n);
  }
}
// wiring + credits + cache busters
const g=read('../g3d.js');
for(const s of ["Kick:'gf_kick'","Pass:'gf_pass'","Roll:'gf_slide'","Victory:'gf_celebrate'","Idle:'ua_idle'","Walk:'ua_walk'","clips.json?v=20261222-5"])
  assert(g.includes(s),'g3d wiring '+s);
const cr=read('../CREDITS.txt');
assert(cr.includes('GameplayFootball')&&cr.includes('Unlicense')&&cr.includes('soccerviewer')&&cr.includes('Quaternius')&&cr.includes('CC0'),'credits');
const h=read('../index.html');
assert(h.includes('football-plus.js?v=20261222-6'),'cache buster v6');
assert(h.includes('(sp>170||B.chip)'),'keeper fix retained');
// stronger scales/physics/movement
for(const s of ['760*PS','1140*PS','GW=92','BAR=31','MAXV:395','KICK:1.62','DECEL:33','sp:74+str*.16','sprinting?1.42:1'])
  assert(h.includes(s),'scale '+s);

// v6 root fixes seen in visual diagnostic
for(const s of ['p._dive','dist(best,B)<14?1','const r=p.gk?26','stride=6+Math.min(5'])
  assert(h.includes(s),'v6 index '+s);
for(const s of ['width:7.32,height:2.44','.11*FIELD_UNITS_PER_METER',"Jog:'ua_jog',Sprint:'ua_sprint'",'gkDiveT','13.5,22,0,6'])
  assert(g.includes(s),'v6 g3d '+s);
const fp=read('../football-plus.js');
for(const s of ['0.94,20,0.40,74','da*.65','p.gkDiveT=Math.max'])
  assert(fp.includes(s),'v6 fplus '+s);
assert(!fp.includes('p.hit=.4;p.lunge'),'keeper trip removed');
console.log('ALL PASS v6');
