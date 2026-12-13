// Pro skills + AI + keeper brain (run: node tests/pro-skills.test.mjs)
// Simulates the real pro-skills.js headless: every skill succeeds/fails/
// whiffs in its conditions, cooldowns, stamina, chain, direction, ball
// paths, statistical balance, gesture map, ui4 wiring, press/cover/support
// decisions, keeper rush/set/claim/dive/save/parry/distribution.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const PSK = createRequire(import.meta.url)('../pro-skills.js');
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL'), name, extra); if (!cond) fails++; };
const PW = 648, PH = 1000;

const mkP = (t, i, role, x, y, extra = {}) => Object.assign({
  t, i, role, gk: role === 'GK', bx: x / PW, by: y / PH, x, y, vx: 0, vy: 0,
  fx: 0, fy: t === 0 ? -1 : 1, sp: 74, str: 72, stamina: 100, skCd: 0, tcd: 0, dec: 0,
}, extra);

/* carrier (team 0, facing -y) with one defender dead ahead at dist d */
function scenario(d = 36, extra = {}) {
  const c = mkP(0, 9, 'FW', 324, 600, { user: true, at: { drib: 78, def: 60, pace: 82 } });
  c.vy = -46;
  const def = mkP(1, 4, 'DF', 324, 600 - d, { str: 72 });
  const P = [c, def,
    mkP(0, 0, 'GK', 324, 962), mkP(1, 0, 'GK', 324, 38),
    mkP(0, 6, 'MF', 210, 680), mkP(1, 6, 'MF', 470, 300)];
  const M = { P, ctrl: 9, t: 10, stats: {}, cfg: {},
    ball: { x: 324, y: 586, vx: 0, vy: 0, h: 0, vh: 0, own: c, last: c, prev: null, pt: 0, recv: null } };
  Object.assign(M, extra);
  return { M, c, def };
}
function runSkill(M, p, secs) {
  const events = [], dt = 1 / 60;
  for (let t = 0; t < secs; t += dt) {
    M.t += dt;
    for (const q of M.P) {
      q.skCd = Math.max(0, (q.skCd || 0) - dt); q.skT = Math.max(0, (q.skT || 0) - dt);
      q.tcd = Math.max(0, (q.tcd || 0) - dt);
      q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt;
    }
    events.push(...PSK.tick(M, dt));
  }
  return events;
}
const queueRng = vals => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)]; };

/* ---------- catalogue ---------- */
ok('13 pro skills in catalogue', PSK.SKILLS.length === 13, PSK.SKILLS.map(s => s.id).join(','));
for (const id of ['dragSpin', 'heelOverHead', 'bodyDribble', 'sharpCut', 'doubleTouch', 'doubleRoulette', 'reverseElastico', 'nutmeg', 'laCroqueta', 'scoopTurn', 'stepOver', 'elastico', 'ballRoll'])
  ok(`skill ${id} defined with mechanics`, !!PSK.byId[id] &&
     PSK.byId[id].cd > 0 && PSK.byId[id].cost > 0 && PSK.byId[id].dur > .3 &&
     PSK.byId[id].range.length === 4 && PSK.byId[id].exit > 140);
ok('harder skills cost more stamina/cooldown than body dribble',
   PSK.byId.heelOverHead.cost > PSK.byId.bodyDribble.cost &&
   PSK.byId.doubleRoulette.cd > PSK.byId.bodyDribble.cd);

/* ---------- every skill: success / fail / loose / whiff ---------- */
for (const s of PSK.SKILLS) {
  const ideal = (s.range[1] + s.range[2]) / 2;
  { // success in the timing window
    const { M, c, def } = scenario(ideal);
    const stam0 = c.stamina;
    const r = PSK.trySkill(M, c, s.id, { input: { x: .4, y: -.9 }, rng: () => 0 });
    ok(`${s.id}: starts in window`, r.ok && !r.whiff && r.chance > .45, JSON.stringify(r));
    ok(`${s.id}: stamina + animation hooks set`, c.stamina < stam0 && c.skty === s.skty && c.skT === s.dur && c.skCd > 0);
    const ev = runSkill(M, c, s.dur + .05);
    const res = ev[0] || {};
    ok(`${s.id}: success beats the defender`, (res.quality === 'success' || res.quality === 'perfect') && res.beat >= 1,
       JSON.stringify(res));
    ok(`${s.id}: defender frozen, exit burst real`,
       def.tcd > .3 && Math.hypot(c.vx, c.vy) > 130 && M.ball.own === c,
       `tcd=${def.tcd.toFixed(2)} v=${Math.hypot(c.vx, c.vy).toFixed(0)}`);
  }
  { // failure: stumble, ball kept but challengeable
    const { M, c, def } = scenario(ideal);
    def.tcd = .9;
    PSK.trySkill(M, c, s.id, { input: { x: .4, y: -.9 }, rng: queueRng([.999, .99]) });
    const ev = runSkill(M, c, s.dur + .05);
    ok(`${s.id}: failure stumbles, defender freed`,
       ev[0] && ev[0].quality === 'fail' && M.ball.own === c && def.tcd < .45 && c.hit >= 0,
       JSON.stringify(ev[0]));
  }
  { // failure: heavy touch, ball loose
    const { M, c } = scenario(ideal);
    PSK.trySkill(M, c, s.id, { input: { x: .4, y: -.9 }, rng: queueRng([.999, 0]) });
    const ev = runSkill(M, c, s.dur + .05);
    ok(`${s.id}: heavy-touch failure loses the ball loose`,
       ev[0] && ev[0].quality === 'loose' && M.ball.own === null && Math.hypot(M.ball.vx, M.ball.vy) > 80,
       JSON.stringify(ev[0]));
  }
  { // whiff: nobody there — flourish only, no free freeze
    const { M, c, def } = scenario(240);
    const r = PSK.trySkill(M, c, s.id, { input: { x: 0, y: -1 }, rng: () => 0 });
    const ev = runSkill(M, c, s.dur + .05);
    ok(`${s.id}: whiff vs distant defender beats nobody`,
       r.ok && r.whiff && ev[0] && ev[0].quality === 'whiff' && ev[0].beat === 0 && def.tcd === 0,
       JSON.stringify({ r, ev: ev[0] }));
  }
}

