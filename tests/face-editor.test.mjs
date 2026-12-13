// Face editor checks (run: node tests/face-editor.test.mjs)
// Loads face-editor.js in a vm sandbox with fake localStorage and no DOM,
// plus a minimal fake THREE to exercise applyTo() head measurement/idempotence.
import fs from 'node:fs';
import vm from 'node:vm';
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL'), name, extra); if (!cond) fails++; };

const src = fs.readFileSync(new URL('../face-editor.js', import.meta.url), 'utf8');

function makeEnv(stored) {
  const store = new Map(Object.entries(stored || {}));
  const localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  };
  const window = { localStorage };
  const sandbox = { window, localStorage, console, setInterval: () => 0, clearInterval: () => {} };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return { FE: window.FACE_EDITOR, window, store };
}

/* ---- API surface, absent interfaces must not throw ---- */
{
  const { FE } = makeEnv();
  ok('FACE_EDITOR exposed', !!FE);
  for (const fn of ['open', 'params', 'applyTo', 'reset', 'save', 'cardPortraitHTML', 'faceSVG'])
    ok('api ' + fn, typeof FE[fn] === 'function');
  let threw = false;
  try { FE.open(); FE.close(); FE.applyTo(null, null); FE.applyTo({}, null); FE.cardPortraitHTML(null); }
  catch (e) { threw = true; }
  ok('absent DOM/THREE/root does not throw', !threw);
  ok('applyTo(null) returns false', FE.applyTo(null, null) === false);
}

