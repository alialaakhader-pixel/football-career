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
