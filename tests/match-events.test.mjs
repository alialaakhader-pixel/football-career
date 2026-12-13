// match-events checks (run: node tests/match-events.test.mjs)
// Loads audit-core.js then match-events.js (index.html load order) into a vm
// with fake game functions mimicking index.html semantics (return values,
// B.own/B.last updates, _yc/park on fouls), drives a scripted match for
// both teams and verifies stats() matches the event log exactly.
// Also: no-audit-core fallback, no-game-functions safety, DOM injection
// into the end screen / pause (settings) overlay, legacy-counter fallback.
import fs from 'node:fs';
import vm from 'node:vm';

const auditSrc = fs.readFileSync(new URL('../audit-core.js', import.meta.url), 'utf8');
const meSrc = fs.readFileSync(new URL('../match-events.js', import.meta.url), 'utf8');
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL'), name, extra); if (!cond) fails++; };
const eq = (name, got, want) => ok(name, JSON.stringify(got) === JSON.stringify(want),
  `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`);

function makeEl(id) {
  return {
    id, textContent: '', innerHTML: '', inserts: [], kids: {},
    querySelector(sel) { return this.kids[sel] || null; },
    insertAdjacentHTML(pos, html) { this.inserts.push([pos, html]); },
  };
}

function makeEnv({ withAudit = true, withGame = true } = {}) {
  const els = { app: makeEl('app') };
  els.app.kids['.card.hero'] = makeEl('hero');
  const intervals = [], observers = [];
  const P = (t, i, nm, gk = false) => ({ t, i, nm, gk, x: 0, y: 0, _yc: 0, park: 0, _tk: null, slide: 0 });
  const players = {
    gkH: P(0, 0, 'حارسنا', true), dfH: P(0, 1, 'مدافعنا'), mfH: P(0, 2, 'وسطنا'), fwH: P(0, 3, 'مهاجمنا'),
    gkA: P(1, 0, 'حارسهم', true), dfA: P(1, 1, 'مدافعهم'), mfA: P(1, 2, 'وسطهم'), fwA: P(1, 3, 'مهاجمهم'),
  };
  const LM = {
    cfg: { homeName: 'الأهلي', awayName: 'الزمالك' },
    P: Object.values(players), ctrl: 2, t: 0, dur: 180, half: 1, over: false,
    sc: [0, 0], setPiece: null,
    stats: { g: 0, a: 0, sh: 0, pa: 0, pc: 0, tk: 0, lost: 0, touch: 0, fouls: 0 },
    ball: { x: 0, y: 0, vx: 0, vy: 0, own: null, last: null, prev: null, pt: -9, recv: null },
  };
  const sandbox = {
    console, JSON, Math, Date,
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    document: {
      hidden: false, visibilityState: 'visible',
      addEventListener: () => {},
      getElementById: id => els[id] || null,
    },
    MutationObserver: class { constructor(cb) { this.cb = cb; observers.push(this); } observe() {} disconnect() {} },
    setInterval: (f, ms) => { intervals.push({ f, ms }); return intervals.length; },
    clearInterval: () => {},
    setTimeout: () => 0, clearTimeout: () => {},
    addEventListener: () => {},
    LM,
  };
  if (withGame) {
    const B = LM.ball;
    let passFails = false;
    sandbox.__failNextPass = () => { passFails = true; };
    Object.assign(sandbox, {
      openLive0(cfg) { LM.cfg = cfg; LM.over = false; },
      doShoot(p, mode) { if (mode === 'feint') return undefined; B.own = null; B.last = p; return true; },
      doPass(p) { if (passFails) { passFails = false; return false; } B.own = null; B.last = p; return true; },
      take(p) { B.own = p; B.last = p; },
      goal(team) { LM.sc[team]++; B.own = null; },
      awardFoul(off) { off._yc++; if (off._yc >= 2) off.park = 1; return true; },
      doClear(p) { B.own = null; B.last = p; return true; },
      offsideCheck() { return true; },
      setupSetPiece() {},
      out() {},
      liveStep() {},
      endLive() { LM.over = true; },
      openSettings() {
        const ov = makeEl('setov'); ov.kids['.card'] = makeEl('setcard');
        els.setov = ov;
      },
      __ref() {},
    });
  }
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  if (withAudit) vm.runInContext(auditSrc, sandbox);
  vm.runInContext(meSrc, sandbox);
  return { sandbox, els, intervals, observers, players, LM, ME: sandbox.MATCH_EVENTS };
}

