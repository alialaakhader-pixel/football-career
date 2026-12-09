/* EL6 intro video — first thing on load, once per page load */
(function(){
  if(window.__el6Intro)return;window.__el6Intro=1;
  if(sessionStorage.getItem('el6_intro_done')==='1')return;
  var root=document.createElement('div');
  root.id='el6Intro';
  root.style.cssText='position:fixed;left:0;top:0;z-index:999999;background:#03060f;display:flex;align-items:center;justify-content:center;overflow:hidden;direction:rtl;transition:opacity .45s ease';
  function fitIntro(){
    var w=innerWidth,h=innerHeight;
    if(h>w){root.style.width=h+'px';root.style.height=w+'px';root.style.transformOrigin='0 0';root.style.transform='translate('+w+'px,0) rotate(90deg)'}
    else{root.style.width=w+'px';root.style.height=h+'px';root.style.transformOrigin='';root.style.transform=''}
  }
  fitIntro();addEventListener('resize',fitIntro);
  var v=document.createElement('video');
  v.src='assets/intro.mp4';v.playsInline=true;v.preload='metadata';v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');
  v.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;background:#03060f;display:block';
  root.appendChild(v);
  // poster / start layer
  var start=document.createElement('div');
  start.style.cssText='position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(circle at 50% 40%,#12204f,#03060f 70%)';
  start.innerHTML='<div style="font-size:11px;letter-spacing:.45em;color:#e5c46e;font-weight:900">EL6</div>'
   +'<div style="font-size:clamp(26px,7vw,44px);font-weight:1000;color:#fff;text-shadow:0 8px 30px #000">كن أسطورة</div>'
   +'<div style="font-size:12px;color:#9fb2d0;letter-spacing:.2em">BE A LEGEND</div>'
   +'<button id="el6IntroGo" style="margin-top:10px;padding:14px 34px;border-radius:999px;border:0;background:linear-gradient(180deg,#2a6bff,#1742b8);color:#fff;font-size:17px;font-weight:900;font-family:inherit;box-shadow:0 10px 30px rgba(42,107,255,.45)">▶ ابدأ</button>'
   +'<div style="font-size:11px;color:#6f81a0">19 ثانية • صوت</div>';
  root.appendChild(start);
  var skip=document.createElement('button');
  skip.textContent='تخطي ▸';
  skip.style.cssText='position:absolute;top:12px;left:12px;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(4,8,18,.6);color:#fff;font-size:12px;font-family:inherit;display:none;z-index:2';
  root.appendChild(skip);
  (document.body||document.documentElement).appendChild(root);

  var closed=false;
  function close(){
    if(closed)return;closed=true;
    try{sessionStorage.setItem('el6_intro_done','1')}catch(e){}
    try{v.pause()}catch(e){}
    root.style.opacity='0';
    setTimeout(function(){try{root.remove()}catch(e){}},500);
  }
  function play(){
    start.style.display='none';skip.style.display='block';
    var pr=v.play();
    if(pr&&pr.catch)pr.catch(function(){/* blocked: let the skip/close path work */});
  }
  v.addEventListener('ended',close);
  v.addEventListener('error',close);
  skip.addEventListener('click',function(e){e.stopPropagation();close()});
  var go=document.getElementById('el6IntroGo');
  if(go)go.addEventListener('click',function(e){e.stopPropagation();play()});
  // safety: if metadata never arrives in 12s, let the game through
  setTimeout(function(){if(!closed&&v.readyState===0){try{v.load()}catch(e){};setTimeout(function(){if(!closed&&v.readyState===0)close()},6000)}},12000);
})();
