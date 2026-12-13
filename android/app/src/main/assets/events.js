/* Career event cutscenes: plays the story scenes at real career moments (once each). */
(function(){
'use strict';
let busy=false,booted=false;
const css=document.createElement('style');css.textContent=`
.ptScene{background:radial-gradient(ellipse at 50% 30%,#1c3a5a 0,#08111d 70%)!important;overflow:hidden}
@keyframes cbar{from{box-shadow:inset 0 0 0 #000,inset 0 0 0 #000}to{box-shadow:inset 0 34px 0 #000,inset 0 -34px 0 #000}}
.ptScene{animation:cbar .7s ease-out both;box-shadow:inset 0 34px 0 #000,inset 0 -34px 0 #000}
.ptSceneCard{animation:cin .8s ease-out both;position:relative;z-index:3}
@keyframes cin{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
.ptPerson{animation:cpop 1.4s ease-in-out infinite alternate}
@keyframes cpop{from{transform:scale(1)}to{transform:scale(1.12)}}
#ptLine{animation:cln .5s ease-out both;min-height:3.2em}
@keyframes cln{from{opacity:0}to{opacity:1}}`;
document.head.appendChild(css);

const SV=(b)=>'<svg viewBox="0 0 64 64" width="84" height="84" xmlns="http://www.w3.org/2000/svg">'+b+'</svg>';
const ICON={
contract:SV('<rect x="14" y="8" width="34" height="46" rx="4" fill="#f4ecd8"/><g stroke="#9a8650" stroke-width="2.5"><path d="M20 18h22M20 26h22M20 34h14"/></g><path d="M38 52l4-14 10-10 6 6-10 10z" fill="#2c7be5"/><path d="M38 52l4-14 6 6z" fill="#ffd23a"/>'),
transfer:SV('<path d="M20 10l-14 10v10l8-3v27h24V27l8 3V20L32 10c-2 5-10 5-12 0z" fill="#2c7be5" stroke="#fff" stroke-width="2"/><path d="M36 50h20m0 0l-7-7m7 7l-7 7" stroke="#7dff9b" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
press:SV('<rect x="24" y="6" width="16" height="30" rx="8" fill="#c9d3df"/><path d="M16 28a16 16 0 0 0 32 0M32 44v10M22 56h20" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><g stroke="#9fb3c8" stroke-width="2"><path d="M28 14h8M28 20h8M28 26h8"/></g>'),
goal:SV('<circle cx="32" cy="32" r="24" fill="#fff"/><path d="M32 20l10 7-4 12H26l-4-12z" fill="#222"/><g stroke="#222" stroke-width="2.5"><path d="M32 20V9M42 27l11-4M38 39l7 10M26 39l-7 10M22 27L11 23"/></g>'),
trophy:SV('<path d="M18 8h28v14c0 10-6 17-14 17S18 32 18 22z" fill="#ffd23a"/><path d="M18 12H8c0 10 4 15 12 16M46 12h10c0 10-4 15-12 16" stroke="#ffd23a" stroke-width="4" fill="none"/><rect x="28" y="38" width="8" height="10" fill="#e6b800"/><rect x="20" y="48" width="24" height="8" rx="2" fill="#c9a227"/>'),
injury:SV('<rect x="6" y="6" width="52" height="52" rx="12" fill="#fff"/><path d="M26 14h12v12h12v12H38v12H26V38H14V26h12z" fill="#e53935"/>'),
national:SV('<path d="M10 8h44v26c0 12-10 18-22 24C20 52 10 46 10 34z" fill="#c8102e"/><path d="M10 24h44v12H10z" fill="#fff"/><path d="M32 22l3 8h8l-6 5 2 8-7-5-7 5 2-8-6-5h8z" fill="#c9a227"/>'),
coach:SV('<rect x="14" y="8" width="36" height="48" rx="5" fill="#e8eef5"/><rect x="24" y="4" width="16" height="9" rx="3" fill="#6b7c93"/><g stroke="#2c7be5" stroke-width="3" fill="none"><path d="M22 28l5 5 8-9"/></g><g stroke="#9fb3c8" stroke-width="2.5"><path d="M22 42h20M22 49h14"/></g>'),
entrance:SV('<path d="M8 58V30a24 24 0 0 1 48 0v28z" fill="#10202f" stroke="#c6ff3d" stroke-width="3"/><path d="M20 58V32a12 12 0 0 1 24 0v26z" fill="#2fa84f"/><path d="M8 58h48" stroke="#fff" stroke-width="3"/>'),
season:SV('<path d="M32 6l7 16 17 2-13 12 4 17-15-9-15 9 4-17L8 24l17-2z" fill="#ffd23a" stroke="#c9a227" stroke-width="2"/>')};
const T2K={'يوم توقيع العقد':'contract','الإعلان عن الانتقال':'transfer','المؤتمر الصحفي':'press','احتفال الهدف الحاسم':'goal','ليلة رفع الكأس':'trophy','غرفة العلاج':'injury','استدعاء المنتخب':'national','حديث خاص مع المدرب':'coach','نفق اللاعبين':'entrance','نهاية الموسم':'season'};
function fixIcon(){const o=document.querySelector('.ptScene');if(!o)return;const p=o.querySelector('.ptPerson');if(!p||p.dataset.svg)return;const h=o.querySelector('h2'),k=h&&T2K[h.textContent.trim()];p.dataset.svg=1;p.innerHTML=ICON[k]||ICON.season;p.style.fontSize='0'}
new MutationObserver(fixIcon).observe(document.body,{childList:true});
function S_(){return typeof S!=='undefined'&&S&&S.clubs?S:null}
function ok(){return !document.querySelector('.ptScene')&&!document.getElementById('drRes')&&!document.getElementById('setov')&&!(typeof LM!=='undefined'&&LM)&&!document.querySelector('#mo.show')}
function pick(s){
 const q=[];
 if(!s.evi){s.evi=1;s.ev={club:s.club,tr:(s.trophies||[]).length,season:s.season,inj:s.injury>0?1:0,nat:0,contract:s.week>0||s.season>1?1:0,natSeason:0};}
 const e=s.ev;
 if(!e.contract&&s.week===0&&s.season===1){e.contract=1;q.push('contract')}
 if(s.club!==e.club){e.club=s.club;q.push('transfer')}
 if(s.injury>0&&!e.inj){e.inj=1;q.push('injury')}else if(!(s.injury>0))e.inj=0;
 const tn=(s.trophies||[]).length;if(tn>e.tr){e.tr=tn;q.push('trophy')}else if(tn<e.tr)e.tr=tn;
 if(s.nationalPending&&e.natSeason!==s.season){e.natSeason=s.season;q.push('national')}
 if(s.season>e.season){e.season=s.season;q.push('season')}
 return q}
function tick(){if(busy)return;const s=S_();if(!s||!window.ProCutscene||!ok())return;const q=pick(s);if(!q.length)return;
 try{if(typeof save==='function')save()}catch(x){}
 busy=true;const run=()=>{const k=q.shift();if(!k){busy=false;return}window.ProCutscene(k,()=>setTimeout(run,300))};setTimeout(run,700)}
function boot(){if(booted)return;const a=document.getElementById('app');if(!a)return;booted=true;let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(tick,500)}).observe(a,{childList:true});setInterval(tick,4000)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('load',boot);
})();
