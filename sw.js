/* EL6 service worker v4: code is NETWORK-FIRST so fixes reach players immediately.
   Only static media may be served cache-first. Old caches are deleted on activate. */
const CACHE='legend-shell-v4';
const SHELL=['./','./index.html','./manifest.webmanifest'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL).catch(()=>{})))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==location.origin)return;
 if(/\.(glb|gltf|bin|jpg|png|webp|ktx2|mp3|ogg|mp4)$/i.test(url.pathname))return;
 const isCode=req.mode==='navigate'||/\.(html|js|json|webmanifest)$/i.test(url.pathname)||url.pathname.endsWith('/');
 if(isCode){
  e.respondWith(fetch(req,{cache:'no-cache'}).then(r=>{
   if(r&&r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req.mode==='navigate'?'./index.html':req,cp))}
   return r;
  }).catch(()=>caches.match(req).then(r=>r||caches.match('./index.html'))));
  return;
 }
 e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{
  if(r&&r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp))}
  return r;
 })));
});
