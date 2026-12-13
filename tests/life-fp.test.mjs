// Life first-person hands + diverse people checks (run: node tests/life-fp.test.mjs)
// Extracts the pure block (skin gradient, npcProfile, FP poses) from life-mode.js
// and verifies balanced skin tones, NPC diversity and a defensive LIFE_FP API.
import fs from 'node:fs';
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL'), name, extra); if (!cond) fails++; };

const src = fs.readFileSync(new URL('../life-mode.js', import.meta.url), 'utf8');
const pureM = src.match(/LIFE_FP_PURE_START \*\/([\s\S]*?)\/\* LIFE_FP_PURE_END/);
ok('pure block found', !!pureM);
const { LIFE_SKIN, LIFE_HAIR_STYLES, npcProfile, FP_POSES, FP_ACTIONS, normalizeFpAction } =
  eval('(() => {' + pureM[1] +
    '; return {LIFE_SKIN, LIFE_HAIR_STYLES, npcProfile, FP_POSES, FP_ACTIONS, normalizeFpAction}; })()');

// ---------- 1) balanced skin gradient ----------
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = h => { const [r, g, b] = rgb(h); return .3 * r + .59 * g + .11 * b; };
ok('8 skin tones', LIFE_SKIN.length === 8, LIFE_SKIN.join(' '));
ok('lightest is genuinely light', lum(LIFE_SKIN[0]) > .82, lum(LIFE_SKIN[0]).toFixed(3));
ok('darkest is deep but not black', lum(LIFE_SKIN[7]) > .08 && lum(LIFE_SKIN[7]) < .25,
  lum(LIFE_SKIN[7]).toFixed(3));
ok('luminance strictly decreasing', LIFE_SKIN.every((c, i) => i === 0 || lum(c) < lum(LIFE_SKIN[i - 1])));
ok('every tone warm (r>g>b, never grey/flat)',
  LIFE_SKIN.every(c => { const [r, g, b] = rgb(c); return r > g && g > b && r - b > .12; }));
ok('dark tones rich/saturated (r-b stays wide)',
  LIFE_SKIN.slice(5).every(c => { const [r, , b] = rgb(c); return r - b > .14; }),
  LIFE_SKIN.slice(5).map(c => (rgb(c)[0] - rgb(c)[2]).toFixed(2)).join(','));

// ---------- 2) NPC diversity: no repeated clone ----------
const first8 = Array.from({ length: 8 }, (_, i) => npcProfile(i));
ok('first 8 NPCs cover the whole skin gradient',
  new Set(first8.map(p => p.skin)).size === 8, first8.map(p => p.skinIdx).join(','));
ok('first 8 shirts all different', new Set(first8.map(p => p.shirt)).size === 8);
ok('hair styles varied in first 10 (>=6 cuts)',
  new Set(Array.from({ length: 10 }, (_, i) => npcProfile(i).hairStyle)).size >= 6,
  Array.from({ length: 10 }, (_, i) => npcProfile(i).hairStyle).join(','));
const combos = new Set(Array.from({ length: 24 }, (_, i) => {
  const p = npcProfile(i);
  return [p.skin, p.hairStyle, p.shirt, p.pants].join('|');
}));
ok('24 NPCs: no identical look repeated', combos.size === 24, 'unique=' + combos.size);
ok('height/build in human range',
  Array.from({ length: 40 }, (_, i) => npcProfile(i))
    .every(p => p.height >= .9 && p.height <= 1.1 && p.build >= .85 && p.build <= 1.2));
ok('builds and heights actually vary',
  new Set(first8.map(p => p.height.toFixed(2))).size >= 6 &&
  new Set(first8.map(p => p.build.toFixed(2))).size >= 6);
ok('profile is deterministic + defensive on bad input',
  JSON.stringify(npcProfile(3)) === JSON.stringify(npcProfile(3)) &&
  !!npcProfile(-5) && !!npcProfile(undefined) && !!npcProfile('x'));
ok('hair style list has bald/hat/long/afro variety',
  ['bald', 'hat', 'long', 'afro', 'bun', 'mohawk'].every(s => LIFE_HAIR_STYLES.includes(s)));

// ---------- 3) FP hand poses: hidden idle, visible interaction, screen-safe ----------
ok('idle hands fully lowered', FP_POSES.idle.raise === 0);
ok('ready pose partly raised near interactables',
  FP_POSES.ready.raise > .25 && FP_POSES.ready.raise < .55);
for (const a of ['reach', 'grab', 'hold', 'phone', 'door', 'sign', 'wave', 'gesture']) {
  const p = FP_POSES[a];
  ok(a + ': pose raised but not screen-blocking',
    !!p && p.raise >= .7 && p.raise <= 1 &&
    [p.center, p.fwdL, p.fwdR, p.curlL, p.curlR, p.liftL, p.liftR].every(v => v >= 0 && v <= 1));
}
ok('phone/sign hands come to centre (holding the prop)',
  FP_POSES.phone.center > .85 && FP_POSES.sign.center > .6);
ok('grab/door fingers actually grip', FP_POSES.grab.curlR > .8 && FP_POSES.door.curlR > .8);
ok('wave hand open and lifted', FP_POSES.wave.curlR < .15 && FP_POSES.wave.liftR > .8);
ok('FP_ACTIONS = interaction actions only',
  FP_ACTIONS.length === 8 && !FP_ACTIONS.includes('idle') && !FP_ACTIONS.includes('ready'));
ok('unknown action falls back to reach (defensive)',
  normalizeFpAction('sign') === 'sign' && normalizeFpAction('nope') === 'reach' &&
  normalizeFpAction(undefined) === 'reach' && normalizeFpAction(42) === 'reach');

// ---------- 4) LIFE_FP interface + wiring present & defensive ----------
ok('LIFE_FP exposed with documented API',
  /window\.LIFE_FP=\{/.test(src) &&
  ['showHands', 'hideHands', 'setFirstPerson', 'isFirstPerson', 'state', 'applyFace']
    .every(k => src.includes(k + ':')));
ok('showHands never throws (try/catch + pending outside FP)',
  /function showHands\(action,opts=\{\}\)\{\s*try\{/.test(src) && src.includes('fp.pending={action'));
ok('hands use avatar skin, not a fixed tone',
  src.includes('fpSkinColor()') && src.includes('av.skin') && !src.includes('0xb98261'));
ok('camera added to scene so FP hands render', src.includes('scene.add(camera)'));
ok('proximity raises ready hands; interact triggers actions',
  src.includes('fp.near=') && src.includes("showHands('door')") &&
  src.includes("showHands('phone',{hold:true})") && src.includes("'sign'"));
ok('FACE_EDITOR applied defensively to the user character',
  src.includes('window.FACE_EDITOR.applyTo(root,THREE)') &&
  /function applyFaceEditor\(root\)\{\s*try\{/.test(src) && src.includes('applyFaceEditor(player)'));
ok('old fixed NPC skin gone', !src.includes('0xc88f68'));
ok('seated NPCs + natural animation present',
  src.includes("mode:'sit'") && src.includes('function animatePerson'));
ok('no external assets added', !/https?:\/\//.test(src));

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
