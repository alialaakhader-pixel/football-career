/* v10 career/press/menus/save/perf guards. Run: node tests/football-v10-career.test.mjs */
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
let n=0; const ok=(c,m)=>{assert(c,m);n++;console.log('ok -',m)};

/* ---- save-io functional (fake localStorage) ---- */
function fakeLS(init={},quota=Infinity){
  const m=new Map(Object.entries(init));
  return {get length(){return m.size},key:i=>[...m.keys()][i]??null,
    getItem:k=>m.has(k)?m.get(k):null,removeItem:k=>m.delete(k),
    setItem:(k,v)=>{v=String(v);let tot=v.length;for(const [kk,vv] of m)if(kk!==k)tot+=kk.length+vv.length;
      if(tot>quota)throw new Error('QuotaExceeded');m.set(k,v)},
    _m:m};
}
function loadSIO(ls){
  const ctx={window:{},localStorage:ls,document:{createElement:()=>({style:{}}),body:{appendChild(){}}},
    navigator:{},location:{reload(){ctx._reloaded=true}},confirm:()=>true,alert:t=>ctx._msg=t,
    toast:t=>ctx._msg=t,Blob:class{},URL:{createObjectURL:()=>'',revokeObjectURL(){}},FileReader:class{},setTimeout:(f)=>0};
  ctx.window=ctx; vm.createContext(ctx);
  vm.runInContext(read('save-io.js'),ctx);
  return ctx;
}
{ // export includes el6_/lc_, excludes backup + foreign keys
  const ls=fakeLS({legend_career_v1:'C',el6_life_v1:'L',el6_wardrobe_v1:'W',lc_save:'old',legend_bak_prev:'B',other_app:'X'});
  const ctx=loadSIO(ls); const snap=ctx.SIO._snap();
  ok(snap.el6_life_v1==='L'&&snap.el6_wardrobe_v1==='W'&&snap.lc_save==='old','export includes life/wardrobe/legacy');
  ok(!('legend_bak_prev' in snap)&&!('other_app' in snap),'export excludes backup/foreign');
}
{ // import = true replace; stale deleted; backup in file cannot overwrite undo backup
  const ls=fakeLS({legend_career_v1:'OLD',legend_stale:'STALE',el6_life_v1:'OLDLIFE'});
  const ctx=loadSIO(ls);
  ctx.SIO._apply(JSON.stringify({app:'masirat-najm',data:{legend_career_v1:'NEW',legend_bak_prev:'EVIL',evil_key:'X'}}));
  ok(ls.getItem('legend_career_v1')==='NEW','import writes new career');
  ok(ls.getItem('legend_stale')===null&&ls.getItem('el6_life_v1')===null,'import deletes stale keys (no merge)');
  ok(ls.getItem('evil_key')===null,'import rejects foreign keys');
  const bak=JSON.parse(ls.getItem('legend_bak_prev'));
  ok(bak.legend_career_v1==='OLD','undo backup is pre-import state, not file content');
  ctx.SIO.undo();
  ok(ls.getItem('legend_career_v1')==='OLD'&&ls.getItem('legend_stale')==='STALE','undo restores exactly');
}
{ // quota failure mid-import rolls back
  const ls=fakeLS({legend_career_v1:'OLD'},400);
  const ctx=loadSIO(ls);
  const big='x'.repeat(300);
  ctx.SIO._apply(JSON.stringify({app:'masirat-najm',data:{legend_career_v1:big,legend_a:big}}));
  ok(ls.getItem('legend_career_v1')==='OLD','quota failure rolls back, save intact');
}
{ // array data / garbage rejected
  const ls=fakeLS({legend_career_v1:'OLD'}); const ctx=loadSIO(ls);
  ctx.SIO._apply(JSON.stringify({app:'masirat-najm',data:['x']}));
  ok(ls.getItem('legend_career_v1')==='OLD','array payload rejected');
}

/* ---- pro-skills NaN guards ---- */
const PSK=(await import('../pro-skills.js')).default||globalThis.PSK;
{ const c=PSK.chance({skill:'nutmeg',drib:NaN,defQ:NaN,stamina:NaN,speed:NaN,space:NaN});
  ok(Number.isFinite(c.p)&&c.p>0,'chance() finite with NaN inputs: '+c.p);
  const g=PSK.gesture('skill','tap',{x:NaN,y:NaN},true);
  ok(g&&g.id==='context','gesture() NaN stick -> context, got '+(g&&g.id)); }

/* ---- static guards: cp11 / ui7 / ui4 / index ---- */
const cp=read('cp11.js'),u7=read('ui7.js'),u4=read('ui4.js'),ix=read('index.html');
ok(cp.includes('esc(clubName())')&&cp.includes('esc(q.q)'),'cp11 escapes club/question HTML');
ok(cp.includes('if(_doneFired)return'),'cp11 close/done idempotent');
ok(cp.includes('__pcDragCleanup')&&cp.includes("delete window[k]"),'cp11 removes drag listeners + debug globals');
ok(!cp.includes('preserveDrawingBuffer:true'),'cp11 no preserveDrawingBuffer');
ok(cp.includes('window.__roomSuitAssets')&&u7.includes('window.__roomSuitAssets'),'room+suit cache shared cp11/ui7');
ok((u7.match(/PlaneGeometry\(26,12\)/g)||[]).length===1,'ui7 duplicated backdrop removed');
ok(u7.includes('__negoSeason'),'ui7 one negotiation per season (wage farm closed)');
ok(u7.includes('opts.done&&opts.done(baseWage)'),'ui7 skip-sign proceeds at base wage');
ok(u7.includes('_signed'),'ui7 sign once');
ok(!u7.includes('__clipsJsonP'),'ui7 dead clips load removed v11');
ok(u4.includes('if(!CTX[c.a])c.a=DEF.b[k].a'),'ui4 unknown saved action sanitized');
ok(u4.includes('b.__ck!==bk'),'ui4 apply() caches style writes');
ok(u4.includes("mo.classList.contains('show')"),'ui4 tick idle in menus');
ok(ix.includes('career recovered from slot'),'index load recovers corrupt career from slot');
ok(ix.includes('__saveWarn'),'index save quota warned, not silent');
ok(ix.includes('save-io.js?v=20261222-11')&&ix.includes('cp11.js?v=20261222-11'),'changed scripts version-bumped');
console.log(`\nALL PASS (${n})`);
