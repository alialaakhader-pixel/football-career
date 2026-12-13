// Perf layer checks (run: node tests/perf.test.mjs)
// Governor hysteresis, device detection, pool, task slicing, loader, adapter,
// deterministic before/after simulation, and SW strategy invariants.
import fs from 'node:fs';
import vm from 'node:vm';
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL'), name, extra); if (!cond) fails++; };

const src = fs.readFileSync(new URL('../perf.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const sandbox = { console, setTimeout, Promise, performance };
sandbox.globalThis = sandbox;
vm.runInNewContext(src, sandbox);
const PERF = sandbox.PERF;
ok('PERF exposed', !!PERF && PERF.LADDER.length === 6);
ok('ladder monotonic rs/shadow/view', PERF.LADDER.every((p, i, a) =>
  i === 0 || (p.view >= a[i - 1].view && p.crowd >= a[i - 1].crowd && p.ql >= a[i - 1].ql)));

/* ---- device detection ---- */
const weak = PERF.detectDevice({ ua: 'Mozilla Android Mobile', cores: 4, memory: 2, dpr: 2.6,
  screenW: 412, screenH: 915, touch: true, gpu: 'Mali-G52', webgl2: true });
const strong = PERF.detectDevice({ ua: 'Windows NT', cores: 16, memory: 16, dpr: 1,
  screenW: 1920, screenH: 1080, gpu: 'NVIDIA GeForce RTX 4070', webgl2: true });
const midPhone = PERF.detectDevice({ ua: 'iPhone', cores: 6, memory: 6, dpr: 3,
  screenW: 393, screenH: 852, touch: true, gpu: 'Apple A16 GPU', webgl2: true });
console.log('devices weak/mid/strong', [weak, midPhone, strong].map(d => `${d.score}/cap${d.cap}/start${d.start}`).join(' '));
ok('weak device capped low + 30fps target', weak.cap <= 2 && weak.targetFps === 30);
ok('strong device uncapped', strong.cap === 5 && strong.start >= 4);
ok('mid phone in middle', midPhone.cap >= 3 && midPhone.cap <= 5 && midPhone.score > weak.score);
ok('saveData -> slowNet', PERF.detectDevice({ saveData: true }).slowNet === true);
ok('no-webgl2 penalised', PERF.detectDevice({ webgl2: false }).score < PERF.detectDevice({ webgl2: true }).score);

/* ---- governor ---- */
function feed(gov, dtMs, seconds) { const n = Math.round(seconds * 1000 / dtMs); for (let i = 0; i < n; i++) gov.tick(dtMs); }
let applied = [];
const gov = PERF.createGovernor({ start: 5, cap: 5, persist: false,
  apply: (p, prev, why) => applied.push([p.level, why]) });
ok('init applies start profile', applied.length === 1 && applied[0][1] === 'init');
feed(gov, 16.7, 3);
ok('stable 60fps: no change at cap', gov.level() === 5 && gov.stats().changes === 0, JSON.stringify(gov.stats()));
feed(gov, 34, 6); /* ~29fps sustained */
ok('sustained 29fps downgrades', gov.level() < 5, 'level=' + gov.level());
const lvlAfterDown = gov.level();
feed(gov, 34, 20);
ok('keeps stepping down under load', gov.level() <= lvlAfterDown && gov.level() >= 0, 'level=' + gov.level());
feed(gov, 8, 30); /* huge headroom: climbs back slowly, one rung per cooldown+good window */
ok('recovers upward with headroom', gov.level() > 0, 'level=' + gov.level());
ok('no oscillation storm', gov.stats().changes <= 14, 'changes=' + gov.stats().changes);

/* outliers / pause / lock must not move quality */
const g2 = PERF.createGovernor({ start: 3, cap: 5, persist: false });
feed(g2, 16.7, 2);
for (let i = 0; i < 50; i++) g2.tick(900); /* tab switches */
ok('tab-switch outliers ignored', g2.level() === 3);
g2.pause(true); feed(g2, 80, 10); g2.pause(false);
ok('paused frames ignored', g2.level() === 3);
g2.lock(true); feed(g2, 80, 10);
ok('locked governor holds', g2.level() === 3);
g2.lock(false); feed(g2, 80, 4);
ok('severe pressure drops >=1 (fast path)', g2.level() <= 2, 'level=' + g2.level());
const st = g2.stats();
ok('stats sane', st.p95Ms >= st.emaMs * 0.5 && st.jankFrames > 0 && st.frames > 0, JSON.stringify(st));

/* 30fps target: 33ms frames are fine, must not downgrade */
const g3 = PERF.createGovernor({ start: 2, cap: 3, targetFps: 30, persist: false });
feed(g3, 33.3, 10);
ok('30fps target tolerates 33ms frames', g3.level() === 2, 'level=' + g3.level());

/* cap enforcement */
const g4 = PERF.createGovernor({ start: 5, cap: 5, persist: false });
g4.setCap(2);
ok('setCap clamps level', g4.level() === 2);

/* ---- adapter to existing G3D API ---- */
const calls = [];
const fakeG = { ready: true, rs: 1, crowdGroups: [{ visible: true }, { visible: true }],
  setQuality(q) { calls.push('q' + q); }, stadLod(v) { calls.push('lod' + v); },
  setCrowdDensity(f) { calls.push('crowd' + f); },
  setStadDetail(v) { calls.push('detail' + v); },
  setFxOverdraw(v) { calls.push('fxOver' + v); },
  scene: () => ({ fog: { near: 90, far: 260 } }),
  camObj: () => ({ far: 400, updateProjectionMatrix() { calls.push('proj'); } }) };
PERF.applyToG3D(fakeG, PERF.LADDER[5], null);
ok('adapter disables legacy auto-drop', fakeG.noAuto === true);
ok('adapter applies rs+quality+fog', fakeG.rs === 1 && calls.includes('q2'));
calls.length = 0;
PERF.applyToG3D(fakeG, PERF.LADDER[4], PERF.LADDER[5]); /* rs changes, ql same */
ok('rs-only change still re-applies quality once', calls.filter(c => c.startsWith('q')).length === 1 && fakeG.rs === 0.9);
calls.length = 0;
PERF.applyToG3D(fakeG, PERF.LADDER[0], PERF.LADDER[1]);
ok('potato: crowd density + detail/fx off + shadow 0 stored',
  calls.includes('crowd0.3') && calls.includes('detailfalse') && calls.includes('fxOverfalse') &&
  fakeG._shadowSize === 0 && fakeG.fx === false, calls.join(','));

/* ---- pool ---- */
const pool = PERF.createPool(() => ({ x: 1 }), o => { o.x = 0; }, 4);
const a = pool.acquire(), b = pool.acquire();
ok('pool distinct objects', a !== b);
pool.release(a);
ok('double release rejected', pool.release(a) === false);
const c = pool.acquire();
ok('pool reuses + reset ran', c === a && c.x === 0 && pool.stats().reused === 1);
pool.release(b); pool.release(c);
pool.prewarm(10);
ok('prewarm capped', pool.stats().free <= 4);
const v = PERF.vec.acquire(); v.x = 9; PERF.vec.release(v);
ok('vec scratch reset', PERF.vec.acquire().x === 0);

/* ---- task queue slicing ---- */
const tq = PERF.createTaskQueue();
let ran = [];
tq.add(() => ran.push('low'), 0); tq.add(() => ran.push('high'), 5);
tq.run(50);
ok('priority order', ran.join() === 'high,low');
const tq2 = PERF.createTaskQueue();
let n = 0;
for (let i = 0; i < 20; i++) tq2.add(() => { const t = Date.now(); while (Date.now() - t < 3) {} n++; });
const first = tq2.run(4);
ok('budget slices work', first >= 1 && first < 20 && tq2.size() > 0, `ran=${first}`);
while (tq2.size()) tq2.run(4);
ok('all tasks eventually run', n === 20);

/* ---- loader: dedupe, concurrency, priority, saveData ---- */
let inFlight = 0, peak = 0, fetched = [];
const fakeFetch = url => { inFlight++; peak = Math.max(peak, inFlight); fetched.push(url);
  return new Promise(r => setTimeout(() => { inFlight--; r({ ok: true, headers: { get: () => '100' } }); }, 5)); };
const loader = PERF.createLoader({ fetch: fakeFetch, concurrency: 2 });
await Promise.all([loader.load('a.glb'), loader.load('a.glb'), loader.load('b.glb'), loader.load('c.glb')]);
ok('loader dedupes', fetched.filter(u => u === 'a.glb').length === 1 && loader.stats().deduped === 1);
ok('loader respects concurrency', peak <= 2, 'peak=' + peak);
ok('loader bytes tracked', loader.stats().bytes === 300);
const sd = PERF.createLoader({ fetch: fakeFetch, device: { slowNet: true } });
const before = fetched.length;
await sd.prefetch(['x.glb', 'y.glb']);
ok('prefetch skipped on saveData/2G', fetched.length === before && sd.stats().skipped === 2);
let tries = 0;
const flaky = PERF.createLoader({ fetch: () => (++tries === 1 ? Promise.reject(new Error('net')) : Promise.resolve({ ok: true })) });
await flaky.load('retry.glb');
ok('one retry on failure', tries === 2);

/* ---- reproducible before/after simulation + bench ---- */
for (const baseMs of [20, 26, 34]) {
  const sim = PERF.simulate({ seconds: 60, baseMs });
  console.log(`sim base=${baseMs}ms fixed`, sim.fixedUltra, 'governed', sim.governed);
  ok(`governor beats fixed-ultra @${baseMs}ms`, sim.governed.avgFps >= sim.fixedUltra.avgFps &&
     sim.governed.below30Pct <= sim.fixedUltra.below30Pct);
}
const simStrong = PERF.simulate({ seconds: 30, baseMs: 12 });
ok('strong device stays ultra', simStrong.governed.endLevel === 5);
const simA = PERF.simulate({ seconds: 60, baseMs: 26 });
const simB = PERF.simulate({ seconds: 60, baseMs: 26 });
ok('simulation deterministic', JSON.stringify(simA) === JSON.stringify(simB));

const gBench = PERF.createGovernor({ start: 3, cap: 5, persist: false });
const tickBench = PERF.bench(() => gBench.tick(16.7), { iterations: 20000, warmup: 1000 });
console.log('governor tick bench', tickBench);
ok('tick overhead < 0.01ms/frame', tickBench.medianMs < 0.01);
const allocBench = PERF.bench(() => { const o = { x: 1, y: 2, z: 3 }; return o.x; }, { iterations: 20000 });
const poolBench = PERF.bench(() => { const o = PERF.vec.acquire(); o.x = 1; PERF.vec.release(o); }, { iterations: 20000 });
console.log('alloc vs pool bench', allocBench, poolBench);

/* ---- stutter guard: periodic hitches step down even with fine EMA ---- */
const g5 = PERF.createGovernor({ start: 4, cap: 5, persist: false });
feed(g5, 16.7, 2);
for (let i = 0; i < 40 && g5.level() === 4; i++) { feed(g5, 16.7, 0.5); g5.tick(80); }
ok('periodic 80ms hitches downgrade (stutter)', g5.level() < 4, 'level=' + g5.level());

/* ---- slow network signals ---- */
ok('downlink<1.5 -> slowNet', PERF.detectDevice({ downlink: 0.8 }).slowNet === true);
ok('rtt>400 -> slowNet', PERF.detectDevice({ rtt: 600 }).slowNet === true);
ok('fast net not slow', PERF.detectDevice({ downlink: 20, rtt: 40, effType: '4g' }).slowNet === false);

/* ---- load simulation: parallel preview + warm cache ---- */
const load = PERF.simulateLoad({});
console.log('preview load sim', load);
ok('parallel preview load beats sequential', load.parallelS < load.sequentialS && load.speedup > 1.3);
ok('preview payload ~3.0MB', load.totalMB > 2.9 && load.totalMB < 3.2);
const loadSlow = PERF.simulateLoad({ bwBps: 0.5e6, rttMs: 600 });
ok('slow link: parallel still wins big', loadSlow.parallelS < loadSlow.sequentialS * 0.75,
  JSON.stringify(loadSlow));

/* ---- cost model: potato is a fraction of ultra on a weak phone ---- */
const cm0 = PERF.costModel(0), cm5 = PERF.costModel(5), cm2 = PERF.costModel(2);
console.log('costModel potato/saver/ultra', cm0, cm2, cm5);
ok('potato pixels < 15% of ultra', cm0.pixels < cm5.pixels * 0.15, `${cm0.pixels} vs ${cm5.pixels}`);
ok('potato crowd tris < 35% of ultra', cm0.crowdTris < cm5.crowdTris * 0.35);
ok('potato no shadow map, ultra 2048', cm0.shadowPx === 0 && cm5.shadowPx === 2048 * 2048);
ok('cost monotonic', PERF.LADDER.every((p, i) => i === 0 || PERF.costModel(i).pixels >= PERF.costModel(i - 1).pixels * 0.8));

/* ---- SW invariants ---- */
ok('SW new cache version v15', sw.includes("el6-code-v16") && sw.includes("el6-media-v16"));
ok('SW network-first navigation/code', sw.includes('networkFirst') && sw.includes("req.mode === 'navigate'"));
ok('SW code always network-first (no stale mix)', !sw.includes('cacheFirst(req, CODE_CACHE'));
ok('SW range requests bypass cache', sw.includes("headers.has('range')"));
ok('SW version.json never cached', sw.includes('version\\.json'));
ok('SW migrates old media cache', sw.includes('Migrate heavy media'));
ok('SW trims media cache', sw.includes('MEDIA_MAX'));
ok('SW skipWaiting + claim', sw.includes('skipWaiting') && sw.includes('clients.claim'));
ok('SW media revalidate age-gated (7d)', sw.includes('MEDIA_FRESH_MS') && sw.includes('isFresh'));
ok('SW assets json stale-while-revalidate', sw.includes("revalidate === 'always'"));
ok('SW code cache trimmed (no ?v= leak)', sw.includes('CODE_MAX') && sw.includes('trimCache(cacheName'));
ok('SW nav timeout 1.8s', sw.includes('NET_TIMEOUT') && sw.includes(': 1800'));


/* ---- v21: governor can actually climb at vsync (regression) ---- */
const gUp = PERF.createGovernor({ start: 2, cap: 5, persist: false });
feed(gUp, 16.7, 30); /* perfect 60Hz panel: dt can never beat the budget */
ok('vsync 60fps probes quality up', gUp.level() >= 3, 'level=' + gUp.level());
const gRetreat = PERF.createGovernor({ start: 3, cap: 5, persist: false });
feed(gRetreat, 16.7, 12);
const probed = gRetreat.level();
feed(gRetreat, 34, 6); /* probe cannot hold: must retreat, not sit at 29fps */
ok('failed probe retreats fast', probed === 4 && gRetreat.level() <= 3,
   `probed=${probed} now=${gRetreat.level()}`);
feed(gRetreat, 16.7, 15); /* anti ping-pong: no immediate re-probe after a drop */
ok('no ping-pong re-probe', gRetreat.level() <= 3, 'level=' + gRetreat.level());

/* ---- v21: weak-device 30fps target wins over blanket 60 in start() ---- */
const weakRun = PERF.start({ device: weak, targetFps: 60, probeGL: false });
ok('start() caps target at device 30fps', weakRun.targetFps === 30 &&
   weakRun.governor.stats().target === 30);
weakRun.stop();
const strongRun = PERF.start({ device: strong, targetFps: 60, probeGL: false });
ok('start() keeps 60fps on strong device', strongRun.targetFps === 60);
strongRun.stop();

/* ---- v21: loader timeout frees the slot; dedupe clones; lazy reports ---- */
sandbox.AbortController = AbortController;
const hangLoader = PERF.createLoader({ concurrency: 1, timeoutMs: 30, retries: 1,
  fetch: (url, o) => url === 'hang.glb'
    ? new Promise((_, rej) => { if (o && o.signal) o.signal.addEventListener('abort', () => rej(new Error('aborted'))); })
    : Promise.resolve({ ok: true, headers: { get: () => '1' } }) });
await hangLoader.load('hang.glb').then(() => ok('hung fetch rejects', false),
                                      () => ok('hung fetch rejects after timeout+retry', true));
ok('loader counted retry+failure', hangLoader.stats().retries === 1 && hangLoader.stats().failed === 1);
await hangLoader.load('ok.glb');
ok('slot freed after timeout', hangLoader.stats().loaded === 1);
const cloneLoader = PERF.createLoader({ fetch: () => Promise.resolve(
  { ok: true, headers: { get: () => '1' }, clone() { return { ok: true, cloned: true }; } }) });
const [r1, r2] = await Promise.all([cloneLoader.load('m.glb'), cloneLoader.load('m.glb')]);
ok('deduped callers get separate clones', r1.cloned && r2.cloned && r1 !== r2);
let lazyErr = null;
await new Promise(res => PERF.createLoader({ fetch: () => Promise.reject(new Error('nope')), retries: 0 })
  .lazy(null, 'x.png', (r, e) => { lazyErr = e; res(); }));
ok('lazy failure reported via cb(null,err)', !!lazyErr && /nope/.test(lazyErr.message));

/* ---- v21: chunk + adapter failure isolation ---- */
const tq3 = PERF.createTaskQueue();
let chunkDone = null, chunkRan = 0;
tq3.eachChunked([1, 2, 3], (v) => { if (v === 2) throw new Error('bad item'); chunkRan++; },
                50, (errors) => { chunkDone = errors; });
ok('eachChunked isolates item errors, done still fires', chunkRan === 2 && chunkDone === 1);
const calls2 = [];
const fakeG2 = { ready: true, rs: 1, setQuality() {}, setCrowdDensity() { throw new Error('crowd boom'); },
  setStadDetail(v) { calls2.push('detail' + v); }, scene: () => ({ fog: { near: 1, far: 2 } }),
  camObj: () => ({ far: 1, updateProjectionMatrix() {} }) };
const doneTags = PERF.applyToG3D(fakeG2, PERF.LADDER[3], null);
ok('throwing optional hook does not abort profile',
   doneTags.some(t => t.includes(':err')) && calls2.includes('detailtrue'), doneTags.join(','));

/* ---- v21: weak-start simulation (device start/cap/target, not ultra) ---- */
const simWeak = PERF.simulate({ seconds: 60, baseMs: 34, startLevel: weak.start, cap: weak.cap, targetFps: 30 });
console.log('sim weak-start base34', simWeak.governed);
ok('weak start stays within cap, playable fps', simWeak.governed.endLevel <= weak.cap &&
   simWeak.governed.avgFps >= 30);
ok('SW no-dead-screen + single-fetch markers',
   sw.includes('never a dead screen') && sw.includes('putAndMaybeTrim') &&
   sw.includes('await netP'));

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
