/* controls-v11.js — tablet-first touch input math + haptics.
   Pure logic (no DOM) so tests/controls-v11.test.mjs can require() it;
   in the browser it publishes window.CTL11. Loaded before ui4.js.

   Why this exists (v10 weaknesses it fixes):
   - Sensitivity multiplied the stick magnitude, so sens<1 capped the
     player below full speed forever and sens>1 only saturated sooner.
     Here sensitivity changes the TRAVEL distance to full deflection;
     full magnitude is always reachable.
   - Fixed 7px deadzone + linear response: thumb jitter at rest, twitchy
     low end. Radial deadzone (configurable) is rescaled out, and a mild
     exponent gives finer control near centre without losing the top end.
   - Flick fired at 18px in any direction, so thumb roll while charging a
     shot became an accidental chip/feint. Flick now needs 30px with a
     clearly dominant axis.
   - Sprint was one boolean written by stick/button/keyboard/gamepad, so
     releasing one source killed (or stuck) sprint from another. Each
     source owns a flag; syncSprint() ORs them.
   - Switch had no debounce: a double-touch skipped two players. */
(function (g) {
'use strict';
const clamp = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
const HOLD_MS = 380;    /* hold threshold: tap -> hold action, charge full */
const DOUBLE_MS = 340;  /* double-tap window */
const SWITCH_GAP = 200; /* min ms between accepted player switches */

/* live config, fed by ui4.js from the saved control layout (legend_ctl2) */
let CFG = { dead: 9, vib: 1, stickSprint: 1, sens: 1 };
function setCfg(c) {
  if (!c || typeof c !== 'object') return CFG;
  CFG = {
    dead: clamp(c.dead, 0, 24, CFG.dead),
    vib: c.vib == null ? CFG.vib : (c.vib ? 1 : 0),
    stickSprint: c.stickSprint == null ? CFG.stickSprint : (c.stickSprint ? 1 : 0),
    sens: clamp(c.sens, .6, 1.6, CFG.sens)
  };
  return CFG;
}
function getCfg() { return Object.assign({}, CFG); }

/* dx,dy = drag delta from where the thumb landed (floating origin).
   Returns unit-ish vector with magnitude 0..1. */
function joyVector(dx, dy, o) {
  o = o || {};
  const dead = clamp(o.dead != null ? o.dead : CFG.dead, 0, 24, 9);
  const sens = clamp(o.sens != null ? o.sens : CFG.sens, .6, 1.6, 1);
  const radius = o.radius || 52;
  const travel = clamp(radius / sens, 32, 78); /* px of drag for full speed */
  const dist = Math.hypot(dx, dy);
  if (!dist || dist <= dead) return { x: 0, y: 0, mag: 0, dist, travel };
  const t = clamp((dist - dead) / Math.max(1, travel - dead), 0, 1);
  const mag = Math.pow(t, 1.12); /* finer low end, still exactly 1 at travel */
  return { x: dx / dist * mag, y: dy / dist * mag, mag, dist, travel };
}

/* push-past-the-ring sprint with hysteresis so it does not flicker at the
   threshold while the thumb trembles on the boundary */
function joySprint(dist, travel, prev) {
  const on = Math.max(58, travel + 12);
  return prev ? dist >= on - 13 : dist >= on;
}

/* exponential smoothing for stick jitter; dt in ms, tau ~45ms keeps it
   responsive (a deliberate direction change lands within ~2 frames) */
function smooth(prev, next, dtMs) {
  const a = 1 - Math.exp(-clamp(dtMs, 1, 100, 16) / 45);
  return { x: prev.x + (next.x - prev.x) * a, y: prev.y + (next.y - prev.y) * a };
}

/* flick direction or null: needs real travel and a dominant axis, so
   charging with a rolling thumb or a diagonal slip stays a plain press */
function flickDir(dx, dy) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (Math.hypot(dx, dy) < 30) return null;
  if (ax > ay * 1.25) return dx > 0 ? 'right' : 'left';
  if (ay > ax * 1.25) return dy > 0 ? 'down' : 'up';
  return null;
}

function chargeFrac(durMs) { return clamp(durMs / HOLD_MS, 0, 1, 0); }
function switchGate(lastAt, now) { return !lastAt || (now - lastAt) >= SWITCH_GAP; }

/* sprint sources: touch button (sprintBtn), stick push (_joySprint),
   keyboard (_keySprint), gamepad (_padSprint). Releasing one must never
   cancel or stick another (run + shoot multitouch depends on this). */
function syncSprint(IN) {
  IN.sprint = !!(IN.sprintBtn || IN._joySprint || IN._keySprint || IN._padSprint);
  return IN.sprint;
}

/* haptics: short, distinct, user-toggleable, throttled so a burst of
   events cannot turn into a continuous buzz */
let _buzzAt = 0;
function buzz(pattern) {
  if (!CFG.vib) return false;
  const now = Date.now();
  if (now - _buzzAt < 40) return false;
  _buzzAt = now;
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) return !!navigator.vibrate(pattern);
  } catch (e) { /* unsupported: visual feedback still applies */ }
  return false;
}

const api = { clamp, HOLD_MS, DOUBLE_MS, SWITCH_GAP, setCfg, getCfg, joyVector, joySprint, smooth, flickDir, chargeFrac, switchGate, syncSprint, buzz };
g.CTL11 = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
