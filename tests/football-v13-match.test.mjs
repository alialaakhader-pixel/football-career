/* v13 match: shot placement/curve/apex, keeper dive gating, camera
   separation + portrait, replay framing, pose-only timers, crowd/board
   density, pooled replay history. Shots are flown through a replica of
   the engine BP.step (index.html: drag .00042, G 109.7, bounce .75,
   rolling DECEL 33, MAXV 395) so arrival numbers are engine numbers.
   Run: node tests/football-v13-match.test.mjs */
import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const g3d = read('g3d.js'), fpSrc = read('football-plus.js');
const FP = require('../football-plus.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok -', m); };
const PW = 760, PH = 1140, SC = .111, BAR = 27, G = 109.7;

const pure = g3d.match(/\/\* V12-PURE-START[\s\S]*?\/\* V12-PURE-END \*\//);
assert.ok(pure, 'pure camera block present');
const { camFocus, camFrame, replayCamFrame } =
  new Function(pure[0] + ';return {camFocus,camFrame,replayCamFrame};')();

/* ---- engine ball replica ---- */
function step(B, dt) {
  if (B.h > 0 || B.vh > 0) {
    const v3 = Math.hypot(B.vx, B.vy, B.vh), k = .00042 * v3;
    B.vx -= B.vx * k * dt; B.vy -= B.vy * k * dt; B.vh -= B.vh * k * dt; B.vh -= G * dt;
  } else {
    const sp = Math.hypot(B.vx, B.vy);
    if (sp > 0) { const dd = Math.min(sp, 33 * dt); B.vx -= B.vx / sp * dd; B.vy -= B.vy / sp * dd; }
    B.vh = 0;
  }
  const v = Math.hypot(B.vx, B.vy, B.vh);
  if (v > 395) { const s = 395 / v; B.vx *= s; B.vy *= s; B.vh *= s; }
  if (B.cv && B.cv.t > 0) {
    const w = B.cv.w * dt, c = Math.cos(w), s = Math.sin(w), vx = B.vx;
    B.vx = vx * c - B.vy * s; B.vy = vx * s + B.vy * c; B.cv.t -= dt;
    if (B.cv.t <= 0) B.cv = null;
  }
  B.x += B.vx * dt; B.y += B.vy * dt; B.h += B.vh * dt;
  if (B.h <= 0) {
    B.h = 0;
    if (B.vh < -8) { B.vh = -B.vh * .75; B.vx *= .92; B.vy *= .92; B.bnc++; } else B.vh = 0;
  }
}
/* doShoot replica: normal mode, skill .7, aim gx */
function shoot(px, py, gx) {
  const gy = -6, d = Math.hypot(gx - px, gy - py);
  const sp = Math.max(168, Math.min(238, 162 + d * .14 + .7 * 38));
  const fx = (gx - px) / d, fy = (gy - py) / d;
  const B = { x: px + fx * 14, y: py + fy * 14, h: 1.5, vx: fx * sp * 1.62, vy: fy * sp * 1.62, vh: 0, cv: null, bnc: 0 };
  const hs = Math.min(sp * 1.62, 318), T = Math.max(.12, d / hs);
  const aimH = Math.max(7, Math.min(14, 6 + d * .02));
  B.vh = Math.max(3, Math.min(168, (aimH - 1.5 + .5 * G * T * T) / T));
  return B;
}
function fly(B, gkY = 30) {
  let t = 0, maxH = B.h, atGk = null;
  while (t < 3) {
    step(B, 1 / 120); t += 1 / 120; maxH = Math.max(maxH, B.h);
    if (!atGk && B.y <= gkY) atGk = { x: B.x, h: B.h };
    if (B.y <= 0) break;
  }
  return { x: B.x, h: B.h, maxH, bnc: B.bnc, atGk, goal: B.y <= 0 && B.x > 339 && B.x < 421 && B.h < BAR };
}
const styled = (idx, px, py, gx, gk) => {
  const B = shoot(px, py, gx);
  assert.ok(FP.applyShot(B, FP.SHOTS[idx], { gk, PW, PH }), 'applyShot ' + FP.SHOTS[idx].name);
  return fly(B);
};

/* ---- placement: centre aim no longer lands in the keeper's hands ---- */
for (const idx of [0, 6, 12, 18, 24, 30]) {
  const r = styled(idx, 380, 200, 380, { x: 380, y: 30 });
  ok(r.goal && Math.abs(r.atGk.x - 380) >= 15,
    `${FP.SHOTS[idx].name}: centre aim arrives x=${r.x.toFixed(0)}, ${Math.abs(r.atGk.x - 380).toFixed(0)}u from keeper at his plane (was 8-17u)`);
}
/* ---- player's aimed corner is not dragged back to centre ---- */
{
  const r = styled(0, 380, 200, 418, { x: 380, y: 30 });
  ok(r.x > 405 && r.goal, `aimed far corner stays at the corner (arrive x=${r.x.toFixed(0)}, was 386)`);
  const r2 = styled(0, 380, 200, 342, { x: 380, y: 30 });
  ok(r2.x < 355 && r2.goal, `aimed near corner stays (arrive x=${r2.x.toFixed(0)})`);
}
/* ---- curve no longer bends a wide shot past the post ---- */
{
  const r = styled(5, 180, 260, 380, { x: 350, y: 30 });
  ok(r.goal, `wide مقوسة مزدوجة inside the post (arrive x=${r.x.toFixed(0)}, was 430 wide)`);
  const r2 = styled(2, 250, 220, 416, { x: 360, y: 30 });
  ok(r2.goal && r2.x < 425, `wing finesse to far corner stays in (x=${r2.x.toFixed(0)}, was 432)`);
}
/* ---- apex caps: long lob is not a moon ball, low shot does not bounce ---- */
{
  const r = styled(12, 380, 420, 380, { x: 380, y: 30 });
  ok(r.maxH <= 35, `37m lob apex ${r.maxH.toFixed(1)}u <= 35 (was 35.9, bar 27)`);
  const low = styled(18, 380, 200, 380, { x: 380, y: 30 });
  ok(low.bnc === 0 && low.maxH < 8, `low driven: no bounce before goal, apex ${low.maxH.toFixed(1)}u (was 1 bounce)`);
  const long = styled(0, 380, 420, 380, { x: 380, y: 30 });
  ok(long.maxH <= 32 && long.goal, `37m finesse apex ${long.maxH.toFixed(1)}u, still on target x=${long.x.toFixed(0)}`);
}
/* ---- all 36 styles from 18m central reach the goal mouth ---- */
{
  let goals = 0;
  for (let i = 0; i < 36; i++) if (styled(i, 380, 200, 380, { x: 380, y: 30 }).goal) goals++;
  ok(goals === 36, `all 36 styles on target from 18m central (${goals}/36)`);
}

/* ---- keeper dive pose gating ---- */
{
  const gk = { gk: true, t: 1, x: 380, y: 30 };
  ok(FP.rolePose(gk, { x: 380, y: 230, vx: 0, vy: -300 }).pose === 'keeper-dive',
    'dive pose for a shot travelling at his goal');
  ok(FP.rolePose(gk, { x: 380, y: 230, vx: 0, vy: 300 }).pose !== 'keeper-dive',
    'no dive for a ball travelling away (clearance)');
  ok(FP.rolePose(gk, { x: 120, y: 230, vx: -160, vy: -260 }).pose !== 'keeper-dive',
    'no dive for a shot crossing far wide of goal');
  const gk0 = { gk: true, t: 0, x: 380, y: 1110 };
  ok(FP.rolePose(gk0, { x: 400, y: 920, vx: 30, vy: 300 }).pose === 'keeper-dive',
    'team-0 keeper dives toward the crossing side');
}

/* ---- camera: ball + controlled player in frame at 300u separation ---- */
function ndc(fr, px, py, pz, aspect) {
  const f = [fr.lx - fr.cx, fr.ly - fr.cy, fr.lz - fr.cz];
  const fl = Math.hypot(...f), fw = f.map(v => v / fl);
  let r = [fw[2], 0, -fw[0]]; const rl = Math.hypot(...r) || 1; r = r.map(v => v / rl);
  const up = [r[1] * fw[2] - r[2] * fw[1], r[2] * fw[0] - r[0] * fw[2], r[0] * fw[1] - r[1] * fw[0]];
  const d = [px - fr.cx, py - fr.cy, pz - fr.cz];
  const z = d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2];
  const x = d[0] * r[0] + d[1] * r[1] + d[2] * r[2];
  const y = d[0] * up[0] + d[1] * up[1] + d[2] * up[2];
  const t = Math.tan(23 * Math.PI / 180);
  return { x: x / (z * t * aspect), y: y / (z * t), z };
}
const inFrame = v => Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z > 0;
for (const preset of [0, 1, 2, 3, 4, 5]) {
  for (const [label, bx, by, cx, cy] of [
    ['sep300 ahead', 380, 300, 380, 600],
    ['sep300 side', 150, 570, 450, 570],
    ['own box', 380, 1060, 380, 1000],
    ['touchline', 30, 570, 90, 570]]) {
    const ctrl = { x: cx, y: cy, fx: 0, fy: -1 };
    const foc = camFocus({ x: bx, y: by, own: ctrl }, ctrl, PW, PH);
    const fr = camFrame(foc, preset, PW, PH, SC, ctrl, 1.6);
    const b = ndc(fr, bx * SC, 0, by * SC, 1.6), c = ndc(fr, cx * SC, 0, cy * SC, 1.6);
    assert.ok(inFrame(b) && inFrame(c),
      `preset ${preset} ${label}: ball (${b.x.toFixed(2)},${b.y.toFixed(2)}) ctrl (${c.x.toFixed(2)},${c.y.toFixed(2)}) in frame`);
  }
}
ok(true, 'all presets: ball + controlled player in frame (landscape, 300u separation)');
for (const preset of [0, 1, 4]) {
  const ctrl = { x: 90, y: 570, fx: 0, fy: -1 };
  const foc = camFocus({ x: 30, y: 570, own: ctrl }, ctrl, PW, PH);
  const fr = camFrame(foc, preset, PW, PH, SC, ctrl, .56);
  const b = ndc(fr, 30 * SC, 0, 570 * SC, .56);
  ok(inFrame(b), `preset ${preset} portrait touchline: ball in frame (x=${b.x.toFixed(2)})`);
}
/* replay camera keeps shot and goal in frame through the replay */
for (const prog of [0, .5, 1]) {
  const r = replayCamFrame(180, 260, 405, 0, prog, PW, PH, SC);
  const bx = 180 + (405 - 180) * prog, by = 260 + (0 - 260) * prog; /* ball at this replay moment */
  const b = ndc(r, bx * SC, 0, by * SC, 1.6), g = ndc(r, 405 * SC, 1, 0, 1.6);
  ok(inFrame(b) && inFrame(g), `replay prog ${prog}: shot (${b.x.toFixed(2)},${b.y.toFixed(2)}) and goal (${g.x.toFixed(2)},${g.y.toFixed(2)}) in frame`);
}

