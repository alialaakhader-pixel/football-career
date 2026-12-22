import assert from 'node:assert';import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const idx=read('index.html'),life=read('life.html'),lm=read('life-mode.js'),cp=read('cp11.js'),ui7=read('ui7.js');
let FLASH=0;globalThis.flash=()=>{FLASH++};

/* ---- posts / crossbar: one contact = one bounce ---- */
const bpm=idx.match(/const BP=\{[\s\S]*?\n\};/);assert.ok(bpm,'BP found');
const BP=eval('('+bpm[0].replace('const BP=','').replace(/;$/,'')+')');
const PW=760,PH=1140,GW=82,GX0=(PW-GW)/2,GX1=(PW+GW)/2,BAR=27;
function sim(B,steps=300){let hits=0;for(let i=0;i<steps;i++){const f0=FLASH;BP.step(B,1/120);BP.posts(B,PW,PH,GX0,GX1,BAR);if(FLASH>f0)hits++;if(B.y>260||B.y<-60)break}return hits}
for(const sp of[80,120,200,300,380]){
  const B={x:GX0,y:60,h:5,vx:0,vy:-sp,vh:0,bnc:0};
  assert.equal(sim(B),1,`head-on post ${sp}: exactly one hit`);
  assert.ok(B.y>0,`head-on post ${sp}: stays in play, not into goal (y=${B.y.toFixed(1)})`);
}
for(const [x,vx,vy] of [[GX0-14,55,-240],[GX0+14,-55,-240],[GX1+10,-40,-300],[GX1-18,70,-180]]){
  const B={x,y:70,h:8,vx,vy,vh:0,bnc:0};const hits=sim(B);
  assert.ok(hits<=1,`angled post (${x},${vx},${vy}): at most one hit, got ${hits}`);
}
{ // just inside the post still goes in
  const B={x:GX0+6,y:60,h:5,vx:0,vy:-250,vh:0,bnc:0};
  assert.equal(sim(B),0,'inside-post shot untouched');assert.ok(B.y<0,'inside-post shot crosses line (goal)');
}
{ // just outside the post stays out
  const B={x:GX0-6,y:60,h:5,vx:0,vy:-250,vh:0,bnc:0};
  assert.equal(sim(B),0,'outside-post shot untouched');assert.ok(B.y<0,'outside-post shot crosses wide');
}
{ // crossbar: trajectory that actually reaches bar height at the line
  const B={x:PW/2,y:55,h:20,vx:0,vy:-230,vh:45,bnc:0};
  const hits=sim(B);assert.equal(hits,1,'crossbar: exactly one hit');assert.ok(B.vy>0,'crossbar: rebounds into play');
}
{ // under the bar centrally: goal, no woodwork
  const B={x:PW/2,y:55,h:14,vx:0,vy:-230,vh:20,bnc:0};
  assert.equal(sim(B),0,'under-bar shot untouched');assert.ok(B.y<0,'under-bar shot crosses (goal)');
}

/* ---- foul: whistle on contact, not on button press ---- */
assert.match(idx,/phase!=='contact'\)\{c\._refPend=/,'launch only registers pending check');
assert.match(idx,/function resolveRefPend\(c\)/,'resolveRefPend exists');
assert.match(idx,/challenger\._refPend=null;o\.hit/,'clean win cancels pending foul');
assert.match(idx,/dist\(challenger,o\)<=26\)resolveRefPend\(challenger\)/,'miss in contact range rolls foul');
assert.match(idx,/else if\(dist\(cp,o\)<=26\)resolveRefPend\(cp\)/,'pending fires when slide reaches carrier');
assert.match(idx,/window\.__ref\(p,'tackle','contact'\)/,'AI clearance foul stays immediate at contact');
assert.ok(!idx.includes('_refRolled'),'old launch-roll flag gone');
assert.match(idx,/reach=controlled&&controlled\._tk==='slide'\?32:24/,'manual duel resolves at boot range');

/* ---- life.html: animated crowd, lighter load, local three ---- */
assert.ok(!life.includes('cdn.jsdelivr.net'),'no CDN three');
assert.match(life,/"three":"\.\/lib\/three\.module\.js"/,'local three importmap');
assert.ok(!/glb:true,lod,mx:null/.test(life),'no statue userData (mx:null) for LOD fans');
assert.match(life,/for\(const c of src\.animations\|\|\[\]\)act\[c\.name\]=mx\.clipAction\(c\)/,'LOD clones get mixer from own clips');
assert.match(life,/loadFull\(RP\.names\.includes\(S\.avatar\)\?S\.avatar:'casual-walker'\)/,'only hero full model awaited');
assert.ok(!life.includes("RP.names.map(n=>L.loadAsync('assets/people/'+n+'.glb')"),'not loading all six full models');
assert.ok(!life.includes("'city-litter-bin'"),'6.3MB litter bin GLB dropped');
assert.match(life,/sun\.shadow\.mapSize\.set\(lowQ\?1024:2048/,'shadow capped at 2048');
assert.match(life,/isFan&&!u\.cm&&\(m==='cheer'\|\|m==='clap'\)/,'fans hop while cheering');

/* ---- life-mode: house roof/walls + dispose ---- */
assert.match(lm,/homeRoof=new THREE\.Group\(\)/,'roof group built');
assert.match(lm,/box\(scene,-41,1\.95,55,\.2,3\.9,10,wall\)/,'full-height side walls');
assert.ok(!lm.includes('box(scene,-41,.27,55,.2,.3,10,wall)'),'knee walls gone');
assert.match(lm,/homeRoof\.visible=!homeInside/,'roof hides inside, shows outside');
assert.match(lm,/const camDist=homeInside\?4\.6:9\.2/,'interior camera pulls in');
assert.match(lm,/o\.geometry\.dispose\(\)/,'stop disposes world geometry');

/* ---- press conference / negotiation: context release + asset cache ---- */
for(const [name,src] of [['cp11',cp],['ui7',ui7]]){
  assert.match(src,/forceContextLoss\(\)/,name+' forceContextLoss on close');
  assert.match(src,/renderer\.dispose\(\)/,name+' renderer.dispose on close');
  assert.match(src,/removeEventListener\('resize',onResize\)/,name+' resize listener removed');
}
assert.match(cp,/__pcAssets/,'cp11 assets cached across conferences');
assert.match(ui7,/__ngAssets/,'ui7 assets cached across visits');
assert.match(cp,/SU\.clone\(room\.scene\)/,'cp11 room cloned from template');
assert.match(ui7,/SU\.clone\(room\.scene\)/,'ui7 room cloned from template');

/* ---- cache bumps ---- */
assert.match(idx,/life-mode\.js\?v=20261222-9/,'life-mode cache bump');
assert.match(idx,/cp11\.js\?v=20261222-9/,'cp11 cache bump');
assert.match(idx,/ui7\.js\?v=20261222-9/,'ui7 cache bump');
assert.match(idx,/life\.html\?v=20261222-9/,'life.html cache bump');
console.log('v9 ALL PASS');
