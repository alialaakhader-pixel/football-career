// Audit-core checks (run: node tests/audit.test.mjs)
// 1) Loads audit-core.js in a vm with fake window/localStorage/document and
//    tests save migration, corrupt-save recovery, the offersScreen guard,
//    autosave, the silent error log and statsFromEvents.
// 2) Extracts poisson/simScore/careerPoisson/careerLeagueScore verbatim from
//    index.html and sanity-checks match-score statistics.
import fs from 'node:fs';
import vm from 'node:vm';

const idx = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const auditSrc = fs.readFileSync(new URL('../audit-core.js', import.meta.url), 'utf8');
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL'), name, extra); if (!cond) fails++; };

const KEY = 'legend_career_v1', BAK = 'legend_career_bak_pre2', ERRK = 'legend_errlog';
const validSave = (over = {}) => JSON.stringify({ name: 'نجم', pos: 'ST', club: 0, clubs: [{ id: 0, name: 'أ' }, { id: 1, name: 'ب' }], season: 1, week: 3, ...over });

function makeEnv(seed = {}, opts = {}) {
  const store = new Map(Object.entries(seed));
  const listeners = { window: {}, document: {} };
  const toasts = [], intervals = [];
  let saveCalls = 0, nowVal = 1_700_000_000_000;
  function FakeDate(...a) { return new Date(...a); }
  FakeDate.now = () => nowVal;
  const sandbox = {
    console, JSON, Math, Date: FakeDate,
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k),
    },
    document: {
      hidden: false, visibilityState: 'visible',
      addEventListener: (t, f) => { (listeners.document[t] ??= []).push(f); },
    },
    setInterval: (f, ms) => { intervals.push({ f, ms }); return intervals.length; },
    clearInterval: () => {},
    toast: t => toasts.push(t),
    S: opts.S ?? null,
    save: () => { saveCalls++; },
    // mimics the real crash when no career exists
    offersScreen: function (mand) {
      if (!sandbox.S) throw new Error("Cannot read properties of null (reading 'pos')");
      return 'offers:' + mand;
    },
    // mimics load(): populate S from KEY
    load: () => { try { sandbox.S = JSON.parse(store.get(KEY)); } catch { sandbox.S = null; } },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.addEventListener = (t, f) => { (listeners.window[t] ??= []).push(f); };
  vm.createContext(sandbox);
  vm.runInContext(auditSrc, sandbox);
  return {
    sandbox, store, listeners, toasts, intervals,
    // the window object as seen from inside the vm (host ref !== inner global)
    win: vm.runInContext('window', sandbox),
    get saveCalls() { return saveCalls; },
    advance: ms => { nowVal += ms; },
    fire: (where, type, ev) => (listeners[where][type] || []).forEach(f => f(ev)),
  };
}

/* ================= migrateSaveObject (pure) ================= */
{
  const env = makeEnv();
  const { AUDIT } = env.sandbox;
  ok('AUDIT exposed with SCHEMA=2', AUDIT && AUDIT.SCHEMA === 2);
  const old = { name: 'x', clubs: [{ id: 0 }] };
  const r = AUDIT.migrateSaveObject(old, 12345);
  ok('migrate old save: changed + schema + __migratedAt', r.changed && r.obj.schema === 2 && r.obj.__migratedAt === 12345);
  ok('migrate does not mutate input', !('schema' in old));
  const cur = { clubs: [{ id: 0 }], schema: 2 };
  ok('migrate current save: unchanged', AUDIT.migrateSaveObject(cur).changed === false);
  ok('migrate invalid input: unchanged, no throw',
    [null, undefined, 42, {}, { clubs: [] }, { clubs: 'x' }].every(v => AUDIT.migrateSaveObject(v).changed === false));
  ok('statsFromEvents also on window', typeof env.sandbox.statsFromEvents === 'function');
}