/* ---- migration: no face -> defaults inheriting style/beard ---- */
{
  const { FE } = makeEnv({ legend_av_v1: JSON.stringify(
    { on: true, skin: '#c68642', hair: '#151515', style: 6, beard: true, h: 1, b: .92, num: 10, name: 'نجم' }) });
  const p = FE.params();
  ok('migration inherits hairCut from av.style', p.hairCut === 6);
  ok('migration inherits beardStyle from av.beard', p.beardStyle === 1);
  ok('migration sliders default 0', FE._core.SLIDER_KEYS.every(k => p[k] === 0));
  ok('migration eyeColor default hex', /^#[0-9a-f]{6}$/i.test(p.eyeColor));
}
/* ---- corrupt storage does not break ---- */
for (const bad of ['{oops', 'null', '"str"', '[1,2]', '{"face":"x"}', '{"face":{"jaw":"big","hairCut":999}}']) {
  const { FE } = makeEnv({ legend_av_v1: bad });
  let p = null, threw = false;
  try { p = FE.params(); } catch (e) { threw = true; }
  ok('corrupt save safe: ' + bad.slice(0, 24), !threw && p && isFinite(p.jaw));
}
/* ---- clamping ---- */
{
  const { FE } = makeEnv();
  const p = FE._core.sanitizeFace(
    { jaw: 5, noseLen: -9, eyeSize: NaN, hairCut: 999, beardStyle: -3, eyeColor: 'red', beardColor: '#123456' }, {});
  ok('slider clamped high', p.jaw === 1);
  ok('slider clamped low', p.noseLen === -1);
  ok('NaN slider -> 0', p.eyeSize === 0);
  ok('hairCut clamped to catalogue', p.hairCut === FE._core.HAIR_CUTS.length - 1);
  ok('beardStyle clamped low', p.beardStyle === 0);
  ok('bad eyeColor replaced', /^#[0-9a-f]{6}$/i.test(p.eyeColor) && p.eyeColor !== 'red');
  ok('valid beardColor kept', p.beardColor === '#123456');
}
/* ---- save / reload roundtrip inside legend_av_v1, other fields preserved ---- */
{
  const env = makeEnv({ legend_av_v1: JSON.stringify(
    { on: true, skin: '#d2a679', hair: '#1c120c', style: 0, h: 1.05, b: .92, num: 68, kit: '#d9c3a0', name: 'نجم' }) });
  const face = { ...env.FE.params(), jaw: .8, noseLen: -.4, hairCut: 13, beardStyle: 3, eyeColor: '#3a6ea8' };
  env.FE.save(face, { skin: '#a0693a', hair: '#6b4629' });
  const raw = JSON.parse(env.store.get('legend_av_v1'));
  ok('face saved inside legend_av_v1', raw.face && raw.face.jaw === .8 && raw.face.hairCut === 13);
  ok('unrelated avatar fields preserved', raw.num === 68 && raw.kit === '#d9c3a0' && raw.h === 1.05);
  ok('skin/hair colours saved', raw.skin === '#a0693a' && raw.hair === '#6b4629');
  ok('legacy beard flag synced', raw.beard === true);
  const env2 = makeEnv({ legend_av_v1: env.store.get('legend_av_v1') });
  const p2 = env2.FE.params();
  ok('reload restores face', p2.jaw === .8 && p2.noseLen === -.4 && p2.beardStyle === 3 && p2.eyeColor === '#3a6ea8');
  env2.FE.reset();
  const raw2 = JSON.parse(env2.store.get('legend_av_v1'));
  ok('reset removes face, keeps avatar', !raw2.face && raw2.name === 'نجم');
}

/* ---- every slider changes a computed parameter ---- */
{
  const { FE } = makeEnv();
  const C = FE._core, base = C.computeFace(C.sanitizeFace(null, {}), {});
  const baseJSON = JSON.stringify([base.headScale, base.parts, base.hair, base.beard]);
  ok('slider catalogue >= 18', C.SLIDERS.length >= 18, C.SLIDERS.length + ' sliders');
  for (const k of C.SLIDER_KEYS) {
    const seed = (k === 'beardLen' || k === 'beardDensity') ? { ...C.DEFAULT_FACE, beardStyle: 1 } : C.DEFAULT_FACE;
    const baseK = JSON.stringify((() => { const b = C.computeFace(seed, {});
      return [b.headScale, b.parts, b.hair, b.beard]; })());
    const lo = C.computeFace({ ...seed, [k]: -1 }, {});
    const hi = C.computeFace({ ...seed, [k]: 1 }, {});
    const jLo = JSON.stringify([lo.headScale, lo.parts, lo.hair, lo.beard]);
    const jHi = JSON.stringify([hi.headScale, hi.parts, hi.hair, hi.beard]);
    ok('slider ' + k + ' changes geometry (lo!=base!=hi)', jLo !== baseK && jHi !== baseK && jLo !== jHi);
  }
  /* spot-check direction of key effects */
  const wide = C.computeFace({ ...C.DEFAULT_FACE, faceWid: 1 }, {});
  const narrow = C.computeFace({ ...C.DEFAULT_FACE, faceWid: -1 }, {});
  ok('faceWid widens head bone scale', wide.headScale[0] > 1 && narrow.headScale[0] < 1);
  const jawHi = C.computeFace({ ...C.DEFAULT_FACE, jaw: 1 }, {});
  const jawPart = s => Math.max(...s.parts.filter(p => p[1] === 'skin' && p[3] < -.14 && p[3] > -.19).map(p => Math.abs(p[2]) + p[5]));
  ok('jaw widens lower-face parts', jawPart(jawHi) > jawPart(base));
  const eyeHi = C.computeFace({ ...C.DEFAULT_FACE, eyeSize: 1, eyeGap: 1 }, {});
  const iris = s => s.parts.find(p => p[1] === 'iris');
  ok('eyeSize enlarges iris, eyeGap moves it out',
    iris(eyeHi)[5] > iris(base)[5] && Math.abs(iris(eyeHi)[2]) > Math.abs(iris(base)[2]));
  const noseHi = C.computeFace({ ...C.DEFAULT_FACE, noseLen: 1, noseHgt: 1 }, {});
  const tip = s => s.parts.filter(p => p[1] === 'skin').reduce((a, p) => (p[4] > a[4] ? p : a));
  ok('nose sliders push tip forward/down', tip(noseHi)[4] > tip(base)[4] && tip(noseHi)[3] < tip(base)[3]);
}
/* ---- hair catalogue & beard styles ---- */
{
  const { FE } = makeEnv();
  const C = FE._core;
  ok('hair cuts >= 20 (12 legacy + extras)', C.HAIR_CUTS.length >= 20, C.HAIR_CUTS.length + ' cuts');
  ok('legacy cut order preserved (2=bald,3=afro,6=curly,11=dreads)',
    C.HAIR_CUTS[2][0] === 'bald' && C.HAIR_CUTS[3][0] === 'afro' &&
    C.HAIR_CUTS[6][0] === 'curly' && C.HAIR_CUTS[11][0] === 'dreads');
  for (let i = 0; i < C.HAIR_CUTS.length; i++) {
    const parts = C.hairPartsFor(i, 0, 0);
    ok('cut ' + C.HAIR_CUTS[i][0] + (i === 2 ? ' has no parts' : ' has parts'),
      i === 2 ? parts.length === 0 : parts.length >= 1, parts.length + ' parts');
  }
  const longHair = C.hairPartsFor(5, 1, 0), shortHair = C.hairPartsFor(5, -1, 0);
  const lowest = ps => Math.min(...ps.map(p => p[3] - p[6]));
  ok('hairLen lengthens hanging hair', lowest(longHair) < lowest(shortHair));
  const volHair = C.hairPartsFor(0, 0, 1), flatHair = C.hairPartsFor(0, 0, -1);
  ok('hairVol inflates hair', Math.max(...volHair.map(p => p[5])) > Math.max(...flatHair.map(p => p[5])));
  ok('beard styles >= 8 incl none/mustache', C.BEARDS.length >= 8 &&
    C.BEARDS[0][0] === 'none' && C.BEARDS.some(b => b[0] === 'mustache'));
  ok('beard none -> no parts', C.beardPartsFor(0, 0).length === 0);
  for (let i = 1; i < C.BEARDS.length; i++)
    ok('beard ' + C.BEARDS[i][0] + ' has parts', C.beardPartsFor(i, 0).length >= 2);
  const beardLong = C.beardPartsFor(6, 1), beardShort = C.beardPartsFor(6, -1);
  ok('beardLen lengthens beard', lowest(beardLong) < lowest(beardShort));
  ok('eye colours >= 6', C.EYE_COLORS.length >= 6);
}
/* ---- card portrait gating + SVG reflects params ---- */
{
  const env = makeEnv({ legend_av_v1: JSON.stringify(
    { on: true, skin: '#d2a679', hair: '#1c120c', style: 0, name: 'نجم',
      face: { jaw: .9, hairCut: 3, beardStyle: 1, eyeColor: '#3a6ea8' } }) });
  ok('card portrait only for own card',
    env.FE.cardPortraitHTML({ name: 'نجم' }).includes('<svg') &&
    env.FE.cardPortraitHTML({ name: 'غيره' }) === '');
  const svgA = env.FE.faceSVG({ jaw: -1, hairCut: 2, beardStyle: 0 }, { skin: '#d2a679', hair: '#111111' }, 64);
  const svgB = env.FE.faceSVG({ jaw: 1, hairCut: 3, beardStyle: 1 }, { skin: '#d2a679', hair: '#111111' }, 64);
  ok('faceSVG differs with params', svgA !== svgB && svgA.startsWith('<svg'));
}

/* ---- applyTo with fake THREE + fake skinned character ---- */
function fakeTHREE() {
  class V3 { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}
    set(x,y,z){this.x=x;this.y=y;this.z=z;return this}
    copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this}
    applyMatrix4(){return this} }
  class Euler { set(x,y,z){this.x=x;this.y=y;this.z=z;return this} }
  class Quat { setFromEuler(){return this} copy(){return this} invert(){return this} multiply(){return this} }
  class M4 { compose(p,q,s){this._p=p;this._s=s;return this}
    copy(m){this._p=m._p;this._s=m._s;return this} invert(){return this}
    multiply(m){this._p=m._p;this._s=m._s;return this}
    decompose(p,q,s){ if(this._p)p.copy(this._p); if(this._s)s.copy(this._s); return this} }
  class Geo { constructor(){this.index={};this.attributes={
      position:{array:new Float32Array(36)},normal:{array:new Float32Array(36)}}}
    clone(){return new Geo()} applyMatrix4(){return this}
    toNonIndexed(){return this} setAttribute(){} computeBoundingSphere(){} dispose(){} }
  class Mat { constructor(o){Object.assign(this,o)} dispose(){} }
  class Obj { constructor(){this.children=[];this.userData={};this.visible=true;
      this.position=new V3();this.scale=new V3(1,1,1);this.quaternion=new Quat();
      this.matrixWorld=new M4();this.name=''}
    add(c){c.parent=this;this.children.push(c);return this}
    remove(c){this.children=this.children.filter(x=>x!==c);c.parent=null}
    traverse(fn){fn(this);this.children.slice().forEach(c=>c.traverse&&c.traverse(fn))}
    updateMatrixWorld(){}
    getWorldQuaternion(q){return q} getWorldPosition(v){return v.set(0,1.55,0)}
    getWorldScale(v){return v.set(1,1,1)} }
  class Mesh extends Obj { constructor(g,m){super();this.isMesh=true;this.geometry=g;this.material=m} }
  class Group extends Obj {}
  return { Vector3:V3, Euler, Quaternion:Quat, Matrix4:M4, BufferGeometry:Geo,
    SphereGeometry:Geo, BoxGeometry:Geo, CylinderGeometry:Geo, ConeGeometry:Geo, TorusGeometry:Geo,
    Float32BufferAttribute:class{constructor(a){this.array=a}},
    MeshStandardMaterial:Mat, Mesh, Group };
}
function fakeCharacter(THREE) {
  const root = new THREE.Group(); root.name = 'player';
  const head = new THREE.Group(); head.isBone = true; head.name = 'Head_12';
  root.add(head);
  // skinned body: 200 verts on a head-sized ellipsoid, all weighted to head (bone idx 1)
  const N = 200, pos = [];
  for (let i = 0; i < N; i++) {
    const t = i / N * Math.PI * 2, y = -0.14 + (i % 20) / 19 * 0.30;
    pos.push([Math.cos(t) * .098, 1.62 + y, Math.sin(t) * .105]);
  }
  const attr = vals => ({ count: N, getX: i => vals[i][0], getY: i => vals[i][1],
    getZ: i => vals[i][2], getW: () => 0 });
  const body = new THREE.Mesh(new THREE.BufferGeometry(), { name: 'Body' });
  body.isSkinnedMesh = true; body.name = 'Object_8';
  body.skeleton = { bones: [{ name: 'Neck_11' }, head], update() {} };
  body.geometry.attributes = {
    position: { count: N },
    skinIndex: attr(pos.map(() => [1, 0, 0, 0])),
    skinWeight: attr(pos.map(() => [1, 0, 0, 0])),
  };
  body.getVertexPosition = (i, v) => v.set(pos[i][0], pos[i][1], pos[i][2]);
  root.add(body);
  const hair = new THREE.Mesh(new THREE.BufferGeometry(), { name: 'Hair' });
  hair.name = 'Object_12'; root.add(hair);
  const attached = new THREE.Mesh(new THREE.BufferGeometry(), { name: 'HairMat' });
  attached.name = 'HairStyle_curly'; head.add(attached);
  return { root, head, hair, attached };
}
{
  const env = makeEnv({ legend_av_v1: JSON.stringify(
    { on: true, skin: '#c68642', hair: '#151515', style: 6, name: 'نجم',
      face: { jaw: .8, faceWid: .5, hairCut: 13, beardStyle: 1, eyeColor: '#3a6ea8' } }) });
  const THREE = fakeTHREE();
  const { root, head, hair, attached } = fakeCharacter(THREE);
  ok('applyTo succeeds on skinned character', env.FE.applyTo(root, THREE) === true);
  const grp = head.children.find(c => c.name === 'FaceEditor');
  ok('face group parented to Head bone', !!grp);
  ok('merged meshes per material (<=9 draw calls)', grp && grp.children.length >= 5 && grp.children.length <= 9,
    grp && grp.children.length + ' meshes');
  ok('original + attached hair hidden', hair.visible === false && attached.visible === false);
  ok('head bone widened by faceWid/jaw', head.scale.x > 1.05, 'sx=' + head.scale.x.toFixed(3));
  ok('face group placed at measured head', grp && Math.abs(grp.position.y - (1.62 + .16 - .11)) < .08,
    grp && 'y=' + grp.position.y.toFixed(3));
  // idempotent re-apply: no stacking, no scale compounding
  const sx1 = head.scale.x;
  env.FE.applyTo(root, THREE);
  ok('re-apply does not stack groups',
    head.children.filter(c => c.name === 'FaceEditor').length === 1);
  ok('re-apply does not compound head scale', Math.abs(head.scale.x - sx1) < 1e-9);
  // reset path restores hair + base scale
  ok('applyTo(null face) resets', env.FE.applyTo(root, THREE, null) === true);
  ok('reset removes group, restores hair + scale',
    !head.children.some(c => c.name === 'FaceEditor') &&
    hair.visible === true && Math.abs(head.scale.x - 1) < 1e-9);
  // no head bone -> false, no throw
  ok('applyTo without head returns false', env.FE.applyTo(new THREE.Group(), THREE) === false);
}

