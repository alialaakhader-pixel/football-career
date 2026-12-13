// Behavioural tests for sw.js + boot-fix.js (run: node tests/boot-sw.test.mjs)
// Real handler logic in a vm with mocked CacheStorage/fetch/DOM — covers the
// dead-screen, duplicate-fetch, hung-import and placeholder-void regressions.
import fs from 'node:fs';
import vm from 'node:vm';
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL'), name, extra); if (!cond) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ================= service worker ================= */
const swSrc = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
function makeSW(fetchImpl) {
  const stores = new Map();
  const keyOf = (req, ignoreSearch) => {
    let u = typeof req === 'string' ? new URL(req, 'https://x.test/').href : req.url;
    if (ignoreSearch) u = u.split('?')[0];
    return u;
  };
  const cacheObj = name => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return {
      match: async (req, o = {}) => m.get(keyOf(req, o.ignoreSearch)) || undefined,
      put: async (req, res) => { m.set(keyOf(req), res); },
      keys: async () => [...m.keys()].map(url => ({ url })),
      delete: async req => m.delete(keyOf(req)),
    };
  };
  const handlers = {};
  const self = {
    __EL6_NET_TIMEOUT: 50,
    addEventListener: (t, fn) => { handlers[t] = fn; },
    skipWaiting: async () => {}, clients: { claim: async () => {} },
    registration: {},
  };
  const sandbox = {
    self, console, URL, setTimeout, Promise,
    location: { origin: 'https://x.test' },
    caches: {
      open: async name => cacheObj(name),
      keys: async () => [...stores.keys()],
      delete: async name => stores.delete(name),
    },
    fetch: fetchImpl,
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(swSrc, sandbox);
  const fire = req => {
    let responded = null; const waits = [];
    handlers.fetch({ request: req, preloadResponse: null,
      respondWith: p => { responded = Promise.resolve(p); },
      waitUntil: p => waits.push(Promise.resolve(p).catch(() => {})) });
    return { responded, waits };
  };
  const req = (path, mode = 'cors') => ({ method: 'GET', url: 'https://x.test' + path,
    mode, headers: { has: () => false } });
  const res = (body, okFlag = true, date) => ({ ok: okFlag, status: okFlag ? 200 : 500, body,
    headers: { get: h => (h === 'date' && date ? date : null) },
    clone() { return res(body, okFlag, date); } });
  return { fire, req, res, stores, cacheObj };
}

/* slow network, nothing cached: must WAIT, not reject into a dead screen */
{
  let fetches = 0;
  const sw = makeSW(async () => { fetches++; await sleep(130); return sw.res('fresh'); });
  const t0 = Date.now();
  const out = await sw.fire(sw.req('/', 'navigate')).responded;
  ok('SW slow first visit waits for network (no dead screen)',
     out.body === 'fresh' && Date.now() - t0 >= 120 && fetches === 1,
     `waited=${Date.now() - t0}ms fetches=${fetches}`);
}
/* slow network, cache present: serve cache at timeout, ONE fetch refreshes it */
{
  let fetches = 0;
  const sw = makeSW(async () => { fetches++; await sleep(130); return sw.res('fresh'); });
  await sw.cacheObj('el6-code-v15').put(sw.req('/a.js?v=1'), sw.res('cached'));
  const t0 = Date.now();
  const { responded, waits } = sw.fire(sw.req('/a.js?v=1'));
  const out = await responded;
  const servedMs = Date.now() - t0;
  await Promise.all(waits); await sleep(160);
  const after = await sw.cacheObj('el6-code-v15').match(sw.req('/a.js?v=1'));
  ok('SW slow+cache serves cache fast, single fetch refreshes',
     out.body === 'cached' && servedMs < 120 && fetches === 1 && after.body === 'fresh',
     `served=${servedMs}ms fetches=${fetches} cacheNow=${after && after.body}`);
}
/* offline / server-error with cache: cache wins; without cache: real error */
{
  const sw = makeSW(async () => { throw new Error('offline'); });
  await sw.cacheObj('el6-code-v15').put(sw.req('/b.js'), sw.res('cached'));
  ok('SW offline serves cache', (await sw.fire(sw.req('/b.js')).responded).body === 'cached');
  let threw = false;
  try { await sw.fire(sw.req('/nope.js')).responded; } catch (e) { threw = true; }
  ok('SW offline+no cache rejects (nothing to serve)', threw);
  const sw500 = makeSW(async () => sw500.res('err', false));
  await sw500.cacheObj('el6-code-v15').put(sw500.req('/c.js'), sw500.res('cached'));
  ok('SW 500 falls back to cache', (await sw500.fire(sw500.req('/c.js')).responded).body === 'cached');
}
/* media: fresh cache = zero network; stale = background revalidate */
{
  let fetches = 0;
  const sw = makeSW(async () => { fetches++; return sw.res('new-model'); });
  await sw.cacheObj('el6-media-v15').put(sw.req('/m.glb'),
    sw.res('model', true, new Date().toUTCString()));
  const out = await sw.fire(sw.req('/m.glb')).responded;
  ok('SW fresh media served with no network', out.body === 'model' && fetches === 0);
  await sw.cacheObj('el6-media-v15').put(sw.req('/old.glb'),
    sw.res('old', true, new Date(Date.now() - 8 * 864e5).toUTCString()));
  const f2 = sw.fire(sw.req('/old.glb'));
  ok('SW stale media served instantly + revalidates',
     (await f2.responded).body === 'old');
  await Promise.all(f2.waits); await sleep(10);
  ok('SW stale media refreshed in background', fetches === 1 &&
     (await sw.cacheObj('el6-media-v15').match(sw.req('/old.glb'))).body === 'new-model');
}
/* version.json / range / cross-origin bypass the SW entirely */
{
  const sw = makeSW(async () => sw.res('x'));
  ok('SW version.json bypassed', sw.fire(sw.req('/version.json')).responded === null);
  const range = sw.req('/v.mp4'); range.headers = { has: h => h === 'range' };
  ok('SW range request bypassed', sw.fire(range).responded === null);
}
/* code cache is trimmed: old ?v= publishes cannot leak forever */
{
  const sw = makeSW(async () => sw.res('code'));
  const c = sw.cacheObj('el6-code-v15');
  for (let i = 0; i < 75; i++) await c.put(sw.req(`/old${i}.js?v=old`), sw.res('o'));
  const waits = [];
  for (let i = 0; i < 25; i++) waits.push(...sw.fire(sw.req(`/n${i}.js?v=new`)).waits);
  await Promise.all(waits); await sleep(20);
  const size = (await c.keys()).length;
  ok('SW code cache trimmed to cap', size <= 80, 'size=' + size);
}

