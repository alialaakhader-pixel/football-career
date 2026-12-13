/* EL6 service worker v13 (AAA build 2026.12.13-20): fast start, never stale code.
   Strategy per request class:
   - Navigation / index.html / unversioned code: NETWORK-FIRST with a 1.8s timeout,
     cache only as offline/slow fallback, refreshed in the background on every hit.
     A published fix therefore reaches the player on the next open when online.
   - Versioned code (…?v=…): CACHE-FIRST. The URL itself is the version — a new
     publish changes the URL, so a cached copy can never be stale. Instant start.
   - Heavy media (glb/jpg/mp3…): CACHE-FIRST, revalidated only when the cached
     copy is older than 7 days (Date header) — revalidating a 2.6MB model on
     every open burned weak-device data for nothing.
   - assets/*.json (clips): stale-while-revalidate — instant, fresh next open.
   - Code cache is count-trimmed too: every ?v= publish used to leak entries.
   - version.json / range requests / non-GET / cross-origin: network only. */
const CODE_CACHE = 'el6-code-v13';
const MEDIA_CACHE = 'el6-media-v13';
const KEEP = [CODE_CACHE, MEDIA_CACHE];
const NET_TIMEOUT = 1800;
const MEDIA_MAX = 120; /* entries, trimmed oldest-first */
const CODE_MAX = 60;
const MEDIA_FRESH_MS = 7 * 24 * 3600 * 1000;

self.addEventListener('install', e => {
  /* Precache only the shell entry so a first offline open still boots;
     failures are ignored (assets may not exist on every deploy target). */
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

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error('net-timeout')), ms))]);
}

async function networkFirst(req, preload) {
  const cache = await caches.open(CODE_CACHE);
  try {
    const pre = preload ? await withTimeout(preload, NET_TIMEOUT).catch(() => null) : null;
    const res = pre || await withTimeout(fetch(req), NET_TIMEOUT);
    if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (_) {
    const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) {
      /* Serve the fallback now, refresh it for next time — never stuck stale. */
      fetch(req).then(r => { if (r.ok) return cache.put(req, r); }).catch(() => {});
      return hit;
    }
    throw _;
  }
}

function isFresh(res) {
  const d = res && res.headers && res.headers.get('date');
  if (!d) return false;
  const t = Date.parse(d);
  return isFinite(t) && (Date.now() - t) < MEDIA_FRESH_MS;
}

async function cacheFirst(req, cacheName, revalidate) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) {
    if (revalidate && (revalidate === 'always' || !isFresh(hit))) {
      fetch(req).then(r => { if (r.ok) return cache.put(req, r); }).catch(() => {});
    }
    return hit;
  }
  const res = await fetch(req);
  if (res && res.ok) {
    cache.put(req, res.clone()).then(() =>
      trimCache(cacheName, cacheName === MEDIA_CACHE ? MEDIA_MAX : CODE_MAX)
    ).catch(() => {});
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

  const isMedia = /\.(glb|gltf|bin|jpg|jpeg|png|webp|ktx2|mp3|ogg|mp4|woff2?)$/i.test(url.pathname);
  if (isMedia) { e.respondWith(cacheFirst(req, MEDIA_CACHE, true)); return; }

  /* clips.json & friends: serve cached instantly, refresh in background */
  if (/\/assets\/.*\.json$/i.test(url.pathname)) {
    e.respondWith(cacheFirst(req, MEDIA_CACHE, 'always'));
    return;
  }

  const isCode = /\.(js|css|json|html|webmanifest)$/i.test(url.pathname) || req.mode === 'navigate';
  if (!isCode) return;

  /* Versioned asset URL (?v=…): immutable by construction → cache-first, no revalidate. */
  if (url.searchParams.has('v') && req.mode !== 'navigate') {
    e.respondWith(cacheFirst(req, CODE_CACHE, false));
    return;
  }
  e.respondWith(networkFirst(req, e.preloadResponse));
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
