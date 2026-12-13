/* EL6 match sound: procedural stereo crowd + referee whistle + goal horn, layered over the
   existing commentary (commentary/*.ogg is untouched). No audio files, everything synthesised.
   Crowd excitement follows the attack: it swells as the ball nears either goal, gasps on
   chances/saves, and erupts on goals. Ducks slightly under commentary. */
(function(){
 if(window.__el6Snd)return;window.__el6Snd=1;
 var ac=null,master=null,crowdGain=null,crowdFilter=null,inited=false;
 var baseVol=.55,cheerUntil=0,matchOn=false;
 function init(){
  if(inited){if(ac&&ac.state==='suspended')ac.resume().catch(function(){});return ac}
  try{
   var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
   ac=new AC();
   master=ac.createGain();master.gain.value=baseVol;
   var comp=null;
   try{comp=ac.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=6;comp.attack.value=.004;comp.release.value=.24}catch(e){}
   if(comp){master.connect(comp);comp.connect(ac.destination)}else master.connect(ac.destination);
   buildCrowd();inited=true;
   if(ac.state==='suspended')ac.resume().catch(function(){});
  }catch(e){}
  return ac;
 }
 function noiseBuf(seed){
  var len=Math.floor(ac.sampleRate*3),buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0),last=seed||0;
  for(var i=0;i<len;i++){var w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.4}
  return buf;
 }
 function buildCrowd(){
  crowdGain=ac.createGain();crowdGain.gain.value=0;crowdGain.connect(master);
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
 function crowd(v,ramp){
  if(!ac||!crowdGain)return;var t=ac.currentTime;
  try{crowdGain.gain.cancelScheduledValues(t);crowdGain.gain.setValueAtTime(crowdGain.gain.value,t);
      crowdGain.gain.linearRampToValueAtTime(Math.max(0,Math.min(.4,v)),t+(ramp||.6))}catch(e){}
 }
 function brighten(f,ramp){
  if(!ac||!crowdFilter)return;
  try{crowdFilter.frequency.cancelScheduledValues(ac.currentTime);
      crowdFilter.frequency.linearRampToValueAtTime(f,ac.currentTime+(ramp||.6))}catch(e){}
 }
 function whistle(dur,delay){
  if(!ac)return;dur=dur||.55;var t=ac.currentTime+(delay||0);
  var o=ac.createOscillator(),g=ac.createGain(),o2=ac.createOscillator(),g2=ac.createGain();
  o.type='sine';o.frequency.setValueAtTime(2050,t);o.frequency.exponentialRampToValueAtTime(2550,t+.12);
  /* referee-whistle trill: fast AM on the tone */
  var am=ac.createOscillator(),amg=ac.createGain();am.frequency.value=38;amg.gain.value=.05;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.14,t+.02);
  g.gain.setValueAtTime(.14,t+Math.max(.03,dur-.1));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  am.connect(amg);amg.connect(g.gain);
  o2.type='sine';o2.frequency.value=3180;g2.gain.value=.28;
  o.connect(g);o2.connect(g2);g2.connect(g);g.connect(master);
  o.start(t);o2.start(t);am.start(t);o.stop(t+dur+.05);o2.stop(t+dur+.05);am.stop(t+dur+.05);
 }
 function horn(){
  if(!ac)return;var t=ac.currentTime;
  [370,466].forEach(function(f,i){
   var o=ac.createOscillator(),g=ac.createGain(),fl=ac.createBiquadFilter();
   o.type='sawtooth';o.frequency.setValueAtTime(f*0.94,t);o.frequency.exponentialRampToValueAtTime(f,t+.09);
   fl.type='lowpass';fl.frequency.value=1500;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(i?.028:.04,t+.06);
   g.gain.setValueAtTime(i?.028:.04,t+.75);g.gain.exponentialRampToValueAtTime(.0001,t+1.25);
   o.connect(fl);fl.connect(g);g.connect(master);o.start(t);o.stop(t+1.3);
  });
 }
 function gasp(strength){
  /* short crowd swell with a rising bandpass = "oooh" on a chance/save */
  if(!ac)return;var t=ac.currentTime;
  var src=ac.createBufferSource();src.buffer=noiseBuf(.3);
  var bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.1;
  bp.frequency.setValueAtTime(650,t);bp.frequency.exponentialRampToValueAtTime(1250,t+.35);
  bp.frequency.exponentialRampToValueAtTime(700,t+1.1);
  var g=ac.createGain();var v=strength||.12;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.3);
  g.gain.exponentialRampToValueAtTime(.0001,t+1.25);
  src.connect(bp);bp.connect(g);g.connect(master);src.start(t);src.stop(t+1.35);
 }
 function cheer(){
  if(!ac)return;cheerUntil=Date.now()+3200;
  crowd(.30,.18);brighten(1150,.25);horn();gasp(.10);
  setTimeout(function(){crowd(.16,1.1);brighten(760,1.2)},1500);
  setTimeout(function(){if(matchOn)crowd(.075,2.2);brighten(540,2.2)},3400);
 }
 function excite(v){
  if(!ac||Date.now()<cheerUntil)return;
  crowd(Math.max(.05,Math.min(.24,v)),.5);brighten(540+Math.min(1,v*4)*520,.5);
 }
 /* attack-following excitement + commentary ducking */
 function poll(){
  if(!ac||!master)return;
  try{
   var duck=!!window.__commDuck;
   var target=baseVol*(duck?.72:1);
   if(Math.abs(master.gain.value-target)>.02)
     master.gain.linearRampToValueAtTime(target,ac.currentTime+.35);
  }catch(e){}
  if(!matchOn||Date.now()<cheerUntil)return;
  try{
   var M=(typeof LM!=='undefined')?LM:null;if(!M||!M.ball)return;
   var H=(typeof PH!=='undefined'&&PH>0)?PH:1000;
   var y=Math.max(0,Math.min(H,M.ball.y||H/2));
   var prox=Math.max(0,1-Math.min(y,H-y)/(H*.34));       /* 1 at either goal mouth */
   var spd=Math.min(1,Math.hypot(M.ball.vx||0,M.ball.vy||0)/26);
   var own=M.ball.own&&M.P&&M.ball.own===M.P[M.ctrl];
   excite(.062+prox*prox*.115+spd*.028+(own&&prox>.45?.018:0));
  }catch(e){}
 }
 function hookCommentary(){
  var C=window.COMM;if(!C||!C.emit||C.emit.__el6snd)return;
  var old=C.emit;
  C.emit=function(n,d){
   try{
    if(n==='kickoff'){init();matchOn=true;whistle(.55);crowd(.09,.9);brighten(620,.9)}
    else if(n==='half'){whistle(.4);whistle(.65,.5);crowd(.04,1.2);brighten(480,1.2)}
    else if(n==='goal'){init();cheer()}
    else if(n==='miss'||n==='save'){gasp(.13);excite(.17)}
    else if(n==='corner'){excite(.145);gasp(.06)}
    else if(n==='penalty'){whistle(.45);excite(.16);gasp(.08)}
    else if(n==='foul'||n==='offside'){whistle(.35);excite(.085)}
    else if(n==='card'){gasp(.07);excite(.11)}
    else if(n==='sub'){excite(.09)}
    else if(n==='end'||n==='fulltime'||n==='full'){whistle(.35);whistle(.35,.45);whistle(.85,.9);crowd(0,2.8);brighten(480,2.4)}
   }catch(e){}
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
   if(on){init();crowd(.07,1.4);brighten(560,1.4)}else{crowd(0,1.6);brighten(480,1.6)}
  }).observe(ov,{attributes:true,attributeFilter:['class']});
 }
 /* unlock audio on the first real tap so the kickoff whistle is never swallowed */
 try{addEventListener('pointerdown',function(){init()},{once:true,passive:true})}catch(e){}
 try{document.addEventListener('visibilitychange',function(){
   if(!ac)return;
   if(document.hidden)crowd(0,.3);
   else if(matchOn)crowd(.07,1.1);
 })}catch(e){}
 window.__el6Sound={init:init,whistle:whistle,cheer:cheer,excite:excite,gasp:gasp,
  setVolume:function(v){init();baseVol=Math.max(0,Math.min(1,+v||0));if(master)master.gain.value=baseVol},
  level:function(){return crowdGain?crowdGain.gain.value:0},
  state:function(){return ac?ac.state:'none'}};
 var tries=0;var t=setInterval(function(){hookCommentary();hookMatch();if(++tries>40)clearInterval(t)},500);
 setInterval(poll,380);
 hookCommentary();hookMatch();
})();
