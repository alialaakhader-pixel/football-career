// Character variety + skin-tone balance checks (run: node tests/characters.test.mjs)
// Extracts the real SKIN / HAIRC / CHAR_ARCH / charProfile / skinTintRGB /
// hairParts from g3d.js and verifies them numerically.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
const src = fs.readFileSync(new URL('../g3d.js', import.meta.url), 'utf8');
let fails = 0;
const ok = (name, cond, extra='') => { console.log((cond?'PASS':'FAIL'), name, extra); if(!cond) fails++; };

// g3d.js must stay syntactically valid ESM
const tmp = path.join(os.tmpdir(), 'g3d-check.mjs');
fs.writeFileSync(tmp, src);
let syntax = true;
try { execFileSync(process.execPath, ['--check', tmp]); } catch(e) { syntax = false; }
ok('g3d.js syntax valid', syntax);

const grab = (re, name) => { const m = src.match(re); ok(name + ' found', !!m); return m && eval(m[1] ?? ('(' + m[0] + ')')); };
const SKIN = grab(/const SKIN=(\[[^\]]*\]);/, 'SKIN');
const HAIRC = grab(/const HAIRC=(\[[^\]]*\]);/, 'HAIRC');
const HAIR_STYLES = grab(/const HAIR_STYLES=(\[[^\]]*\]);/, 'HAIR_STYLES');
const HAIR_SEQ = grab(/const HAIR_SEQ=(\[[^\]]*\]);/, 'HAIR_SEQ');
const CHAR_ARCH = grab(/const CHAR_ARCH=(\[[\s\S]*?\]);\nfunction charProfile/, 'CHAR_ARCH');
const SKIN_TEX_REF = grab(/const SKIN_TEX_REF=(\[[^\]]*\]);/, 'SKIN_TEX_REF');
const _srgbLin = grab(/const _srgbLin=(v=>[^;]*);/, '_srgbLin');
const skinTintRGB = eval('(' + src.match(/function skinTintRGB\(hex\)\{[\s\S]*?SKIN_TEX_REF\[i\]\)\)\)\)\}/)[0] + ')');
const charProfile = eval('(' + src.match(/function charProfile\(kN\)\{[\s\S]*?HAIR_SEQ\.length\]\}\}/)[0] + ')');
const hairParts = eval('(' + src.match(/function hairParts\(style,beard\)\{[\s\S]*?\n(?=const _hairGeoC)/)[0] + ')');

// ---------- skin gradient ----------
const rgb = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16) / 255);
const lin = h => rgb(h).map(_srgbLin);
const lum = h => { const [r,g,b] = lin(h); return .2126*r + .7152*g + .0722*b; };
ok('8 skin tones', SKIN.length === 8, SKIN.join(' '));
const L = SKIN.map(lum);
ok('luminance strictly decreasing', L.every((v,i) => i === 0 || v < L[i-1]),
   L.map(v => v.toFixed(3)).join(' > '));
ok('lightest tone is genuinely light (lum > .55)', L[0] > .55, L[0].toFixed(3));
ok('darkest tone is rich, not black (lum .015-.06)', L[7] > .015 && L[7] < .06, L[7].toFixed(3));
const ratios = L.slice(1).map((v,i) => L[i]/v);
ok('adjacent steps distinct but even (ratio 1.25-2.2)',
   ratios.every(r => r > 1.25 && r < 2.2), ratios.map(r => r.toFixed(2)).join(','));
ok('every tone warm (r>g>b)', SKIN.every(h => { const [r,g,b] = rgb(h); return r > g && g > b; }));

// normalized tint: albedo at the texture reference texel == wanted tone,
// for NPC tones and for every avatar-picker tone in index.html
const PICKER = ['#f0b08c','#e3a67c','#c68642','#a0693a','#7a4a2a','#4a2c1a'];
for (const h of [...SKIN, ...PICKER]) {
  const t = skinTintRGB(h), want = lin(h);
  const albedo = t.map((v,i) => v * _srgbLin(SKIN_TEX_REF[i]));
  const err = Math.max(...albedo.map((v,i) => Math.abs(v - want[i])));
  if (err > .01) { ok('tint reproduces ' + h, false, 'err ' + err.toFixed(3)); break; }
  if (h === PICKER.at(-1)) ok('tint reproduces all NPC + avatar-picker tones at reference texel', true);
}
ok('no white-lerp compression left', !src.includes('lerp(new THREE.Color(1,1,1),.45)'));

