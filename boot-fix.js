/* EL6 boot-fix v22 — اللعبة تشتغل أولًا، و3D يتحمّل عند الحاجة.
   Root cause of "not working" on weak devices: six ES modules imported
   three.js (~2.1MB) eagerly at boot on top of ~37 classic scripts, and
   versioned script URLs were cache-first while their contents changed
   between publishes, so phones ran a mix of old/new files. Now: heavy 3D
   modules load on demand with retry, and every script URL is re-versioned.
   v22 hardening: a hung import surfaces a retry within ~35s instead of
   ~3min, unknown module names reject cleanly, the life placeholder never
   removes itself into a void, and the exact script URLs this page loaded
   are seeded into the SW code cache so an offline reopen after the very
   first visit still boots (first-visit scripts bypass the SW). */
(function(){
'use strict';
/* Coordinator: V must always match the ?v= cache-bust in index.html. */
var V='aaa-20261213-24';
/* Must match CODE_CACHE in sw.js. */
var CODE_CACHE='el6-code-v16';
var MODS={g3d:'./g3d.js?v='+V,life:'./life-mode.js?v='+V,lifeAreas:'./life-areas.js?v='+V,
 training:'./training-3d.js?v='+V,locker:'./locker.js?v='+V,vip:'./vip.js?v='+V};
/* Test seams (unset in production): window.__el6Import, __EL6_MOD_TIMEOUT_MS */
var importer=(typeof window!=='undefined'&&window.__el6Import)||function(u){return import(u)};
var TIMEOUT=(typeof window!=='undefined'&&window.__EL6_MOD_TIMEOUT_MS)||35000;
var BACKOFF=(typeof window!=='undefined'&&window.__EL6_MOD_BACKOFF_MS)||800;
var cache={};
function once(name){
 if(!MODS[name])return Promise.reject(new Error('unknown module '+name));
 if(cache[name])return cache[name];
 var attempt=function(n){
  var timedOut=false;
  return Promise.race([
   importer(MODS[name]),
   new Promise(function(_,rej){setTimeout(function(){timedOut=true;
    var e=new Error('timeout '+name);e.timeout=true;rej(e)},TIMEOUT)})
  ]).catch(function(e){
   /* A timeout means the browser is still fetching that exact module URL;
      re-importing it returns the same pending fetch, so auto-retry only
      prolongs the dead spinner. Surface the retry UI now — by the time
      the player taps, the background import has usually finished and
      the next call resolves instantly. Fast failures (404/drop) retry. */
   if(!timedOut&&n<2)return new Promise(function(r){setTimeout(r,BACKOFF*(n+1))}).then(function(){return attempt(n+1)});
   delete cache[name];throw e;
  });
 };
 cache[name]=attempt(0);
 return cache[name];
}
window.__loadMod=function(name){return once(name)};
window.__load3D=function(){return once('g3d')};
window.__modLoaded=function(name){return !!cache[name]};
/* Life entry placeholder: real button is created by life-mode itself. */
function lifePlaceholder(){
 if(document.getElementById('el6LifeBtn')||document.getElementById('el6LifeBtnLazy'))return;
 var st=document.createElement('style');
 st.textContent='body.hubOn #el6LifeBtnLazy,body.matchOn #el6LifeBtnLazy{display:none!important}';
 document.head.appendChild(st);
 var b=document.createElement('button');b.id='el6LifeBtnLazy';
 b.textContent='🌆 افتح عالم حياة اللاعب 3D';
 b.setAttribute('aria-label','فتح عالم حياة اللاعب ثلاثي الأبعاد');
 b.style.cssText='position:fixed;z-index:9998;left:12px;bottom:calc(36px + env(safe-area-inset-bottom,0px));border:2px solid #35c4ff;border-radius:13px;padding:10px 13px;background:linear-gradient(135deg,#0d3a6e,#07111f);color:#bfe9ff;font:900 13px system-ui,Tahoma,sans-serif;box-shadow:0 8px 28px #000b;min-height:44px;max-width:48vw;touch-action:manipulation';
 b.onclick=function(){
  b.disabled=true;b.textContent='⏳ جارِ تحميل عالم الحياة 3D…';
  /* lifeAreas is optional: its failure must not block the life world. */
  Promise.all([once('life'),once('lifeAreas').catch(function(){})]).then(function(){
   var real=document.getElementById('el6LifeBtn');
   if(real){b.remove();real.click()}
   else{ /* module loaded but made no entry: never vanish into a void */
    b.disabled=false;b.textContent='⚠️ تعذّر فتح عالم الحياة — المس لإعادة المحاولة';
   }
  }).catch(function(){
   b.disabled=false;b.textContent='⚠️ تعذّر التحميل — المس لإعادة المحاولة';
  });
 };
 document.body.appendChild(b);
}
if(document.body)lifePlaceholder();else document.addEventListener('DOMContentLoaded',lifePlaceholder);
/* Seed the SW code cache with the exact (versioned) script URLs this page
   loaded. On the first visit those scripts bypass the not-yet-active SW,
   so without this an offline reopen would serve index.html from cache
   and then fail every script. No-op when entries already exist (the
   normal repeat-visit case); force-cache reuses the HTTP cache the boot
   just filled, so this costs ~no extra data. Fully failure-isolated. */
function seedCodeCache(){
 try{
  if(!('caches' in window)||!document.scripts)return;
  var c=navigator.connection||{};
  if(c.saveData||/2g/.test(c.effectiveType||''))return;
  var urls=[];
  for(var i=0;i<document.scripts.length;i++){
   var src=document.scripts[i].src;
   if(src&&src.indexOf(location.origin)===0&&urls.indexOf(src)<0)urls.push(src);
  }
  urls.push(new URL('./index.html',location.href).href);
  caches.open(CODE_CACHE).then(function(cacheObj){
   var idx=0;
   var worker=function(){
    if(idx>=urls.length)return Promise.resolve();
    var u=urls[idx++];
    return cacheObj.match(u).then(function(hit){
     if(hit)return null;
     return fetch(u,{cache:'force-cache'}).then(function(r){
      if(r&&r.ok)return cacheObj.put(u,r);
     }).catch(function(){});
    }).catch(function(){}).then(worker);
   };
   /* 4 lanes: fill fast without competing with gameplay traffic */
   return Promise.all([worker(),worker(),worker(),worker()]);
  }).catch(function(){});
 }catch(e){}
}
function idleSeed(){
 if('requestIdleCallback' in window)requestIdleCallback(seedCodeCache,{timeout:15000});
 else setTimeout(seedCodeCache,4000);
}
if(document.readyState==='complete')idleSeed();
else window.addEventListener('load',idleSeed,{once:true});
/* Warm g3d only on capable devices + decent connection, after menu is usable.
   3g is excluded: pre-downloading ~1.3MB there steals the link from play. */
function warm(){
 try{
  if(document.hidden)return;
  var c=navigator.connection||{};
  if(c.saveData||/2g|3g/.test(c.effectiveType||''))return;
  if(c.downlink&&c.downlink<2)return;
  var mem=navigator.deviceMemory||4,cores=navigator.hardwareConcurrency||4;
  if(mem<3||cores<4)return;
  once('g3d').catch(function(){});
 }catch(e){}
}
if('requestIdleCallback' in window)requestIdleCallback(function(){setTimeout(warm,3000)},{timeout:9000});
else setTimeout(warm,7000);
})();
