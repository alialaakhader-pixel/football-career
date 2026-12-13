/* EL6 service worker v15: fast start, never stale code, never a dead screen.
   Strategy per request class:
   - Navigation / code (js/css/json/html): NETWORK-FIRST with a 1.8s soft
     timeout. If the network is slower than that and a cached copy exists,
     the cached copy is served immediately while the SAME in-flight fetch
     refreshes the cache in the background (no duplicate download).
     If there is NO cached copy, the fetch is awaited however long it
     takes — v14 rejected at 1.8s and a slow first visit got a dead
     screen even though the network was working. A non-OK response also
     falls back to cache instead of breaking the boot.
   - Heavy media (glb/jpg/mp3…): CACHE-FIRST, revalidated only when the
     cached copy is older than 7 days (Date header) — revalidating a 2.6MB
     model on every open burned weak-device data for nothing.
   - assets/*.json (clips): stale-while-revalidate — instant, fresh next open.
   - Code and media caches are count-trimmed (old ?v= publishes leak).
   - version.json / range requests / non-GET / cross-origin: network only. */
const CODE_CACHE = 'el6-code-v15';
const MEDIA_CACHE = 'el6-media-v15';
const KEEP = [CODE_CACHE, MEDIA_CACHE];
const NET_TIMEOUT = (typeof self.__EL6_NET_TIMEOUT === 'number') ? self.__EL6_NET_TIMEOUT : 1800;
const MEDIA_MAX = 120; /* entries, trimmed oldest-first */
const CODE_MAX = 80;
const MEDIA_FRESH_MS = 7 * 24 * 3600 * 1000;
let putsSinceTrim = 0;

self.addEventListener('install', e => {
  /* Precache only the shell entry so a first offline open still boots;
     failures are ignored (assets may not exist on every deploy target).
     boot-fix.js additionally seeds the exact versioned script URLs the
     page actually loaded into CODE_CACHE (see seedCodeCache there). */
  e.waitUntil((async () => {
    const c = await caches.open(CODE_CACHE);
    await Promise.all(['./index.html', './manifest.webmanifest'].map(u =>
      fetch(u, { cache: 'reload' }).then(r => { if (r.ok) return c.put(u, r); }).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    /* Migrate heavy media from older caches instead of re-downloading glb/textures. */
    const media = await caches.open(MEDIA_CACHE);
    for (const name of await caches.keys()) {
      if (KEEP.includes(name)) continue;
      if (/media/.test(name)) {
        const old = await caches.open(name);
        for (const req of await old.keys()) {
          if (!(await media.match(req))) {
            const hit = await old.match(req);
            if (hit) await media.put(req, hit);
          }
        }
      }
      await caches.delete(name);
    }
    await trimCache(MEDIA_CACHE, MEDIA_MAX);
    await trimCache(CODE_CACHE, CODE_MAX);
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.enable(); } catch (_) {}
    }
    await self.clients.claim();
  })());
});

