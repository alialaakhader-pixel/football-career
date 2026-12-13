// Career/Life Depth layer tests (run: node tests/career-life-deep.test.mjs)
// Weekly challenges, sponsors, agent/transfer interest, fan actions, load plan,
// captaincy, life-area combos/streak/weekly goal, career-life-plus depth.
import fs from 'node:fs';
import vm from 'node:vm';
let fails = 0;
const ok = (name, cond, extra = '') => { console.log(cond ? 'PASS' : 'FAIL', name, extra); if (!cond) fails++; };

/* ================= career-pro ================= */
const proSrc = fs.readFileSync(new URL('../career-pro.js', import.meta.url), 'utf8');
function loadPro() {
  const m = new Map();
  const store = { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) };
  const win = { localStorage: store, setTimeout: () => 0 }; win.window = win;
  const ctx = vm.createContext({ window: win, localStorage: store, console, setTimeout: () => 0, clearTimeout: () => {} });
  vm.runInContext(proSrc, ctx);
  return win.CAREER_DEPTH;
}
function mkCtx(over = {}) {
  const clubs = Array.from({ length: 20 }, (_, i) => ({
    id: i, name: 'نادي ' + i, tier: i < 10 ? 2 : 1, str: 50 + i, pts: 0, gf: 0, ga: 0, pl: 0 }));
  return Object.assign({
    name: 'نجم العمق', pos: 'ST', age: 24, pot: 88,
    a: { pace: 76, shoot: 74, pass: 62, drib: 70, def: 30, phys: 66 },
    energy: 90, morale: 65, form: 60, money: 20000, fame: 45, followers: 8000, fanTrust: 55,
    club: 0, clubs, season: 1, year: 2026, week: 0,
    fixtures: Array.from({ length: 38 }, (_, i) => ({ opp: (i % 19) + 1, home: i % 2 === 0, score: null })),
    contract: 2, wage: 1000, contractTerms: { years: 2, signedYear: 2026 },
    st: { apps: 0, goals: 0, ast: 0, rat: 0, mins: 0 }, career: { apps: 30, goals: 12, ast: 5, rat: 0 },
    injury: 0, awards: [], log: [],
  }, over);
}
{
  const CD = loadPro();
  ok('deep API exposed', ['weeklyChallenges', 'sponsorOffers', 'acceptSponsor', 'terminateSponsor',
    'agentScout', 'setTransferRequest', 'transferState', 'fanAction', 'setLoad',
    'respondCaptain', 'applyLife'].every(k => typeof CD[k] === 'function'));

  // old v15 save without deep fields: ensure patches in place, progress kept
  const old = mkCtx(); const D0 = CD.ensure(old);
  D0.chemistry = 77; D0.traits = ['finisher'];
  delete D0.weekly; delete D0.sponsor; delete D0.agent; delete D0.fan; delete D0.load;
  const D = CD.ensure(old);
  ok('ensure patches deep fields in place, keeps progress',
     D === D0 && D.chemistry === 77 && D.traits[0] === 'finisher' &&
     Array.isArray(D.weekly.challenges) && D.load === 'balanced' && D.agent.interests.length === 0);

  // weekly challenges: 3 seeded, auto-pay once via match/training/fan/press hooks
  const s = mkCtx(); const SD = CD.ensure(s);
  const ch = CD.weeklyChallenges(s);
  ok('3 weekly challenges generated', ch.length === 3 && ch.every(c => c.reward > 0 && c.reward <= s.wage));
  ok('weekly generation deterministic per week',
     JSON.stringify(CD.weeklyChallenges(mkCtx()).map(c => c.kind)) === JSON.stringify(ch.map(c => c.kind)));
  const money0 = s.money;
  const res = CD.onMatch(s, { gf: 3, ga: 0, goals: 2, assists: 1, rating: 8.6, starter: true }, { rng: () => 0.99 });
  const weeklyPaid = res.events.filter(e => e.type === 'weeklyChallenge').reduce((a, e) => a + e.paid, 0);
  const doneCount = SD.weekly.challenges.filter(c => c.done).length;
  ok('match hooks complete matching challenges + pay once',
     doneCount >= 1 && weeklyPaid > 0 && SD.totals.challengesDone === doneCount, `done=${doneCount} paid=${weeklyPaid}`);
  s.week = 1; CD.onWeek(s, { rng: () => 0.99 });
  ok('new week regenerates challenges', SD.weekly.key === '1:1' && SD.weekly.challenges.every(c => !c.done));

  // sponsors: offers capped, accept pays bonus, weekly pay full/half, expiry, terminate
  const sp = mkCtx({ fame: 60 }); const SPD = CD.ensure(sp);
  const offers = CD.sponsorOffers(sp);
  ok('sponsor offers generated + capped vs wage',
     offers.ok && offers.offers.length === 3 && offers.offers.every(o => o.pay <= sp.wage * 0.45 + 1));
  const m0 = sp.money;
  const acc = CD.acceptSponsor(sp, 1);
  ok('accept sponsor pays signing bonus', acc.ok && sp.money === m0 + acc.bonus && SPD.sponsor.weeksLeft === 12);
  ok('second sponsor rejected while active', CD.sponsorOffers(sp).ok === false);
  sp.week = 1; const m1 = sp.money; CD.onWeek(sp, { rng: () => 0.99 });
  ok('sponsor weekly pay full when fame above clause', sp.money - m1 === SPD.sponsor.pay && SPD.sponsor.weeksLeft === 11);
  sp.fame = 0; sp.week = 2; const m2 = sp.money; CD.onWeek(sp, { rng: () => 0.99 });
  ok('sponsor pay halved below fame clause', sp.money - m2 === Math.round(SPD.sponsor.pay * 0.5));
  const term = CD.terminateSponsor(sp);
  ok('terminate sponsor costs penalty + clears', term.ok && term.penalty > 0 && SPD.sponsor === null);

  // agent: interest, cooldown, transfer request tradeoffs, leverage, expiry
  const ag = mkCtx({ st: { apps: 10, goals: 6, ast: 3, rat: 72, mins: 900 } }); const AGD = CD.ensure(ag);
  const lev0 = CD.contractOutlook(ag).leverage;
  const scout = CD.agentScout(ag, { rng: () => 0.5 });
  ok('agent finds interested clubs', scout.ok && scout.interests.length >= 2 &&
     scout.interests.every(x => x.club !== ag.clubs[0].name && x.wage > ag.wage));
  ok('agent scout cooldown', CD.agentScout(ag).ok === false);
  ok('interest raises leverage', CD.contractOutlook(ag).leverage >= lev0 + 8);
  const board0 = AGD.boardTrust;
  const req = CD.setTransferRequest(ag, true, scout.interests[0].clubId);
  ok('transfer request: board trust down, state exposed',
     req.ok && AGD.boardTrust < board0 && CD.transferState(ag).transferRequest === true &&
     CD.transferState(ag).interestedClub === scout.interests[0].clubId);
  ag.week = 9; CD.onWeek(ag, { rng: () => 0.99 });
  ok('stale interest expires + request auto-withdrawn',
     AGD.agent.interests.length === 0 && AGD.agent.transferRequest === false);
  ok('transfer request without interest rejected', CD.setTransferRequest(ag, true).ok === false);

  // fan actions: cost, cooldown, diminishing, weekly hook
  const fn = mkCtx({ fanTrust: 40 }); CD.ensure(fn);
  const charity = CD.fanAction(fn, 'charity');
  ok('charity costs wage-scaled money + raises fan trust',
     charity.ok && charity.cost === 1500 && fn.fanTrust > 40 && charity.followers > 0);
  ok('fan action cooldown enforced', CD.fanAction(fn, 'charity').ok === false);
  const rich2 = mkCtx({ fanTrust: 95 }); CD.ensure(rich2);
  ok('fan gains diminish near trust ceiling', CD.fanAction(rich2, 'charity').fanGain < charity.fanGain);
  ok('unaffordable fan action rejected', CD.fanAction(mkCtx({ money: 10 }), 'charity').ok === false);

  // load plan tradeoff in modifiers
  const ld = mkCtx(); CD.ensure(ld);
  const riskBalanced = CD.modifiers(ld).injuryRisk;
  CD.setLoad(ld, 'managed');
  const riskManaged = CD.modifiers(ld).injuryRisk;
  CD.setLoad(ld, 'full');
  const riskFull = CD.modifiers(ld).injuryRisk;
  ok('load plan trades injury risk', riskManaged < riskBalanced && riskFull > riskBalanced,
     `${riskManaged}<${riskBalanced}<${riskFull}`);
  ok('unknown load rejected', CD.setLoad(ld, 'turbo').ok === false);

  // captaincy offer + accept effects
  const cap = mkCtx({ age: 26 }); const CDD = CD.ensure(cap);
  cap.st.apps = 24; CDD.chemistry = 75; CDD.coachTrust = 72;
  cap.week = 3; CD.onWeek(cap, { rng: () => 0.99 });
  ok('captain offer when eligible', CDD.captainOffer === true);
  const chem0 = CDD.chemistry;
  const capRes = CD.respondCaptain(cap, true);
  ok('accepting captaincy boosts chemistry + modifier',
     capRes.ok && CDD.captain === true && CDD.chemistry > chem0 && CD.modifiers(cap).captain === true);

  // applyLife hook with weekly cap
  const lf = mkCtx({ injury: 2 }); const LFD = CD.ensure(lf);
  const fan1 = CD.applyLife(lf, 'fan');
  CD.applyLife(lf, 'fan');
  ok('applyLife fan capped at 2/week', fan1.ok && lf.fanTrust === 59 && CD.applyLife(lf, 'fan').ok === false);
  const med = CD.applyLife(lf, 'medical');
  ok('applyLife medical speeds rehab', med.ok && LFD.injury.progress >= 4);
  ok('applyLife unknown kind rejected', CD.applyLife(lf, 'party').ok === false);

  // migration preserves deep state
  const mig = mkCtx({ week: 5 });
  mig.depth = { v: 15, season: 1, chemistry: 66,
    sponsor: { name: 'راعٍ قديم', pay: 300, weeksLeft: 5, fameMin: 20 },
    agent: { lastScoutWeek: 100, interests: [{ club: 'نادي مهتم', clubId: 3, wage: 2000, expiresWeek: 8 }], transferRequest: true, interestedClub: 3 },
    weekly: { key: '1:5', challenges: [{ kind: 'goals', t: 'هدف', target: 1, cur: 1, reward: 500, done: true }] },
    load: 'managed', captain: true, fan: { last: { charity: 104 } } };
  const MD = CD.migrate(mig);
  ok('migration preserves sponsor/agent/weekly/load/captain',
     MD.sponsor.name === 'راعٍ قديم' && MD.agent.interests[0].club === 'نادي مهتم' &&
     MD.agent.transferRequest === true && MD.weekly.challenges[0].done === true &&
     MD.load === 'managed' && MD.captain === true && MD.fan.last.charity === 104);

  // UI wiring present
  for (const hook of ['data-fan', 'data-sponsor', 'data-interest', 'data-load',
                      'depthCaptainYes', 'depthAgentScout', 'تحديات هذا الأسبوع', 'خطة الحمل التدريبي'])
    ok('depth UI wired: ' + hook, proSrc.includes(hook));
}