/* ---------- cooldown / shared cooldown / chain / rejects ---------- */
{
  const { M, c } = scenario(34);
  PSK.trySkill(M, c, 'bodyDribble', { rng: () => 0 });
  ok('busy while a skill runs', PSK.trySkill(M, c, 'doubleTouch', {}).reason === 'busy');
  runSkill(M, c, .55);
  const again = PSK.trySkill(M, c, 'bodyDribble', { rng: () => 0 });
  ok('per-skill cooldown blocks instant repeat', !again.ok && again.reason === 'cooldown' && again.readyIn > 0,
     JSON.stringify(again));
  const chained = PSK.trySkill(M, c, 'doubleTouch', { input: { x: 1, y: -.4 }, rng: () => 0 });
  ok('chain window lets a different skill follow a success', chained.ok && chained.chaining === true,
     JSON.stringify(chained));
  runSkill(M, c, .6);
  M.t += 3; c.skCd = 0;
  ok('cooldown expires', PSK.trySkill(M, c, 'bodyDribble', { rng: () => 0 }).ok);
}
{
  const { M, c } = scenario(240); // whiff: no chain earned
  PSK.trySkill(M, c, 'sharpCut', { input: { x: 1, y: 0 }, rng: () => 0 });
  runSkill(M, c, .5);
  const r = PSK.trySkill(M, c, 'doubleTouch', {});
  ok('shared cooldown blocks spam after a whiff', !r.ok && r.reason === 'shared-cooldown', JSON.stringify(r));
}
{
  const { M, c } = scenario(34);
  M.ball.own = M.P[1];
  ok('no ball -> no skill', PSK.trySkill(M, c, 'nutmeg', {}).reason === 'no-ball');
  M.ball.own = c;
  ok('unknown skill rejected', PSK.trySkill(M, c, 'rainbow2', {}).reason === 'unknown-skill');
  const gk = M.P[2]; M.ball.own = gk;
  ok('keeper cannot dribble-skill', PSK.trySkill(M, gk, 'bodyDribble', {}).reason === 'cannot');
  M.ball.own = c; M.P[1].x = 120; M.P[1].y = 240;
  ok('context with nobody near falls back (legacy)', PSK.trySkill(M, c, 'context', {}).reason === 'no-context');
  M.P[1].x = 324; M.P[1].y = 566;
  const ctxTry = PSK.trySkill(M, c, 'context', { rng: () => 0 });
  ok('context picks a real move vs close defender', ctxTry.ok && !!PSK.byId[ctxTry.skill], JSON.stringify(ctxTry));
}

/* ---------- timing / direction / ball paths ---------- */
{
  const s = PSK.byId.nutmeg;
  ok('timing quality peaks in the ideal band',
     PSK.timingQuality(s, 35) === 1 && PSK.timingQuality(s, 18) < .6 && PSK.timingQuality(s, 58) < .35);
  const chAt = d => { const { M, c } = scenario(d); return PSK.context(M && c, M, 'nutmeg', {}).chance; };
  ok('nutmeg chance: ideal range beats too-close and too-far',
     chAt(35) > chAt(17) + .08 && chAt(35) > chAt(58) + .08,
     [17, 35, 58].map(d => chAt(d).toFixed(2)).join('/'));
}
{
  const run = input => {
    const { M, c } = scenario(36);
    PSK.trySkill(M, c, 'sharpCut', { input, rng: () => 0 });
    runSkill(M, c, .5); return c;
  };
  ok('sharp cut exits to the stick side', run({ x: 1, y: -.2 }).vx > 90 && run({ x: -1, y: -.2 }).vx < -90);
  const { M, c } = scenario(36);
  PSK.trySkill(M, c, 'reverseElastico', { input: { x: 1, y: -.6 }, rng: () => 0 });
  ok('reverse elastico fakes to stick side first', c.vx > 40, 'vx=' + c.vx.toFixed(0));
  runSkill(M, c, .62);
  ok('...then exits the opposite way', c.vx < -40, 'vx=' + c.vx.toFixed(0));
}
{
  // nutmeg: ball travels through the defender's spot while carrier veers
  const { M, c, def } = scenario(36);
  PSK.trySkill(M, c, 'nutmeg', { input: { x: .3, y: -1 }, rng: () => 0 });
  let minBallDef = 1e9, carrierVeer = 0;
  const dt = 1 / 60;
  for (let t = 0; t < .66; t += dt) {
    M.t += dt; c.x += c.vx * dt; c.y += c.vy * dt;
    PSK.tick(M, dt);
    minBallDef = Math.min(minBallDef, Math.hypot(M.ball.x - def.x, M.ball.y - def.y));
    carrierVeer = Math.max(carrierVeer, Math.abs(c.x - 324));
  }
  ok('nutmeg ball passes through the defender, carrier runs round',
     minBallDef < 15 && carrierVeer > 16 && M.ball.own === c,
     `ballDef=${minBallDef.toFixed(1)} veer=${carrierVeer.toFixed(1)}`);
}
{
  const { M, c } = scenario(42);
  PSK.trySkill(M, c, 'heelOverHead', { input: { x: 0, y: -1 }, rng: () => 0 });
  let maxH = 0; const dt = 1 / 60;
  for (let t = 0; t < .82; t += dt) { M.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; PSK.tick(M, dt); maxH = Math.max(maxH, M.ball.h || 0); }
  ok('heel flick arcs the ball over head height and lands back', maxH > 22 && (M.ball.h || 0) === 0, 'maxH=' + maxH.toFixed(1));
}

