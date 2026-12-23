/* v12 match fixes: camera framing, goal replay, kits, crowd, EL6 boards,
   shadows. Pure logic is extracted from g3d.js itself (like faces-v11) so
   the test can never drift from the shipped code.
   Run: node tests/football-v12-match.test.mjs */
import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const g3d = read('g3d.js'), fpSrc = read('football-plus.js');
const FP = require('../football-plus.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok -', m); };

const pure = g3d.match(/\/\* V12-PURE-START[\s\S]*?\/\* V12-PURE-END \*\//);
assert.ok(pure, 'V12 pure block present');
const { kitForTeam, pickGkKit, camFocus, camFrame, replayCamFrame, CAMS_V12, v12Dist } =
  new Function(pure[0] + ';return {kitForTeam,pickGkKit,camFocus,camFrame,replayCamFrame,CAMS_V12,v12Dist};')();

const PW = 760, PH = 1140, SC = .111, L = PW * SC, Wd = PH * SC;

/* ---- kits: Ahly red/white, Zamalek white + two red stripes ---- */
const ahly = kitForTeam('الأهلي', '#e8a0b4'); /* pink data must be corrected */
ok(ahly.pattern === 'ahly' && ahly.hex === '#c8102e' && ahly.shorts === '#ffffff' && ahly.socks === '#c8102e',
  'Ahly: red shirt, white shorts, red socks (pink input corrected)');
ok(kitForTeam('الأهلي', '#d22222').hex === '#d22222', 'Ahly: a real red shade is respected');
const zam = kitForTeam('الزمالك', '#2255cc'); /* blue data must be corrected */
ok(zam.pattern === 'zamalek' && zam.hex === '#f7f7f7' && zam.sec === '#c8102e' && zam.shorts === '#ffffff',
  'Zamalek: white shirt, red stripes colour, white shorts (blue input corrected)');
ok(kitForTeam('البنك الأهلي', '#ee7700').pattern === null, 'Bank Al Ahly is not forced into Ahly kit');
ok(v12Dist(ahly.hex, zam.hex) > 180, 'Ahly vs Zamalek kits are clearly distinct');
ok(/two red chest stripes/.test(g3d) && /fillRect\(0,74,256,20\);x\.fillRect\(0,106,256,20\)/.test(g3d),
  'Zamalek texture paints exactly two red stripes');
ok(!/globalAlpha=i%2\?\.34:\.16/.test(g3d), 'heavy pink/grey stripe wash removed from kit texture');
ok(!/const trim=L>/.test(g3d), 'undefined-L collar trim bug fixed');

/* ---- keeper: distinct kit, no mohawk/red hair ---- */
for (const [a, b] of [['#c8102e', '#f7f7f7'], ['#ffd21a', '#111827'], ['#00b894', '#7a2bff']]) {
  const gk = pickGkKit(a, b);
  ok(v12Dist(gk, a) > 130 && v12Dist(gk, b) > 130, `keeper kit ${gk} distinct from ${a}/${b}`);
}
ok(!/'#ff9a1f'/.test(g3d.split('M.P.forEach((p,i)=>{const info')[1].split('});')[0]),
  'fixed orange keeper kit gone from setup');
ok(/opts\.gk\)qStyle=qPick\.style%2/.test(g3d) && /opts\.gk\)hst=fPick\.style%2/.test(g3d),
  'keeper hair forced to classic/fade on both rigs (no mohawk)');
ok((g3d.match(/HAIR_TONES\.indexOf\(h\w*\)>=15/g) || []).length >= 2,
  'keeper dyed hair tones replaced with a natural tone');

/* ---- camera focus: ball + controlled player, clamped in pitch ---- */
const f1 = camFocus({ x: 380, y: 570, own: {} }, { x: 380, y: 620 }, PW, PH);
ok(f1.y > 570 && f1.y < 620, 'focus blends ball and controlled player');
const f2 = camFocus({ x: 10, y: 10, vx: -400, vy: -400 }, { x: 30, y: 60 }, PW, PH);
ok(f2.x >= 30 && f2.y >= 30, 'focus clamped inside pitch at the corner (no empty-goal aim)');
const f3 = camFocus({ x: 380, y: 570, vx: 900, vy: 0 }, null, PW, PH);
ok(f3.x - 380 <= 95, 'loose-ball lead is capped');

