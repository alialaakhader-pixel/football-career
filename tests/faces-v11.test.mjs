import assert from 'node:assert';
import fs from 'node:fs';
/* v11 faces: seeded identity, calibrated feature geometry, wider palettes,
   new NPC hairstyles, bounded texture cache. Pure logic is extracted from
   g3d.js itself so the test can never drift from the shipped code. */
const g3d = fs.readFileSync(new URL('../g3d.js', import.meta.url), 'utf8');
const pure = g3d.match(/\/\* FACE11-PURE-START[\s\S]*?\/\* FACE11-PURE-END \*\//);
assert.ok(pure, 'FACE11 pure block present');
const { HAIR_STYLES, HAIR_SEQ, SKIN_TONES, HAIR_TONES, IRIS_TONES,
        faceSeedFor, facePick, faceParams } =
  eval('(()=>{' + pure[0] + ';return {HAIR_STYLES,HAIR_SEQ,SKIN_TONES,HAIR_TONES,IRIS_TONES,faceSeedFor,facePick,faceParams}})()');

/* ---- palettes / styles ---- */
assert.equal(HAIR_STYLES.length, 21, '12 old + 6 procedural + 3 ready-made Quaternius hairstyles');
for (const s of ['buzz','quiff','curtain','flatTop','mullet','braids','qParted','qLong','qBuns'])
  assert.ok(HAIR_STYLES.includes(s), 'new style ' + s);
for (let i = 12; i <= 17; i++) {
  assert.ok(HAIR_SEQ.includes(i), 'HAIR_SEQ reaches style ' + i);
  assert.ok(g3d.includes(`style===${i}`), 'hairParts geometry for style ' + i);
  assert.ok(g3d.includes(`hs==='${HAIR_STYLES[i]}'`), 'fallback-rig geometry for ' + HAIR_STYLES[i]);
}
assert.equal(SKIN_TONES.length, 14, '14 skin tones');
const lum = h => { const n = parseInt(h.slice(1), 16);
  return (n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11; };
assert.ok(Math.max(...SKIN_TONES.map(lum)) - Math.min(...SKIN_TONES.map(lum)) > 170,
  'skin lightness range wider than v10 (was ~92)');
assert.ok(new Set(HAIR_TONES).size >= 18, 'hair colour variety');
assert.ok(IRIS_TONES.length >= 10, 'iris variety');

/* ---- seed stability: same player, same face, every match/preview ---- */
assert.equal(faceSeedFor('#d7263d', 9), faceSeedFor('#d7263d', 9), 'seed deterministic');
assert.notEqual(faceSeedFor('#d7263d', 9), faceSeedFor('#2456c8', 9), 'opponents differ');
assert.notEqual(faceSeedFor('#d7263d', 9), faceSeedFor('#d7263d', 10), 'teammates differ');
const av = { skin: '#c18454', hair: '#2e2118', style: 1, beard: true };
assert.equal(faceSeedFor('#26c06a', 9, av), faceSeedFor('#000000', 1, av),
  'avatar face follows avatar choices, not kit/number/creation order');
assert.notEqual(faceSeedFor('#26c06a', 9, av), faceSeedFor('#26c06a', 9, { ...av, style: 2 }),
  'changing avatar style changes the face seed');
assert.deepEqual(facePick(12345), facePick(12345), 'pick deterministic');
assert.deepEqual(faceParams(12345), faceParams(12345), 'params deterministic');

/* ---- one match: 22 players, all visibly different ---- */
const rows = [];
for (const hex of ['#d7263d', '#2456c8'])
  for (let num = 1; num <= 11; num++) {
    const seed = faceSeedFor(hex, num);
    rows.push({ seed, ...facePick(seed) });
  }
const distinct = k => new Set(rows.map(r => r[k])).size;
assert.equal(new Set(rows.map(r => r.skin + r.hair + r.style + r.beard)).size, 22,
  'every player a unique skin/hair/style/beard combination');
assert.ok(distinct('skin') >= 10, `skins in one match: ${distinct('skin')}`);
assert.ok(distinct('style') >= 10, `hairstyles in one match: ${distinct('style')}`);
assert.ok(distinct('hair') >= 10, `hair colours in one match: ${distinct('hair')}`);
assert.ok(distinct('beard') >= 3, `beard styles in one match: ${distinct('beard')}`);

/* ---- feature geometry stays on the painted face (centre 384, eyes +-21) ---- */
for (let i = 0; i < 500; i++) {
  const P = faceParams(faceSeedFor(i % 2 ? '#2456c8' : '#d7263d', 1 + (i % 97)));
  assert.ok(P.eyeDX > 19 && P.eyeDX < 23, 'eyes on the painted eye centres, not the nose bridge');
  assert.ok(P.eyeDX - P.browLen > 4, 'brows never merge into the centre');
  assert.ok(P.eyeY > 65 && P.eyeY < 70 && P.browY > 57 && P.browY < 62, 'eye/brow heights');
  assert.ok(P.noseY > 84 && P.noseY < 90 && P.noseW > 4 && P.noseW < 8, 'nose placement');
  assert.ok(P.mouthW > 9 && P.mouthW < 16 && P.mouthY > 97 && P.mouthY < 102, 'mouth placement');
  assert.ok(P.eyeW > P.eyeH && P.eyeH > 2.5, 'eye shape');
}

/* ---- marks/facial hair rates over 400 players ---- */
const c = {};
for (let i = 0; i < 400; i++) {
  const seed = faceSeedFor(i % 2 ? '#2456c8' : '#d7263d', 1 + (i % 97));
  const pk = facePick(seed), P = faceParams(seed);
  for (const k of ['freckles','mole','scar','wrinkles','greyFleck','unibrow'])
    c[k] = (c[k] || 0) + (P[k] ? 1 : 0);
  c['beard' + pk.beard] = (c['beard' + pk.beard] || 0) + 1;
  c['style' + pk.style] = (c['style' + pk.style] || 0) + 1;
}
for (const [k, lo, hi] of [['freckles', .18, .45], ['mole', .16, .42], ['scar', .05, .25],
                           ['wrinkles', .12, .35], ['greyFleck', .08, .30], ['unibrow', .01, .15],
                           ['beard0', .25, .48], ['beard1', .15, .38], ['beard2', .12, .35],
                           ['beard3', .03, .16], ['beard4', .01, .12]])
  assert.ok(c[k] / 400 >= lo && c[k] / 400 <= hi, `${k} rate ${c[k] / 400}`);
for (let i = 0; i < 21; i++) assert.ok(c['style' + i] > 0, 'style reachable: ' + HAIR_STYLES[i]);

/* ---- ready-made baked hair (Quaternius CC0 via Open Clutch hair.glb) ---- */
const bakedBlock = g3d.match(/const BAKED_HAIR=\{([\s\S]*?)\};/);
assert.ok(bakedBlock, 'BAKED_HAIR embedded');
const BAKED = eval('({' + bakedBlock[1] + '})');
assert.deepEqual(Object.keys(BAKED).sort(), ['beard','buzz','qBuns','qLong','qParted']);
let bakedBytes = 0;
for (const [k, b64] of Object.entries(BAKED)) {
  const buf = Buffer.from(b64, 'base64'); bakedBytes += buf.length;
  const verts = buf.readUInt16LE(0), tris = buf.readUInt16LE(2);
  assert.equal(buf.length, 4 + verts * 9 + tris * 6, k + ' pack size consistent');
  assert.ok(tris >= 700 && tris <= 1400, `${k} tris ${tris} (original hair mesh was 4844)`);
  let maxAbs = 0, minY = 9, maxY = -9;
  for (let i = 0; i < verts; i++) for (let a = 0; a < 3; a++) {
    const v = buf.readInt16LE(4 + i * 6 + a * 2) / 32767 * .4;
    maxAbs = Math.max(maxAbs, Math.abs(v));
    if (a === 1) { minY = Math.min(minY, v); maxY = Math.max(maxY, v); }
  }
  assert.ok(maxAbs < .36, k + ' inside head frame');
  if (k === 'beard') assert.ok(maxY < 0, 'beard sits below hair centre (jaw), front frame');
  else assert.ok(maxY > .05 && maxY < .16, k + ' top aligned near +.112');
  for (let i = 0; i < tris * 3; i++)
    assert.ok(buf.readUInt16LE(4 + verts * 9 + i * 2) < verts, k + ' indices in range');
}
assert.ok(bakedBytes < 80000, `baked hair total ${bakedBytes} bytes, no runtime download`);
assert.ok(g3d.includes("BAKED_STYLE={12:'buzz',18:'qParted',19:'qLong',20:'qBuns'}"), 'baked style map');
assert.ok(g3d.includes('attachHair(o,hst,beardStyle===2,hcol,hairMesh)'),
  'full beard uses the ready-made beard mesh');
assert.ok(g3d.includes('side:THREE.DoubleSide'), 'open hair shells render from both sides');

/* ---- wiring in g3d.js ---- */
assert.ok(!g3d.includes('eyeDX=2.4'), 'v10 misplaced-eye overlay gone');
assert.ok(g3d.includes('Math.min(255,sk[0]*f)'), 'skin recolour actually applied (v10 computed f and dropped it)');
assert.ok(g3d.includes('faceTex(bm,fSeed,skinHex,hcol,beardStyle)'), 'makeR face seeded by identity');
assert.ok(!g3d.includes('(kN*37+(num||0)*11)%997'), 'creation-order face seed gone');
assert.ok(g3d.includes('n.material.color.set(0xffffff)'), 'no double tint over the repaint');
assert.ok(g3d.includes('while(_faceC.size>36)'), 'face texture cache bounded');
assert.ok(g3d.includes('old.dispose()'), 'evicted face textures disposed');
assert.equal((g3d.match(/getImageData/g) || []).length >= 1, true);
const faceFn = g3d.slice(g3d.indexOf('function faceTex'), g3d.indexOf('\nfunction makeR('));
assert.equal((faceFn.match(/getImageData/g) || []).length, 1,
  'one full-map pass per player, no per-frame or repeated readback');
assert.ok(g3d.includes('Math.max(0,Math.min(6,Math.round(av.style)))'),
  'avatar picker styles 0-6 keep their meaning');
assert.ok(g3d.includes('facePick(faceSeedFor(hex,num,av))'), 'fallback rig uses the same identity');

/* ---- ready-made MakeHuman CC0 face patches ---- */
const patchB64 = g3d.match(/const FACE_PATCH_B64='([A-Za-z0-9+/=]+)'/);
assert.ok(patchB64, 'face patch atlas embedded');
const atlasBuf = Buffer.from(patchB64[1], 'base64');
assert.ok(atlasBuf.length > 8000 && atlasBuf.length < 30000, `atlas ${atlasBuf.length} bytes`);
assert.equal(atlasBuf[0], 0xff); assert.equal(atlasBuf[1], 0xd8); /* JPEG */
assert.ok(g3d.includes('loadFacePatches()'), 'patches decoded once during loadReal');
assert.ok(g3d.includes('facePatchIdx(seed,skinHex,P0)'), 'patch picked by skin depth/age');
assert.ok(g3d.includes("x.globalAlpha=.5"), 'patch blended under seeded features');

console.log('faces-v11: ALL PASS',
  `| match skins ${distinct('skin')} styles ${distinct('style')} hair ${distinct('hair')} beard ${distinct('beard')}`,
  `| freckles ${c.freckles}/400 scar ${c.scar}/400 full-beard ${c.beard2}/400`);