/* ---------- probability factors + statistical balance ---------- */
{
  const base = { skill: 'doubleTouch', drib: 72, defQ: 70, defDist: 34, space: 110, margin: 200, stamina: 95, speed: 45 };
  const p0 = PSK.chance(base).p;
  ok('elite dribbler succeeds more than a weak one',
     PSK.chance({ ...base, drib: 92 }).p > p0 + .1 && PSK.chance({ ...base, drib: 52 }).p < p0 - .1);
  ok('strong defender, extra men, no space, tired legs all hurt',
     PSK.chance({ ...base, defQ: 90 }).p < p0 - .05 &&
     PSK.chance({ ...base, extraMen: 2 }).p < p0 - .07 &&
     PSK.chance({ ...base, space: 18 }).p < p0 - .1 &&
     PSK.chance({ ...base, stamina: 12 }).p < p0 - .08 &&
     PSK.chance({ ...base, margin: 30 }).p < p0 - .08 &&
     PSK.chance({ ...base, defenderSet: true }).p < p0 - .03);
  ok('chain boosts, sprinting hurts precise touches',
     PSK.chance({ ...base, chain: true }).p > p0 + .04 &&
     PSK.chance({ skill: 'nutmeg', drib: 72, defQ: 70, defDist: 35, space: 110, margin: 200, stamina: 95, speed: 95, sprinting: true }).p <
     PSK.chance({ skill: 'nutmeg', drib: 72, defQ: 70, defDist: 35, space: 110, margin: 200, stamina: 95, speed: 45 }).p);
  ok('chance bounded', PSK.chance({ ...base, drib: 99, defQ: 40, space: 400 }).p <= .94 &&
     PSK.chance({ ...base, drib: 30, defQ: 99, space: 0, extraMen: 3, stamina: 0, margin: 0 }).p >= .05);
}
{
  // full-simulation success rates per skill (seeded): ordered by difficulty,
  // none trivial, none hopeless, for a good-but-not-elite dribbler
  const rates = {};
  for (const s of PSK.SKILLS) {
    const rng = PSK.mulberry32(1234 + s.id.length * 77);
    let wins = 0; const N = 500;
    for (let i = 0; i < N; i++) {
      const { M, c } = scenario((s.range[1] + s.range[2]) / 2);
      c.at.drib = 76;
      PSK.trySkill(M, c, s.id, { input: { x: .35, y: -.9 }, rng });
      const ev = runSkill(M, c, s.dur + .02);
      if (ev[0] && (ev[0].quality === 'success' || ev[0].quality === 'perfect')) wins++;
    }
    rates[s.id] = wins / N;
  }
  console.log('  success rates:', Object.entries(rates).map(([k, v]) => `${k}=${v.toFixed(2)}`).join(' '));
  ok('easy skills land more than hard skills',
     rates.bodyDribble > rates.heelOverHead + .12 && rates.sharpCut > rates.reverseElastico + .08 &&
     rates.doubleTouch > rates.nutmeg + .05);
  ok('no skill is automatic or hopeless in its window',
     Object.values(rates).every(r => r > .45 && r < .90));
  // heavy pressure crushes the same move
  const rng = PSK.mulberry32(99); let wins = 0; const N = 400;
  for (let i = 0; i < N; i++) {
    const { M, c } = scenario(19);
    c.at.drib = 68; c.stamina = 30;
    M.P.push(mkP(1, 5, 'DF', 286, 566), mkP(1, 3, 'DF', 364, 560));
    PSK.trySkill(M, c, 'nutmeg', { input: { x: 0, y: -1 }, rng });
    const ev = runSkill(M, c, .66);
    if (ev[0] && (ev[0].quality === 'success' || ev[0].quality === 'perfect')) wins++;
  }
  ok('nutmeg into a crowd on tired legs mostly fails', wins / N < rates.nutmeg - .22,
     `crowd=${(wins / N).toFixed(2)} vs clean=${rates.nutmeg.toFixed(2)}`);
}

/* ---------- gestures + ui4 wiring ---------- */
{
  const g = (a, k, stick = { x: 0, y: 0 }, own = true) => PSK.gesture(a, k, stick, own);
  ok('skill tap stick directions pick moves',
     g('skill', 'tap', { x: 0, y: -.9 }).id === 'nutmeg' &&
     g('skill', 'tap', { x: 0, y: .9 }).id === 'dragSpin' &&
     g('skill', 'tap', { x: .9, y: 0 }).id === 'doubleTouch' &&
     g('skill', 'tap', { x: .8, y: -.8 }).id === 'reverseElastico' &&
     g('skill', 'tap', { x: .85, y: -.3 }).id === 'laCroqueta' &&
     g('skill', 'tap', { x: .8, y: .8 }).id === 'scoopTurn' &&
     g('skill', 'tap').id === 'context');
  ok('skill double/flicks pick moves, hold stays legacy rainbow',
     g('skill', 'double').id === 'doubleRoulette' &&
     g('skill', 'flickUp').id === 'heelOverHead' &&
     g('skill', 'flickDown').id === 'dragSpin' &&
     g('skill', 'flickLeft').id === 'sharpCut' && g('skill', 'flickRight').id === 'sharpCut' &&
     g('skill', 'hold') === null);
  ok('lob button second jobs are pro skills, tap stays lob pass',
     g('lob', 'hold').id === 'reverseElastico' && g('lob', 'double').id === 'doubleTouch' &&
     g('lob', 'flickDown').id === 'doubleTouch' && g('lob', 'tap') === null);
  ok('defending gestures untouched', g('skill', 'tap', { x: 0, y: -.9 }, false) === null &&
     g('skill', 'double', { x: 0, y: 0 }, false) === null && g('shoot', 'double') === null);
  const covered = new Set();
  for (const a of ['skill', 'lob']) for (const k of ['tap', 'double', 'hold', 'flickUp', 'flickDown', 'flickLeft', 'flickRight'])
    for (const stick of [{ x: 0, y: 0 }, { x: 0, y: -.9 }, { x: 0, y: .9 }, { x: .9, y: 0 }, { x: .8, y: -.8 }, { x: .85, y: -.3 }, { x: .8, y: .8 }, { x: .35, y: -.9 }, { x: .9, y: .25 }, { x: .42, y: 0 }]) {
      const r = g(a, k, stick); if (r && r.id !== 'context') covered.add(r.id);
    }
  ok('every pro skill reachable from existing buttons', PSK.SKILLS.every(s => covered.has(s.id)),
     [...covered].join(','));

  const ui = fs.readFileSync(new URL('../ui4.js', import.meta.url), 'utf8');
  ok('ui4 emits IN.proSkill for tap/hold/double/flick',
     (ui.match(/IN\.proSkill=/g) || []).length >= 4 && ui.includes("PSK.gesture('skill','tap'"));
  ok('ui4 keeps legacy behaviour without PSK (buttons never dead)',
     ui.includes('IN.sk1=true') && ui.includes("IN.skill2='roulette'") &&
     ui.includes('FLICK_LEGACY') && ui.includes("IN.skill2='rainbow'"));
  ok('ui4 flick labels name the new skills',
     ui.includes('كعب فوق الرأس') && ui.includes('سحب ولف') && ui.includes('قطع حاد'));
}