/* ---- camera frame: inside pitch/stands bounds, bottom margin ---- */
function ndcY(fr, px, py, pz) { /* approximate vertical NDC of a world point, fov 46 */
  const dx = px - fr.cx, dy = py - fr.cy, dz = pz - fr.cz;
  const lx = fr.lx - fr.cx, ly = fr.ly - fr.cy, lz = fr.lz - fr.cz;
  const ang = v => Math.atan2(-v[1], Math.hypot(v[0], v[2]));
  const diff = ang([dx, dy, dz]) - ang([lx, ly, lz]);
  return -Math.tan(diff) / Math.tan(23 * Math.PI / 180);
}
for (const preset of [0, 1, 2, 3, 4, 5]) {
  for (const [bx, by] of [[380, 570], [40, 60], [720, 1080], [720, 60], [40, 1080]]) {
    const ctrl = { x: bx, y: Math.min(PH - 20, by + 40), fx: 0, fy: -1 };
    const foc = camFocus({ x: bx, y: by, own: ctrl }, ctrl, PW, PH);
    const fr = camFrame(foc, preset, PW, PH, SC, ctrl);
    assert.ok(fr.cx >= -3.01 && fr.cx <= L + 3.01 && fr.cz >= -3.01 && fr.cz <= Wd + 3.01 && fr.cy >= 2.4,
      `preset ${preset} ball ${bx},${by}: camera inside pitch bounds (${fr.cx.toFixed(1)},${fr.cy.toFixed(1)},${fr.cz.toFixed(1)})`);
  }
}
ok(true, 'all presets/corners: camera never enters the stands');
for (const preset of [0, 1, 4]) {
  const ctrl = { x: 380, y: 620, fx: 0, fy: -1 };
  const foc = camFocus({ x: 380, y: 590, own: ctrl }, ctrl, PW, PH);
  const fr = camFrame(foc, preset, PW, PH, SC, ctrl);
  const ballNdc = ndcY(fr, 380 * SC, 0, 590 * SC);
  const feetNdc = ndcY(fr, 380 * SC, 0, 620 * SC);
  ok(ballNdc > -0.75 && ballNdc < 0.1 && feetNdc > -0.9,
    `preset ${preset}: ball/feet in lower third with bottom margin (ball ${ballNdc.toFixed(2)}, feet ${feetNdc.toFixed(2)})`);
}
ok(CAMS_V12[2][0] < 34 && CAMS_V12[2][1] < 42, 'wide preset closer than old 34/42 (players were tiny)');
ok(CAMS_V12[1][1] < CAMS_V12[0][1], 'behind-player preset is genuinely closer than TV');

/* replay camera inside pitch even for touchline goals */
for (const [fx, fy, gx, gy] of [[30, 40, 380, 0], [730, 1100, 380, 1140], [380, 60, 60, 0]]) {
  const r = replayCamFrame(fx, fy, gx, gy, .5, PW, PH, SC);
  ok(r.cx >= -3.01 && r.cx <= L + 3.01 && r.cz >= -3.01 && r.cz <= Wd + 3.01 && r.cy >= 3.4,
    `replay cam inside pitch for shot at ${fx},${fy}`);
}

/* ---- football-plus camLead tracks the controlled player too ---- */
const cam = { x: 380, y: 570 };
for (let i = 0; i < 90; i++) FP.camLead(cam, { x: 380, y: 400, own: {} }, .033, PW, PH, { x: 380, y: 700 });
ok(cam.y > 430 && cam.y < 560, `camLead target sits between ball and controlled player (${cam.y.toFixed(0)})`);

/* ---- replay: short, skippable, small card, clock/stats held ---- */
ok(FP.REPLAY_MAX_MS <= 8000, `replay card cap ${FP.REPLAY_MAX_MS}ms <= 8s`);
ok(FP.REPLAY_CARD_W <= 180 && FP.REPLAY_CARD_H <= 220, 'replay card is corner-sized, not a giant centre minimap');
ok(!/fplusReplay[\s\S]{0,400}inset:0/.test(fpSrc), 'replay overlay is no longer full-screen');
ok(/تخطي الإعادة/.test(fpSrc) && /min-height:44px/.test(fpSrc), 'clear 44px skip button on replay card');
ok(/M\.state!=='goal'/.test(fpSrc), 'replay card removes itself at kickoff (never covers live play)');
ok(/hold\.t/.test(fpSrc) && /Object\.assign\(M\.stats,hold\.stats\)/.test(fpSrc),
  'match clock + stats held during replay card');
ok(/⏭ تخطي/.test(g3d) && /_rpSkip/.test(g3d), '3D replay has a clear skip button');
ok(/now-G\._rpT0>4500/.test(g3d) && /M\.st<4\.2&&M\.st>\.6/.test(g3d),
  '3D replay window capped (3.6s window, 4.5s hard cap)');
ok(/M\.t=G\._rpHold\.t/.test(g3d), 'match clock held during 3D replay');
ok(/d\[8\]=p\.gkDiveT\|\|0;d\[9\]=p\.hit\|\|0/.test(g3d), 'replay frames carry keeper dive/hit (no resurrected fallen keeper)');/* v13 pooled frames */

/* ---- EL6 boards / crowd / shadows / rainbow ---- */
ok(/BoxGeometry\(8\.6,5,8\.6\)/.test(g3d) && !/BoxGeometry\(15,8\.6,15\)/.test(g3d),
  'EL6 jumbotron shrunk from 15x8.6');
ok(/PlaneGeometry\(2,3\.2\)[\s\S]{0,120}\),12\)/.test(g3d), 'EL6 banners 30 -> 12 and smaller');
ok(/Math\.round\(w\/13\.6\)/.test(g3d) && /BoxGeometry\(w,\.85,\.25\)/.test(g3d),/* v13: panel-aspect repeat, w/36 stretched text */
  'ad boards lower with fewer, less distorted repeats');
ok(/seated legs/.test(g3d) && /BoxGeometry\(\.5,\.2,\.3\)/.test(g3d),
  'crowd gets seated legs and narrower (non-T-pose) shoulders');
ok(!/put\('mannequin'/.test(g3d), 'T-pose training mannequins no longer placed behind the goal');
ok(/userData\.noShadow=true;return m/.test(g3d), 'blob shadow can never cast a shadow itself');
ok(/sun\.position\.set\(camLook\.x\+10,70,camLook\.z\+12\)/.test(g3d),
  'near-overhead sun: real shadow stays at the feet');
ok(/skty===7&&p\.skT>0\)c\.g\.position\.y=skArc\*\.85/.test(g3d),
  'rainbow flick hop is readable (.85 arc + lean)');

console.log(`\nfootball-v12-match: ALL PASS (${n} assertions)`);