async function trimCache(name, max) {
  const c = await caches.open(name);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

/* Cache a good response; trim occasionally instead of on every put
   (trimming scans all keys — doing it per script would jank the boot). */
async function putAndMaybeTrim(cacheName, cache, req, res) {
  try {
    await cache.put(req, res);
    if (++putsSinceTrim >= 20) {
      putsSinceTrim = 0;
      await trimCache(cacheName, cacheName === MEDIA_CACHE ? MEDIA_MAX : CODE_MAX);
    }
  } catch (_) { /* quota etc.: serving must never fail because caching did */ }
}

async function networkFirst(req, preload, waitUntil) {
  const cache = await caches.open(CODE_CACHE);
  const hitP = cache.match(req, { ignoreSearch: req.mode === 'navigate' }).catch(() => null);
  /* Exactly one network fetch per request. v14 fired a second refresh
     fetch after serving cache, doubling boot traffic on slow links. */
  const netP = (async () => {
    const pre = preload ? await preload.catch(() => null) : null;
    return pre || fetch(req);
  })();
  const storeP = netP.then(res => {
    if (res && res.ok) return putAndMaybeTrim(CODE_CACHE, cache, req, res.clone());
  }).catch(() => {});
  if (waitUntil) waitUntil(storeP);

  const raced = await Promise.race([
    netP.then(res => ({ res }), err => ({ err })),
    new Promise(r => setTimeout(() => r({ timeout: true }), NET_TIMEOUT)),
  ]);
  if (raced.res) {
    if (raced.res.ok) return raced.res;
    const hit = await hitP;          /* server error: cached code beats a broken boot */
    return hit || raced.res;
  }
  if (raced.err) {
    const hit = await hitP;
    if (hit) return hit;
    throw raced.err;                 /* genuinely offline with nothing cached */
  }
  /* Soft timeout: serve cache now if we have it; the in-flight fetch
     still refreshes it via storeP. With no cache, wait for the network
     instead of rejecting into a dead screen. */
  const hit = await hitP;
  if (hit) return hit;
  const res = await netP;
  return res;
}

function isFresh(res) {
  const d = res && res.headers && res.headers.get('date');
  if (!d) return false;
  const t = Date.parse(d);
  return isFinite(t) && (Date.now() - t) < MEDIA_FRESH_MS;
}

async function cacheFirst(req, cacheName, revalidate, waitUntil) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) {
    if (revalidate && (revalidate === 'always' || !isFresh(hit))) {
      const p = fetch(req).then(r => { if (r.ok) return cache.put(req, r); }).catch(() => {});
      if (waitUntil) waitUntil(p);   /* else the SW may die before the put lands */
    }
    return hit;
  }
  let res;
  try {
    res = await fetch(req);
  } catch (e) {
    /* One retry for a transient drop; a failed optional asset then
       rejects to its loader, which has its own fallback. */
    await new Promise(r => setTimeout(r, 600));
    res = await fetch(req);
  }
  if (res && res.ok) {
    const p = putAndMaybeTrim(cacheName, cache, req, res.clone());
    if (waitUntil) waitUntil(p);
  }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.headers.has('range')) return; /* 206 partials must not enter the cache */
  if (/version\.json$/.test(url.pathname)) return; /* update check: always live */

  const waitUntil = p => { try { e.waitUntil(p); } catch (_) {} };
  const isMedia = /\.(glb|gltf|bin|jpg|jpeg|png|webp|ktx2|mp3|ogg|mp4|woff2?)$/i.test(url.pathname);
  if (isMedia) { e.respondWith(cacheFirst(req, MEDIA_CACHE, true, waitUntil)); return; }

  /* clips.json & friends: serve cached instantly, refresh in background */
  if (/\/assets\/.*\.json$/i.test(url.pathname)) {
    e.respondWith(cacheFirst(req, MEDIA_CACHE, 'always', waitUntil));
    return;
  }

  const isCode = /\.(js|css|json|html|webmanifest)$/i.test(url.pathname) || req.mode === 'navigate';
  if (!isCode) return;

  /* Code is ALWAYS network-first. Cache-first versioned URLs mixed
     old/new files on phones when a publish changed a file without
     changing its ?v=, which broke the game. Cache is the slow/offline
     fallback only (see networkFirst for the no-dead-screen rules). */
  e.respondWith(networkFirst(req, e.preloadResponse, waitUntil));
});

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  if (d.type === 'TRIM') e.waitUntil(Promise.all([trimCache(MEDIA_CACHE, MEDIA_MAX), trimCache(CODE_CACHE, CODE_MAX)]));
  if (d.type === 'CLEAR_CODE') e.waitUntil(caches.delete(CODE_CACHE));
  if (d.type === 'GET_VERSION' && e.ports && e.ports[0]) {
    e.ports[0].postMessage({ code: CODE_CACHE, media: MEDIA_CACHE });
  }
});