/* ================= boot-fix ================= */
const bfSrc = fs.readFileSync(new URL('../boot-fix.js', import.meta.url), 'utf8');
function makeBoot(importImpl, extra = {}) {
  const registry = new Map();
  const el = tag => ({ tag, id: '', style: {}, textContent: '', disabled: false,
    removed: false, clicked: 0, setAttribute() {},
    remove() { this.removed = true; registry.delete(this.id); },
    click() { this.clicked++; if (this.onclick) this.onclick(); } });
  const document = {
    readyState: 'complete', hidden: false, scripts: extra.scripts || [],
    head: { appendChild() {} },
    body: { appendChild(e) { if (e.id) registry.set(e.id, e); } },
    createElement: el,
    getElementById: id => registry.get(id) || null,
    addEventListener() {},
  };
  const sandbox = {
    console, setTimeout, Promise, URL,
    document, navigator: extra.navigator || {},
    location: { origin: 'https://x.test', href: 'https://x.test/index.html' },
    requestIdleCallback: cb => { if (extra.runIdle) cb(); return 1; },
    addEventListener() {},
    __el6Import: importImpl, __EL6_MOD_TIMEOUT_MS: 40, __EL6_MOD_BACKOFF_MS: 5,
    ...(extra.sandbox || {}),
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.runInNewContext(bfSrc, sandbox);
  return { sandbox, registry, el };
}

/* unknown module rejects cleanly instead of importing "undefined" */
{
  const { sandbox } = makeBoot(async () => ({}));
  let msg = '';
  try { await sandbox.__loadMod('nope'); } catch (e) { msg = e.message; }
  ok('boot unknown module rejects', /unknown module/.test(msg));
}
/* fast failures retry (404/drop), then succeed */
{
  let n = 0;
  const { sandbox } = makeBoot(async () => { if (++n < 3) throw new Error('404'); return { ok: 1 }; });
  const out = await sandbox.__loadMod('g3d');
  ok('boot fast-fail retries then loads', out.ok === 1 && n === 3);
  await sandbox.__loadMod('g3d');
  ok('boot loaded module is cached (no re-import)', n === 3);
}
/* hung import: surfaces in ~timeout, no pointless auto-retry, tap-retry works */
{
  let n = 0;
  const { sandbox } = makeBoot(() => (++n === 1 ? new Promise(() => {}) : Promise.resolve({ ok: 2 })));
  const t0 = Date.now(); let err = null;
  try { await sandbox.__load3D(); } catch (e) { err = e; }
  ok('boot hung import times out fast, single attempt',
     !!err && err.timeout && n === 1 && Date.now() - t0 < 500, `t=${Date.now() - t0}ms n=${n}`);
  ok('boot retry after timeout can succeed', (await sandbox.__load3D()).ok === 2 && n === 2);
}
/* life placeholder: module loads but creates no button -> placeholder stays */
{
  const { sandbox, registry } = makeBoot(async () => ({}));
  const b = registry.get('el6LifeBtnLazy');
  ok('boot life placeholder created', !!b);
  b.click(); await sleep(30);
  ok('boot placeholder never vanishes into void',
     !b.removed && b.disabled === false && /إعادة المحاولة/.test(b.textContent));
}
/* life placeholder: real button appears -> placeholder hands over */
{
  let boot;
  boot = makeBoot(async url => {
    if (url.includes('life-mode')) {
      const real = boot.el('button'); real.id = 'el6LifeBtn';
      boot.registry.set('el6LifeBtn', real);
    }
    return {};
  });
  const b = boot.registry.get('el6LifeBtnLazy');
  b.click(); await sleep(30);
  const real = boot.registry.get('el6LifeBtn');
  ok('boot placeholder hands over to real life button',
     b.removed && real && real.clicked === 1);
}
/* code-cache seeding: exact loaded script URLs, skips existing entries */
{
  const puts = [], fetches = [];
  const caches = { open: async () => ({
    match: async u => (u.includes('already') ? { ok: true } : undefined),
    put: async (u, r) => { puts.push(u); },
  }) };
  makeBoot(async () => ({}), {
    runIdle: true,
    scripts: [{ src: 'https://x.test/a.js?v=aaa-20261213-22' },
              { src: 'https://x.test/already.js?v=aaa-20261213-22' },
              { src: 'https://other.test/x.js' }],
    sandbox: { caches, fetch: async u => { fetches.push(u); return { ok: true }; } },
  });
  await sleep(30);
  ok('boot seeds missing script+index into code cache, skips cached/cross-origin',
     puts.some(u => u.includes('a.js')) && puts.some(u => u.endsWith('/index.html')) &&
     !fetches.some(u => u.includes('already') || u.includes('other.test')),
     'puts=' + puts.join(','));
}

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