/* ---------- AI: press / cover / support ---------- */
function match11(ballPos, ownerTeam) {
  const FORM = [[.5, .95, 'GK'], [.16, .76, 'DF'], [.39, .81, 'DF'], [.61, .81, 'DF'], [.84, .76, 'DF'],
    [.25, .59, 'MF'], [.5, .62, 'MF'], [.75, .59, 'MF'], [.18, .34, 'FW'], [.5, .29, 'FW'], [.82, .34, 'FW']];
  const P = [];
  for (const t of [0, 1]) FORM.forEach((f, i) => P.push(mkP(t, i, f[2], t ? PW * (1 - f[0]) : PW * f[0], t ? PH * (1 - f[1]) : PH * f[1])));
  const ball = { x: ballPos.x, y: ballPos.y, vx: 0, vy: 0, h: 0, vh: 0, own: null, last: null, prev: null, pt: 0, recv: null };
  const owner = P.find(p => p.t === ownerTeam && p.i === 6);
  owner.x = ball.x; owner.y = ball.y; ball.own = owner; ball.last = owner;
  return { P, ball, ctrl: 4, t: 0, stats: {}, cfg: {} };
}
{
  const M = match11({ x: 560, y: 640 }, 1);           // opp carrier near touchline, back to goal
  const carrier = M.ball.own; carrier.fy = -1;        // facing away from our goal (team1 attacks +y)
  M.ball.x = carrier.x + 30;                          // heavy touch
  const trig = PSK.ai.pressTrigger(carrier, M, PW);
  ok('press trigger: touchline + back-to-goal + heavy touch = jump',
     trig.jump && trig.score > .6, JSON.stringify(trig));
  const M2 = match11({ x: 324, y: 500 }, 1);
  M2.ball.own.fy = 1; M2.ball.own.vy = 70; M2.ball.y = M2.ball.own.y + 14;
  ok('no press trigger vs a carrier running at us centrally',
     !PSK.ai.pressTrigger(M2.ball.own, M2, PW).jump);
}
{
  // rank 0 jockeys a slow carrier instead of diving in; presses on trigger
  const M = match11({ x: 324, y: 640 }, 1);
  const carrier = M.ball.own; carrier.vx = carrier.vy = 0; carrier.fy = 1;
  const near = M.P.filter(p => p.t === 0 && !p.gk).sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y))[0];
  near.x = carrier.x + 8; near.y = carrier.y + 30;    // goal-side, close
  const d = PSK.ai.decide(near, M);
  ok('nearest defender contains a static carrier (jockey, goal-side)',
     d && d.role === 'jockey' && d.ty > carrier.y && !d.sprint, JSON.stringify(d));
  carrier.x = 572; M.ball.x = 604;                    // touchline trap + heavy touch
  near.x = 540; near.y = 668;
  const d2 = PSK.ai.decide(near, M);
  ok('...but jumps to press on the trap trigger', d2 && d2.role === 'press', JSON.stringify(d2));
  // beaten defender recovers goal-side instead of chasing heels
  const M3 = match11({ x: 324, y: 700 }, 1);
  const c3 = M3.ball.own; c3.vy = 80;
  const beaten = M3.P.filter(p => p.t === 0 && !p.gk).sort((a, b) => Math.hypot(a.x - c3.x, a.y - c3.y) - Math.hypot(b.x - c3.x, b.y - c3.y))[0];
  beaten.x = c3.x - 20; beaten.y = c3.y - 70;         // wrong side
  const d3 = PSK.ai.decide(beaten, M3);
  ok('beaten defender recovers to a goal-side point', d3 && d3.role === 'recover' && d3.ty > c3.y + 20 && d3.sprint,
     JSON.stringify(d3));
}
{
  // rank 1 shadows the dangerous pass lane
  const M = match11({ x: 324, y: 560 }, 1);
  const carrier = M.ball.own;
  const recv = M.P.find(p => p.t === 1 && p.i === 9); recv.x = 420; recv.y = 760;
  const defs = M.P.filter(p => p.t === 0 && !p.gk)
    .sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y));
  defs[0].x = 310; defs[0].y = 592; defs[1].x = 250; defs[1].y = 640;
  const d = PSK.ai.decide(defs[1], M);
  const laneDist = (() => { // distance from target to carrier->receiver segment
    const dx = recv.x - carrier.x, dy = recv.y - carrier.y, L = dx * dx + dy * dy;
    const u = Math.max(0, Math.min(1, ((d.tx - carrier.x) * dx + (d.ty - carrier.y) * dy) / L));
    return Math.hypot(d.tx - (carrier.x + dx * u), d.ty - (carrier.y + dy * u));
  })();
  ok('second defender covers the pass lane to the free forward',
     d && d.role === 'cover-lane' && laneDist < 34, JSON.stringify({ d, laneDist: +laneDist.toFixed(1) }));
}
{
  // support: short option steps out of the shadow; FW channel run stays onside
  const M = match11({ x: 324, y: 560 }, 0);
  const carrier = M.ball.own;
  const mate = M.P.find(p => p.t === 0 && p.i === 5); mate.x = 240; mate.y = 600;
  const shadow = M.P.find(p => p.t === 1 && p.i === 6); shadow.x = 226; shadow.y = 594;
  const d = PSK.ai.decide(mate, M);
  ok('short support option moves to an angle, away from his marker',
     d && d.role === 'support-short' && Math.hypot(d.tx - shadow.x, d.ty - shadow.y) > 55, JSON.stringify(d));
  const fw = M.P.find(p => p.t === 0 && p.i === 9); fw.x = 330; fw.y = 470;
  const line = M.P.filter(p => p.t === 1).map(p => PH - p.y).sort((a, b) => b - a)[1];
  const dFw = PSK.ai.decide(fw, M);
  ok('forward runs the channel but stays onside-capped',
     dFw && dFw.role === 'run-channel' && (PH - dFw.ty) <= line + 27, JSON.stringify({ dFw, line }));
  const wide = M.P.find(p => p.t === 0 && p.i === 10); // far-side FW (bx .82), ball central-left
  carrier.x = 200; M.ball.x = 200;
  const dW = PSK.ai.decide(wide, M);
  ok('far-side wide man holds width for the switch', dW && dW.role === 'hold-width' && dW.tx > PW - 90,
     JSON.stringify(dW));
}
{
  // AI carrier skill choice is gated
  const { M, c } = scenario(36); c.t = 1; c.fy = 1; M.P[1].t = 0; M.P[1].y = 636;
  ok('AI carrier picks a pro skill in a good picture',
     !!PSK.ai.carrierSkill(c, M, { rng: () => 0, appetite: 1 }));
  c.stamina = 10;
  ok('tired AI carrier does not dribble', PSK.ai.carrierSkill(c, M, { rng: () => 0, appetite: 1 }) === null);
  c.stamina = 100; c.skCd = 1;
  ok('AI carrier respects shared cooldown', PSK.ai.carrierSkill(c, M, { rng: () => 0, appetite: 1 }) === null);
}

