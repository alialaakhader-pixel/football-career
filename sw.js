/* EL6 service worker v8 (AAA build 2026.12.13-15): code is NETWORK-ONLY.
   HTML/JS/JSON are never served from cache, so a published fix reaches the
   player's phone on the next open. Only heavy media may be cached. */
const CACHE='el6-media-v11';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==location.origin)return;
 const isMedia=/\.(glb|gltf|bin|jpg|png|webp|ktx2|mp3|ogg|mp4)$/i.test(url.pathname);
 if(!isMedia)return; /* code & navigation: straight to network, no cache */
 e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{
  if(r&&r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp))}
  return r;
 })));
});
