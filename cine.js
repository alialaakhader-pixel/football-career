/* EL6 cinematic intro — stadium walkout, player reveal, Arabic career title.
   Also hosts the non-blocking broadcast goal banner (window.GOALCINE).
   Interface kept: window.playCine({name,club,pos,bgText[,kit,num]}, done). */
(function(){
 if(window.playCine)return;
 var reduced=false;try{reduced=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){}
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
 @media (prefers-reduced-motion: reduce){#goalCine{transition:opacity .2s}#goalCine.on .gcCf{animation:none}}
 `;
 function style(){try{if(document.getElementById('cinecss'))return;const s=document.createElement('style');s.id='cinecss';s.textContent=CSS;(document.head||document.documentElement).appendChild(s)}catch(e){}}

 /* Canvas stadium: tiers, crowd, floodlights, pitch, both teams walking
    out to the centre line, ball on the spot, hero reveal, gold confetti. */
 function crowd(cv,kit,num){
  let g=null;try{g=cv.getContext('2d',{alpha:false})}catch(e){}
  if(!g)return function(){};
  let raf=0;const t0=performance.now();let w=1,h=1,dpr=1;
  const fans=[];for(let i=0;i<680;i++)fans.push({x:Math.random(),y:.34+Math.random()*.34,r:.45+Math.random()*1.8,c:['#d9e0ea','#d4b15d','#3f78a9','#a84945','#718b72','#eee'][i%6],a:.18+Math.random()*.55,p:Math.random()*7});
  const conf=[];for(let i=0;i<80;i++)conf.push({x:Math.random(),s:.5+Math.random(),p:Math.random()*7,c:['#e5c46e','#26c06a','#ffffff','#7be495'][i%4]});
  function fit(){dpr=Math.min(window.devicePixelRatio||1,1.5);w=window.innerWidth||1;h=window.innerHeight||1;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);g.setTransform(dpr,0,0,dpr,0,0)}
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
   for(let i=0;i<4;i++){const x=w*(.08+i*.28),tx=x+(w*.06*Math.sin(k*.22+i));const grad=g.createLinearGradient(x,h*.06,tx,h*.82);grad.addColorStop(0,'rgba(255,244,211,.20)');grad.addColorStop(.55,'rgba(255,244,211,.055)');grad.addColorStop(1,'rgba(255,244,211,0)');poly([[x-5,0],[x+5,0],[tx+w*.12,h*.8],[tx-w*.12,h*.8]],grad);g.fillStyle='#fff4d2';g.shadowBlur=24;g.shadowColor='#ffe7b1';g.fillRect(x-5,h*.07,10,5);g.shadowBlur=0}
   const top=h*.57,bottom=h*1.12,left=w*.16,right=w*.84;
   poly([[left,top],[right,top],[w*1.1,bottom],[w*-.1,bottom]],'#174b31');
   for(let i=0;i<8;i++){const y=top+(bottom-top)*i/8;g.strokeStyle=i%2?'rgba(255,255,255,.03)':'rgba(185,229,180,.05)';g.lineWidth=(bottom-top)/8;g.beginPath();g.moveTo(left-(left)*i/8,y);g.lineTo(right+(w-right)*i/8,y);g.stroke()}
   g.strokeStyle='rgba(232,243,232,.66)';g.lineWidth=2;g.beginPath();g.moveTo(left,top);g.lineTo(0,bottom);g.moveTo(right,top);g.lineTo(w,bottom);g.moveTo(left,top);g.lineTo(right,top);g.stroke();
   g.beginPath();g.ellipse(w*.5,h*.77,w*.105,h*.055,0,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(w*.5,top);g.lineTo(w*.5,bottom);g.stroke();
   g.strokeStyle='rgba(255,255,255,.66)';g.lineWidth=3;g.strokeRect(w*.43,h*.545,w*.14,h*.075);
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
   g.save();g.shadowColor='#fff4d2';g.shadowBlur=18;g.fillStyle='#f4f7f4';g.beginPath();g.arc(bx,by,br,0,Math.PI*2);g.fill();g.restore();
   g.fillStyle='#0a1730';g.beginPath();for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5,px=bx+Math.cos(a)*br*.52,py=by+Math.sin(a)*br*.52;i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath();g.fill();
   /* foreground hero, revealed with arms raised */
   const reveal=reduced?1:Math.min(1,Math.max(0,(k-1.15)/1.5)),px=w*.5,base=h*.94,sc=Math.min(w,h)*.001;
   g.save();g.translate(px,base+(1-reveal)*26);g.scale(sc*(.9+reveal*.1),sc*(.9+reveal*.1));
   g.shadowColor='#000';g.shadowBlur=28;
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
   for(let i=0;i<40;i++){const x=((i*83+k*13)%w),y=h*(.35+((i*37)%55)/100);g.globalAlpha=.1+.16*Math.sin(k*2+i);g.fillStyle='#e5c46e';g.fillRect(x,y,2,2)}g.globalAlpha=1;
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
   style();const d=document.createElement('div');d.id='cine';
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
   var cf='';for(var i=0;i<26;i++)cf+='<i class="gcCf" style="left:'+(4+i*3.7)+'%;background:'+['#e5c46e','#26c06a','#ffffff','#7be495'][i%4]+';animation-delay:'+((i%7)*.14)+'s"></i>';
   var sub=[info.scorer,info.team,info.minute!=null?info.minute+"'":''].filter(Boolean).join(' • ');
   var kit=kitOf(info.kit,'#e5c46e');
   d.innerHTML='<div class="gcCard" style="box-shadow:0 26px 70px #000c,0 0 44px '+kit+'55,inset 0 1px 0 #ffffff33">'+cf
     +'<div class="gcWord">'+(info.mine===false?'هدف للخصم':'جووو<b>ول!</b> ⚽')+'</div>'
     +(sub?'<div class="gcSub">'+esc(sub)+'</div>':'')
     +(info.score?'<div><span class="gcScore" dir="ltr">'+esc(info.score)+'</span></div>':'')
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
       mine:team===0,kit:team===0?M.cfg.homeKit:M.cfg.awayKit
     });
   }
   lastKey=key;
  }catch(e){}
 },220);
})();