/* ---------- 1) scripted match, both teams ---------- */
{
  const { sandbox: g, els, observers, players: pl, LM, ME } = makeEnv();
  ok('API exposed', ME && ['log', 'reset', 'events', 'stats', 'renderInto'].every(k => typeof ME[k] === 'function'));
  g.openLive0({ homeName: 'الأهلي', awayName: 'الزمالك' });
  const at = t => { LM.t = t; };

  at(5);  g.doPass(pl.mfH); g.take(pl.fwH);                       // pass ok (h)
  at(10); g.doPass(pl.fwH, 0, 0, false, false, 'thr'); g.take(pl.mfA); // through intercepted (h fail)
  at(15); g.doPass(pl.mfA); g.take(pl.fwA);                       // pass ok (a)
  at(20); g.doShoot(pl.fwA);                                      // shot (a)
  LM.ball.prev = pl.gkH; LM.ball.pt = 20.5; at(21); g.liveStep(.016); // GK parry -> save (h), onTarget (a)
  g.take(pl.dfH);                                                 // rebound collected
  at(30); g.doPass(pl.dfH); g.take(pl.mfH);                       // pass ok (h)
  at(35); g.doShoot(pl.mfH); g.goal(0);                           // shot+goal (h)
  at(40); g.__ref(pl.dfH, 'slide'); g.awardFoul(pl.dfH, pl.fwA);  // slide + foul + yellow (h)
  at(45); g.awardFoul(pl.dfH, pl.fwA);                            // foul + red (2nd yellow) (h)
  at(50); g.setupSetPiece('corner', 0, pl.mfH, {});               // corner (h)
  at(55); g.setupSetPiece('corner', 1, pl.mfA, {});               // corner (a)
  at(60); g.offsideCheck(pl.fwA);                                 // offside (a)
  at(65); g.doClear(pl.dfA);                                      // clearance (a)
  at(70); LM.ball.own = pl.fwA; g.doClear(pl.dfH);                // poke: tackle + clearance (h)
  at(75); LM.ball.own = pl.fwA; g.take(pl.mfH);                   // tackle won (h)
  at(80); LM.ball.own = pl.fwH; pl.dfA._tk = 'slide'; g.take(pl.dfA); // slide tackle won (a)
  at(85); g.doShoot(pl.fwH); g.out();                             // shot off target (h)
  at(90); g.doShoot(pl.fwA); g.take(pl.dfH);                      // shot blocked by (h)
  at(95); LM.setPiece = { kind: 'corner', taker: pl.mfH };
  g.doPass(pl.mfH); g.take(pl.fwH); LM.setPiece = null;           // corner delivery: not a pass stat
  at(100); g.doShoot(pl.fwH, 'feint');                            // feint: not a shot
  g.__failNextPass(); g.doPass(pl.mfH);                           // no receiver: not a pass

  const st = ME.stats();
  eq('home stats exact', st.h, {
    shots: 2, onTarget: 1, goals: 1, passes: 3, passesOk: 2, passAcc: 67,
    through: 1, throughOk: 0, tackles: 2, slides: 1, clearances: 1,
    fouls: 2, cards: 2, yellow: 1, red: 1, corners: 1, offsides: 0, saves: 1, blocked: 1,
    xg: 0.03, bigChances: 0, keyPasses: 1, assists: 1,
    skills: 0, skillsWon: 0, skillPerfect: 0, beats: 0,
    possSamples: 0, poss: 0, finalThird: 0, momentum: 60,
    onTargetAcc: 50, xgPerShot: 0.02, throughAcc: 0, skillAcc: 0,
    longestChain: 0, duelsWon: 2, duels: 4, duelAcc: 50,
    halves: { h1: { goals: 1, shots: 2, xg: 0.03 }, h2: { goals: 0, shots: 0, xg: 0 } },
    topSkill: null,
  });
  eq('away stats exact', st.a, {
    shots: 2, onTarget: 1, goals: 0, passes: 1, passesOk: 1, passAcc: 100,
    through: 0, throughOk: 0, tackles: 1, slides: 1, clearances: 1,
    fouls: 0, cards: 0, yellow: 0, red: 0, corners: 1, offsides: 1, saves: 0, blocked: 0,
    xg: 0.02, bigChances: 0, keyPasses: 1, assists: 0,
    skills: 0, skillsWon: 0, skillPerfect: 0, beats: 0,
    possSamples: 0, poss: 0, finalThird: 0, momentum: 40,
    onTargetAcc: 50, xgPerShot: 0.01, throughAcc: 0, skillAcc: 0,
    longestChain: 0, duelsWon: 1, duels: 1, duelAcc: 100,
    halves: { h1: { goals: 0, shots: 2, xg: 0.02 }, h2: { goals: 0, shots: 0, xg: 0 } },
    topSkill: null,
  });

  // base fields must agree with audit-core statsFromEvents on the same log
  const base = g.statsFromEvents(ME.events().filter(e => !(e.type === 'pass' && e.setPiece)));
  for (const k of ['h', 'a']) for (const f of ['shots', 'onTarget', 'goals', 'passes', 'fouls', 'cards', 'saves'])
    ok(`audit-core agrees ${k}.${f}`, st[k][f] === base[k][f], `${st[k][f]} vs ${base[k][f]}`);

  const evs = ME.events();
  ok('events carry minute/team/player', evs.every(e => typeof e.min === 'number' && (e.team === 'h' || e.team === 'a')));
  const goalEv = evs.find(e => e.type === 'goal');
  ok('goal minute from match clock', goalEv && goalEv.min === 17 && goalEv.player === 'وسطنا', JSON.stringify(goalEv));
  evs[0].type = 'hacked';
  ok('events() returns copies', ME.events()[0].type !== 'hacked');

  // renderInto: names, pass accuracy, rows
  const host = { innerHTML: '' };
  ok('renderInto returns true', ME.renderInto(host) === true);
  ok('render has team names', host.innerHTML.includes('الأهلي') && host.innerHTML.includes('الزمالك'));
  ok('render has pass accuracy', host.innerHTML.includes('67%') && host.innerHTML.includes('100%'));
  ok('render has all rows', ['الاستحواذ', 'الزخم', 'التسديدات', 'على المرمى', 'الأهداف المتوقعة xG',
    'البينيات', 'تمريرات مفتاحية', 'المراوغات الناجحة', 'الافتكاكات', 'الانزلاقات',
    'التشتيتات', 'البطاقات', 'الركنيات', 'التسلل', 'تصديات الحارس'].every(r => host.innerHTML.includes(r)));
  ok('render has star of the match + moments timeline',
     host.innerHTML.includes('نجم المباراة') && host.innerHTML.includes('⚽') &&
     host.innerHTML.includes('وسطنا'));
  ok('renderInto(null) safe', ME.renderInto(null) === false);

  // pause (settings) overlay injection while match live
  g.openSettings();
  const setcard = els.setov.kids['.card'];
  ok('pause card injected', setcard.inserts.length === 1 && setcard.inserts[0][1].includes('meStatsCard'));

  // end screen injection via MutationObserver once نهاية المباراة appears
  els.app.textContent = 'جارٍ اللعب';
  g.endLive();
  ok('no injection before end screen', els.app.kids['.card.hero'].inserts.length === 0);
  els.app.textContent = 'نهاية المباراة 1 - 0';
  observers.forEach(o => o.cb());
  const heroInserts = els.app.kids['.card.hero'].inserts;
  ok('end card injected after hero', heroInserts.length === 1 &&
    heroInserts[0][0] === 'afterend' && heroInserts[0][1].includes('إحصائيات المباراة'));

  // manual log + reset
  ME.reset({ homeName: 'أ', awayName: 'ب' });
  eq('reset clears log', ME.events(), []);
  ME.log('goal', 1, {}); ME.log('shot', 'a', { onTarget: true }); ME.log('pass', 'h', { success: true });
  const st2 = ME.stats();
  ok('manual log stats', st2.a.goals === 1 && st2.a.shots === 1 && st2.a.onTarget === 1 &&
    st2.h.passes === 1 && st2.h.passAcc === 100);
  eq('names after reset', ME.names(), { h: 'أ', a: 'ب' });
}