/* ================= boot migration + one-time backup ================= */
{
  const rawOld = validSave();
  const env = makeEnv({ [KEY]: rawOld });
  const saved = JSON.parse(env.store.get(KEY));
  ok('boot: old save migrated in place', saved.schema === 2 && typeof saved.__migratedAt === 'number' && saved.name === 'نجم');
  ok('boot: pre-migration backup written verbatim', env.store.get(BAK) === rawOld);

  // backup must never be overwritten, even if another old save shows up
  const env2 = makeEnv({ [KEY]: validSave({ name: 'آخر' }), [BAK]: 'SENTINEL' });
  ok('boot: existing backup not overwritten', env2.store.get(BAK) === 'SENTINEL');
  ok('boot: migration still applied', JSON.parse(env2.store.get(KEY)).schema === 2);

  // already-current save: untouched, no backup created
  const rawCur = validSave({ schema: 2 });
  const env3 = makeEnv({ [KEY]: rawCur });
  ok('boot: current save untouched, no backup', env3.store.get(KEY) === rawCur && !env3.store.has(BAK));

  // in-memory S is stamped so the next save() cannot drop schema
  const S = JSON.parse(rawOld);
  makeEnv({ [KEY]: rawOld }, { S });
  ok('boot: in-memory S stamped with schema', S.schema === 2 && typeof S.__migratedAt === 'number');
}

/* ================= corrupt-save recovery ================= */
{
  // corrupt KEY, valid active slot (old schema) -> restore + migrate + backup + toast + S loaded
  const slotRaw = validSave({ name: 'من الخانة' });
  const env = makeEnv({ [KEY]: '{broken json', legend_slot_act: '2', legend_slot_2: slotRaw });
  const restored = JSON.parse(env.store.get(KEY));
  ok('recover: corrupt KEY restored from active slot', restored.name === 'من الخانة' && restored.clubs.length === 2);
  ok('recover: restored save migrated, slot original backed up', restored.schema === 2 && env.store.get(BAK) === slotRaw);
  ok('recover: Arabic toast shown', env.toasts.some(t => t.includes('استعادة')));
  ok('recover: S repopulated via load()', env.sandbox.S && env.sandbox.S.name === 'من الخانة' && env.sandbox.S.schema === 2);

  // KEY valid JSON but no clubs; slot corrupt; backup valid -> restore from backup
  const bakRaw = validSave({ name: 'من الاحتياطية', schema: 2 });
  const env2 = makeEnv({ [KEY]: '{"name":"بلا أندية"}', legend_slot_act: '1', legend_slot_1: '{bad', [BAK]: bakRaw });
  ok('recover: falls back to pre-migration backup', JSON.parse(env2.store.get(KEY)).name === 'من الاحتياطية');

  // KEY = "null" (save() with S=null) with a valid slot -> recover
  const env3 = makeEnv({ [KEY]: 'null', legend_slot_act: '3', legend_slot_3: validSave({ schema: 2 }) });
  ok('recover: "null" save restored from slot', JSON.parse(env3.store.get(KEY)).name === 'نجم');

  // unrecoverable: corrupt data left exactly as-is, no crash, no toast
  const env4 = makeEnv({ [KEY]: '{broken' });
  ok('recover: unrecoverable data never deleted', env4.store.get(KEY) === '{broken' && env4.toasts.length === 0);

  // fresh player: no KEY -> do not resurrect a slot career, no writes
  const env5 = makeEnv({ legend_slot_act: '1', legend_slot_1: validSave({ schema: 2 }) });
  ok('boot: missing KEY left alone (no resurrection)', !env5.store.has(KEY) && env5.toasts.length === 0);
}

/* ================= offersScreen guard ================= */
{
  const env = makeEnv();
  let threw = false, ret;
  try { ret = vm.runInContext('offersScreen()', env.sandbox); } catch { threw = true; }
  ok('guard: offersScreen() without career does not throw (inline-onclick style)', !threw && ret === undefined);
  ok('guard: Arabic toast shown', env.toasts.includes('ابدأ مسيرة أولًا لعرض العروض'));

  env.sandbox.S = { clubs: [] };
  env.toasts.length = 0;
  vm.runInContext('offersScreen(true)', env.sandbox);
  ok('guard: empty clubs also guarded', env.toasts.length === 1);

  env.sandbox.S = { pos: 'ST', clubs: [{ id: 0 }] };
  ok('guard: with career the original runs (arg passed through)',
    vm.runInContext('offersScreen(true)', env.sandbox) === 'offers:true');
}

