// Face-realism checks (run: node tests/realism-face.test.mjs)
// Extracts the pure FACE-REALISM block from g3d.js (painters, quality plan,
// LRU cache, merged-part specs) and runs it against a recording fake canvas
// ctx: no browser, no THREE. Wiring into makeR/makeQ/LOD is checked by
// source assertions, same style as characters/hair tests.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
const src = fs.readFileSync(new URL('../g3d.js', import.meta.url), 'utf8');
let fails = 0;
const ok = (name, cond, extra='') => { console.log((cond?'PASS':'FAIL'), name, extra); if(!cond) fails++; };

const tmp = path.join(os.tmpdir(), 'g3d-face-check.mjs');
fs.writeFileSync(tmp, src);
let syntax = true;
try { execFileSync(process.execPath, ['--check', tmp]); } catch(e) { syntax = false; }
ok('g3d.js syntax valid', syntax);

const blockM = src.match(/\/\* FACE-REALISM-BEGIN \*\/([\s\S]*?)\/\* FACE-REALISM-END \*\//);
ok('FACE-REALISM pure block found', !!blockM);
const F = eval('(() => {' + blockM[1] + `
 return {FACE_EYE_COLORS,faceRng,faceHexRGB,faceMixHex,faceLum,faceLipColor,
  faceEyeColor,faceDetailPlan,faceCacheGet,facePoreList,paintSkinDetail,
  paintSkinBump,paintSclera,paintIris,paintLip,paintBrow,paintStrands,
  FACE_ATLAS,FACE_ROUGH,faceAtlasRect,paintFaceAtlas,paintFaceRoughAtlas,
  facePartSpecs}; })()`);

// ---------- recording fake canvas ctx ----------
function fakeCtx() {
  const ops = [];
  const grad = kind => ({addColorStop: (o,c) => ops.push(kind + 'Stop ' + o + ' ' + c)});
  const ctx = {ops, fillStyle:'', strokeStyle:'', lineWidth:1, globalAlpha:1};
  for (const m of ['fillRect','beginPath','closePath','moveTo','lineTo',
      'quadraticCurveTo','bezierCurveTo','arc','ellipse','fill','stroke',
      'save','restore','clip'])
    ctx[m] = (...a) => ops.push(m + ' ' + a.map(v =>
      typeof v === 'number' ? v.toFixed(2) : v).join(',') +
      ' f=' + ctx.fillStyle + ' s=' + ctx.strokeStyle);
  ctx.createRadialGradient = (...a) => { ops.push('radial ' + a.join(',')); return grad('radial'); };
  ctx.createLinearGradient = (...a) => { ops.push('linear ' + a.join(',')); return grad('linear'); };
  return ctx;
}
const count = (ctx, prefix) => ctx.ops.filter(o => o.startsWith(prefix)).length;
const hash = ctx => { let h = 0; const s = ctx.ops.join('\n');
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; };

// ---------- quality plan / draw-call budget ----------
const p0 = F.faceDetailPlan(0), p1 = F.faceDetailPlan(1), p2 = F.faceDetailPlan(2);
ok('QL0: overlay off, no textures, +0 draw calls',
  !p0.overlay && p0.skinSize === 0 && p0.drawCallsPerPlayer === 0);
ok('QL1: overlay on, 128px skin, +1 draw call/player',
  p1.overlay && p1.skinSize === 128 && p1.drawCallsPerPlayer === 1);
ok('QL2: 256px skin, 512px atlas, lashes, still +1 draw call/player',
  p2.skinSize === 256 && p2.atlasSize === 512 && p2.lashes === 5 &&
  p2.drawCallsPerPlayer === 1);
ok('full match draw-call delta: QL0 +0, QL1/QL2 +22 (before distance LOD)',
  p0.drawCallsPerPlayer*22 === 0 && p1.drawCallsPerPlayer*22 === 22 &&
  p2.drawCallsPerPlayer*22 === 22);
ok('pore budget grows with quality, bounded', p1.pores > 0 && p2.pores > p1.pores && p2.pores <= 3000);

// ---------- LRU cache ----------
{
  const cache = new Map(); let created = 0; const evicted = [];
  const get = k => F.faceCacheGet(cache, k, 3, () => ({k, n: ++created}),
    old => evicted.push(old.k));
  const a1 = get('a'); get('b'); get('c');
  ok('cache hit returns same object, no recreate', get('a') === a1 && created === 3);
  get('d'); // 'b' is now least-recently used ('a' was refreshed)
  ok('cache capped at limit, LRU entry evicted + disposed via callback',
    cache.size === 3 && evicted.join() === 'b' && !cache.has('b'));
  for (let i = 0; i < 40; i++) get('k' + i);
  ok('cache stays bounded under churn', cache.size === 3);
}

// ---------- skin detail / bump painters ----------
{
  const run = (skin, seed, pores) => { const c = fakeCtx();
    F.paintSkinDetail(c, 0, 0, 256, skin, seed, pores); return c; };
  const a = run('#efc69e', 1234, 2400), b = run('#efc69e', 1234, 2400);
  ok('skin detail deterministic for same tone+seed', hash(a) === hash(b));
  ok('skin detail differs by tone (light vs deep)',
    hash(a) !== hash(run('#52341d', 1234, 2400)));
  ok('skin detail differs by seed', hash(a) !== hash(run('#efc69e', 999, 2400)));
  const rects = count(a, 'fillRect');
  ok('pores painted, wrap copies only near edges (bounded ops)',
    rects > 2400 && rects < 2400*2.6, rects + ' fillRect for 2400 pores');
  ok('soft blotches/redness via radial gradients', count(a, 'radial ') >= 40,
    count(a, 'radial ') + ' gradients');
  ok('freckles + fine lines present', count(a, 'arc ') > 100 && count(a, 'stroke ') >= 100);
  const fewer = run('#efc69e', 1234, 200);
  ok('pore count scales detail cost', count(fewer, 'fillRect') < rects / 4);

  const pores = F.facePoreList(77, 500, 128);
  const bump = fakeCtx(); F.paintSkinBump(bump, 0, 0, 128, 77, 500, pores);
  const col = fakeCtx(); F.paintSkinDetail(col, 0, 0, 128, '#cc9663', 77, 500, pores);
  ok('bump map painted (pores + wrinkle strokes)',
    count(bump, 'fillRect') > 500 && count(bump, 'quadraticCurveTo') >= 100);
  const firstPore = pores[0][0].toFixed(2) + ',' + pores[0][1].toFixed(2);
  ok('colour and bump share pore positions (aligned detail)',
    bump.ops.some(o => o.includes(firstPore)) && col.ops.some(o => o.includes(firstPore)));
  ok('pore list deterministic + in bounds',
    JSON.stringify(F.facePoreList(5, 50, 128)) === JSON.stringify(F.facePoreList(5, 50, 128)) &&
    F.facePoreList(5, 500, 128).every(([x,y]) => x >= 0 && x < 128 && y >= 0 && y < 128));
}

// ---------- eye / lip / brow / strand painters ----------
{
  const sc = fakeCtx(); F.paintSclera(sc, 0, 0, 256, 128, 7, false);
  ok('sclera: almond shape clipped, veins, lash strokes',
    count(sc, 'clip') === 1 && count(sc, 'quadraticCurveTo') >= 16 &&
    count(sc, 'stroke') >= 30, sc.ops.length + ' ops');
  const scFull = fakeCtx(); F.paintSclera(scFull, 0, 0, 128, 128, 7, true);
  ok('sclera full-rect mode for face-editor sphere UVs (no clip)',
    count(scFull, 'clip') === 0 && count(scFull, 'fillRect') >= 2);
  const ir = fakeCtx(); F.paintIris(ir, 0, 0, 128, 128, 7, .5);
  ok('iris: radial spokes + limbal ring + catchlight',
    count(ir, 'stroke') >= 110 && count(ir, 'arc') >= 4);
  const irSphere = fakeCtx(); F.paintIris(irSphere, 0, 0, 128, 128, 7, .25);
  ok('iris sphere mode centres at u=.25 (front of THREE sphere)',
    irSphere.ops.some(o => o.startsWith('arc 32.00,64.00')));
  const lip = fakeCtx(); F.paintLip(lip, 0, 0, 256, 128, 7, false);
  ok('lip: striations + sheen band', count(lip, 'quadraticCurveTo') >= 80 &&
    count(lip, 'linear') >= 2);
  const brow = fakeCtx(); F.paintBrow(brow, 0, 0, 256, 128, 7);
  ok('brow: tapered clip + hair strands', count(brow, 'clip') === 1 &&
    count(brow, 'stroke') >= 150);
  const strands = fakeCtx(); F.paintStrands(strands, 0, 0, 128, 128, 7);
  ok('hair strands painted', count(strands, 'stroke') >= 300);
}

// ---------- atlas layout ----------
{
  const regs = Object.entries(F.FACE_ATLAS);
  ok('atlas has sclera/iris/lip/brow/skin/strand regions', regs.length === 6);
  ok('atlas regions inside [0,1] UV space',
    regs.every(([, [u,v,w,h]]) => u >= 0 && v >= 0 && u+w <= 1 && v+h <= 1));
  let overlap = false;
  for (let i = 0; i < regs.length; i++) for (let j = i+1; j < regs.length; j++) {
    const [u1,v1,w1,h1] = regs[i][1], [u2,v2,w2,h2] = regs[j][1];
    if (u1 < u2+w2 && u2 < u1+w1 && v1 < v2+h2 && v2 < v1+h1) overlap = true;
  }
  ok('atlas regions do not overlap', !overlap);
  ok('roughness atlas: iris smoothest, brow/strand roughest',
    F.FACE_ROUGH.iris < F.FACE_ROUGH.sclera && F.FACE_ROUGH.sclera < F.FACE_ROUGH.lip &&
    F.FACE_ROUGH.lip < F.FACE_ROUGH.skin && F.FACE_ROUGH.skin < F.FACE_ROUGH.brow);
  const atlas = fakeCtx(); F.paintFaceAtlas(atlas, 512, '#cf9a68');
  ok('full atlas paints every region', atlas.ops.length > 1500, atlas.ops.length + ' ops');
  const rough = fakeCtx(); F.paintFaceRoughAtlas(rough, 512);
  ok('roughness atlas fills one rect per region', count(rough, 'fillRect') === 6);
  const [rx, ry] = F.faceAtlasRect('sclera', 512);
  ok('sclera rect at canvas top (flipY v=.75)', rx === 0 && ry === 0);
}

// ---------- colours ----------
ok('avatar eye colour respected', F.faceEyeColor(3, '#224466') === '#224466');
ok('NPC eye colour deterministic + from palette',
  F.faceEyeColor(9) === F.faceEyeColor(9) && F.FACE_EYE_COLORS.includes(F.faceEyeColor(9)));
ok('eye colours varied across a match (>=6 of 22)',
  new Set(Array.from({length:22}, (_,i) => F.faceEyeColor(i+1))).size >= 6);
for (const skin of ['#f8e2c6', '#cc9663', '#52341d']) {
  const lip = F.faceLipColor(skin), [lr,lg,lb] = F.faceHexRGB(lip),
        [sr,sg,sb] = F.faceHexRGB(skin);
  ok('lip colour redder + deeper than skin ' + skin,
    (lr-lb) > (sr-sb) && F.faceLum(lip) < F.faceLum(skin), lip);
}

// ---------- merged part specs ----------
{
  const base = {skin:'#cc9663', hair:'#2e2118', eye:'#4a2e1a', brow:2, nose:1};
  const q1 = F.facePartSpecs({...base, lashes:0});
  const q2 = F.facePartSpecs({...base, lashes:5});
  ok('QL1 part count 26, QL2 adds 10 lash cones', q1.length === 26 && q2.length === 36,
    q1.length + '/' + q2.length);
  const byRegion = r => q1.filter(p => p.region === r);
  ok('two sclera + two iris + two brow + two lip parts',
    byRegion('sclera').length === 2 && byRegion('iris').length === 2 &&
    byRegion('brow').length === 2 && byRegion('lip').length === 2);
  const [eyeL, eyeR] = byRegion('sclera');
  ok('eyes mirrored', eyeL.x === -eyeR.x && eyeL.y === eyeR.y && eyeL.z === eyeR.z);
  const iris = byRegion('iris')[0], pupil = q1.find(p => p.color === '#0a0806');
  ok('iris in front of sclera, pupil in front of iris (layered eye)',
    iris.z > eyeR.z && pupil.z > iris.z);
  ok('iris carries the chosen eye colour', byRegion('iris').every(p => p.color === '#4a2e1a'));
  const browY = byRegion('brow')[0].y, lidY = Math.max(...q1.filter(p =>
    p.region === 'skin' && Math.abs(p.x) === .036).map(p => p.y));
  ok('brow above lid above eye centre', browY > lidY && lidY > eyeR.y);
  const lipY = Math.min(...byRegion('lip').map(p => p.y));
  const nose = q1.reduce((a,p) => p.z > a.z && p.x === 0 ? p : a, q1[0]);
  ok('lips below nose, nose is the front-most centre part',
    lipY < nose.y && nose.z > .09);
  ok('all parts finite and inside head bounds',
    q2.every(p => [p.x,p.y,p.z,p.sx,p.sy,p.sz].every(Number.isFinite) &&
      Math.abs(p.x) < .11 && p.y > -.17 && p.y < 0 && p.z > -.03 && p.z < .1));
  const cheek = q1.filter(p => Math.abs(p.x) === .054);
  const [cr,,cb] = F.faceHexRGB(cheek[0].color), [sr,,sb] = F.faceHexRGB(base.skin);
  ok('cheek flush redder than base skin', cheek.length === 2 && (cr-cb) > (sr-sb),
    cheek[0].color + ' vs ' + base.skin);
  const thick = F.facePartSpecs({...base, brow:2}).filter(p => p.region === 'brow')[0];
  const soft = F.facePartSpecs({...base, brow:1}).filter(p => p.region === 'brow')[0];
  const high = F.facePartSpecs({...base, brow:3}).filter(p => p.region === 'brow')[0];
  ok('brow types: thick taller, high raised', thick.sy > soft.sy && high.y > soft.y);
  const bigNose = F.facePartSpecs({...base, nose:1.2});
  ok('nose scale respected', bigNose.some(p => p.x === 0 && p.sx > .018));
  // triangle estimate with the segment counts used in faceDetailGeometry
  const tri = p => p.kind === 'box' ? 12 : p.kind === 'cone' ? 5
    : (Math.max(p.sx, p.sy) < .012 ? 56 : 80);
  const t1 = q1.reduce((a,p) => a + tri(p), 0), t2 = q2.reduce((a,p) => a + tri(p), 0);
  ok('triangle budget per player < 1900 (QL1) / < 2000 (QL2)',
    t1 < 1900 && t2 < 2000, '~' + t1 + '/~' + t2 + ' tris');
}

// ---------- wiring in g3d.js ----------
ok('Body material enhanced (skin detail over painted map)',
  src.includes('enhanceSkinMaterial(n.material,skinHex)'));
ok('skin detail multiplied in shader at tiled UV, program cache key set',
  src.includes('uSkinDetail') && src.includes('vMapUv*9.0') &&
  src.includes("customProgramCacheKey=()=>'faceSkinDetail1'"));
ok('bump + roughness share the pore map', src.includes('mat.bumpMap=pair.bump') &&
  src.includes('mat.roughnessMap=pair.bump'));
ok('texture/geometry caches hard-capped (10 tones / 24 faces)',
  src.includes('faceCacheGet(_skinTexC,key,10') && src.includes('faceCacheGet(_faceGeoC,key,24'));
ok('evicted textures/geometries disposed',
  src.includes('old.color.dispose()') && src.includes('old.dispose()'));
ok('FaceDetail mesh: one merged mesh, no shadow, shared atlas material',
  src.includes("mesh.name='FaceDetail'") && src.includes('mesh.userData.noShadow=true') &&
  src.includes('new THREE.Mesh(geo,atlas.mat)'));
ok('QL0 keeps old brow/nose in hair mesh, QL>=1 moves them to FaceDetail',
  src.includes('faceDetailPlan(QL).overlay?{nose:0}:{brow:'));
ok('face detail hidden by distance LOD + QL0',
  src.includes('const fv=dcam<36&&QL>=1'));
ok('setQuality shadow pass respects noShadow (face/hair never cast)',
  src.includes('&&!n.userData.noShadow)n.castShadow=!G.noSh'));
ok('hair mesh gets strand texture, original hair gets strand bump',
  src.includes('mat.map=strandTexture()') && src.includes('n.material.bumpMap=strandTexture()'));
ok('hair geometry emits UVs for the strand map',
  src.includes("setAttribute('uv',new THREE.Float32BufferAttribute(uvA,2))"));
ok('face-editor parts enhanced by name (skin/eyeW/iris/lip/hair)',
  ['Face_skin','Face_eyeW','Face_iris','Face_lip','Face_hair'].every(n =>
    src.includes("n.name==='" + n + "'")));
ok('avatar eye colour flows into FaceDetail', src.includes('opts.av.face.eyeColor'));
ok('applyFaceRealism called defensively in makeR',
  src.includes('applyFaceRealism(o,{av,skin:skinHex') &&
  src.includes("console.warn('face realism',e)"));
ok('fallback rig skin/hair enhanced too',
  src.includes('enhanceSkinMaterial(m,skin)') && src.includes('hc.map=strandTexture()'));
ok('public hook exposed for coordinator (G.faceRealism)',
  src.includes('G.faceRealism={plan:faceDetailPlan'));
ok('no external assets added (all canvas-generated)',
  !/faceRealism[\s\S]{0,400}https?:/.test(src) && src.includes('document.createElement(\'canvas\')'));

// ---------- face-editor counterpart: UVs/tints/balanced skin feed these maps ----------
{
  const fe = fs.readFileSync(new URL('../face-editor.js', import.meta.url), 'utf8');
  ok('face-editor merged geometry emits uv + color attributes',
    fe.includes("setAttribute('uv'") && fe.includes("setAttribute('color'"));
  ok('face-editor skin/hair/lip materials use vertex tint',
    (fe.match(/vertexColors:true/g) || []).length >= 3);
  ok('face-editor derived colours adapt to skin luminance',
    fe.includes('function derivedColors') && fe.includes('function lumHex'));
  ok('face-editor broadcasts face:change for scene refresh',
    fe.includes("'face:change'"));
  const skins = fe.match(/var SKINS=\[([^\]]+)\]/)[1].match(/#[0-9a-f]{6}/gi);
  ok('face-editor skin palette balanced (light light, deep not near-black)',
    skins.length >= 16 && F.faceLum(skins[0]) > .85 &&
    F.faceLum(skins[skins.length-1]) > F.faceLum('#33200f') * 1.7 &&
    F.faceLum(skins[skins.length-1]) < .32,
    skins[0] + '..' + skins[skins.length-1]);
}

console.log(fails ? ('\n' + fails + ' FAILURES') : '\nALL PASS');
process.exit(fails ? 1 : 0);