/* ---------- 2) legacy counters fallback when log is empty ---------- */
{
  const { sandbox: g, LM, ME } = makeEnv();
  g.openLive0({ homeName: 'الأهلي', awayName: 'الزمالك' });
  LM.stats = { g: 1, a: 0, sh: 7, pa: 21, pc: 0, tk: 3, lost: 0, touch: 0, fouls: 2 };
  g.endLive(); // snapshots M.stats; log empty (script loaded late scenario)
  const host = { innerHTML: '' };
  ME.renderInto(host);
  ok('legacy fallback rendered', host.innerHTML.includes('تسديدات 7') &&
    host.innerHTML.includes('تمريرات 21') && host.innerHTML.includes('أخطاء 2'));
}

/* ---------- 3) without audit-core: internal fallback matches ---------- */
{
  const { sandbox: g, players: pl, ME } = makeEnv({ withAudit: false });
  ok('no statsFromEvents in env', typeof g.statsFromEvents === 'undefined');
  g.openLive0({ homeName: 'أ', awayName: 'ب' });
  g.doPass(pl.mfH); g.take(pl.fwH);
  g.doShoot(pl.fwH); g.goal(0);
  g.awardFoul(pl.dfA, pl.fwH);
  const st = ME.stats();
  ok('fallback stats', st.h.passes === 1 && st.h.passAcc === 100 && st.h.shots === 1 &&
    st.h.onTarget === 1 && st.h.goals === 1 && st.a.fouls === 1 && st.a.yellow === 1);
}