/* ---------- keeper ---------- */
{
  const M = match11({ x: 324, y: 500 }, 1);
  const gk = M.P.find(p => p.t === 0 && p.gk);
  const central = PSK.ai.gkSpot2(gk, M);
  ok('keeper central vs central ball', Math.abs(central.x - PW / 2) < 3, JSON.stringify(central));
  M.ball.x = 90; M.ball.y = 760; M.ball.own.x = 90; M.ball.own.y = 760;
  const wideSpot = PSK.ai.gkSpot2(gk, M);
  ok('keeper shifts to near post vs wide ball, stays in frame',
     wideSpot.x < PW / 2 - 8 && wideSpot.x >= (PW - 70) / 2 - 8, JSON.stringify(wideSpot));
  M.ball.x = 324; M.ball.y = 150; M.ball.own = M.P.find(p => p.t === 0 && p.i === 9);
  const sweep = PSK.ai.gkSpot2(gk, M);
  ok('keeper sweeps higher when play is far away', sweep.depth > central.depth + 14,
     `${sweep.depth} vs ${central.depth}`);
}
{
  // 1v1 decisions
  const mk = (touchGap, coverDist) => {
    const M = match11({ x: 324, y: 800 }, 1);
    const gk = M.P.find(p => p.t === 0 && p.gk); gk.x = 324; gk.y = 952;
    const carrier = M.ball.own; carrier.fy = 1;
    M.ball.x = carrier.x; M.ball.y = carrier.y + touchGap;
    M.P.filter(p => p.t === 0 && !p.gk).forEach((p, i) => { p.x = 80 + i * 20; p.y = 800 - coverDist; });
    return { M, gk, carrier };
  };
  let s = mk(34, 200);
  ok('keeper rushes a heavy touch in a 1v1', PSK.ai.gkDecide(s.gk, s.M).role === 'rush');
  s = mk(13, 200);
  ok('keeper sets instead of rushing a controlled ball', PSK.ai.gkDecide(s.gk, s.M).role === 'set');
  // claim a loose ball he reaches first
  const M = match11({ x: 330, y: 860 }, 1);
  const gk = M.P.find(p => p.t === 0 && p.gk); gk.x = 324; gk.y = 940;
  M.ball.own = null; M.ball.vx = 0; M.ball.vy = 40; M.ball.last = M.P.find(p => p.t === 1 && p.i === 9);
  M.P.filter(p => p.t === 1 && !p.gk).forEach(p => { p.x = 90; p.y = 300; });
  ok('keeper claims a loose ball he reaches first', PSK.ai.gkDecide(gk, M).role === 'claim');
}
{
  const M = match11({ x: 324, y: 500 }, 1);
  const gk = M.P.find(p => p.t === 0 && p.gk); gk.x = 324; gk.y = 960; gk.str = 78;
  const shot = (x, vx, vy, extra = {}) => Object.assign({ x, y: 800, vx, vy, h: 4, last: { t: 1 } }, extra);
  const central = PSK.ai.savePlan(gk, shot(324, 0, 430));
  const corner = PSK.ai.savePlan(gk, shot(330, 120, 430));
  ok('central shot saved more than corner shot', central.chance > corner.chance + .18,
     `${central.chance.toFixed(2)} vs ${corner.chance.toFixed(2)}`);
  ok('dive direction follows the shot', corner.dive === 1 && PSK.ai.savePlan(gk, shot(318, -120, 430)).dive === -1);
  gk.vx = 70;
  const moving = PSK.ai.savePlan(gk, shot(324, 0, 430));
  gk.vx = 0;
  ok('set keeper saves more than a moving one', central.chance > moving.chance + .06);
  ok('chip/finesse harder, chance bounded',
     PSK.ai.savePlan(gk, shot(324, 0, 430, { chip: true, h: 26 })).chance < central.chance &&
     PSK.ai.savePlan(gk, shot(324, 0, 200)).chance <= .93 &&
     PSK.ai.savePlan(gk, shot(360, 260, 900, { fin: true, h: 40 })).chance >= .05);
  // statistical: simulated save rates follow the plan
  const rng = PSK.mulberry32(7);
  const rate = plan => { let n = 0; for (let i = 0; i < 3000; i++) if (rng() < plan.chance) n++; return n / 3000; };
  ok('simulated save rates ordered central > corner', rate(central) > rate(corner) + .15);
  // parry wide and away; to the empty side when hunters wait
  const pv = PSK.ai.parry(gk, { x: 345, y: 940, vx: 60, vy: 420 }, M);
  ok('parry goes wide and away from goal', Math.abs(pv.vx) > Math.abs(pv.vy) && pv.vy < 0 && pv.vx > 0, JSON.stringify(pv));
  M.P.filter(p => p.t === 1 && !p.gk).forEach((p, i) => { p.x = 470 + i * 8; p.y = 880; });
  const pv2 = PSK.ai.parry(gk, { x: 345, y: 940, vx: 60, vy: 420 }, M);
  ok('parry avoids the rebound hunters side', pv2.vx < 0, JSON.stringify(pv2));
  // distribution
  const M2 = match11({ x: 324, y: 940 }, 0);
  const gk2 = M2.P.find(p => p.t === 0 && p.gk); M2.ball.own = gk2;
  M2.P.filter(p => p.t === 1 && !p.gk).forEach(p => { p.x = 120; p.y = 700; });
  const fw = M2.P.find(p => p.t === 0 && p.i === 9); fw.x = 430; fw.y = 420;
  ok('quick distribution to a free forward', PSK.ai.distribution(gk2, M2).type === 'quick');
  M2.P.filter(p => p.t === 1 && !p.gk).forEach((p, i) => { p.x = 400 + i * 14; p.y = 430; });
  const df = M2.P.find(p => p.t === 0 && p.i === 3); df.x = 430; df.y = 820;
  ok('safe distribution when the counter is marked', PSK.ai.distribution(gk2, M2).type === 'safe');
}

