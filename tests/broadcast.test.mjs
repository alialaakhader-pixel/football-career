// Broadcast layer checks (run: node tests/broadcast.test.mjs)
// Loads cine.js (BCAST) + commentary.js into a fake DOM sandbox and drives
// a fake live match through window.__M / window.G3D hooks.
import fs from 'node:fs';
import vm from 'node:vm';
let fails = 0;
const ok = (name, cond, extra='') => { console.log((cond?'PASS':'FAIL'), name, extra); if(!cond) fails++; };
const cineSrc = fs.readFileSync(new URL('../cine.js', import.meta.url), 'utf8');
const commSrc = fs.readFileSync(new URL('../commentary.js', import.meta.url), 'utf8');

function makeEnv(opts={}) {
  const env = { now: 1000000, els: [], intervals: [], timers: [] };
  let timerId = 0;
  class El {
    constructor(tag){ this.tag=tag; this.id=''; this.children=[]; this.style={};
      this._html=''; this.textContent=''; this.offsetWidth=100; this.removed=false;
      this._qs={}; const s=new Set();
      this.classList={ _s:s, contains:c=>s.has(c), add:c=>s.add(c), remove:c=>s.delete(c) };
      env.els.push(this); }
    set innerHTML(v){ this._html=v; } get innerHTML(){ return this._html; }
    appendChild(c){ this.children.push(c); return c; }
    remove(){ this.removed=true; }
    addEventListener(){}
    querySelector(sel){ return this._qs[sel] || (this._qs[sel]=new El('div')); }
  }
  env.El = El;
  const store = new Map(Object.entries(opts.storage || {}));
  const sandbox = {
    console, Math, JSON, Promise, Error,
    Date: class extends Date { static now(){ return env.now; } },
    performance: { now: () => env.now },
    requestAnimationFrame: fn => { fn(); return 1; },
    cancelAnimationFrame: () => {},
    matchMedia: () => ({ matches: !!opts.reduced }),
    document: { hidden:false, head:new El('head'), body:new El('body'),
      createElement: t => new El(t),
      getElementById: id => env.els.find(e=>e.id===id && !e.removed) || null,
      addEventListener: () => {} },
    localStorage: { getItem:k=>store.has(k)?store.get(k):null,
                    setItem:(k,v)=>store.set(k,String(v)) },
    addEventListener: () => {},
    setInterval: (fn,ms) => { env.intervals.push({fn,ms}); return env.intervals.length; },
    clearInterval: () => {},
    setTimeout: (fn,ms) => { const id=++timerId; env.timers.push({id,fn,due:env.now+(ms||0)}); return id; },
    clearTimeout: id => { const i=env.timers.findIndex(t=>t.id===id); if(i>=0) env.timers.splice(i,1); },
    fetch: async () => ({ ok:false, status:404, json:async()=>({}) }),
    Audio: class { constructor(){ this.volume=1; } play(){ return Promise.resolve(); } pause(){} },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  env.sandbox = sandbox;
  env.tick = (ms=260) => { env.now += ms; env.intervals.forEach(i=>i.fn()); };
  env.byId = id => env.els.find(e=>e.id===id && !e.removed);
  env.load = () => { vm.runInContext(cineSrc, sandbox); vm.runInContext(commSrc, sandbox); };
  return env;
}
function fakeMatch(over={}) {
  const P = Array.from({length:22},(_,i)=>({ t:i<11?0:1, i, nm:i===9?'نجم الفريق':'', cel:0, hide:false }));
  return Object.assign({
    cfg:{ homeName:'الأهلي', awayName:'الزمالك', homeKit:'#c00', awayKit:'#fff', career:true, userSlot:9 },
    P, ball:{ x:324, y:500, vx:0, vy:0, own:P[9], last:null },
    sc:[0,0], t:900, dur:1800, half:1, state:'play', st:0, ctrl:9, concede:null,
    stats:{ g:0,a:0,sh:3,pa:10,pc:8,tk:1 }, over:false,
  }, over);
}
function fakeG3D(env, quality=2) {
  const cam = { fov:46, position:{ x:42,y:15,z:95,
      set(x,y,z){ this.x=x; this.y=y; this.z=z; } },
    lookAt(){}, updateProjectionMatrix(){ this.proj=(this.proj||0)+1; } };
  const G = { ready:true, fx:true, fp:0, replayOn:true, crowdJump:0, camOv:null,
    quality:()=>quality, camObj:()=>cam, renders:0,
    render(M){ G.renders++; G.lastFov=cam.fov; } };
  env.sandbox.G3D = G; env.cam = cam; return G;
}

// ---------- pure logic ----------
{
  const e = makeEnv(); e.load();
  const L = e.sandbox.BCAST.logic;
  ok('BCAST + GOALCINE + playCine exposed', !!e.sandbox.BCAST && !!e.sandbox.GOALCINE && typeof e.sandbox.playCine==='function');
  ok('minute from t/dur', L.minute({t:900,dur:1800})===45 && L.minute({t:9999,dur:1800})===90);
  ok('progress direction per team', L.progress(100,0,1000)>.85 && L.progress(100,1,1000)<.15);
  ok('danger rises in final third only', L.danger(500,0,1000)===0 && L.danger(60,0,1000)>.9 && L.danger(940,1,1000)>.9);
  ok('fov wide->tight bounded', L.fovFor(0)===50 && L.fovFor(1)===39 && L.fovFor(5)>=38);
  const r1=L.replay(4.0), r2=L.replay(1.2), r0=L.replay(6.0);
  ok('replay phases', r1.active&&r1.angle===0&&r2.active&&r2.angle===1&&r2.blend===1&&!r0.active);
  ok('possession %', JSON.stringify(L.possession([3,1]))==='[75,25]');
  ok('tally words', /الثاني/.test(L.tallyWord(2)) && /هاتريك/.test(L.tallyWord(3)) && L.tallyWord(1)==='');
}

// ---------- score bug / stats / possession sampling ----------
{
  const e = makeEnv(); const M = fakeMatch(); e.sandbox.__M = () => M;
  fakeG3D(e); e.load();
  M.ball.y = 120; // team0 deep in attacking third
  for (let i=0;i<6;i++) e.tick();
  const bug = e.byId('bcBug');
  ok('score bug visible', !!bug && bug.classList.contains('on'));
  ok('bug shows score+minute', /0 - 0/.test(bug.querySelector('.bcRow').innerHTML) && /45/.test(bug.querySelector('.bcRow').innerHTML),
     bug.querySelector('.bcRow').innerHTML);
  const st = e.sandbox.BCAST.state();
  ok('possession+attack sampled', st.possession[0]===100 && st.attacks[0]===1, JSON.stringify(st));
  ok('danger+momentum react', st.danger>.5 && st.momentum>0, JSON.stringify(st));
  ok('stats strip on demand', e.sandbox.BCAST.stats()===true &&
     /الاستحواذ/.test(e.byId('bcStrip').querySelector('.bcB').textContent),
     e.byId('bcStrip').querySelector('.bcB').textContent);
  e.sandbox.BCAST.setScoreBug(false); e.tick();
  ok('score bug can be hidden by coordinator', !bug.classList.contains('on'));
}

// ---------- contextual FOV zoom via G.render wrap ----------
{
  const e = makeEnv(); const M = fakeMatch(); e.sandbox.__M = () => M;
  const G = fakeG3D(e); e.load(); e.tick(); // installs hooks
  M.ball.y = 500; for (let i=0;i<8;i++){ e.tick(); e.now+=50; G.render(M); }
  const wideFov = e.cam.fov;
  M.ball.y = 70; for (let i=0;i<14;i++){ e.tick(); e.now+=50; G.render(M); }
  ok('zoom tightens on attack, wide in build-up', wideFov>47 && e.cam.fov<wideFov-4,
     `wide=${wideFov.toFixed(1)} tight=${e.cam.fov.toFixed(1)}`);
  G.fp = 1; const before = e.cam.fov; e.now+=50; G.render(M);
  ok('FP camera never fought', e.cam.fov===before);
}

// ---------- goal card, tally, replay strip/angle/slow-mo ----------
{
  const e = makeEnv(); const M = fakeMatch(); e.sandbox.__M = () => M;
  const G = fakeG3D(e); e.load(); e.tick();
  M.sc=[1,0]; M.state='goal'; M.st=6.2; M.concede=1;
  M.ball.last = M.P[9]; M.ball.y=40;
  e.tick();
  const card = e.byId('bcCard');
  ok('scorer card shown', !!card && card.classList.contains('on') &&
     /نجم الفريق/.test(card.querySelector('.bcB').textContent), card && card.querySelector('.bcB').textContent);
  ok('crowd jump on goal', G.crowdJump>0);
  // replay angle 1
  M.st=4.0; e.tick();
  const rp = e.byId('bcReplay');
  ok('replay strip angle 1', rp.classList.contains('on') && /الرئيسية/.test(rp.querySelector('.bcAng').textContent));
  // g3d installs its camOv; our wrap blends to behind-goal angle 2 + slow-mo
  M.st=1.4; e.tick();
  ok('replay strip angle 2 slow-mo', /زاوية ثانية/.test(rp.querySelector('.bcAng').textContent) &&
     /بطيئة/.test(rp.querySelector('.bcAng').textContent), rp.querySelector('.bcAng').textContent);
  G.camOv = function(){ e.cam.position.set(20,6,30); };
  G.camOv(0.016);
  ok('second angle blends camera behind goal', e.cam.position.z<13.5+1 && e.cam.fov<42,
     JSON.stringify(e.cam.position)+' fov='+e.cam.fov);
  G.render(M); const stBefore = M.st; e.now+=50; G.render(M); // first frame dt=0 by design
  ok('slow-mo returns goal timer (capped)', M.st>stBefore && M.st-stBefore<0.05, `${stBefore}->${M.st}`);
  e.sandbox.BCAST.setSlowMo(false); const st2=M.st; e.now+=50; G.render(M);
  ok('slow-mo can be disabled', M.st===st2);
  M.state='play'; e.tick();
  ok('replay strip hides after goal', !rp.classList.contains('on'));
}

// ---------- substitution auto-detect + API ----------
{
  const e = makeEnv(); const M = fakeMatch(); e.sandbox.__M = () => M;
  fakeG3D(e); e.load(); e.tick();
  M.P[9].nm = 'البديل الذهبي'; e.tick();
  const card = e.byId('bcCard');
  ok('sub card auto-detected', /البديل الذهبي/.test(card.querySelector('.bcB').textContent) &&
     /نجم الفريق/.test(card.querySelector('.bcB').textContent), card.querySelector('.bcB').textContent);
  ok('sub API', e.sandbox.BCAST.sub({on:'أ',off:'ب',team:'الأهلي',minute:70})===true);
}

// ---------- low quality: effects off, DOM bug stays ----------
{
  const e = makeEnv(); const M = fakeMatch(); e.sandbox.__M = () => M;
  const G = fakeG3D(e, 0); e.load(); e.tick();
  M.ball.y = 70;
  for (let i=0;i<10;i++){ e.tick(); e.now+=50; G.render(M); }
  ok('lowQ: no FOV zoom', e.cam.fov===46, 'fov='+e.cam.fov);
  ok('lowQ: bug still on', e.byId('bcBug').classList.contains('on'));
  ok('lowQ: state reports fx off', e.sandbox.BCAST.state().fx===false && e.sandbox.BCAST.state().lowQ===true);
  e.sandbox.GOALCINE.show({mine:true,scorer:'x',score:'1 - 0'});
  ok('lowQ: no goal confetti', !/gcCf/.test(e.byId('goalCine').innerHTML));
  M.sc=[1,0]; M.state='goal'; M.st=1.4; M.concede=1; e.tick();
  ok('lowQ: replay strip without slow-mo label', !/بطيئة/.test(e.byId('bcReplay').querySelector('.bcAng').textContent));
}

// ---------- commentary context ----------
{
  const e = makeEnv(); e.load();
  const C = e.sandbox.COMM;
  ok('hat-trick pool', /هاتريك|الثالث/.test(C.line('goal',{tally:3,name:'نجم'})));
  ok('brace pool', /الثاني|ثنائية/.test(C.line('goal',{tally:2})));
  ok('comeback pool', /العودة|قلبنا|ريمونتادا/.test(C.line('goal',{comeback:true})));
  ok('late pressure pool', /الوقت بيجري|دقائق أخيرة|الأعصاب/.test(C.line('attack',{minute:84,diff:-1})));
  const _rc=C.line('card',{red:true}); ok('red card pool', /حمراء|طرد|أحمر/.test(_rc), _rc);
  ok('late penalty pool', /قاتل|الأخيرة/.test(C.line('penalty',{minute:88})));
  ok('full win/loss/draw pools',
     /الفوز|انتصرنا/.test(C.line('full',{diff:2,score:'2 - 0'})) &&
     /خسارة|هزيمة/.test(C.line('full',{diff:-1,score:'0 - 1'})) &&
     /تعادل/.test(C.line('full',{diff:0,score:'1 - 1'})));
  ok('half lead/trail pools', /متقدمين|ممتاز/.test(C.line('half',{diff:1})) &&
     /متأخرين|العودة/.test(C.line('half',{diff:-1})));
  // streaks via note() then line()
  C.note('miss',{minute:60}); C.note('miss',{minute:63});
  const ctx = C.note('miss',{minute:66});
  ok('chance streak tracked', ctx.streak.chances===3, JSON.stringify(ctx.streak));
  ok('miss streak pool', /فرصة ورا فرصة|الضغط متواصل|كام فرصة|بنقرّب/.test(C.line('miss',{minute:66,streak:ctx.streak})));
  let prev='', repeat=false;
  for (let i=0;i<40;i++){ const l=C.line('goal'); if(l===prev) repeat=true; prev=l; }
  ok('no consecutive goal repeat (40)', !repeat);
  // emit records tally + context()
  C.emit('goal',{name:'هداف',minute:30,score:'1 - 0'});
  ok('context tally after emit', C.context().tally['هداف']===1, JSON.stringify(C.context()));
}

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