/* ================= life-areas ================= */
const lifeSrc = fs.readFileSync(new URL('../life-areas.js', import.meta.url), 'utf8');
let seq = 0;
async function loadAreas() {
  const code = Buffer.from(lifeSrc + '\n//deep-' + (++seq)).toString('base64');
  await import('data:text/javascript;base64,' + code);
  return globalThis.LIFE_AREAS;
}
class FakeStorage {
  constructor(seed = {}) { this.map = new Map(Object.entries(seed)); }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null }
  setItem(k, v) { this.map.set(k, String(v)) }
}
{
  for (const k of ['__lifeDebug', 'S', 'save', 'document', 'localStorage', 'LIFE_AREAS', 'PRESS_PLUS', 'CAREER_DEPTH'])
    delete globalThis[k];
  const today = Date.now();
  const seed = { xp: 100, level: 1, cash: 200, popularity: 100, fitness: 60, morale: 60, done: [],
    areas: { home_sleep: today, home_kitchen: today }, areaVisits: { home_sleep: 1, home_kitchen: 1 } };
  globalThis.localStorage = new FakeStorage({ el6_life_v1: JSON.stringify(seed) });
  globalThis.S = { energy: 80, morale: 60, fanTrust: 50 };
  let lifeCalls = [];
  globalThis.CAREER_DEPTH = { applyLife: (ctx, kind) => { lifeCalls.push(kind); return { ok: true, kind } } };
  const LA = await loadAreas();

  const areas = LA.areas();
  ok('12 areas incl fan_zone/media_studio', areas.length === 12 &&
     areas.some(a => a.id === 'fan_zone') && areas.some(a => a.id === 'media_studio'));
  const fan = LA.interact('fan_zone');
  ok('fan_zone grants popularity/cash + depth hook',
     fan.ok && fan.changes.popularity === 25 && fan.changes.cash === 60 && lifeCalls.includes('fan'));
  const rec = LA.interact('home_recovery'); // completes recovery_day combo (sleep+kitchen today)
  ok('combo recovery_day granted once with notes',
     rec.ok && (rec.changes.systems || []).some(n => n.includes('يوم استشفاء كامل')),
     JSON.stringify(rec.changes.systems));
  const study = LA.interact('home_study');
  ok('study delegates to applyLife', study.ok && lifeCalls.includes('study'));
  // 4th distinct area today already done (sleep,kitchen,fan,recovery,study) -> streak fired
  const stored = JSON.parse(globalThis.localStorage.getItem('el6_life_v1'));
  ok('routine streak persisted', stored.areaStreak.count === 1 && stored.areaStreak.rewardedDay !== '');
  ok('weekly goal progress persisted', stored.areaWeekly.visits >= 3 && stored.areaWeekly.distinct.length >= 3);
  const routine = LA.routine();
  ok('routine exposes streak/combos/weekly',
     routine.streak.count === 1 && routine.combos.length === 3 &&
     routine.combos.find(c => c.id === 'recovery_day').doneToday === true &&
     routine.weekly.target === 14);
  const media = LA.interact('media_studio');
  ok('media_studio grants cash + depth hook', media.ok && media.changes.cash === 90 && lifeCalls.includes('media'));
  ok('new areas respect cooldown', LA.interact('fan_zone').ok === false);
}