/* ---------- AI simulation: cover lane vs everyone-chases ---------- */
{
  function simulate(mode, secs) {
    const M = match11({ x: 300, y: 520 }, 1);
    const carrier = M.ball.own; carrier.fy = 1;
    const recv = M.P.find(p => p.t === 1 && p.i === 9); recv.x = 440; recv.y = 730;
    const defs = M.P.filter(p => p.t === 0 && !p.gk);
    const dt = 1 / 30;
    for (let t = 0; t < secs; t += dt) {
      M.t += dt;
      // carrier dribbles toward goal, weaving, slowing under close pressure
      const nearest = Math.min(...defs.map(d => Math.hypot(d.x - carrier.x, d.y - carrier.y)));
      const pace = nearest < 34 ? 34 : 56;
      carrier.vx = Math.sin(M.t * 1.7) * 22;
      carrier.vy = pace;
      carrier.x += carrier.vx * dt; carrier.y += carrier.vy * dt;
      M.ball.x = carrier.x; M.ball.y = carrier.y + 14;
      for (const d of defs) {
        let tx, ty, sprint;
        if (mode === 'psk') {
          const dec = PSK.ai.apply(d, M, { ctrl: -1 });
          if (dec && d.aiv) { d.vx = d.aiv.x * d.sp * (d.aiv.s ? 1.3 : 1); d.vy = d.aiv.y * d.sp * (d.aiv.s ? 1.3 : 1); }
          else { // base shape (what ai() does for the men PSK leaves alone): recover goal-side, shift to ball
            const hx = d.bx * PW + (carrier.x - PW / 2) * .25, hy = Math.max(d.by * PH, carrier.y + 90);
            const dx = hx - d.x, dy = hy - d.y, l = Math.hypot(dx, dy) || 1;
            const m = Math.min(1, l / 95); d.vx = dx / l * d.sp * m; d.vy = dy / l * d.sp * m;
          }
        } else { // baseline: nearest two chase the ball, rest stand
          const rank = defs.slice().sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y)).indexOf(d);
          if (rank < 2) {
            const dx = carrier.x - d.x, dy = carrier.y - d.y, l = Math.hypot(dx, dy) || 1;
            d.vx = dx / l * d.sp * 1.05; d.vy = dy / l * d.sp * 1.05;
          } else { d.vx = 0; d.vy = 0; }
        }
        d.x = Math.max(10, Math.min(PW - 10, d.x + d.vx * dt));
        d.y = Math.max(10, Math.min(PH - 10, d.y + d.vy * dt));
      }
    }
    // passing-lane clearance carrier -> receiver at the end
    const dx = recv.x - carrier.x, dy = recv.y - carrier.y, L = dx * dx + dy * dy || 1;
    let lane = 999;
    for (const d of defs) {
      const u = Math.max(.3, Math.min(1, ((d.x - carrier.x) * dx + (d.y - carrier.y) * dy) / L));
      lane = Math.min(lane, Math.hypot(d.x - (carrier.x + dx * u), d.y - (carrier.y + dy * u)));
    }
    const goalSide = defs.filter(d => d.y > carrier.y).length;
    return { carrierY: carrier.y, lane, goalSide, nan: M.P.some(p => !isFinite(p.x + p.y)) };
  }
  const psk = simulate('psk', 5), chase = simulate('chase', 5);
  console.log('  AI sim:', JSON.stringify({ psk, chase }));
  ok('AI sim: no NaN, carrier contained better than ball-chasing',
     !psk.nan && psk.carrierY < chase.carrierY + 30);
  ok('AI sim: cover keeps the killer pass lane tighter than chasing',
     psk.lane < chase.lane, `lane ${psk.lane.toFixed(0)} vs ${chase.lane.toFixed(0)}`);
  ok('AI sim: defenders stay goal-side in numbers', psk.goalSide >= 5, 'goalSide=' + psk.goalSide);
}

/* ---------- v16: la croqueta / scoop turn pictures ---------- */
{
  // scoop turn is THE move when the man is behind you; context finds it
  const { M, c, def } = scenario(36);
  def.x = 330; def.y = 632;                       // behind-right of carrier
  ok('context picks scoop turn vs a man behind', PSK.pickContextual(c, M, {}) === 'scoopTurn',
     PSK.pickContextual(c, M, {}));
  const r = PSK.trySkill(M, c, 'scoopTurn', { input: { x: -1, y: .4 }, rng: () => 0 });
  const ev = runSkill(M, c, .7);
  ok('scoop turn exits turned away from facing (not straight on)',
     r.ok && ev[0] && (ev[0].quality === 'success' || ev[0].quality === 'perfect') &&
     Math.abs(c.vx) > 70, JSON.stringify({ r, ev: ev[0], vx: +c.vx.toFixed(0), vy: +c.vy.toFixed(0) }));
}
{
  // la croqueta: ball crosses the body from one side to the other
  const { M, c } = scenario(32);
  PSK.trySkill(M, c, 'laCroqueta', { input: { x: 1, y: -.35 }, rng: () => 0 });
  let minSide = 1e9, maxSide = -1e9; const dt = 1 / 60;
  for (let t = 0; t < .52; t += dt) {
    M.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; PSK.tick(M, dt);
    const side = M.ball.x - c.x;                  // carrier faces -y: +x is his right
    minSide = Math.min(minSide, side); maxSide = Math.max(maxSide, side);
  }
  ok('la croqueta ball shifts across the body and exits right',
     minSide < -4 && maxSide > 8 && c.vx > 60 && M.ball.own === c,
     `side ${minSide.toFixed(1)}..${maxSide.toFixed(1)} vx=${c.vx.toFixed(0)}`);
  // contextual: with nutmeg cooling down, front-close picture -> la croqueta
  const s2 = scenario(34);
  PSK.state(s2.c).cdUntil.nutmeg = s2.M.t + 5;
  ok('context picks la croqueta front-close when nutmeg is cooling',
     PSK.pickContextual(s2.c, s2.M, {}) === 'laCroqueta', PSK.pickContextual(s2.c, s2.M, {}));
}

