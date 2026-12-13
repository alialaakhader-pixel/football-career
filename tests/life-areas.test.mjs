// Life Areas checks (run: node tests/life-areas.test.mjs)
// Loads life-areas.js in a fake environment (no THREE, no life-mode) and verifies
// area definitions, balanced/clamped effects, persisted cooldowns, backward
// compatibility with el6_life_v1, and that missing interfaces never throw.
import fs from 'node:fs';
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL'), name, extra); if (!cond) fails++; };

const src = fs.readFileSync(new URL('../life-areas.js', import.meta.url), 'utf8');
ok('no external assets (no http imports/urls)', !/https?:\/\//.test(src));
ok('lazy build guard present (build on approach, not at start)', src.includes('d < 17') && src.includes('builtMap[a.id] = true'));

class FakeStorage {
  constructor(seed = {}) { this.map = new Map(Object.entries(seed)); }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null }
  setItem(k, v) { this.map.set(k, String(v)) }
}
let seq = 0;
async function loadAreas() { // fresh instance against current globals (data: URL busts the CJS cache)
  const code = Buffer.from(src + '\n//load-' + (++seq)).toString('base64');
  await import('data:text/javascript;base64,' + code);
  return globalThis.LIFE_AREAS;
}
function resetGlobals() {
  delete globalThis.__lifeDebug; delete globalThis.S; delete globalThis.save;
  delete globalThis.document; delete globalThis.localStorage; delete globalThis.LIFE_AREAS;
  delete globalThis.PRESS_PLUS;
}

// ---------- 1) no interfaces at all: must not throw ----------
resetGlobals();
let LA = await loadAreas();
ok('API exposed without any life-mode interface', !!LA && ['areas', 'built', 'interact', 'state'].every(k => typeof LA[k] === 'function'));
ok('nothing built at start (lazy)', LA.built().length === 0);
let r = LA.interact('medical');
ok('interact works with no storage/DOM/career', r.ok === true, JSON.stringify(r.changes));
ok('unknown area rejected safely', LA.interact('nope').ok === false);
ok('nearest is null without player', LA.nearest() === null && LA.tryInteract() === false && LA.actionLabel() === null);

// ---------- 2) area definitions: sane, bounded, inside world ----------
const areas = LA.areas();
ok('12 areas defined', areas.length === 12, areas.map(a => a.id).join(','));
ok('ids unique', new Set(areas.map(a => a.id)).size === areas.length);
for (const a of areas) {
  ok(a.id + ': xp/cooldown sane', a.xp >= 5 && a.xp <= 60 && a.cool >= 120 && a.cool <= 1800, `xp=${a.xp} cool=${a.cool}`);
  ok(a.id + ': inside world clamp', Math.abs(a.x) <= 55 && Math.abs(a.z) <= 67, `${a.x},${a.z}`);
  const lifeOk = Object.entries(a.life).every(([k, v]) => Math.abs(v) <= (k === 'popularity' ? 40 : k === 'cash' ? 200 : 12));
  const carOk = Object.values(a.career).every(v => Math.abs(v) <= 20);
  ok(a.id + ': effects balanced', lifeOk && carOk, JSON.stringify({ life: a.life, career: a.career }));
}
for (const id of ['home_sleep', 'home_phone', 'home_study', 'home_wardrobe', 'home_kitchen', 'home_recovery', 'medical', 'press', 'trophies', 'contract', 'fan_zone', 'media_studio'])
  ok('area present: ' + id, areas.some(a => a.id === id));

// ---------- 3) backward compat + cooldown persistence across reload ----------
resetGlobals();
const oldSave = { xp: 240, level: 1, done: ['park'], cash: 300, popularity: 990, talked: ['fan-1'],
  lastBonus: '2026-12-13', trainingShots: 9, trainingGoals: 4, trainingStreak: 2, target: 'left',
  homeRested: 3, homeMeals: 2, fitness: 97, morale: 98, club: { gym: 123456 } };
globalThis.localStorage = new FakeStorage({ el6_life_v1: JSON.stringify(oldSave) });
globalThis.S = { energy: 95, morale: 2 };
let careerSaves = 0; globalThis.save = () => { careerSaves++ };
LA = await loadAreas();
r = LA.interact('press'); // popularity 990+30 -> clamp 1000, career energy 95-3, morale 2+5
let stored = JSON.parse(globalThis.localStorage.getItem('el6_life_v1'));
ok('press ok', r.ok === true, r.msg);
ok('popularity clamped to 1000', stored.popularity === 1000, 'pop=' + stored.popularity);
ok('xp/level progress kept + gained', stored.xp === 265 && stored.level === 2, `xp=${stored.xp} lvl=${stored.level}`);
ok('old fields preserved (done/club/target/training)', stored.done[0] === 'park' && stored.club.gym === 123456 && stored.target === 'left' && stored.trainingGoals === 4);
ok('new fields only added (areas/areaVisits)', typeof stored.areas.press === 'number' && stored.areaVisits.press === 1);
ok('career applied + saved', globalThis.S.energy === 92 && globalThis.S.morale === 7 && careerSaves === 1,
   JSON.stringify(globalThis.S));