/* ---- pose-only timers: no engine skill state written by football-plus ---- */
ok(!/lastOwn\.skT=|lastOwn\.skty=|p\.skty=9;p\.skT/.test(fpSrc),
  'football-plus never writes skty/skT (no +35% skill speed from a pose)');
ok(/_fpShotT/.test(fpSrc) && /_fpShotT/.test(g3d) && /_fpPoseT/.test(g3d),
  'shot/jockey poses run through visual-only timers read by g3d');
ok(/_g\.ready&&!_g\.off/.test(fpSrc),
  'minimap replay card is fallback only (3D replay is the replay)');

/* ---- crowd / boards density, kit precedence, pooled history ---- */
ok(/crowdM,9,96,13/.test(g3d) && /crowdM,11,96,13/.test(g3d),
  'ring crowd texture at fan scale (~0.5u/fan, was 8cm fans)');
ok(/repeat\.set\(w\/18,h\/10\)/.test(g3d), 'fallback stands crowd at fan scale');
ok(/Math\.round\(w\/13\.6\)/.test(g3d), 'ad board repeat matches panel aspect (no 2.25x text stretch)');
ok(g3d.indexOf("_club==='zamalek'") < g3d.indexOf('_pat===1'),
  'club kit pattern paints before any generic pattern');
ok(/_histPool/.test(g3d) && /now-_histLast<33/.test(g3d),
  'replay history pooled and sampled at 30Hz');
ok(/c\._w/.test(g3d), 'animation weights reused per player');
ok(/setQuality=function\(q,auto\)/.test(g3d) && /setQuality\(QL,true\)/.test(g3d),
  'auto quality drop does not overwrite saved quality');
ok(/_lag=Math\.min\(7/.test(g3d), 'owned-ball render lag compensation capped at 7u');

console.log(`\nfootball-v13-match: ALL PASS (${n} assertions)`);
