// Career Depth v15 tests (run: node tests/career-depth.test.mjs)
// Loads career-pro.js in a fake env (no document) and exercises CAREER_DEPTH:
// season simulation, reward/morale balance, save/migration, every player action.
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../career-pro.js', import.meta.url), 'utf8');
let fails = 0;
const ok = (name, cond, extra = '') => { console.log(cond ? 'PASS' : 'FAIL', name, extra); if (!cond) fails++; };

function load(storage = {}) {
  const m = new Map(Object.entries(storage));
  const store = { getItem: k => (m.has(k) ? m.get(k) : null),
                  setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m };
  const win = { localStorage: store, setTimeout: () => 0 };
  win.window = win;
  const ctx = vm.createContext({ window: win, localStorage: store, console,
                                 setTimeout: () => 0, clearTimeout: () => {} });
  vm.runInContext(src, ctx);
  return { win, store, CD: win.CAREER_DEPTH };
}

function mkCtx(over = {}) {
  const clubs = Array.from({ length: 20 }, (_, i) => ({
    id: i, name: 'نادي ' + i, tier: 2, str: 48 + (i % 10), pts: 0, gf: 0, ga: 0, pl: 0 }));
  const fixtures = Array.from({ length: 38 }, (_, i) => ({
    opp: (i % 19) + 1, home: i % 2 === 0, score: null }));
  return Object.assign({
    name: 'نجم الاختبار', pos: 'ST', age: 19, pot: 88,
    a: { pace: 72, shoot: 70, pass: 58, drib: 68, def: 30, phys: 62 },
    energy: 90, morale: 60, form: 55, money: 5000, fame: 10, followers: 3000, fanTrust: 55,
    club: 0, clubs, season: 1, year: 2026, week: 0, fixtures,
    contract: 3, wage: 400, contractTerms: { years: 3, signedYear: 2026 },
    st: { apps: 0, goals: 0, ast: 0, rat: 0, mins: 0 },
    career: { apps: 0, goals: 0, ast: 0, rat: 0 },
    injury: 0, awards: [], log: [],
  }, over);
}
const seqRng = seed => { let a = seed; return () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; };

/* --- التحميل بلا document + سطح API --- */
{
  const { CD, win } = load();
  ok('CAREER_DEPTH defined without document/S', !!CD);
  ok('API surface', ['ensure','migrate','newSeason','onMatch','onWeek','onSeasonEnd','onTraining',
    'modifiers','snapshot','objectives','table','fixtures','scout','race','answerPress',
    'demandRaise','respondCounter','chooseRehab','spendSkill','setFocus','open','serialize','restore']
    .every(k => typeof CD[k] === 'function'));
  ok('exposed on FootballCareerPro', win.FootballCareerPro.depth === CD &&
     typeof win.FootballCareerPro.openDepth === 'function');
}

/* --- ترحيل: حفظ قديم بلا depth / depth تالف / جزئي يحفظ الصالح --- */
{
  const { CD } = load();
  const old = mkCtx({ week: 12, st: { apps: 11, goals: 6, ast: 3, rat: 79, mins: 900 } });
  const D = CD.migrate(old);
  ok('old save migrated to v15', D.v === 15 && old.depth === D);
  ok('objectives generated prorated mid-season', D.objectives.length >= 6 &&
     D.objectives.every(o => o.target > 0 && o.reward > 0 && o.status === 'active'));
  ok('contract derived from wage', D.contract.wage === 400 && D.contract.goalBonus > 0);
  ok('rivals generated', D.rivals.length === 5);
  ok('migration idempotent-ish (ensure keeps state)', CD.ensure(old) === D);

  const corrupt = mkCtx(); corrupt.depth = 'garbage{{{';
  ok('corrupt depth rebuilt, no throw', CD.migrate(corrupt).v === 15);
  const partial = mkCtx();
  partial.depth = { v: 9, season: 1, traits: ['finisher', 'bogus'], chemistry: 999,
    awards: [{ title: 'جائزة قديمة', icon: '🏅', season: 1 }],
    news: [{ title: 'خبر قديم', body: 'x', icon: '📰', season: 1, week: 0 }],
    objectives: [{ id: 'o1', kind: 'goals', t: 'هدف محفوظ', target: 5, reward: 100, status: 'active' }] };
  const PD = CD.migrate(partial);
  ok('partial migration keeps valid traits/awards/news/objectives',
     PD.traits.includes('finisher') && !PD.traits.includes('bogus') &&
     PD.awards[0].title === 'جائزة قديمة' && PD.news[0].title === 'خبر قديم' &&
     PD.objectives[0].t === 'هدف محفوظ');
  ok('partial migration clamps chemistry', PD.chemistry <= 100);
  const injuredOld = mkCtx({ injury: 3 });
  ok('external injury adopted by migration', CD.migrate(injuredOld).injury.weeksLeft === 3);
}