/* ---------- 4) no game functions at all: never throws ---------- */
{
  let threw = false, env;
  try {
    env = makeEnv({ withGame: false });
    env.ME.reset();
    env.ME.log('shot', 'h', { onTarget: true });
    env.ME.stats(); env.ME.renderInto({ innerHTML: '' }); env.ME.install();
    env.intervals.forEach(i => i.f()); // install-retry ticks
  } catch (e) { threw = true; console.log(e); }
  ok('missing game functions do not throw', !threw);
  ok('log/stats still work bare', env && env.ME.stats().h.shots === 1);
}

/* ---------- 5) double load is idempotent (no double counting) ---------- */
{
  const { sandbox: g, players: pl, ME } = makeEnv();
  vm.runInContext(meSrc, g); // second load: wraps must not stack
  g.openLive0({ homeName: 'أ', awayName: 'ب' });
  g.doShoot(pl.fwH); g.out();
  ok('double load counts once', g.MATCH_EVENTS.stats().h.shots === 1);
  ok('API object kept from first load', g.MATCH_EVENTS === ME);
}

/* ---------- 6) v16: possession, xG, skills polling, ratings ---------- */
{
  const { sandbox: g, players: pl, LM, ME } = makeEnv();
  g.openLive0({ homeName: 'الأهلي', awayName: 'الزمالك' });
  // possession sampling: home holds it in the final third, away in own third
  LM.ball.own = pl.mfH; LM.ball.x = 324; LM.ball.y = 200;   // team0 attacks -y: final third
  for (const t of [0, 2, 4, 6]) { LM.t = t; g.liveStep(.016); }
  LM.ball.own = pl.mfA; LM.ball.y = 200;                    // team1 attacks +y: own third
  for (const t of [8, 10]) { LM.t = t; g.liveStep(.016); }
  let st = ME.stats();
  ok('possession sampled from ball owner (4 vs 2 = 67/33)',
     st.h.possSamples === 4 && st.a.possSamples === 2 && st.h.poss === 67 && st.a.poss === 33,
     JSON.stringify({ h: st.h.poss, a: st.a.poss }));
  ok('final-third share per team', st.h.finalThird === 100 && st.a.finalThird === 0);
  // no sample burst after a long pause: one sample per poll
  LM.t = 60; g.liveStep(.016);
  ok('one possession sample per poll max', ME.stats().a.possSamples === 3);
  // skill results polled from PSK state, each seq once, whiff skipped
  pl.fwH._psk = { lastResult: { seq: 1, skill: 'nutmeg', quality: 'perfect', beat: 1 } };
  LM.t = 62; g.liveStep(.016); g.liveStep(.016);
  pl.fwH._psk.lastResult = { seq: 2, skill: 'dragSpin', quality: 'whiff', beat: 0 };
  LM.t = 64; g.liveStep(.016);
  pl.fwA._psk = { lastResult: { seq: 1, skill: 'laCroqueta', quality: 'fail', beat: 0 } };
  LM.t = 66; g.liveStep(.016);
  st = ME.stats();
  ok('skill events polled once each, whiff not a duel',
     st.h.skills === 1 && st.h.skillsWon === 1 && st.h.skillPerfect === 1 && st.h.beats === 1 &&
     st.a.skills === 1 && st.a.skillsWon === 0, JSON.stringify({ h: st.h.skills, a: st.a.skills }));
  const skEv = ME.events().find(e => e.type === 'skill');
  ok('skill event carries name/quality', skEv && skEv.skill === 'nutmeg' && skEv.player === 'مهاجمنا');
  // xG: close-central >> far-wide, big chance threshold
  const close = ME.shotXg({ t: 0, x: 324, y: 110 });
  const farWide = ME.shotXg({ t: 0, x: 60, y: 330 });
  const pen = ME.shotXg({ t: 1, x: 324, y: 890 });
  ok('xG ordering close-central > penalty-ish > far-wide, bounded',
     close > 0.5 && pen > 0.35 && farWide < 0.12 && close <= 0.92,
     `${close}/${pen}/${farWide}`);
  pl.fwH.x = 324; pl.fwH.y = 110; LM.t = 70; g.doShoot(pl.fwH); g.goal(0);
  st = ME.stats();
  ok('shot xG lands in stats + big chance counted',
     st.h.xg >= 0.5 && st.h.bigChances === 1 && st.h.goals === 1, 'xg=' + st.h.xg);
  // ratings: scorer+perfect skill tops the list
  const ratings = ME.playerRatings();
  ok('playerRatings: goal + perfect nutmeg = star',
     ratings[0].player === 'مهاجمنا' && ratings[0].goals === 1 && ratings[0].skillsWon === 1 &&
     ratings[0].pts > 3.5, JSON.stringify(ratings[0]));
  const host = { innerHTML: '' }; ME.renderInto(host);
  ok('card shows possession, xG, star and perfect-skill moment',
     host.innerHTML.includes(ME.stats().h.poss + '%') && host.innerHTML.includes('نجم المباراة'));
  ok('card moments include goal and perfect skill',
     host.innerHTML.includes('⚽') && host.innerHTML.includes('🌟'));
  // momentum swings to the team creating chances late
  ok('momentum favours home after late goal+skill', ME.stats().h.momentum > 50,
     'mom=' + ME.stats().h.momentum);
}


