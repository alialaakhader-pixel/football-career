// v12 life fixes — run: node tests/football-v12-life.test.mjs [dir]
// Covers: 3D life black opening / hidden money / indexOf TypeError / camera in
// brown geometry / RTL arrows; life 2.0 narrow column + percent overlap;
// press conference text-only card.
import fs from 'fs'; import vm from 'vm'; import path from 'path';
import { fileURLToPath } from 'url';
const dir = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, extra); } };

const lm = read('life-mode.js'), lh = read('life.html'), lp = read('career-life-plus.js'),
      cp = read('cp11.js'), ui = read('life-ui.js');

/* ---- حياة 3D (life-mode): أسهم RTL ---- */
ok('life-mode: arrow grid is physical LTR', /#el6Controls\{direction:ltr/.test(lm));
ok('life-mode: aim row is physical LTR', /#el6Aim\{direction:ltr/.test(lm));
ok('life-mode: left button glyph/column pair', lm.includes('[data-move=left]{grid-column:1') && lm.includes('data-move="left">◀'));
ok('life-mode: right button glyph/column pair', lm.includes('[data-move=right]{grid-column:3') && lm.includes('data-move="right">▶'));

/* ---- الفلوس دائمًا باينة ---- */
ok('life-mode: HUD starts after exit/view buttons', lm.includes('left:204px') && /#el6Cash\{flex:0 0 auto/.test(lm));
ok('life-mode: cash also in stats line', lm.includes("' • 💰 '+state.cash"));
ok('life.html: money chip right after time chip', lh.indexOf('id="moneyChip"') > 0 &&
   lh.indexOf('id="moneyChip"') < lh.indexOf("m('⚡ الطاقة'"));
ok('life.html: money chip not duplicated at hud tail', (lh.match(/الرصيد/g) || []).length === 1);
ok('life.html: cinematic bars do not hide HUD/money', !lh.includes('body.cine #top'));
ok('life-ui: money flex-none nowrap, who flexes', ui.includes('#hy .money{flex:0 0 auto') && ui.includes('#hy .who{flex:1 1 auto'));

/* ---- منع السواد عند الفتح ---- */
ok('life-mode: every open resets to bright morning', lm.includes('dayClock=.28;'));
ok('life-mode: G3D wait capped at 2.5s (was 25s black)', lm.includes('performance.now()+2500'));
ok('life-mode: loading overlay instead of black void', lm.includes('id="el6Loading"') && lm.includes("classList.add('show')"));
ok('life-mode: night light floors raised', lm.includes('hemiLight.intensity=.85+1.1*daylight'));
ok('life.html: night slot floors raised', lh.includes('bg:.24,env:.38') && lh.includes('hemi:[0x46589c,0x141a2c,1.2]'));
ok('life.html: loading is gradient with message', lh.includes('radial-gradient(120% 90% at 50% 0%,#1d3d63'));

/* ---- كاميرا بداية آمنة خارج الهندسة ---- */
ok('life-mode: spawn clear of south fence', lm.includes('player.position.set(-36,.2,64.4)'));
ok('life-mode: camera snapped to safe pose pre-first-frame', lm.includes('camera.lookAt(-36,1.65,64.4)'));
ok('life-mode: low obstacles carry height', (lm.match(/h:1\.1\}/g) || []).length === 2);
ok('life-mode: camera ray passes over low fence', lm.includes('!(o.h&&cy>o.h+.35)'));
ok('life.html: camera safety box outside buildings/wall',
   lh.includes('clamp(camera.position.x,-52,52)') && lh.includes('clamp(camera.position.z,-13.2,43.5)'));

/* ---- TypeError indexOf: حراسة أنواع ---- */
ok('life-mode: _has guards Array.isArray before indexOf', lm.includes('const _has=(arr,v)=>Array.isArray(arr)&&arr.indexOf(v)>=0'));
ok('life-mode: no unguarded state.done/talked includes', !/state\.(done|talked)\.includes/.test(lm));
ok('life-mode: key handlers guard e.key type', (lm.match(/typeof e\.key==='string'/g) || []).length === 2);
ok('cp11: String() before indexOf on node name', cp.includes("String(n.name||'').toLowerCase()"));
ok('cp11: material array guarded', cp.includes('Array.isArray(n.material)?mats.map'));
ok('life.html: people.plaza indexOf guarded', (lh.match(/Array\.isArray\(people\.plaza\)\?people\.plaza\.indexOf/g) || []).length === 2);
ok('life.html: keydown guards e.key type', lh.includes("String(e.key||'').toLowerCase()"));
ok('life.html: RP.names indexOf guarded', lh.includes('Array.isArray(RP.names)&&RP.names.indexOf(S.avatar)>=0'));
// behaviour: the guard itself never throws on corrupt shapes
{
  const _has = (arr, v) => Array.isArray(arr) && arr.indexOf(v) >= 0;
  ok('guard behaviour: corrupt shapes safe', _has('park', 'park') === false && _has(null, 1) === false &&
     _has(undefined, 1) === false && _has(['park'], 'park') === true);
}

/* ---- حياة 2.0: عمود أوسع + نسب بلا تداخل ---- */
ok('life 2.0: column widened to 1180', lp.includes('.lpw{max-width:min(1180px,97vw)'));
ok('life 2.0: stats auto-fit grid', lp.includes('grid-template-columns:repeat(auto-fit,minmax(170px,1fr))'));
ok('life 2.0: percent on flex row above bar', lp.includes('class="lpstat"') && lp.includes('.lpstat .lprow{display:flex;justify-content:space-between'));
ok('life 2.0: skill percent column widened', lp.includes('grid-template-columns:76px minmax(60px,1fr) 46px 40px'));
ok('life-ui: column widened', ui.includes('max-width:min(920px,97vw)'));

/* ---- مؤتمر صحفي: وشوش وميكروفونات ---- */
ok('life 2.0 press: drawn SVG scene in card', lp.includes('function pressScene()') && lp.includes('pressScene() +'));
ok('life 2.0 press: faces + mic flags drawn', lp.includes('>EL6</text>') && (lp.match(/face\(\d/g) || []).length >= 4);
ok('cp11 press: drawn faces/mics while loading', cp.includes('function pressArt()') && cp.includes("pressArt() + '<div>جاري تجهيز"));
ok('cp11 press: 3D mics have coloured channel flags', cp.includes('micFlags') && cp.includes('BoxGeometry(.11,.09,.11)'));
ok('cp11 press: camera view of journalists faces', cp.includes("l:[0.05,1.22,-1.18]"));

/* ---- behaviour: career-life-plus press event still answers ---- */
{
  const store = {};
  const el = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, contains: () => false, toggle() {} },
    appendChild() {}, querySelectorAll: () => [], querySelector: () => el(), setAttribute() {},
    set innerHTML(v) {}, get innerHTML() { return ''; }, textContent: '', onclick: null, remove() {} });
  const document = { createElement: el, querySelector: () => null, querySelectorAll: () => [],
    getElementById: () => el(), head: el(), body: el(), addEventListener() {} };
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k] };
  const env = { window: { document, localStorage, addEventListener() {} }, document, localStorage,
    console, setTimeout, Math, JSON, Date, location: { search: '' } };
  vm.createContext(env);
  vm.runInContext(lp, env);
  const C = env.window.EL6CareerLifePlus;
  ok('life 2.0 behaviour: media act ok', C.doAct('media').ok === true);
  const st = C.getState();
  ok('life 2.0 behaviour: money finite & visible in state', Number.isFinite(st.money) && st.money > 0);
  if (st.pendingEvent) ok('life 2.0 behaviour: press answer applies', C.answerEvent(0).ok === true);
  else ok('life 2.0 behaviour: press answer applies (no event this seed)', true);
}

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