/* --- محاكاة موسم كامل 38 جولة --- */
{
  const { CD } = load();
  const S = mkCtx();
  const D = CD.ensure(S);
  const rng = seqRng(42);
  let pressAnswered = 0, totalPaid = 0;
  for (let w = 0; w < 38; w++) {
    S.week = w;
    const gf = Math.floor(rng() * 4), ga = Math.floor(rng() * 3);
    const goals = Math.min(gf, rng() < 0.45 ? 1 : 0) + (rng() < 0.12 ? 1 : 0);
    const assists = rng() < 0.3 ? 1 : 0;
    const rating = Math.round((6.2 + rng() * 2.4 + goals * 0.5) * 10) / 10;
    // main-game bookkeeping the coordinator owns
    S.st.apps++; S.st.goals += goals; S.st.ast += assists; S.st.rat += rating;
    S.fixtures[w].score = S.fixtures[w].home ? [gf, ga] : [ga, gf];
    const me = S.clubs[0], opp = S.clubs[S.fixtures[w].opp];
    me.pl++; opp.pl++; me.gf += gf; me.ga += ga; opp.gf += ga; opp.ga += gf;
    me.pts += gf > ga ? 3 : gf === ga ? 1 : 0; opp.pts += ga > gf ? 3 : gf === ga ? 1 : 0;
    S.clubs.forEach((c, i) => { if (i > 1 && rng() < 0.5) { c.pl++; c.pts += rng() < 0.4 ? 3 : 1; } });
    S.energy = Math.max(35, Math.min(100, S.energy - 16 + 30));
    S.money += S.wage;
    const res = CD.onMatch(S, { gf, ga, goals, assists, rating, starter: true, minutes: 90,
      stats: { sh: 3, pa: 24, pc: 19, tk: 1, dr: 2, touch: 41 } }, { rng });
    totalPaid += res.paid || 0;
    if (D.pressQ) { const a = CD.answerPress(S, w % 3); if (a.ok) pressAnswered++; }
    if (D.injury) CD.chooseRehab(S, 'physio');
    if (S.injury > 0) S.injury--; // main game weekly decrement
    S.week = w + 1;
    CD.onWeek(S, { rng });
    if (D.skillPoints > 0) CD.spendSkill(S, 'shoot');
  }
  ok('season: 38 matches counted', D.totals.matches === 38, 'matches=' + D.totals.matches);
  ok('season: bonuses paid but balanced (< 1.2x season wages)',
     totalPaid > 0 && totalPaid < S.wage * 38 * 1.2, 'paid=' + totalPaid);
  ok('season: money finite & non-negative', Number.isFinite(S.money) && S.money >= 0, 'money=' + S.money);
  ok('season: morale/chemistry/trust bounded',
     [D.teamMorale, D.chemistry, D.coachTrust, D.boardTrust, D.pressRep, S.morale]
       .every(v => v >= 0 && v <= 100));
  ok('season: press questions answered interactively', pressAnswered >= 1, 'answered=' + pressAnswered);
  ok('season: rivals simulated 38 rounds', D.rivals.every(r => r.apps === 38 && r.rating > 5));
  ok('season: race includes player sorted', (() => { const r = CD.race(S);
     return r.length === 6 && r.some(x => x.mine) && r[0].goals >= r[5].goals; })());
  ok('season: news feed generated & capped', D.news.length > 3 && D.news.length <= 40);
  ok('season: XP/level progressed', D.level >= 2, 'level=' + D.level);
  ok('season: form5 tracked', D.form5.length === 5);
  const mod = CD.modifiers(S);
  ok('modifiers bounded', mod.teamXgMul >= 0.9 && mod.teamXgMul <= 1.1 &&
     mod.oppXgMul >= 0.92 && mod.oppXgMul <= 1.08 && Math.abs(mod.ratingBonus) <= 0.45);
  const end = CD.onSeasonEnd(S);
  ok('season end: all objectives resolved',
     D.objectives.every(o => o.status === 'done' || o.status === 'failed'));
  ok('season end: summary with position', end.summary && end.summary.pos >= 1);
  ok('season end: duplicate guarded', CD.onSeasonEnd(S).duplicate === true);
  S.season = 2; S.week = 0; S.st = { apps: 0, goals: 0, ast: 0, rat: 0, mins: 0 };
  CD.newSeason(S);
  ok('new season: fresh objectives & rivals, traits kept',
     D.season === 2 && D.objectives.every(o => o.status === 'active') &&
     D.rivals.every(r => r.apps === 0));
}

