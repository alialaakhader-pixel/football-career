/* v10 merge guards: four rounds in one stage, cache -10, no dead refs. */
import assert from 'node:assert';import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const idx=read('index.html'),cp=read('cp11.js'),g3=read('g3d.js'),au=read('audio-v10.js');
for(const f of['pro-skills.js','ui4.js','ui7.js','cp11.js','save-io.js','g3d.js','life.js','life-ui.js','life-mode.js','career-life-plus.js','football-plus.js','audio-v10.js'])
 assert.ok(idx.includes(f+'?v=20261222-10'),f+' cache -10');
assert.ok(idx.includes("life.html?v=20261222-10"),'life.html cache -10');
assert.ok(!/20261222-[89]/.test(idx),'no stale -8/-9 cache in index');
assert.ok(idx.includes('v2026.12.22-16'),'build badge bumped');
/* cp11: live outside name-bar kept AND career esc kept */
assert.ok(cp.includes('lt3')&&cp.includes('esc(clubName())'),'cp11 live name-bar + esc merge');
assert.ok(cp.includes('#121722'),'cp11 live suit colour kept');
/* audio embedded, no binary dependency */
assert.ok((au.match(/data:audio\/mpeg;base64,/g)||[]).length>=9,'audio embedded >=9');
assert.ok(!au.includes("src:'assets/audio")&&!au.includes(':"assets/audio'),'no mp3 file refs');
assert.ok(!fs.existsSync(new URL('../assets/alt',import.meta.url)),'alt/ removed from stage');
const clips=JSON.parse(read('assets/p/clips.json'));
assert.strictEqual((clips.clips||clips).length,33,'33 clips');
assert.ok(g3.includes('clips.json?v=20261222-10'),'clips cache -10');
console.log('v10-merge ALL PASS');
