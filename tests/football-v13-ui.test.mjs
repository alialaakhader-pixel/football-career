import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const idx = read('index.html'), ui4 = read('ui4.js'), ui7 = read('ui7.js'),
      sio = read('save-io.js'), ctlSrc = read('controls-v11.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

/* ---- syntax ---- */
const re = /<script(?![^>]*\bsrc=)(?![^>]*type="importmap")[^>]*>([\s\S]*?)<\/script>/g;
let m, inline = 0;
while ((m = re.exec(idx))) { new vm.Script(m[1]); inline++; }
ok(inline >= 8, `inline scripts compile (${inline})`);
for (const [name, src] of [['ui4.js', ui4], ['ui7.js', ui7], ['save-io.js', sio], ['controls-v11.js', ctlSrc]])
  { new vm.Script(src); ok(true, name + ' compiles'); }

/* ---- controls-v11 pure helpers ---- */
const CTL = createRequire(import.meta.url)('../controls-v11.js');
ok(CTL.pressKind(379, 0, 1000) === 'tap', 'pressKind tap');
ok(CTL.pressKind(380, 0, 1000) === 'hold', 'pressKind hold at threshold');
ok(CTL.pressKind(100, 800, 1000) === 'double', 'pressKind double in window');
ok(CTL.pressKind(100, 600, 1000) === 'tap', 'pressKind tap after window');
ok(CTL.padVector(0.1, 0).mag === 0, 'pad deadzone');
ok(Math.abs(CTL.padVector(1, 0).mag - 1) < 1e-9, 'pad full deflection = 1');
ok(CTL.padVector(NaN, 0).mag === 0, 'pad NaN safe');
ok(CTL.knobOffset(100, 0, 46).x === 46, 'knob clamped');
ok(CTL.knobOffset(3, 4, 46).x === 3, 'knob inside travel untouched');
/* portrait tablet 800x1280 used to zoom the 520px app to 874px (overflow) */
ok(520 * CTL.fitZoom(800, 1280) <= 800, 'fitZoom portrait tablet no overflow');
ok(760 * CTL.fitZoom(1280, 800) <= 1280, 'fitZoom landscape tablet fits');
ok(CTL.fitZoom(360, 740) >= 0.8 && CTL.fitZoom(360, 740) <= 1, 'fitZoom phone sane');
ok(CTL.fitZoom(NaN, 0) === 1, 'fitZoom invalid safe');
ok(CTL.smooth({ x: NaN, y: 0 }, { x: 1, y: 0 }, 16).x > 0, 'smooth NaN prev safe');

/* ---- head: rotate/fullscreen/update/error ---- */
ok(idx.includes('id="rhSkip"') && idx.includes('كمّل بالطول'), 'rotate hint dismissible, menus usable in portrait');
ok(idx.includes("closest('input,textarea,select"), 'fullscreen arm skips form fields');
ok(idx.includes("addEventListener('fullscreenchange'"), 'fullscreen re-arm after exit');
ok(!idx.includes('user-scalable=no'), 'pinch zoom allowed in menus');
ok(idx.includes('Promise.all(k.map'), 'update waits for cache clear before reload');
ok(idx.includes("setAttribute('role','alert')"), 'error banner is an alert');
ok(idx.includes('w/544'), 'fit zoom capped by app width');

/* ---- CSS v13 ---- */
for (const s of ['prefers-reduced-motion:reduce', ':focus-visible', 'min-height:44px',
                 'backdrop-filter:none!important', 'Noto Color Emoji',
                 'body.matchOn #gearH{display:none!important}'])
  ok(idx.includes(s), 'css: ' + s);

/* ---- save/load/render hardening ---- */
ok(idx.includes("['hub','profile','table','shop','history'].includes(S.tab)"), 'corrupt tab whitelisted');
ok(idx.includes('Number.isFinite(v)?cl(v,a,b):d'), 'Infinity values clamped on load');
ok(idx.includes('_saveCache'), 'unchanged save writes skipped');
ok(idx.includes("addEventListener('pagehide'"), 'pagehide flush');
ok(idx.includes('S.wardrobe'), 'wardrobe state normalised on load');
ok((idx.match(/id="hr"/g) || []).length === 1, 'duplicate #hr id gone');
ok(idx.includes('id="avhr"'), 'avatar hair chips renamed');

/* ---- HUD throttles (was DOM write per physics substep) ---- */
ok(idx.includes('sf.__v!==_sv'), 'stamina fill writes on change only');
ok(idx.includes('fx.__on!==slow'), 'slow-mo overlay toggles on change only');
ok(idx.includes('_eh.__t!==_h0'), 'score text writes on change only');
ok(idx.includes('b.__st!==_st'), 'power button style on state change only');

/* ---- settings modal ---- */
ok(idx.includes("setAttribute('aria-modal','true')"), 'settings is a modal dialog');
ok(idx.includes('_setPrevPause'), 'settings restores previous pause state');
ok(idx.includes('_setReturnFocus'), 'settings returns focus');
ok(idx.includes('role="tablist"'), 'settings tabs labelled');
ok(!idx.includes('setInterval(()=>{const live='), 'gear 300ms poll removed');
ok(idx.includes('1800000'), 'SW update check relaxed from 60s');

/* ---- chrome emoji stripped, content emoji kept ---- */
ok(!/<h3>💼 مكتبك/.test(idx) && idx.includes('<h3>مكتبك</h3>'), 'office heading text-only');
ok(!/<button[^>]*>🎮 مباراة سريعة/.test(idx), 'quick match button text-only');
ok(idx.includes('aria-hidden="true"'), 'tile icons decorative for AT');

/* ---- ui4 ---- */
ok(!ui4.includes("backdropFilter='blur(3px)'"), 'no backdrop blur on touch buttons');
ok(ui4.includes('CTL11.pressKind'), 'ui4 uses shared pressKind');
ok(ui4.includes('lostpointercapture'), 'lost capture ends press (no stuck sprint)');
ok(ui4.includes("e.key==='Escape'&&edit"), 'control editor closes on Escape');
ok(ui4.includes("b.__pid='kbd'"), 'keyboard Space/Enter activates buttons');
ok(ui4.includes('aria-label="الحجم"'), 'editor sliders labelled');
ok(ui4.includes('_tries>20'), 'init polling stops');

/* ---- save-io ---- */
ok(sio.includes('fmt:3') && sio.includes('sum:sum('), 'export carries checksum');
ok(sio.includes('بصمة التحقق لا تطابق'), 'corrupt import rejected by checksum');
ok(sio.includes('rawKs.length>200'), 'import element cap');
ok(sio.includes('SIO.usage'), 'storage usage readout');
ok(!/[⬇📋⬆↩]/.test(sio), 'save panel emoji-free');
/* checksum round-trip in a sandbox */
{
  const store = { legend_career_v1: '{"a":1}', other_app: 'x' };
  const ls = { get length() { return Object.keys(store).length; },
    key: i => Object.keys(store)[i], getItem: k => store[k] ?? null,
    setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const sandbox = { window: {}, localStorage: ls, document: { createElement: () => ({}), body: { appendChild() {} }, getElementById: () => null },
    navigator: {}, Blob, URL, confirm: () => true, toast: () => {}, setTimeout, console };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox); vm.runInContext(sio, sandbox);
  const snap = sandbox.SIO._snap();
  ok(snap.legend_career_v1 === '{"a":1}' && !('other_app' in snap), 'snap only own keys');
  ok(sandbox.SIO._sum('abc') === sandbox.SIO._sum('abc') && sandbox.SIO._sum('abc') !== sandbox.SIO._sum('abd'), 'checksum stable + sensitive');
}

/* ---- ui7 negotiation + wardrobe ---- */
ok(!ui7.includes('--fc-trophy'), 'unused 9.8KB data-URI removed');
ok(ui7.includes('_loadTo'), 'negotiation load timeout');
ok(ui7.includes("e.key==='Escape'"), 'negotiation Escape exits');
ok(ui7.includes("matchMedia('(pointer:coarse)').matches)?1.5:2"), 'pixel ratio capped on tablet');
ok(ui7.includes('ST.fps===30'), 'negotiation respects 30fps setting');
ok(ui7.includes('window.WARD13'), 'wardrobe module exported');
ok(idx.includes('WARD13.mount(app)'), 'wardrobe mounted in career office');
{
  const el = () => ({ style: {}, setAttribute() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [] });
  const sandbox = { console, setTimeout, clearTimeout, requestAnimationFrame: f => f(),
    document: { createElement: el, head: { appendChild() {} }, body: { appendChild() {} },
      addEventListener() {}, querySelectorAll: () => [], getElementById: () => null },
    localStorage: { getItem: () => null, setItem() {} },
    matchMedia: () => ({ matches: false }), fmtMoney: v => '$' + v, save: () => {}, toast: () => {} };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  sandbox.S = { money: 5000, morale: 60, fame: 0, wardrobe: { owned: ['bogus', 'stripes-red', 'stripes-red'], eq: 'nope' } };
  vm.createContext(sandbox); vm.runInContext(ui7, sandbox);
  const W = sandbox.WARD13;
  ok(W && W.items.length === 8, 'wardrobe has 8 pieces');
  ok(new Set(W.items.map(i => i.id)).size === 8, 'wardrobe ids unique');
  ok(W.items.every(i => i.pat >= 0 && i.pat <= 3 && /^#[0-9a-f]{6}$/i.test(i.c) && i.price >= 0), 'wardrobe items valid kit/pattern/price');
  const st = W._state();
  ok(st.owned.includes('home-green') && st.owned.includes('stripes-red') && !st.owned.includes('bogus'), 'wardrobe state sanitised');
  ok(st.eq === null, 'invalid equipped piece cleared');
}

/* ---- cache bust only edited files ---- */
for (const f of ['controls-v11.js', 'ui4.js', 'ui7.js', 'save-io.js'])
  ok(idx.includes(f + '?v=20261223-13'), f + ' cache bumped to v13');

console.log(`football-v13-ui: ${n} checks passed`);
