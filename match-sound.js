/* EL6 match sound: procedural crowd ambience + referee whistle, layered over the existing
   commentary (commentary/*.ogg is untouched). No audio files, everything synthesised. */
(function(){
 if(window.__el6Snd)return;window.__el6Snd=1;
 var ac=null,master=null,crowdGain=null,inited=false;
 function init(){
  if(inited)return ac;
  try{
   var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
   ac=new AC();master=ac.createGain();master.gain.value=.55;master.connect(ac.destination);
   buildCrowd();inited=true;
   if(ac.state==='suspended')ac.resume().catch(function(){});
  }catch(e){}
  return ac;
 }
 function buildCrowd(){
  var len=Math.floor(ac.sampleRate*3),buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0),last=0;
  for(var i=0;i<len;i++){var w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.4}
  var src=ac.createBufferSource();src.buffer=buf;src.loop=true;
  var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=520;bp.Q.value=.7;
  var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1900;
  crowdGain=ac.createGain();crowdGain.gain.value=0;
  src.connect(bp);bp.connect(lp);lp.connect(crowdGain);crowdGain.connect(master);src.start();
  var lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.07;lg.gain.value=.022;
  lfo.connect(lg);lg.connect(crowdGain.gain);lfo.start();
 }
 function crowd(v,ramp){
  if(!ac||!crowdGain)return;var t=ac.currentTime;
  try{crowdGain.gain.cancelScheduledValues(t);crowdGain.gain.linearRampToValueAtTime(v,t+(ramp||.6))}catch(e){}
 }
 function whistle(){
  if(!ac)return;var t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();
  o.type='sine';o.frequency.setValueAtTime(2050,t);o.frequency.exponentialRampToValueAtTime(2550,t+.12);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.15,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.55);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+.6);
 }
 function cheer(){
  if(!ac)return;crowd(.24,.22);
  setTimeout(function(){crowd(.075,2.4)},1500);
 }
 function hookCommentary(){
  var C=window.COMM;if(!C||!C.emit||C.emit.__el6snd)return;
  var old=C.emit;
  C.emit=function(n,d){
   try{
    if(n==='kickoff'){init();whistle();crowd(.085,.9)}
    else if(n==='half'){whistle();crowd(.035,1.2)}
    else if(n==='goal'){cheer()}
    else if(n==='end'||n==='fulltime'){whistle();crowd(0,2.6)}
   }catch(e){}
   return old.apply(C,arguments);
  };
  C.emit.__el6snd=1;
 }
 function hookMatch(){
  var ov=document.getElementById('mo');if(!ov||!window.MutationObserver)return;
  var was=false;
  new MutationObserver(function(){
   var on=ov.classList.contains('show');
   if(on===was)return;was=on;
   if(on){init();crowd(.07,1.4)}else{crowd(0,1.6)}
  }).observe(ov,{attributes:true,attributeFilter:['class']});
 }
 window.__el6Sound={init:init,whistle:whistle,cheer:cheer,setVolume:function(v){init();if(master)master.gain.value=Math.max(0,Math.min(1,+v||0))},level:function(){return crowdGain?crowdGain.gain.value:0},state:function(){return ac?ac.state:'none'}};
 var tries=0;var t=setInterval(function(){hookCommentary();hookMatch();if(++tries>40)clearInterval(t)},500);
 hookCommentary();hookMatch();
})();
