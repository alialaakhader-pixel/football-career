// Wardrobe checks (run: node tests/wardrobe.test.mjs)
// Loads wardrobe.js in a fake environment (no DOM) and verifies catalog richness,
// save/reload + migration, coin purchase (live U and storage fallback), fame/popularity
// locks, sanitize, outfit API, generated SVG, and the life-areas home_wardrobe hook.
import fs from 'node:fs';
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL'), name, extra); if (!cond) fails++; };

const src = fs.readFileSync(new URL('../wardrobe.js', import.meta.url), 'utf8');
ok('no external assets (no http urls)', !/https?:\/\//.test(src));

class FakeStorage {
  constructor(seed = {}) { this.map = new Map(Object.entries(seed)); }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null }
  setItem(k, v) { this.map.set(k, String(v)) }
}
let seq = 0;
async function loadWardrobe() {
  const code = Buffer.from(src + '\n//load-' + (++seq)).toString('base64');
  await import('data:text/javascript;base64,' + code);
  return globalThis.WARDROBE;
}
function resetGlobals(seed = {}) {
  for (const k of ['U', 'S', 'saveU', 'AVATAR', '__lifeDebug', 'WARDROBE', 'LIFE_AREAS', 'document'])
    delete globalThis[k];
  globalThis.localStorage = new FakeStorage(seed);
  globalThis.CustomEvent = class { constructor(type, opts) { this.type = type; this.detail = opts && opts.detail } };
  globalThis.__events = [];
  globalThis.dispatchEvent = e => { globalThis.__events.push(e); return true };
}

// ---------- 1) catalog ----------
resetGlobals();
let WD = await loadWardrobe();
const cat = WD.catalog();
ok('catalog has 30+ items', cat.length >= 30, 'n=' + cat.length);
ok('ids unique', new Set(cat.map(i => i.id)).size === cat.length);
for (const c of ['match', 'tee', 'hoodie', 'suit', 'training', 'bottom', 'shoes', 'accessories'])
  ok('category present with 2+ items: ' + c, cat.filter(i => i.cat === c).length >= 2,
     'n=' + cat.filter(i => i.cat === c).length);
for (const kind of ['cap', 'glasses', 'watch', 'bag'])
  ok('accessory kind present: ' + kind, cat.some(i => i.kind === kind));