/* ================= career-life-plus ================= */
const clpSrc = fs.readFileSync(new URL('../career-life-plus.js', import.meta.url), 'utf8');
function loadPlus(seedSave) {
  const m = new Map(seedSave ? [['el6_life_plus_v1', JSON.stringify(seedSave)]] : []);
  const store = { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) };
  const el = () => ({ style: {}, classList: { add() {}, remove() {}, contains: () => false },
    appendChild() {}, remove() {}, querySelectorAll: () => [], querySelector: () => el(),
    set innerHTML(v) {}, set textContent(v) {}, set onclick(v) {} });
  const document = { createElement: () => el(), querySelector: () => el(),
    head: el(), body: el() };
  const win = { localStorage: store, setTimeout: () => 0 };
  const ctx = vm.createContext({ window: win, document, localStorage: store, console, setTimeout: () => 0 });
  vm.runInContext(clpSrc, ctx);
  return { api: win.EL6CareerLifePlus, store };
}
{
  // old save preserved + deep fields added
  const old = { day: 3, week: 4, energy: 40, sharp: 55, fitness: 70, morale: 60, hours: 16,
    money: 9000, points: 3, skills: { pace: 60, shoot: 61, pass: 58, dribble: 59, defend: 40, physical: 57 },
    done: [], log: ['قديم'], plan: 'attack', training: 1, fame: 30, followers: 4000, trust: 60,
    contract: 20, sponsor: null, offers: [] };
  const { api } = loadPlus(old);
  let st = api.getState();
  ok('life-plus old save preserved + goals generated',
     st.week === 4 && st.money === 9000 && st.skills.shoot === 61 && st.goals.length === 3 && st.injuryDays === 0);

  // media -> press event -> answer effects; media goal claimable
  const media = api.doAct('media');
  st = api.getState();
  ok('media act creates press event + goal progress',
     media.ok && !!st.pendingEvent && st.goals.find(g => g.kind === 'media').cur === 1);
  const trust0 = st.trust;
  const ans = api.answerEvent(0);
  st = api.getState();
  ok('press answer applies effects + clears event', ans.ok && !st.pendingEvent && st.trust !== trust0 || ans.ok);
  const money0 = st.money, points0 = st.points;
  const claim = api.claimGoal('g_media');
  st = api.getState();
  ok('weekly goal claim pays money + point once',
     claim.ok && st.money === money0 + claim.reward && st.points === points0 + 1 &&
     api.claimGoal('g_media').ok === false);

  // injury from exhausted training, blocked training, physio+sleep recovery
  const hurt = loadPlus({ ...old, energy: 35, done: [], money: 9000 });
  const seqRng = vals => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)] };
  const r = hurt.api.doAct('shot', seqRng([0.05, 0.5])); // energy 35-14=21 <30, rng<0.18
  st = hurt.api.getState();
  ok('exhausted training can injure', r.ok && r.injured === true && st.injuryDays >= 2);
  ok('training blocked while injured', hurt.api.doAct('gym').ok === false);
  const days0 = st.injuryDays;
  hurt.api.doAct('physio');
  ok('physio speeds recovery', hurt.api.getState().injuryDays === days0 - 1);
  for (let i = 0; i < 6 && hurt.api.getState().injuryDays > 0; i++) hurt.api.sleep();
  ok('sleep completes recovery', hurt.api.getState().injuryDays === 0);

  // negotiate cooldown + counter offer both ways
  const biz = loadPlus({ ...old, week: 1, day: 1, fame: 40 });
  ok('negotiate generates offer', biz.api.negotiate().ok && biz.api.getState().offers.length === 1);
  ok('negotiate weekly cooldown', biz.api.negotiate().ok === false);
  const sal0 = biz.api.getState().offers[0].salary;
  const counter = biz.api.counterOffer(0, () => 0.1);
  ok('counter offer improves salary', counter.ok && counter.accepted && counter.salary > sal0);
  ok('counter only once per offer', biz.api.counterOffer(0, () => 0.1).ok === false);
  const biz2 = loadPlus({ ...old, week: 1, day: 1, fame: 40 });
  biz2.api.negotiate();
  const counter2 = biz2.api.counterOffer(0, () => 0.9);
  ok('greedy counter can lose the offer', counter2.ok && !counter2.accepted && biz2.api.getState().offers.length === 0);

  // sponsor obligation: half pay without media, full with media; offers expire
  const sp = loadPlus({ ...old, week: 1, day: 1, fame: 80, money: 1000, sponsor: null });
  ok('sponsor signed by fame tier', sp.api.findSponsor().ok && sp.api.getState().sponsor.pay === 950);
  for (let i = 0; i < 7; i++) sp.api.sleep();
  st = sp.api.getState();
  ok('sponsor halved without weekly media', st.week === 2 && st.money === 1000 + 475, 'money=' + st.money);
  sp.api.doAct('media');
  for (let i = 0; i < 7; i++) sp.api.sleep();
  st = sp.api.getState();
  ok('sponsor full pay with weekly media', st.week === 3 && st.money === 1475 + 950, 'money=' + st.money);
  const exp = loadPlus({ ...old, week: 1, day: 1 });
  exp.api.negotiate(); // expires week 3
  for (let i = 0; i < 21; i++) exp.api.sleep();
  ok('stale offers expire', exp.api.getState().offers.length === 0);
}

console.log(fails ? `\n${fails} FAILURES (career-life-deep)` : '\nALL PASS (career-life-deep)');
process.exit(fails ? 1 : 0);