/* ---------- v16: defender reads repeats, lunging momentum, variety ---------- */
{
  const { M, c } = scenario(34);
  const ch1 = PSK.context(c, M, 'doubleTouch', {}).chance;
  PSK.trySkill(M, c, 'doubleTouch', { input: { x: 1, y: -.3 }, rng: () => 0 });
  runSkill(M, c, .6); M.t += 2; c.skCd = 0;
  c.x = 324; c.y = 600; c.vx = 0; c.vy = -46; c.fx = 0; c.fy = -1;   // same picture again
  M.P[1].x = 324; M.P[1].y = 566; M.P[1].vx = 0; M.P[1].vy = 0;
  const ctx2 = PSK.context(c, M, 'doubleTouch', {});
  ok('same move vs same man inside 20s is read (chance drops)',
     ctx2.read === 1 && ctx2.chance < ch1 - .04, `${ch1.toFixed(2)} -> ${ctx2.chance.toFixed(2)} read=${ctx2.read}`);
  const fresh = PSK.context(c, M, 'laCroqueta', {});
  ok('a different move is not read', fresh.read === 0);
  ok('contextual pick varies away from the read move',
     PSK.pickContextual(c, M, {}) !== 'doubleTouch', PSK.pickContextual(c, M, {}));
  // lunging defender (velocity toward carrier) is easier to beat
  const s3 = scenario(36); s3.def.vy = 88;        // charging at the carrier
  const s4 = scenario(36); s4.def.vy = -70;       // backing off
  ok('lunging defender helps the move, backing-off hurts',
     PSK.context(s3.c, s3.M, 'doubleTouch', {}).chance >
     PSK.context(s4.c, s4.M, 'doubleTouch', {}).chance + .05);
  ok('chance() read/closing factors are real',
     PSK.chance({ skill: 'nutmeg', defDist: 35, read: 2 }).p <
     PSK.chance({ skill: 'nutmeg', defDist: 35 }).p - .09 &&
     PSK.chance({ skill: 'nutmeg', defDist: 35, closing: 90 }).p >
     PSK.chance({ skill: 'nutmeg', defDist: 35 }).p + .03);
}

/* ---------- v16: second man arriving, interrupted, lastResult/stats ---------- */
{
  // roll sits between base chance and arrived-cut chance: outcome flips
  const probe = scenario(34);
  const baseCh = PSK.context(probe.c, probe.M, 'doubleTouch', {}).chance;
  const { M, c } = scenario(34);
  const helper = mkP(1, 5, 'DF', 324 + 120, 560); M.P.push(helper);
  PSK.trySkill(M, c, 'doubleTouch', { input: { x: 1, y: -.3 }, rng: queueRng([baseCh - .03, .99]) });
  helper.x = c.x + 26; helper.y = c.y - 10;       // arrives during the move
  const ev = runSkill(M, c, .6);
  ok('second man arriving during the move cuts effective chance and flips it',
     ev[0] && ev[0].arrived >= 1 && ev[0].effChance < ev[0].chance - .05 &&
     ev[0].quality === 'fail', JSON.stringify(ev[0]));
}
{
  const { M, c, def } = scenario(34);
  PSK.trySkill(M, c, 'nutmeg', { input: { x: 0, y: -1 }, rng: () => 0 });
  M.ball.own = def;                                // robbed mid-move
  const ev = runSkill(M, c, .7);
  ok('robbed mid-move: interrupted, no freeze, no burst',
     ev[0] && ev[0].quality === 'interrupted' && def.tcd === 0 &&
     PSK.state(c).lastResult.quality === 'interrupted', JSON.stringify(ev[0]));
}
{
  const { M, c } = scenario(35);
  c.stamina = 80;
  PSK.trySkill(M, c, 'nutmeg', { input: { x: 0, y: -1 }, rng: () => 0 }); // perfect window + low roll
  const stamAfterCost = c.stamina;
  const ev = runSkill(M, c, .7);
  const lr = PSK.state(c).lastResult;
  ok('perfect move: lastResult seq, stats counters, stamina flow refund',
     ev[0].quality === 'perfect' && lr && lr.seq === 1 && lr.skill === 'nutmeg' &&
     M.stats.skTry === 1 && M.stats.skWon === 1 && M.stats.skPerfect === 1 && M.stats.sk >= 1 &&
     c.stamina > stamAfterCost, JSON.stringify({ ev: ev[0], stats: M.stats }));
}

/* ---------- v16: AI double-team, overlap, keeper hold ---------- */
{
  const M = match11({ x: 566, y: 640 }, 1);
  const carrier = M.ball.own; carrier.fy = -1; M.ball.x = carrier.x + 30; // trap picture
  const defs = M.P.filter(p => p.t === 0 && !p.gk)
    .sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y));
  defs[0].x = 540; defs[0].y = 668; defs[1].x = 470; defs[1].y = 700;
  const d = PSK.ai.decide(defs[1], M);
  ok('second defender double-teams a trapped carrier', d && d.role === 'double-team', JSON.stringify(d));
}
{
  const M = match11({ x: 120, y: 560 }, 0);
  const carrier = M.ball.own;
  const wide = M.P.find(p => p.t === 0 && p.i === 8);   // left FW bx .18 -> make him MF wide
  wide.role = 'MF'; wide.x = 96; wide.y = 620;
  M.P.filter(p => p.t === 0 && !p.gk && p !== carrier && p !== wide)
    .forEach(p => { p.x = 420; p.y = 760; });            // wide is nearest support
  const d = PSK.ai.decide(wide, M);
  ok('same-side wide man overlaps outside and beyond the carrier',
     d && (d.role === 'overlap' || d.role === 'support-short') &&
     (d.role !== 'overlap' || (d.tx < carrier.x && d.ty < carrier.y - 60)), JSON.stringify(d));
  // force the overlap branch: wide not the single nearest support
  const mate = M.P.find(p => p.t === 0 && p.i === 5); mate.x = 165; mate.y = 580;
  const d2 = PSK.ai.decide(wide, M);
  ok('overlap fires when he is not the short option',
     d2 && d2.role === 'overlap' && d2.tx < carrier.x && d2.ty < carrier.y - 60, JSON.stringify(d2));
}
{
  const M = match11({ x: 324, y: 500 }, 1);
  const gk = M.P.find(p => p.t === 0 && p.gk); gk.x = 324; gk.y = 960; gk.str = 78;
  const soft = PSK.ai.savePlan(gk, { x: 324, y: 820, vx: 0, vy: 300, h: 2, last: { t: 1 } });
  const rocket = PSK.ai.savePlan(gk, { x: 340, y: 820, vx: 90, vy: 760, h: 30, last: { t: 1 } });
  ok('keeper holds soft central shots, parries rockets to the corner',
     soft.holdChance > .55 && rocket.holdChance < soft.holdChance - .3,
     `${soft.holdChance.toFixed(2)} vs ${rocket.holdChance.toFixed(2)}`);
}


