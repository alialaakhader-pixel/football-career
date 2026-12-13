/* EL6 pre-match cinematic — camera walkout inside the live 3D scene + broadcast overlay */
(function(){
 if(window.PREMATCH)return;
 const CSS=`
 #pmCine{position:fixed;inset:0;z-index:99999;pointer-events:none;direction:rtl;font-family:inherit;opacity:0;transition:opacity .55s ease}
 #pmCine.on{opacity:1}
 #pmCine .pmShade{position:absolute;inset:0;background:linear-gradient(180deg,#02060ce8 0%,#02060c22 26%,transparent 55%,#02060c66 78%,#02060cf2 100%)}
 #pmCine .pmTop{position:absolute;top:14px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#050b18b8;border:1px solid #e5c46e55;border-radius:999px;padding:6px 18px 6px 12px;backdrop-filter:blur(8px);font-size:10px;letter-spacing:.42em;color:#e5c46e;font-weight:900;text-shadow:0 2px 14px #000;box-shadow:0 10px 30px #000a}
 #pmCine .pmMid{position:absolute;left:0;right:0;top:44%;transform:translateY(-50%);display:flex;align-items:center;justify-content:center;gap:min(6vw,26px)}
 #pmCine .pmTeam{font-size:clamp(18px,4.4vw,34px);font-weight:1000;color:#fff;text-shadow:0 6px 26px #000;background:linear-gradient(160deg,#ffffff22,#050b18a8);border:1px solid #ffffff33;border-radius:16px;padding:12px 22px;backdrop-filter:blur(10px);box-shadow:0 22px 54px #000b,inset 0 1px 0 #ffffff40;opacity:0;transform:translateY(16px) scale(.96);transition:all .8s cubic-bezier(.2,.8,.2,1)}
 #pmCine .pmTeam.t1{transform:translateX(34px) scale(.96)} #pmCine .pmTeam.t2{transform:translateX(-34px) scale(.96)}
 #pmCine.on .pmTeam.t1,#pmCine.on .pmTeam.t2{transform:none}
 #pmCine .pmVs{font-size:clamp(12px,2.4vw,18px);font-weight:1000;color:#0a1220;background:linear-gradient(135deg,#fff3c4,#e8d18a 45%,#c9a24a);padding:8px 14px;border-radius:12px;letter-spacing:.1em;box-shadow:0 0 34px #e5c46e88,0 14px 34px #000a;opacity:0;transform:scale(.6) rotate(-6deg);transition:all .65s cubic-bezier(.2,1.4,.3,1) .3s}
 #pmCine.on .pmVs{transform:none}
 #pmCine.on .pmTeam,#pmCine.on .pmVs{opacity:1;transform:none}
 #pmCine .pmBot{position:absolute;left:0;right:0;bottom:16px;text-align:center;font-size:12px;color:#dfe8f4;text-shadow:0 3px 14px #000;opacity:0;transition:opacity .6s .5s}
 #pmCine.on .pmBot{opacity:.92}
 #pmCine .pmBar{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);width:min(190px,44vw);height:3px;background:#ffffff24;border-radius:3px;overflow:hidden;opacity:0;transition:opacity .5s .4s}
 #pmCine.on .pmBar{opacity:1}
 #pmCine .pmBar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#c9a24a,#fff0b1,#c9a24a);border-radius:3px;box-shadow:0 0 16px #e5c46eaa}
 #pmCine.out .pmMid,#pmCine.out .pmBot,#pmCine.out .pmBar{opacity:0;transition:opacity .5s}
 `;
 function style(){if(document.getElementById('pmcss'))return;const s=document.createElement('style');s.id='pmcss';s.textContent=CSS;document.head.appendChild(s)}
 function box(){const G=window.G3D,M=window.__M&&window.__M();if(!G||!M)return null;
  const R=G.dbg?G.dbg():[];let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9,n=0;
  R.forEach(c=>{if(!c||!c.g)return;const x=c.g.position.x,z=c.g.position.z;if(!isFinite(x))return;minx=Math.min(minx,x);maxx=Math.max(maxx,x);minz=Math.min(minz,z);maxz=Math.max(maxz,z);n++});
  if(!n)return null;return {cx:(minx+maxx)/2,cz:(minz+maxz)/2,w:maxx-minx,d:maxz-minz}}
 function start(cfg,dur){
  if(window.__pmBusy)return;dur=dur||5.4;
  var tries=0;
  var boot=function(){
   var b=box();
   if(!b){if(tries++<100)return setTimeout(boot,120);return}
   try{run(cfg,dur,b)}catch(e){window.__pmBusy=0}
  };
  boot();
 }
 function run(cfg,dur,b){
  try{
   if(!window.G3D)return;window.__pmBusy=1;
   style();
   try{const MM=window.__M&&window.__M();if(MM)MM.st=Math.max(MM.st||0,dur+1.5)}catch(e){}
   const d=document.createElement('div');d.id='pmCine';
   const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
   const home=esc((cfg&&(cfg.homeName||cfg.home))||'الفريق الأول'),away=esc((cfg&&(cfg.awayName||cfg.away))||'الخصم');
   d.style.display='block';d.innerHTML='<div class="pmShade"></div><div class="pmTop">MATCHDAY • ليلة كروية</div><div class="pmMid"><div class="pmTeam t1">'+home+'</div><div class="pmVs">VS</div><div class="pmTeam t2">'+away+'</div></div><div class="pmBar"><i></i></div><div class="pmBot">المباراة تبدأ بعد لحظات…</div>';
   const host=document.getElementById('m3')||document.getElementById('mo')||document.body;host.appendChild(d);requestAnimationFrame(()=>d.classList.add('on'));
   const bar=d.querySelector('.pmBar i');bar.style.transition='width '+dur+'s linear';requestAnimationFrame(()=>{bar.style.width='100%'});
   const G=window.G3D,cam=G.camObj();const t0=performance.now();
   const W0=[b.cx+3.2, 2.4, b.cz-b.d*.55], W1=[b.cx+2.2, 3.6, b.cz-b.d*.36], W2=[b.cx+b.w*.34, 7.5, b.cz-b.d*.08], W3=[b.cx+b.w*.1, 3.4, b.cz+b.d*.22];
   const L0=[b.cx,1.9,b.cz+b.d*.12], L1=[b.cx,1.6,b.cz], L2=[b.cx,1.1,b.cz+b.d*.05];
   const lp=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t,a[2]+(c[2]-a[2])*t];
   const ease=t=>t*t*(3-2*t);
   let done=false;
   const finish=()=>{if(done)return;done=true;try{console.log('PMFIN',((performance.now()-t0)/1000).toFixed(2),dur)}catch(e){};G.pmCine=null;d.classList.add('out');setTimeout(()=>{try{d.remove()}catch(e){}window.__pmBusy=0},600)};
   G.pmCine=function(dt){
    const t=(performance.now()-t0)/1000,k=Math.min(1,t/dur);
    let pos,look;
    if(k<.42){const u=ease(k/.42);pos=lp(W0,W1,u);look=lp(L0,L1,u)}
    else if(k<.78){const u=ease((k-.42)/.36);pos=lp(W1,W2,u);look=lp(L1,L2,u)}
    else{const u=ease((k-.78)/.22);pos=lp(W2,W3,u);look=L2}
    const fade=Math.max(0,(k-.72)/.28);
    if(fade>0){const nx=cam.position.x,ny=cam.position.y,nz=cam.position.z;
     pos=[pos[0]+(nx-pos[0])*fade,pos[1]+(ny-pos[1])*fade,pos[2]+(nz-pos[2])*fade]}
    cam.position.set(pos[0],pos[1],pos[2]);cam.lookAt(look[0],look[1],look[2]);
    if(k>=1)finish();
   };
   setTimeout(finish,dur*1000+400);
  }catch(e){window.__pmBusy=0;try{window.G3D&&(window.G3D.pmCine=null)}catch(_){}}
 }
 window.PREMATCH={start:start};
})();
