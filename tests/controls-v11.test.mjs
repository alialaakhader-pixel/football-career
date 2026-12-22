import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const C = require('../controls-v11.js');
const idx = read('index.html'), ui4 = read('ui4.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

/* ---- joystick deadzone / sensitivity / response curve ---- */
ok(C.joyVector(0, 0).mag === 0, 'rest = no movement');
ok(C.joyVector(6, 6).mag === 0, 'inside 9px deadzone = no movement (thumb jitter)');
ok(C.joyVector(20, 0, { dead: 16 }).mag > 0 && C.joyVector(15, 0, { dead: 16 }).mag === 0,
  'configurable deadzone respected');
for (const sens of [.6, .8, 1, 1.3, 1.6]) {
  const v = C.joyVector(200, 0, { sens });
  ok(v.mag === 1 && v.x === 1, `sens ${sens}: full speed reachable (v10 capped sens<1 below full)`);
  ok(C.joyVector(v.travel, 0, { sens }).mag === 1, `sens ${sens}: full exactly at travel ${v.travel.toFixed(0)}px`);
}
ok(C.joyVector(52, 0, { sens: 1.6 }).mag === 1 && C.joyVector(52, 0, { sens: .6 }).mag < 1,
  'higher sensitivity = shorter travel to full, not a higher cap');
let prev = -1, mono = true;
for (let d = 0; d <= 90; d += 3) { const m = C.joyVector(d, 0).mag; if (m < prev) mono = false; prev = m; }
ok(mono, 'magnitude monotonic with drag distance');
const diag = C.joyVector(40, 40);
ok(Math.abs(diag.x - diag.y) < 1e-9 && diag.mag <= 1, 'diagonal direction preserved, magnitude capped');
const low = C.joyVector(9 + (52 - 9) / 2, 0); /* halfway through travel */
ok(low.mag < .5 && low.mag > .35, 'response curve: finer control in the low half');

/* ---- stick sprint hysteresis ---- */
const tr = C.joyVector(0, 0).travel;
ok(!C.joySprint(57, tr, false) && C.joySprint(64, tr, false), 'sprint engages past the ring');
ok(C.joySprint(52, tr, true) && !C.joySprint(50, tr, true), 'sprint releases 13px inside engage point (no flicker)');

/* ---- smoothing: bounded, no overshoot, converges ---- */
let sm = { x: 0, y: 0 };
for (let i = 0; i < 30; i++) sm = C.smooth(sm, { x: 1, y: 0 }, 16);
ok(sm.x > .99 && sm.x <= 1, 'smoothing converges without overshoot');
ok(C.smooth({ x: 0, y: 0 }, { x: 1, y: 0 }, 16).x < .45, 'one frame does not teleport (jitter filtered)');

/* ---- flick: thumb roll / diagonal slip must not fire ---- */
ok(C.flickDir(18, 2) === null, '18px roll while charging = no flick (v10 fired here)');
ok(C.flickDir(29, 0) === null && C.flickDir(30, 0) === 'right', 'flick needs 30px');
ok(C.flickDir(26, 26) === null, 'ambiguous diagonal = plain press, not a random flick');
ok(C.flickDir(0, -40) === 'up' && C.flickDir(0, 40) === 'down' && C.flickDir(-40, 5) === 'left',
  'clear flicks still map correctly');

/* ---- charge / switch debounce ---- */
ok(C.chargeFrac(0) === 0 && C.chargeFrac(190) === .5 && C.chargeFrac(9999) === 1, 'charge fraction 0..1 over hold window');
ok(C.switchGate(0, 1000) && !C.switchGate(1000, 1150) && C.switchGate(1000, 1200),
  'double-touch switch within 200ms rejected, later press accepted');

/* ---- multitouch sprint sources are independent ---- */
const IN = {};
IN.sprintBtn = true; C.syncSprint(IN); ok(IN.sprint, 'sprint button on');
IN._joySprint = true; IN.sprintBtn = false; C.syncSprint(IN);
ok(IN.sprint, 'releasing sprint button while stick pushed keeps sprint (run+shoot)');
IN._joySprint = false; IN._keySprint = true; C.syncSprint(IN); ok(IN.sprint, 'keyboard source independent');
IN._keySprint = false; C.syncSprint(IN); ok(!IN.sprint, 'all sources released = sprint off (not stuck)');

/* ---- config clamping (corrupt saved layout cannot break input) ---- */
C.setCfg({ dead: 999, sens: 99, vib: 0, stickSprint: 0 });
const cfg = C.getCfg();
ok(cfg.dead === 24 && cfg.sens === 1.6 && cfg.vib === 0 && cfg.stickSprint === 0, 'cfg clamped + toggles stored');
ok(C.buzz(10) === false, 'vibration toggle off = no buzz');
C.setCfg({ dead: 9, sens: 1, vib: 1, stickSprint: 1 });

/* ---- wiring guards ---- */
ok(idx.indexOf('controls-v11.js') > -1 && idx.indexOf('controls-v11.js') < idx.indexOf('ui4.js?v=20261222-11'),
  'controls-v11 loads before ui4, ui4 cache-busted');
ok(idx.includes('if(jid!==null)return'), 'second finger cannot steal the joystick');
ok(idx.includes('C.joyVector') && idx.includes('C.joySprint') && idx.includes('CTL11.syncSprint'),
  'index joystick uses v11 math + sprint sync');
ok(!idx.includes("IN.sprint=spr||!!IN.sprintBtn;\n  /* v10: floating origin"), 'old linear joystick math gone');
ok(idx.includes("addEventListener('visibilitychange'"), 'hidden tab clears held input');
ok(idx.includes("addEventListener('contextmenu'"), 'long-press menu suppressed on controls');
ok(idx.includes('camLbl') && idx.includes('ST.cam=n'), 'camera button labelled + synced with settings');
ok(ui4.includes('CTL11.flickDir') && ui4.includes('CTL11.switchGate') && ui4.includes('CTL11.setCfg'),
  'ui4 uses v11 flick/debounce/cfg');
ok(ui4.includes('cDead') && ui4.includes('cVib') && ui4.includes('cSS'),
  'panel exposes deadzone / vibration / stick-sprint, saved in layout');
ok(ui4.includes('IN.chargeFrac=Math.min(1,dur/380)'), 'charge fraction still set on release (v10 guard)');
ok(ui4.includes('_sensSync'), 'settings sensitivity no longer overwritten by layout every 60ms');

/* ---- button geometry: no overlaps, tablet-sized targets ----
   Parse the v11 CSS blocks and check every visible cluster rect pair. */
function rects(blockRe, W) {
  const v11 = idx.slice(idx.indexOf('v11 tablet-first controls'));
  const block = v11.match(blockRe)[1], out = {};
  for (const m of block.matchAll(/#(b\w+|joy)\{([^}]*)\}/g)) {
    const [, id, body] = m, g = k => { const r = body.match(new RegExp(k + ':(?:calc\\()?(\\d+)px')); return r ? +r[1] : null; };
    const w = g('width'), h = g('height'), bottom = g('bottom');
    const left = g('left') != null ? g('left') : W - g('right') - w;
    out[id] = { x: left, y: bottom, w, h }; /* y = distance from bottom */
  }
  return out;
}
function checkCluster(R, label, minSize) {
  const ids = Object.keys(R);
  for (const id of ids) ok(R[id].w >= minSize, `${label} ${id} target ${R[id].w}px >= ${minSize}`);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = R[ids[i]], b = R[ids[j]];
    const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    ok(!overlap, `${label}: ${ids[i]} does not overlap ${ids[j]}`);
  }
}
checkCluster(rects(/@media \(orientation:landscape\)\{([\s\S]*?)\n\}\n/, 1280), 'landscape/tablet', 64);
checkCluster(rects(/@media \(orientation:portrait\)\{([\s\S]*?)\n\}\n/, 360), 'portrait/360px', 56);

console.log(`controls-v11: ALL PASS (${n} assertions)`);
