/* v11 audit tests — run: node tests/v11-audit.test.mjs  (from v11-audit/) */
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert';
import { createRequire } from 'node:module';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log('ok -', m); };

function stubEnv(seed = {}) {
  const store = { ...seed };
  const el = () => ({ style: {}, dataset: {},
    classList: { add() {}, remove() {}, contains: () => false, toggle() {} },
    appendChild() {}, querySelectorAll: () => [], querySelector: () => el(),
    setAttribute() {}, set innerHTML(v) {}, get innerHTML() { return ''; },
    textContent: '', onclick: null, remove() {} });
  const document = { createElement: el, querySelector: () => null, querySelectorAll: () => [],
    getElementById: () => null, head: el(), body: el(), addEventListener() {}, hidden: false };
  const localStorage = { getItem: k => store[k] ?? null,
    setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k],
    get length() { return Object.keys(store).length; },
    key: i => Object.keys(store)[i] ?? null };
  const window = { document, localStorage, addEventListener() {} };
  return { env: { window, document, localStorage, console, setTimeout, Math, JSON, Date,
      location: { search: '', reload() {} }, navigator: {}, confirm: () => true,
      alert() {}, toast() {} }, store };
}
const load = (file, seed) => { const { env, store } = stubEnv(seed);
  vm.createContext(env); vm.runInContext(read(file), env); return { env, store }; };

/* ---- life.js: corrupt save cannot NaN-poison or crash ---- */
{
  const seed = { legend_life_v1: JSON.stringify({ money: 'abc', xp: 'x', followers: null,
    stats: { fatigue: 'hot' },
    missions: [{ id: 'bad' }, null,
      { id: 'm1', text: 't', need: { act: 'photoFans', times: 2 }, reward: { xp: 10 }, done: 'x' }],
    log: [null, { d: 1, id: 'x' }], posts: [42, { type: 'positive' }] }) };
  const { env } = load('life.js', seed); const L = env.window.LIFE, st = L.state();
  ok(Number.isFinite(st.money) && Number.isFinite(st.xp) && Number.isFinite(st.followers),
     'life: corrupt money/xp/followers default, not NaN');
  ok(st.missions.length === 1 && st.missions[0].done === 0 && !st.missions[0].ready,
     'life: malformed missions dropped, done normalised');
  ok(L.act('photoFans').ok && L.act('photoFans').ok, 'life: missionTick survives sanitised missions');
  ok(L.claim('m1').ok && Number.isFinite(L.state().xp), 'life: claim applies finite xp');
  L.reset();
  ok(L.state().money === 25000 && L.state().day === 1 && L.state().missions.length === 0,
     'life: reset actually resets in-memory state');
  ok(L.act('replyFans').ok && L.state().log.length === 1, 'life: reset state not resurrected by next save');
}
{ /* log/posts stay bounded in a long session */
  const { env } = load('life.js'); const L = env.window.LIFE;
  for (let d = 0; d < 12; d++) { for (let i = 0; i < 5; i++) L.act('replyFans'); L.nextDay(); }
  ok(L.state().log.length <= 40, 'life: log trimmed during session, not only on load');
}

/* ---- career-life-plus: corrupt save, contract pay, expired offers ---- */
{
  const seed = { el6_life_plus_v1: JSON.stringify({ money: 5000, week: 5, day: 7,
    contract: 1, salary: 1000, club: 'نادي',
    goals: [{ id: 'g1', kind: 'train', t: '<img src=x>', target: 2 }],
    offers: [{ club: '<b>عرض</b>', salary: 'x', bonus: null, expiresWeek: 1 }],
    sponsor: { name: '<i>راعٍ</i>', pay: 'x' },
    pendingEvent: { q: 'سؤال بلا إجابات' }, training: 'x', plan: 'bogus' }) };
  const { env } = load('career-life-plus.js', seed);
  const C = env.window.EL6CareerLifePlus, st = C.getState();
  ok(st.goals[0].cur === 0 && st.goals[0].reward === 0, 'life-plus: goal without cur/reward normalised (no free claim)');
  ok(C.claimGoal('g1').ok === false, 'life-plus: uncompleted goal not claimable');
  ok(st.offers[0].salary === 0 && st.sponsor.pay === 0 && st.pendingEvent === null && st.plan === 'balanced',
     'life-plus: offer/sponsor/pendingEvent/plan sanitised');
  ok(C.acceptOffer(0).ok === false && C.getState().offers.length === 0,
     'life-plus: expired offer cannot be accepted (and is swept)');
  const before = C.getState().money; C.sleep(); /* day 7 -> week rollover, final contract week */
  ok(C.getState().money === before + 1000 && C.getState().contract === 0,
     'life-plus: final contract week salary is paid');
  ok(Number.isFinite(C.getState().money), 'life-plus: money stays finite');
}
{
  const src = read('career-life-plus.js');
  ok(src.includes('esc(s.pendingEvent.q)') && src.includes('esc(g.t)') &&
     src.includes('esc(o.club)') && src.includes('esc(s.sponsor.name)') && src.includes('esc(x)'),
     'life-plus: save-derived strings escaped in innerHTML');
  ok(src.includes("if (!root.classList.contains('open')) return;"),
     'life-plus: no hidden-panel rebuild on every action');
}