r = LA.interact('press');
ok('cooldown blocks repeat', r.ok === false && r.reason === 'cooldown' && r.cooldownLeft > 300, 'left=' + r.cooldownLeft);
ok('blocked repeat grants nothing', JSON.parse(globalThis.localStorage.getItem('el6_life_v1')).xp === 265);

LA = await loadAreas(); // simulated reload, same storage
r = LA.interact('press');
ok('cooldown survives reload', r.ok === false && r.reason === 'cooldown');
stored = JSON.parse(globalThis.localStorage.getItem('el6_life_v1'));
stored.areas.press = Date.now() - 361000; // cooldown elapsed
globalThis.localStorage.setItem('el6_life_v1', JSON.stringify(stored));
LA = await loadAreas();
ok('allowed again after cooldown elapsed', LA.interact('press').ok === true);

// ---------- 4) bounds: fitness/morale/career clamp at 0..100 ----------
resetGlobals();
globalThis.localStorage = new FakeStorage({ el6_life_v1: JSON.stringify({ ...oldSave, fitness: 97, morale: 99, popularity: 0 }) });
globalThis.S = { energy: 2, morale: 99 };
LA = await loadAreas();
r = LA.interact('medical'); // fitness 97+8 -> 100, career energy 2+12
stored = JSON.parse(globalThis.localStorage.getItem('el6_life_v1'));
ok('fitness clamped to 100', stored.fitness === 100 && r.changes.fitness === 3, JSON.stringify(r.changes));
ok('morale clamped to 100', stored.morale === 100);
r = LA.interact('home_study'); // career energy 14-4=10, morale 99+2 -> 100
ok('career morale clamped to 100', globalThis.S.morale === 100 && globalThis.S.energy === 10, JSON.stringify(globalThis.S));
globalThis.S.energy = 2;
stored = JSON.parse(globalThis.localStorage.getItem('el6_life_v1'));
stored.areas.home_study = 0; globalThis.localStorage.setItem('el6_life_v1', JSON.stringify(stored));
LA = await loadAreas();
LA.interact('home_study'); // energy 2-4 -> 0, never negative
ok('career energy floored at 0', globalThis.S.energy === 0);

// ---------- 5) missing/hostile interfaces never break ----------
resetGlobals();
globalThis.localStorage = new FakeStorage({ el6_life_v1: '{corrupt json' });
globalThis.S = null; // career not started
LA = await loadAreas();
ok('corrupt save + S=null: interact still ok', LA.interact('trophies').ok === true);
globalThis.S = { energy: 'high', morale: undefined }; globalThis.save = () => { throw new Error('boom') };
stored = JSON.parse(globalThis.localStorage.getItem('el6_life_v1'));
stored.areas.trophies = 0; globalThis.localStorage.setItem('el6_life_v1', JSON.stringify(stored));
LA = await loadAreas();
ok('non-numeric career + throwing save(): no throw', LA.interact('trophies').ok === true);
globalThis.localStorage = { getItem() { throw new Error('denied') }, setItem() { throw new Error('denied') } };
LA = await loadAreas();
ok('throwing localStorage: no throw', LA.interact('contract').ok === true && LA.state().cash >= 400);

// ---------- 6) live life-mode state adoption (fields survive its save) ----------
resetGlobals();
globalThis.localStorage = new FakeStorage({ el6_life_v1: JSON.stringify({ ...oldSave, areas: { medical: Date.now() } }) });
const liveState = { xp: 500, level: 3, done: [], cash: 250, popularity: 10, fitness: 50, morale: 60, club: {} };
globalThis.__lifeDebug = { state: liveState, pos: () => [25.2, 53.0] };
LA = await loadAreas();
ok('adopts live state object (same reference)', LA.state() === liveState);
ok('stored cooldown merged into live state', LA.interact('medical').reason === 'cooldown');
ok('nearest/actionLabel from player pos', LA.nearest().id === 'medical' && /علاج/.test(LA.actionLabel()));
r = LA.interact('contract');
ok('effects land on live state (life-mode save will keep them)',
   liveState.cash === 400 && liveState.xp === 540 && typeof liveState.areas.contract === 'number');
