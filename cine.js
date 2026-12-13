/* EL6 cinematic intro — stadium walkout, player reveal, Arabic career title.
   Also hosts the non-blocking broadcast goal banner (window.GOALCINE).
   Interface kept: window.playCine({name,club,pos,bgText[,kit,num]}, done). */
(function(){
 if(window.playCine)return;
 var reduced=false;try{reduced=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){}
 /* weak-device gate: quality 0 (or its persisted mirror) kills every heavy
    effect below — backdrop blur, confetti, shadowBlur, zoom, extra angles */
 var lowQ=function(){try{var G=window.G3D;if(G&&typeof G.quality==='function')return G.quality()===0;
   return localStorage.getItem('legend_q')==='0'}catch(e){return false}};
 var fxOn=function(){try{if(window.ST&&window.ST.fx===0)return false}catch(e){}
   try{var G=window.G3D;if(G&&G.fx===false)return false}catch(e){}
   return !reduced&&!lowQ()};
 var kitOf=function(c,d){return /^#[0-9a-f]{3,8}$/i.test(String(c||''))?String(c):d};
 var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
 const CSS=`
 #cine{position:fixed;inset:0;z-index:99990;background:#03060c;overflow:hidden;opacity:1;transition:opacity .7s ease;direction:rtl;color:#fff}
 #cine.out{opacity:0}
 #cine canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
 #cine .shade{position:absolute;inset:0;background:linear-gradient(180deg,#02040b99 0%,transparent 32%,#02040b55 58%,#02040bf2 100%),radial-gradient(ellipse at 50% 42%,transparent 25%,#000b 100%);pointer-events:none}
 #cine .wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;text-align:center;padding:0 20px max(12vh,58px);pointer-events:none}
 #cine .eyebrow{font-size:11px;letter-spacing:.42em;color:#e5c46e;opacity:0;transform:translateY(-8px);transition:all .8s ease;text-shadow:0 2px 18px #000}
 #cine .nm{font-size:clamp(34px,8vw,66px);font-weight:1000;margin:8px 0 0;letter-spacing:.01em;opacity:0;transform:translateY(18px);transition:all .9s cubic-bezier(.2,.8,.2,1);text-shadow:0 8px 38px #000;background:linear-gradient(180deg,#fff 30%,#f3dfae);-webkit-background-clip:text;background-clip:text;color:transparent}
 #cine .bar{width:0;height:3px;background:linear-gradient(90deg,transparent,#26c06a,#e5c46e,#fff0b1,#e5c46e,transparent);margin:13px auto 0;transition:width 1s ease .2s;box-shadow:0 0 18px #d6ae55}
 #cine .l1{margin-top:13px;font-size:15px;font-weight:800;color:#f0d99d;opacity:0;transform:translateY(12px);transition:all .8s ease;text-shadow:0 3px 16px #000}
 #cine .l2{margin-top:9px;font-size:13px;line-height:1.8;color:#c4cede;max-width:560px;opacity:0;transform:translateY(12px);transition:all .8s ease;text-shadow:0 3px 16px #000}
 #cine .season{margin-top:18px;font-size:10px;letter-spacing:.35em;color:#aebbd0;opacity:0;transition:opacity .8s}
 #cine.on .eyebrow,#cine.on .nm{opacity:1;transform:none}
 #cine.on .bar{width:min(210px,46vw)}
 #cine.s1 .l1,#cine.s2 .l2{opacity:1;transform:none}
 #cine.s3 .season{opacity:1}
 #cine:before,#cine:after{content:'';position:absolute;left:0;right:0;height:7vh;background:#000;z-index:3;transition:height 1s cubic-bezier(.2,.8,.2,1);pointer-events:none}
 #cine:before{top:0}#cine:after{bottom:0}
 #cine.out:before,#cine.out:after{height:0}
 #cine .prog{position:absolute;left:0;bottom:0;height:3px;width:0;background:linear-gradient(90deg,#26c06a,#e5c46e);z-index:4;box-shadow:0 0 14px #e5c46e88}
 #cine .skip{z-index:4;position:absolute;bottom:16px;left:50%;transform:translateX(-50%);background:#ffffff12;border:1px solid #ffffff42;color:#e8edf6;font:inherit;font-size:12px;font-weight:800;padding:9px 20px;border-radius:24px;cursor:pointer;backdrop-filter:blur(10px);opacity:0;transition:opacity .5s,background .2s;box-shadow:0 12px 34px #000a,inset 0 1px 0 #ffffff33}
 #cine .skip:hover{background:#ffffff26}
 #cine.on .skip{opacity:1}
 @media(max-height:520px){#cine .wrap{padding-bottom:9vh}#cine .l2{margin-top:5px}#cine .season{margin-top:8px}}
 /* ---- broadcast goal banner (never blocks play) ---- */
 #goalCine{position:fixed;left:50%;bottom:13vh;transform:translate(-50%,26px) scale(.94);z-index:99985;direction:rtl;pointer-events:none;text-align:center;opacity:0;transition:all .45s cubic-bezier(.2,1.3,.3,1);font-family:inherit}
 #goalCine.on{opacity:1;transform:translate(-50%,0) scale(1)}
 #goalCine .gcCard{position:relative;overflow:hidden;background:linear-gradient(160deg,rgba(10,23,48,.94),rgba(4,18,10,.94));border:1px solid #e5c46e88;border-radius:20px;padding:14px 34px 12px;box-shadow:0 26px 70px #000c,0 0 44px #e5c46e33,inset 0 1px 0 #ffffff33;backdrop-filter:blur(10px)}
 #goalCine .gcCard:before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 50% -20%,#e5c46e44,transparent 60%),repeating-linear-gradient(115deg,transparent 0 26px,#ffffff08 26px 27px)}
 #goalCine .gcWord{position:relative;font-size:clamp(34px,8vw,56px);font-weight:1000;line-height:1.05;color:#fff;text-shadow:0 6px 30px #000}
 #goalCine .gcWord b{color:#e5c46e}
 #goalCine.against .gcCard{border-color:#e0655a88;background:linear-gradient(160deg,rgba(48,14,12,.94),rgba(18,8,8,.94))}
 #goalCine.against .gcWord{font-size:clamp(24px,6vw,38px);color:#f2c9c4}
 #goalCine.against .gcCf{display:none}
 #goalCine .gcSub{position:relative;margin-top:6px;font-size:13px;font-weight:800;color:#dfe8f4;text-shadow:0 3px 14px #000}
 #goalCine .gcScore{position:relative;display:inline-block;margin-top:9px;background:linear-gradient(135deg,#fff3c4,#e8d18a 45%,#c9a24a);color:#0a1220;font-weight:1000;font-size:14px;padding:5px 18px;border-radius:999px;box-shadow:0 10px 28px #000a}
 #goalCine .gcCf{position:absolute;top:-12px;width:6px;height:10px;border-radius:1px;opacity:0}
 #goalCine.on .gcCf{animation:gcFall 2.2s linear forwards}
 @keyframes gcFall{0%{transform:translateY(0) rotate(0);opacity:0}14%{opacity:.95}100%{transform:translateY(190px) rotate(340deg);opacity:0}}
 #goalCine .gcCard:after{content:'';position:absolute;top:0;bottom:0;width:34%;left:-40%;background:linear-gradient(100deg,transparent,#ffffff30,transparent);transform:skewX(-18deg)}
 #goalCine.on .gcCard:after{animation:gcShine 1.15s ease .15s both}
 @keyframes gcShine{to{left:115%}}
 #goalCine .gcKind{position:relative;font-size:11px;font-weight:1000;letter-spacing:.3em;color:#e5c46e}
 #goalCine .gcReplayHint{position:relative;margin-top:7px;font-size:10.5px;font-weight:800;color:#9fb2d0;letter-spacing:.14em}
 #goalCine.lowQ .gcCard{backdrop-filter:none;box-shadow:0 14px 34px #000c}
 #goalCine.lowQ .gcCard:after{display:none}
 #cine.lowQ .skip{backdrop-filter:none}
 @media (prefers-reduced-motion: reduce){#goalCine{transition:opacity .2s}#goalCine.on .gcCf{animation:none}#goalCine .gcCard:after{display:none}}
 `;
 function style(){try{if(document.getElementById('cinecss'))return;const s=document.createElement('style');s.id='cinecss';s.textContent=CSS;(document.head||document.documentElement).appendChild(s)}catch(e){}}

 /* Canvas stadium: tiers, crowd, floodlights, pitch, both teams walking
    out to the centre line, ball on the spot, hero reveal, gold confetti. */
 function crowd(cv,kit,num){
  let g=null;try{g=cv.getContext('2d',{alpha:false})}catch(e){}
  if(!g)return function(){};
  let raf=0;const t0=performance.now();let w=1,h=1,dpr=1;
  const lq=lowQ(),fx=fxOn();
  const fans=[];for(let i=0;i<(lq?220:680);i++)fans.push({x:Math.random(),y:.34+Math.random()*.34,r:.45+Math.random()*1.8,c:['#d9e0ea','#d4b15d','#3f78a9','#a84945','#718b72','#eee'][i%6],a:.18+Math.random()*.55,p:Math.random()*7});
  const conf=[];for(let i=0;i<(fx?80:0);i++)conf.push({x:Math.random(),s:.5+Math.random(),p:Math.random()*7,c:['#e5c46e','#26c06a','#ffffff','#7be495'][i%4]});
  function fit(){dpr=Math.min(window.devicePixelRatio||1,lq?1:1.5);w=window.innerWidth||1;h=window.innerHeight||1;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);g.setTransform(dpr,0,0,dpr,0,0)}
  fit();window.addEventListener('resize',fit);
  function poly(points,fill){g.beginPath();points.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=fill;g.fill()}
  function figure(x,base,s,shirt,bob,armsUp){
   g.save();g.translate(x,base+bob);g.scale(s,s);g.fillStyle='#080d16';
   poly([[-9,0],[-2,0],[-4,34],[-12,34]],'#0a0f18');poly([[2,0],[9,0],[13,34],[5,34]],'#0a0f18');
   poly([[-13,-42],[13,-42],[16,-4],[-16,-4]],shirt);
   if(armsUp){poly([[-12,-40],[-24,-62],[-18,-66],[-6,-46]],shirt);poly([[12,-40],[24,-62],[18,-66],[6,-46]],shirt)}
   else{poly([[-13,-40],[-20,-36],[-24,-12],[-17,-10],[-9,-30]],shirt);poly([[13,-40],[20,-36],[24,-12],[17,-10],[9,-30]],shirt)}
   g.fillStyle='#11151c';g.beginPath();g.arc(0,-54,8.5,0,Math.PI*2);g.fill();g.restore();
  }
  function frame(t){
   const k=(t-t0)/1000;g.clearRect(0,0,w,h);
   /* slow camera push-in */
   const push=reduced?1:1+Math.min(k,6)*.011;
   g.save();g.translate(w/2,h*.6);g.scale(push,push);g.translate(-w/2,-h*.6);
   const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#070e1c');sky.addColorStop(.48,'#15233a');sky.addColorStop(1,'#08100e');g.fillStyle=sky;g.fillRect(-w*.1,-h*.1,w*1.2,h*1.2);
   poly([[0,0],[w*.16,h*.07],[w*.84,h*.07],[w,0],[w,h*.31],[w*.78,h*.23],[w*.22,h*.23],[0,h*.31]],'#101b2a');
   poly([[0,h*.23],[w*.5,h*.34],[w,h*.23],[w,h*.54],[w*.5,h*.48],[0,h*.54]],'#263448');
   poly([[0,h*.48],[w*.5,h*.56],[w,h*.48],[w,h*.68],[w*.5,h*.62],[0,h*.68]],'#121e2a');
   for(let tier=0;tier<3;tier++){const y=h*(.31+tier*.105);g.strokeStyle=tier===1?'rgba(229,196,110,.55)':'rgba(125,145,169,.35)';g.lineWidth=2;g.beginPath();g.moveTo(0,y);g.lineTo(w*.5,h*(.39+tier*.075));g.lineTo(w,y);g.stroke()}
   for(const f of fans){const yy=f.y*h+Math.sin(k*1.4+f.p)*2;g.globalAlpha=f.a*(.7+.3*Math.sin(k*2+f.p));g.fillStyle=f.c;g.beginPath();g.arc(f.x*w,yy,f.r*Math.max(.7,w/900),0,Math.PI*2);g.fill()}g.globalAlpha=1;
   for(let i=0;i<4;i++){const x=w*(.08+i*.28),tx=x+(w*.06*Math.sin(k*.22+i));const grad=g.createLinearGradient(x,h*.06,tx,h*.82);grad.addColorStop(0,'rgba(255,244,211,.20)');grad.addColorStop(.55,'rgba(255,244,211,.055)');grad.addColorStop(1,'rgba(255,244,211,0)');poly([[x-5,0],[x+5,0],[tx+w*.12,h*.8],[tx-w*.12,h*.8]],grad);g.fillStyle='#fff4d2';if(fx){g.shadowBlur=24;g.shadowColor='#ffe7b1'}g.fillRect(x-5,h*.07,10,5);g.shadowBlur=0}
   const top=h*.57,bottom=h*1.12,left=w*.16,right=w*.84;
   poly([[left,top],[right,top],[w*1.1,bottom],[w*-.1,bottom]],'#174b31');
   for(let i=0;i<8;i++){const y=top+(bottom-top)*i/8;g.strokeStyle=i%2?'rgba(255,255,255,.03)':'rgba(185,229,180,.05)';g.lineWidth=(bottom-top)/8;g.beginPath();g.moveTo(left-(left)*i/8,y);g.lineTo(right+(w-right)*i/8,y);g.stroke()}
   g.strokeStyle='rgba(232,243,232,.66)';g.lineWidth=2;g.beginPath();g.moveTo(left,top);g.lineTo(0,bottom);g.moveTo(right,top);g.lineTo(w,bottom);g.moveTo(left,top);g.lineTo(right,top);g.stroke();
   g.beginPath();g.ellipse(w*.5,h*.77,w*.105,h*.055,0,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(w*.5,top);g.lineTo(w*.5,bottom);g.stroke();
   g.strokeStyle='rgba(255,255,255,.66)';g.lineWidth=3;g.strokeRect(w*.43,h*.545,w*.14,h*.075);
   /* LED hoardings + tunnel glow behind the halfway line */
   if(fx){const sweep=((k*.14)%1.4)-.2;
    g.fillStyle='rgba(8,20,40,.85)';g.fillRect(w*.14,h*.545,w*.72,h*.026);
    g.strokeStyle='rgba(229,196,110,.5)';g.lineWidth=1;g.strokeRect(w*.14,h*.545,w*.72,h*.026);
    g.fillStyle='#e5c46e';g.font='900 '+Math.max(9,h*.016)+'px sans-serif';g.textAlign='center';
    for(let i=0;i<4;i++)g.fillText('EL6 • كن أسطورة • MATCHDAY',w*(.235+i*.175),h*.564);
    const sg=g.createLinearGradient(w*sweep,0,w*(sweep+.16),0);
    sg.addColorStop(0,'rgba(255,244,211,0)');sg.addColorStop(.5,'rgba(255,244,211,.16)');sg.addColorStop(1,'rgba(255,244,211,0)');
    g.fillStyle=sg;g.fillRect(w*.14,h*.545,w*.72,h*.026);
    const tg=g.createRadialGradient(w*.5,h*.575,4,w*.5,h*.575,w*.09);
    tg.addColorStop(0,'rgba(255,240,200,.34)');tg.addColorStop(1,'rgba(255,240,200,0)');
    g.fillStyle=tg;g.beginPath();g.ellipse(w*.5,h*.575,w*.09,h*.035,0,0,Math.PI*2);g.fill()}
   /* referee trio waiting at the centre spot */
   for(let i=-1;i<=1;i++)figure(w*.5+i*w*.018,h*.672,Math.min(w,h)*.00115,'#14181f',0,i===0);
   /* both teams walk out and line up either side of the halfway line */
   const walk=reduced?1:Math.min(1,Math.max(0,(k-.35)/2.1)),we=walk*walk*(3-2*walk);
   for(let i=0;i<11;i++){
    const rowY=h*(.655+(i%2)*.028),s=Math.min(w,h)*.00115;
    const hx=w*.5-w*(.055+i*.026),ax=w*.5+w*(.055+i*.026);
    const bob=reduced?0:Math.abs(Math.sin(k*7+i*1.3))*-3*(1-we);
    figure(w*.08+(hx-w*.08)*we,rowY,s,kit,bob,i===5&&we>.9);
    figure(w*.92+(ax-w*.92)*we,rowY,s,'#16294d',bob,false);
   }
   /* ball on the centre spot */
   const bx=w*.5,by=h*.775,br=Math.max(7,Math.min(w,h)*.02);
   g.save();if(fx){g.shadowColor='#fff4d2';g.shadowBlur=18}g.fillStyle='#f4f7f4';g.beginPath();g.arc(bx,by,br,0,Math.PI*2);g.fill();g.restore();
   g.fillStyle='#0a1730';g.beginPath();for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5,px=bx+Math.cos(a)*br*.52,py=by+Math.sin(a)*br*.52;i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath();g.fill();
   /* foreground hero, revealed with arms raised */
   const reveal=reduced?1:Math.min(1,Math.max(0,(k-1.15)/1.5)),px=w*.5,base=h*.94,sc=Math.min(w,h)*.001;
   g.save();g.translate(px,base+(1-reveal)*26);g.scale(sc*(.9+reveal*.1),sc*(.9+reveal*.1));
   if(fx){g.shadowColor='#000';g.shadowBlur=28}
   poly([[-34,-8],[-7,-8],[-14,112],[-43,112]],'#090d14');poly([[5,-8],[34,-8],[48,112],[17,112]],'#090d14');
   poly([[-48,-150],[48,-150],[63,-25],[-63,-25]],'#101d32');
   poly([[-45,-145],[45,-145],[36,-42],[-36,-42]],kit);
   g.fillStyle='#ffffff';g.globalAlpha=.88;g.font='900 42px sans-serif';g.textAlign='center';g.fillText(String(num),0,-80);g.globalAlpha=1;
   g.fillStyle='#11151c';g.fillRect(-13,-178,26,32);g.beginPath();g.arc(0,-204,29,0,Math.PI*2);g.fill();
   const lift=reveal; /* arms rise as the name lands */
   poly([[-49,-142],[-72,-128-lift*46],[-88,-42-lift*96],[-67,-36-lift*92],[-40,-112]],'#101d32');
   poly([[49,-142],[72,-128-lift*46],[88,-42-lift*96],[67,-36-lift*92],[40,-112]],'#101d32');
   g.restore();
   /* gold confetti once the reveal lands */
   if(k>2&&!reduced)for(const c of conf){
     const yy=((k-2)*c.s*.16+c.p/7)%1,xx=c.x*w+Math.sin(k*1.6+c.p)*14;
     g.save();g.translate(xx,h*(.18+yy*.72));g.rotate(k*2.4+c.p);g.globalAlpha=.75*(1-yy*.5);g.fillStyle=c.c;g.fillRect(-3,-2,6,4);g.restore();
   }
   g.globalAlpha=1;
   if(fx)for(let i=0;i<40;i++){const x=((i*83+k*13)%w),y=h*(.35+((i*37)%55)/100);g.globalAlpha=.1+.16*Math.sin(k*2+i);g.fillStyle='#e5c46e';g.fillRect(x,y,2,2)}g.globalAlpha=1;
   g.restore();
   const vign=g.createRadialGradient(w*.5,h*.46,h*.1,w*.5,h*.46,h*.78);vign.addColorStop(0,'transparent');vign.addColorStop(1,'rgba(0,0,0,.58)');g.fillStyle=vign;g.fillRect(0,0,w,h);
   raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);
  return function(){cancelAnimationFrame(raf);try{window.removeEventListener('resize',fit)}catch(e){}};
 }

 var pending=[];
 function playCine(o,done){
  if(typeof done==='function')pending.push(done);
  var flush=function(){var q=pending;pending=[];q.forEach(function(fn){try{fn()}catch(e){}})};
  try{
   if(document.getElementById('cine'))return; /* queued done fires when it ends */
   if(!document.body)throw new Error('no body');
   style();const d=document.createElement('div');d.id='cine';if(lowQ())d.className='lowQ';
   d.innerHTML='<canvas></canvas><div class="shade"></div><div class="wrap"><div class="eyebrow">EL6 • دخول الفريقين • كن أسطورة</div><h1 class="nm"></h1><div class="bar"></div><div class="l1"></div><div class="l2"></div><div class="season">رحلتك تبدأ من هنا • الموسم الأول</div></div><div class="prog"></div><button class="skip">تخطي المشهد ✕</button>';
   document.body.appendChild(d);
   d.querySelector('.nm').textContent=(o&&o.name)||'';
   d.querySelector('.l1').textContent=[o&&o.club,o&&o.pos].filter(Boolean).join(' • ');
   d.querySelector('.l2').textContent=(o&&o.bgText)||'من أول خطوة في الملعب… تبدأ حكاية لاعب يسعى ليصنع اسمه ويكتب تاريخه';
   const kit=kitOf((o&&o.kit)||window.__kitNow,'#b08b43');
   const num=(o&&o.num!=null)?o.num:(window.__numNow!=null?window.__numNow:6);
   const stop=crowd(d.querySelector('canvas'),kit,num);
   const total=reduced?2600:6200;
   const prog=d.querySelector('.prog');
   if(prog){prog.style.transition='width '+total+'ms linear';requestAnimationFrame(function(){prog.style.width='100%'})}
   let finished=false;const timers=[];
   const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
   const onKey=function(e){if(e.key==='Escape'||e.key==='Enter'||e.key===' ')end()};
   const end=function(){
     if(finished)return;finished=true;timers.forEach(clearTimeout);
     try{document.removeEventListener('keydown',onKey)}catch(e){}
     d.classList.add('out');
     setTimeout(function(){try{stop()}catch(e){}try{d.remove()}catch(e){}flush()},reduced?220:700);
   };
   document.addEventListener('keydown',onKey);
   d.addEventListener('pointerdown',end); /* tap anywhere skips, instantly */
   requestAnimationFrame(function(){d.classList.add('on')});
   const u=total/6200;
   later(function(){d.classList.add('s1')},1250*u);
   later(function(){d.classList.add('s2')},2100*u);
   later(function(){d.classList.add('s3')},3300*u);
   later(end,total);
  }catch(e){flush()}
 }
 window.playCine=playCine;

 /* ---------- goal celebration banner ---------- */
 var goalTimer=0;
 function showGoal(info){
  try{
   if(!document.body)return;style();
   var old=document.getElementById('goalCine');if(old)old.remove();
   info=info||{};
   var d=document.createElement('div');d.id='goalCine';
   if(info.mine===false)d.className='against';
   var cf='';var lq=lowQ();
   if(lq)d.classList.add('lowQ');
   if(fxOn())for(var i=0;i<26;i++)cf+='<i class="gcCf" style="left:'+(4+i*3.7)+'%;background:'+['#e5c46e','#26c06a','#ffffff','#7be495'][i%4]+';animation-delay:'+((i%7)*.14)+'s"></i>';
   var sub=[info.scorer,info.team,info.minute!=null?info.minute+"'":'',
     info.assist?('صناعة '+info.assist):''].filter(Boolean).join(' • ');
   var kind=info.mine===false?'':(info.kind||(info.tally>=3?'هاتريك':info.tally===2?'ثنائية':
     info.equalizer?'هدف التعادل':info.late?'هدف قاتل':''));
   var kit=kitOf(info.kit,'#e5c46e');
   d.innerHTML='<div class="gcCard" style="box-shadow:0 26px 70px #000c,0 0 44px '+kit+'55,inset 0 1px 0 #ffffff33">'+cf
     +(kind?'<div class="gcKind">'+esc(kind)+'</div>':'')
     +'<div class="gcWord">'+(info.mine===false?'هدف للخصم':'جووو<b>ول!</b> ⚽')+'</div>'
     +(sub?'<div class="gcSub">'+esc(sub)+'</div>':'')
     +(info.score?'<div><span class="gcScore" dir="ltr">'+esc(info.score)+'</span></div>':'')
     +(info.mine===false?'':'<div class="gcReplayHint">⟲ الإعادة بعد لحظات</div>')
     +'</div>';
   var host=document.getElementById('mo')||document.body;host.appendChild(d);
   requestAnimationFrame(function(){d.classList.add('on')});
   clearTimeout(goalTimer);
   goalTimer=setTimeout(function(){d.classList.remove('on');setTimeout(function(){try{d.remove()}catch(e){}},480)},reduced?1700:2700);
  }catch(e){}
 }
 window.GOALCINE={show:showGoal};
 playCine.goal=showGoal;
 /* Watch the live match state (read-only) and celebrate real goals.
    Cheap poll, fully guarded; drills and missing state are ignored. */
 var lastKey='';
 setInterval(function(){
  try{
   if(typeof window.__M!=='function')return;
   var M=window.__M();if(!M||!M.cfg||M.cfg.drill)return;
   var key=(M.sc?M.sc[0]+'-'+M.sc[1]:'')+'|'+M.state;
   if(M.state==='goal'&&key!==lastKey&&lastKey.indexOf('goal')<0&&!document.getElementById('pmCine')){
     var team=M.concede===0?1:0;
     var sc=M.ball&&M.ball.last;
     showGoal({
       scorer:(sc&&sc.t===team&&sc.nm)?sc.nm:(sc&&sc.user?'سجلت أنت!':''),
       team:team===0?(M.cfg.homeName||''):(M.cfg.awayName||''),
       minute:M.dur?Math.min(90,Math.floor((M.t||0)/M.dur*90)):null,
       score:M.sc?(M.sc[0]+' - '+M.sc[1]):'',
       mine:team===0,kit:team===0?M.cfg.homeKit:M.cfg.awayKit,
       tally:(sc&&sc.nm&&BC.scorers[sc.nm])||0,
       equalizer:M.sc&&M.sc[0]===M.sc[1],
       late:M.dur?(M.t/M.dur*90>=85):false
     });
   }
   lastKey=key;
  }catch(e){}
 },220);

 /* ================= broadcast layer (window.BCAST) =================
    Score bug + momentum, live stats strip, scorer/sub lower-thirds,
    contextual FOV zoom, second-angle slow-mo replay, crowd hooks.
    Everything is read-only w.r.t. match state except the capped replay
    slow-mo (adds back part of the goal-state timer, see setSlowMo).
    Camera work rides existing g3d hooks only: G.render wrap (pre-frame
    FOV), G.camOv assignment wrap (replay angle), G.quality()/G.fx and
    ST.fx / prefers-reduced-motion gate every effect. Low quality keeps
    the cheap DOM bug/strip and drops zoom, 2nd angle, confetti, pulses. */
 var BC={on:true,bug:true,camFx:true,slowMo:true,matchRef:null,poss:[0,0],att:[0,0],
   zone:-1,scorers:{},scorerLog:[],names:{},danger:0,mom:0,fov:46,stripAt:0,stripUntil:0,
   tickerAt:0,halfSeen:1,overSeen:false,
   lastDangerHi:0,hooked:false,slowAdded:0,lastFrame:0,bugKey:'',stripKey:''};
 function bcLowQ(){return lowQ()}
 function bcFx(){return fxOn()}
 var clamp01=function(v){return Math.max(0,Math.min(1,v))};
 var smooth=function(a,b,v){var t=clamp01((v-a)/(b-a));return t*t*(3-2*t)};
 /* pure logic, unit-tested in tests/broadcast.test.mjs */
 var BC_LOGIC={
  minute:function(M){if(!M||!(M.dur>0))return 0;return Math.min(90,Math.floor((M.t||0)/M.dur*90))},
  /* team 0 attacks y->0, team 1 attacks y->PH (index.html FORM/fy) */
  progress:function(ballY,team,PH){PH=PH||1000;var p=clamp01(ballY/PH);return team===0?1-p:p},
  danger:function(ballY,team,PH){return smooth(.60,.94,BC_LOGIC.progress(ballY,team,PH))},
  /* contextual zoom: wide in build-up, tight in the final third */
  fovFor:function(danger){return Math.round((50-clamp01(danger)*11)*10)/10},
  /* g3d replay window: goal state st in (0.5,4.4), prog 0..1 */
  /* three broadcast angles: main -> behind-goal slow-mo -> low sideline
     tracking shot that closes the replay on the scorer/ball */
  replay:function(st){if(!(st>.5&&st<4.4))return{active:false,prog:0,angle:0,blend:0,blend2:0};
    var prog=clamp01(1-(st-.5)/3.9);
    return{active:true,prog:prog,angle:prog<.45?0:(prog<.78?1:2),
      blend:smooth(.45,.58,prog),blend2:smooth(.78,.9,prog)}},
  shotLabel:function(danger,state){if(state==='goal')return'إعادة';
    if(danger>.8)return'لقطة قريبة — فرصة خطيرة';
    if(danger>.45)return'كاميرا التتبع';return'لقطة واسعة'},
  halfLabel:function(M){return M&&M.half===2?'الشوط الثاني':'الشوط الأول'},
  angleLabel:function(angle,slow){return angle===0?'الزاوية الرئيسية':
    angle===1?('زاوية خلف المرمى'+(slow?' • حركة بطيئة ×0.5':'')):
    'زاوية جانبية منخفضة — تتبع الهداف'},
  possession:function(poss){var t=(poss[0]+poss[1])||1;return[Math.round(poss[0]/t*100),Math.round(poss[1]/t*100)]},
  momentumLabel:function(mom,home,away){if(mom>.35)return'الزخم مع '+(home||'أصحاب الأرض');
    if(mom<-.35)return'الزخم مع '+(away||'الضيوف');return'المباراة متكافئة'},
  tallyWord:function(n){return n===2?'هدفه الثاني في المباراة':n===3?'هاتريك! ثلاثة أهداف':
    n>3?('هدفه رقم '+n+' في المباراة'):''},
  shortName:function(n){n=String(n||'').trim();return n.length>14?n.slice(0,13)+'…':n},
  dangerWord:function(d){return d>.8?'خطر محدق':d>.55?'ضغط عالٍ':d>.3?'محاولات متبادلة':'لعب هادئ في الوسط'},
  phaseWord:function(min){return min>=85?'الدقائق القاتلة':min>=75?'الربع الأخير':min>=60?'ساعة من اللعب':
    min>=45?'بداية الشوط الثاني':min>=30?'ثلث ساعة متبقٍ من الشوط':min>=15?'الربع ساعة الأولى':'الدقائق الافتتاحية'},
  scorerLine:function(log){if(!log||!log.length)return'لا أهداف بعد — الشباك نظيفة';
    return log.map(function(g){return g.name+' '+g.minute+"'"}).join('  •  ')},
  /* rotating bottom ticker items from a plain snapshot (pure, tested) */
  tickerItems:function(o){o=o||{};var items=[];
    items.push('⏱ '+(o.minute||0)+"'  •  "+(o.home||'فريقنا')+' '+(o.score||'0 - 0')+' '+(o.away||'الخصم')
      +'  •  '+BC_LOGIC.phaseWord(o.minute||0));
    if(o.poss)items.push('الاستحواذ '+o.poss[0]+'% – '+o.poss[1]+'%  •  هجمات خطيرة '+(o.att?o.att[0]+' – '+o.att[1]:'0 – 0'));
    items.push(BC_LOGIC.momentumLabel(o.mom||0,o.home,o.away)+'  •  '+BC_LOGIC.dangerWord(o.danger||0));
    items.push('⚽ الهدافون: '+BC_LOGIC.scorerLine(o.scorers));
    var u=o.user||{};
    if(u.g||u.a||u.sh)items.push('⭐ أرقامك: '+(u.g||0)+' هدف  •  '+(u.a||0)+' صناعة  •  '+(u.sh||0)+' تسديدة'
      +(u.pa?'  •  تمريرات '+(u.pc||0)+'/'+u.pa:''));
    return items},
  summaryTitle:function(kind){return kind==='full'?'🏁 ملخص المباراة':'⏸ ملخص الشوط الأول'}
 };
 const BC_CSS=`
 #bcBug{position:fixed;top:8px;right:8px;z-index:99980;direction:rtl;pointer-events:none;
  font-family:inherit;color:#fff;opacity:0;transform:translateY(-8px);transition:all .4s ease}
 #bcBug.on{opacity:1;transform:none}
 #bcBug .bcIn{background:linear-gradient(160deg,rgba(8,18,38,.92),rgba(5,14,10,.92));
  border:1px solid #e5c46e66;border-radius:12px;padding:6px 10px 7px;box-shadow:0 14px 36px #000b;backdrop-filter:blur(8px)}
 #bcBug .bcRow{display:flex;align-items:center;gap:7px;font-weight:1000;font-size:14px;white-space:nowrap}
 #bcBug .bcDot{width:10px;height:10px;border-radius:50%;border:1.5px solid #ffffffaa;flex:none}
 #bcBug .bcNm{font-size:11px;font-weight:800;color:#dfe8f4;max-width:74px;overflow:hidden;text-overflow:ellipsis}
 #bcBug .bcMin{background:#c62f2f;border-radius:6px;padding:1px 7px;font-size:12px}
 #bcBug .bcMom{height:4px;border-radius:3px;background:#ffffff26;margin-top:6px;overflow:hidden;position:relative}
 #bcBug .bcMom i{position:absolute;top:0;bottom:0;background:linear-gradient(90deg,#26c06a,#e5c46e);transition:all .6s ease}
 #bcBug .bcHalf{font-size:9.5px;font-weight:900;color:#e5c46e;letter-spacing:.08em}
 #bcBug .bcLive{width:7px;height:7px;border-radius:50%;background:#ff4d4d;flex:none;box-shadow:0 0 8px #ff4d4d}
 #bcBug:not(.lowQ) .bcLive{animation:bcBlink 1.6s ease-in-out infinite}
 @keyframes bcBlink{50%{opacity:.35}}
 #bcBug .bcSub2{display:flex;justify-content:space-between;gap:10px;margin-top:4px;font-size:9.5px;font-weight:800;color:#aebbd0}
 #bcBug.hot .bcIn{border-color:#ff6b5e;box-shadow:0 14px 36px #000b,0 0 22px #c62f2f66}
 #bcBug .bcHot{display:none;color:#ff8a7a;font-weight:1000}
 #bcBug.hot .bcHot{display:inline}
 #bcBug.lowQ .bcIn,#bcStrip.lowQ .bcIn,#bcCard.lowQ .bcIn{backdrop-filter:none;box-shadow:0 10px 24px #000a}
 #bcStrip .bcPoss{display:flex;height:7px;border-radius:4px;overflow:hidden;margin:8px 2px 2px;background:#ffffff22}
 #bcStrip .bcPoss i{display:block;height:100%;transition:width .7s ease}
 #bcCard .bcIn{position:relative;overflow:hidden}
 #bcCard .bcIn:before{content:'';position:absolute;top:0;bottom:0;right:0;width:5px;background:var(--kit,#e5c46e)}
 #bcCard:not(.lowQ) .bcIn:after{content:'';position:absolute;top:0;bottom:0;width:30%;left:-38%;background:linear-gradient(100deg,transparent,#ffffff26,transparent);transform:skewX(-18deg)}
 #bcCard.on:not(.lowQ) .bcIn:after{animation:gcShine 1s ease .1s both}
 #bcStrip,#bcCard{position:fixed;left:50%;transform:translate(-50%,-14px);z-index:99982;direction:rtl;
  pointer-events:none;font-family:inherit;color:#fff;opacity:0;transition:all .45s cubic-bezier(.2,1.2,.3,1);
  max-width:92vw;text-align:center}
 #bcStrip{top:64px}#bcCard{bottom:19vh}
 #bcStrip.on,#bcCard.on{opacity:1;transform:translate(-50%,0)}
 #bcStrip .bcIn,#bcCard .bcIn{background:linear-gradient(160deg,rgba(8,18,38,.94),rgba(5,14,10,.94));
  border:1px solid #e5c46e77;border-radius:16px;padding:10px 20px;box-shadow:0 22px 54px #000c;backdrop-filter:blur(9px)}
 #bcStrip .bcT{font-size:10px;letter-spacing:.3em;color:#e5c46e;font-weight:900}
 #bcStrip .bcB{margin-top:4px;font-size:13.5px;font-weight:800;color:#eef3fa;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #bcCard .bcT{font-size:11px;font-weight:900;color:#e5c46e;letter-spacing:.12em}
 #bcCard .bcB{margin-top:2px;font-size:clamp(19px,5.4vw,27px);font-weight:1000;text-shadow:0 4px 20px #000}
 #bcCard .bcS{margin-top:3px;font-size:12.5px;font-weight:800;color:#cfe0f2}
 #bcReplay{position:fixed;left:0;right:0;top:0;z-index:99984;direction:rtl;pointer-events:none;
  font-family:inherit;color:#fff;opacity:0;transition:opacity .3s}
 #bcReplay.on{opacity:1}
 #bcReplay .bcBar{height:5.5vh;background:linear-gradient(180deg,#000e,#0000);display:flex;
  align-items:flex-start;justify-content:center;padding-top:8px;gap:10px;font-weight:1000;font-size:14px}
 #bcReplay .bcTag{background:#c62f2f;border-radius:7px;padding:2px 12px;box-shadow:0 8px 22px #000a}
 #bcReplay .bcAng{background:#0a1220cc;border:1px solid #e5c46e88;border-radius:7px;padding:2px 12px;font-size:12.5px}
 #bcReplay .bcProg{height:3px;background:#ffffff2a}
 #bcReplay .bcProg i{display:block;height:100%;width:0;background:linear-gradient(90deg,#26c06a,#e5c46e)}
 #bcPulse{position:fixed;inset:0;z-index:99970;pointer-events:none;opacity:0;transition:opacity .5s;
  background:radial-gradient(ellipse at 50% 55%,transparent 52%,rgba(198,47,47,.34) 100%)}
 #bcTicker{position:fixed;left:50%;bottom:8px;transform:translate(-50%,16px);z-index:99981;direction:rtl;
  pointer-events:none;font-family:inherit;color:#e8eef7;opacity:0;transition:all .45s ease;max-width:94vw}
 #bcTicker.on{opacity:1;transform:translate(-50%,0)}
 #bcTicker .bcIn{display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,rgba(6,17,38,.95),rgba(10,32,64,.95) 55%,rgba(6,17,38,.95));
  border:1px solid #38bdf866;border-radius:12px;padding:7px 14px;box-shadow:0 16px 40px #000b,inset 0 1px 0 #cbd5e133;backdrop-filter:blur(8px)}
 #bcTicker .bcTag{flex:none;background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;font-size:10px;font-weight:1000;
  letter-spacing:.18em;border-radius:7px;padding:3px 10px;box-shadow:0 0 16px #0ea5e955}
 #bcTicker .bcTxt{font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#dbe7f5}
 #bcTicker:not(.lowQ) .bcTxt{animation:bcTickIn .5s ease both}
 @keyframes bcTickIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
 #bcTicker.lowQ .bcIn,#bcSummary.lowQ .bcIn{backdrop-filter:none;box-shadow:0 10px 24px #000a}
 #bcSummary{position:fixed;left:50%;top:12vh;transform:translate(-50%,-14px);z-index:99983;direction:rtl;
  pointer-events:none;font-family:inherit;color:#fff;opacity:0;transition:all .5s cubic-bezier(.2,1.2,.3,1);
  width:min(430px,92vw);text-align:center}
 #bcSummary.on{opacity:1;transform:translate(-50%,0)}
 #bcSummary .bcIn{background:linear-gradient(165deg,rgba(7,20,44,.96),rgba(4,12,28,.96));border:1px solid #38bdf877;
  border-radius:18px;padding:14px 20px 13px;box-shadow:0 26px 64px #000d,0 0 34px #0ea5e92e;backdrop-filter:blur(10px)}
 #bcSummary .bcT{font-size:11px;font-weight:1000;letter-spacing:.24em;color:#7dd3fc}
 #bcSummary .bcScore{margin-top:5px;font-size:clamp(24px,6vw,34px);font-weight:1000;color:#f1f5f9;text-shadow:0 6px 24px #000}
 #bcSummary .bcScore b{color:#38bdf8}
 #bcSummary .bcRow2{margin-top:7px;font-size:12.5px;font-weight:800;color:#cbd5e1;line-height:1.9}
 #bcSummary .bcPoss{display:flex;height:7px;border-radius:4px;overflow:hidden;margin:9px 2px 2px;background:#ffffff22}
 #bcSummary .bcPoss i{display:block;height:100%}
 @media (prefers-reduced-motion: reduce){#bcBug,#bcStrip,#bcCard,#bcTicker,#bcSummary{transition:opacity .2s;transform:translate(-50%,0)}
  #bcBug{transform:none}#bcPulse{display:none}#bcTicker .bcTxt{animation:none}}`;
 function bcStyle(){try{if(document.getElementById('bccss'))return;const s=document.createElement('style');
   s.id='bccss';s.textContent=BC_CSS;(document.head||document.documentElement).appendChild(s)}catch(e){}}
 function bcEl(id,html){var d=document.getElementById(id);
   if(!d){bcStyle();d=document.createElement('div');d.id=id;d.innerHTML=html;
     (document.getElementById('mo')||document.body).appendChild(d)}
   try{d.classList[bcLowQ()?'add':'remove']('lowQ')}catch(e){}
   return d}
 function bcMatch(){try{if(typeof window.__M!=='function')return null;var M=window.__M();
   if(!M||!M.cfg||M.cfg.drill||M.over)return null;return M}catch(e){return null}}
 function bcReset(M){BC.matchRef=M;BC.poss=[0,0];BC.att=[0,0];BC.zone=-1;BC.scorers={};BC.scorerLog=[];
   BC.names={};BC.mom=0;BC.danger=0;BC.stripAt=Date.now();BC.tickerAt=Date.now()-30000;
   BC.halfSeen=(M&&M.half)||1;BC.overSeen=false;
   BC.slowAdded=0;BC.bugKey='';BC.stripKey='';
   if(M&&M.P)M.P.forEach(function(p,i){BC.names[i]=p.nm||''})}
 /* ---- score bug + momentum ---- */
 function bcBugTick(M){
  var d=null;try{d=document.getElementById('bcBug')}catch(e){}
  if(!BC.on||!BC.bug||!M){if(d)d.classList.remove('on');return}
  var min=BC_LOGIC.minute(M),sc=M.sc||[0,0];
  var poss=BC_LOGIC.possession(BC.poss);
  var key=[M.cfg.homeName,M.cfg.awayName,sc[0],sc[1],min,M.half,Math.round(BC.mom*20),poss[0]].join('|');
  d=bcEl('bcBug','<div class="bcIn"><div class="bcRow"></div><div class="bcMom"><i></i></div><div class="bcSub2"></div></div>');
  d.classList[BC.danger>.8&&M.state==='play'?'add':'remove']('hot');
  if(key!==BC.bugKey){BC.bugKey=key;
   var momPct=Math.round((BC.mom*.5+.5)*100);
   d.querySelector('.bcRow').innerHTML=
     '<span class="bcDot" style="background:'+kitOf(M.cfg.homeKit,'#26c06a')+'"></span>'
     +'<span class="bcNm">'+esc(BC_LOGIC.shortName(M.cfg.homeName||'فريقنا'))+'</span>'
     +'<span dir="ltr">'+sc[0]+' - '+sc[1]+'</span>'
     +'<span class="bcNm">'+esc(BC_LOGIC.shortName(M.cfg.awayName||'الخصم'))+'</span>'
     +'<span class="bcDot" style="background:'+kitOf(M.cfg.awayKit,'#2f6fb5')+'"></span>'
     +'<span class="bcMin" dir="ltr">'+min+'&prime;</span>'
     +'<span class="bcLive"></span>';
   d.querySelector('.bcSub2').innerHTML='<span class="bcHalf">'+BC_LOGIC.halfLabel(M)+'</span>'
     +'<span>استحواذ '+poss[0]+'% – '+poss[1]+'%</span>'
     +'<span class="bcHot">⚠ فرصة خطيرة</span>';
   var bar=d.querySelector('.bcMom i');
   if(BC.mom>=0){bar.style.right='50%';bar.style.left='auto';bar.style.width=(momPct-50)+'%'}
   else{bar.style.left='50%';bar.style.right='auto';bar.style.width=(50-momPct)+'%'}
  }
  d.classList.add('on');
 }
 /* ---- live stats strip ---- */
 function bcStatsText(M){
  var poss=BC_LOGIC.possession(BC.poss),st=M.stats||{};
  var parts=['الاستحواذ '+poss[0]+'% – '+poss[1]+'%',
    'هجمات خطيرة '+BC.att[0]+' – '+BC.att[1]];
  if(st.sh!=null)parts.push('تسديداتك '+(st.sh||0));
  if(st.pa!=null)parts.push('تمريراتك '+(st.pc||0)+'/'+(st.pa||0));
  parts.push(BC_LOGIC.momentumLabel(BC.mom,M.cfg.homeName,M.cfg.awayName));
  return parts.join('  •  ');
 }
 var stripTimer=0;
 function bcShowStats(M,ms){
  try{M=M||bcMatch();if(!M||!BC.on)return false;
   var d=bcEl('bcStrip','<div class="bcIn"><div class="bcT">إحصائيات مباشرة</div><div class="bcB"></div><div class="bcPoss"><i></i><i></i></div></div>');
   d.querySelector('.bcB').textContent=bcStatsText(M);
   try{var poss=BC_LOGIC.possession(BC.poss),bars=d.querySelector('.bcPoss').children;
     if(bars&&bars[0]){bars[0].style.width=poss[0]+'%';bars[0].style.background=kitOf(M.cfg.homeKit,'#26c06a');
       bars[1].style.width=poss[1]+'%';bars[1].style.background=kitOf(M.cfg.awayKit,'#2f6fb5')}}catch(e){}
   d.classList.add('on');clearTimeout(stripTimer);
   stripTimer=setTimeout(function(){d.classList.remove('on')},ms||5200);return true}catch(e){return false}
 }
 /* ---- scorer / substitution lower-third ---- */
 var cardTimer=0;
 function bcCard(title,body,sub,ms,kit){
  try{if(!document.body)return false;
   var d=bcEl('bcCard','<div class="bcIn"><div class="bcT"></div><div class="bcB"></div><div class="bcS"></div></div>');
   try{d.style.setProperty('--kit',kitOf(kit,'#e5c46e'))}catch(e){}
   d.querySelector('.bcT').textContent=title||'';
   d.querySelector('.bcB').textContent=body||'';
   d.querySelector('.bcS').textContent=sub||'';
   d.classList.add('on');clearTimeout(cardTimer);
   cardTimer=setTimeout(function(){d.classList.remove('on')},ms||3600);return true}catch(e){return false}
 }
 function bcGoalCard(M,team){
  var sc=M.ball&&M.ball.last,name=(sc&&sc.t===team&&sc.nm)?sc.nm:(sc&&sc.user?'أنت!':'');
  var tally=0;
  if(name){BC.scorers[name]=(BC.scorers[name]||0)+1;tally=BC.scorers[name];
    BC.scorerLog.push({name:name,team:team,minute:BC_LOGIC.minute(M)})}
  var teamName=team===0?(M.cfg.homeName||''):(M.cfg.awayName||'');
  var sub=[teamName,BC_LOGIC.minute(M)+"'",BC_LOGIC.tallyWord(tally),
    M.sc?('النتيجة '+(M.sc[0]+' - '+M.sc[1])):''].filter(Boolean).join('  •  ');
  bcCard(team===0?'⚽ هدف':'هدف للخصم',name||teamName||'هدف',sub,3800,team===0?M.cfg.homeKit:M.cfg.awayKit);
  return tally;
 }
 function bcSubCard(info){
  info=info||{};var M=bcMatch();
  var sub=[info.team||'',info.minute!=null?info.minute+"'":(M?BC_LOGIC.minute(M)+"'":'')]
    .filter(Boolean).join('  •  ');
  var body='⬆ '+(info.on||'لاعب جديد')+(info.off?'   ⬇ '+info.off:'');
  var shown=bcCard('🔄 تبديل',body,sub,3800,info.kit);
  try{if(window.COMM&&COMM.emit)COMM.emit('sub',{name:info.on||'',subOut:info.off||''})}catch(e){}
  return shown;
 }
 /* ---- rotating live ticker (bottom broadcast bar) ---- */
 var tickerTimer=0,tickerRot=0;
 function bcSnapshot(M){var st=M.stats||{};return{minute:BC_LOGIC.minute(M),
   score:M.sc?(M.sc[0]+' - '+M.sc[1]):'0 - 0',home:M.cfg.homeName,away:M.cfg.awayName,
   poss:BC_LOGIC.possession(BC.poss),att:BC.att.slice(),mom:BC.mom,danger:BC.danger,
   scorers:BC.scorerLog.slice(),user:{g:st.g||0,a:st.a||0,sh:st.sh||0,pa:st.pa||0,pc:st.pc||0}}}
 function bcTicker(M,ms){
  try{M=M||bcMatch();if(!M||!BC.on)return false;
   var items=BC_LOGIC.tickerItems(bcSnapshot(M));
   var d=bcEl('bcTicker','<div class="bcIn"><span class="bcTag">مباشر</span><span class="bcTxt"></span></div>');
   var txt=d.querySelector('.bcTxt');var i=0;
   var show=function(){txt.textContent=items[i%items.length];
     if(bcFx()){txt.style.animation='none';void txt.offsetWidth;txt.style.animation=''}};
   /* weak devices: one static line, no rotation timers */
   if(bcLowQ())txt.textContent=items.slice(0,2).join('   •   ');
   else show();
   d.classList.add('on');BC.tickerAt=Date.now();
   clearTimeout(tickerTimer);clearInterval(tickerRot);
   if(!bcLowQ())tickerRot=setInterval(function(){i++;show()},2600);
   tickerTimer=setTimeout(function(){d.classList.remove('on');clearInterval(tickerRot)},ms||9000);
   return true}catch(e){return false}
 }
 /* ---- half / full-time broadcast summary card ---- */
 var summaryTimer=0;
 function bcSummary(kind,M){
  try{M=M||BC.matchRef||bcMatch();if(!M||!M.cfg||!BC.on)return false;
   var poss=BC_LOGIC.possession(BC.poss),st=M.stats||{};
   var d=bcEl('bcSummary','<div class="bcIn"><div class="bcT"></div><div class="bcScore"></div>'
     +'<div class="bcPoss"><i></i><i></i></div><div class="bcRow2"></div></div>');
   d.querySelector('.bcT').textContent=BC_LOGIC.summaryTitle(kind);
   d.querySelector('.bcScore').innerHTML=esc(BC_LOGIC.shortName(M.cfg.homeName||'فريقنا'))
     +' <b dir="ltr">'+(M.sc?M.sc[0]+' - '+M.sc[1]:'0 - 0')+'</b> '
     +esc(BC_LOGIC.shortName(M.cfg.awayName||'الخصم'));
   var bars=d.querySelector('.bcPoss').children;
   if(bars&&bars[0]){bars[0].style.width=poss[0]+'%';bars[0].style.background=kitOf(M.cfg.homeKit,'#38bdf8');
     bars[1].style.width=poss[1]+'%';bars[1].style.background=kitOf(M.cfg.awayKit,'#94a3b8')}
   d.querySelector('.bcRow2').textContent=
     'الاستحواذ '+poss[0]+'% – '+poss[1]+'%  •  هجمات خطيرة '+BC.att[0]+' – '+BC.att[1]
     +'\n⚽ '+BC_LOGIC.scorerLine(BC.scorerLog)
     +((st.g||st.a||st.sh)?'\n⭐ أرقامك: '+(st.g||0)+' هدف • '+(st.a||0)+' صناعة • '+(st.sh||0)+' تسديدة':'');
   d.querySelector('.bcRow2').style.whiteSpace='pre-line';
   d.classList.add('on');clearTimeout(summaryTimer);
   summaryTimer=setTimeout(function(){d.classList.remove('on')},kind==='full'?8000:6000);
   return true}catch(e){return false}
 }
 /* ---- generic event banner for coordinator (VAR / penalty / red…) ---- */
 function bcEventBanner(info){
  info=info||{};var kinds={var:['📺 مراجعة VAR','#38bdf8'],penalty:['⚪ ركلة جزاء','#f1f5f9'],
    red:['🟥 بطاقة حمراء','#ef4444'],woodwork:['🥅 القائم!','#38bdf8'],info:['📡 بث مباشر','#38bdf8']};
  var k=kinds[info.kind]||kinds.info;
  var shown=bcCard(info.title||k[0],info.body||'',info.sub||'',info.ms||3800,info.kit||k[1]);
  try{if(info.comm&&window.COMM&&COMM.emit)COMM.emit(info.comm,info.commOpt||{})}catch(e){}
  return shown;
 }
 /* ---- crowd atmosphere via existing hooks ---- */
 function bcCrowd(kind,v){
  try{var S=window.__el6Sound;
   if(kind==='excite'&&S&&S.excite)S.excite(v==null?.8:v,1400);
   else if(kind==='gasp'&&S&&S.gasp)S.gasp(.8,false);
   else if(kind==='cheer'&&S&&S.cheer)S.cheer();
  }catch(e){}
  try{var G=window.G3D;if(G&&bcFx())G.crowdJump=Math.max(G.crowdJump||0,kind==='cheer'?1:.55)}catch(e){}
 }
 /* ---- replay strip + second angle + slow-mo ---- */
 function bcReplayTick(M){
  var rp=M&&M.state==='goal'?BC_LOGIC.replay(M.st):{active:false,prog:0,angle:0};
  var d=null;try{d=document.getElementById('bcReplay')}catch(e){}
  if(!rp.active||!BC.on){if(d)d.classList.remove('on');return rp}
  d=bcEl('bcReplay','<div class="bcBar"><span class="bcTag">⟲ إعادة</span><span class="bcAng"></span></div><div class="bcProg"><i></i></div>');
  d.querySelector('.bcAng').textContent=BC_LOGIC.angleLabel(rp.angle,BC.slowMo&&bcFx());
  d.querySelector('.bcProg i').style.width=Math.round(rp.prog*100)+'%';
  d.classList.add('on');return rp;
 }
 /* Wrap G.camOv assignments: g3d installs its replay camera per frame;
    we keep it for angle 1 and blend to a low behind-goal angle 2. */
 function bcHookCamOv(G){
  if(G.__bcCamOv)return;G.__bcCamOv=1;
  var raw=G.camOv||null;
  try{Object.defineProperty(G,'camOv',{configurable:true,enumerable:true,
   get:function(){return raw},
   set:function(fn){
    if(typeof fn!=='function'||!BC.on||!BC.camFx||!bcFx()){raw=fn;return}
    raw=function(dt){
     fn(dt); /* g3d angle 1 sets cam.position/lookAt */
     try{
      var M=bcMatch();if(!M||M.state!=='goal')return;
      var rp=BC_LOGIC.replay(M.st);if(!rp.active||rp.blend<=0)return;
      var cam=G.camObj&&G.camObj();if(!cam||!cam.position)return;
      var PS=1;try{PS=+(localStorage.getItem('legend_ps')||1)||1}catch(e){}
      var SC=.13/PS,PW=648*PS,PH=1000*PS;
      var bx=M.ball.x*SC,bz=M.ball.y*SC;
      var goalZ=(M.concede===0)?PH*SC:0; /* goal that was scored into */
      var dir=goalZ===0?-1:1;
      var tx=bx*.55+(PW*SC/2)*.45,tz=goalZ+dir*13.5,ty=4.4;
      var b=rp.blend;
      var px=cam.position.x+(tx-cam.position.x)*b,
          py=cam.position.y+(ty-cam.position.y)*b,
          pz=cam.position.z+(tz-cam.position.z)*b;
      /* angle 3: low sideline dolly tracking the ball/scorer */
      if(rp.blend2>0){
       var sx=(bx<PW*SC/2)?-7.5:PW*SC+7.5;
       px+=(sx-px)*rp.blend2;py+=(2.1-py)*rp.blend2;pz+=((bz+6)-pz)*rp.blend2;
      }
      cam.position.set(px,py,pz);
      cam.lookAt(bx,1.2,bz);
      var fov=46-8*b-4*(rp.blend2||0);if(Math.abs(cam.fov-fov)>.1){cam.fov=fov;cam.updateProjectionMatrix()}
     }catch(e){}
    };
   }})}catch(e){}
 }
 /* Wrap G.render: pre-frame contextual FOV zoom + capped replay slow-mo.
    FOV persists across frames (g3d only overrides it for celebration/FP,
    which we never fight: play state only, no FP, no celebrating player). */
 function bcHookRender(G){
  if(G.__bcRender||typeof G.render!=='function')return;G.__bcRender=1;
  var orig=G.render;
  G.render=function(M){
   try{
    var now=performance.now(),dt=Math.min(.05,Math.max(0,(now-(BC.lastFrame||now))/1000));
    BC.lastFrame=now;
    if(BC.on&&M&&M.cfg&&!M.cfg.drill){
     var cam=G.camObj&&G.camObj();
     if(M.state==='play'&&BC.camFx&&bcFx()&&!G.fp&&cam){
      var celebrating=M.P&&M.P.some(function(p){return p.cel>.5&&p.cel<1.95});
      if(!celebrating){
       var want=BC_LOGIC.fovFor(BC.danger);
       BC.fov+=(want-BC.fov)*Math.min(1,dt*2.2); /* smooth, no pops */
       if(Math.abs(cam.fov-BC.fov)>.05){cam.fov=BC.fov;cam.updateProjectionMatrix()}
      }
     }
     /* true slow-mo for replay angle 2: return 45% of the goal timer,
        capped so the pause grows by at most ~0.9s total */
     if(M.state==='goal'&&BC.slowMo&&bcFx()&&G.replayOn!==false){
      var rp=BC_LOGIC.replay(M.st);
      if(rp.active&&rp.angle===1&&BC.slowAdded<.9){
       var add=dt*.45;M.st+=add;BC.slowAdded+=add;
      }
     }
    }
   }catch(e){}
   return orig.call(this,M);
  };
 }
 function bcHook(){
  try{var G=window.G3D;if(!G||BC.hooked)return;
   if(typeof G.render==='function'){bcHookRender(G);bcHookCamOv(G);BC.hooked=true}
  }catch(e){}
 }
 /* ---- main broadcast poll: possession/attacks/momentum/danger/cards ---- */
 var bcLastState='',bcLastScore='';
 setInterval(function(){
  try{
   bcHook();
   var Mraw=null;try{Mraw=(typeof window.__M==='function')?window.__M():null}catch(e){}
   if(Mraw&&Mraw.over&&BC.matchRef===Mraw&&!BC.overSeen){BC.overSeen=true;bcSummary('full',Mraw)}
   var M=bcMatch();
   if(!M){bcBugTick(null);bcReplayTick(null);
     var p=document.getElementById('bcPulse');if(p)p.style.opacity='0';return}
   if(BC.matchRef!==M)bcReset(M);
   var now=Date.now();
   /* possession + attack entries + danger (sampled, cheap) */
   var own=M.ball&&M.ball.own;
   if(M.state==='play'&&own&&(own.t===0||own.t===1)){
    BC.poss[own.t]++;
    var PH=1000;try{PH=1000*(+(localStorage.getItem('legend_ps')||1)||1)}catch(e){}
    var prog=BC_LOGIC.progress(M.ball.y,own.t,PH);
    var zone=own.t*10+(prog>.66?2:prog>.4?1:0);
    if(prog>.66&&BC.zone!==zone){BC.att[own.t]++;BC.zone=zone}
    else if(prog<=.4)BC.zone=-1;
    var dgr=BC_LOGIC.danger(M.ball.y,own.t,PH);
    BC.danger+=(dgr-BC.danger)*.35;
    var momT=(own.t===0?1:-1)*(.25+BC.danger*.75);
    BC.mom+=(momT-BC.mom)*.045;BC.mom=Math.max(-1,Math.min(1,BC.mom));
    if(BC.danger>.78&&now-BC.lastDangerHi>9000){BC.lastDangerHi=now;
      bcCrowd(own.t===0?'excite':'gasp',.85)}
   }else if(M.state!=='play'){BC.danger*=.8}
   /* danger vignette (visual crowd pressure), fx-gated */
   var pulse=document.getElementById('bcPulse');
   if(bcFx()&&M.state==='play'&&BC.danger>.55){
     pulse=pulse||bcEl('bcPulse','');
     pulse.style.opacity=String(Math.min(.85,(BC.danger-.55)*1.8));
   }else if(pulse)pulse.style.opacity='0';
   /* goal: scorer card + crowd (banner itself is GOALCINE above) */
   var scoreKey=M.sc?M.sc[0]+'-'+M.sc[1]:'';
   if(M.state==='goal'&&bcLastState!=='goal'&&scoreKey!==bcLastScore){
     var team=M.concede===0?1:0;
     bcGoalCard(M,team);bcCrowd(team===0?'cheer':'gasp');
     BC.mom=team===0?.85:-.85;BC.slowAdded=0;
   }
   if(M.state!=='goal')BC.slowAdded=0;
   bcLastState=M.state;bcLastScore=scoreKey;
   /* substitution auto-detect: a named slot changes occupant */
   if(M.P)M.P.forEach(function(p,i){
     var nm=p.nm||'';
     if(BC.names[i]&&nm&&BC.names[i]!==nm&&M.state==='play')
       bcSubCard({on:nm,off:BC.names[i],team:p.t===0?(M.cfg.homeName||''):(M.cfg.awayName||'')});
     BC.names[i]=nm;
   });
   if((M.half||1)>BC.halfSeen){BC.halfSeen=M.half;bcSummary('half',M)}
   bcBugTick(M);bcReplayTick(M);
   /* rotating ticker, staggered away from the stats strip */
   if(BC.on&&M.state==='play'&&BC_LOGIC.minute(M)>=6&&now-BC.tickerAt>55000&&now-BC.stripAt>14000)
     bcTicker(M,9000);
   /* periodic stats strip during open play */
   if(BC.on&&M.state==='play'&&BC_LOGIC.minute(M)>=8&&now-BC.stripAt>45000){
     BC.stripAt=now;bcShowStats(M,5200);
   }
  }catch(e){}
 },260);
 window.BCAST={
  logic:BC_LOGIC,
  stats:function(){return bcShowStats(null,5600)},
  ticker:function(){return bcTicker(null,9000)},
  summary:function(kind){return bcSummary(kind==='full'?'full':'half',null)},
  eventBanner:bcEventBanner,
  scorers:function(){return BC.scorerLog.slice()},
  card:bcCard,sub:bcSubCard,goalCard:function(){var M=bcMatch();return M?bcGoalCard(M,M.concede===0?1:0):0},
  crowd:bcCrowd,
  setEnabled:function(v){BC.on=!!v;if(!v){bcBugTick(null);bcReplayTick(null)}},
  setScoreBug:function(v){BC.bug=!!v;if(!v)bcBugTick(null)},
  setCamFx:function(v){BC.camFx=!!v},
  setSlowMo:function(v){BC.slowMo=!!v},
  state:function(){var M=bcMatch();return{on:BC.on,bug:BC.bug,camFx:BC.camFx,slowMo:BC.slowMo,
    fx:bcFx(),lowQ:bcLowQ(),danger:+BC.danger.toFixed(2),momentum:+BC.mom.toFixed(2),
    possession:BC_LOGIC.possession(BC.poss),attacks:BC.att.slice(),
    minute:M?BC_LOGIC.minute(M):null,hooked:BC.hooked,
    shot:BC_LOGIC.shotLabel(BC.danger,M?M.state:'')}}
 };
})();
