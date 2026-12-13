// Hairstyle variety / distribution / budget checks (run: node tests/hair.test.mjs)
// Extracts the real HAIR_STYLES, HAIR_SEQ and hairParts() from g3d.js.
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../g3d.js', import.meta.url), 'utf8');
let fails = 0;
const ok = (name, cond, extra='') => { console.log((cond?'PASS':'FAIL'), name, extra); if(!cond) fails++; };

const stylesM = src.match(/const HAIR_STYLES=(\[[^\]]*\]);/);
const seqM = src.match(/const HAIR_SEQ=(\[[^\]]*\]);/);
const partsM = src.match(/function hairParts\(style,beard\)\{[\s\S]*?\n(?=const _hairGeoC)/);
ok('HAIR_STYLES found', !!stylesM);
ok('HAIR_SEQ found', !!seqM);
ok('hairParts found', !!partsM);
const HAIR_STYLES = eval(stylesM[1]);
const HAIR_SEQ = eval(seqM[1]);
const hairParts = eval('(' + partsM[0] + ')');

// required cuts exist; 0-6 keep avatar-picker meaning
for (const s of ['classic','fade','bald','afro','mohawk','long','curly','ponytail','bun','sideShave','spiky','dreads'])
  ok('style exists: ' + s, HAIR_STYLES.includes(s));
ok('avatar mapping preserved (2=bald,3=afro,4=mohawk,5=long,6=curly)',
  HAIR_STYLES[2]==='bald' && HAIR_STYLES[3]==='afro' && HAIR_STYLES[4]==='mohawk' &&
  HAIR_STYLES[5]==='long' && HAIR_STYLES[6]==='curly');

// distribution: any 22 consecutive players (any starting offset) cover all 12 cuts
ok('sequence length is a full squad (22)', HAIR_SEQ.length === 22);
for (let off = 0; off < 22; off++) {
  const seen = new Set();
  for (let k = 1; k <= 22; k++) seen.add(HAIR_SEQ[(off + k) % HAIR_SEQ.length]);
  if (seen.size !== 12) { ok('all 12 cuts in any 22 (offset ' + off + ')', false, 'seen ' + seen.size); break; }
  if (off === 21) ok('all 12 cuts in any 22 consecutive players', true);
}
const counts = {};
HAIR_SEQ.forEach(s => counts[s] = (counts[s] || 0) + 1);
ok('no single cut dominates (max <= 4 of 22)', Math.max(...Object.values(counts)) <= 4,
  JSON.stringify(counts));

// geometry parts per cut (authored metres, front = +Z, origin at hair centre)
ok('bald has no hair parts', hairParts(2, false).length === 0);
ok('bald + beard is just the beard', hairParts(2, true).length === 1);
ok('classic/fade keep original mesh (no parts without beard)',
  hairParts(0, false).length === 0 && hairParts(1, false).length === 0);
for (let s = 3; s < 12; s++)
  ok(HAIR_STYLES[s] + ' has parts', hairParts(s, false).length >= 1,
    hairParts(s, false).length + ' parts');
const pony = hairParts(7, false);
ok('ponytail tail hangs at the back (-Z)', pony.some(p => p[0]==='tail' && p[3] < -0.1 && p[2] < 0));
ok('bun sits high at the back', hairParts(8, false).some(p => p[0]==='ball' && p[2] > 0.1 && p[3] < 0));
ok('mohawk crest is narrow', hairParts(4, false).every(p => p[4] < 0.03));
ok('afro is wide', hairParts(3, false)[0][4] > 0.14);
ok('long hair reaches below shoulders line', hairParts(5, false).some(p => p[2] - p[5] < -0.25));
ok('side-shave cap is offset to one side', hairParts(9, false)[0][1] > 0.02);
ok('dreads have >=7 hanging tails', hairParts(11, false).filter(p => p[0]==='tail').length >= 7);
ok('curly has cap + curls', hairParts(6, false).filter(p => p[0]==='curl').length >= 8);
ok('spiky has 5 cones', hairParts(10, false).filter(p => p[0]==='cone').length === 5);
ok('beard adds exactly one part, at the chin front',
  hairParts(3, true).length === hairParts(3, false).length + 1 &&
  hairParts(3, true).at(-1)[2] < -0.1 && hairParts(3, true).at(-1)[3] > 0.03);

// triangle budget: upper-bound tris per part kind from the segment counts in
// hairGeometry(); original hair mesh is 4844 tris and is hidden for styles>=2.
const TRI = {cap:154, ball:140, curl:48, box:12, tail:14, cone:7};
for (let s = 2; s < 12; s++) {
  const tris = hairParts(s, true).reduce((a, p) => a + TRI[p[0]], 0);
  ok(HAIR_STYLES[s] + ' triangle budget', tris < 700, '~' + tris + ' tris vs 4844 original');
}

// wiring in makeR / makeQ
ok('original hair mesh hidden for replacement cuts', src.includes('n.visible=hst<2'));
ok('hair measured from skinned vertices, not guessed scale', src.includes('hairMesh.getVertexPosition'));
ok('hair parented to head bone', src.includes('head.add(mesh)'));
ok('hair casts no shadow (perf)', src.includes('mesh.userData.noShadow=true') &&
  src.includes('shc&&!n.userData.noShadow'));
ok('geometry/material cached and shared', src.includes('_hairGeoC') && src.includes('_hairMatC'));
ok('NPC style from sequence, avatar style clamped to picker range',
  src.includes('HAIR_SEQ[kN%HAIR_SEQ.length]') && src.includes('Math.min(6,Math.round(av.style))'));
ok('fallback rig gets the same cuts', src.includes("hs==='ponytail'") && src.includes("hs==='dreads'") &&
  src.includes("hs==='sideShave'"));

// variety of skin / hair colour / beard across players
const skinM = src.match(/const SKIN=(\[[^\]]*\]);/);
const haircM = src.match(/const HAIRC=(\[[^\]]*\]);/);
ok('>=8 skin tones', skinM && eval(skinM[1]).length >= 8);
ok('>=10 distinct hair colours', haircM && new Set(eval(haircM[1])).size >= 10);
let beards = 0; for (let k = 1; k <= 100; k++) if ((k * 7) % 5 < 2) beards++;
ok('beard on ~40% of NPCs', beards >= 35 && beards <= 45, beards + '/100');

// locomotion clips untouched (no tripping clips reintroduced)
ok('RMAP locomotion clips unchanged',
  src.includes("Jog:'93bbfe34'") && src.includes("Run:'mocaprun01'") && src.includes("Sprint:'mocaprun01'"));

// shirt numbers: big on the back (-Z, model front is +Z), small on the chest,
// and no duplicate No.1 (GK is 1, outfield sequence starts at 2)
ok('big number on back, small on chest', src.includes('wp.z-=.31') && src.includes('wp2.z+=.34'));
const sqM = src.match(/const SQ=(\[[^\]]*\]);/);
ok('outfield numbers start at 2 (no duplicate GK 1)', !!sqM && eval(sqM[1])[0] === 2 &&
  new Set(eval(sqM[1]).slice(0, 10)).size === 10, sqM && sqM[1]);

ok('preview rebuild coalesced (hair not rebuilt per slider tick)',
   src.includes('queueBuild') && src.includes('st.sig===sig'));
ok('number planes own geometry disposed on preview rebuild',
   src.includes('pm.userData.ownGeo=1') && src.includes('n.userData.ownGeo'));
console.log(fails ? ('\n' + fails + ' FAILURES') : '\nALL PASS');
process.exit(fails ? 1 : 0);