/* ---------- v17: stepOver / elastico / ballRoll mechanics ---------- */
{
  const base = { defDist: 38, space: 120, margin: 160, stamina: 100, speed: 60 };
  for (const id of ['stepOver', 'elastico']) {
    const lunging = PSK.chance({ skill: id, ...base, closing: 90 }).p;
    const set = PSK.chance({ skill: id, ...base, defenderSet: true }).p;
    const plain = PSK.chance({ skill: 'doubleTouch', ...base, defenderSet: true }).p;
    const plainNoSet = PSK.chance({ skill: 'doubleTouch', ...base }).p;
    ok(`${id}: dummy sells vs lunging, not vs set defender`,
       lunging > set + .08 && (plainNoSet - plain) < (PSK.chance({ skill: id, ...base }).p - set),
       `lunging=${lunging.toFixed(2)} set=${set.toFixed(2)}`);
  }
  const crowded = id => PSK.chance({ skill: id, defDist: 30, extraMen: 2, space: 120, margin: 160, speed: 30 }).p;
  const open = id => PSK.chance({ skill: id, defDist: 30, extraMen: 0, space: 120, margin: 160, speed: 30 }).p;
  ok('ballRoll resists crowd pressure better than doubleTouch',
     (open('ballRoll') - crowded('ballRoll')) < (open('doubleTouch') - crowded('doubleTouch')) - .03,
     `roll drop=${(open('ballRoll') - crowded('ballRoll')).toFixed(3)} dt drop=${(open('doubleTouch') - crowded('doubleTouch')).toFixed(3)}`);
  ok('ballRoll works tight (too-close penalty halved)',
     PSK.chance({ skill: 'ballRoll', defDist: 6, speed: 30 }).factors.tooClose >
     PSK.chance({ skill: 'doubleTouch', defDist: 6, speed: 30 }).factors.tooClose);
  {
    const { M, c } = scenario(40);
    const r = PSK.trySkill(M, c, 'stepOver', { input: { x: 1, y: -.4 }, rng: () => 0 });
    const ev = runSkill(M, c, .62);
    ok('stepOver: dummy right, burst exits left past the man',
       r.ok && ev[0] && ev[0].beat >= 1 && c.vx < -60 && c.vy < -80,
       JSON.stringify({ ev: ev[0], vx: +c.vx.toFixed(0), vy: +c.vy.toFixed(0) }));
  }
  {
    const { M, c } = scenario(36);
    PSK.trySkill(M, c, 'elastico', { input: { x: 1, y: -.5 }, rng: () => 0 });
    let minSide = 1e9, maxSide = -1e9; const dt = 1 / 60;
    for (let t = 0; t < .56; t += dt) {
      M.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; PSK.tick(M, dt);
      const side = M.ball.x - c.x;
      minSide = Math.min(minSide, side); maxSide = Math.max(maxSide, side);
    }
    ok('elastico ball fakes inside then snaps outside',
       minSide < -4 && maxSide > 8 && M.ball.own === c,
       `side ${minSide.toFixed(1)}..${maxSide.toFixed(1)}`);
  }
  {
    const probe = scenario(30);
    const baseCh = PSK.context(probe.c, probe.M, 'ballRoll', {}).chance;
    const { M, c } = scenario(30);
    const helper = mkP(1, 5, 'DF', 324 + 130, 560); M.P.push(helper);
    PSK.trySkill(M, c, 'ballRoll', { input: { x: 1, y: 0 }, rng: queueRng([baseCh - .05, .99]) });
    helper.x = c.x + 24; helper.y = c.y - 8;
    const ev = runSkill(M, c, .54);
    ok('ballRoll survives the arriving second man (halved cut)',
       ev[0] && ev[0].arrived === 1 && (ev[0].quality === 'success' || ev[0].quality === 'perfect'),
       JSON.stringify(ev[0]));
  }
  {
    const { M, c } = scenario(34);
    M.P.push(mkP(1, 5, 'DF', 372, 584));
    ok('context picks ballRoll escape under double pressure',
       PSK.pickContextual(c, M, {}) === 'ballRoll', PSK.pickContextual(c, M, {}));
  }
  {
    const { M, c } = scenario(44);
    c.vy = -92;
    PSK.state(c).cdUntil = { nutmeg: 99, laCroqueta: 99, doubleTouch: 99, dragSpin: 99, sharpCut: 99, heelOverHead: 99, bodyDribble: 99 };
    const pick = PSK.pickContextual(c, M, {});
    ok('context picks a fake skill at pace vs front man',
       pick === 'stepOver' || pick === 'elastico', pick);
  }
  const g = (stick) => PSK.gesture('skill', 'tap', stick, true);
  ok('new gesture stick variants map to new skills',
     g({ x: .35, y: -.9 }).id === 'elastico' &&
     g({ x: .9, y: .25 }).id === 'stepOver' &&
     g({ x: .42, y: 0 }).id === 'ballRoll' &&
     g({ x: 0, y: -.9 }).id === 'nutmeg' && g({ x: .9, y: 0 }).id === 'doubleTouch');
}


console.log(fails ? `\n${fails} FAILURES (pro-skills)` : '\nALL PASS (pro-skills)');
process.exit(fails ? 1 : 0);