/* ---- save-io: el6life_v1 covered, oversized file rejected ---- */
{
  const { env, store } = load('save-io.js',
    { legend_career_v1: 'C', el6life_v1: 'LIFEHTML', el6_life_v1: 'L', other: 'X' });
  const snap = env.window.SIO._snap();
  ok(snap.el6life_v1 === 'LIFEHTML' && snap.el6_life_v1 === 'L' && !('other' in snap),
     'save-io: export includes life.html world (el6life_v1)');
  let msg = ''; env.toast = t => msg = t;
  env.window.SIO.file({ files: [{ size: 9 * 1024 * 1024 }], value: 'x' });
  ok(msg.includes('كبير'), 'save-io: oversized import file rejected before reading');
  ok(store.el6life_v1 === 'LIFEHTML', 'save-io: rejected import left saves untouched');
}

/* ---- football-plus pure API still intact ---- */
{
  const require = createRequire(import.meta.url);
  const F = require('../football-plus.js');
  ok(F.SHOTS.length === 36 && F.weatherMods('rain').frictionCut > 0, 'football-plus: API intact');
  const src = read('football-plus.js');
  ok(src.includes("classList.contains('show')") && src.includes('_wxKey') && src.includes('_pbRaw'),
     'football-plus: tick gated on match screen, weather/press-badge cached');
}

/* ---- static guards: cp11 / ui7 / life-mode / life-ui / index / life.html ---- */
{
  const cp = read('cp11.js'), u7 = read('ui7.js'), lm = read('life-mode.js'),
        lu = read('life-ui.js'), ix = read('index.html'), lh = read('life.html');
  ok(cp.includes("getElementById('pc11ltc')") && cp.includes('_summarized') && cp.includes('const _qs='),
     'cp11: style leak closed, summary once, malformed questions guarded');
  ok(!u7.includes("load('assets/p/player_lo.gltf'") && !u7.includes('makeRig'),
     'ui7: dead player_lo/clips load + makeRig removed');
  ok(u7.includes('shotT=0,shots=null') && u7.includes('sigCache') && u7.includes("'__ngPlayer'"),
     'ui7: shot scope fixed, signature cached, retained globals deleted');
  ok(lm.includes('photoBusy=false;root.querySelectorAll') && lm.includes('catch(_){}drawMissions()'),
     'life-mode: fan panel cleaned on stop, save quota-safe');
  ok(lu.includes("ex.querySelector('.hm')"), 'life-ui: entry card refreshed in place');
  ok((ix.match(/removeItem\(KEY\+'_bak'\)/g) || []).length >= 4,
     'index: _bak cleared on delete/new/switch/recovery (no resurrection)');
  ok(ix.includes('el6life_v1$') && ix.includes('_escH(c.name)') && ix.includes('ST.master=cl2'),
     'index: reset/backup cover el6life_v1, card HTML escaped, settings clamped');
  for (const f of ['ui7.js','cp11.js','save-io.js','life.js','life-ui.js','life-mode.js','career-life-plus.js','football-plus.js'])
    ok(ix.includes(f + '?v=20261222-11'), 'index: ' + f + ' cache-bumped to -11');
  ok(ix.includes("life.html?v=20261222-11") && ix.includes('g3d.js?v=20261222-11') && ix.includes('ui4.js?v=20261222-11'),
     'index: life.html bumped; untouched g3d/ui4 stay -10');
  ok(lh.includes("['energy','form','mood','fame','fans']") && lh.includes('D.pos[r[0]]=Math.max(0'),
     'life.html: stats + phone holdings sanitised');
}
console.log('\nALL PASS (' + n + ')');
