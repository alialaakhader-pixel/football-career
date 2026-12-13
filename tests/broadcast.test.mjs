// Broadcast layer checks (run: node tests/broadcast.test.mjs)
// Loads cine.js (BCAST) + commentary.js into a fake DOM sandbox and drives
// a fake live match through window.__M / window.G3D hooks.
import fs from 'node:fs';
import vm from 'node:vm';
let fails = 0;
const ok = (name, cond, extra='') => { console.log((cond?'PASS':'FAIL'), name, extra); if(!cond) fails++; };
const cineSrc = fs.readFileSync(new URL('../cine.js', import.meta.url), 'utf8');
const commSrc = fs.readFileSync(new URL('../commentary.js', import.meta.url), 'utf8');
const pmSrc = fs.readFileSync(new URL('../prematch.js', import.meta.url), 'utf8');
const introSrc = fs.readFileSync(new URL('../intro.js', import.meta.url), 'utf8');

function makeEnv(opts={}) {
  const env = { now: 1000000, els: [], intervals: [], timers: [] };
  let timerId = 0;
  class El {
    constructor(tag){ this.tag=tag; this.id=''; this.children=[]; this.className='';
      this.style={ setProperty(k,v){ this[k]=v; } };
      this._html=''; this.textContent=''; this.offsetWidth=100; this.removed=false;
      this._qs={}; const s=new Set();
      this.classList={ _s:s, contains:c=>s.has(c), add:c=>s.add(c), remove:c=>s.delete(c) };
      env.els.push(this); }
    set innerHTML(v){ this._html=v; } get innerHTML(){ return this._html; }
    appendChild(c){ this.children.push(c); return c; }
    remove(){ this.removed=true; }
    addEventListener(){}
    setAttribute(){}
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
    sessionStorage: { getItem:()=>null, setItem:()=>{} },
    navigator: opts.navigator || { deviceMemory:8, hardwareConcurrency:8 },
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
  env.loadSrc = src => vm.runInContext(src, sandbox);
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
  const r1=L.replay(4.0), r2=L.replay(2.2), r3=L.replay(0.9), r0=L.replay(6.0);
  ok('replay 3 angles', r1.active&&r1.angle===0&&r2.angle===1&&r2.blend>.95&&
     r3.angle===2&&r3.blend2>.99&&!r0.active, JSON.stringify([r1,r2,r3]));
  ok('angle/shot/half labels', /خلف المرمى/.test(L.angleLabel(1,true)) &&
     /جانبية/.test(L.angleLabel(2,false)) && /قريبة/.test(L.shotLabel(.9,'play')) &&
     L.halfLabel({half:2})==='الشوط الثاني');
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
  ok('replay strip angle 2 slow-mo', /خلف المرمى/.test(rp.querySelector('.bcAng').textContent) &&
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

// ---------- broadcast UI upgrades: bug half/possession, goal kind, angle 3 ----------
{
  const e = makeEnv(); const M = fakeMatch(); M.half = 2; e.sandbox.__M = () => M;
  const G = fakeG3D(e); e.load(); e.tick(); e.tick();
  const bug = e.byId('bcBug');
  ok('bug shows half + possession', /الشوط الثاني/.test(bug.querySelector('.bcSub2').innerHTML) &&
     /استحواذ/.test(bug.querySelector('.bcSub2').innerHTML), bug.querySelector('.bcSub2').innerHTML);
  e.sandbox.GOALCINE.show({mine:true,scorer:'نجم',assist:'صانع',tally:3,score:'3 - 0',minute:80});
  const gc = e.byId('goalCine').innerHTML;
  ok('goal banner hat-trick kind + assist + replay hint',
     /هاتريك/.test(gc) && /صناعة صانع/.test(gc) && /الإعادة بعد لحظات/.test(gc), gc.slice(0,160));
  ok('goal banner confetti on high quality', /gcCf/.test(gc));
  // angle 3 sideline tracking via camOv wrap
  M.sc=[1,0]; M.state='goal'; M.st=0.9; M.concede=1; M.ball.x=100; M.ball.y=60; e.tick();
  ok('replay strip angle 3', /جانبية/.test(e.byId('bcReplay').querySelector('.bcAng').textContent),
     e.byId('bcReplay').querySelector('.bcAng').textContent);
  G.camOv = function(){ e.cam.position.set(20,6,30); };
  G.camOv(0.016);
  ok('angle 3 low sideline camera', e.cam.position.y<3 && e.cam.position.x<0 && e.cam.fov<=35,
     JSON.stringify(e.cam.position)+' fov='+e.cam.fov);
  ok('state shot label', typeof e.sandbox.BCAST.state().shot === 'string');
}

// ---------- low quality: DOM stays, heavy paint off ----------
{
  const e = makeEnv({storage:{legend_q:'0'}}); const M = fakeMatch(); e.sandbox.__M = () => M;
  fakeG3D(e, 0); e.load(); e.tick();
  ok('lowQ: bug tagged lowQ (no blur)', e.byId('bcBug').classList.contains('lowQ'));
  e.sandbox.GOALCINE.show({mine:true,scorer:'x',score:'1 - 0'});
  ok('lowQ: goal banner tagged lowQ', e.byId('goalCine').classList.contains('lowQ'));
  e.sandbox.COMM.emit('goal',{name:'هداف',minute:20,score:'1 - 0'});
  const cap = e.byId('commcap');
  ok('lowQ: caption chip, no blur', /ccChip/.test(cap.innerHTML) && cap.style.backdropFilter==='none',
     cap.innerHTML.slice(0,120));
}

// ---------- commentary variety: new pools, no-repeat window ----------
{
  const e = makeEnv(); e.load();
  const C = e.sandbox.COMM;
  ok('opener/extend/counter pools',
     /الافتتاح|أول أهداف|كسرنا/.test(C.line('goal',{diff:1,score:'1 - 0'})) &&
     /نوسّع|الفارق|كمان/.test(C.line('goal',{diff:3,score:'3 - 0'})) &&
     /مرتدة|خطفناها/.test(C.line('goal',{counter:true})));
  ok('late miss/save + big win + half draw pools',
     /القاتل|آخر الدقائق|التعادل/.test(C.line('miss',{minute:88})) &&
     /القاتل|آخر لحظة/.test(C.line('save',{minute:88})) &&
     /عريض|كبير/.test(C.line('full',{diff:4,score:'4 - 0'})) &&
     /بالتعادل|متكافئ/.test(C.line('half',{diff:0})));
  const pools = C.pools();
  ok('pool sizes grew', pools.goal>=16 && pools.miss>=10 && pools.attack>=7, JSON.stringify(pools));
  const seen = new Set(); let dup = false;
  for (let i=0;i<pools.goal;i++){ const l=C.line('goal'); if(seen.has(l)) dup=true; seen.add(l); }
  ok('full goal pool cycle without repeat', !dup && seen.size===pools.goal, seen.size+'/'+pools.goal);
  let prevOpen='', openRepeat=0;
  for (let i=0;i<60;i++){ const l=C.line(i%2?'miss':'attack',{minute:30});
    const op=l.split(/[!؟…\s]/)[0]; if(op===prevOpen) openRepeat++; prevOpen=op; }
  ok('opener word rarely repeats back-to-back', openRepeat<=2, 'repeats='+openRepeat);
}

// ---------- prematch: h2h bar, venue/form lines, lowQ ----------
{
  const e = makeEnv(); const M = fakeMatch(); M.state='kick'; M.st=1.1; M.t=0;
  e.sandbox.__M = () => M; e.sandbox.G3D = { failed:true };
  e.loadSrc(pmSrc);
  const L = e.sandbox.PREMATCH.logic;
  ok('h2h split + verdict', L.h2h(80,60).home===57 && /متكافئة/.test(L.h2h(70,70).verdict) && L.h2h(0,70)===null);
  e.sandbox.PREMATCH.start({homeName:'الأهلي',awayName:'الزمالك',homeKit:'#c00',awayKit:'#fff',
    homeStr:84,awayStr:72,homeForm:'4-3-3',awayForm:'4-4-2',venue:'استاد القاهرة'},4.4);
  const pm = e.byId('pmCine');
  ok('prematch h2h bar + formations', !!pm && /pmH2hBar/.test(pm.innerHTML) &&
     /4-3-3/.test(pm.innerHTML) && /54% – 46%/.test(pm.innerHTML));
  const e2 = makeEnv({storage:{legend_q:'0'}}); const M2 = fakeMatch(); M2.state='kick'; M2.t=0;
  e2.sandbox.__M = () => M2; e2.sandbox.G3D = { failed:true };
  e2.loadSrc(pmSrc);
  e2.sandbox.PREMATCH.start({homeName:'أ',awayName:'ب'},4.4);
  ok('prematch lowQ class (no blur/spin/flash)', e2.byId('pmCine').className==='lowQ');
}

// ---------- intro: LED/lineups, lowQ static scene ----------
{
  const e = makeEnv(); e.loadSrc(introSrc);
  const root = e.byId('el6Intro');
  const html = root.children.map(c=>c.innerHTML||'').join('');
  ok('intro LED board + lineups', /EL6 • كن أسطورة/.test(html) && /led/.test(html));
  ok('intro fx class on capable device', root.className==='fx' && e.sandbox.__el6IntroLowQ===false);
  const e2 = makeEnv({storage:{legend_q:'0'}}); e2.loadSrc(introSrc);
  const root2 = e2.byId('el6Intro');
  const html2 = root2.children.map(c=>c.innerHTML||'').join('');
  ok('intro lowQ: static, no confetti rects', root2.className==='lowQ' &&
     e2.sandbox.__el6IntroLowQ===true && !/class="cf"/.test(html2));
  const e3 = makeEnv({navigator:{deviceMemory:2,hardwareConcurrency:8}}); e3.loadSrc(introSrc);
  ok('intro weak RAM detected as lowQ', e3.sandbox.__el6IntroLowQ===true);
}


// ---------- ticker / summary / event banner / scorer log ----------
{
  const e = makeEnv(); const M = fakeMatch(); e.sandbox.__M = () => M;
  fakeG3D(e); e.load(); e.tick();
  const L = e.sandbox.BCAST.logic;
  const items = L.tickerItems({minute:67,score:'2 - 1',home:'الأهلي',away:'الزمالك',
    poss:[58,42],att:[5,2],mom:.6,danger:.9,
    scorers:[{name:'نجم',minute:23},{name:'هداف',minute:61}],user:{g:1,a:1,sh:4,pa:20,pc:17}});
  ok('ticker items contextual', items.length===5 && /67/.test(items[0]) && /58%/.test(items[1]) &&
     /خطر محدق/.test(items[2]) && /نجم 23/.test(items[3]) && /أرقامك/.test(items[4]), items.join(' | '));
  ok('phase/danger words', /القاتلة/.test(L.phaseWord(88)) && /هادئ/.test(L.dangerWord(.1)));
  ok('ticker API shows bar', e.sandbox.BCAST.ticker()===true &&
     e.byId('bcTicker').classList.contains('on') &&
     /مباشر/.test(e.byId('bcTicker').innerHTML));
  // goal feeds scorer log, then half transition auto-summary
  M.sc=[1,0]; M.state='goal'; M.st=6.2; M.concede=1; M.ball.last=M.P[9]; e.tick();
  ok('scorer log recorded', e.sandbox.BCAST.scorers().length===1 &&
     e.sandbox.BCAST.scorers()[0].name==='نجم الفريق');
  M.state='play'; M.half=2; e.tick();
  const sum = e.byId('bcSummary');
  ok('half summary auto-shown', !!sum && sum.classList.contains('on') &&
     /ملخص الشوط الأول/.test(sum.querySelector('.bcT').textContent) &&
     /نجم الفريق/.test(sum.querySelector('.bcRow2').textContent),
     sum && sum.querySelector('.bcRow2').textContent);
  ok('event banner VAR + comm hook', e.sandbox.BCAST.eventBanner({kind:'var',body:'الهدف صحيح ✅'})===true &&
     /مراجعة VAR/.test(e.byId('bcCard').querySelector('.bcT').textContent));
  M.over=true; e.tick();
  ok('full-time summary on over', /ملخص المباراة/.test(e.byId('bcSummary').querySelector('.bcT').textContent));
}

// ---------- ticker/summary lowQ: static, tagged ----------
{
  const e = makeEnv({storage:{legend_q:'0'}}); const M = fakeMatch(); e.sandbox.__M = () => M;
  fakeG3D(e, 0); e.load(); e.tick();
  ok('lowQ ticker static + tagged', e.sandbox.BCAST.ticker()===true &&
     e.byId('bcTicker').classList.contains('lowQ') &&
     /الاستحواذ|⏱/.test(e.byId('bcTicker').querySelector('.bcTxt').textContent));
  ok('lowQ summary tagged', e.sandbox.BCAST.summary('half')===true &&
     e.byId('bcSummary').classList.contains('lowQ'));
}

// ---------- commentary: new categories + kind routing + caption meta ----------
{
  const e = makeEnv(); e.load();
  const C = e.sandbox.COMM;
  const _w=C.line('woodwork'),_sk=C.line('skill'),_tk=C.line('tackle'),_vr=C.line('var');
  ok('woodwork/skill/tackle/var pools',
     /القائم|العارضة|الخشب/.test(_w) && /مهارة|مراوغة|لمسة|كوبري|رقصة/.test(_sk) &&
     /افتكاك|قطعها|تدخل/.test(_tk) && /VAR|الفار|شاشة|مراجعة|اللقطة/.test(_vr),
     [_w,_sk,_tk,_vr].join(' | '));
  const _gh=C.line('goal',{kind:'header'}),_gf=C.line('goal',{kind:'freekick'}),_gp=C.line('goal',{kind:'penalty'});
  ok('goal kind pools', /بالرأس|رأسية|رأسي/.test(_gh) &&
     /ركلة حرة|المقص|الثابتة|الثبات/.test(_gf) && /جزاء|بينالتي/.test(_gp),
     [_gh,_gf,_gp].join(' | '));
  ok('reduce-gap + penalty-save + derby pools',
     /تقليص|قلّصنا|يرجّعنا/.test(C.line('goal',{diff:-1,score:'1 - 2'})) &&
     /جزاء|بينالتي/.test(C.line('save',{kind:'penalty'})) &&
     /ديربي|قمة/.test(C.line('kickoff',{derby:true})));
  ok('miss woodwork routing', /القائم|العارضة|الخشب/.test(C.line('miss',{woodwork:true})));
  const pools = C.pools();
  ok('new pools registered', pools.woodwork>=4 && pools.goalHeader>=3 && pools.var>=5 && pools.skill>=6, JSON.stringify(pools));
  C.emit('goal',{name:'هداف',minute:73,score:'2 - 1'});
  const cap = e.byId('commcap');
  ok('caption minute/score meta chip', /ccMeta/.test(cap.innerHTML) && /73/.test(cap.innerHTML) &&
     /2 - 1/.test(cap.innerHTML), cap.innerHTML.slice(0,160));
  let prev='', repeat=false;
  for (let i=0;i<30;i++){ const l=C.line('skill'); if(l===prev) repeat=true; prev=l; }
  ok('no consecutive skill repeat (30)', !repeat);
}

// ---------- prematch: info chips, form-5 dots, star spotlight ----------
{
  const e = makeEnv(); const M = fakeMatch(); M.state='kick'; M.st=1.1; M.t=0;
  e.sandbox.__M = () => M; e.sandbox.G3D = { failed:true };
  e.loadSrc(pmSrc);
  const L = e.sandbox.PREMATCH.logic;
  ok('formDots parse W/D/L + Arabic', L.formDots('WWDLW').length===5 &&
     L.formDots('ف ت خ')[0].cls==='w' && L.formDots('').length===0 && L.formDots(null).length===0);
  ok('infoChips optional fields', L.infoChips({comp:'الدوري',venue:'استاد القاهرة',weather:'صافي'}).length===3 &&
     L.infoChips({}).length===0 && L.infoChips(null).length===0);
  e.sandbox.PREMATCH.start({homeName:'الأهلي',awayName:'الزمالك',homeKit:'#c00',awayKit:'#fff',
    homeStr:84,awayStr:72,comp:'دوري الأبطال',venue:'استاد القاهرة',weather:'أجواء مثالية',
    homeForm5:'WWDLW',awayForm5:'DLWDL',
    star:{name:'نجم الفريق',pos:'مهاجم',ovr:88}},4.4);
  const pm = e.byId('pmCine');
  ok('prematch info chips + form5 + star', !!pm && /pmInfo/.test(pm.innerHTML) &&
     /دوري الأبطال/.test(pm.innerHTML) && /pmForm5/.test(pm.innerHTML) &&
     /آخر ٥/.test(pm.innerHTML) && /نجم تحت المجهر/.test(pm.innerHTML) &&
     /نجم الفريق/.test(pm.innerHTML));
  // bare cfg still works (no chips/star/form5, no crash)
  const e2 = makeEnv(); const M2 = fakeMatch(); M2.state='kick'; M2.t=0;
  e2.sandbox.__M = () => M2; e2.sandbox.G3D = { failed:true };
  e2.loadSrc(pmSrc);
  e2.sandbox.PREMATCH.start({homeName:'أ',awayName:'ب'},4.4);
  ok('prematch bare cfg fail-soft', !!e2.byId('pmCine') && !/pmStar/.test(e2.byId('pmCine').innerHTML));
}

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
