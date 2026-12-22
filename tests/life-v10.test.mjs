// v10 life tests — run: node life-v10.test.mjs [dir]  (default ../stage; ../before shows the bugs)
import fs from 'fs'; import vm from 'vm'; import path from 'path';
import { fileURLToPath } from 'url';
const dir = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, extra); } };

function stubEnv() {
  const store = {};
  const el = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, contains: () => false, toggle() {} },
    appendChild() {}, querySelectorAll: () => [], querySelector: () => el(), setAttribute() {},
    set innerHTML(v) {}, get innerHTML() { return ''; }, textContent: '', onclick: null, remove() {} });
  const document = { createElement: el, querySelector: () => el(), querySelectorAll: () => [],
    getElementById: () => el(), head: el(), body: el(), addEventListener() {} };
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k] };
  const window = { document, localStorage, addEventListener() {} };
  return { window, document, localStorage, console, setTimeout, Math, JSON, Date, location: { search: '' } };
}

/* ---- life.js behaviour ---- */
{
  const env = stubEnv(); vm.createContext(env);
  vm.runInContext(read('life.js'), env);
  const L = env.window.LIFE;
  ok('life.js: sleepEarly (8h) feasible', L.act('sleepEarly').ok === true);
  L.nextDay();
  const money0 = L.state().money;
  let posts = 0; for (let i = 0; i < 10; i++) if (L.post('ad', 'x').ok) posts++;
  ok('life.js: ad post farm capped (<=2/day, ad 1/week)', posts <= 1, 'posts=' + posts);
  ok('life.js: money not printed by posts', L.state().money - money0 <= 5000, 'delta=' + (L.state().money - money0));
  const m1 = L.rollMissions().map(m => m.id).join();
  const m2 = L.rollMissions().map(m => m.id).join();
  ok('life.js: missions not rerollable same week', m1 === m2);
  L.state().stats.fatigue = 95;
  ok('life.js: exhausted blocks training', L.act('extraTraining').ok === false);
}

/* ---- career-life-plus behaviour ---- */
{
  const env = stubEnv(); vm.createContext(env);
  vm.runInContext(read('career-life-plus.js'), env);
  const C = env.window.EL6CareerLifePlus;
  C.doAct('agent'); const st = C.getState();
  ok('life-plus: offer generated', st.offers.length >= 1);
  const money0 = st.money;
  const acc = C.acceptOffer(0);
  ok('life-plus: accept sets club+salary', acc.ok && C.getState().salary > 0 && !!C.getState().club);
  C.doAct('agent');
  const acc2 = C.getState().offers.length ? C.acceptOffer(0) : { ok: false };
  ok('life-plus: transfer bonus farm blocked 4 weeks', acc2.ok === false);
  const before = C.getState().money;
  for (let i = 0; i < 7; i++) C.sleep();
  ok('life-plus: weekly salary actually paid', C.getState().money > before, before + '->' + C.getState().money);
}

/* ---- life-mode: extracted groundY + static roots ---- */
{
  const src = read('life-mode.js');
  const m = src.match(/function groundY\(x,z\)\{[\s\S]*?\n  \}/);
  ok('life-mode: groundY exists', !!m);
  if (m) {
    const groundY = eval('(' + m[0].replace('function groundY', 'function') + ')');
    ok('groundY pitch .22', groundY(31, 8) === .22);
    ok('groundY sidewalk .18', groundY(11, 0) === .18);
    ok('groundY home floor .24', groundY(-36, 55) === .24);
    ok('groundY road .06', groundY(0, 0) === .06);
  }
  ok('life-mode: mission distance gate', /nearDist>=4\.5/.test(src));
  ok('life-mode: FP single rotation', (src.match(/dx=lx\*Math\.cos/g) || []).length === 1);
  ok('life-mode: player height 1.78', /s=1\.78\//.test(src));
  ok('life-mode: sleep cooldown', /lastRest/.test(src) && /600000/.test(src));
  ok('life-mode: photo cooldown per fan', /photoFans/.test(src));
  ok('life-mode: traffic headlights forward', /head\.position\.set\(wx,\.72,1\.88\)/.test(src));
  ok('life-mode: manhole flat', !/manhole\.rotation/.test(src));
  ok('life-mode: shared geo/mat cache', /_geoCache/.test(src) && /_matCache/.test(src));
  ok('life-mode: camera collision', /let dist=camDist/.test(src));
  ok('life-mode: start/stop race guard', /_startGen/.test(src));
}

/* ---- life.html: extracted plazaResolve + static roots ---- */
{
  const src = read('life.html');
  const obs = src.match(/const PLAZA_OBS=\[[\s\S]*?\];/);
  const fn = src.match(/function plazaResolve\(p,radius=\.42\)\{[\s\S]*?\n\}/);
  ok('life.html: plaza collision exists', !!(obs && fn));
  if (obs && fn) {
    const plazaResolve = eval(obs[0] + ';(' + fn[0].replace('function plazaResolve', 'function') + ')');
    const p = plazaResolve({ x: 0, z: 18 });           // fountain centre
    ok('plazaResolve pushes out of fountain', Math.hypot(p.x, p.z - 18) >= 3.3, JSON.stringify(p));
    const q = plazaResolve({ x: 5, z: 5 });
    ok('plazaResolve leaves free space', q.x === 5 && q.z === 5);
  }
  ok('life.html: props at road edge, not hero face', /traffic-cone',\[6\.5,0,25\.6\]/.test(src));
  ok('life.html: no restaurant wanderer', !/mk\('dog-walker',rest/.test(src));
  ok('life.html: waiter patrol', /waiterPatrol/.test(src));
  ok('life.html: LOD parallel load', /Promise\.all\(\[ld\(RP\.l1/.test(src));
  ok('life.html: hero full model background', /loadFull\(heroName\)\.then/.test(src));
  ok('life.html: wave once per slot', /lastWave/.test(src));
  ok('life.html: market zero drift', /Math\.random\(\)-0\.5\)\*0\.028/.test(src));
  ok('life.html: car brakes for hero', /heroAhead/.test(src));
}
console.log(`\n${pass} PASS / ${fail} FAIL  (${dir})`);
process.exit(fail ? 1 : 0);