// rendered estimate under night-stadium lighting (hemi 1.28 + sun 2.05,
// ACES approx, sRGB out): light skin must not blow out, dark must not crush
const aces = x => Math.min(1, Math.max(0, x * (2.51*x + .03) / (x * (2.43*x + .59) + .14)));
const enc = v => v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1/2.4) - .055;
const rendered = h => { // sun-facing diffuse, exposure 1.02
  const irr = 1.28 * .6 + 2.05 * .75;
  return lin(h).map(c => enc(aces(c * irr / Math.PI * 1.02 * Math.PI / 2.2)));
};
const RL = SKIN.map(h => { const [r,g,b] = rendered(h); return .2126*r + .7152*g + .0722*b; });
ok('rendered gradient monotonic', RL.every((v,i) => i === 0 || v < RL[i-1]),
   RL.map(v => v.toFixed(2)).join(' > '));
ok('rendered lightest not blown out (< .93)', RL[0] < .93, RL[0].toFixed(2));
ok('rendered darkest not crushed flat (> .10)', RL[7] > .10, RL[7].toFixed(2));
ok('rendered adjacent steps visible (> .035)',
   RL.slice(1).every((v,i) => RL[i] - v > .035),
   RL.slice(1).map((v,i) => (RL[i]-v).toFixed(2)).join(','));

// lighting balance present for all stadiums/themes, identity preserved
ok('night stadium fill up / sun softened', src.includes('hi:1.28') && src.includes('si:2.05'));
ok('rain + day stadiums present', src.includes('rain:1') && src.includes('si:3.0,ex:1.08'));
ok('themes keep identity, fill lifted', src.includes('tint:0x9fffe6') && src.includes('hi:1.1,sc:0xb8c8ff'));
ok('skin roughness balanced (.58)', src.includes("n.material.roughness=.58"));
ok('preview uses match tone mapping', src.includes('r.toneMapping=THREE.ACESFilmicToneMapping'));

// ---------- archetype / profile variety ----------
ok('22 archetypes (full match)', CHAR_ARCH.length === 22);
const combo = p => [p.skinIdx, p.style, p.hairIdx, p.beard].join('/');
for (let off = 0; off < 44; off++) {
  const team = Array.from({length: 11}, (_, i) => charProfile(off + i + 1));
  if (new Set(team.map(combo)).size !== 11) { ok('no repeated combo in team (offset ' + off + ')', false); break; }
  if (off === 43) ok('no repeated (skin,style,hair,beard) combo in any 11 consecutive players', true);
}
const match = Array.from({length: 22}, (_, i) => charProfile(i + 1));
ok('all 22 combos unique in a match', new Set(match.map(combo)).size === 22);
const team = match.slice(0, 11);
ok('team covers >=7 skin tones', new Set(team.map(p => p.skinIdx)).size >= 7,
   [...new Set(team.map(p => p.skinIdx))].join(','));
ok('team covers >=8 hairstyles', new Set(team.map(p => p.style)).size >= 8);
ok('match covers all 12 hairstyles', new Set(match.map(p => p.style)).size === 12);
ok('match covers all 8 skin tones', new Set(match.map(p => p.skinIdx)).size === 8);
ok('facial-hair types varied (>=4 in match)', new Set(match.map(p => p.beard)).size >= 4,
   [...new Set(match.map(p => p.beard))].join(','));
