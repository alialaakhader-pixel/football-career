import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const idx = read('index.html'), ui4 = read('ui4.js'), ui7 = read('ui7.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

/* ---- syntax: every inline classic script + edited files compile ---- */
const re = /<script(?![^>]*\bsrc=)(?![^>]*type="importmap")[^>]*>([\s\S]*?)<\/script>/g;
let m, inline = 0;
while ((m = re.exec(idx))) { new vm.Script(m[1]); inline++; }
ok(inline >= 8, `inline scripts compile (${inline})`);
for (const [name, src] of [['ui4.js', ui4], ['ui7.js', ui7], ['controls-v11.js', read('controls-v11.js')]])
  { new vm.Script(src); ok(true, name + ' compiles'); }

/* ---- touch cluster geometry: parse the v12 media blocks, no overlaps ---- */
function block(orient) {
  const v12 = idx.indexOf('/* ===== v12 UI');
  const start = idx.indexOf(`@media (orientation:${orient}){\n#joy{left:`, v12);
  assert.ok(start > 0, orient + ' v12 block present');
  return idx.slice(start, idx.indexOf('\n}', start));
}
function boxes(css, W) {
  const out = {};
  for (const id of ['joy', 'bShoot', 'bPass', 'bThrough', 'bSwitch', 'bRun', 'bSk1', 'bSk2', 'bSlow']) {
    const r = new RegExp('#' + id + '\\{([^}]*)\\}').exec(css);
    assert.ok(r, id + ' rule');
    const d = r[1], num = k => { const x = new RegExp(k + ':(?:calc\\()?(\\d+)px').exec(d); return x ? +x[1] : null; };
    const w = num('width'), hgt = num('height'), bottom = num('bottom');
    const left = num('left'), right = num('right');
    const x = left != null ? left : W - right - w;
    /* stick carries the default -46px lift from ui4 DEF.joy.y */
    const y = bottom + (id === 'joy' ? 46 : 0);
    out[id] = { x, y, w, h: hgt };
  }
  return out;
}
function noOverlap(css, W, label) {
  const b = boxes(css, W), ids = Object.keys(b);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = b[ids[i]], c = b[ids[j]];
    const hit = a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h;
    ok(!hit, `${label}: ${ids[i]} does not overlap ${ids[j]}`);
  }
  return b;
}
const land = noOverlap(block('landscape'), 844, 'landscape 844');
const port = noOverlap(block('portrait'), 360, 'portrait 360');
ok(land.joy.w <= 118 && port.joy.w <= 104, 'stick smaller than v11 (148/118)');
ok(land.bShoot.w <= 84 && land.bPass.w <= 68 && land.bSk1.w <= 64, 'landscape buttons shrunk');
ok(port.bShoot.w <= 76, 'portrait shoot shrunk');

/* ---- HUD de-clutter ---- */
ok(idx.includes('body #staminaHud{top:82px!important}'), 'stamina bar below LIVE pill, not on it');
ok(idx.includes('#mh1,#mh2{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis'),
  'team names ellipsize instead of pushing the score out');
ok((idx.match(/id="mh0"/g) || []).length === 1, 'exactly one score element in index');
ok(idx.includes('#mo canvas:not(#mc):not(#m3):not(#fplusWeather)'),
  'extra match canvas (minimap) moved off bottom-centre');
ok(idx.includes('right:10px!important') && idx.includes('top:112px!important'),
  'minimap pinned top-right');
for (const sel of ['#mq{top:52px!important}', '#mqq{top:104px!important}',
                   'body #gearM{top:156px!important}', '#mqc{top:200px!important}',
                   'body #bCfg{top:252px!important}'])
  ok(idx.includes(sel), 'left HUD column spaced: ' + sel);

/* ---- rainbow flick is labelled, faces fit smaller buttons ---- */
ok(ui4.includes('ctxsub') && ui4.includes('رينبو مطولًا'), 'skill button shows rainbow hold hint');
ok(ui4.includes('اضغط مطولًا للرينبو فليك'), 'rainbow hint in aria-label');
ok(ui4.includes('.ctxico svg{width:22px') && ui4.includes('.ctxlbl{font-size:11.5px'),
  'icon+label shrunk to fit');
ok(ui4.includes('FW=84,FH=58'), 'flick pills wide enough for long Arabic labels');
ok(ui4.includes('_cl(c.s,.6,1.35,1)') && ui4.includes('_cl(C.joy.s,.6,1.4,1)'),
  'saved scale clamped so custom layouts cannot re-overlap');

/* ---- modals scroll, start button sticky ---- */
ok(idx.includes('#setov .card{max-height:calc(100dvh - 20px)!important;overflow-y:auto!important'),
  'settings modal capped + scrolls');
ok(idx.includes('position:sticky;top:-14px'), 'settings header/close sticky while scrolling');
ok(idx.includes('#go{position:sticky;bottom:12px'), 'start-career button sticky, never clipped');
ok(ui4.includes('max-height:calc(100dvh - 12px);overflow-y:auto'),
  'control-customise panel capped + scrolls');
ok(ui7.includes('max-height:calc(100dvh - 64px);overflow-y:auto'),
  'negotiation dialogue capped + scrolls');
ok(ui7.includes('.end7{') && ui7.includes('overflow-y:auto;overscroll-behavior:contain}'),
  'negotiation end screen scrolls');

/* ---- menus: compact hero/tiles, wrapping text, floating buttons ---- */
ok(idx.includes('.gh-card{transform:scale(.92)'), 'hero card no longer blown up 1.18x');
ok(idx.includes('.tile{padding:10px 6px}') && idx.includes('.tile span{font-size:26px}'),
  'tiles compact');
ok(idx.includes('.row>*,.grid2>*,.grid3>*{min-width:0}'), 'grid cells can shrink/wrap');
ok(idx.includes('body #el6Build{left:auto;right:12px'), 'version pill off the life button');
ok(idx.includes('body.matchOn #el6Build{display:none}'), 'version pill hidden during match');
ok(idx.includes('body #lifeOpen{bottom:calc(148px'), 'life button above gear, off the nav');

/* ---- intro/presentation: clean text, no emoji-as-logo in chrome ---- */
ok(!/<button data-t="(hub|profile|table|shop|history|home|squad|packs|tasks|career)"><span>/.test(idx),
  'nav is text-only');
ok(idx.includes('letter-spacing:3px">EL6</div><h1'), 'start hero uses EL6 badge, not clip-art');
ok(!idx.includes('font-size:60px">⚽') && !idx.includes('font-size:54px;margin-top:8px">⚽'),
  'no giant ball emoji in hero/loading');
ok(!idx.includes('📱</div>'), 'rotate hint is a CSS phone outline');
ok(!ui7.includes('var(--fc-trophy)!important') && !ui7.includes('),var(--fc-ball)'),
  'negotiation screens drop blurry stadium clip-art background');

/* ---- cache bump only for edited files ---- */
ok(idx.includes('ui4.js?v=20261222-12') && idx.includes('ui7.js?v=20261222-12'),
  'ui4/ui7 cache bumped to -12');
ok(idx.includes('controls-v11.js?v=20261222-11'), 'controls-v11 untouched, cache kept');

console.log(`football-v12-ui: ${n} checks passed`);