/* --- توازن: انجراف المعنويات نحو الوسط + سقف مكافأة المباراة --- */
{
  const { CD } = load();
  const hi = mkCtx(); const HD = CD.ensure(hi); HD.chemistry = 100; HD.teamMorale = 100;
  for (let w = 1; w <= 6; w++) { hi.week = w; CD.onWeek(hi, { rng: () => 0.99 }); }
  ok('morale/chemistry drift down from ceiling', HD.chemistry < 92 && HD.teamMorale < 92,
     HD.chemistry.toFixed(1) + '/' + HD.teamMorale.toFixed(1));
  const lo = mkCtx(); const LD = CD.ensure(lo); LD.chemistry = 0; LD.teamMorale = 0;
  for (let w = 1; w <= 6; w++) { lo.week = w; CD.onWeek(lo, { rng: () => 0.99 }); }
  ok('morale/chemistry recover from floor', LD.chemistry > 12 && LD.teamMorale > 12);
  const rich = mkCtx({ wage: 2000 }); CD.ensure(rich);
  rich.st.apps = 1; rich.st.goals = 3; rich.st.ast = 2;
  const before = rich.money;
  const res = CD.onMatch(rich, { gf: 4, ga: 0, goals: 3, assists: 2, rating: 9.4, starter: true },
                         { rng: () => 0.99 });
  const c = rich.depth.contract;
  const cap = c.goalBonus * 3 + c.assistBonus * 2 + c.winBonus + c.appearanceFee;
  const weeklyPaid = res.events.filter(e => e.type === 'weeklyChallenge').reduce((a, e) => a + e.paid, 0);
  ok('match bonuses exactly contract components (no runaway)', res.paid === cap &&
     rich.money - before === cap + weeklyPaid && weeklyPaid <= rich.wage * 2.2,
     'paid=' + res.paid + ' cap=' + cap + ' weekly=' + weeklyPaid);
  ok('duplicate onMatch guarded', CD.onMatch(rich,
     { gf: 4, ga: 0, goals: 3, assists: 2, rating: 9.4, starter: true }).duplicate === true);
}

/* --- أهداف ديناميكية: تمديد للمتفوق + إنقاذ للمتعثر + دفع فوري --- */
{
  const { CD } = load();
  const star = mkCtx({ week: 18, st: { apps: 18, goals: 14, ast: 6, rat: 140, mins: 1600 } });
  const SD = CD.ensure(star);
  const goalObj = SD.objectives.find(o => o.kind === 'goals');
  const targetBefore = goalObj.target, rewardBefore = goalObj.reward;
  star.week = 18; star.st.apps++; star.st.goals++;
  CD.onMatch(star, { gf: 2, ga: 0, goals: 1, assists: 0, rating: 8.1, starter: true }, { rng: () => 0.99 });
  ok('dynamic objective stretched for overperformer',
     goalObj.stretched && goalObj.target > targetBefore && goalObj.reward > rewardBefore,
     targetBefore + '->' + goalObj.target);
  const flop = mkCtx({ week: 18, st: { apps: 18, goals: 0, ast: 0, rat: 105, mins: 900 } });
  const FD = CD.ensure(flop); flop.st.apps++;
  CD.onMatch(flop, { gf: 0, ga: 2, goals: 0, assists: 0, rating: 5.9, starter: true }, { rng: () => 0.99 });
  ok('rescue objective granted to struggling player',
     FD.objectives.some(o => o.id === 'obj_rescue' && o.status === 'active'));
  const payer = mkCtx(); const PD = CD.ensure(payer);
  const appsObj = PD.objectives.find(o => o.kind === 'apps'); appsObj.target = 1;
  payer.st.apps = 1; const moneyBefore = payer.money;
  CD.onMatch(payer, { gf: 1, ga: 1, goals: 0, assists: 0, rating: 7.0, starter: true }, { rng: () => 0.99 });
  ok('objective completion pays immediately', appsObj.status === 'done' && payer.money > moneyBefore);
}

