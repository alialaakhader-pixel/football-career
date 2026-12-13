/* EL6 match sound: procedural stereo crowd + referee whistle + goal horn, layered over the
   commentary layer. No audio files, everything synthesised (WebAudio noise/oscillators).
   Crowd excitement follows the attack; real match state (LM ball/players, read-only) is
   polled to derive shots, clearances, slide tackles and final-third surges that index.html
   never emits as events. User settings (window.ST: master/crowd/sfx) are honoured live:
   master=0 silences everything, crowd=0 silences crowd+gasp, sfx=0 silences whistle/horn.
   One-shots are dropped (never queued) while the context is suspended, so a whistle
   scheduled before the first tap cannot blast out stale on resume. */
(function(){
 if(window.__el6Snd)return;window.__el6Snd=1;
 var ac=null,master=null,sfxGain=null,crowdBus=null,crowdGain=null,crowdFilter=null,inited=false;
 var baseVol=.55,cheerUntil=0,matchOn=false,crowdTarget=-1,brightTarget=-1;
 var cheerGen=0,cheerTimers=[],lastEv={},hornBag=[],lastGaspAt=0;
 /* derived-event state */
 var prevOwn=null,prevBall=null,sliding=[],attackSide=-1,lastShot=null;
 var lastSlideAt=0,lastClearAt=0,lastShotSndAt=0,lastAttackCapAt=0,lastClearCapAt=0;
 var exciteFloor=0,exciteFloorUntil=0;
 var CD={goal:4000,kickoff:5000,half:5000,full:5000,end:5000,fulltime:5000,miss:1800,
         save:1800,corner:2500,penalty:4000,foul:1200,offside:2000,card:1500,sub:3000};
 function clamp(v,a,b){v=+v;if(!isFinite(v))v=a;return Math.max(a,Math.min(b,v))}
 /* settings scales are normalised to the shipped defaults (master .8, crowd .6, sfx 1)
    so default loudness is unchanged, while 0 is a true mute on each channel. */
 function settings(){
  var st=null;try{st=window.ST||null}catch(e){}
  var m=st&&st.master!=null?clamp(st.master,0,1):.8;
  var c=st&&st.crowd!=null?clamp(st.crowd,0,1):.6;
  var s=st&&st.sfx!=null?clamp(st.sfx,0,1):1;
  return{master:m,crowd:c,sfx:s,mScale:Math.min(1.25,m/.8),
         cScale:Math.min(1.7,c/.6),sScale:s};
 }
 function hidden(){try{return !!document.hidden}catch(e){return false}}
 function paused(){try{return !!window.__pause}catch(e){return false}}
 function ready(){return !!ac&&ac.state==='running'&&!hidden()}
 function applyLevels(){
  if(!ac||!master)return;var s=settings(),t=ac.currentTime;
  var duck=false;try{duck=!!window.__commDuck}catch(e){}
  try{master.gain.setTargetAtTime(baseVol*s.mScale*(duck?.72:1),t,.12)}catch(e){}
  try{if(sfxGain)sfxGain.gain.setTargetAtTime(s.sScale,t,.05)}catch(e){}
  try{if(crowdBus)crowdBus.gain.setTargetAtTime(s.cScale,t,.08)}catch(e){}
 }
 function init(){
  if(inited){if(ac&&ac.state==='suspended')ac.resume().catch(function(){});return ac}
  try{
   var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
   ac=new AC();
   master=ac.createGain();master.gain.value=baseVol*settings().mScale;
   var comp=null;
   try{comp=ac.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=6;comp.attack.value=.004;comp.release.value=.24}catch(e){}
   if(comp){master.connect(comp);comp.connect(ac.destination)}else master.connect(ac.destination);
   sfxGain=ac.createGain();sfxGain.gain.value=settings().sScale;sfxGain.connect(master);
   crowdBus=ac.createGain();crowdBus.gain.value=settings().cScale;crowdBus.connect(master);
   buildCrowd();inited=true;crowdTarget=-1;brightTarget=-1;applyLevels();
   if(ac.state==='suspended')ac.resume().catch(function(){});
  }catch(e){ac=null}
  return ac;
 }
 function noiseBuf(seed){
  var len=Math.floor(ac.sampleRate*3),buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0),last=seed||0;
  for(var i=0;i<len;i++){var w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.4}
  return buf;
 }
 function buildCrowd(){
  crowdGain=ac.createGain();crowdGain.gain.value=0;crowdGain.connect(crowdBus);
  crowdFilter=ac.createBiquadFilter();crowdFilter.type='bandpass';crowdFilter.frequency.value=540;crowdFilter.Q.value=.65;
  var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2100;
  crowdFilter.connect(lp);lp.connect(crowdGain);
  /* two decorrelated crowd beds panned left/right = stadium width */
  [[-0.55,470],[0.55,630]].forEach(function(cfg){
   var src=ac.createBufferSource();src.buffer=noiseBuf(cfg[0]);src.loop=true;
   src.playbackRate.value=cfg[0]<0?0.97:1.03;
   var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=cfg[1];bp.Q.value=.8;
   var out=bp;
   try{var pan=ac.createStereoPanner();pan.pan.value=cfg[0];bp.connect(pan);out=pan}catch(e){}
   src.connect(bp);out.connect(crowdFilter);src.start();
  });
  /* slow chant-like swell + filter breathing so the bed never sounds like static noise */
  var lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.07;lg.gain.value=.016;
  lfo.connect(lg);lg.connect(crowdGain.gain);lfo.start();
  var lfo2=ac.createOscillator(),lg2=ac.createGain();lfo2.frequency.value=.045;lg2.gain.value=70;
  lfo2.connect(lg2);lg2.connect(crowdFilter.frequency);lfo2.start();
 }
 /* setTargetAtTime (exponential approach) instead of cancel+ramp every poll: no zipper
    steps, and tiny poll-to-poll changes are skipped entirely. */
 function crowd(v,ramp,force){
  v=Math.max(0,Math.min(.4,v));
  if(Math.abs(v-crowdTarget)<.006)return;
  crowdTarget=v;
  if(!ac||!crowdGain)return;
  try{crowdGain.gain.setTargetAtTime(v,ac.currentTime,Math.max(.03,(ramp||.6)/3))}catch(e){}
 }
 function brighten(f,ramp){
  if(Math.abs(f-brightTarget)<25)return;brightTarget=f;
  if(!ac||!crowdFilter)return;
  try{crowdFilter.frequency.setTargetAtTime(f,ac.currentTime,Math.max(.05,(ramp||.6)/3))}catch(e){}
 }
 function whistle(dur,delay){
  if(!ready())return;dur=dur||.55;var t=ac.currentTime+(delay||0);
  var base=2050*(0.96+Math.random()*.08); /* slight pitch variety, never identical twice */
  var o=ac.createOscillator(),g=ac.createGain(),o2=ac.createOscillator(),g2=ac.createGain();
  o.type='sine';o.frequency.setValueAtTime(base,t);o.frequency.exponentialRampToValueAtTime(base*1.24,t+.12);
  /* referee-whistle trill: fast AM on the tone */
  var am=ac.createOscillator(),amg=ac.createGain();am.frequency.value=34+Math.random()*9;amg.gain.value=.05;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.14,t+.02);
  g.gain.setValueAtTime(.14,t+Math.max(.03,dur-.1));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  am.connect(amg);amg.connect(g.gain);
  o2.type='sine';o2.frequency.value=base*1.55;g2.gain.value=.28;
  o.connect(g);o2.connect(g2);g2.connect(g);g.connect(sfxGain);
  o.start(t);o2.start(t);am.start(t);o.stop(t+dur+.05);o2.stop(t+dur+.05);am.stop(t+dur+.05);
 }
 function horn(){
  if(!ready())return;var t=ac.currentTime;
  if(!hornBag.length)hornBag=[[370,466],[392,494],[349,440],[415,523]];
  var pair=hornBag.splice(Math.floor(Math.random()*hornBag.length),1)[0];
  pair.forEach(function(f,i){
   var o=ac.createOscillator(),g=ac.createGain(),fl=ac.createBiquadFilter();
   o.type='sawtooth';o.frequency.setValueAtTime(f*0.94,t);o.frequency.exponentialRampToValueAtTime(f,t+.09);
   fl.type='lowpass';fl.frequency.value=1500;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(i?.028:.04,t+.06);
   g.gain.setValueAtTime(i?.028:.04,t+.75);g.gain.exponentialRampToValueAtTime(.0001,t+1.25);
   o.connect(fl);fl.connect(g);g.connect(sfxGain);o.start(t);o.stop(t+1.3);
  });
 }
 function gasp(strength,groan){
  /* short crowd swell: rising bandpass = "oooh"; falling = groan on a conceded goal */
  if(!ready())return;
  var now=Date.now();if(now-lastGaspAt<650&&!groan)return;lastGaspAt=now;
  var t=ac.currentTime;
  var src=ac.createBufferSource();src.buffer=noiseBuf(.3);
  var bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.1;
  if(groan){bp.frequency.setValueAtTime(900,t);bp.frequency.exponentialRampToValueAtTime(420,t+.8)}
  else{bp.frequency.setValueAtTime(650,t);bp.frequency.exponentialRampToValueAtTime(1250,t+.35);
       bp.frequency.exponentialRampToValueAtTime(700,t+1.1)}
  var g=ac.createGain();var v=strength||.12;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.3);
  g.gain.exponentialRampToValueAtTime(.0001,t+(groan?1.5:1.25));
  src.connect(bp);bp.connect(g);g.connect(crowdBus);src.start(t);src.stop(t+1.6);
 }
 /* boot thump on a struck ball (shot / clearance), pitch falls like a real kick */
 function thump(strength){
  if(!ready())return;var t=ac.currentTime;
  var o=ac.createOscillator(),g=ac.createGain();
  o.type='sine';o.frequency.setValueAtTime(105,t);o.frequency.exponentialRampToValueAtTime(48,t+.14);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(strength||.16,t+.012);
  g.gain.exponentialRampToValueAtTime(.0001,t+.2);
  o.connect(g);g.connect(sfxGain);o.start(t);o.stop(t+.25);
 }
 /* grass swish for a slide tackle: noise sweeping down through a bandpass */
 function swish(){
  if(!ready())return;var t=ac.currentTime;
  var src=ac.createBufferSource();src.buffer=noiseBuf(-.2);
  var bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=.9;
  bp.frequency.setValueAtTime(2400,t);bp.frequency.exponentialRampToValueAtTime(700,t+.38);
  var g=ac.createGain();
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+.07);
  g.gain.exponentialRampToValueAtTime(.0001,t+.42);
  src.connect(bp);bp.connect(g);g.connect(sfxGain);src.start(t);src.stop(t+.5);
 }
 function cancelCheer(){cheerGen++;cheerTimers.forEach(function(id){clearTimeout(id)});cheerTimers=[]}
 function later(fn,ms){var gen=cheerGen;
  cheerTimers.push(setTimeout(function(){if(gen===cheerGen&&matchOn&&!hidden())fn()},ms))}
 function cheer(kind){
  /* kind: 'goal' (user scored / unknown) | 'relief' (user keeper saved) | 'groan' (conceded) */
  cancelCheer();
  if(kind==='groan'){
   cheerUntil=Date.now()+2400;
   crowd(.045,.25,true);brighten(430,.4);gasp(.14,true);
   later(function(){crowd(.07,1.6,true);brighten(540,1.6)},1800);
   return;
  }
  cheerUntil=Date.now()+(kind==='relief'?2000:3200);
  crowd(kind==='relief'?.22:.30,.18,true);brighten(kind==='relief'?950:1150,.25);
  if(kind!=='relief')horn();
  gasp(kind==='relief'?.08:.10);
  later(function(){crowd(.16,1.1,true);brighten(760,1.2)},1500);
  later(function(){crowd(.075,2.2,true);brighten(540,2.2)},3400);
 }
 function excite(v,holdMs){
  if(!ac||hidden()||paused()||Date.now()<cheerUntil)return;
  var now=Date.now();
  /* event bumps hold briefly so the next attack-following poll cannot cancel them */
  if(holdMs!==0&&v>exciteFloor){exciteFloor=v;exciteFloorUntil=now+(holdMs||900)}
  if(now<exciteFloorUntil)v=Math.max(v,exciteFloor);
  crowd(Math.max(.05,Math.min(.24,v)),.5);brighten(540+Math.min(1,v*4)*520,.5);
 }
 function getMatch(){
  try{if(typeof LM!=='undefined'&&LM)return LM}catch(e){}
  try{if(window.__M)return window.__M()}catch(e){}
  return null;
 }
 function pitchH(){try{return (typeof PH!=='undefined'&&PH>0)?PH:1000}catch(e){return 1000}}
 function pitchW(){try{return (typeof PW!=='undefined'&&PW>0)?PW:648}catch(e){return 648}}
 function userTeam(M){
  try{var c=M&&M.P&&M.P[M.ctrl];return c&&c.t!=null?c.t:0}catch(e){return 0}
 }
 /* who scored? goal() sets M.concede=1-team before COMM.emit('goal'); the mini-game
    shooter has no live match, so unknown = celebrate (it is always the user). */
 function goalKind(M){
  if(!M||M.state!=='goal'||M.concede==null)return 'goal';
  return M.concede===userTeam(M)?'groan':'goal';
 }
 function emitCaption(cat){
  try{if(window.COMM&&COMM.emit)COMM.emit(cat)}catch(e){}
 }
 /* ---- derived real events from ball/player state (index.html emits none of these) ---- */
 function detect(M,now){
  var B=M.ball,H=pitchH(),W=pitchW(),ut=userTeam(M);
  var own=B.own||null,spd=Math.hypot(B.vx||0,B.vy||0);
  /* slide tackles: rising edge of p.slide while lunging (0.46s window) */
  var cur=[];
  if(M.P)for(var i=0;i<M.P.length;i++){var p=M.P[i];
   if(p&&p.slide&&p.lunge>0.12){cur.push(p);
    if(sliding.indexOf(p)<0&&now-lastSlideAt>800){lastSlideAt=now;swish();
     if(Math.hypot(p.x-B.x,p.y-B.y)<90)excite(.13)}}}
  sliding=cur;
  /* struck ball: possession released at speed */
  if(prevOwn&&!own&&spd>195&&M.state==='play'){
   var team=prevOwn.t,dir=team===0?-1:1,goalY=team===0?0:H;
   var towardGoal=(B.vy||0)*dir>spd*.55,distGoal=Math.abs(B.y-goalY);
   /* extrapolate where the ball crosses the goal line: a shot converges on the mouth,
      a pass/cross usually does not */
   var tGoal=towardGoal&&B.vy?Math.abs((goalY-B.y)/B.vy):99;
   var xAtGoal=B.x+(B.vx||0)*tGoal;
   var isShot=!prevOwn.gk&&towardGoal&&distGoal<440&&Math.abs(xAtGoal-W/2)<W*.16;
   var depth=Math.abs(B.y-(team===0?H:0)); /* distance from the striker's own goal */
   var isClear=depth<H*.40&&towardGoal&&spd>225&&distGoal>H*.55;
   if(isShot&&now-lastShotSndAt>1600){
    lastShotSndAt=now;lastShot={team:team,at:now};
    thump(.15);gasp(team===ut?.11:.09);excite(.19);
   }else if(isClear&&now-lastClearAt>2200){
    lastClearAt=now;thump(.11);
    if(team===ut){excite(.12);
     if(depth<210&&now-lastClearCapAt>30000){lastClearCapAt=now;emitCaption('clearance')}}
    else excite(.09);
   }
  }
  /* final-third surge: possession enters the attacking third (hysteresis on exit) */
  var side=-1;
  if(own&&M.state==='play'){
   if(own.t===0&&B.y<H*.34)side=0;else if(own.t===1&&B.y>H*.66)side=1;
  }
  if(side>=0&&side!==attackSide){
   excite(side===ut?.17:.15);brighten(900,.5);
   if(side===ut&&now-lastAttackCapAt>35000){lastAttackCapAt=now;emitCaption('attack')}
  }
  if(side<0&&(B.y>H*.42&&B.y<H*.58))attackSide=-1;else if(side>=0)attackSide=side;
  prevOwn=own;prevBall={x:B.x,y:B.y};
 }
 /* attack-following excitement + commentary ducking + settings, polled */
 function poll(){
  if(!ac||!master)return;
  applyLevels();
  if(hidden()||paused()){crowd(paused()&&!hidden()?.02:0,.35,true);return}
  if(!matchOn||Date.now()<cheerUntil)return;
  try{
   var M=getMatch();if(!M||!M.ball)return;
   detect(M,Date.now());
   var H=pitchH(),y=Math.max(0,Math.min(H,M.ball.y||H/2));
   var prox=Math.max(0,1-Math.min(y,H-y)/(H*.34));       /* 1 at either goal mouth */
   var spd=Math.min(1,Math.hypot(M.ball.vx||0,M.ball.vy||0)/260);
   var own=M.ball.own&&M.P&&M.ball.own===M.P[M.ctrl];
   excite(.062+prox*prox*.115+spd*.028+(own&&prox>.45?.018:0),0);
  }catch(e){}
 }
 function onEvent(n){
  var now=Date.now();
  if(CD[n]&&lastEv[n]&&now-lastEv[n]<CD[n])return;   /* duplicate/spam guard */
  /* a card right after its foul is the same incident: caption upgrades, no second noise */
  if(n==='card'&&lastEv.foul&&now-lastEv.foul<900){lastEv[n]=now;return}
  lastEv[n]=now;
  if(n==='kickoff'){init();matchOn=true;cancelCheer();whistle(.55);crowd(.09,.9,true);brighten(620,.9)}
  else if(n==='half'){whistle(.4);whistle(.65,.5);crowd(.04,1.2,true);brighten(480,1.2)}
  else if(n==='goal'){init();matchOn=true;cheer(goalKind(getMatch()))}
  else if(n==='miss'){gasp(.13);excite(.17)}
  else if(n==='save'){
   /* user keeper saved an opponent shot = relief cheer; opponent keeper = groan-gasp */
   if(lastShot&&now-lastShot.at<6000&&lastShot.team!==userTeam(getMatch()||{}))cheer('relief');
   else{gasp(.13);excite(.17)}
  }
  else if(n==='corner'){excite(.145);gasp(.06)}
  else if(n==='penalty'){whistle(.45);excite(.16);gasp(.08)}
  else if(n==='foul'||n==='offside'){whistle(.35);excite(.085)}
  else if(n==='card'){gasp(.07);excite(.11)}
  else if(n==='sub'){excite(.09)}
  else if(n==='end'||n==='fulltime'||n==='full'){
   whistle(.35);whistle(.35,.45);whistle(.85,.9);
   matchOn=false;cancelCheer();crowd(0,2.8,true);brighten(480,2.4)}
 }
 function hookCommentary(){
  var C=window.COMM;if(!C||!C.emit||C.emit.__el6snd)return;
  var old=C.emit;
  C.emit=function(n,d){
   /* match sound is governed by master/crowd/sfx, not by the commentary toggle:
      turning captions off must not silence the whistle, and vice versa. */
   try{onEvent(n)}catch(e){}
   return old.apply(C,arguments);
  };
  C.emit.__el6snd=1;
 }
 function hookMatch(){
  var ov=document.getElementById('mo');if(!ov||!window.MutationObserver||ov.__el6snd)return;ov.__el6snd=1;
  var was=ov.classList.contains('show');matchOn=was;
  new MutationObserver(function(){
   var on=ov.classList.contains('show');
   if(on===was)return;was=on;matchOn=on;
   if(on){init();crowd(.07,1.4,true);brighten(560,1.4)}
   else{cancelCheer();crowd(0,1.6,true);brighten(480,1.6)}
  }).observe(ov,{attributes:true,attributeFilter:['class']});
 }
 /* unlock/resume audio on real taps (kept, not once: iOS can re-suspend on interrupt) */
 try{addEventListener('pointerdown',function(){init()},{passive:true})}catch(e){}
 try{document.addEventListener('visibilitychange',function(){
   if(!ac)return;
   if(document.hidden){cancelCheer();crowd(0,.3,true)}
   else if(matchOn)crowd(.07,1.1,true);
 })}catch(e){}
 window.__el6Sound={init:init,whistle:whistle,cheer:function(){cheer('goal')},excite:excite,gasp:gasp,
  event:onEvent,
  setVolume:function(v){baseVol=clamp(v,0,1);if(ac)applyLevels()},
  level:function(){return crowdGain?crowdGain.gain.value:0},
  state:function(){return ac?ac.state:'none'},
  debug:function(){var s=settings();return{state:ac?ac.state:'none',matchOn:matchOn,
   crowdTarget:crowdTarget,master:s.master,crowd:s.crowd,sfx:s.sfx}}};
 var tries=0;var t=setInterval(function(){hookCommentary();hookMatch();if(++tries>40)clearInterval(t)},500);
 setInterval(poll,160);
 hookCommentary();hookMatch();
})();
