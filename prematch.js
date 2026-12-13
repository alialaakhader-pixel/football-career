/* EL6 pre-match broadcast — team walkout camera inside the live 3D scene
   plus TV-style overlay: letterbox, team cards (badge/kit/strength/formation),
   VS medallion and a staged lower-third. Tap / key skips and releases kickoff.
   Interface kept: window.PREMATCH.start(cfg, durSeconds). */
(function(){
 if(window.PREMATCH)return;
 var reduced=false;try{reduced=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){}
 /* weak-device gate: no blur/spin/flash/sway/FOV punch on quality 0 */
 var lowQ=function(){try{var G=window.G3D;if(G&&typeof G.quality==='function')return G.quality()===0;
   return localStorage.getItem('legend_q')==='0'}catch(e){return false}};
 var fxOn=function(){try{if(window.ST&&window.ST.fx===0)return false}catch(e){}
   return !reduced&&!lowQ()};
 /* pure head-to-head split for the strength bar (unit-tested) */
 var h2h=function(a,b){a=+a;b=+b;if(!isFinite(a)||!isFinite(b)||a<=0||b<=0)return null;
   var pa=Math.round(a/(a+b)*100);return{home:pa,away:100-pa,
     verdict:pa>=56?'الأفضلية لأصحاب الأرض':pa<=44?'الأفضلية للضيوف':'مواجهة متكافئة على الورق'}};
 /* last-5 form: 'WWDLW' / ['W','D'] / Arabic ف ت خ -> dot descriptors */
 var formDots=function(s){
  var arr=Array.isArray(s)?s:String(s||'').split('');
  var map={W:['w','فوز'],D:['d','تعادل'],L:['l','خسارة'],'ف':['w','فوز'],'ت':['d','تعادل'],'خ':['l','خسارة']};
  return arr.map(function(c){return map[String(c).toUpperCase()]||map[c]||null}).filter(Boolean)
    .slice(-5).map(function(m){return{cls:m[0],label:m[1]}})};
 /* match info chips from optional cfg fields (all fail-soft) */
 var infoChips=function(cfg){cfg=cfg||{};var out=[];
  var add=function(icon,v){if(v!=null&&String(v).trim())out.push({icon:icon,text:String(v).trim()})};
  add('🏆',cfg.comp||cfg.competition);add('🔢',cfg.round);add('🏟️',cfg.venue);
  add('🌤️',cfg.weather);add('🧑‍⚖️',cfg.referee);add('🕐',cfg.kickoff||cfg.time);
  return out.slice(0,5)};
 var kitOf=function(c,d){return /^#[0-9a-f]{3,8}$/i.test(String(c||''))?String(c):d};
 var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
 var ini=function(s){var t=String(s||'?').replace(/^(نادي|فريق)\s*/,'').trim().replace(/^ال/,'');return (t||String(s||'?')).slice(0,2)};
 const CSS=`
 #pmCine{position:fixed;inset:0;z-index:99999;direction:rtl;font-family:inherit;opacity:0;transition:opacity .5s ease;cursor:pointer;-webkit-tap-highlight-color:transparent}
 #pmCine.on{opacity:1}
 #pmCine .pmShade{position:absolute;inset:0;background:linear-gradient(180deg,#02060ce0 0%,#02060c33 24%,transparent 52%,#02060c59 76%,#02060cf5 100%),radial-gradient(ellipse at 50% 42%,transparent 30%,#0009 100%)}
 #pmCine .pmLb{position:absolute;left:0;right:0;height:0;background:#000;z-index:2;transition:height .9s cubic-bezier(.2,.8,.2,1)}
 #pmCine .pmLb.t{top:0}#pmCine .pmLb.b{bottom:0}
 #pmCine.on .pmLb{height:6vh}
 #pmCine.out .pmLb{height:0}
 #pmCine .pmFlash{position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,#fff4d2cc,#e5c46e55 45%,transparent 75%);opacity:0;pointer-events:none;z-index:5}
 #pmCine.flash .pmFlash{opacity:1;transition:opacity .12s}
 #pmCine .pmTop{position:absolute;top:calc(6vh + 12px);left:50%;transform:translate(-50%,-10px);white-space:nowrap;background:#050b18c9;border:1px solid #e5c46e66;border-radius:999px;padding:7px 20px;font-size:10px;letter-spacing:.42em;color:#e5c46e;font-weight:900;text-shadow:0 2px 14px #000;box-shadow:0 10px 30px #000a;opacity:0;transition:all .7s ease;z-index:3}
 #pmCine.on .pmTop{opacity:1;transform:translate(-50%,0)}
 #pmCine .pmMid{position:absolute;left:0;right:0;top:45%;transform:translateY(-50%);display:flex;align-items:stretch;justify-content:center;gap:min(4.5vw,24px);padding:0 14px;z-index:3}
 #pmCine .pmTeam{position:relative;overflow:hidden;width:min(300px,38vw);text-align:center;color:#fff;border-radius:20px;padding:16px 14px 13px;background:linear-gradient(165deg,#ffffff26,#050b18b8 55%);border:1px solid #ffffff38;backdrop-filter:blur(12px);box-shadow:0 26px 60px #000c,inset 0 1px 0 #ffffff45;opacity:0;transition:all .85s cubic-bezier(.2,.8,.2,1)}
 #pmCine .pmTeam:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(115deg,transparent 0 30px,#ffffff07 30px 31px),radial-gradient(ellipse at 50% -10%,var(--kit,#26c06a)55,transparent 62%);pointer-events:none}
 #pmCine .pmTeam:after{content:'';position:absolute;top:0;left:0;right:0;height:5px;background:linear-gradient(90deg,transparent,var(--kit,#26c06a),transparent)}
 #pmCine .pmTeam.t1{transform:translateX(46px) scale(.95)} #pmCine .pmTeam.t2{transform:translateX(-46px) scale(.95)}
 #pmCine.on .pmTeam{opacity:1;transform:none}
 #pmCine .pmBadge{position:relative;width:64px;height:72px;margin:2px auto 7px;filter:drop-shadow(0 10px 22px #000a)}
 #pmCine .pmName{position:relative;font-size:clamp(17px,3.8vw,29px);font-weight:1000;line-height:1.15;text-shadow:0 6px 26px #000;overflow-wrap:anywhere}
 #pmCine .pmMeta{position:relative;margin-top:6px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:11px;font-weight:800;color:#dfe8f4}
 #pmCine .pmOvr{background:linear-gradient(135deg,#fff3c4,#c9a24a);color:#0a1220;border-radius:8px;padding:2px 9px;font-weight:1000;box-shadow:0 6px 18px #0008}
 #pmCine .pmForm{position:relative;margin:11px auto 0;width:min(168px,30vw);aspect-ratio:4/3;border-radius:10px;border:1px solid #ffffff40;background:linear-gradient(180deg,#14532dcc,#0d3b22cc);overflow:hidden;box-shadow:inset 0 0 0 1px #0006}
 #pmCine .pmForm:before{content:'';position:absolute;left:50%;top:0;bottom:0;width:1px;background:#ffffff55}
 #pmCine .pmForm:after{content:'';position:absolute;left:50%;top:50%;width:34%;aspect-ratio:1;transform:translate(-50%,-50%);border:1px solid #ffffff55;border-radius:50%}
 #pmCine .pmDot{position:absolute;width:9px;height:9px;margin:-4.5px;border-radius:50%;background:var(--kit,#26c06a);border:1.5px solid #fff;box-shadow:0 2px 7px #000a;opacity:0;transform:scale(.3);transition:all .45s cubic-bezier(.2,1.4,.3,1)}
 #pmCine.on .pmDot{opacity:1;transform:scale(1)}
 #pmCine .pmVs{align-self:center;position:relative;flex:none;width:clamp(54px,11vw,76px);aspect-ratio:1;display:flex;align-items:center;justify-content:center;font-size:clamp(15px,3vw,22px);font-weight:1000;letter-spacing:.06em;color:#0a1220;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff8dc,#e8d18a 48%,#c9a24a 78%);box-shadow:0 0 44px #e5c46e99,0 18px 40px #000b,inset 0 2px 4px #ffffffcc,inset 0 -6px 14px #7a5b1466;opacity:0;transform:scale(.4) rotate(-14deg);transition:all .7s cubic-bezier(.2,1.4,.3,1) .32s}
 #pmCine .pmVs:before{content:'';position:absolute;inset:-13px;border-radius:50%;background:conic-gradient(from 0deg,transparent 0 12deg,#e5c46e55 12deg 20deg,transparent 20deg 42deg,#e5c46e55 42deg 50deg,transparent 50deg 72deg,#e5c46e55 72deg 80deg,transparent 80deg 102deg,#e5c46e55 102deg 110deg,transparent 110deg 132deg,#e5c46e55 132deg 140deg,transparent 140deg 162deg,#e5c46e55 162deg 170deg,transparent 170deg 192deg,#e5c46e55 192deg 200deg,transparent 200deg 222deg,#e5c46e55 222deg 230deg,transparent 230deg 252deg,#e5c46e55 252deg 260deg,transparent 260deg 282deg,#e5c46e55 282deg 290deg,transparent 290deg 312deg,#e5c46e55 312deg 320deg,transparent 320deg 360deg);animation:pmSpin 14s linear infinite;z-index:-1}
 @keyframes pmSpin{to{transform:rotate(360deg)}}
 #pmCine.on .pmVs{opacity:1;transform:none}
 #pmCine .pmThird{position:absolute;left:50%;bottom:calc(6vh + 34px);transform:translate(-50%,14px);z-index:3;white-space:nowrap;max-width:94vw;background:linear-gradient(90deg,transparent,#050b18d9 14%,#050b18d9 86%,transparent);border-top:2px solid #e5c46e;border-bottom:1px solid #ffffff2e;color:#f4ecd4;font-size:clamp(12px,2.6vw,16px);font-weight:900;padding:9px 30px;text-shadow:0 3px 14px #000;opacity:0;transition:all .55s ease}
 #pmCine.on .pmThird{opacity:1;transform:translate(-50%,0)}
 #pmCine .pmThird.swap{opacity:0;transform:translate(-50%,8px)}
 #pmCine .pmSkip{position:absolute;left:14px;bottom:calc(6vh + 12px);z-index:4;background:#050b18b8;border:1px solid #e5c46e88;color:#f4ecd4;font-family:inherit;font-size:12px;font-weight:900;padding:9px 18px;border-radius:999px;backdrop-filter:blur(8px);opacity:0;transition:opacity .5s .5s;cursor:pointer;animation:pmPulse 1.6s ease-in-out infinite}
 @keyframes pmPulse{50%{box-shadow:0 0 18px #e5c46e66}}
 #pmCine.on .pmSkip{opacity:.92}
 #pmCine .pmBar{position:absolute;left:50%;bottom:calc(6vh + 16px);transform:translateX(-50%);width:min(200px,40vw);height:3px;background:#ffffff24;border-radius:3px;overflow:hidden;z-index:3}
 #pmCine .pmBar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#26c06a,#e5c46e,#fff0b1);border-radius:3px;box-shadow:0 0 16px #e5c46eaa}
 #pmCine.out{opacity:0}
 @media(max-height:500px){#pmCine .pmForm{display:none}#pmCine .pmBadge{width:46px;height:52px}#pmCine .pmTeam{padding:11px 10px 9px}#pmCine .pmThird{bottom:calc(6vh + 28px)}}
 #pmCine .pmSweep{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(100deg,transparent 42%,#fff4d226 50%,transparent 58%);transform:translateX(120%)}
 #pmCine.on:not(.lowQ) .pmSweep{animation:pmSweep 2.6s ease .5s both}
 @keyframes pmSweep{to{transform:translateX(-120%)}}
 #pmCine .pmH2h{position:absolute;left:50%;top:calc(45% + min(24vh,190px));transform:translate(-50%,10px);z-index:3;width:min(430px,86vw);opacity:0;transition:all .7s ease .55s;text-align:center}
 #pmCine.on .pmH2h{opacity:1;transform:translate(-50%,0)}
 #pmCine .pmH2hBar{display:flex;height:9px;border-radius:6px;overflow:hidden;border:1px solid #ffffff44;box-shadow:0 10px 26px #000a;background:#050b18}
 #pmCine .pmH2hBar i{display:block;height:100%;width:0;transition:width 1.1s cubic-bezier(.2,.8,.2,1) .7s}
 #pmCine.on .pmH2hBar i{width:var(--w,50%)}
 #pmCine .pmH2hTxt{margin-top:6px;font-size:11px;font-weight:900;color:#f0d99d;text-shadow:0 3px 14px #000;letter-spacing:.06em}
 #pmCine.lowQ .pmTeam,#pmCine.lowQ .pmSkip{backdrop-filter:none}
 #pmCine.lowQ .pmVs:before{animation:none;display:none}
 #pmCine.lowQ .pmFlash{display:none}
 #pmCine.lowQ .pmSkip{animation:none}
 #pmCine.lowQ .pmDot{transition:none}
 #pmCine .pmInfo{position:absolute;top:calc(6vh + 52px);left:50%;transform:translate(-50%,-8px);z-index:3;
  display:flex;gap:7px;flex-wrap:wrap;justify-content:center;max-width:94vw;opacity:0;transition:all .7s ease .25s}
 #pmCine.on .pmInfo{opacity:1;transform:translate(-50%,0)}
 #pmCine .pmChip{background:linear-gradient(135deg,rgba(8,25,52,.92),rgba(10,40,80,.92));border:1px solid #38bdf866;
  color:#dbe7f5;font-size:11px;font-weight:900;border-radius:999px;padding:5px 13px;box-shadow:0 10px 26px #000a,inset 0 1px 0 #cbd5e133;white-space:nowrap}
 #pmCine .pmForm5{position:relative;margin-top:9px;display:flex;gap:5px;justify-content:center;align-items:center}
 #pmCine .pmForm5 .pmF5Lbl{font-size:9.5px;font-weight:900;color:#94a3b8;letter-spacing:.08em;margin-inline-end:2px}
 #pmCine .pmF5{width:19px;height:19px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;
  font-size:9.5px;font-weight:1000;color:#fff;border:1px solid #ffffff55;box-shadow:0 4px 10px #0009}
 #pmCine .pmF5.w{background:linear-gradient(135deg,#0ea5e9,#2563eb)}
 #pmCine .pmF5.d{background:linear-gradient(135deg,#94a3b8,#64748b)}
 #pmCine .pmF5.l{background:linear-gradient(135deg,#f87171,#b91c1c)}
 #pmCine .pmStar{position:absolute;left:50%;bottom:calc(6vh + 82px);transform:translate(-50%,12px);z-index:3;
  display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,transparent,rgba(6,20,44,.94) 18%,rgba(6,20,44,.94) 82%,transparent);
  border-top:1px solid #38bdf8;border-bottom:1px solid #cbd5e144;color:#f1f5f9;padding:8px 34px;white-space:nowrap;max-width:94vw;
  opacity:0;transition:all .65s ease .8s;text-shadow:0 3px 14px #000}
 #pmCine.on .pmStar{opacity:1;transform:translate(-50%,0)}
 #pmCine .pmStar .pmStarT{font-size:10px;font-weight:1000;letter-spacing:.2em;color:#7dd3fc}
 #pmCine .pmStar .pmStarN{font-size:clamp(14px,3vw,19px);font-weight:1000}
 #pmCine .pmStar .pmStarM{font-size:11px;font-weight:800;color:#cbd5e1}
 @media(max-height:560px){#pmCine .pmStar{display:none}#pmCine .pmInfo{top:calc(6vh + 44px)}}
 @media (prefers-reduced-motion: reduce){#pmCine .pmVs:before{animation:none}#pmCine .pmTeam,#pmCine .pmVs,#pmCine .pmThird,#pmCine .pmInfo,#pmCine .pmStar{transition:opacity .25s}#pmCine .pmSweep{display:none}}
 `;
 function style(){try{if(document.getElementById('pmcss'))return;const s=document.createElement('style');s.id='pmcss';s.textContent=CSS;(document.head||document.documentElement).appendChild(s)}catch(e){}}
 function badge(name,kit){
  return '<svg class="pmBadge" viewBox="0 0 64 72" aria-hidden="true">'
   +'<path d="M32 3 L59 10 V36 Q59 58 32 69 Q5 58 5 36 V10 Z" fill="#0a1730" stroke="#e5c46e" stroke-width="2.5"/>'
   +'<path d="M32 8 L54 14 V36 Q54 53 32 63 Q10 53 10 36 V14 Z" fill="'+kit+'"/>'
   +'<path d="M10 14 L54 14 L32 63 Q10 53 10 36 Z" fill="#000" opacity=".18"/>'
   +'<path d="M32 16 l3.2 6.6 7.3 1 -5.3 5.1 1.3 7.2 -6.5 -3.4 -6.5 3.4 1.3 -7.2 -5.3 -5.1 7.3 -1 Z" fill="#fff0b1"/>'
   +'<text x="32" y="54" text-anchor="middle" font-size="15" font-weight="900" fill="#fff" stroke="#00000055" stroke-width=".6">'+esc(ini(name))+'</text></svg>';
 }
 var FORM=[[8,50],[26,18],[26,40],[26,62],[26,84],[48,30],[48,52],[48,74],[72,20],[76,50],[72,80]];
 function card(name,kit,str,label,cls,mirror,form,form5){
  var ovr=(str!=null&&isFinite(+str))?Math.max(40,Math.min(99,Math.round(+str))):null;
  var dots=FORM.map(function(p,i){
    var x=mirror?100-p[0]:p[0];
    return '<i class="pmDot" style="left:'+x+'%;top:'+p[1]+'%;transition-delay:'+(0.45+i*0.05)+'s"></i>';
  }).join('');
  return '<div class="pmTeam '+cls+'" style="--kit:'+kit+'">'+badge(name,kit)
   +'<div class="pmName">'+esc(name)+'</div>'
   +'<div class="pmMeta"><span>'+esc(label)+'</span>'+(ovr!=null?'<span class="pmOvr">قوة '+ovr+'</span>':'')
   +(form?'<span dir="ltr">'+esc(form)+'</span>':'')+'</div>'
   +'<div class="pmForm">'+dots+'</div>'
   +form5Html(form5)+'</div>';
 }
 function form5Html(form5){
  var ds=formDots(form5);if(!ds.length)return'';
  var letter={w:'ف',d:'ت',l:'خ'};
  return '<div class="pmForm5"><span class="pmF5Lbl">آخر ٥</span>'
   +ds.map(function(d){return '<i class="pmF5 '+d.cls+'" title="'+d.label+'">'+letter[d.cls]+'</i>'}).join('')+'</div>';
 }
 function box(){try{
  const G=window.G3D,M=(typeof window.__M==='function')&&window.__M();if(!G||!M||!G.dbg)return null;
  const R=G.dbg()||[];let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9,n=0;
  R.forEach(c=>{if(!c||!c.g||!c.g.position)return;const x=c.g.position.x,z=c.g.position.z;if(!isFinite(x)||!isFinite(z))return;minx=Math.min(minx,x);maxx=Math.max(maxx,x);minz=Math.min(minz,z);maxz=Math.max(maxz,z);n++});
  if(!n||maxx<=minx)return null;return {cx:(minx+maxx)/2,cz:(minz+maxz)/2,w:maxx-minx,d:Math.max(maxz-minz,10)};
 }catch(e){return null}}

 /* ---- kickoff hold -----------------------------------------------------
    index.html creates the match (state 'kick', st=1.1s) and only then plays
    LOCKER (~4.6s) followed by PREMATCH.start. Without a hold the whistle
    blows under those opaque overlays and the first seconds are live but
    unplayable. So: the moment a fresh non-drill match appears, freeze its
    kickoff countdown; PREMATCH finish (skip or natural) releases it.
    Watchdog releases after 16s so a hung locker can never trap kickoff. */
 var held=null,heldAt=0,releasedFor=null,seenMatch=null;
 function holdKick(M){
  if(!M||M.state!=='kick'||!M.cfg||M.cfg.drill)return;
  M.st=Math.max(M.st||0,25);
  if(held!==M){held=M;heldAt=Date.now()}
 }
 function releaseKick(M){
  if(M&&M.state==='kick')M.st=Math.min(M.st||0,.55);
  releasedFor=M||releasedFor;if(held===M)held=null;
 }
 setInterval(function(){try{
  var M=(typeof window.__M==='function')&&window.__M();
  if(M&&M!==seenMatch){seenMatch=M;
   if(M!==releasedFor&&(M.t||0)<1.5)holdKick(M)}
  if(held){
   if(held!==M||held.state!=='kick')held=null;
   else if(Date.now()-heldAt>16000)releaseKick(held);
   else held.st=Math.max(held.st||0,25);
  }
 }catch(e){}},120);
 function start(cfg,dur){
  if(window.__pmBusy)return;
  dur=Math.max(2.6,Math.min(4.4,+dur||4.4));if(reduced)dur=Math.min(dur,2.8);
  window.__pmBusy=1;
  var tries=0;
  var boot=function(){
   var b=box();
   if(b){try{run(cfg,dur,b)}catch(e){window.__pmBusy=0}return}
   /* 3D scene not ready yet: brief wait, then overlay-only broadcast so
      the moment still plays and kickoff is never held hostage. */
   var G=window.G3D;
   if(!G||G.failed){try{run(cfg,Math.min(dur,3.4),null)}catch(e){window.__pmBusy=0}return}
   if(tries++<8)return setTimeout(boot,110);
   try{run(cfg,Math.min(dur,3.2),null)}catch(e){window.__pmBusy=0}
  };
  boot();
 }
 function run(cfg,dur,b){
  style();
  cfg=cfg||{};
  var MM=null;try{MM=(typeof window.__M==='function')&&window.__M()}catch(e){}
  if(MM){try{
   if(MM.state==='kick'){releasedFor=null;holdKick(MM)}
   else dur=Math.min(dur,2.6); /* late overlay must not block live play */
  }catch(e){}}
  const home=cfg.homeName||cfg.home||'الفريق الأول',away=cfg.awayName||cfg.away||'الخصم';
  const d=document.createElement('div');d.id='pmCine';if(lowQ())d.className='lowQ';
  const split=h2h(cfg.homeStr,cfg.awayStr);
  var chips=infoChips(cfg);
  var star=cfg.star||cfg.keyPlayer||null;
  if(typeof star==='string')star={name:star};
  d.innerHTML='<div class="pmShade"></div><div class="pmSweep"></div><div class="pmLb t"></div><div class="pmLb b"></div>'
   +'<div class="pmTop">MATCHDAY • ليلة كروية</div>'
   +(chips.length?'<div class="pmInfo">'+chips.map(function(c){
       return '<span class="pmChip">'+c.icon+' '+esc(c.text)+'</span>'}).join('')+'</div>':'')
   +'<div class="pmMid">'
   +card(home,kitOf(cfg.homeKit,'#26c06a'),cfg.homeStr,'صاحب الأرض','t1',false,cfg.homeForm,cfg.homeForm5||cfg.form5H)
   +'<div class="pmVs">VS</div>'
   +card(away,kitOf(cfg.awayKit,'#2f6fb5'),cfg.awayStr,'الضيف','t2',true,cfg.awayForm,cfg.awayForm5||cfg.form5A)
   +'</div>'
   +((star&&star.name)?'<div class="pmStar"><span class="pmStarT">⭐ نجم تحت المجهر</span>'
     +'<span class="pmStarN">'+esc(star.name)+'</span>'
     +((star.pos||star.ovr||star.team)?'<span class="pmStarM">'
       +esc([star.team,star.pos,star.ovr?('قوة '+star.ovr):''].filter(Boolean).join(' • '))+'</span>':'')
     +'</div>':'')
   +(split?'<div class="pmH2h"><div class="pmH2hBar">'
     +'<i style="--w:'+split.home+'%;background:'+kitOf(cfg.homeKit,'#26c06a')+'"></i>'
     +'<i style="--w:'+split.away+'%;background:'+kitOf(cfg.awayKit,'#2f6fb5')+'"></i></div>'
     +'<div class="pmH2hTxt">'+esc(split.verdict)+' • '+split.home+'% – '+split.away+'%</div></div>':'')
   +'<div class="pmThird">دخول الفريقين إلى أرض الملعب…</div>'
   +'<div class="pmBar"><i></i></div><button type="button" class="pmSkip">تخطي ▸</button>'
   +'<div class="pmFlash"></div>';
  /* NOTE: #m3 is a <canvas>; appending overlay DOM into it never renders. */
  const host=document.getElementById('mo')||document.body||document.documentElement;
  host.appendChild(d);
  requestAnimationFrame(function(){d.classList.add('on')});
  const bar=d.querySelector('.pmBar i');
  if(bar){bar.style.transition='width '+dur+'s linear';requestAnimationFrame(function(){bar.style.width='100%'})}
  const third=d.querySelector('.pmThird');
  const lines=[cfg.comp?('🏆 '+cfg.comp+' — دخول الفريقين إلى أرض الملعب…'):'دخول الفريقين إلى أرض الملعب…',
    cfg.venue?('من قلب '+cfg.venue+'… أجواء مشتعلة 🔥'):'أجواء مشتعلة في المدرجات 🔥',
    (cfg.homeForm&&cfg.awayForm)?('الخطط على الورق: '+cfg.homeForm+' ضد '+cfg.awayForm)
      :(split?split.verdict+'…':'لحظات وتنطلق صافرة البداية…'),
    'لحظات وتنطلق صافرة البداية…'];
  let phase=0;
  const setPhase=function(k){
   const p=k<.28?0:(k<.55?1:(k<.82?2:3));
   if(p===phase||!third)return;phase=p;
   third.classList.add('swap');
   setTimeout(function(){third.textContent=lines[p];third.classList.remove('swap')},240);
  };
  const G=window.G3D,t0=performance.now();
  let done=false;const timers=[];
  const later=function(fn,ms){timers.push(setTimeout(fn,ms))};
  const onKey=function(e){if(e.key==='Escape'||e.key==='Enter'||e.key===' ')finish(true)};
  const finish=function(skipped){
   if(done)return;done=true;timers.forEach(clearTimeout);
   try{document.removeEventListener('keydown',onKey)}catch(e){}
   try{if(G&&G.pmCine===tick)G.pmCine=null}catch(e){}
   try{var c2=G&&G.camObj&&G.camObj();if(c2&&c2.fov!==46){c2.fov=46;c2.updateProjectionMatrix()}}catch(e){}
   if(skipped)d.classList.add('flash'); /* masks the camera snap back to gameplay */
   try{releaseKick(MM)}catch(e){}
   d.classList.add('out');
   setTimeout(function(){try{d.remove()}catch(e){}window.__pmBusy=0},skipped?300:600);
  };
  d.addEventListener('pointerdown',function(){finish(true)});
  document.addEventListener('keydown',onKey);
  let tick=null;
  if(b&&G&&G.camObj){
   const cam=G.camObj();
   const W0=[b.cx+3.2,2.4,b.cz-b.d*.55],W1=[b.cx+2.2,3.6,b.cz-b.d*.36],W2=[b.cx+b.w*.34,7.5,b.cz-b.d*.08],W3=[b.cx+b.w*.1,3.4,b.cz+b.d*.22];
   const L0=[b.cx,1.9,b.cz+b.d*.12],L1=[b.cx,1.6,b.cz],L2=[b.cx,1.1,b.cz+b.d*.05];
   const lp=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t,a[2]+(c[2]-a[2])*t];
   const ease=t=>t*t*(3-2*t);
   tick=function(){
    if(done)return;
    const t=(performance.now()-t0)/1000,k=Math.min(1,t/dur);
    let pos,look;
    if(k<.42){const u=ease(k/.42);pos=lp(W0,W1,u);look=lp(L0,L1,u)}
    else if(k<.78){const u=ease((k-.42)/.36);pos=lp(W1,W2,u);look=lp(L1,L2,u)}
    else{const u=ease((k-.78)/.22);pos=lp(W2,W3,u);look=L2}
    if(fxOn()){pos[0]+=Math.sin(t*1.7)*.05;pos[1]+=Math.sin(t*2.3)*.035} /* handheld broadcast sway */
    if(fxOn()&&cam.fov!=null){ /* broadcast punch-in as the cards land, then ease out */
     const punch=Math.sin(Math.min(1,Math.max(0,(k-.18)/.5))*Math.PI);
     const want=46-6*punch;
     if(Math.abs(cam.fov-want)>.08){cam.fov=want;try{cam.updateProjectionMatrix()}catch(e){}}}
    const fade=Math.max(0,(k-.72)/.28);
    if(fade>0&&cam.position){const nx=cam.position.x,ny=cam.position.y,nz=cam.position.z;
     pos=[pos[0]+(nx-pos[0])*fade,pos[1]+(ny-pos[1])*fade,pos[2]+(nz-pos[2])*fade]}
    try{cam.position.set(pos[0],pos[1],pos[2]);cam.lookAt(look[0],look[1],look[2])}catch(e){}
    setPhase(k);
    if(k>=1)finish(false);
   };
   G.pmCine=tick;
  }else{
   /* overlay-only: still stage the lower-third */
   later(function(){setPhase(.4)},dur*300);
   later(function(){setPhase(.65)},dur*560);
   later(function(){setPhase(.9)},dur*800);
  }
  later(function(){finish(false)},dur*1000+350);
 }
 window.PREMATCH={start:start,logic:{h2h:h2h,lowQ:lowQ,formDots:formDots,infoChips:infoChips}};
})();
