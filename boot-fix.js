/* EL6 boot-fix v22 — اللعبة تشتغل أولًا، و3D يتحمّل عند الحاجة.
   Root cause of "not working" on weak devices: six ES modules imported
   three.js (~2.1MB) eagerly at boot on top of ~37 classic scripts, and
   versioned script URLs were cache-first while their contents changed
   between publishes, so phones ran a mix of old/new files. Now: heavy 3D
   modules load on demand with retry, and every script URL is re-versioned. */
(function(){
'use strict';
var V='aaa-20261213-22';
var MODS={g3d:'./g3d.js?v='+V,life:'./life-mode.js?v='+V,lifeAreas:'./life-areas.js?v='+V,
 training:'./training-3d.js?v='+V,locker:'./locker.js?v='+V,vip:'./vip.js?v='+V};
var cache={};
function once(name){
 if(cache[name])return cache[name];
 var attempt=function(n){
  return Promise.race([
   import(MODS[name]),
   new Promise(function(_,rej){setTimeout(function(){rej(new Error('timeout '+name))},60000)})
  ]).catch(function(e){
   if(n<2)return new Promise(function(r){setTimeout(r,1200*(n+1))}).then(function(){return attempt(n+1)});
   delete cache[name];throw e;
  });
 };
 cache[name]=attempt(0);
 return cache[name];
}
window.__loadMod=function(name){return once(name)};
window.__load3D=function(){return once('g3d')};
/* Life entry placeholder: real button is created by life-mode itself. */
function lifePlaceholder(){
 if(document.getElementById('el6LifeBtn')||document.getElementById('el6LifeBtnLazy'))return;
 var b=document.createElement('button');b.id='el6LifeBtnLazy';
 b.textContent='🌆 افتح عالم حياة اللاعب 3D';
 b.setAttribute('aria-label','فتح عالم حياة اللاعب ثلاثي الأبعاد');
 b.style.cssText='position:fixed;z-index:9998;left:12px;bottom:calc(36px + env(safe-area-inset-bottom,0px));border:2px solid #35c4ff;border-radius:13px;padding:10px 13px;background:linear-gradient(135deg,#0d3a6e,#07111f);color:#bfe9ff;font:900 13px system-ui,Tahoma,sans-serif;box-shadow:0 8px 28px #000b;min-height:44px;max-width:48vw;touch-action:manipulation';
 b.onclick=function(){
  b.disabled=true;b.textContent='⏳ جارِ تحميل عالم الحياة 3D…';
  Promise.all([once('life'),once('lifeAreas').catch(function(){})]).then(function(){
   b.remove();
   var real=document.getElementById('el6LifeBtn');if(real)real.click();
  }).catch(function(){
   b.disabled=false;b.textContent='⚠️ تعذّر التحميل — المس لإعادة المحاولة';
  });
 };
 document.body.appendChild(b);
}
if(document.body)lifePlaceholder();else document.addEventListener('DOMContentLoaded',lifePlaceholder);
/* Warm g3d only on capable devices + decent connection, after menu is usable. */
function warm(){
 try{
  var c=navigator.connection||{};
  if(c.saveData||/2g/.test(c.effectiveType||''))return;
  var mem=navigator.deviceMemory||4,cores=navigator.hardwareConcurrency||4;
  if(mem<3||cores<4)return;
  once('g3d').catch(function(){});
 }catch(e){}
}
if('requestIdleCallback' in window)requestIdleCallback(function(){setTimeout(warm,3000)},{timeout:9000});
else setTimeout(warm,7000);
})();