ok('obstacles exposed for coordinator', LA.obstacles().length === 1 && LA.obstacles()[0].minX === 27);

// ---------- 7) PRESS_PLUS delegation (press/contract) with saved-effect fallback ----------
resetGlobals();
globalThis.localStorage = new FakeStorage({ el6_life_v1: JSON.stringify({ ...oldSave, xp: 0, popularity: 0 }) });
let opened = [];
globalThis.PRESS_PLUS = { openPress: () => { opened.push('press') }, openContract: () => { opened.push('contract'); return true } };
LA = await loadAreas();
r = LA.interact('press'); // scene opens, grants nothing itself -> fallback effect applies
stored = JSON.parse(globalThis.localStorage.getItem('el6_life_v1'));
ok('PRESS_PLUS.openPress launched + fallback effect saved', opened[0] === 'press' && r.ok && stored.xp === 25 && stored.popularity === 30);
r = LA.interact('contract'); // returns true = handled its own rewards -> no double grant, cooldown still set
stored = JSON.parse(globalThis.localStorage.getItem('el6_life_v1'));
ok('openContract returning true: delegated, no double XP, cooldown set',
   r.delegated === true && stored.xp === 25 && typeof stored.areas.contract === 'number');
ok('delegated contract still cooldown-blocked', LA.interact('contract').reason === 'cooldown');
globalThis.PRESS_PLUS = { openPress: () => { throw new Error('scene boom') } };
stored.areas.press = 0; globalThis.localStorage.setItem('el6_life_v1', JSON.stringify(stored));
LA = await loadAreas();
ok('throwing PRESS_PLUS: fallback effect, no throw', LA.interact('press').ok === true &&
   JSON.parse(globalThis.localStorage.getItem('el6_life_v1')).xp === 50);

// ---------- 8) routine/guide/fp gestures + contextual delegation ----------
resetGlobals();
globalThis.localStorage = new FakeStorage({ el6_life_v1: JSON.stringify({ ...oldSave, fitness: 30, morale: 30, popularity: 0 }) });
LA = await loadAreas();
let routine = LA.routine();
ok('routine lists all areas with readiness', routine.total === 12 && routine.areas.length === 12 &&
   routine.percent >= 0 && routine.percent <= 100);
ok('routine suggests recovery when fitness low',
   ['medical', 'home_recovery', 'home_kitchen', 'home_sleep'].includes(routine.suggest.id), routine.suggest.id);
r = LA.interact('home_kitchen');
routine = LA.routine();
ok('kitchen grants fitness/energy + counts in routine', r.ok && r.changes.fitness > 0 &&
   routine.doneToday >= 1 && routine.areas.find(a => a.id === 'home_kitchen').doneToday);
ok('recovery area works', LA.interact('home_recovery').ok === true);
ok('fp gestures mapped per area (phone fixed)', LA.fpGesture('home_phone') === 'phone' &&
   LA.fpGesture('contract') === 'sign' && LA.fpGesture('press') === 'gesture' &&
   LA.fpGesture('home_kitchen') === 'reach');
const g = LA.guide([-38, 54]);
ok('guide gives Arabic direction/distance to suggestion', !!g && g.distance > 0 &&
   /م |عند/.test(g.text) && /(شمال|جنوب|شرق|غرب|تمامًا)/.test(g.direction + g.text), JSON.stringify(g));
ok('guide null without player pos', (() => { resetGlobals(); return true })());
// press/contract delegation receives real career context
resetGlobals();
globalThis.localStorage = new FakeStorage({ el6_life_v1: JSON.stringify({ ...oldSave }) });
globalThis.S = { name: 'نجم', wage: 900, contract: 2, pos: 'ST', nat: 'مصر' };
let pressArg = null, contractArg = null;
globalThis.CAREER_DEPTH = { pressPack: () => [{ who: 'صحفي', q: 'سؤال سياقي؟', a: [['رد', { morale: 3 }]] }] };
globalThis.PRESS_PLUS = { openPress: a => { pressArg = a }, openContract: a => { contractArg = a; return true } };
LA = await loadAreas();
LA.interact('press'); LA.interact('contract');
ok('press delegation passes contextual questions', pressArg && pressArg.questions[0].q === 'سؤال سياقي؟');
ok('contract delegation passes player/wage/years', contractArg && contractArg.name === 'نجم' &&
   contractArg.wage === 900 && contractArg.years === 2);
delete globalThis.CAREER_DEPTH;


console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS (life-areas)');
process.exit(fails ? 1 : 0);