ok('brow types varied', new Set(match.map(p => p.brow)).size === 3);
ok('hair colours varied (>=9 in match)', new Set(match.map(p => p.hairIdx)).size >= 9);
const spread = (arr, k) => Math.max(...arr.map(p => p[k])) - Math.min(...arr.map(p => p[k]));
ok('height spread in team >= .10', spread(team, 'h') >= .10, spread(team,'h').toFixed(3));
ok('build spread in team >= .14', spread(team, 'b') >= .14, spread(team,'b').toFixed(3));
ok('shoulder spread >= .08', spread(match, 'shoulder') >= .08, spread(match,'shoulder').toFixed(3));
ok('chest spread >= .08', spread(match, 'chest') >= .08, spread(match,'chest').toFixed(3));
ok('head-width spread >= .05', spread(match, 'headW') >= .05, spread(match,'headW').toFixed(3));

// proportions stay realistic for any spawn counter (no cartoon bodies)
let bounds = true;
for (let k = 1; k <= 500; k++) { const p = charProfile(k);
  if (!(p.h > .91 && p.h < 1.11 && p.b > .87 && p.b < 1.13 &&
        p.shoulder > .94 && p.shoulder < 1.10 && p.chest > .92 && p.chest < 1.09 &&
        p.headW > .95 && p.headW < 1.06 && p.headH > .95 && p.headH < 1.06 &&
        p.leg > .93 && p.leg < 1.08 && p.arm > .93 && p.arm < 1.07 &&
        p.thigh > .90 && p.thigh < 1.12 && p.upperArm > .90 && p.upperArm < 1.11 &&
        p.nose > .8 && p.nose < 1.25)) { bounds = false; break; } }
ok('proportions realistic for kN 1..500', bounds);
// deterministic: same kN, same character
ok('profile deterministic', JSON.stringify(charProfile(37)) === JSON.stringify(charProfile(37)));

// ---------- face parts ----------
ok('beard types: full/moustache/goatee/stubble each 1 part',
   [1,2,3,4].every(b => hairParts(2, b).length === 1));
ok('moustache sits above full-beard line', hairParts(2,2)[0][2] > hairParts(2,1)[0][2]);
ok('stubble tagged for blended colour', hairParts(2,4)[0][10] === 'stubble');
const face = {brow: 2, nose: 1};
ok('brows + nose add 3 parts', hairParts(0, 0, face).length === 3);
ok('nose tagged skin, at face front', hairParts(0,0,face).at(-1)[10] === 'skin' &&
   hairParts(0,0,face).at(-1)[3] > .08);
ok('brows are a mirrored pair', (() => { const b = hairParts(0,0,face).slice(0,2);
   return b[0][1] === -b[1][1] && b[0][2] === b[1][2]; })());
ok('old 2-arg hairParts unchanged (classic/fade/bald empty)',
   hairParts(0,false).length === 0 && hairParts(1,false).length === 0 && hairParts(2,false).length === 0);
ok('face rides in hair mesh (vertex colours, one draw call)',
   src.includes('vertexColors:true') && src.includes("setAttribute('color'"));

// ---------- avatar preserved + face-editor hook ----------
ok('avatar skin/hair/style/h/b respected',
   src.includes('av.skin:prof.skin') || src.includes('(av&&av.skin)?av.skin:prof.skin'));
ok('avatar build/height respected', src.includes('const vb=av?av.b:prof.b,vh=av?av.h:prof.h'));
ok('avatar style clamped to picker range', src.includes('Math.min(6,Math.round(av.style))'));
ok('FACE_EDITOR.applyTo called defensively for avatar',
   (src.match(/window\.FACE_EDITOR&&window\.FACE_EDITOR\.applyTo/g) || []).length >= 2 &&
   src.includes('applyTo(o,THREE)'));
ok('locomotion clips untouched (upright gait)',
   src.includes("Jog:'93bbfe34'") && src.includes("Run:'mocaprun01'"));

ok('crowd density setter + full-count instancing', src.includes('G.setCrowdDensity=function') &&
   src.includes('m.userData.full=N'));
ok('blob shadow opacity tuned by quality', src.includes('n.userData.blob') &&
   src.includes("q===0?.55:.4"));
ok('one stadium rim light (fragment cost)', !src.includes('rim2'));
console.log(fails ? ('\n' + fails + ' FAILURES') : '\nALL PASS');
process.exit(fails ? 1 : 0);