/* ---------- 7) v17: deeper derived stats (halves, duels, chains, rating) ---------- */
{
  const { sandbox: g, players: pl, LM, ME } = makeEnv();
  g.openLive0({ homeName: 'الأهلي', awayName: 'الزمالك' });
  LM.half = 1; LM.t = 20; pl.fwH.x = 324; pl.fwH.y = 120;
  g.doShoot(pl.fwH); g.goal(0);
  LM.half = 2; LM.t = 120; pl.fwA.x = 324; pl.fwA.y = 880;
  g.doShoot(pl.fwA); g.out();
  pl.fwH._psk = { lastResult: { seq: 1, skill: 'stepOver', quality: 'success', beat: 1, chain: 2, timing: 0.95 } };
  LM.ball.own = pl.fwH; LM.t = 130; g.liveStep(.016);
  pl.fwH._psk.lastResult = { seq: 2, skill: 'stepOver', quality: 'perfect', beat: 1, chain: 3, timing: 1 };
  LM.t = 140; g.liveStep(.016);
  pl.fwH._psk.lastResult = { seq: 3, skill: 'elastico', quality: 'fail', beat: 0, chain: 0, timing: 0.4 };
  LM.t = 150; g.liveStep(.016);
  const st = ME.stats();
  ok('halves split goals/shots/xG', st.h.halves.h1.goals === 1 && st.h.halves.h1.shots === 1 &&
     st.a.halves.h2.shots === 1 && st.a.halves.h1.shots === 0 && st.h.halves.h1.xg > 0.3,
     JSON.stringify(st.h.halves));
  ok('skill depth: acc, longest chain, top skill',
     st.h.skills === 3 && st.h.skillsWon === 2 && st.h.skillAcc === 67 &&
     st.h.longestChain === 3 && st.h.topSkill && st.h.topSkill.id === 'stepOver' &&
     st.h.topSkill.name === 'ستيب أوفر' && st.h.topSkill.won === 2,
     JSON.stringify({ acc: st.h.skillAcc, chain: st.h.longestChain, top: st.h.topSkill }));
  ok('duels from tackles+skills vs fouls+lost skills',
     st.h.duelsWon === 2 && st.h.duels === 3 && st.h.duelAcc === 67,
     JSON.stringify({ w: st.h.duelsWon, d: st.h.duels }));
  ok('shot depth: onTargetAcc + xgPerShot',
     st.h.onTargetAcc === 100 && st.h.xgPerShot > 0.3 && st.a.onTargetAcc === 0,
     JSON.stringify({ acc: st.h.onTargetAcc, xgps: st.h.xgPerShot }));
  const skEv = ME.events().find(e => e.type === 'skill' && e.chain === 3);
  ok('skill event carries chain/timing from PSK', !!skEv && skEv.timing === 1);
  const ratings = ME.playerRatings();
  const star = ratings[0];
  ok('player rating 0-10 + richer record',
     star.player === 'مهاجمنا' && star.rating >= 7 && star.rating <= 10 &&
     star.skills === 3 && star.skillsWon === 2 && star.shots === 1,
     JSON.stringify(star));
  const host = { innerHTML: '' }; ME.renderInto(host);
  ok('card shows halves, top skill, duels, chain and rating',
     host.innerHTML.includes('الشوط الثاني') && host.innerHTML.includes('أنجح مهارة') &&
     host.innerHTML.includes('ستيب أوفر') && host.innerHTML.includes('الالتحامات الناجحة') &&
     host.innerHTML.includes('أطول سلسلة مراوغات') && host.innerHTML.includes(star.rating.toFixed(1)));
  const empty = ME.statsFrom([]);
  ok('statsFrom([]) safe zeros', empty.h.duelAcc === 0 && empty.h.xgPerShot === 0 &&
     empty.h.topSkill === null && empty.h.halves.h2.xg === 0);
}


console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