/* --- صحافة تفاعلية: كل رد له أثر حقيقي مختلف --- */
{
  const { CD } = load();
  const mk = () => { const s = mkCtx({ week: 5 }); const d = CD.ensure(s);
    s.st.apps = 6; s.st.goals = 2;
    CD.onMatch(s, { gf: 3, ga: 0, goals: 2, assists: 1, rating: 9.0, starter: true }, { rng: () => 0.99 });
    return [s, d]; };
  const [s1, d1] = mk();
  ok('notable match generates press question', !!d1.pressQ);
  const chemBefore = d1.chemistry, fanBefore = s1.fanTrust;
  const ans = CD.answerPress(s1, 0);
  ok('press answer applies effects & clears question', ans.ok && !d1.pressQ &&
     (d1.chemistry !== chemBefore || s1.fanTrust !== fanBefore));
  ok('answering with no question fails cleanly', CD.answerPress(s1, 0).ok === false);
}

/* --- عقد: تفاوض ناجح/فاشل، قبول يرفع الراتب والمكافآت، فترة انتظار --- */
{
  const { CD } = load();
  const star = mkCtx({ st: { apps: 20, goals: 12, ast: 7, rat: 156, mins: 1800 } });
  const D = CD.ensure(star); D.boardTrust = 80; D.coachTrust = 80;
  const dem = CD.demandRaise(star, { rng: () => 0.01 });
  ok('strong performer gets counter-offer', dem.ok && dem.counter.wage > 400);
  const bonusBefore = D.contract.goalBonus;
  const acc = CD.respondCounter(star, true);
  ok('accepting counter raises wage, years & bonuses',
     acc.ok && star.wage === dem.counter.wage && star.contract === dem.counter.years &&
     D.contract.goalBonus > bonusBefore);
  const weak = mkCtx({ st: { apps: 20, goals: 0, ast: 0, rat: 110, mins: 900 } });
  CD.ensure(weak);
  const dem2 = CD.demandRaise(weak, { rng: () => 0.99 });
  ok('weak performer rejected with board trust hit', !dem2.ok && weak.depth.boardTrust < 55);
  ok('raise cooldown enforced', CD.demandRaise(weak, { rng: () => 0.01 }).ok === false);
  const transferred = mkCtx(); const TD = CD.ensure(transferred);
  transferred.wage = 1200; // external system (transfer) changed wage
  const snap = CD.snapshot(transferred);
  ok('contract resyncs after external wage change',
     snap.contract.wage === 1200 && snap.contract.goalBonus === Math.round(72 * 3));
}

/* --- إصابة وتأهيل: خطر، خطط، تكلفة، عودة، انتكاس --- */
{
  const { CD } = load();
  const tired = mkCtx({ energy: 15 }); CD.ensure(tired);
  const fresh = mkCtx({ energy: 100 }); CD.ensure(fresh);
  ok('injury risk rises with fatigue',
     CD._test.injuryRisk(tired, tired.depth, true) > CD._test.injuryRisk(fresh, fresh.depth, true));
  const s = mkCtx({ energy: 20, money: 10000 }); const D = CD.ensure(s);
  s.st.apps = 1;
  const res = CD.onMatch(s, { gf: 1, ga: 0, goals: 0, assists: 0, rating: 6.8, starter: true },
                         { rng: () => 0 }); // force injury roll
  ok('injury rolled & mirrored to ctx.injury', !!D.injury && s.injury > 0 &&
     res.events.some(e => e.type === 'injury'));
  ok('modifiers report unavailable while injured', CD.modifiers(s).available === false);
  ok('rehab plan choice works', CD.chooseRehab(s, 'physio').ok && D.injury.plan === 'physio');
  ok('unknown rehab plan rejected', CD.chooseRehab(s, 'magic').ok === false);
  const moneyBefore = s.money;
  let recovered = false;
  for (let w = 1; w <= 14 && !recovered; w++) {
    if (s.injury > 0) s.injury--;
    s.week = w;
    const wk = CD.onWeek(s, { rng: () => 0.99 }); // no relapse
    if (wk.events.some(e => e.type === 'recovered')) recovered = true;
  }
  ok('physio rehab costs money and recovers player', recovered && s.money < moneyBefore && !D.injury);
  // relapse path: intensive + bad roll
  const s2 = mkCtx({ injury: 4, money: 20000 }); const D2 = CD.ensure(s2);
  CD.chooseRehab(s2, 'intensive');
  const wk2 = CD.onWeek(s2, { rng: () => 0 });
  ok('intensive rehab can relapse (+1 week)', wk2.events.some(e => e.type === 'relapse') &&
     D2.injury.relapses === 1);
  const broke = mkCtx({ injury: 3, money: 0 }); const BD = CD.ensure(broke);
  CD.chooseRehab(broke, 'physio'); broke.week = 1;
  CD.onWeek(broke, { rng: () => 0.99 });
  ok('unaffordable rehab falls back to rest', !BD.injury || BD.injury.plan === 'rest');
}

