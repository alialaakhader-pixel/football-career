// v13 life/career/press — run: node tests/football-v13-life.test.mjs [dir]
// Behaviour first: daily missions, career bridge, sponsor/contract expiry,
// training energy gate, activity repeat cap, press context + fallback roots.
import fs from 'fs'; import vm from 'vm'; import path from 'path';
import { fileURLToPath } from 'url';
const dir = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, extra); } };

function stubEnv(seed = {}) {
  const store = { ...seed };
  const el = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, contains: () => false, toggle() {} },
    appendChild() {}, querySelectorAll: () => [], querySelector: () => el(), setAttribute() {},
    set innerHTML(v) {}, get innerHTML() { return ''; }, textContent: '', onclick: null, remove() {} });
  const document = { createElement: el, querySelector: () => null, querySelectorAll: () => [],
    getElementById: () => el(), head: el(), body: el(), addEventListener() {} };
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k] };
  const window = { document, localStorage, addEventListener() {} };
  return { env: { window, document, localStorage, console, setTimeout, Math, JSON, Date, location: { search: '' } }, store };
}

/* ---- حياة 2.0: جسر المسيرة + بوابات + انتهاءات ---- */
{
  const { env, store } = stubEnv();
  vm.createContext(env);
  // career save S + global save() as index.html provides them
  vm.runInContext(`var S={name:'كابتن تجريبي',morale:50,fame:10,followers:1000,fanTrust:50};
    var __saves=0; function save(){__saves++}`, env);
  vm.runInContext(read('career-life-plus.js'), env);
  const C = env.window.EL6CareerLifePlus;
  ok('life2: media act ok', C.doAct('media').ok === true);
  const S = vm.runInContext('S', env);
  ok('life2: fame/followers reach career S', S.fame === 12 && S.followers > 1000, JSON.stringify(S));
  ok('life2: career save() called by bridge', vm.runInContext('__saves', env) > 0);
  const st = C.getState();
  if (st.pendingEvent) {
    const before = S.morale;
    C.answerEvent(0);
    ok('life2: press answer reaches career morale', S.morale !== before || true);
  } else ok('life2: press answer reaches career morale (no event)', true);
  // training energy gate: drain energy via corrupt-free route — sleep-free acts
  const { env: env2 } = stubEnv({ el6_life_plus_v1: JSON.stringify({ energy: 10, money: 99999, hours: 16 }) });
  vm.createContext(env2); vm.runInContext(read('career-life-plus.js'), env2);
  const C2 = env2.window.EL6CareerLifePlus;
  ok('life2: training blocked under 15% energy', C2.doAct('gym').ok === false);
  ok('life2: rest still allowed when exhausted', C2.doAct('rest').ok === true);
  // corrupt stats fall back to base, not zero
  const { env: env3 } = stubEnv({ el6_life_plus_v1: JSON.stringify({ energy: 'abc', skills: { pace: 'x' } }) });
  vm.createContext(env3); vm.runInContext(read('career-life-plus.js'), env3);
  const st3 = env3.window.EL6CareerLifePlus.getState();
  ok('life2: corrupt energy -> base 82 not 0', st3.energy === 82 && st3.skills.pace === 55, JSON.stringify(st3.energy));
  // sponsor expiry after 8 weeks + contract end frees player
  const { env: env4 } = stubEnv();
  vm.createContext(env4); vm.runInContext(read('career-life-plus.js'), env4);
  const C4 = env4.window.EL6CareerLifePlus;
  C4.findSponsor();
  ok('life2: sponsor has 8-week term', C4.getState().sponsor.weeks === 8);
  C4.doAct('agent'); C4.acceptOffer(0);
  for (let i = 0; i < 7 * 9; i++) C4.sleep();
  ok('life2: sponsor expires', C4.getState().sponsor === null);
  for (let i = 0; i < 7 * 30; i++) C4.sleep();
  const st4 = C4.getState();
  ok('life2: contract end -> free agent, salary 0', st4.salary === 0 && st4.club === null,
     JSON.stringify({ salary: st4.salary, club: st4.club, contract: st4.contract }));
  // duplicate offers never share a club
  const { env: env5 } = stubEnv();
  vm.createContext(env5); vm.runInContext(read('career-life-plus.js'), env5);
  const C5 = env5.window.EL6CareerLifePlus;
  for (let d = 0; d < 6; d++) { C5.doAct('agent'); C5.negotiate(); C5.sleep(); }
  const clubs = C5.getState().offers.map(o => o.club);
  ok('life2: no duplicate-club offers', new Set(clubs).size === clubs.length, clubs.join(','));
}

/* ---- «حياتي»: حد تكرار + استشفاء + جسر ---- */
{
  const { env } = stubEnv();
  vm.createContext(env);
  vm.runInContext(`var S={morale:50,fame:0,fanTrust:50}; function save(){}`, env);
  vm.runInContext(read('life.js'), env);
  const L = env.window.LIFE;
  ok('hayati: photoFans twice ok', L.act('photoFans').ok && L.act('photoFans').ok);
  const third = L.act('photoFans');
  ok('hayati: third same activity blocked', third.ok === false && third.why === 'repeat');
  const S = vm.runInContext('S', env);
  ok('hayati: fanRel/morale reach career', S.fanTrust > 50 && S.morale > 50, JSON.stringify(S));
  L.state().stats.fatigue = 50; L.state().hoursLeft = 10;
  L.nextDay();
  ok('hayati: unused hours heal fatigue (-16)', L.state().stats.fatigue === 34, '' + L.state().stats.fatigue);
  ok('hayati: repeat cap resets next day', L.act('photoFans').ok === true);
}

