/* cine.js — short career-opening cinematic after the player is created.
   Plays over the career screen: name, club, position, story background, then the season. */
(function(){
 if(window.playCine)return;
 const CSS=`
 #cine{position:fixed;inset:0;z-index:99990;background:#05070c;overflow:hidden;opacity:1;transition:opacity .7s ease;direction:rtl}
 #cine.out{opacity:0}
 #cine canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
 #cine .cv{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 42%,rgba(0,0,0,0) 30%,rgba(0,0,0,.55) 78%,rgba(0,0,0,.92) 100%)}
 #cine .wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 22px}
 #cine .top{font-size:12px;letter-spacing:.42em;color:#c9a24a;opacity:0;transform:translateY(-8px);transition:all .8s ease}
 #cine .nm{font-size:clamp(30px,9vw,58px);font-weight:900;color:#fff;margin:14px 0 0;letter-spacing:.01em;opacity:0;transform:translateY(14px);transition:all .9s cubic-bezier(.2,.8,.2,1);text-shadow:0 6px 40px rgba(0,0,0,.8)}
 #cine .bar{width:0;height:3px;background:linear-gradient(90deg,#c9a24a,#f2d98a,#c9a24a);margin:16px auto 0;border-radius:2px;transition:width .9s ease .25s}
 #cine .l1{margin-top:14px;font-size:15px;color:#dfe6f2;opacity:0;transform:translateY(10px);transition:all .8s ease}
 #cine .l2{margin-top:12px;font-size:13.5px;line-height:1.75;color:#9fb0c9;max-width:520px;opacity:0;transform:translateY(10px);transition:all .8s ease}
 #cine .st{margin-top:26px;font-size:12px;letter-spacing:.3em;color:#8b98ad;opacity:0;transition:opacity .9s ease}
 #cine.on .top{opacity:1;transform:none}
 #cine.on .nm{opacity:1;transform:none}
 #cine.on .bar{width:118px}
 #cine.s1 .l1{opacity:1;transform:none}
 #cine.s2 .l2{opacity:1;transform:none}
 #cine.s3 .st{opacity:1}
 #cine .skip{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);color:#cdd6e4;font:inherit;font-size:12px;padding:8px 18px;border-radius:20px;cursor:pointer;opacity:0;transition:opacity .5s}
 #cine.on .skip{opacity:1}
 `;
 function style(){if(document.getElementById('cinecss'))return;const s=document.createElement('style');s.id='cinecss';s.textContent=CSS;document.head.appendChild(s)}
 function crowd(cv){
  const g=cv.getContext('2d');let raf=0,t0=performance.now();
  const dots=[];const W=()=>cv.width,H=()=>cv.height;
  function fit(){const d=Math.min(devicePixelRatio||1,2);cv.width=innerWidth*d;cv.height=innerHeight*d}
  fit();addEventListener('resize',fit);
  for(let i=0;i<520;i++)dots.push({x:Math.random(),y:.58+Math.random()*.42,r:.6+Math.random()*1.8,c:Math.random()<.5?'#2b3a52':'#3a2f26',a:.15+Math.random()*.5,v:.2+Math.random()*.5});
  function frame(t){
   const k=(t-t0)/1000;const w=W(),h=H();
   g.clearRect(0,0,w,h);
   // pitch glow
   const gr=g.createRadialGradient(w*.5,h*.62,0,w*.5,h*.62,h*.75);
   gr.addColorStop(0,'rgba(24,52,88,.55)');gr.addColorStop(.55,'rgba(9,16,28,.5)');gr.addColorStop(1,'rgba(3,5,9,1)');
   g.fillStyle=gr;g.fillRect(0,0,w,h);
   // crowd
   for(const d of dots){
    const y=d.y*h+Math.sin(k*d.v+d.x*9)*1.5;
    g.globalAlpha=d.a;g.fillStyle=d.c;g.beginPath();g.arc(d.x*w,y,d.r*(w/420),0,6.283);g.fill();
   }
   g.globalAlpha=1;
   // light beams from the roof
   for(let i=0;i<3;i++){
    const cx=w*(0.18+i*0.32)+Math.sin(k*0.28+i*2.1)*w*0.03;
    const tx=w*(0.5+(i-1)*0.30);
    const bg=g.createLinearGradient(cx,0,tx,h*0.78);
    bg.addColorStop(0,'rgba(255,244,214,.13)');bg.addColorStop(.6,'rgba(255,244,214,.05)');bg.addColorStop(1,'rgba(255,244,214,0)');
    g.fillStyle=bg;g.beginPath();g.moveTo(cx-w*0.012,0);g.lineTo(cx+w*0.012,0);g.lineTo(tx+w*0.10,h*0.78);g.lineTo(tx-w*0.10,h*0.78);g.closePath();g.fill();
   }
   // floor pool under the name
   const fp=g.createRadialGradient(w*0.5,h*0.66,0,w*0.5,h*0.66,w*0.55);
   fp.addColorStop(0,'rgba(120,170,255,.10)');fp.addColorStop(1,'rgba(120,170,255,0)');
   g.fillStyle=fp;g.fillRect(0,0,w,h);
   raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);
  return ()=>{cancelAnimationFrame(raf);removeEventListener('resize',fit)};
 }
 function playCine(o,done){
  try{
   if(document.getElementById('cine')){return}
   style();
   const d=document.createElement('div');d.id='cine';
   const bg=o&&o.bgText?o.bgText:'';
   d.innerHTML='<canvas></canvas><div class="cv"></div><div class="wrap">'+
    '<div class="top">كن أسطورة</div>'+
    '<h1 class="nm"></h1><div class="bar"></div>'+
    '<div class="l1"></div><div class="l2"></div>'+
    '<div class="st">الموسم الأول</div></div>'+
    '<button class="skip">تخطي ✕</button>';
   document.body.appendChild(d);
   d.querySelector('.nm').textContent=(o&&o.name)||'';
   d.querySelector('.l1').textContent=[o&&o.club,o&&o.pos].filter(Boolean).join(' • ');
   d.querySelector('.l2').textContent=bg;
   const stop=crowd(d.querySelector('canvas'));
   let finished=false;
   const end=()=>{
    if(finished)return;finished=true;
    d.classList.add('out');
    setTimeout(()=>{try{stop();d.remove()}catch(e){};try{done&&done()}catch(e){}},720);
   };
   d.querySelector('.skip').onclick=e=>{e.stopPropagation();end()};
   d.onclick=()=>end();
   requestAnimationFrame(()=>d.classList.add('on'));
   setTimeout(()=>d.classList.add('s1'),1250);
   setTimeout(()=>d.classList.add('s2'),2000);
   setTimeout(()=>d.classList.add('s3'),3450);
   setTimeout(end,5600);
  }catch(e){try{done&&done()}catch(_){}}
 }
 window.playCine=playCine;
})();