/* --- تطور: XP/مهارات/تركيز/سمات/أسلوب لعب --- */
{
  const { CD } = load();
  const s = mkCtx(); const D = CD.ensure(s);
  ok('spendSkill without points fails', CD.spendSkill(s, 'shoot').ok === false);
  for (let i = 0; i < 8; i++) CD.onTraining(s, 'shoot', 1);
  ok('training grants XP & level/skill points', D.level >= 2 && D.skillPoints >= 1);
  const shootBefore = s.a.shoot;
  ok('spendSkill raises attribute', CD.spendSkill(s, 'shoot').ok && s.a.shoot === shootBefore + 1);
  ok('setFocus + weekly growth toward potential', (() => {
    CD.setFocus(s, 'pace'); const p0 = s.a.pace;
    s.week = 1; CD.onWeek(s, { rng: () => 0.99 });
    return s.a.pace > p0; })());
  const scorer = mkCtx({ st: { apps: 15, goals: 11, ast: 2, rat: 115, mins: 1300 } });
  const SD = CD.ensure(scorer); scorer.st.apps++; scorer.st.goals++;
  CD.onMatch(scorer, { gf: 2, ga: 1, goals: 1, assists: 0, rating: 8.4, starter: true,
    stats: { sh: 6, pa: 12, pc: 9, tk: 0, dr: 1, touch: 30 } }, { rng: () => 0.99 });
  ok('finisher trait unlocked at 10+ goals', SD.traits.includes('finisher'));
  ok('trait boosts shoot modifier', CD.modifiers(scorer).shootMul > 1);
  ok('playstyle archetype tracked', typeof SD.playstyle.archetype === 'string');
}

/* --- جوائز شهرية + جدول/كشف/جدول مباريات --- */
{
  const { CD } = load();
  const s = mkCtx(); const D = CD.ensure(s);
  for (let w = 0; w < 4; w++) {
    s.week = w; s.st.apps++; s.st.goals += 1; s.st.rat += 8.2;
    CD.onMatch(s, { gf: 2, ga: 0, goals: 1, assists: 1, rating: 8.2, starter: true }, { rng: () => 0.99 });
    s.week = w + 1; CD.onWeek(s, { rng: () => 0.99 });
  }
  ok('monthly award after 4 rounds for in-form player',
     D.awards.length >= 1 && /الشهر/.test(D.awards[0].title), JSON.stringify(D.awards[0] || null));
  const table = CD.table(s);
  ok('table sorted with zones & gaps', table.length === 20 && table[0].pos === 1 &&
     table[0].zone === 'بطل' && table[19].zone === 'هبوط' &&
     table.every((r, i) => i === 0 || table[i - 1].pts >= r.pts));
  const scout = CD.scout(s);
  ok('scout report for next opponent', scout && scout.threat >= 5 && scout.threat <= 95 &&
     !!scout.verdict && !!scout.focus);
  const fx = CD.fixtures(s);
  ok('fixtures labelled played/next/upcoming',
     fx[0].status === 'played' && fx[4].status === 'next' && fx[10].status === 'upcoming');
}

/* --- حفظ/استرجاع --- */
{
  const { CD } = load();
  const s = mkCtx({ st: { apps: 5, goals: 3, ast: 1, rat: 37, mins: 450 } });
  const D = CD.ensure(s); D.chemistry = 73; D.traits.push('leader');
  const json = CD.serialize(s);
  const s2 = mkCtx(); const D2 = CD.restore(s2, json);
  ok('serialize/restore round-trip', D2.chemistry === 73 && D2.traits.includes('leader') && D2.v === 15);
  const s3 = mkCtx();
  ok('restore corrupt JSON rebuilds safely', CD.restore(s3, '{broken').v === 15);
  // depth survives inside a full save JSON (as main game persists S)
  const saved = JSON.parse(JSON.stringify(s));
  ok('depth embedded in career save survives JSON', saved.depth.chemistry === 73);
}