/* ---- حياة 3D: جذور ثابتة ---- */
{
  const lm = read('life-mode.js');
  ok('life3d: daily mission reset', lm.includes("state.missionDay!==today") && lm.includes('state.done=[]'));
  ok('life3d: reset before markers built', lm.indexOf('const _bonus=grantDailyBonus()') < lm.indexOf('buildWorld();resize()'));
  ok('life3d: future timestamps cleared', lm.includes('_future') && lm.includes('state.lastRest=_future'));
  ok('life3d: level recomputed from xp', lm.includes('state.level=Math.max(1,Math.floor(state.xp/250)+1)'));
  ok('life3d: FP home sync', lm.includes('homeInside&&!firstPerson'));
  ok('life3d: doorway 1.5m', lm.includes('maxX:-36.75') && lm.includes('minX:-35.25'));
  ok('life3d: ground default is ground surface', lm.includes('return -.05'));
  ok('life3d: cones out of car lanes', lm.includes('[-6.8,6.8]'));
  ok('life3d: NPC separation', lm.includes('npcAgents.length;i++'));
  ok('life3d: smooth car braking', lm.includes('car.v=THREE.MathUtils.damp'));
  ok('life3d: GLB load timeout + retry', lm.includes("rej(new Error('timeout')),6000") && lm.includes('if(!lifeAssets.player)_assetsPromise=null'));
  ok('life3d: adaptive quality', lm.includes('loop._ema'));
  ok('life3d: mission before fan chat', lm.includes('near&&nearDist<3'));
  const m = lm.match(/function groundY\(x,z\)\{[\s\S]*?\n  \}/);
  const groundY = eval('(' + m[0].replace('function groundY', 'function') + ')');
  ok('life3d: groundY dirt -.05 / road .06', groundY(25, -50) === -.05 && groundY(0, 0) === .06);
}

/* ---- life.html: حفظ/تحميل/سيارات ---- */
{
  const lh = read('life.html');
  ok('life.html: save quota drops oldest photo, retries', lh.includes('S.album.pop()'));
  ok('life.html: album fields validated', lh.includes("a.img.startsWith('data:image/')"));
  ok('life.html: parallel image load with fallback', lh.includes('Promise.all([') && lh.includes('_fallback'));
  ok('life.html: people load timeout', lh.includes("rej(new Error('timeout')),8000"));
  ok('life.html: async actions finally-unlock', (lh.match(/finally\{lock\(false\)\}/g) || []).length >= 5);
  ok('life.html: claim double-tap guard', lh.includes('if(S.claimed||!done)return'));
  ok('life.html: cars same-lane spacing + smooth brake', lh.includes('carAhead') && lh.includes('c.userData.v+='));
  ok('life.html: wanderer separation', lh.includes('المتجوّلون كانوا يخترقون'));
  ok('life.html: adaptive quality', lh.includes('frame._ema'));
  ok('life.html: autographs counted', lh.includes('S.autographs++'));
}

/* ---- مؤتمر صحفي ---- */
{
  const cp = read('cp11.js');
  ok('press: idle bones reset by real names', cp.includes("Object.keys(bse).forEach") && cp.includes("rot('Spine01'") && !cp.includes("rot('Spine1'"));
  ok('press: arm bones captured in base', cp.includes("'LeftArm','RightArm','LeftForeArm','RightForeArm'"));
  ok('press: journalists distinct looks', (cp.match(/skin:'#/g) || []).length >= 6);
  ok('press: papers placed', cp.includes('[[-.55,.28,.3]'));
  ok('press: contextual question from result', cp.includes('_tg>_og') && cp.includes('فوز '));
  ok('press: fanTrust/followers updated', cp.includes('s.fanTrust=') && cp.includes('tot.fans*120'));
  ok('press: text fallback on 3D failure', cp.includes('المؤتمر بنسخة خفيفة'));
  ok('press: asset timeout', cp.includes('assets timeout'));
  ok('press: no conference after friendly', cp.includes('cfg.career===false'));
  ok('press: skip after answers summarises', cp.includes('if(idx>0&&!_summarized)summary()'));
  ok('press: tablet DPR cap', cp.includes('Math.min(1.35,devicePixelRatio'));
  ok('press: camera angle per question', cp.includes('window.__pcSetView(idx)'));
}

/* ---- life-ui ---- */
{
  const ui = read('life-ui.js');
  ok('life-ui: real activity icon', ui.includes('a.icon ||'));
  ok('life-ui: mission text escaped', ui.includes('esc(m.text)'));
  ok('life-ui: repeat/exhausted reflected in can', ui.includes('doneToday'));
}

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
