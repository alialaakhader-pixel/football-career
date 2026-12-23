/* EL6 intro — broadcast opening. Plays assets/intro.mp4 when present;
   otherwise (or if it fails) runs a fully procedural SVG stadium scene.
   Interface kept: side-effect on load, window.__el6Intro, session flag. */
(function(){
  if(window.__el6Intro)return;window.__el6Intro=1;
  var store={get:function(){try{return sessionStorage.getItem('el6_intro_done')}catch(e){return null}},
             set:function(){try{sessionStorage.setItem('el6_intro_done','1')}catch(e){}}};
  if(store.get()==='1')return;
  var reduced=false;try{reduced=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){}
  /* weak-device gate mirrors g3d's own heuristic: quality 0, little RAM,
     or few cores -> static scene, fewer crowd dots, no confetti/sweep */
  var lowQ=false;try{lowQ=localStorage.getItem('legend_q')==='0'||
    (navigator.deviceMemory&&navigator.deviceMemory<=4)||
    (navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)}catch(e){}
  var fx=!reduced&&!lowQ;
  window.__el6IntroLowQ=lowQ;

  /* ---------- procedural stadium scene (no external images) ---------- */
  function crowdDots(){
    var s='',seed=7,cols=['#d9e0ea','#e5c46e','#3f78a9','#a84945','#7be495','#eee'];
    var rnd=function(){seed=(seed*16807)%2147483647;return seed/2147483647};
    for(var i=0;i<(lowQ?140:420);i++){
      var x=rnd()*900,y=118+rnd()*150-Math.abs(x-450)*.06,r=.9+rnd()*1.9;
      s+='<circle cx="'+x.toFixed(0)+'" cy="'+y.toFixed(0)+'" r="'+r.toFixed(1)+'" fill="'+cols[i%6]+'" opacity="'+(.25+rnd()*.6).toFixed(2)+'"/>';
    }
    return s;
  }
  function confetti(){
    if(!fx)return '';
    var s='',cols=['#e5c46e','#26c06a','#ffffff','#7be495'];
    for(var i=0;i<36;i++){
      var x=(i*97)%900,d=(i%9)*.35;
      s+='<rect class="cf" x="'+x+'" y="-14" width="6" height="10" rx="1" fill="'+cols[i%4]+'" style="animation-delay:'+d+'s"/>';
    }
    return s;
  }
  var SCENE='<svg class="scene" viewBox="0 0 900 506" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
   +'<defs>'
   +'<linearGradient id="el6sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050b18"/><stop offset=".55" stop-color="#0a1730"/><stop offset="1" stop-color="#07130c"/></linearGradient>'
   +'<linearGradient id="el6pitch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14532d"/><stop offset="1" stop-color="#0d3b22"/></linearGradient>'
   +'<linearGradient id="el6gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b1"/><stop offset=".5" stop-color="#e5c46e"/><stop offset="1" stop-color="#c9a24a"/></linearGradient>'
   +'<radialGradient id="el6glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff4d2" stop-opacity=".9"/><stop offset="1" stop-color="#fff4d2" stop-opacity="0"/></radialGradient>'
   +'<clipPath id="el6pc"><polygon points="210,318 690,318 900,506 0,506"/></clipPath>'
   +'</defs>'
   +'<rect width="900" height="506" fill="url(#el6sky)"/>'
   /* roof + tiers */
   +'<polygon points="0,0 150,34 750,34 900,0 900,150 700,112 200,112 0,150" fill="#0d1626"/>'
   +'<polygon points="0,118 450,168 900,118 900,268 450,238 0,268" fill="#1b2a42"/>'
   +'<polygon points="0,238 450,262 900,238 900,330 450,312 0,330" fill="#101d2e"/>'
   +'<path d="M0 160 L450 206 L900 160" stroke="#e5c46e" stroke-width="3" fill="none" opacity=".65"/>'
   +'<path d="M0 214 L450 248 L900 214" stroke="#7d91a9" stroke-width="2" fill="none" opacity=".5"/>'
   +crowdDots()
   /* floodlights + beams */
   +[90,330,570,810].map(function(x){
       return '<polygon points="'+(x-6)+',26 '+(x+6)+',26 '+(x+120)+',430 '+(x-120)+',430" fill="#fff4d2" opacity=".07"/>'
        +'<circle cx="'+x+'" cy="34" r="46" fill="url(#el6glow)"/>'
        +'<rect x="'+(x-16)+'" y="28" width="32" height="10" rx="3" fill="#fff4d2"/>';
     }).join('')
   /* pitch */
   +'<g clip-path="url(#el6pc)"><rect x="0" y="300" width="900" height="206" fill="url(#el6pitch)"/>'
   +[0,1,2,3,4,5].map(function(i){return '<rect x="'+(i*150)+'" y="300" width="75" height="206" fill="#ffffff" opacity="'+(i%2?'.045':'0')+'"/>'}).join('')
   +'<ellipse cx="450" cy="428" rx="118" ry="34" fill="none" stroke="#e8f3e8" stroke-width="3" opacity=".8"/>'
   +'<line x1="450" y1="318" x2="450" y2="506" stroke="#e8f3e8" stroke-width="3" opacity=".8"/>'
   +'<rect x="368" y="318" width="164" height="42" fill="none" stroke="#e8f3e8" stroke-width="3" opacity=".7"/></g>'
   +'<polygon points="210,318 690,318 900,506 0,506" fill="none" stroke="#e8f3e8" stroke-width="2" opacity=".55"/>'
   /* goal */
   +'<g stroke="#fff" stroke-width="4" fill="none" opacity=".9"><path d="M392 318 V282 H508 V318"/><path d="M392 282 L404 300 M508 282 L496 300" stroke-width="2" opacity=".6"/></g>'
   /* celebrating player silhouette (left) */
   +'<g class="hero" transform="translate(212,306) scale(1.18) translate(-50,0)"><path d="M30 40 L15 68 L21 73 L32 54 Z" fill="#c98a63"/><path d="M70 40 L85 68 L79 73 L68 54 Z" fill="#c98a63"/><path d="M31 34 L17 52 L25 58 L33 47 Z" fill="#26c06a"/><path d="M69 34 L83 52 L75 58 L67 47 Z" fill="#26c06a"/><path d="M32 96 L45 96 L44 119 L33 119 Z" fill="#c98a63"/><path d="M55 96 L68 96 L67 119 L56 119 Z" fill="#c98a63"/><path d="M33 117 L44 117 L44 131 L33 131 Z" fill="#26c06a"/><path d="M56 117 L67 117 L67 131 L56 131 Z" fill="#26c06a"/><path d="M31 131 L45 131 L47 138 L29 138 Z" fill="#10151c"/><path d="M55 131 L69 131 L71 138 L53 138 Z" fill="#10151c"/><path d="M27 76 L73 76 L71 99 L55 99 L50 87 L45 99 L29 99 Z" fill="#141c2e"/><path d="M30 31 Q50 25 70 31 L74 79 L26 79 Z" fill="#26c06a"/><path d="M26 62 L74 62 L74 70 L26 70 Z" fill="#ffd23f" opacity=".85"/><path d="M42 28 L50 38 L58 28 L54 26 L50 31 L46 26 Z" fill="#ffd23f"/><text x="50" y="58" text-anchor="middle" font-size="21" font-weight="900" fill="#ffffff">6</text><rect x="45" y="22" width="10" height="8" fill="#c98a63"/><circle cx="50" cy="15" r="11" fill="#c98a63"/><path d="M39 14 Q40 3 50 3 Q61 3 61 14 Q56 8 50 8 Q44 8 39 14 Z" fill="#1c1410"/></g>'
   /* trophy (right) */
   +'<g class="trophy"><path d="M648 300 h84 v34 q0 44 -42 44 q-42 0 -42 -44 Z" fill="url(#el6gold)"/>'
   +'<path d="M648 308 q-34 2 -28 28 q5 24 36 22" fill="none" stroke="#c9a24a" stroke-width="8"/>'
   +'<path d="M732 308 q34 2 28 28 q-5 24 -36 22" fill="none" stroke="#c9a24a" stroke-width="8"/>'
   +'<rect x="682" y="378" width="16" height="26" fill="#c9a24a"/><rect x="656" y="404" width="68" height="12" rx="3" fill="url(#el6gold)"/>'
   +'<path d="M690 318 l6 13 14 2 -10 10 2 14 -12 -7 -12 7 2 -14 -10 -10 14 -2 Z" fill="#7a5b14"/></g>'
   /* ball on the spot */
   +'<g class="ball"><circle cx="450" cy="452" r="27" fill="#f4f7f4" stroke="#0a1730" stroke-width="2"/>'
   +'<polygon points="450,436 465,447 459,464 441,464 435,447" fill="#0a1730"/>'
   +'<path d="M450 436 V426 M465 447 L476 442 M459 464 L466 474 M441 464 L434 474 M435 447 L424 442" stroke="#0a1730" stroke-width="2"/></g>'
   /* LED hoarding across the stand */
   +'<g><rect x="150" y="272" width="600" height="26" rx="4" fill="#081426" stroke="#e5c46e" stroke-width="1.5" opacity=".92"/>'
   +'<text class="led" x="450" y="290" text-anchor="middle" font-size="15" font-weight="900" letter-spacing="3" fill="#e5c46e">EL6 • كن أسطورة • BE A LEGEND • MATCHDAY</text></g>'
   /* both teams lined up either side of the centre spot */
   +[0,1,2,3,4].map(function(i){
      var hx=330-i*34,ax=570+i*34;
      return '<g transform="translate('+hx+',384) scale(.44) translate(-50,0)"><path d="M30 40 L15 68 L21 73 L32 54 Z" fill="#c98a63"/><path d="M70 40 L85 68 L79 73 L68 54 Z" fill="#c98a63"/><path d="M31 34 L17 52 L25 58 L33 47 Z" fill="#26c06a"/><path d="M69 34 L83 52 L75 58 L67 47 Z" fill="#26c06a"/><path d="M32 96 L45 96 L44 119 L33 119 Z" fill="#c98a63"/><path d="M55 96 L68 96 L67 119 L56 119 Z" fill="#c98a63"/><path d="M33 117 L44 117 L44 131 L33 131 Z" fill="#26c06a"/><path d="M56 117 L67 117 L67 131 L56 131 Z" fill="#26c06a"/><path d="M31 131 L45 131 L47 138 L29 138 Z" fill="#10151c"/><path d="M55 131 L69 131 L71 138 L53 138 Z" fill="#10151c"/><path d="M27 76 L73 76 L71 99 L55 99 L50 87 L45 99 L29 99 Z" fill="#141c2e"/><path d="M30 31 Q50 25 70 31 L74 79 L26 79 Z" fill="#26c06a"/><path d="M26 62 L74 62 L74 70 L26 70 Z" fill="#ffd23f" opacity=".85"/><path d="M42 28 L50 38 L58 28 L54 26 L50 31 L46 26 Z" fill="#ffd23f"/><text x="50" y="58" text-anchor="middle" font-size="21" font-weight="900" fill="#ffffff">6</text><rect x="45" y="22" width="10" height="8" fill="#c98a63"/><circle cx="50" cy="15" r="11" fill="#c98a63"/><path d="M39 14 Q40 3 50 3 Q61 3 61 14 Q56 8 50 8 Q44 8 39 14 Z" fill="#1c1410"/></g>'
       +'<g transform="translate('+ax+',384) scale(.44) translate(-50,0)"><path d="M30 40 L15 68 L21 73 L32 54 Z" fill="#c98a63"/><path d="M70 40 L85 68 L79 73 L68 54 Z" fill="#c98a63"/><path d="M31 34 L17 52 L25 58 L33 47 Z" fill="#2f6fb5"/><path d="M69 34 L83 52 L75 58 L67 47 Z" fill="#2f6fb5"/><path d="M32 96 L45 96 L44 119 L33 119 Z" fill="#c98a63"/><path d="M55 96 L68 96 L67 119 L56 119 Z" fill="#c98a63"/><path d="M33 117 L44 117 L44 131 L33 131 Z" fill="#2f6fb5"/><path d="M56 117 L67 117 L67 131 L56 131 Z" fill="#2f6fb5"/><path d="M31 131 L45 131 L47 138 L29 138 Z" fill="#10151c"/><path d="M55 131 L69 131 L71 138 L53 138 Z" fill="#10151c"/><path d="M27 76 L73 76 L71 99 L55 99 L50 87 L45 99 L29 99 Z" fill="#141c2e"/><path d="M30 31 Q50 25 70 31 L74 79 L26 79 Z" fill="#2f6fb5"/><path d="M26 62 L74 62 L74 70 L26 70 Z" fill="#ffd23f" opacity=".85"/><path d="M42 28 L50 38 L58 28 L54 26 L50 31 L46 26 Z" fill="#ffd23f"/><text x="50" y="58" text-anchor="middle" font-size="21" font-weight="900" fill="#ffffff">6</text><rect x="45" y="22" width="10" height="8" fill="#c98a63"/><circle cx="50" cy="15" r="11" fill="#c98a63"/><path d="M39 14 Q40 3 50 3 Q61 3 61 14 Q56 8 50 8 Q44 8 39 14 Z" fill="#1c1410"/></g>';
    }).join('')
   +confetti()
   +'</svg>';

  var CSS=''
   +'#el6Intro .scene{position:absolute;inset:0;width:100%;height:100%}'
   +'#el6Intro.playing .scene{animation:el6push 6s ease-out forwards}'
   +'@keyframes el6push{from{transform:scale(1)}to{transform:scale(1.09) translateY(-1.5%)}}'
   +'#el6Intro .cf{opacity:0}'
   +'#el6Intro.playing .cf{animation:el6fall 2.6s linear infinite}'
   +'@keyframes el6fall{0%{transform:translateY(0) rotate(0);opacity:0}12%{opacity:.95}100%{transform:translateY(540px) rotate(340deg);opacity:0}}'
   +'#el6Intro .lb{position:absolute;left:0;right:0;height:0;background:#000;z-index:3;transition:height .9s cubic-bezier(.2,.8,.2,1);pointer-events:none}'
   +'#el6Intro .lb.t{top:0}#el6Intro .lb.b{bottom:0}'
   +'#el6Intro.playing .lb{height:6.5vh}'
   +'#el6Intro .cap{position:absolute;left:0;right:0;bottom:11vh;text-align:center;z-index:4;color:#f0d99d;font-size:clamp(15px,3.4vw,22px);font-weight:900;text-shadow:0 4px 22px #000;opacity:0;transform:translateY(14px);transition:all .7s ease;pointer-events:none;padding:0 18px}'
   +'#el6Intro.cap-on .cap{opacity:1;transform:none}'
   +'@keyframes el6cta{50%{box-shadow:0 14px 44px rgba(46,224,111,.75),inset 0 1px 0 #ffffff88;transform:scale(1.04)}}'
   +'#el6IntroGo{animation:el6cta 1.7s ease-in-out infinite}'
   +'#el6Intro.fx .led{animation:el6led 2.2s ease-in-out infinite}'
   +'@keyframes el6led{50%{opacity:.55}}'
   +'#el6Intro .sweep{position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(100deg,transparent 42%,rgba(255,244,211,.14) 50%,transparent 58%);transform:translateX(120%)}'
   +'#el6Intro.fx.playing .sweep{animation:el6sweep 2.8s ease .4s both}'
   +'@keyframes el6sweep{to{transform:translateX(-120%)}}'
   +'#el6Intro.lowQ.playing .scene{animation:none}'
   +'@media (prefers-reduced-motion: reduce){#el6Intro.playing .scene,#el6Intro.playing .cf,#el6IntroGo{animation:none}#el6Intro .sweep{display:none}}';

  var root=document.createElement('div');
  root.id='el6Intro';root.className=(fx?'fx':'lowQ');
  root.style.cssText='position:fixed;left:0;top:0;z-index:999999;background:#03060f;overflow:hidden;direction:rtl;transition:opacity .45s ease;color:#fff;font-family:inherit';
  function fitIntro(){
    var w=window.innerWidth||0,h=window.innerHeight||0;
    if(h>w){root.style.width=h+'px';root.style.height=w+'px';root.style.transformOrigin='0 0';root.style.transform='translate('+w+'px,0) rotate(90deg)'}
    else{root.style.width=w+'px';root.style.height=h+'px';root.style.transformOrigin='';root.style.transform=''}
  }
  fitIntro();window.addEventListener('resize',fitIntro);

  var st=document.createElement('style');st.textContent=CSS;root.appendChild(st);
  var scene=document.createElement('div');scene.innerHTML=SCENE;
  scene.style.cssText='position:absolute;inset:0';root.appendChild(scene);

  var v=document.createElement('video');
  /* audit v6: intro.mp4 is optional; probe first so a missing file never
     produces a failed request or blocks the generated opening scene. */
  v.playsInline=true;v.preload='metadata';
  try{fetch('assets/intro.mp4',{method:'HEAD'}).then(function(r){if(r.ok)v.src='assets/intro.mp4'}).catch(function(){})}catch(e){}
  v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');
  v.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;background:transparent;display:none';
  root.appendChild(v);

  var sweep=document.createElement('div');sweep.className='sweep';root.appendChild(sweep);
  var lbT=document.createElement('div');lbT.className='lb t';root.appendChild(lbT);
  var lbB=document.createElement('div');lbB.className='lb b';root.appendChild(lbB);
  var cap=document.createElement('div');cap.className='cap';root.appendChild(cap);

  var start=document.createElement('div');
  start.style.cssText='position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:linear-gradient(180deg,rgba(3,6,15,.55),transparent 38%,transparent 55%,rgba(3,6,15,.82));text-align:center;padding:0 18px';
  start.innerHTML='<div style="font-size:11px;letter-spacing:.5em;color:#e5c46e;font-weight:900;text-shadow:0 2px 14px #000">EL6 • ليلة كروية</div>'
   +'<div style="font-size:clamp(34px,8vw,58px);font-weight:1000;line-height:1.05;text-shadow:0 8px 34px #000">كن <span style="color:#e5c46e">أسطورة</span></div>'
   +'<div style="font-size:12px;color:#c4cede;letter-spacing:.34em;text-shadow:0 2px 12px #000">BE A LEGEND</div>'
   +'<button id="el6IntroGo" style="margin-top:12px;padding:15px 40px;border-radius:999px;border:1px solid #fff0b1;background:linear-gradient(180deg,#2ee06f,#14753a);color:#04120a;font-size:18px;font-weight:1000;font-family:inherit;cursor:pointer;box-shadow:0 14px 36px rgba(20,117,58,.55),inset 0 1px 0 #ffffff88">▶ ادخل الملعب</button>'
   +'<div style="font-size:11px;color:#9fb2d0;text-shadow:0 2px 10px #000">مشهد افتتاحي قصير • اضغط في أي وقت للتخطي</div>';
  root.appendChild(start);

  var skip=document.createElement('button');
  skip.textContent='تخطي ▸';
  skip.style.cssText='position:absolute;top:14px;left:14px;z-index:5;padding:9px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:rgba(4,8,18,.62);color:#fff;font-size:13px;font-weight:800;font-family:inherit;cursor:pointer;'+(fx?'backdrop-filter:blur(8px)':'')+' ';
  root.appendChild(skip);

  var host=document.body||document.documentElement;
  if(host)host.appendChild(root);
  else document.addEventListener('DOMContentLoaded',function(){try{(document.body||document.documentElement).appendChild(root)}catch(e){}});

  var closed=false,started=false,timers=[];
  var later=function(fn,ms){timers.push(setTimeout(fn,ms))};
  function close(){
    if(closed)return;closed=true;store.set();
    timers.forEach(clearTimeout);
    try{window.removeEventListener('resize',fitIntro)}catch(e){}
    try{document.removeEventListener('keydown',onKey)}catch(e){}
    try{v.pause()}catch(e){}
    root.style.opacity='0';root.style.pointerEvents='none';
    setTimeout(function(){try{root.remove()}catch(e){}},480);
  }
  /* Procedural fallback: captions over the drawn stadium, then out. */
  function fallback(){
    if(closed)return;
    try{v.pause()}catch(e){} v.style.display='none';
    start.style.display='none';root.classList.add('playing');
    var lines=['أضواء الملعب تشتعل… والجمهور يهتف باسمك','الفريقان في الملعب… والليلة ليلتك','من أول لمسة… تبدأ حكاية الأسطورة'];
    var step=reduced?650:1500;
    lines.forEach(function(t,i){
      later(function(){cap.textContent=t;root.classList.add('cap-on')},i*step+120);
      later(function(){root.classList.remove('cap-on')},(i+1)*step-260);
    });
    later(close,lines.length*step+420);
  }
  function play(){
    if(started||closed)return;started=true;
    start.style.display='none';root.classList.add('playing');
    v.style.display='block';
    var settled=false;
    var noVideo=function(){if(!settled){settled=true;fallback()}};
    v.addEventListener('error',noVideo);
    v.addEventListener('playing',function(){settled=true});
    v.addEventListener('ended',close);
    /* Missing/blocked file must never trap the player on a black screen. */
    later(function(){if(!closed&&v.readyState<2&&v.paused)noVideo()},2600);
    try{
      var pr=v.play();
      if(pr&&pr.catch)pr.catch(noVideo);
    }catch(e){noVideo()}
  }
  function onKey(e){
    if(e.key==='Escape')close();
    else if((e.key==='Enter'||e.key===' ')&&!started)play();
    else if(e.key===' '&&started)close();
  }
  document.addEventListener('keydown',onKey);
  later(function(){if(!started)close()},10000); /* idle on the title: hand over to the menu */
  skip.addEventListener('pointerdown',function(e){if(e.stopPropagation)e.stopPropagation();close()});
  var go=start.querySelector?start.querySelector('#el6IntroGo'):null;
  if(go)go.addEventListener('click',function(e){if(e.stopPropagation)e.stopPropagation();play()});
  root.addEventListener('pointerdown',function(){if(started)close()});
  root.addEventListener('click',function(){if(!started)play()});
})();
