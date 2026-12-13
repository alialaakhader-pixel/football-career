/* EL6 cinematic intro — stadium atmosphere, player reveal and Arabic career title */
(function(){
 if(window.playCine)return;
 const CSS=`
 #cine{position:fixed;inset:0;z-index:99990;background:#03060c;overflow:hidden;opacity:1;transition:opacity .85s ease;direction:rtl;color:#fff}
 #cine.out{opacity:0}
 #cine canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
 #cine .shade{position:absolute;inset:0;background:linear-gradient(180deg,#02040b99 0%,transparent 32%,#02040b55 58%,#02040bf2 100%),radial-gradient(ellipse at 50% 42%,transparent 25%,#000b 100%);pointer-events:none}
 #cine .wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;text-align:center;padding:0 20px max(11vh,52px)}
 #cine .eyebrow{font-size:11px;letter-spacing:.42em;color:#e5c46e;opacity:0;transform:translateY(-8px);transition:all .8s ease;text-shadow:0 2px 18px #000}
 #cine .nm{font-size:clamp(34px,8vw,66px);font-weight:1000;color:#fff;margin:8px 0 0;letter-spacing:.01em;opacity:0;transform:translateY(18px);transition:all .9s cubic-bezier(.2,.8,.2,1);text-shadow:0 8px 38px #000}
 #cine .bar{width:0;height:3px;background:linear-gradient(90deg,transparent,#c9a24a,#fff0b1,#c9a24a,transparent);margin:13px auto 0;transition:width 1s ease .2s;box-shadow:0 0 18px #d6ae55}
 #cine .l1{margin-top:13px;font-size:15px;color:#f0d99d;opacity:0;transform:translateY(12px);transition:all .8s ease}
 #cine .l2{margin-top:9px;font-size:13px;line-height:1.8;color:#c4cede;max-width:560px;opacity:0;transform:translateY(12px);transition:all .8s ease}
 #cine .season{margin-top:18px;font-size:10px;letter-spacing:.35em;color:#aebbd0;opacity:0;transition:opacity .8s}
 #cine.on .eyebrow,#cine.on .nm{opacity:1;transform:none}
 #cine.on .bar{width:min(190px,42vw)}
 #cine.s1 .l1,#cine.s2 .l2{opacity:1;transform:none}
 #cine.s3 .season{opacity:1}
 #cine:before,#cine:after{content:'';position:absolute;left:0;right:0;height:7vh;background:#000;z-index:3;transition:height 1.1s cubic-bezier(.2,.8,.2,1)}
 #cine:before{top:0}#cine:after{bottom:0}
 #cine.out:before,#cine.out:after{height:0}
 #cine .nm{background:linear-gradient(180deg,#fff 30%,#f3dfae);-webkit-background-clip:text;background-clip:text;color:transparent}
 #cine .skip{z-index:4;position:absolute;bottom:17px;left:50%;transform:translateX(-50%);background:#ffffff12;border:1px solid #ffffff42;color:#e8edf6;font:inherit;font-size:12px;padding:9px 20px;border-radius:24px;cursor:pointer;backdrop-filter:blur(10px);opacity:0;transition:opacity .5s,background .2s,transform .15s;box-shadow:0 12px 34px #000a,inset 0 1px 0 #ffffff33}
 #cine .skip:hover{background:#ffffff26}#cine .skip:active{transform:translateX(-50%) scale(.95)}
 #cine.on .skip{opacity:1}
 @media(max-height:520px){#cine .wrap{padding-bottom:7vh}#cine .l2{margin-top:5px}#cine .season{margin-top:8px}}
 `;
 function style(){if(document.getElementById('cinecss'))return;const s=document.createElement('style');s.id='cinecss';s.textContent=CSS;document.head.appendChild(s)}
 function crowd(cv){
  const g=cv.getContext('2d',{alpha:false});let raf=0,t0=performance.now(),w=1,h=1,dpr=1;
  const fans=[];for(let i=0;i<920;i++)fans.push({x:Math.random(),y:.34+Math.random()*.34,r:.45+Math.random()*1.8,c:['#d9e0ea','#d4b15d','#3f78a9','#a84945','#718b72','#eee'][i%6],a:.18+Math.random()*.55,p:Math.random()*7});
  function fit(){dpr=Math.min(devicePixelRatio||1,1.5);w=innerWidth;h=innerHeight;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);g.setTransform(dpr,0,0,dpr,0,0)}
  fit();addEventListener('resize',fit);
  function poly(points,fill){g.beginPath();points.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=fill;g.fill()}
  function frame(t){
   const k=(t-t0)/1000;g.clearRect(0,0,w,h);
   const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#070e1c');sky.addColorStop(.48,'#15233a');sky.addColorStop(1,'#08100e');g.fillStyle=sky;g.fillRect(0,0,w,h);
   // roof and upper tiers
   poly([[0,0],[w*.16,h*.07],[w*.84,h*.07],[w,0],[w,h*.31],[w*.78,h*.23],[w*.22,h*.23],[0,h*.31]],'#101b2a');
   poly([[0,h*.23],[w*.5,h*.34],[w,h*.23],[w,h*.54],[w*.5,h*.48],[0,h*.54]],'#263448');
   poly([[0,h*.48],[w*.5,h*.56],[w,h*.48],[w,h*.68],[w*.5,h*.62],[0,h*.68]],'#121e2a');
   // tiers and luminous fascia
   for(let tier=0;tier<3;tier++){const y=h*(.31+tier*.105);g.strokeStyle=tier===1?'#d4b15d88':'#7d91a955';g.lineWidth=2;g.beginPath();g.moveTo(0,y);g.lineTo(w*.5,h*(.39+tier*.075));g.lineTo(w,y);g.stroke()}
   // crowd dots, with subtle waving light
   for(const f of fans){const yy=f.y*h+Math.sin(k*1.4+f.p)*2;g.globalAlpha=f.a*(.7+.3*Math.sin(k*2+f.p));g.fillStyle=f.c;g.beginPath();g.arc(f.x*w,yy,f.r*Math.max(.7,w/900),0,Math.PI*2);g.fill()}g.globalAlpha=1;
   // floodlight towers and beams
   for(let i=0;i<4;i++){const x=w*(.08+i*.28),tx=x+(w*.06*Math.sin(k*.22+i));const grad=g.createLinearGradient(x,h*.06,tx,h*.82);grad.addColorStop(0,'rgba(255,244,211,.20)');grad.addColorStop(.55,'rgba(255,244,211,.055)');grad.addColorStop(1,'rgba(255,244,211,0)');poly([[x-5,0],[x+5,0],[tx+w*.12,h*.8],[tx-w*.12,h*.8]],grad);g.fillStyle='#fff4d2';g.shadowBlur=24;g.shadowColor='#ffe7b1';g.fillRect(x-5,h*.07,10,5);g.shadowBlur=0}
   // pitch perspective
   const top=h*.57,bottom=h*1.12,left=w*.16,right=w*.84;
   poly([[left,top],[right,top],[w*1.1,bottom],[w*-.1,bottom]],'#174b31');
   for(let i=0;i<8;i++){const y=top+(bottom-top)*i/8;g.strokeStyle=i%2?'#ffffff08':'#b9e5b408';g.lineWidth=2;g.beginPath();g.moveTo(left-(left-w*.0)*i/8,y);g.lineTo(right+(w-right)*i/8,y);g.stroke()}
   g.strokeStyle='#e8f3e8aa';g.lineWidth=2;g.beginPath();g.moveTo(left,top);g.lineTo(w*.0,bottom);g.moveTo(right,top);g.lineTo(w,bottom);g.moveTo(left,top);g.lineTo(right,top);g.stroke();
   g.beginPath();g.ellipse(w*.5,h*.77,w*.105,h*.055,0,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(w*.5,top);g.lineTo(w*.5,bottom);g.stroke();
   // goal silhouette
   g.strokeStyle='#ffffffaa';g.lineWidth=3;g.strokeRect(w*.43,h*.545,w*.14,h*.075);
   // foreground player silhouette, slowly revealed
   const reveal=Math.min(1,Math.max(0,(k-1.3)/1.6)),px=w*.5,base=h*.94,sc=Math.min(w,h)*.001;
   g.save();g.translate(px,base);g.scale(sc*(.9+reveal*.1),sc*(.9+reveal*.1));
   g.shadowColor='#000';g.shadowBlur=28;g.fillStyle='#080d16';
   // legs and torso
   poly([[-34,-8],[-7,-8],[-14,112],[-43,112]],'#090d14');poly([[5,-8],[34,-8],[48,112],[17,112]],'#090d14');
   poly([[-48,-150],[48,-150],[63,-25],[-63,-25]],'#101d32');
   // shirt panel and shoulder lines
   poly([[-45,-145],[45,-145],[36,-42],[-36,-42]],'#b08b43');
   g.fillStyle='#e4ca82';g.font='bold 40px sans-serif';g.textAlign='center';g.fillText('6',0,-82);
   // neck and head
   g.fillStyle='#11151c';g.fillRect(-13,-178,26,32);g.beginPath();g.arc(0,-204,29,0,Math.PI*2);g.fill();
   // arms
   poly([[-49,-142],[-72,-128],[-88,-42],[-67,-36],[-40,-112]],'#101d32');
   poly([[49,-142],[72,-128],[88,-42],[67,-36],[40,-112]],'#101d32');
   g.restore();
   // subtle gold particles
   for(let i=0;i<48;i++){const x=((i*83+k*13)%w),y=h*(.35+((i*37)%55)/100);g.globalAlpha=.12+.18*Math.sin(k*2+i);g.fillStyle='#e5c46e';g.fillRect(x,y,2,2)}g.globalAlpha=1;
   // cinematic vignette
   const vign=g.createRadialGradient(w*.5,h*.46,h*.1,w*.5,h*.46,h*.78);vign.addColorStop(0,'transparent');vign.addColorStop(1,'rgba(0,0,0,.58)');g.fillStyle=vign;g.fillRect(0,0,w,h);
   raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);
  return ()=>{cancelAnimationFrame(raf);removeEventListener('resize',fit)};
 }
 function playCine(o,done){
  try{
   if(document.getElementById('cine'))return;
   style();const d=document.createElement('div');d.id='cine';
   d.innerHTML='<canvas></canvas><div class="shade"></div><div class="wrap"><div class="eyebrow">EL6 • كن أسطورة</div><h1 class="nm"></h1><div class="bar"></div><div class="l1"></div><div class="l2"></div><div class="season">رحلتك تبدأ من هنا • الموسم الأول</div></div><button class="skip">تخطي المشهد ✕</button>';
   document.body.appendChild(d);d.querySelector('.nm').textContent=(o&&o.name)||'';
   d.querySelector('.l1').textContent=[o&&o.club,o&&o.pos].filter(Boolean).join(' • ');
   d.querySelector('.l2').textContent=(o&&o.bgText)||'من أول خطوة في الملعب… تبدأ حكاية لاعب يسعى ليصنع اسمه ويكتب تاريخه';
   const stop=crowd(d.querySelector('canvas'));let finished=false,timers=[];
   const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
   const end=()=>{if(finished)return;finished=true;timers.forEach(clearTimeout);d.classList.add('out');setTimeout(()=>{try{stop();d.remove()}catch(e){}try{done&&done()}catch(e){}},850)};
   d.querySelector('.skip').onclick=e=>{e.stopPropagation();end()};d.onclick=e=>{if(e.target===d||e.target.tagName==='CANVAS')end()};
   requestAnimationFrame(()=>d.classList.add('on'));later(()=>d.classList.add('s1'),1500);later(()=>d.classList.add('s2'),2350);later(()=>d.classList.add('s3'),3650);later(end,7600);
  }catch(e){try{done&&done()}catch(_){}}
 }
 window.playCine=playCine;
})();