/* ================= autosave ================= */
{
  const S = { clubs: [{ id: 0 }] };
  const env = makeEnv({}, { S });
  ok('autosave: 30s interval registered', env.intervals.some(i => i.ms === 30000));
  env.sandbox.document.hidden = true;
  env.fire('document', 'visibilitychange');
  ok('autosave: saves on visibility hidden', env.saveCalls === 1);
  ok('autosave: stamps schema on S before save', S.schema === 2);
  env.fire('window', 'pagehide');
  ok('autosave: pagehide right after is throttled', env.saveCalls === 1);
  env.advance(31000);
  env.intervals.find(i => i.ms === 30000).f();
  ok('autosave: interval saves again after 30s', env.saveCalls === 2);
  env.sandbox.S = null;
  env.advance(31000);
  env.intervals.find(i => i.ms === 30000).f();
  env.fire('window', 'pagehide');
  ok('autosave: no save without a career', env.saveCalls === 2);
}

/* ================= silent error log ================= */
{
  const env = makeEnv();
  for (let i = 0; i < 25; i++) env.fire('window', 'error', { message: 'boom' + i, target: env.win });
  env.fire('window', 'unhandledrejection', { reason: new Error('rej!') });
  env.fire('window', 'error', { message: 'ResizeObserver loop limit exceeded', target: env.win });
  const log = JSON.parse(env.store.get(ERRK));
  ok('errlog: capped at last 20', log.length === 20);
  ok('errlog: entries have time + short message', log.every(e => typeof e.t === 'number' && typeof e.m === 'string' && e.m.length <= 200));
  ok('errlog: unhandledrejection recorded last', log[log.length - 1].m === 'rej!');
  ok('errlog: ResizeObserver noise skipped', !log.some(e => e.m.includes('ResizeObserver')));
  ok('errlog: no extra toast (safe-mode banner already exists)', env.toasts.length === 0);
}

/* ================= statsFromEvents ================= */
{
  const { statsFromEvents } = makeEnv().sandbox.AUDIT;
  const ev = [
    { type: 'shot', team: 'h', onTarget: true }, { type: 'shot', team: 'h' },
    { type: 'shot', team: 'h', onTarget: true }, { type: 'goal', team: 'h' },
    { type: 'pass', team: 'h' }, { type: 'pass', team: 'h' }, { type: 'pass', team: 'a' },
    { type: 'foul', team: 'a' }, { type: 'card', team: 'a' }, { type: 'save', team: 'a' },
    { type: 'shot', team: 'a', onTarget: true }, { type: 'save', team: 'h' },
    { type: 'goal', team: 'a' }, { type: 'bogus', team: 'h' }, { type: 'shot', team: 'x' },
    null, 'junk',
  ];
  const s = statsFromEvents(ev);
  ok('stats: home numbers', JSON.stringify(s.h) === JSON.stringify({ shots: 3, onTarget: 2, goals: 1, passes: 2, fouls: 0, cards: 0, saves: 1 }), JSON.stringify(s.h));
  ok('stats: away numbers', JSON.stringify(s.a) === JSON.stringify({ shots: 1, onTarget: 1, goals: 1, passes: 1, fouls: 1, cards: 1, saves: 1 }), JSON.stringify(s.a));
  const z = statsFromEvents(null);
  ok('stats: non-array -> zeros, no throw', z.h.shots === 0 && z.a.goals === 0 && statsFromEvents([]).h.passes === 0);
}

/* ================= simulation statistics (extracted verbatim) ================= */
function extractFn(name) {
  const i = idx.indexOf('function ' + name + '(');
  if (i < 0) return null;
  let d = 0;
  for (let k = idx.indexOf('{', i); k < idx.length; k++) {
    if (idx[k] === '{') d++;
    else if (idx[k] === '}' && --d === 0) return idx.slice(i, k + 1);
  }
  return null;
}
const clM = idx.match(/const cl=\(v,a,b\)=>[^;]+;/);
const fnNames = ['poisson', 'simScore', 'careerSeed', 'careerRand', 'careerPoisson', 'careerLeagueScore'];
const parts = [clM && clM[0], ...fnNames.map(extractFn)];
ok('sim: cl + ' + fnNames.join('/') + ' extracted from index.html', parts.every(Boolean));
const { simScore, careerLeagueScore } = new Function(parts.join('\n') + ';return{simScore,careerLeagueScore}')();