/* ---- توسعة: منزلقات أدق + علامات + إكسسوارات + presets + ترحيل ---- */
{
  const { FE } = makeEnv();
  const C = FE._core;
  ok('sliders >= 38', C.SLIDER_KEYS.length >= 38, C.SLIDER_KEYS.length + ' sliders');
  for (const k of ['faceShape','cheekHgt','cheekPro','browCurve','browGap','eyeTilt','eyelid',
    'noseBridge','noseTip','nostril','lipUpper','lipLower','mouthCorner','chinWid','chinPro',
    'jawAngle','foreheadTilt','earHgt','neckWid','neckLen'])
    ok('new slider ' + k, C.SLIDER_KEYS.includes(k) && C.SLIDERS.some(s => s[1] === k));
  ok('every slider key has a UI row', C.SLIDER_KEYS.every(k => C.SLIDERS.some(s => s[1] === k)));
  ok('palettes widened', C.SKINS.length >= 12 && C.HAIR_COLORS.length >= 16 &&
     C.EYE_COLORS.length >= 10 && C.LIP_COLORS.length >= 6);

  /* presets: 8+ مختلفة فعلًا وصالحة */
  ok('presets >= 9', C.PRESETS.length >= 9, C.PRESETS.length + ' presets');
  const sigs = new Set();
  for (let i = 0; i < C.PRESETS.length; i++) {
    const pr = C.presetFace(i);
    const spec = C.computeFace(pr.face, { skin: pr.skin, hair: pr.hair });
    ok('preset ' + pr.name + ' valid spec', spec.parts.length > 20 &&
       /^#[0-9a-f]{6}$/i.test(pr.skin) && /^#[0-9a-f]{6}$/i.test(pr.hair));
    sigs.add(JSON.stringify([spec.headScale, spec.parts, spec.hair, spec.beard, pr.skin, pr.hair]));
  }
  ok('presets all distinct', sigs.size === C.PRESETS.length);
  ok('preset index clamped', C.presetFace(999).name === C.PRESETS[C.PRESETS.length - 1][0] &&
     C.presetFace(-5).name === C.PRESETS[0][0]);

  /* علامات */
  const base = C.computeFace(C.DEFAULT_FACE, {});
  ok('marks off by default', base.marks.length === 0 && base.accessories.length === 0);
  const freck = C.computeFace({ ...C.DEFAULT_FACE, freckles: 1 }, {});
  ok('freckles add many mark parts', freck.marks.length >= 10 &&
     freck.marks.every(p => p[1] === 'mark'));
  for (let m = 1; m < C.MOLES.length; m++) {
    const sp = C.computeFace({ ...C.DEFAULT_FACE, mole: m }, {});
    ok('mole pos ' + C.MOLES[m][0], sp.marks.length === 1 && sp.marks[0][1] === 'mark');
  }
  const molePos = [1, 2, 3].map(m => JSON.stringify(C.computeFace({ ...C.DEFAULT_FACE, mole: m }, {}).marks[0].slice(2, 5)));
  ok('mole positions differ', new Set(molePos).size === 3);
  ok('scar cheek/forehead differ',
    JSON.stringify(C.computeFace({ ...C.DEFAULT_FACE, scar: 1 }, {}).marks) !==
    JSON.stringify(C.computeFace({ ...C.DEFAULT_FACE, scar: 2 }, {}).marks));
  ok('dimples two parts', C.computeFace({ ...C.DEFAULT_FACE, dimples: 1 }, {}).marks.length === 2);

  /* إكسسوارات */
  for (let g = 1; g < C.GLASSES.length; g++) {
    const sp = C.computeFace({ ...C.DEFAULT_FACE, glassesStyle: g, glassesColor: '#c82e2e' }, {});
    ok('glasses ' + C.GLASSES[g][0] + ' parts+color',
      sp.accessories.some(p => p[1] === 'glasses') && sp.colors.glasses === '#c82e2e');
  }
  ok('sunglasses dark lens', C.computeFace({ ...C.DEFAULT_FACE, glassesStyle: 4 }, {}).colors.lens === '#14181e');
  for (let h = 1; h < C.HATS.length; h++) {
    const sp = C.computeFace({ ...C.DEFAULT_FACE, hatStyle: h, hatColor: '#2a9a5a' }, {});
    ok('hat ' + C.HATS[h][0] + ' parts+color',
      sp.accessories.filter(p => p[1] === 'hat').length >= 2 && sp.colors.hat === '#2a9a5a');
  }
  ok('cap brim front vs back',
    Math.max(...C.computeFace({ ...C.DEFAULT_FACE, hatStyle: 1 }, {}).accessories.map(p => p[4])) > .1 &&
    Math.min(...C.computeFace({ ...C.DEFAULT_FACE, hatStyle: 2 }, {}).accessories.map(p => p[4])) < -.1);
  ok('earring hoop both = 2, stud differs',
    C.computeFace({ ...C.DEFAULT_FACE, earring: 2 }, {}).accessories.filter(p => p[1] === 'earring').length === 2 &&
    C.computeFace({ ...C.DEFAULT_FACE, earring: 3 }, {}).accessories[0][0] === 'ball');
  ok('headband part+color', (() => { const sp = C.computeFace(
    { ...C.DEFAULT_FACE, headband: 1, headbandColor: '#f2c21a' }, {});
    return sp.accessories.some(p => p[1] === 'headband') && sp.colors.headband === '#f2c21a'; })());
  ok('accessories+marks inside spec.parts', (() => {
    const sp = C.computeFace({ ...C.DEFAULT_FACE, glassesStyle: 1, freckles: 1, hatStyle: 1 }, {});
    return sp.parts.length === base.parts.length + sp.marks.length + sp.accessories.length; })());
  ok('lipColor applied', C.computeFace({ ...C.DEFAULT_FACE, lipColor: '#c82e4a' }, {}).colors.lip === '#c82e4a');
  ok('faceShape square vs long headScale', (() => {
    const sq = C.computeFace({ ...C.DEFAULT_FACE, faceShape: 1 }, {});
    const lg = C.computeFace({ ...C.DEFAULT_FACE, faceShape: -1 }, {});
    return sq.headScale[0] > lg.headScale[0] && sq.headScale[1] < lg.headScale[1]; })());

  /* sanitize صارم للحقول الجديدة */
  const dirty = C.sanitizeFace({ freckles: 9, mole: 99, scar: -2, glassesStyle: 'x',
    hatStyle: 2.6, headband: true, glassesColor: 'red', hatColor: '#12345',
    lipColor: '#abcdef', evil: '<script>', jaw: {} }, {});
  ok('sanitize marks/accessories clamped', dirty.freckles === 2 && dirty.mole === C.MOLES.length - 1 &&
     dirty.scar === 0 && dirty.glassesStyle === 0 && dirty.hatStyle === 3 && dirty.headband === 0);
  ok('sanitize accessory colors', dirty.glassesColor === C.DEFAULT_FACE.glassesColor &&
     dirty.hatColor === C.DEFAULT_FACE.hatColor && dirty.lipColor === '#abcdef');
  ok('sanitize drops unknown fields', !('evil' in dirty) && dirty.jaw === 0);
  ok('sanitize array input -> defaults', C.sanitizeFace([1, 2], {}).jaw === 0);

  /* SVG يعرض العلامات/الإكسسوارات */
  const svgPlain = FE.faceSVG({}, { skin: '#d2a679', hair: '#111111' }, 64);
  const svgAcc = FE.faceSVG({ glassesStyle: 4, hatStyle: 1, freckles: 1, mole: 1, earring: 2,
    headband: 1, dimples: 1, scar: 1 }, { skin: '#d2a679', hair: '#111111' }, 64);
  ok('faceSVG shows accessories/marks', svgAcc !== svgPlain && svgAcc.length > svgPlain.length);
}
/* ---- ترحيل وجه قديم (قبل التوسعة) دون تغيير شكله ---- */
{
  const oldFace = { jaw: .8, noseLen: -.4, faceWid: .3, hairCut: 13, beardStyle: 3, eyeColor: '#3a6ea8' };
  const env = makeEnv({ legend_av_v1: JSON.stringify(
    { on: true, skin: '#d2a679', hair: '#1c120c', style: 0, name: 'نجم', face: oldFace }) });
  const p = env.FE.params();
  ok('old face values kept', p.jaw === .8 && p.noseLen === -.4 && p.hairCut === 13);
  ok('new fields neutral on old face',
    ['faceShape','cheekPro','browCurve','eyelid','noseBridge','lipUpper','chinPro','neckWid']
      .every(k => p[k] === 0) &&
    p.freckles === 0 && p.mole === 0 && p.glassesStyle === 0 && p.hatStyle === 0 &&
    p.headband === 0 && p.earring === 0 && p.lipColor === '');
  const spec = env.FE._core.computeFace(p, { skin: '#d2a679', hair: '#1c120c' });
  ok('old face spec has no marks/accessories', spec.marks.length === 0 && spec.accessories.length === 0);
  /* حفظ ثم إعادة تحميل بالحقول الجديدة */
  env.FE.save({ ...p, glassesStyle: 2, glassesColor: '#2456c8', freckles: 1, mole: 5,
    hatStyle: 3, faceShape: -.6, browCurve: .7 }, { skin: '#d2a679', hair: '#1c120c' });
  const env2 = makeEnv({ legend_av_v1: env.store.get('legend_av_v1') });
  const p2 = env2.FE.params();
  ok('new fields roundtrip', p2.glassesStyle === 2 && p2.glassesColor === '#2456c8' &&
     p2.freckles === 1 && p2.mole === 5 && p2.hatStyle === 3 &&
     p2.faceShape === -.6 && p2.browCurve === .7);
}
/* ---- applyTo مع إكسسوارات (خامات إضافية لا تكسر الدمج) ---- */
{
  const env = makeEnv({ legend_av_v1: JSON.stringify(
    { on: true, skin: '#c68642', hair: '#151515', style: 0, name: 'نجم',
      face: { hairCut: 0, glassesStyle: 1, hatStyle: 1, freckles: 1, earring: 2, headband: 1 } }) });
  const THREE = fakeTHREE();
  const { root, head } = fakeCharacter(THREE);
  ok('applyTo with accessories succeeds', env.FE.applyTo(root, THREE) === true);
  const grp = head.children.find(c => c.name === 'FaceEditor');
  const names = grp ? grp.children.map(c => c.name) : [];
  ok('accessory meshes merged per material',
    ['Face_glasses', 'Face_hat', 'Face_mark', 'Face_earring', 'Face_headband']
      .every(n => names.includes(n)), names.join(','));
}


/* ---- أطراف قصوى: لا أحجام سالبة/صفرية عند تراكب المنزلقات ---- */
{
  const { FE } = makeEnv(); const C = FE._core;
  for (const v of [-1, 1]) {
    const o = { beardStyle: 6, glassesStyle: 4, hatStyle: 4, freckles: 1, earring: 2 };
    C.SLIDER_KEYS.forEach(k => o[k] = v);
    const sp = C.computeFace(o, {});
    ok('all sliders ' + v + ' -> finite positive parts',
      [...sp.parts, ...sp.hair, ...sp.beard].every(p =>
        p.slice(2, 11).every(Number.isFinite) && p[5] > 0 && p[6] > 0 && p[7] > 0 &&
        (!p[11] || p[11].every(v => v > 0 && v <= 1))));
  }
}

/* ---- واقعية أعلى: بشرة متوازنة + تشريح + أساليب جديدة + UV/tint ---- */
{
  const { FE } = makeEnv(); const C = FE._core;
  const lums = C.SKINS.map(C.lumHex);
  ok('skin palette >= 16 tones', C.SKINS.length >= 16, C.SKINS.length + ' tones');
  ok('lightest skin truly light (lum>.8)', lums[0] > .8, lums[0].toFixed(3));
  ok('deepest skin warm brown, not near-black (.04<lum<.08)',
    lums[lums.length-1] > .04 && lums[lums.length-1] < .08, lums[lums.length-1].toFixed(3));
  ok('skin luminance monotonic, even steps',
    lums.every((l,i) => i === 0 || (l < lums[i-1] && lums[i-1]-l < .13)));
  const rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
  for (const skin of [C.SKINS[0], C.SKINS[8], C.SKINS[C.SKINS.length-1]]) {
    const d = C.derivedColors(skin), [sr,sg] = rgb(skin), [lr,lg] = rgb(d.lip);
    ok('derived lip pinker/redder than skin ' + skin, (lr-lg) > (sr-sg), d.lip);
    ok('derived mark visible but not black on ' + skin,
      C.lumHex(d.mark) < C.lumHex(skin) && C.lumHex(d.mark) > .008, d.mark);
    ok('derived dimple not a black patch on ' + skin,
      C.lumHex(d.dimple) > C.lumHex(skin) * .45, d.dimple);
  }
  ok('deep skin scar lighter than skin',
    C.lumHex(C.derivedColors(C.SKINS.at(-1)).scar) > C.lumHex(C.SKINS.at(-1)));
  ok('47 sliders incl realism set', C.SLIDER_KEYS.length >= 47 &&
    ['eyeDepth','browLen','noseCurve','smileLine','chinCleft','hairLine']
      .every(k => C.SLIDER_KEYS.includes(k) && C.SLIDERS.some(r => r[1] === k)));
  const base = C.computeFace(C.DEFAULT_FACE, {});
  const irisZ = sp => sp.parts.find(q => q[1] === 'iris')[4];
  ok('eyeDepth recesses/protrudes eyes',
    irisZ(C.computeFace({...C.DEFAULT_FACE,eyeDepth:1},{})) < irisZ(base) &&
    irisZ(C.computeFace({...C.DEFAULT_FACE,eyeDepth:-1},{})) > irisZ(base));
  const browSpread = sp => { const xs = sp.parts.filter(q => q[1]==='hair' && q[3]>-.05 && q[3]<-.03).map(q=>q[2]);
    return Math.max(...xs)-Math.min(...xs) };
  ok('browLen spreads brow segments',
    browSpread(C.computeFace({...C.DEFAULT_FACE,browLen:1},{})) > browSpread(base));
  const hairTopY = sp => Math.max(...sp.hair.map(q => q[3]));
  ok('hairLine lowers/raises hair',
    hairTopY(C.computeFace({...C.DEFAULT_FACE,hairLine:1},{})) < hairTopY(base) &&
    hairTopY(C.computeFace({...C.DEFAULT_FACE,hairLine:-1},{})) > hairTopY(base));
  ok('anatomy detail: catchlights + lashes + cheek flush tint',
    base.parts.filter(q => q[1] === 'eyeW').length >= 4 &&
    base.parts.some(q => q[1] === 'skin' && q[11] && q[11][1] < .87 && q[11][0] === 1) &&
    base.parts.filter(q => q[1] === 'hair' && Math.abs(q[3] + .05) < .012).length >= 2);
  ok('hair parts carry strand tint variation',
    new Set(C.computeFace({...C.DEFAULT_FACE,hairCut:6},{}).hair.map(q => q[11] && q[11][0].toFixed(3))).size >= 2);
  ok('catalogues widened', C.HAIR_CUTS.length >= 31 && C.BEARDS.length >= 12 &&
     C.GLASSES.length >= 7 && C.HATS.length >= 7 && C.EARRINGS.length >= 5);
  for (const cut of [25,26,27,28,29,30])
    ok('new cut ' + C.HAIR_CUTS[cut][0] + ' has parts', C.hairPartsFor(cut,0,0).length >= 3);
  for (const b of [8,9,10,11])
    ok('new beard ' + C.BEARDS[b][0] + ' has parts', C.beardPartsFor(b,0).length >= 2);
  const aviator = C.computeFace({...C.DEFAULT_FACE,glassesStyle:5},{});
  const round = C.computeFace({...C.DEFAULT_FACE,glassesStyle:1},{});
  ok('aviator double bridge (more frame parts than round)',
    aviator.accessories.filter(q=>q[1]==='glasses').length >
    round.accessories.filter(q=>q[1]==='glasses').length);
  for (const h of [5,6])
    ok('new hat ' + C.HATS[h][0], C.computeFace({...C.DEFAULT_FACE,hatStyle:h},{})
      .accessories.filter(q=>q[1]==='hat').length >= 2);
  ok('drop earring two parts', C.computeFace({...C.DEFAULT_FACE,earring:4},{})
    .accessories.filter(q=>q[1]==='earring').length === 2);
  ok('presets >= 19, skins balanced', C.PRESETS.length >= 19 &&
    C.PRESETS.every(pr => { const l = C.lumHex(pr[2]); return l > .04 && l < .87 }));
  const svgNew = FE.faceSVG({hairCut:25,beardStyle:9,glassesStyle:5,hatStyle:5,earring:4},
    {skin:'#c68642',hair:'#111111'},64);
  ok('faceSVG renders new styles', svgNew.startsWith('<svg') &&
    svgNew !== FE.faceSVG({},{skin:'#c68642',hair:'#111111'},64));
}
/* ---- ترحيل: حقول الواقعية محايدة على وجه قديم + حدث face:change ---- */
{
  const env = makeEnv({ legend_av_v1: JSON.stringify(
    { on:true, skin:'#33200f', hair:'#1c120c', style:0, name:'نجم',
      face:{ jaw:.5, hairCut:0 } }) });
  const p = env.FE.params();
  ok('old deep skin hex preserved verbatim (no forced recolor)', env.FE._core.avatar().skin === '#33200f');
  ok('realism sliders neutral on old face',
    ['eyeDepth','browLen','noseCurve','smileLine','chinCleft','hairLine'].every(k => p[k] === 0));
  const events = [];
  env.window.CustomEvent = class { constructor(t,o){ this.type=t; this.detail=o&&o.detail } };
  env.window.dispatchEvent = e => { events.push(e); return true };
  env.FE.save({ ...p, eyeDepth:.6 }, { skin:'#865434', hair:'#151515' });
  ok('save broadcasts face:change with params+colors',
    events.length === 1 && events[0].type === 'face:change' &&
    events[0].detail.face.eyeDepth === .6 && events[0].detail.skin === '#865434');
}
/* ---- merged geometry carries uv+color for g3d realism maps ---- */
{
  const env = makeEnv({ legend_av_v1: JSON.stringify(
    { on:true, skin:'#c68642', hair:'#151515', style:0, name:'نجم', face:{ hairCut:6 } }) });
  const THREE = fakeTHREE();
  const OrigGeo = THREE.BufferGeometry;
  THREE.BufferGeometry = class extends OrigGeo {
    constructor(){ super(); this.attrs = {} }
    setAttribute(name, attr){ this.attrs[name] = attr }
  };
  const { root, head } = fakeCharacter(THREE);
  ok('applyTo for uv check', env.FE.applyTo(root, THREE) === true);
  const grp = head.children.find(c => c.name === 'FaceEditor');
  ok('every merged mesh has position/normal/uv/color',
    grp.children.every(m => ['position','normal','uv','color']
      .every(a => m.geometry.attrs[a] && m.geometry.attrs[a].array.length > 0)));
  const skinMesh = grp.children.find(m => m.name === 'Face_skin');
  ok('skin vertex tints in (0,1], some shaded',
    skinMesh.geometry.attrs.color.array.every(v => v > 0 && v <= 1) &&
    skinMesh.geometry.attrs.color.array.some(v => v < .95));
  ok('skin material vertexColors on', skinMesh.material.vertexColors === true);
}


/* ---- توسعة تنوّع: منزلقات/قصّات/لحى/إكسسوارات/presets جديدة + ترحيل محايد ---- */
{
  const { FE } = makeEnv(); const C = FE._core;
  const NEW = ['eyeRound','eyeBag','mouthOpen','faceAsym','adamApple','beardDensity'];
  ok('53 sliders incl diversity set', C.SLIDER_KEYS.length >= 53 &&
    NEW.every(k => C.SLIDER_KEYS.includes(k) && C.SLIDERS.some(r => r[1] === k)));
  const old = C.sanitizeFace({ jaw: .5, hairCut: 0, freckles: 1, scar: 1, headband: 1 }, {});
  ok('new sliders neutral on old face, old mark values keep meaning',
    NEW.every(k => old[k] === 0) && old.freckles === 1 && old.scar === 1 && old.headband === 1);
  const base = C.computeFace(C.DEFAULT_FACE, {});
  const eyeWH = sp => sp.parts.filter(q => q[1] === 'eyeW')[0][6];
  ok('eyeRound rounds the eye', eyeWH(C.computeFace({...C.DEFAULT_FACE,eyeRound:1},{})) > eyeWH(base) &&
    eyeWH(C.computeFace({...C.DEFAULT_FACE,eyeRound:-1},{})) < eyeWH(base));
  const teeth = sp => sp.parts.filter(q => q[1] === 'eyeW').length;
  ok('mouthOpen shows teeth only when open',
    teeth(C.computeFace({...C.DEFAULT_FACE,mouthOpen:.8},{})) === teeth(base) + 1 &&
    teeth(C.computeFace({...C.DEFAULT_FACE,mouthOpen:0},{})) === teeth(base));
  const irisYs = sp => sp.parts.filter(q => q[1] === 'iris').map(q => q[3]);
  const asym = irisYs(C.computeFace({...C.DEFAULT_FACE,faceAsym:1},{}));
  ok('faceAsym offsets eyes naturally', Math.abs(asym[0] - asym[1]) > .004 &&
    Math.abs(irisYs(base)[0] - irisYs(base)[1]) < 1e-9);
  ok('adamApple adds neck part only when positive',
    C.computeFace({...C.DEFAULT_FACE,adamApple:.8},{}).parts.length === base.parts.length + 1 &&
    C.computeFace({...C.DEFAULT_FACE,adamApple:0},{}).parts.length === base.parts.length);
  const beardW = d => Math.max(...C.beardPartsFor(1, 0, d).map(q => q[5]));
  ok('beardDensity widens beard', beardW(1) > beardW(0) && beardW(-1) < beardW(0));
  ok('catalogues widened again', C.HAIR_CUTS.length >= 35 && C.BEARDS.length >= 14 &&
     C.GLASSES.length >= 9 && C.HATS.length >= 9 && C.EARRINGS.length >= 7 && C.MOLES.length >= 9);
  for (const cut of [31,32,33,34])
    ok('new cut ' + C.HAIR_CUTS[cut][0] + ' has parts', C.hairPartsFor(cut,0,0).length >= 3);
  for (const b of [12,13])
    ok('new beard ' + C.BEARDS[b][0] + ' has parts', C.beardPartsFor(b,0).length >= 3);
  const marks = f => C.computeFace({...C.DEFAULT_FACE,...f},{}).marks.length;
  ok('freckles heavy > light > none', marks({freckles:2}) > marks({freckles:1}) && marks({freckles:1}) > 0);
  ok('chin scar + new mole spots', marks({scar:3}) === 1 && marks({mole:7}) === 1 && marks({mole:8}) === 1);
  const acc = f => C.computeFace({...C.DEFAULT_FACE,...f},{}).accessories;
  ok('shield glasses one-piece lens', acc({glassesStyle:7}).filter(q=>q[1]==='lens').length === 1);
  ok('half-frame glasses parts', acc({glassesStyle:8}).length >= 6);
  ok('visor/bandana hats', acc({hatStyle:7}).filter(q=>q[1]==='hat').length >= 2 &&
    acc({hatStyle:8}).filter(q=>q[1]==='hat').length >= 4);
  ok('headband styles grow', acc({headband:1}).length === 1 &&
    acc({headband:2}).length === 2 && acc({headband:3}).length >= 4);
  ok('double-stud/bar earrings', acc({earring:5}).length === 2 && acc({earring:6}).length === 3);
  ok('presets >= 25 distinct + balanced skins', C.PRESETS.length >= 25 &&
    new Set(C.PRESETS.map(pr => JSON.stringify(pr[1]))).size === C.PRESETS.length &&
    C.PRESETS.every(pr => { const l = C.lumHex(pr[2]); return l > .04 && l < .87 }));
  for (let i = 19; i < C.PRESETS.length; i++) {
    const pr = C.presetFace(i);
    ok('new preset ' + pr.name + ' valid spec',
      C.computeFace(pr.face, { skin: pr.skin, hair: pr.hair }).parts.length > 20);
  }
  const svgNew = FE.faceSVG({ hairCut: 33, beardStyle: 13, glassesStyle: 7, hatStyle: 8,
    headband: 3, freckles: 2, scar: 3, mouthOpen: .8, earring: 5 },
    { skin: '#75482e', hair: '#0d0d0d' }, 64);
  ok('faceSVG renders diversity styles', svgNew.startsWith('<svg') &&
    svgNew !== FE.faceSVG({}, { skin: '#75482e', hair: '#0d0d0d' }, 64));
  /* بشرة متوازنة عبر الطيف كله: ملامح مقروءة بلا بقع سوداء */
  ok('derived colours readable on every skin tone', C.SKINS.every(skin => {
    const d = C.derivedColors(skin), L = C.lumHex(skin);
    return C.lumHex(d.mark) < L && C.lumHex(d.mark) > .006 &&
      C.lumHex(d.dimple) > L * .42 && C.lumHex(d.lip) !== L;
  }));
  /* جهاز ضعيف: عدد الأجزاء محدود حتى مع كل شيء مفعّل */
  const full = C.computeFace({ ...C.DEFAULT_FACE, hairCut: 34, beardStyle: 12,
    glassesStyle: 7, hatStyle: 8, headband: 3, freckles: 2, earring: 2, dimples: 1,
    mole: 7, scar: 3, mouthOpen: 1, adamApple: 1 }, {});
  ok('full-featured face part budget (weak device)',
    full.parts.length + full.hair.length + full.beard.length <= 130,
    (full.parts.length + full.hair.length + full.beard.length) + ' parts');
}

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