ok('all colors are hex', cat.every(i => ['primary', 'secondary', 'accent'].every(k => /^#[0-9a-f]{6}$/i.test(i.colors[k]))));
ok('patterns valid', cat.every(i => ['solid', 'stripes', 'hoops', 'halves', 'gradient', 'dots', 'check', 'camo', 'bolt', 'pinstripe', 'sash', 'waves', 'chevron', 'argyle'].includes(i.pattern)));
ok('slots valid + top cats map to top slot', cat.every(i =>
  ['top', 'bottom', 'shoes', 'head', 'face', 'wrist', 'bag', 'neck'].includes(i.slot) &&
  (!['match', 'tee', 'hoodie', 'suit', 'training'].includes(i.cat) || i.slot === 'top')));
ok('prices balanced vs economy (200..3000)', cat.every(i => !i.unlock.coins || (i.unlock.coins >= 200 && i.unlock.coins <= 3000)));
ok('some free / some coins / some fame / some pop',
   cat.some(i => !i.unlock.coins && !i.unlock.fame && !i.unlock.pop) &&
   cat.some(i => i.unlock.coins) && cat.some(i => i.unlock.fame) && cat.some(i => i.unlock.pop));
ok('every slot has a free item', ['top', 'bottom', 'shoes', 'head'].every(s =>
  cat.some(i => i.slot === s && !i.unlock.coins && !i.unlock.fame && !i.unlock.pop)));

// ---------- 2) defaults, equip, persistence across reload ----------
let outfit = WD.getOutfit();
ok('default outfit complete', outfit.slots.top && outfit.slots.bottom && outfit.slots.shoes && outfit.colors.top);
ok('open() without DOM returns false, no throw', WD.open() === false && WD.isOpen() === false);
let seen = [];
const off = WD.onChange(o => seen.push(o));
let r = WD.equip('tee_black');
ok('equip free item ok', r.ok && WD.getOutfit().slots.top.id === 'tee_black');
ok('onChange + wardrobe:change fired', seen.length === 1 && seen[0].slots.top.id === 'tee_black' &&
   globalThis.__events.some(e => e.type === 'wardrobe:change' && e.detail.slots.top.id === 'tee_black'));
off(); WD.equip('tee_white');
ok('onChange unsubscribe works', seen.length === 1);
WD.equip('cap_navy');
ok('accessory equip', WD.getOutfit().slots.head.id === 'cap_navy');
r = WD.equip('cap_navy');
ok('accessory second tap unequips', r.ok && r.unequipped && WD.getOutfit().slots.head === null);
ok('unknown item rejected', WD.equip('nope').ok === false && WD.buy('nope').ok === false);
WD.equip('hoodie_navy');
WD = await loadWardrobe(); // reload against same storage
ok('equipped survives reload', WD.getOutfit().slots.top.id === 'hoodie_navy');
ok('saved under el6_wardrobe_v1', !!globalThis.localStorage.getItem('el6_wardrobe_v1'));

// ---------- 3) coin purchase: live U + saveU ----------
resetGlobals();
globalThis.U = { coins: 1000, cards: [1, 2] };
let savedU = 0; globalThis.saveU = () => { savedU++ };
WD = await loadWardrobe();
ok('coins() reads live U', WD.coins() === 1000);
ok('locked coin item cannot equip', WD.equip('match_red').ok === false);
r = WD.buy('match_red'); // 600
ok('buy deducts once + saveU called', r.ok && globalThis.U.coins === 400 && savedU === 1, JSON.stringify(r));
r = WD.buy('match_red');
ok('re-buy owned is free no-op', r.ok && r.alreadyOwned && globalThis.U.coins === 400);
ok('bought item equips + syncs AVATAR.kit', WD.equip('match_red').ok &&
   JSON.parse(globalThis.localStorage.getItem('legend_av_v1')).kit === '#c81e2b');
r = WD.buy('suit_burgundy'); // 1600 > 400
ok('insufficient coins rejected, no deduction', !r.ok && r.reason === 'insufficient-coins' && globalThis.U.coins === 400);
ok('lock message clear (Arabic + numbers)', /تحتاج/.test(WD.unlockInfo('suit_burgundy').msg) && WD.unlockInfo('suit_burgundy').msg.includes('1600'));

// ---------- 4) coin purchase: storage fallback preserves legend_ut_v1 ----------
resetGlobals({ legend_ut_v1: JSON.stringify({ coins: 500, cards: [{ id: 'x' }], lvl: 3 }) });
WD = await loadWardrobe();
r = WD.buy('tee_sunset'); // 350
const ut = JSON.parse(globalThis.localStorage.getItem('legend_ut_v1'));
ok('storage-fallback buy deducts + preserves other fields', r.ok && ut.coins === 150 && ut.lvl === 3 && ut.cards.length === 1);
resetGlobals();
WD = await loadWardrobe();
ok('no economy at all: coins null, buy refused safely', WD.coins() === null && WD.buy('tee_sunset').ok === false);

// ---------- 5) fame / popularity gates ----------
resetGlobals({ el6_life_v1: JSON.stringify({ popularity: 50, xp: 10, cash: 250 }) });
WD = await loadWardrobe();
ok('fame item locked at fame 0 with message', !WD.isUnlocked('match_gold') && /شهرة/.test(WD.unlockInfo('match_gold').msg));
ok('pop item locked at pop 50', !WD.isUnlocked('tee_camo') && /شعبية/.test(WD.unlockInfo('tee_camo').msg));
globalThis.S = { fame: 30 };
ok('fame 30 unlocks gold shirt (25)', WD.isUnlocked('match_gold') && WD.equip('match_gold').ok);
ok('fame item not for sale', WD.buy('suit_white').ok === false);
globalThis.localStorage.setItem('el6_life_v1', JSON.stringify({ popularity: 350 }));
ok('pop 350 unlocks elite training (300)', WD.isUnlocked('train_elite'));

// ---------- 6) sanitize / migration ----------
const san = WD.sanitize;
ok('sanitize null/garbage -> defaults', san(null).equipped.top === 'match_home' && san('x').equipped.shoes === 'shoes_white');
ok('sanitize legacy {outfit} shape', san({ outfit: { top: 'tee_black' } }).equipped.top === 'tee_black');
ok('sanitize unknown id + wrong slot fall back', san({ equipped: { top: 'nope', bottom: 'tee_black' } }).equipped.top === 'match_home' &&
   san({ equipped: { bottom: 'tee_black' } }).equipped.bottom === 'bottom_jeans');
ok('sanitize filters owned + grandfathers equipped',
   JSON.stringify(san({ equipped: { top: 'match_gold' }, owned: ['nope', 'tee_black', 'tee_black'] }).owned.sort()) ===
   JSON.stringify(['bottom_jeans', 'match_gold', 'shoes_white', 'tee_black']));
resetGlobals({ legend_av_v1: JSON.stringify({ on: true, skin: '#c68642', hair: '#151515', style: 0, kit: '#0d7a3e', num: 9, name: 'نجم' }) });
WD = await loadWardrobe();
ok('first run matches AVATAR.kit color to match shirt', WD.getOutfit().slots.top.id === 'match_green');
WD.equip('match_home');
const av = JSON.parse(globalThis.localStorage.getItem('legend_av_v1'));
ok('AVATAR.kit sync preserves other fields', av.kit === '#123a8f' && av.name === 'نجم' && av.num === 9 && av.skin === '#c68642');

// ---------- 7) outfit API + generated SVG ----------
resetGlobals({ legend_av_v1: JSON.stringify({ skin: '#c68642', hair: '#151515', style: 0, num: 68 }) });
globalThis.U = { coins: 5000 }; globalThis.saveU = () => {};
WD = await loadWardrobe();
WD.buy('suit_black'); WD.equip('suit_black'); WD.buy('glasses_black'); WD.equip('glasses_black');
outfit = WD.getOutfit();
ok('getOutfit suit shape (isSuit + tie color)', outfit.isSuit && outfit.topCat === 'suit' && outfit.colors.tie === '#c81e2b' &&
   outfit.colors.top === '#14161c' && outfit.slots.face.id === 'glasses_black');
const svg = WD.previewSVG();
ok('previewSVG is svg with suit+tie+glasses colors', svg.startsWith('<svg') && svg.includes('#14161c') && svg.includes('#c81e2b'));
WD.equip('match_home');
const svg2 = WD.previewSVG();
ok('previewSVG reflects change + shirt number', svg2.includes('#123a8f') && svg2.includes('>68<') && svg2 !== svg);
ok('pattern def generated for stripes', svg2.includes('<pattern'));
ok('thumbSVG per slot/kind', ['match_home', 'bottom_jeans', 'shoes_white', 'cap_navy', 'glasses_black', 'watch_sport', 'bag_backpack']
  .every(id => WD.thumbSVG(id).startsWith('<svg')));
ok('thumbSVG unknown -> empty', WD.thumbSVG('nope') === '');
const rnd = WD.randomize();
ok('randomize picks only unlocked', ['top', 'bottom', 'shoes'].every(s => rnd.slots[s] && WD.isUnlocked(rnd.slots[s].id)));

// ---------- 8) life-areas home_wardrobe hook ----------
const laSrc = fs.readFileSync(new URL('../life-areas.js', import.meta.url), 'utf8');
async function loadAreas() {
  const code = Buffer.from(laSrc + '\n//la-' + (++seq)).toString('base64');
  await import('data:text/javascript;base64,' + code);
  return globalThis.LIFE_AREAS;
}
resetGlobals({ el6_life_v1: JSON.stringify({ xp: 0, level: 1, cash: 250, popularity: 0 }) });
let opened = 0;
globalThis.WARDROBE = { open: () => { opened++; return true } };
let LA = await loadAreas();
r = LA.interact('home_wardrobe');
ok('wardrobe area delegates to WARDROBE.open', r.ok && r.delegated && opened === 1);
r = LA.interact('home_wardrobe');
ok('wardrobe reopens freely (no cooldown, no XP farming)', r.ok && opened === 2 &&
   JSON.parse(globalThis.localStorage.getItem('el6_life_v1') || '{}').xp !== 24);
resetGlobals({ el6_life_v1: JSON.stringify({ xp: 0, level: 1, cash: 250, popularity: 0 }) });
LA = await loadAreas(); // no WARDROBE
r = LA.interact('home_wardrobe');
ok('without WARDROBE: legacy reward fallback intact', r.ok && !r.delegated && r.changes.xp === 12);

// ---------- 9) توسعة: خانة رقبة + قطع أغنى + أطقم + لقطة AVATAR ----------
resetGlobals();
WD = await loadWardrobe();
const cat2 = WD.catalog();
ok('catalog richer (70+)', cat2.length >= 70, 'n=' + cat2.length);
ok('neck slot items (chains/scarf)', cat2.filter(i => i.slot === 'neck').length >= 4);
for (const kind of ['beanie', 'headband', 'flatcap', 'necklace', 'scarf', 'bracelet'])
  ok('new kind present: ' + kind, cat2.some(i => i.kind === kind));
for (const pat of ['pinstripe', 'sash', 'waves'])
  ok('new pattern used: ' + pat, cat2.some(i => i.pattern === pat));
ok('every category 5+ items', ['match','tee','hoodie','suit','training','bottom','shoes','accessories']
  .every(c => cat2.filter(i => i.cat === c).length >= 5));
ok('old save without neck migrates empty',
  WD.sanitize({ equipped: { top: 'tee_black' }, owned: ['tee_black'] }).equipped.neck === null);
ok('neck wrong-slot id falls back', WD.sanitize({ equipped: { neck: 'tee_black' } }).equipped.neck === null);
ok('thumbSVG new kinds', ['beanie_grey','headband_red','flatcap_brown','chain_gold','scarf_club','bracelet_leather']
  .every(id => WD.thumbSVG(id).startsWith('<svg')));

resetGlobals({ legend_av_v1: JSON.stringify({ on:true, skin:'#c68642', hair:'#151515', style:0, kit:'#26c06a', num:9, name:'نجم' }) });
globalThis.U = { coins: 5000 }; globalThis.saveU = () => {};
WD = await loadWardrobe();
WD.buy('chain_gold'); WD.equip('chain_gold');
let avSnap = JSON.parse(globalThis.localStorage.getItem('legend_av_v1'));
ok('AVATAR.outfit snapshot has neck, kit untouched by accessory',
  avSnap.outfit && avSnap.outfit.neck === 'chain_gold' && avSnap.kit === '#26c06a' &&
  avSnap.outfit.colors.neck === '#d7ad55' && avSnap.name === 'نجم');
WD.equip('match_sky');
ok('locked match shirt refused before buy', WD.getOutfit().slots.top.id !== 'match_sky');
WD.buy('match_sky'); WD.equip('match_sky');
avSnap = JSON.parse(globalThis.localStorage.getItem('legend_av_v1'));
ok('match equip syncs kit + outfit topCat/pattern scene hint',
  avSnap.kit === '#7ec8f7' && avSnap.outfit.top === 'match_sky' &&
  WD.getOutfit().scene.match.pattern === 'sash');
WD.equip('chain_gold');
avSnap = JSON.parse(globalThis.localStorage.getItem('legend_av_v1'));
ok('unequip neck clears snapshot', avSnap.outfit.neck === null && WD.getOutfit().slots.neck === null);

WD.buy('suit_charcoal'); WD.equip('suit_charcoal');
outfit = WD.getOutfit();
ok('scene hints: press suit+tie, life top, expanded colors',
  outfit.scene.press.isSuit && outfit.scene.press.tie === '#c0c4c8' &&
  outfit.scene.life.top === '#2e3440' && 'neck' in outfit.colors && 'bottomSecondary' in outfit.colors);

resetGlobals();
globalThis.U = { coins: 0 }; globalThis.saveU = () => {};
WD = await loadWardrobe();
ok('sets listed 6+', WD.sets().length >= 6 && WD.sets().every(x => x.info && x.items));
const pressInfo = WD.setInfo('press');
ok('press set reports locked pieces', pressInfo.ok && !pressInfo.complete &&
  pressInfo.locked.includes('shoes_black_formal') && pressInfo.ready.includes('suit_navy'));
let setEvents = 0; WD.onChange(() => setEvents++);
r = WD.equipSet('street');
ok('equipSet applies free, skips locked, one event',
  r.ok && r.applied.includes('hoodie_navy') && r.skipped.includes('chain_silver') &&
  WD.getOutfit().slots.top.id === 'hoodie_navy' && WD.getOutfit().slots.head.id === 'cap_navy' &&
  setEvents === 1, JSON.stringify(r.skipped));
ok('equipSet unknown rejected', WD.equipSet('nope').ok === false && WD.setInfo('nope').ok === false);
avSnap = JSON.parse(globalThis.localStorage.getItem('legend_av_v1'));
ok('equipSet syncs AVATAR.outfit', avSnap.outfit.top === 'hoodie_navy' && avSnap.outfit.head === 'cap_navy');

globalThis.U.coins = 5000;
WD.buy('scarf_club'); WD.equip('scarf_club');
WD.buy('beanie_grey'); WD.equip('beanie_grey');
let svgNeck = WD.previewSVG();
ok('previewSVG draws scarf + beanie colors', svgNeck.includes('#123a8f') && svgNeck.includes('#8b97a6'));
resetGlobals({ legend_av_v1: JSON.stringify({ skin:'#c68642', hair:'#151515', style:0, num:10,
  face:{ jaw:.5, hairCut:0 } }) });
globalThis.FACE_EDITOR = { faceSVG: () => '<svg viewBox="0 0 100 110" data-face-portrait="1"></svg>' };
WD = await loadWardrobe();
ok('previewSVG embeds face-editor portrait when face saved',
  WD.previewSVG().includes('data-face-portrait'));
delete globalThis.FACE_EDITOR;

resetGlobals();
WD = await loadWardrobe();
const allIds = WD.catalog().map(i => i.id);
resetGlobals({ el6_wardrobe_v1: JSON.stringify({ v:1,
  equipped:{ top:'match_home', bottom:'bottom_jeans', shoes:'shoes_white', head:null, face:null, wrist:null, bag:null, neck:null },
  owned: allIds }) });
WD = await loadWardrobe();
let compat = true, sawOptionalEmpty = false, sawNeck = false;
for (let i = 0; i < 80; i++) {
  const o = WD.randomize();
  if (o.topCat === 'suit' && o.slots.bottom.kind !== 'pants') compat = false;
  if (o.topCat === 'match' && o.slots.bottom.kind !== 'shorts') compat = false;
  if (!o.slots.head || !o.slots.neck) sawOptionalEmpty = true;
  if (o.slots.neck) sawNeck = true;
}
ok('randomize coherent (suit->pants, match->shorts) x80', compat);
ok('randomize sometimes leaves optional empty, sometimes fills neck', sawOptionalEmpty && sawNeck);


// ---------- 10) توسعة تنوّع: نقوش/قطع/أطقم + لقطة patterns/kinds ----------
resetGlobals();
WD = await loadWardrobe();
const cat3 = WD.catalog();
ok('catalog richer (90+)', cat3.length >= 90, 'n=' + cat3.length);
for (const pat of ['chevron', 'argyle'])
  ok('new pattern used: ' + pat, cat3.filter(i => i.pattern === pat).length >= 2);
for (const kind of ['visor', 'bucket', 'bowtie', 'tie'])
  ok('new kind present: ' + kind, cat3.some(i => i.kind === kind));
ok('new free pieces exist (visor/hoodie)', ['visor_white', 'hoodie_sand'].every(id => {
  const i = cat3.find(x => x.id === id);
  return i && !i.unlock.coins && !i.unlock.fame && !i.unlock.pop;
}));
ok('thumbSVG new kinds', ['visor_white','bucket_khaki','bowtie_black','tie_red','match_chevron']
  .every(id => WD.thumbSVG(id).includes('<svg')));
ok('sets listed 10+', WD.sets().length >= 10);
ok('daily set complete for a new player', WD.setInfo('daily').complete === true);
r = WD.equipSet('daily');
ok('equipSet daily applies everything', r.ok && r.skipped.length === 0 &&
  WD.getOutfit().slots.top.id === 'tee_white' && WD.getOutfit().slots.head.id === 'cap_navy');
let o3 = WD.getOutfit();
ok('outfit patterns/kinds maps', o3.patterns.top === 'solid' && o3.kinds.head === 'cap' &&
  o3.patterns.neck === null && o3.scene.life.pattern === 'solid');

resetGlobals({ legend_av_v1: JSON.stringify({ on:true, skin:'#865434', hair:'#0d0d0d', style:33,
  kit:'#123a8f', num:7, name:'نجم', face:{ jaw:.4, hairCut:33 } }) });
globalThis.U = { coins: 5000 }; globalThis.saveU = () => {};
WD = await loadWardrobe();
WD.buy('match_chevron'); WD.equip('match_chevron');
WD.buy('bowtie_black'); WD.equip('bowtie_black');
avSnap = JSON.parse(globalThis.localStorage.getItem('legend_av_v1'));
ok('snapshot patterns/kinds + face/skin preserved',
  avSnap.outfit.patterns.top === 'chevron' && avSnap.outfit.kinds.neck === 'bowtie' &&
  avSnap.outfit.colors.topSecondary === '#ffd23f' && avSnap.face.hairCut === 33 &&
  avSnap.skin === '#865434' && avSnap.kit === '#123a8f');
WD.buy('visor_neon'); WD.equip('visor_neon');
ok('previewSVG draws visor + bowtie colours',
  WD.previewSVG().includes('#39ff88') && WD.previewSVG().includes('#14161c'));
ok('old wardrobe save with new ids migrates',
  WD.sanitize({ equipped: { top: 'match_chevron', neck: 'tie_red' }, owned: ['tie_red'] })
    .equipped.top === 'match_chevron');

resetGlobals({ el6_wardrobe_v1: JSON.stringify({ v:1,
  equipped:{ top:'match_home', bottom:'bottom_jeans', shoes:'shoes_white', head:null, face:null, wrist:null, bag:null, neck:null },
  owned: WD.catalog().map(i => i.id) }) });
WD = await loadWardrobe();
let neckCoherent = true;
for (let i = 0; i < 80; i++) {
  const o = WD.randomize();
  if (o.topCat === 'match' && o.kinds.neck && ['tie','bowtie','scarf'].includes(o.kinds.neck)) neckCoherent = false;
  if (o.topCat === 'suit' && o.kinds.neck === 'scarf') neckCoherent = false;
}
ok('randomize neck coherence (no tie/scarf on match kit) x80', neckCoherent);

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