function run(label, n, fn) {
  let goals = 0, hg = 0, ag = 0, zz = 0, big = 0, neg = 0, hw = 0, aw = 0, dr = 0, max = 0;
  for (let i = 0; i < n; i++) {
    const [h, a] = fn(i);
    goals += h + a; hg += h; ag += a;
    if (h === 0 && a === 0) zz++;
    if (h + a > 8) big++;
    if (h < 0 || a < 0) neg++;
    if (h > a) hw++; else if (a > h) aw++; else dr++;
    max = Math.max(max, h + a);
  }
  const r = {
    avg: goals / n, home: hg / n, away: ag / n, zz: 100 * zz / n, big: 100 * big / n,
    neg, hw: 100 * hw / n, dr: 100 * dr / n, aw: 100 * aw / n, max,
  };
  console.log(`  [sim] ${label}: avg=${r.avg.toFixed(3)} (H ${r.home.toFixed(2)}/A ${r.away.toFixed(2)}) ` +
    `0-0=${r.zz.toFixed(2)}% >8=${r.big.toFixed(2)}% max=${max} neg=${neg} H/D/A=${r.hw.toFixed(1)}/${r.dr.toFixed(1)}/${r.aw.toFixed(1)}`);
  return r;
}

// Equal teams, 4000 matches each engine: realistic football bounds
for (const [label, fn] of [
  ['simScore 70v70', () => simScore(70, 70)],
  ['careerLeagueScore 70v70', i => careerLeagueScore({ str: 70 }, { str: 70 }, 'eq|' + i)],
]) {
  const r = run(label, 4000, fn);
  ok(`${label}: avg goals 2.0-3.4`, r.avg >= 2.0 && r.avg <= 3.4, r.avg.toFixed(3));
  ok(`${label}: 0-0 under 12%`, r.zz < 12, r.zz.toFixed(2) + '%');
  ok(`${label}: >8 total goals under 1%`, r.big < 1, r.big.toFixed(2) + '%');
  ok(`${label}: no negative scores`, r.neg === 0);
  ok(`${label}: modest home edge`, r.hw > r.aw && r.hw < 55, `${r.hw.toFixed(1)} vs ${r.aw.toFixed(1)}`);
}

// Strong vs weak, 2000 matches each engine
{
  const r = run('simScore 80v55', 2000, () => simScore(80, 55));
  ok('simScore 80v55: stronger wins clearly more', r.hw > 60 && r.hw > r.aw + 40, `${r.hw.toFixed(1)} vs ${r.aw.toFixed(1)}`);
  ok('simScore 80v55: no negative scores', r.neg === 0);
  // Mismatch blowouts: >8 in ~1.6% is high vs real football but this is an
  // extreme 80v55 gap with unbounded Poisson; bound at 3% and report actual.
  ok('simScore 80v55: >8 total goals under 3% (mismatch)', r.big < 3, r.big.toFixed(2) + '%');
}
{
  const r = run('careerLeagueScore 82v52', 2000, i => careerLeagueScore({ str: 82 }, { str: 52 }, 'sw|' + i));
  ok('careerLeagueScore 82v52: stronger wins clearly more', r.hw > 60 && r.hw > r.aw + 40, `${r.hw.toFixed(1)} vs ${r.aw.toFixed(1)}`);
  ok('careerLeagueScore 82v52: avg goals 2.0-3.8', r.avg >= 2.0 && r.avg <= 3.8, r.avg.toFixed(3));
  ok('careerLeagueScore 82v52: >8 total goals under 1%', r.big < 1, r.big.toFixed(2) + '%');
  ok('careerLeagueScore 82v52: no negative scores', r.neg === 0);
}

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS (audit)');
process.exit(fails ? 1 : 0);