/* --- واجهة: كل زر في شاشة العمق مربوط (فحص ثابت) --- */
{
  for (const hook of ['data-dtab', 'data-press', 'depthDemandRaise', 'depthAcceptCounter',
                      'depthRejectCounter', 'data-rehab', 'data-skill', 'data-focus',
                      'depthReadNews', 'depthClearFocus', 'careerDepthShortcut'])
    ok('UI hook wired: ' + hook, src.includes(hook));
  ok('phone news no longer static decorative', !src.includes('التركيز على الأداء'));
  ok('phone agent no longer generic', !src.includes('مستواك الحالي ومشاركاتك هما مفتاح'));
  ok('manager market persisted per week (no reroll)', src.includes('M.marketWeek'));
  ok('manager table + wage bill simulated', src.includes('wageBill') && src.includes('sortedTable'));
}

/* --- خطة الأسبوع / الإرث / توقعات الجوائز والعقد / أسئلة سياقية --- */
{
  const { CD } = load();
  const s = mkCtx({ week: 20, energy: 30, contract: 1,
    st: { apps: 20, goals: 14, ast: 8, rat: 156, mins: 1800 },
    career: { apps: 60, goals: 35, ast: 20, rat: 450 } });
  const D = CD.ensure(s); D.skillPoints = 2; D.awards.push({ title: 'لاعب الشهر', icon: '🏅', season: 1 });
  const plan = CD.weeklyPlan(s);
  ok('weekly plan prioritized & actionable', plan.length >= 3 && plan.length <= 6 &&
     plan.every((it, i) => it.tab && it.title && (i === 0 || plan[i - 1].urgency >= it.urgency)));
  ok('plan flags low energy, skill points, contract expiry',
     ['rest', 'skill', 'contract-expiry'].every(id => plan.some(it => it.id === id)));
  const lg = CD.legacy(s);
  ok('legacy score/tier/next milestone', lg.score > 700 && /نجم|أيقونة|أسطورة/.test(lg.tier) &&
     lg.progress >= 0 && lg.progress <= 100 && lg.goals === 35);
  const co = CD.contractOutlook(s);
  ok('contract outlook leverage/market/advice', co.leverage >= 0 && co.leverage <= 100 &&
     co.marketWage >= 60 && co.yearsLeft === 1 && !!co.advice);
  const ao = CD.awardOutlook(s);
  ok('award outlook chances bounded', ao.topScorerChance >= 2 && ao.topScorerChance <= 96 &&
     ao.monthlyChance >= 2 && ao.monthlyChance <= 95 && ao.racePos >= 1);
  const pack = CD.pressPack(s);
  ok('press pack contextual (form/contract/race/scout)', pack.length >= 3 &&
     pack.every(q => q.who && q.q && q.a.length === 3 &&
       q.a.every(a => Math.abs(a[1].morale) <= 8 && a[1].xp <= 40)));
  const hurt = mkCtx({ injury: 3 }); CD.ensure(hurt);
  ok('press pack asks about injury + plan leads with rehab',
     /إصابتك/.test(CD.pressPack(hurt)[0].q) && CD.weeklyPlan(hurt)[0].id === 'rehab');
  const snap = CD.snapshot(s);
  ok('snapshot carries plan/legacy/outlooks', Array.isArray(snap.plan) && !!snap.legacy &&
     !!snap.contractOutlook && !!snap.awardOutlook);
  for (const hook of ['data-dplan', 'depthFullPress', "['plan','🧭 خطة الأسبوع']"])
    ok('plan UI wired: ' + hook, src.includes(hook));
  const theme = fs.readFileSync(new URL('../audit-theme.js', import.meta.url), 'utf8');
  ok('theme unifies proLayer/press with football backgrounds, no plain layer',
     theme.includes('#proLayer{') && theme.includes('--audit-stadium') &&
     theme.includes('.pp-ov{') && theme.includes('direction:rtl'));
  ok('theme RTL + focus + tokens', theme.includes('unicode-bidi:isolate') &&
     theme.includes('button:focus-visible') && theme.includes('tokens: function'));
}


console.log(fails ? `\n${fails} FAILURES (career-depth)` : '\nALL PASS (career-depth)');
process.exit(fails ? 1 : 0);
