/* ============================================================================
   pro-skills.js — EL6 AAA v16: pro dribbling skills + smarter AI + keeper brain
   ----------------------------------------------------------------------------
   Pure-logic module (no DOM, no rendering). Works in the browser as
   window.PSK and in Node via module.exports, so tests/pro-skills.test.mjs
   simulates the exact code the game runs.

   SKILLS (all new, on top of the legacy skillMove set):
     dragSpin       سحب ولف            drag back, spin off the defender
     heelOverHead   كعب فوق الرأس      heel flick over the defender's head
     bodyDribble    مراوغة بالجسم      shoulder drop / body shield turn
     sharpCut       تغيير اتجاه حاد     hard chop across the defender
     doubleTouch    لمسة مزدوجة        inside-outside double touch
     doubleRoulette روليت مزدوج        two chained 360s
     reverseElastico إلاستيكو عكسي     fake outside, snap back inside
     nutmeg         بين القدمين        ball through the legs, run round
     laCroqueta     لا كروكيتا         foot-to-foot shift across the body, burst out
     scoopTurn      سكوب تيرن          sole-drag turn away from a man behind/side
     stepOver       ستيب أوفر          fake step round the ball, exit the other side
     elastico       إلاستيكو           fake inside, snap outside (mirror of reverse)
     ballRoll       دحرجة بالباطن      sole roll sideways: escape under pressure

   Fake skills (stepOver/elastico) sell a dummy: a lunging defender bites
   harder (closing bonus), a set/jockeying one barely moves (extra penalty).
   ballRoll is the pressure escape: extra men and a too-close man hurt it
   far less, and a second man arriving mid-move cuts it half as much.
   All three are reached in-game with NO new hook: pickContextual() (plain
   skill tap / AI carrier) picks them for their pictures, and gesture()
   maps stick variants to them for any button layer that asks.

   v16 depth: the defender READS a repeated move (same skill vs same man
   inside 20s loses chance, contextual/AI picks vary instead), a lunging
   defender's momentum helps you, a second man ARRIVING during the move
   cuts the effective chance at resolution, losing the ball mid-move
   cancels it (no free freeze), perfect moves refund a little stamina,
   chains burst faster. Every resolution lands in p._psk.lastResult
   {seq,skill,quality,beat,...} so match-events.js can log it by polling
   — no extra index.html hook needed for skill stats.

   Every skill is a real mechanic, not a button skin:
     - timing window: the defender must be inside the skill's ideal range
       when you trigger it (too early = whiff, too late = likely robbed);
     - direction: the stick (world CI) picks the exit side/lane;
     - success chance from dribbling rating, defender quality, pressure
       (extra men), exit-lane space, touchline margin, stamina, speed and
       chain state — see PSK.chance();
     - per-skill cooldown + a shared cooldown (legacy p.skCd) anti-spam;
     - stamina cost, heavier when chained;
     - failure is real: stumble (ball kept, defender free to challenge) or a
       heavy touch (ball loose for whoever reacts first);
     - animation reuses the existing hooks only: p.skty / p.skT / p.skDur /
       p.sd / p.skBallH (g3d Skill clip, spin for skty 1, sway 9, hop 7,
       lean 10), p.kk/p.kd kick clip, q.hit stumble clip. Nothing in g3d.js
       or index.html needs to change for the animation to play;
     - ball path during the move is driven by PSK.tick() (nutmeg ball goes
       straight through the legs while the carrier veers round, heel flick
       arcs over, roulette ball circles the body, ...).

   COORDINATOR HOOKS (index.html — exact snippets in the handoff report):
     1. <script src="pro-skills.js?v=..."></script> before ui4.js.
     2. In liveStep0 action block: consume IN.proSkill -> PSK.trySkill(...).
     3. After the ball-follow/tackle block in liveStep0: PSK.tick(LM,dt,hooks).
     4. In the tactical ai wrapper: PSK.ai.apply(p,LM) after _el6BaseAI(p).
     5. Optional: PSK.ai.carrierSkill / PSK.ai.savePlan / gk distribution.
   Without the hooks the module is inert; ui4.js only emits IN.proSkill when
   window.PSK exists, otherwise every button keeps its legacy behaviour.
   ============================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PSK = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const len = (x, y) => Math.hypot(x, y);
  function norm(x, y) { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; }
  function rot(v, deg) {
    const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
  }
  /* deterministic rng for tests / replays */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------ *
   * Skill catalogue. Units match index.html (pitch 760x1140, goal 82u, speeds u/s).
   * range: [tooClose, idealLo, idealHi, whiffBeyond] defender distance.
   * cone: minimum dot(facing, toDefender) for the defender to be "in" the
   * move. resolveAt: fraction of dur when success/failure is decided and
   * the exit burst fires. skty: existing g3d/index animation type.
   * ------------------------------------------------------------------ */
  const SKILLS = [
    { id: 'dragSpin', ar: 'سحب ولف', en: 'Drag & Spin', diff: .45, dur: .68, cd: 1.6, cost: 3.2,
      range: [14, 26, 48, 74], cone: .05, exit: 168, resolveAt: .55, skty: 1, ballH: 0, kk: 0,
      exitDeg: 58, needsSpeed: 0, precise: 0 },
    { id: 'heelOverHead', ar: 'كعب فوق الرأس', en: 'Heel Flick Over', diff: .72, dur: .78, cd: 2.2, cost: 4.2,
      range: [18, 30, 56, 82], cone: .25, exit: 184, resolveAt: .5, skty: 7, ballH: 30, kk: 1,
      exitDeg: 8, needsSpeed: 1, precise: 0 },
    { id: 'bodyDribble', ar: 'مراوغة بالجسم', en: 'Body Dribble', diff: .30, dur: .50, cd: 1.15, cost: 2.2,
      range: [12, 20, 44, 66], cone: -.15, exit: 158, resolveAt: .5, skty: 2, ballH: 0, kk: 0,
      exitDeg: 72, needsSpeed: -1, precise: 0 },
    { id: 'sharpCut', ar: 'تغيير اتجاه حاد', en: 'Sharp Cut', diff: .38, dur: .46, cd: 1.25, cost: 2.8,
      range: [14, 24, 52, 78], cone: .0, exit: 188, resolveAt: .45, skty: 10, ballH: 0, kk: 0,
      exitDeg: 86, needsSpeed: 1, precise: 0 },
    { id: 'doubleTouch', ar: 'لمسة مزدوجة', en: 'Double Touch', diff: .42, dur: .52, cd: 1.35, cost: 2.6,
      range: [12, 22, 46, 70], cone: .1, exit: 172, resolveAt: .5, skty: 9, ballH: 0, kk: 0,
      exitDeg: 52, needsSpeed: 0, precise: 1 },
    { id: 'doubleRoulette', ar: 'روليت مزدوج', en: 'Double Roulette', diff: .62, dur: .95, cd: 2.4, cost: 5.0,
      range: [16, 28, 58, 86], cone: .0, exit: 162, resolveAt: .62, skty: 1, ballH: 0, kk: 0,
      exitDeg: 36, needsSpeed: 0, precise: 0 },
    { id: 'reverseElastico', ar: 'إلاستيكو عكسي', en: 'Reverse Elastico', diff: .68, dur: .58, cd: 1.9, cost: 3.6,
      range: [14, 24, 48, 72], cone: .2, exit: 186, resolveAt: .52, skty: 9, ballH: 0, kk: 0,
      exitDeg: -48, needsSpeed: 0, precise: 1 },
    { id: 'nutmeg', ar: 'بين القدمين', en: 'Nutmeg', diff: .66, dur: .62, cd: 2.0, cost: 3.4,
      range: [16, 26, 44, 62], cone: .55, exit: 198, resolveAt: .48, skty: 0, ballH: 0, kk: 2,
      exitDeg: 40, needsSpeed: 0, precise: 1 },
    { id: 'laCroqueta', ar: 'لا كروكيتا', en: 'La Croqueta', diff: .52, dur: .50, cd: 1.7, cost: 3.0,
      range: [12, 20, 42, 64], cone: .25, exit: 192, resolveAt: .5, skty: 9, ballH: 0, kk: 0,
      exitDeg: 64, needsSpeed: 0, precise: 1 },
    { id: 'scoopTurn', ar: 'سكوب تيرن', en: 'Scoop Turn', diff: .40, dur: .62, cd: 1.8, cost: 3.0,
      range: [10, 18, 40, 62], cone: -.55, exit: 166, resolveAt: .58, skty: 1, ballH: 0, kk: 0,
      exitDeg: 118, needsSpeed: -1, precise: 0 },
    { id: 'stepOver', ar: 'ستيب أوفر', en: 'Step Over', diff: .48, dur: .56, cd: 1.5, cost: 3.0,
      range: [16, 28, 54, 80], cone: .2, exit: 190, resolveAt: .55, skty: 9, ballH: 0, kk: 0,
      exitDeg: 46, needsSpeed: 1, precise: 0, fake: 1, dummy: 1 },
    { id: 'elastico', ar: 'إلاستيكو', en: 'Elastico', diff: .64, dur: .54, cd: 1.8, cost: 3.5,
      range: [14, 24, 48, 72], cone: .25, exit: 192, resolveAt: .52, skty: 9, ballH: 0, kk: 0,
      exitDeg: 50, needsSpeed: 0, precise: 1, fake: 1 },
    { id: 'ballRoll', ar: 'دحرجة بالباطن', en: 'Sole Roll', diff: .34, dur: .48, cd: 1.2, cost: 2.4,
      range: [10, 18, 42, 64], cone: -.2, exit: 172, resolveAt: .5, skty: 2, ballH: 0, kk: 0,
      exitDeg: 78, needsSpeed: -1, precise: 0, shield: 1 },
  ];
  const BY_ID = {};
  SKILLS.forEach(s => { BY_ID[s.id] = s; });

  function rating(p, kind) {
    if (!p) return 65;
    if (p.at) {
      const v = kind === 'def' ? p.at.def : (p.at.drib != null ? p.at.drib : p.at.pass);
      if (v != null) return v;
    }
    return p.str != null ? p.str : 65;
  }

  /* timing quality 0..1 from defender distance vs the skill's ideal band */
  function timingQuality(skill, defDist) {
    const [close, lo, hi, far] = skill.range;
    if (defDist == null || !isFinite(defDist)) return 0;
    if (defDist >= lo && defDist <= hi) return 1;
    if (defDist < lo) return clamp((defDist - close) / Math.max(1, lo - close), 0, 1) * .85;
    return clamp(1 - (defDist - hi) / Math.max(1, far - hi), 0, 1) * .8;
  }

  /* ------------------------------------------------------------------ *
   * Success probability. Pure: same inputs -> same number, so balance is
   * testable statistically. All factors are returned for UI/debug.
   * ------------------------------------------------------------------ */
  function chance(o) {
    o = o || {};
    const s = typeof o.skill === 'string' ? BY_ID[o.skill] : o.skill;
    if (!s) return { p: 0, factors: {} };
    /* v10: NaN inputs (corrupt attrs) made p NaN and every move auto-fail */
    const fin = (v, d) => (typeof v === 'number' && Number.isFinite(v)) ? v : d;
    o = Object.assign({}, o, { drib: fin(o.drib, undefined), defQ: fin(o.defQ, undefined),
      timing: fin(o.timing, undefined), space: fin(o.space, undefined), margin: fin(o.margin, undefined),
      stamina: fin(o.stamina, undefined), speed: fin(o.speed, undefined), extraMen: fin(o.extraMen, 0),
      read: fin(o.read, 0), closing: fin(o.closing, undefined), defDist: fin(o.defDist, undefined) });
    const drib = o.drib != null ? o.drib : 70;
    const defQ = o.defQ != null ? o.defQ : 70;
    const timing = o.timing != null ? o.timing : timingQuality(s, o.defDist);
    const space = o.space != null ? o.space : 90;          // exit-lane clearance (u)
    const margin = o.margin != null ? o.margin : 160;      // room to touchline along exit
    const stamina = o.stamina != null ? o.stamina : 100;
    const speed = o.speed != null ? o.speed : 40;
    const extraMen = o.extraMen || 0;                      // other opps within 68u
    const f = {};
    f.base = .80 - s.diff * .50;
    f.rating = (drib - 70) * .006 - (defQ - 70) * .0045;
    f.timing = (timing - .55) * .18;                       // perfect window +, late/early -
    if (o.defDist != null && o.defDist < s.range[0]) f.tooClose = s.shield ? -.07 : -.16; else f.tooClose = 0;
    f.space = clamp((space - 48) / 300, -.17, .055);
    f.margin = margin < 46 ? -.13 : margin < 84 ? -.05 : 0;
    f.pressure = -Math.min(3, extraMen) * .05 * (s.shield ? .45 : 1);  // sole roll escapes a crowd
    f.stamina = stamina < 18 ? -.13 : stamina < 38 ? -.06 : 0;
    f.speed = 0;
    if (s.needsSpeed > 0) f.speed = speed > 52 ? .045 : speed < 22 ? -.07 : 0;
    if (s.needsSpeed < 0) f.speed = speed < 42 ? .04 : speed > 86 ? -.05 : 0;
    if (s.precise && o.sprinting) f.speed -= .04;          // precise touches at full sprint
    f.chain = o.chain ? .07 : 0;
    f.defenderSet = o.defenderSet ? -.05 : 0;              // jockeying, goal-side, balanced
    f.read = -Math.min(2, o.read || 0) * .06;              // he has seen this move before
    f.closing = 0;                                         // lunging man's momentum is yours
    if (o.closing != null) f.closing = o.closing > 72 ? .05 : o.closing > 44 ? .025 : o.closing < -46 ? -.03 : 0;
    f.fake = 0;                                            // dummy-selling skills
    if (s.fake) {
      if (o.defenderSet) f.fake -= .05;                    // jockeying man doesn't bite
      if (o.closing != null) f.fake += o.closing > 44 ? .04 : o.closing < -46 ? -.02 : 0;
    }
    let p = 0; for (const k in f) p += f[k];
    return { p: clamp(p, .05, .94), factors: f, timing };
  }

  /* per-player skill state, kept on the player object like skCd/skT */
  function state(p) {
    if (!p._psk) p._psk = { cdUntil: {}, active: null, chain: 0, chainUntil: -9, last: null, tries: 0, beats: 0, history: [], lastResult: null, seq: 0 };
    return p._psk;
  }

  /* defenders relevant to a move, nearest first (keeper excluded: skills are
     for outfielders; beating the keeper is the shot/chip's job) */
  function defenders(p, M) {
    return M.P.filter(q => q.t !== p.t && !q.gk && !q.park)
      .map(q => ({ q, d: dist(q, p), dot: ((q.x - p.x) * (p.fx || 0) + (q.y - p.y) * (p.fy == null ? -1 : p.fy)) / Math.max(1, dist(q, p)) }))
      .sort((a, b) => a.d - b.d);
  }

  /* exit direction + side for a skill, honouring the stick when given */
  function exitPlan(p, s, input, defs, PW) {
    const fx = p.fx || 0, fy = p.fy == null ? -1 : p.fy;
    const fwd = { x: fx, y: fy }, right = { x: -fy, y: fx };
    let sd = 1;
    const near = defs[0];
    if (near) { // default: exit away from the defender's lateral position
      const lat = (near.q.x - p.x) * right.x + (near.q.y - p.y) * right.y;
      sd = lat > 4 ? -1 : 1;
    }
    if (p.x < 74) sd = Math.abs(sd) * (right.x >= 0 ? 1 : -1) || sd;      // don't exit into touchline
    if (PW && p.x > PW - 74) sd = right.x >= 0 ? -1 : 1;
    /* dummy skills (stepOver): sd is the DUMMY side (toward the defender
       by default, so the real exit goes away from him); exit snaps to -sd.
       elastico keeps sd as the exit side and fakes to -sd instead. */
    if (s.dummy && near) {
      const lat = (near.q.x - p.x) * right.x + (near.q.y - p.y) * right.y;
      if (Math.abs(lat) > 4) sd = lat > 0 ? 1 : -1;
    }
    let dir = rot(fwd, s.exitDeg * (s.dummy ? -sd : sd));
    const il = input ? len(input.x || 0, input.y || 0) : 0;
    if (il > .35) {
      const iv = norm(input.x, input.y);
      const sideDot = iv.x * right.x + iv.y * right.y;
      if (Math.abs(sideDot) > .3) sd = sideDot > 0 ? 1 : -1;
      if (s.id === 'sharpCut' || s.id === 'doubleTouch' || s.id === 'heelOverHead' || s.id === 'laCroqueta') {
        dir = norm(dir.x * .35 + iv.x * .85, dir.y * .35 + iv.y * .85);
      } else if (s.id === 'reverseElastico') {
        sd = sideDot > 0 ? 1 : -1;                 // stick side = the fake
        dir = rot(fwd, s.exitDeg * sd);            // exit snaps back the other way
      } else if (s.dummy) {
        sd = sideDot > 0 ? 1 : -1;                 // stick side = the dummy
        dir = rot(fwd, s.exitDeg * -sd);           // exit the other side
      } else if (s.id === 'ballRoll') {
        dir = rot(fwd, s.exitDeg * sd);            // roll out to the stick side
      } else if (s.id !== 'nutmeg') {
        dir = norm(dir.x * .6 + iv.x * .55, dir.y * .6 + iv.y * .55);
      } else {
        dir = rot(fwd, s.exitDeg * sd);            // nutmeg: carrier runs round the chosen side
      }
    }
    return { dir: norm(dir.x, dir.y), sd, fwd, right };
  }

  /* full context for a would-be skill: defender, timing, space, chance */
  function context(p, M, id, opts) {
    opts = opts || {};
    const s = BY_ID[id]; if (!s || !p || !M) return null;
    const PW = opts.PW || 760, PH = opts.PH || 1140;
    const defs = defenders(p, M);
    /* scoop turn works vs a man on ANY side (behind is its best picture,
       dead ahead is a drag-back turn away): no cone test for it */
    const inCone = s.id === 'scoopTurn' ? defs
                                        : defs.filter(d => d.dot >= s.cone - .25);
    const near = inCone[0] || defs[0] || null;
    const plan = exitPlan(p, s, opts.input, defs, PW);
    const ex = p.x + plan.dir.x * 74, ey = p.y + plan.dir.y * 74;
    let space = 999;
    for (const d of defs) {
      const w = near && d.q === near.q ? .45 : 1;  // the man being beaten counts less
      space = Math.min(space, Math.hypot(d.q.x - ex, d.q.y - ey) / w);
    }
    const margin = Math.min(ex, PW - ex, ey + 60, PH + 60 - ey);
    const extraMen = defs.filter(d => d.d < 68 && (!near || d.q !== near.q)).length;
    const defSpeed = near ? len(near.q.vx || 0, near.q.vy || 0) : 0;
    const defenderSet = !!(near && near.d < 46 && defSpeed < 34 && near.dot > .3);
    const st = state(p), now = opts.now != null ? opts.now : (M.t || 0);
    /* has this defender seen this exact move from me recently? */
    const defKey = near ? near.q.t + ':' + near.q.i : '';
    const read = near ? Math.min(2, (st.history || []).filter(h => h.id === id && h.defKey === defKey && now - h.t < 20).length) : 0;
    /* defender velocity toward the carrier: lunging in = easy to wrong-foot */
    const closing = near && near.d > 1
      ? -(((near.q.vx || 0) * (near.q.x - p.x) + (near.q.vy || 0) * (near.q.y - p.y)) / near.d) : 0;
    const ch = chance({
      skill: s, drib: rating(p, 'drib'), defQ: near ? rating(near.q, 'def') : 70,
      defDist: near ? near.d : 999, space, margin, extraMen, defenderSet,
      stamina: p.stamina != null ? p.stamina : 100,
      speed: len(p.vx || 0, p.vy || 0), sprinting: !!opts.sprinting,
      chain: now < st.chainUntil, read, closing,
    });
    const whiff = !near || near.d > s.range[3] ||
      (s.id !== 'scoopTurn' && near.dot < s.cone - .25);
    return { skill: s, near, defs, plan, space, margin, extraMen, whiff, read, closing,
             timing: ch.timing, chance: ch.p, factors: ch.factors, PW, PH };
  }

  /* contextual pick for a plain skill tap: the right move for the picture */
  function pickContextual(p, M, opts) {
    opts = opts || {};
    const defs = defenders(p, M), near = defs[0];
    if (!near || near.d > 86) return null;               // nobody to beat: legacy flourish
    const speed = len(p.vx || 0, p.vy || 0), st = state(p), now = opts.now != null ? opts.now : (M.t || 0);
    const ready = id => !(st.cdUntil[id] > now);
    const cands = [];
    const defKey = near.q.t + ':' + near.q.i;
    const add = (id, score) => {
      if (!ready(id)) return;
      /* variety: a move he just read drops down the list */
      const seen = (st.history || []).some(h => h.id === id && h.defKey === defKey && now - h.t < 20);
      cands.push([id, score - (seen ? 1.25 : 0)]);
    };
    if (near.dot > .6 && near.d >= 24 && near.d <= 46) add('nutmeg', 3.2);
    if (near.d < 44 && near.dot < .15 && speed < 54) add('scoopTurn', 3.1);   // man behind/side: turn away
    if (near.d < 40 && speed < 46) add('bodyDribble', 3.0);
    if (near.dot > .3 && near.d >= 19 && near.d <= 44) add('laCroqueta', 2.9);
    if (near.d >= 22 && near.d <= 50) add('doubleTouch', 2.6);
    if (speed > 58 && near.d >= 26) add('sharpCut', 2.8);
    if (near.dot > .35 && near.d >= 28 && near.d <= 54) add('dragSpin', 2.4);
    if (near.dot > .5 && near.d >= 32 && (p.stamina == null || p.stamina > 42)) add('heelOverHead', 1.6);
    /* pressure escape: a second man close or pinned to the touchline —
       sole-roll out sideways instead of running into the trap */
    const extraNear = defs.filter(d => d.d < 68 && d.q !== near.q).length;
    const pinned = Math.abs(p.x - (opts.PW || 760) / 2) > (opts.PW || 760) * .36;
    if (near.d < 44 && (extraNear >= 1 || pinned)) add('ballRoll', extraNear >= 1 ? 3.3 : 3.05);
    if (near.dot > .35 && near.d >= 28 && near.d <= 54 && speed > 40) add('stepOver', 2.75);
    if (near.dot > .3 && near.d >= 22 && near.d <= 46 && rating(p, 'drib') >= 76) add('elastico', 2.7);
    if (now < st.chainUntil) add('doubleRoulette', 3.4); // v8: chained tap can pick it (was double-tap only, unannounced)
    if (!cands.length) return null;
    cands.sort((a, b) => b[1] - a[1]);
    return cands[0][0];
  }

  /* ------------------------------------------------------------------ *
   * Start a skill. Returns a result object; never throws on bad input.
   * opts: {input:{x,y} world stick, sprinting, rng, now, PW, PH, hooks}
   * ------------------------------------------------------------------ */
  function trySkill(M, p, id, opts) {
    opts = opts || {};
    const B = M && M.ball, now = opts.now != null ? opts.now : (M && M.t) || 0;
    if (!M || !p || !B) return { ok: false, reason: 'no-match' };
    if (B.own !== p) return { ok: false, reason: 'no-ball' };
    if (p.gk || p.park) return { ok: false, reason: 'cannot' };
    if (id === 'context' || id == null) {
      id = pickContextual(p, M, opts);
      if (!id) return { ok: false, reason: 'no-context' };   // coordinator falls back to legacy
    }
    const s = BY_ID[id];
    if (!s) return { ok: false, reason: 'unknown-skill' };
    const st = state(p);
    if (st.active) return { ok: false, reason: 'busy', skill: id };
    if (st.cdUntil[id] > now) return { ok: false, reason: 'cooldown', skill: id, readyIn: +(st.cdUntil[id] - now).toFixed(2) };
    const chaining = now < st.chainUntil;
    if ((p.skCd || 0) > 0 && !chaining) return { ok: false, reason: 'shared-cooldown', skill: id, readyIn: +p.skCd.toFixed(2) };

    const ctx = context(p, M, id, opts);
    const rng = opts.rng || Math.random;
    const roll = rng();
    const cost = s.cost * (1 + (chaining ? Math.min(3, st.chain) * .15 : 0));
    if (p.stamina != null) p.stamina = Math.max(0, p.stamina - cost);
    st.cdUntil[id] = now + s.cd;
    p.skCd = Math.max(p.skCd || 0, Math.min(s.cd * .5, .85));
    st.tries++; st.last = id;
    if (!chaining) st.chain = 0;
    if (!ctx.whiff) {
      st.history = (st.history || []).filter(h => now - h.t < 30);
      st.history.push({ id, defKey: ctx.near ? ctx.near.q.t + ':' + ctx.near.q.i : '', t: now });
      if (st.history.length > 14) st.history.splice(0, st.history.length - 14);
      if ((p.user || p.t === 0) && M.stats) M.stats.skTry = (M.stats.skTry || 0) + 1;
    }

    const { plan } = ctx, fwd = plan.fwd, right = plan.right, sd = plan.sd;
    /* entry move: the first touch of the skill, before resolution */
    const cur = len(p.vx || 0, p.vy || 0);
    if (id === 'dragSpin') { p.vx = -fwd.x * 62 + right.x * sd * 30; p.vy = -fwd.y * 62 + right.y * sd * 30; }
    else if (id === 'doubleRoulette') { p.vx *= .45; p.vy *= .45; }
    else if (id === 'bodyDribble') { p.vx = p.vx * .35 + right.x * -sd * 54; p.vy = p.vy * .35 + right.y * -sd * 54; } // fake to one side
    else if (id === 'reverseElastico') { p.vx = fwd.x * 66 + right.x * sd * 84; p.vy = fwd.y * 66 + right.y * sd * 84; } // fake outside
    else if (id === 'nutmeg') { p.vx = plan.dir.x * 92; p.vy = plan.dir.y * 92; }                                     // start round him
    else if (id === 'heelOverHead') { p.vx = fwd.x * Math.max(cur, 84); p.vy = fwd.y * Math.max(cur, 84); }
    else if (id === 'doubleTouch') { p.vx = p.vx * .5 + right.x * sd * 66; p.vy = p.vy * .5 + right.y * sd * 66; }
    else if (id === 'laCroqueta') { p.vx = fwd.x * 34 + right.x * -sd * 52; p.vy = fwd.y * 34 + right.y * -sd * 52; } // first shift across
    else if (id === 'scoopTurn') { p.vx = p.vx * .3 + right.x * sd * 44 - fwd.x * 16; p.vy = p.vy * .3 + right.y * sd * 44 - fwd.y * 16; } // sole drag, plant & turn
    else if (id === 'sharpCut') { p.vx *= .72; p.vy *= .72; }
    else if (id === 'stepOver') { p.vx = fwd.x * 56 + right.x * sd * 72; p.vy = fwd.y * 56 + right.y * sd * 72; }   // dummy step to sd
    else if (id === 'elastico') { p.vx = fwd.x * 64 + right.x * -sd * 80; p.vy = fwd.y * 64 + right.y * -sd * 80; } // fake inside
    else if (id === 'ballRoll') { p.vx = right.x * sd * 88 + fwd.x * 18; p.vy = right.y * sd * 88 + fwd.y * 18; }   // roll out sideways

    /* existing animation hooks only */
    p.skty = s.skty; p.skT = s.dur; p.skDur = s.dur; p.sd = sd;
    p.skBallH = s.ballH || 0;
    if (s.kk) { p.kk = .3; p.kd = s.kk; }
    p._grace = Math.max(p._grace || 0, .34);

    st.active = {
      id, t: 0, dur: s.dur, resolveAt: s.resolveAt, resolved: false,
      roll, chance: ctx.chance, timing: ctx.timing, whiff: ctx.whiff,
      dir: plan.dir, sd, fwd, right, chaining,
      startX: p.x, startY: p.y, ballX: B.x, ballY: B.y,
      defX: ctx.near ? ctx.near.q.x : p.x + fwd.x * 40,
      defY: ctx.near ? ctx.near.q.y : p.y + fwd.y * 40,
      near: ctx.near ? ctx.near.q : null, rng, extraMen0: ctx.extraMen, read: ctx.read || 0,
      hooks: opts.hooks || null, PW: ctx.PW, PH: ctx.PH, result: null,
    };
    return { ok: true, skill: id, chance: +ctx.chance.toFixed(3), timing: +ctx.timing.toFixed(2),
             whiff: ctx.whiff, chaining, cost: +cost.toFixed(1), read: ctx.read || 0 };
  }

  function resolve(M, p, a) {
    const B = M.ball, s = BY_ID[a.id], st = state(p);
    const now = M.t || 0;
    /* live re-check: a second man who ARRIVED during the move (inside 42u
       at resolution, not the man being beaten) cuts the effective chance;
       if the beaten man has been left far behind, it rises a touch. */
    let arrived = 0;
    if (!a.whiff) for (const q of M.P) {
      if (q.t === p.t || q.gk || q.park || q === a.near) continue;
      if (dist(q, p) < 42) arrived++;
    }
    const leftBehind = a.near && dist(a.near, p) > s.range[3] + 34;
    const effChance = clamp(a.chance - Math.min(2, arrived) * .07 * (s.shield ? .5 : 1) + (leftBehind ? .04 : 0), .03, .96);
    let quality, beat = 0;
    if (a.whiff) quality = 'whiff';
    else if (a.roll < effChance) quality = (a.timing >= .92 && a.roll < effChance * .55) ? 'perfect' : 'success';
    else quality = 'fail';

    if (quality === 'success' || quality === 'perfect' || quality === 'whiff') {
      const boost = (quality === 'perfect' ? 1.13 : quality === 'whiff' ? .62 : 1) * /* v10: whiffing at nobody was a free speed burst (.82 of exit) */
        (1 + Math.min(3, a.chaining ? st.chain : 0) * .03);   // chained moves burst faster
      const sp = s.exit * boost * (p.stamina != null && p.stamina < 16 ? .86 : 1);
      p.vx = a.dir.x * sp; p.vy = a.dir.y * sp;
      p.fx = a.dir.x; p.fy = a.dir.y;
      p._grace = quality === 'whiff' ? Math.min(p._grace || 0, .12) : Math.max(p._grace || 0, quality === 'perfect' ? .5 : .38); /* v10: no tackle immunity for beating nobody (entry grace .34 must come down, not max) */
      if (quality !== 'whiff') {
        const freeze = .72 + s.diff * .34 + (quality === 'perfect' ? .42 : 0);
        for (const q of M.P) {
          if (q.t === p.t || q.gk || q.park) continue;
          const d = dist(q, p);
          const dot = d > .01 ? ((q.x - p.x) * a.fwd.x + (q.y - p.y) * a.fwd.y) / d : 0;
          if (d < s.range[3] + 16 && dot > s.cone) { /* v10: freeze only men actually in the move's cone (cone-.3 froze men behind) */
            q.tcd = Math.max(q.tcd || 0, freeze);
            q.vx *= quality === 'perfect' ? .18 : .34;
            q.vy *= quality === 'perfect' ? .18 : .34;
            if (quality === 'perfect') q.hit = Math.max(q.hit || 0, .32);
            q._pskBeat = now; beat++;
          }
        }
        st.chain = a.chaining ? st.chain + 1 : 1;
        st.chainUntil = now + a.dur * .55 + .5;   // chain window after the move
        st.beats += beat;
        if (quality === 'perfect' && p.stamina != null) p.stamina = Math.min(100, p.stamina + 1.5); // flow refund
        if ((p.user || p.t === 0) && M.stats) {
          M.stats.sk = (M.stats.sk || 0) + beat;
          M.stats.skWon = (M.stats.skWon || 0) + 1;
          if (quality === 'perfect') M.stats.skPerfect = (M.stats.skPerfect || 0) + 1;
        }
      } else { st.chain = 0; st.chainUntil = -9; }
    } else {
      /* failure: heavy touch (ball loose) or stumble (kept, but challengeable) */
      const looseP = .10 + s.diff * .30;
      p.vx *= .34; p.vy *= .34; p.hit = Math.max(p.hit || 0, .85); /* v15 fall clip duration */
      p._grace = 0; st.chain = 0; st.chainUntil = -9;
      if (a.near) a.near.tcd = Math.min(a.near.tcd || 0, 0);
      if (a.rng() < looseP && B.own === p) {
        quality = 'loose';
        B.own = null; B.prev = p; B.pt = now; B.last = p; B.lastT = now; B.recv = null;
        B.x = p.x + a.dir.x * 20; B.y = p.y + a.dir.y * 20;
        B.vx = a.dir.x * 118 + (a.rng() - .5) * 46;
        B.vy = a.dir.y * 118 + (a.rng() - .5) * 46;
        B.h = 0; B.vh = 0;
      }
    }
    a.result = { skill: a.id, quality, beat, chance: +a.chance.toFixed(3),
                 effChance: +effChance.toFixed(3), arrived, read: a.read || 0,
                 chain: st.chain, timing: +a.timing.toFixed(2) };
    st.lastResult = Object.assign({ seq: ++st.seq, at: now }, a.result);
    if (a.hooks && a.hooks.onEvent) {
      try { a.hooks.onEvent(Object.assign({ player: p, name: s.ar }, a.result)); } catch (e) { /* hooks never break play */ }
    }
    return a.result;
  }

  /* ball path while a skill runs; called after the engine's ball-follow so
     these positions win for the frame. Only while we still own the ball. */
  function ballPath(M, p, a, pr) {
    const B = M.ball;
    if (B.own !== p) return;
    const fx = p.fx || a.fwd.x, fy = p.fy == null ? a.fwd.y : p.fy;
    const rx = -fy, ry = fx, sd = a.sd;
    const front = (ahead, side) => ({ x: p.x + fx * ahead + rx * side, y: p.y + fy * ahead + ry * side });
    let pos = null;
    switch (a.id) {
      case 'nutmeg': { // ball straight through his legs, carrier veers round
        const travel = pr * 78;
        const bx = a.ballX + a.fwd.x * travel, by = a.ballY + a.fwd.y * travel;
        const meet = front(15, 0), k = clamp((pr - .62) / .38, 0, 1);
        pos = { x: bx + (meet.x - bx) * k, y: by + (meet.y - by) * k };
        B.h = 0; break;
      }
      case 'heelOverHead': {
        const ahead = 12 + Math.sin(pr * Math.PI * .5) * 52;
        pos = { x: a.startX + a.fwd.x * ahead + (p.x - a.startX) * pr * .55,
                y: a.startY + a.fwd.y * ahead + (p.y - a.startY) * pr * .55 };
        B.h = Math.sin(pr * Math.PI) * (BY_ID.heelOverHead.ballH);
        break;
      }
      case 'doubleTouch':
        pos = front(13, Math.sin(pr * Math.PI * 2) * 10 * sd); B.h = 0; break;
      case 'reverseElastico':
        pos = front(13, Math.sin(pr * Math.PI) * 13 * sd * (pr < .5 ? 1 : -1.6)); B.h = 0; break;
      case 'dragSpin': case 'doubleRoulette': {
        const turns = a.id === 'doubleRoulette' ? 2 : 1;
        const ang = pr * Math.PI * 2 * turns * sd;
        pos = { x: p.x + Math.cos(ang) * 12, y: p.y + Math.sin(ang) * 12 };
        B.h = 0; break;
      }
      case 'bodyDribble': // ball shielded on the far side of the body
        pos = front(11, -sd * (6 + Math.sin(pr * Math.PI) * 7)); B.h = 0; break;
      case 'sharpCut':
        pos = front(10 + Math.sin(pr * Math.PI) * 9, sd * Math.sin(pr * Math.PI) * 12); B.h = 0; break;
      case 'laCroqueta': // ball shifts foot-to-foot ACROSS the body, then out
        pos = front(12, -sd * 11 + sd * 24 * (pr * pr * (3 - 2 * pr))); B.h = 0; break;
      case 'scoopTurn': { // sole drag: ball rolls behind, then round the plant foot
        const ang = Math.PI * (0.15 + pr * 1.05) * sd;
        pos = { x: p.x + fx * Math.cos(ang) * 13 + rx * Math.sin(ang) * 13,
                y: p.y + fy * Math.cos(ang) * 13 + ry * Math.sin(ang) * 13 };
        B.h = 0; break;
      }
      case 'stepOver': { // foot circles over a near-still ball, then pushes it opposite the dummy
        const k = clamp((pr - .38) / .62, 0, 1), sm = k * k * (3 - 2 * k);
        pos = front(12, Math.sin(pr * Math.PI) * 4 * sd - sd * 15 * sm); B.h = 0; break;
      }
      case 'elastico': // fake inside (-sd), snap outside (+sd)
        pos = front(13, Math.sin(pr * Math.PI) * 13 * -sd * (pr < .5 ? 1 : -1.6)); B.h = 0; break;
      case 'ballRoll': { // sole drags the ball across and out to the roll side
        const sm = pr * pr * (3 - 2 * pr);
        pos = front(11, sd * (-7 + 20 * sm)); B.h = 0; break;
      }
      default: pos = front(13, 0);
    }
    if (pos) {
      B.x = clamp(pos.x, 2, a.PW - 2); B.y = clamp(pos.y, -4, a.PH + 4);
      B.vx = p.vx; B.vy = p.vy;
    }
  }

  /* advance every active skill. Coordinator calls once per liveStep0 tick,
     after ball-follow. Does not touch p.skT (the engine decrements it). */
  function tick(M, dt, hooks) {
    if (!M || !M.P || !(dt > 0)) return [];
    const events = [];
    for (const p of M.P) {
      const st = p._psk; if (!st || !st.active) continue;
      const a = st.active;
      if (hooks && !a.hooks) a.hooks = hooks;
      a.t += dt;
      const pr = clamp(a.t / a.dur, 0, 1);
      if (!a.resolved && M.ball.own !== p && !a.whiff) {
        /* robbed / passed mid-move: cancel cleanly — no freeze, no burst */
        a.resolved = true; st.chain = 0; st.chainUntil = -9; p._grace = 0;
        a.result = { skill: a.id, quality: 'interrupted', beat: 0,
                     chance: +a.chance.toFixed(3), timing: +a.timing.toFixed(2) };
        st.lastResult = Object.assign({ seq: ++st.seq, at: M.t || 0 }, a.result);
        if (a.hooks && a.hooks.onEvent) {
          try { a.hooks.onEvent(Object.assign({ player: p, name: BY_ID[a.id].ar }, a.result)); } catch (e) {}
        }
        events.push(a.result);
      }
      if (!a.resolved && pr >= a.resolveAt) { a.resolved = true; events.push(resolve(M, p, a)); }
      if (M.ball.own === p) ballPath(M, p, a, pr);
      else if (a.resolved && a.result && a.result.quality === 'loose') { /* ball already gone */ }
      if (pr >= 1) {
        if (M.ball.own === p && (M.ball.h || 0) > 0 && a.id === 'heelOverHead') M.ball.h = 0;
        st.active = null;
      }
    }
    return events;
  }

  function cooldownLeft(p, id, now) {
    const st = p && p._psk;
    if (!st) return 0;
    return Math.max(0, (st.cdUntil[id] || 0) - (now || 0));
  }
  function isBusy(p) { return !!(p && p._psk && p._psk.active); }

  /* ------------------------------------------------------------------ *
   * Button gestures -> skills (pure, used by ui4.js).
   * stick is screen-relative {x,y} as ui4 sees IN.x/IN.y (up = -y); the
   * engine re-derives the true exit side from world CI in trySkill.
   * Returns {type:'pro', id} or null (keep the legacy button behaviour).
   * ------------------------------------------------------------------ */
  function gesture(action, kind, stick, own) {
    if (!own) return null;                              // defending faces unchanged
    const x = stick && Number.isFinite(stick.x) ? stick.x : 0, y = stick && Number.isFinite(stick.y) ? stick.y : 0;
    if (action === 'skill') {
      if (kind === 'double') return { type: 'pro', id: 'doubleRoulette' };
      if (kind === 'flickUp') return { type: 'pro', id: 'heelOverHead' };
      if (kind === 'flickDown') return { type: 'pro', id: 'dragSpin' };
      if (kind === 'flickLeft' || kind === 'flickRight') return { type: 'pro', id: 'sharpCut' };
      if (kind === 'tap') {
        if (y < -.45 && Math.abs(x) > .45) return { type: 'pro', id: 'reverseElastico' }; // steep diag fwd
        if (Math.abs(x) > .6 && y < -.15) return { type: 'pro', id: 'laCroqueta' };       // shallow diag fwd
        if (y < -.5 && Math.abs(x) > .26) return { type: 'pro', id: 'elastico' };           // moderate diag fwd
        if (y < -.5) return { type: 'pro', id: 'nutmeg' };                                  // straight fwd
        if (y > .45 && Math.abs(x) > .45) return { type: 'pro', id: 'scoopTurn' };        // diag back: turn away
        if (y > .55) return { type: 'pro', id: 'dragSpin' };                               // straight back
        if (Math.abs(x) > .55 && y > .14) return { type: 'pro', id: 'stepOver' };           // side, slightly back
        if (Math.abs(x) > .55) return { type: 'pro', id: 'doubleTouch' };                  // pure side
        if (Math.abs(x) > .32 && Math.abs(y) < .35) return { type: 'pro', id: 'ballRoll' }; // gentle side: roll out
        return { type: 'pro', id: 'context' };
      }
      return null;                                      // hold stays rainbow (legacy)
    }
    if (action === 'lob') {
      if (kind === 'hold') return { type: 'pro', id: 'reverseElastico' };
      if (kind === 'double') return { type: 'pro', id: 'doubleTouch' };
      if (kind === 'flickUp') return { type: 'pro', id: 'heelOverHead' };
      if (kind === 'flickDown') return { type: 'pro', id: 'doubleTouch' };
      if (kind === 'flickLeft') return { type: 'pro', id: 'bodyDribble' };
      if (kind === 'flickRight') return { type: 'pro', id: 'sharpCut' };
      return null;                                      // tap stays lob pass
    }
    return null;
  }

  /* ================================================================== *
   * AI brain: pressing / cover / support / keeper.
   * decide() is pure-ish (reads M, returns a target); apply() writes the
   * same p.aiv contract ai() uses, so it layers over the base AI in the
   * tactical wrapper without touching index.html's ai().
   * ================================================================== */
  const ai = {};

  function matesOf(p, M) { return M.P.filter(q => q.t === p.t && !q.gk && !q.park); }
  function oppsOf(p, M) { return M.P.filter(q => q.t !== p.t && !q.gk && !q.park); }
  function rankToBall(p, M) {
    return matesOf(p, M).slice().sort((a, b) => dist(a, M.ball) - dist(b, M.ball)).indexOf(p);
  }
  /* is this the moment to jump? touchline trap, back to goal, heavy touch,
     tired carrier, or ball deep in their half with cover behind us */
  ai.pressTrigger = function (carrier, M, PW) {
    PW = PW || 760;
    const atkDir = carrier.t === 0 ? -1 : 1;
    const facingAtk = (carrier.fy || 0) * atkDir;
    const B = M.ball;
    const touchGap = dist(B, carrier);
    let score = 0; const why = [];
    if (Math.abs(carrier.x - PW / 2) > PW * .34) { score += .3; why.push('touchline-trap'); }
    if (facingAtk < -.15) { score += .3; why.push('back-to-goal'); }
    if (touchGap > 27) { score += .3; why.push('heavy-touch'); }
    if (carrier.stamina != null && carrier.stamina < 34) { score += .18; why.push('tired-carrier'); }
    if (len(carrier.vx || 0, carrier.vy || 0) < 26 && facingAtk < .45) { score += .16; why.push('static-carrier'); }
    return { score: clamp(score, 0, 1), jump: score >= .3, why };
  };

  ai.decide = function (p, M, opts) {
    opts = opts || {};
    const PW = opts.PW || 760, PH = opts.PH || 1140;
    const B = M.ball, own = B.own;
    if (!p || p.park || (M.setPiece && p._sp)) return null;
    if (p.gk) return ai.gkDecide(p, M, opts);
    if (own === p) return null;                          // carrier: base AI / user
    const dir = p.t === 0 ? -1 : 1;                      // our attacking direction
    const myGoalY = p.t === 0 ? PH : 0;
    const rank = rankToBall(p, M);

    if (own && own.t !== p.t) {
      /* ---------------- defending ---------------- */
      const carrier = own;
      const dC = dist(p, carrier);
      const toGoal = norm(PW / 2 - carrier.x, myGoalY - carrier.y);
      const inside = { x: clamp((PW / 2 - carrier.x) / 120, -1, 1), y: 0 }; // force him wide, scaled (v10: constant +/-1 jittered on a central carrier)
      const trig = ai.pressTrigger(carrier, M, PW);
      if (rank === 0) {
        const goalSide = Math.abs(p.y - myGoalY) < Math.abs(carrier.y - myGoalY);
        const cSpeed = len(carrier.vx || 0, carrier.vy || 0);
        if (!goalSide && dC > 44) {
          /* beaten: recovery run to a goal-side point, don't chase his heels */
          return { role: 'recover', tx: carrier.x + toGoal.x * 56, ty: carrier.y + toGoal.y * 56,
                   sprint: true, reason: 'beaten-recovery' };
        }
        if (dC < 40 && cSpeed < 54 && !trig.jump) {
          /* contain: jockey goal-side/inside at arm's length, no dive-in */
          const jx = carrier.x + toGoal.x * 27 + inside.x * 9;
          const jy = carrier.y + toGoal.y * 27;
          return { role: 'jockey', tx: jx, ty: jy, sprint: false, reason: 'contain' };
        }
        const lead = trig.jump ? .34 : .2;
        return { role: 'press', tx: carrier.x + (carrier.vx || 0) * lead + toGoal.x * 15 + inside.x * 7,
                 ty: carrier.y + (carrier.vy || 0) * lead + toGoal.y * 15,
                 sprint: dC > 52, reason: trig.jump ? 'press:' + trig.why.join('+') : 'press' };
      }
      if (rank === 1) {
        /* trapped carrier (touchline/back-to-goal/heavy touch): the second
           man jumps too — a real double-team, not a polite shadow */
        if (trig.jump && trig.score >= .55 && dC < 155) {
          return { role: 'double-team', tx: carrier.x + toGoal.x * 19 + inside.x * 15,
                   ty: carrier.y + toGoal.y * 19, sprint: dC > 58,
                   reason: 'double:' + trig.why.join('+') };
        }
        /* cover the most dangerous passing lane, not just "behind the presser" */
        const receivers = oppsOf(p, M).filter(q => q !== carrier && (q.y - carrier.y) * -dir > 24)
          .sort((a, b) => Math.abs(a.y - myGoalY) - Math.abs(b.y - myGoalY));
        const recv = receivers[0];
        if (recv && dist(carrier, recv) < 330) {
          const u = .42;
          return { role: 'cover-lane', tx: carrier.x + (recv.x - carrier.x) * u + toGoal.x * 9,
                   ty: carrier.y + (recv.y - carrier.y) * u + toGoal.y * 9,
                   sprint: dist(p, carrier) > 150, reason: 'shadow-' + (recv.role || 'man') };
        }
        return { role: 'cover', tx: carrier.x + toGoal.x * 74, ty: carrier.y + toGoal.y * 74,
                 sprint: dC > 170, reason: 'cover-behind-press' };
      }
      if (rank === 2) {
        /* screen the cutback / edge of box, goal-side of the free attacker */
        const free = oppsOf(p, M).filter(q => q !== carrier)
          .sort((a, b) => Math.abs(a.y - myGoalY) - Math.abs(b.y - myGoalY))[0];
        const spotY = myGoalY + (p.t === 0 ? -118 : 118);
        if (free && Math.abs(carrier.y - myGoalY) < 300) {
          return { role: 'screen', tx: (free.x + PW / 2) / 2, ty: (free.y + spotY) / 2,
                   sprint: false, reason: 'cutback-screen' };
        }
        return null;
      }
      return null;                                       // rest: base shape
    }

    if (own && own.t === p.t) {
      /* ---------------- supporting the carrier ---------------- */
      const carrier = own;
      const mates = matesOf(p, M).filter(q => q !== carrier)
        .sort((a, b) => dist(a, carrier) - dist(b, carrier));
      const sRank = mates.indexOf(p);
      const opps = oppsOf(p, M);
      /* offside cap: stay behind the second-last opponent (keeper counts) */
      const lineYs = M.P.filter(q => q.t !== p.t && !q.park)
        .map(q => p.t === 0 ? PH - q.y : q.y).sort((a, b) => b - a);
      const capAtk = (lineYs[1] != null ? lineYs[1] : PH / 2) + 4; /* v10: support/channel runs hold onside (was 26u beyond the second-last man) */
      const capY = ty => { const atk = p.t === 0 ? PH - ty : ty; return atk > capAtk ? (p.t === 0 ? PH - capAtk : capAtk) : ty; };
      if (sRank === 0 && p.role !== 'FW') {
        /* short option at an angle, stepping out of the cover shadow */
        const side = p.x < carrier.x ? -1 : 1;
        let tx = carrier.x + side * 98, ty = carrier.y + dir * 34;
        const shadow = opps.slice().sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))[0];
        if (shadow && Math.hypot(shadow.x - tx, shadow.y - ty) < 52) {
          tx += (tx < shadow.x ? -1 : 1) * 44; ty += dir * 26;
        }
        return { role: 'support-short', tx: clamp(tx, 30, PW - 30), ty: capY(clamp(ty, 40, PH - 40)),
                 sprint: dist(p, carrier) > 150, reason: 'angle-option' };
      }
      if (p.role === 'FW' && sRank <= 2) {
        /* run the channel between the two nearest defenders, timed onside */
        const dfs = opps.filter(q => q.role === 'DF').sort((a, b) => dist(a, p) - dist(b, p));
        let tx = p.x + (PW / 2 - p.x) * .3;
        if (dfs[0] && dfs[1]) tx = (dfs[0].x + dfs[1].x) / 2;
        else if (dfs[0]) tx = dfs[0].x + (p.x < dfs[0].x ? -46 : 46);
        const ty = capY(carrier.y + dir * 148);
        const carrierFacing = (carrier.fy || 0) * dir;
        return { role: 'run-channel', tx: clamp(tx, 34, PW - 34), ty,
                 sprint: carrierFacing > .3 && Math.abs(ty - p.y) > 60, reason: 'channel-run' };
      }
      if (sRank <= 2 && p.role !== 'FW' &&
          Math.abs((p.bx != null ? p.bx : .5) - .5) > .3 &&
          Math.sign((p.bx || .5) - .5) === Math.sign(carrier.x / PW - .5) &&
          Math.abs(carrier.x - PW / 2) > PW * .26) {
        /* same-side wide man overlaps OUTSIDE the carrier, beyond him */
        const side = carrier.x < PW / 2 ? -1 : 1;
        return { role: 'overlap', tx: clamp(carrier.x + side * 56, 26, PW - 26),
                 ty: capY(carrier.y + dir * 122), sprint: Math.abs(carrier.y - p.y) > 54,
                 reason: 'overlap-outside' };
      }
      if (Math.abs((p.bx != null ? p.bx : .5) - .5) > .3 &&
          Math.sign((p.bx || .5) - .5) !== Math.sign(carrier.x / PW - .5)) {
        /* far-side wide man holds the touchline for the switch */
        return { role: 'hold-width', tx: (p.bx < .5 ? 52 : PW - 52), ty: capY(carrier.y + dir * 46),
                 sprint: false, reason: 'far-side-width' };
      }
      return null;
    }

    if (!own) {
      /* loose ball: nearest attacks it, second man covers goal-side */
      if (rank === 0) {
        const sp = len(B.vx || 0, B.vy || 0);
        const lead = clamp(dist(p, B) / Math.max(130, sp + 150), 0, .32);
        return { role: 'chase-loose', tx: B.x + (B.vx || 0) * lead, ty: B.y + (B.vy || 0) * lead,
                 sprint: dist(p, B) > 56, reason: 'loose-ball' };
      }
      if (rank === 1 && B.last && B.last.t !== p.t) {
        const toGoal = norm(PW / 2 - B.x, myGoalY - B.y);
        return { role: 'cover-loose', tx: B.x + toGoal.x * 82, ty: B.y + toGoal.y * 82,
                 sprint: dist(p, B) > 190, reason: 'cover-loose' };
      }
    }
    return null;
  };

  /* write a decision into p.aiv using the same contract as ai()'s setAiv */
  ai.apply = function (p, M, opts) {
    if (!p || !M) return null;
    if (opts && opts.ctrl != null && p.t === 0 && p.i === opts.ctrl && !p.gk) return null;
    const d = ai.decide(p, M, opts);
    if (!d || d.tx == null) return d;
    const dx = d.tx - p.x, dy = d.ty - p.y, l = Math.hypot(dx, dy);
    if (l < 13) p.aiv = { x: 0, y: 0, s: false };
    else {
      const mag = clamp(l / 95, .3, 1);
      p.aiv = { x: dx / l * mag, y: dy / l * mag, s: !!d.sprint && l > 52 };
    }
    p._pskRole = d.role;
    return d;
  };

  /* AI carrier: pick a pro skill when the picture suits, gated by stamina,
     cooldowns and a probability so it never spams. Returns id or null. */
  ai.carrierSkill = function (p, M, opts) {
    opts = opts || {};
    if (!p || !M || M.ball.own !== p || p.gk) return null;
    if ((p.skCd || 0) > 0 || isBusy(p)) return null;
    if (p.stamina != null && p.stamina < 26) return null;
    const defs = defenders(p, M), near = defs[0];
    if (!near || near.d > 62 || near.d < 15) return null;
    const rng = opts.rng || Math.random;
    const appetite = opts.appetite != null ? opts.appetite : .34;   // difficulty dial
    if (rng() > appetite) return null;
    const id = pickContextual(p, M, opts);
    if (!id) return null;
    const ctx = context(p, M, id, opts);
    if (!ctx || ctx.whiff || ctx.chance < .42) return null;          // AI doesn't suicide-dribble
    return id;
  };

  /* ---------------- keeper brain ---------------- */
  ai.gkSpot2 = function (gk, M, opts) {
    opts = opts || {};
    const PW = opts.PW || 760, PH = opts.PH || 1140, GW = opts.GW || 82;
    const GX0 = (PW - GW) / 2, GX1 = (PW + GW) / 2;
    const B = M.ball, team = gk.t, gy = team ? 0 : PH;
    const dx = B.x - PW / 2, dy = B.y - gy, bd = Math.hypot(dx, dy) || 1;
    let depth = clamp(76 - bd * .075, 24, 52);
    const threat = B.own && B.own.t !== team;
    if (threat && bd < 230) depth = Math.min(58, depth + 9);          // narrow the angle
    if (!threat && bd > 520) depth = 74;                              // sweep behind a high line
    if (Math.abs(B.x - PW / 2) > PW * .33) depth = Math.min(depth, 34); // wide ball: guard near post
    let x = clamp(PW / 2 + dx / bd * depth, GX0 - 7, GX1 + 7);
    if (Math.abs(B.x - PW / 2) > PW * .33) x = clamp(x + Math.sign(dx) * 9, GX0 - 7, GX1 + 7);
    const y = team ? clamp(gy + dy / bd * depth, 11, 84) : clamp(gy + dy / bd * depth, PH - 84, PH - 11);
    return { x, y, depth };
  };

  ai.gkDecide = function (gk, M, opts) {
    opts = opts || {};
    const PW = opts.PW || 760, PH = opts.PH || 1140;
    const B = M.ball, own = B.own, myGoalY = gk.t === 0 ? PH : 0;
    if (own === gk) return Object.assign({ role: 'distribute' }, ai.distribution(gk, M, opts));
    const mates = matesOf(gk, M), opps = oppsOf(gk, M);

    /* shot in flight toward our goal: dive plan */
    const towardGoal = gk.t === 0 ? (B.vy || 0) > 60 : (B.vy || 0) < -60;
    if (!own && B.last && B.last.t !== gk.t && towardGoal && Math.abs(B.y - myGoalY) < 330) {
      const plan = ai.savePlan(gk, B, opts);
      return { role: 'dive', tx: plan.tx, ty: gk.y, sprint: true, dive: plan.dive,
               chance: plan.chance, reason: 'shot:' + plan.reason };
    }
    /* claim a loose ball / cross we reach first */
    if (!own && Math.abs(B.x - PW / 2) < 168 && Math.abs(B.y - myGoalY) < 225 && (B.h || 0) < 34) {
      const sp = len(B.vx || 0, B.vy || 0);
      if (sp < 205) {
        const ix = B.x + (B.vx || 0) * .22, iy = B.y + (B.vy || 0) * .22;
        const myEta = Math.hypot(ix - gk.x, iy - gk.y) / 118;
        const oppEta = opps.reduce((m, q) => Math.min(m, Math.hypot(ix - q.x, iy - q.y) / 104), 99);
        if (myEta < oppEta - .14) return { role: 'claim', tx: ix, ty: iy, sprint: true, reason: 'claim-first' };
      }
    }
    /* 1v1: rush only when the touch is heavy / angle wide / no cover;
       otherwise set, spread, and make him finish past you */
    if (own && own.t !== gk.t) {
      const dC = dist(gk, own);
      const cover = mates.reduce((m, q) => Math.min(m, dist(q, own)), 999);
      const touchGap = dist(B, own);
      const wide = Math.abs(own.x - PW / 2) > 132;
      if (dC < 168 && Math.abs(own.y - myGoalY) < 265 &&
          (touchGap > 26 || (wide && cover > 74) || (dC < 96 && cover > 88))) {
        const toGoal = norm(PW / 2 - own.x, myGoalY - own.y);
        return { role: 'rush', tx: own.x + toGoal.x * 33, ty: own.y + toGoal.y * 33,
                 sprint: true, reason: touchGap > 26 ? 'rush-heavy-touch' : 'rush-angle' };
      }
      if (dC < 190 && Math.abs(own.y - myGoalY) < 300) {
        const spot = ai.gkSpot2(gk, M, opts);
        return { role: 'set', tx: spot.x, ty: spot.y, sprint: false, reason: 'set-and-spread' };
      }
    }
    const spot = ai.gkSpot2(gk, M, opts);
    return { role: 'position', tx: spot.x, ty: spot.y,
             sprint: Math.abs(spot.x - gk.x) > 54, reason: 'bisector' };
  };

  /* save probability with reaction time, reach and whether the keeper is set.
     Bounded like GP.saveChance so it can drop into the same call site. */
  ai.savePlan = function (gk, B, opts) {
    opts = opts || {};
    const PW = opts.PW || 760, PH = opts.PH || 1140, GW = opts.GW || 82;
    const myGoalY = gk.t === 0 ? PH : 0;
    const vy = B.vy || 0, sp = Math.max(60, len(B.vx || 0, vy));
    const eta = Math.abs(vy) > 8 ? Math.abs((myGoalY - B.y) / vy) : 1.2;
    const crossX = B.x + (B.vx || 0) * eta;
    const corner = clamp(Math.abs(crossX - PW / 2) / (GW / 2), 0, 1.6);
    const k = rating(gk, 'def') / 100;
    const gkSpeed = len(gk.vx || 0, gk.vy || 0);
    const set = gkSpeed < 26;
    const reach = 30 + k * 26 + eta * 88;                       // dive reach grows with reaction time
    const need = Math.abs(crossX - gk.x);
    let chance = .86 + (k - .7) * .3 - corner * .42
      - clamp((sp - 430) / 2600, 0, .3)
      - clamp(((B.h || 0) - 10) / 170, 0, .26)
      - (B.fin ? .15 : 0) - (B.chip ? .2 : 0)
      + (set ? .05 : -.07)
      - clamp((need - reach) / 130, 0, .34)
      - ((100 - (gk.stamina == null ? 100 : gk.stamina)) / 100) * .07;
    chance = clamp(chance, .05, .93);
    const dive = crossX < gk.x - 9 ? -1 : crossX > gk.x + 9 ? 1 : 0;
    /* of the saves he makes, how many he HOLDS vs parries: power, height
       and corner placement turn catches into parries */
    const holdChance = clamp(.78 - clamp((sp - 380) / 900, 0, .45)
      - clamp(((B.h || 0) - 8) / 90, 0, .3) - corner * .22 + (k - .7) * .35, .06, .9);
    return { chance, holdChance, dive, crossX, eta, reach, need,
             tx: clamp(crossX, (PW - GW) / 2 - 16, (PW + GW) / 2 + 16),
             reason: corner > .8 ? 'corner' : set ? 'set' : 'moving' };
  };

  /* parry: wide, away from goal, and away from the nearest rebound hunter */
  ai.parry = function (gk, B, M, opts) {
    opts = opts || {};
    const PW = opts.PW || 760;
    const side = B.x >= PW / 2 ? 1 : -1;
    const hunters = M ? oppsOf(gk, M).filter(q => Math.abs(q.y - B.y) < 190) : [];
    let vx = side * (150 + Math.min(90, Math.abs(B.vx || 0) * .22));
    if (hunters.length) {
      const hx = hunters.reduce((s, q) => s + q.x, 0) / hunters.length;
      if (Math.sign(hx - PW / 2) === side && Math.abs(hx - PW / 2) > 60) vx = -vx * .82; // parry to the empty side
    }
    const vy = (gk.t === 0 ? -1 : 1) * (58 + Math.min(60, Math.abs(B.vy || 0) * .14));
    return { vx, vy };
  };

  /* distribution: quick counter if a forward is free, else safe to a defender */
  ai.distribution = function (gk, M, opts) {
    const mates = matesOf(gk, M), opps = oppsOf(gk, M);
    const open = q => opps.reduce((m, o) => Math.min(m, dist(o, q)), 999);
    const fw = mates.filter(q => q.role === 'FW' && open(q) > 88 && dist(gk, q) < 565)
      .sort((a, b) => open(b) - open(a))[0] ||
      mates.filter(q => q.role === 'FW').sort((a, b) => open(b) - open(a))[0];
    if (fw && open(fw) > 88 && dist(gk, fw) < 565)
      return { type: 'quick', target: fw, mode: 'hlob', reason: 'counter-open-forward' };
    const df = mates.filter(q => q.role === 'DF').sort((a, b) => open(b) - open(a))[0];
    if (df && open(df) > 64) return { type: 'safe', target: df, mode: 'short', reason: 'build-up' };
    return { type: 'punt', target: fw || null, mode: 'hlob', reason: 'no-safe-option' };
  };

  return {
    version: '17.1.0',
    SKILLS, byId: BY_ID, chance, timingQuality, context, pickContextual,
    trySkill, tick, gesture, cooldownLeft, isBusy, state, defenders, rating,
    ai, mulberry32, clamp,
  };
});
