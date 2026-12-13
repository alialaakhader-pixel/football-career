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
ok('patterns valid', cat.every(i => ['solid', 'stripes', 'hoops', 'halves', 'gradient', 'dots', 'check', 'camo', 'bolt'].includes(i.pattern)));
ok('slots valid + top cats map to top slot', cat.every(i =>
  ['top', 'bottom', 'shoes', 'head', 'face', 'wrist', 'bag'].includes(i.slot) &&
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

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
