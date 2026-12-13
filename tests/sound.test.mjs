// Sound/commentary checks (run: node tests/sound.test.mjs)
// Loads match-sound.js then commentary.js (index.html order) into a fake
// DOM/WebAudio/timer sandbox and drives real events + derived match state.
import fs from 'node:fs';
import vm from 'node:vm';
let fails = 0;
const ok = (name, cond, extra='') => { console.log((cond?'PASS':'FAIL'), name, extra); if(!cond) fails++; };
const msSrc = fs.readFileSync(new URL('../match-sound.js', import.meta.url), 'utf8');
const commSrc = fs.readFileSync(new URL('../commentary.js', import.meta.url), 'utf8');
const flush = async () => { for (let i=0;i<6;i++) await new Promise(r=>setImmediate(r)); };

function makeEnv(opts={}) {
  const env = { now: 1000000, gains: [], oscs: [], sources: [], fetches: 0,
                allowResume: opts.allowResume !== false, audios: [] };
  const param = v => ({ value: v||0,
    setValueAtTime(x){this.value=x}, linearRampToValueAtTime(x){this.value=x},
    exponentialRampToValueAtTime(x){this.value=x}, setTargetAtTime(x){this.value=x},
    cancelScheduledValues(){} });
  const node = extra => Object.assign({ connect(){}, start(){this.started=true}, stop(){} }, extra||{});
  class FakeAC {
    constructor(){ this.state = opts.acState || 'running'; this.currentTime = 0;
                   this.sampleRate = 8000; this.destination = {}; env.ac = this; }
    resume(){ if (env.allowResume) this.state = 'running';
              return env.allowResume ? Promise.resolve() : Promise.reject(new Error('autoplay')); }
    createGain(){ const g = node({ gain: param(1) }); env.gains.push(g); return g; }
    createOscillator(){ const o = node({ type:'sine', frequency: param(440) }); env.oscs.push(o); return o; }
    createBufferSource(){ const s = node({ buffer:null, loop:false, playbackRate: param(1) }); env.sources.push(s); return s; }
    createBiquadFilter(){ return node({ type:'', frequency: param(500), Q: param(1) }); }
    createStereoPanner(){ return node({ pan: param(0) }); }
    createDynamicsCompressor(){ return node({ threshold: param(0), ratio: param(1), attack: param(0), release: param(0) }); }
    createBuffer(ch, len){ return { getChannelData: () => new Float32Array(len) }; }
  }
  const el = () => ({ style:{}, children:[], textContent:'', id:'', offsetWidth:100,
    classList:{ _s:new Set(opts.moShow?['show']:[]),
      contains(c){return this._s.has(c)}, add(c){this._s.add(c)}, remove(c){this._s.delete(c)} },
    appendChild(c){ this.children.push(c); return c; } });
  const mo = el(); env.mo = mo;
  const listeners = {}, intervals = [], timers = [];
  let timerId = 0;
  const store = new Map(Object.entries(opts.storage || {}));
  const sandbox = {
    console, Math, JSON, Promise, Error,
    Date: class extends Date { static now(){ return env.now; } },
    document: { hidden:false, head: el(), body: el(),
      createElement: () => el(),
      getElementById: id => id === 'mo' ? mo : null,
      addEventListener: (t,f) => { (listeners[t] = listeners[t]||[]).push(f); } },
    localStorage: { getItem:k=>store.has(k)?store.get(k):null,
                    setItem:(k,v)=>store.set(k,String(v)) },
    addEventListener: (t,f) => { (listeners[t] = listeners[t]||[]).push(f); },
    MutationObserver: class { constructor(cb){ env.moCb = cb; } observe(){} },
    setInterval: (fn,ms) => { intervals.push({fn,ms}); return intervals.length; },
    clearInterval: () => {},
    setTimeout: (fn,ms) => { const id = ++timerId; timers.push({id,fn,due:env.now+(ms||0)}); return id; },
    clearTimeout: id => { const i = timers.findIndex(t=>t.id===id); if (i>=0) timers.splice(i,1); },
    fetch: opts.fetch || (async () => { env.fetches++; return { ok:false, status:404, json:async()=>({}) }; }),
    Audio: class { constructor(){ this.volume=1; this.played=0; env.audios.push(this); }
                   play(){ this.played++; return Promise.resolve(); } pause(){} },
    PH: 1000, PW: 648,
  };
  if (opts.noAC !== true) { sandbox.AudioContext = FakeAC; }
  if (opts.ST) sandbox.ST = opts.ST;
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  env.sandbox = sandbox;
  env.load = () => { vm.runInContext(msSrc, sandbox); vm.runInContext(commSrc, sandbox); env.tick(500); };
  env.tick = ms => intervals.filter(i=>i.ms===ms).forEach(i=>i.fn());
  env.poll = () => env.tick(160);
  env.advance = ms => { env.now += ms;
    for (;;) { const due = timers.filter(t=>t.due<=env.now).sort((a,b)=>a.due-b.due)[0];
               if (!due) break; timers.splice(timers.indexOf(due),1); due.fn(); } };
  env.fire = t => (listeners[t]||[]).forEach(f=>f());
  env.caption = () => sandbox.document.body.children.find(c=>c.id==='commcap');
  env.capText = () => { const c = env.caption(); if (!c) return '';
    /* caption is a lower-third (chip + text spans via innerHTML); the fake
       DOM does not derive textContent from innerHTML, so strip tags here */
    return c.textContent || String(c.innerHTML || '').replace(/<[^>]*>/g, ' '); };
  env.horns = () => env.oscs.filter(o=>o.type==='sawtooth').length;
  env.whistles = () => env.oscs.filter(o=>o.type==='sine'&&o.frequency.value>1000).length;
  env.thumps = () => env.oscs.filter(o=>o.type==='sine'&&o.frequency.value>40&&o.frequency.value<200).length;
  return env;
}
const player = (t,x,y,extra={}) => Object.assign({t,x,y,vx:0,vy:0,slide:0,lunge:0,gk:false},extra);
function match(ball, P, extra={}) {
  return Object.assign({ ball, P: P||[player(0,324,700),player(1,324,300)], ctrl:0,
                         state:'play', sc:[0,0], t:100, dur:600, concede:null }, extra);
}

// ---------- interfaces preserved ----------
{
  const e = makeEnv({ moShow:true }); e.load();
  ok('COMM interface', ['emit','setEnabled','enabled','ready','debug','stop','preload','line']
     .every(k=>typeof e.sandbox.COMM[k]==='function'));
  ok('__el6Sound interface', ['init','whistle','cheer','excite','gasp','setVolume','level','state']
     .every(k=>typeof e.sandbox.__el6Sound[k]==='function'));
}

// ---------- no AudioContext: no errors, caption still works ----------
{
  const e = makeEnv({ noAC:true, moShow:true }); e.load();
  let threw = false;
  try { e.sandbox.COMM.emit('goal'); e.sandbox.COMM.emit('kickoff');
        e.sandbox.__el6Sound.whistle(); e.sandbox.__el6Sound.cheer(); e.poll(); }
  catch (err) { threw = true; }
  ok('no AudioContext: no throw', !threw);
  ok('no AudioContext: state none + caption shown',
     e.sandbox.__el6Sound.state()==='none' && e.capText().length>0, e.capText());
}

// ---------- settings: master/crowd/sfx mute honoured, defaults unchanged ----------
{
  const ST = { master:0, crowd:0, sfx:0, comm:1 };
  const e = makeEnv({ moShow:true, ST }); e.load();
  e.fire('pointerdown'); e.poll();
  const [master, sfx, crowdBus] = e.gains;
  ok('master=0 silences master gain', master.gain.value===0, String(master.gain.value));
  ok('sfx=0 silences sfx gain', sfx.gain.value===0);
  ok('crowd=0 silences crowd bus', crowdBus.gain.value===0);
  ST.master=.8; ST.crowd=.6; ST.sfx=1; e.poll();
  ok('defaults restore tuned levels (master .55, crowd bus 1, sfx 1)',
     Math.abs(master.gain.value-.55)<.01 && Math.abs(crowdBus.gain.value-1)<.01 && sfx.gain.value===1,
     [master.gain.value, crowdBus.gain.value, sfx.gain.value].join(','));
  ST.master=.4; e.poll();
  ok('master slider scales live', Math.abs(master.gain.value-.275)<.01, String(master.gain.value));
}

// ---------- suspended context: one-shots dropped, not queued stale ----------
{
  const e = makeEnv({ moShow:true, acState:'suspended', allowResume:false }); e.load();
  e.sandbox.LM = match({x:324,y:20,vx:0,vy:0,own:null}, null, {state:'goal', concede:1, sc:[1,0]});
  e.sandbox.COMM.emit('goal');
  ok('suspended: goal horn dropped', e.horns()===0);
  e.sandbox.COMM.emit('kickoff');
  ok('suspended: kickoff whistle dropped', e.whistles()===0);
  e.allowResume = true; e.fire('pointerdown');
  ok('tap resumes context', e.sandbox.__el6Sound.state()==='running');
  e.advance(6000); e.sandbox.COMM.emit('kickoff');
  ok('after resume whistle plays', e.whistles()>0);
}

// ---------- user goal: horn + score caption; duplicate deduped ----------
{
  const e = makeEnv({ moShow:true, ST:{master:.8,crowd:.6,sfx:1,comm:1} }); e.load();
  e.fire('pointerdown');
  const scorer = player(0,324,60); scorer.nm = 'نجم الفريق';
  e.sandbox.LM = match({x:324,y:10,vx:0,vy:0,own:null,last:scorer}, [scorer,player(1,324,300)],
                       {state:'goal', concede:1, sc:[2,1], t:500, dur:600});
  e.sandbox.COMM.emit('goal');
  ok('user goal: horn plays', e.horns()>=2);
  ok('user goal: caption has scorer + score',
     e.capText().includes('نجم الفريق') && e.capText().includes('2 - 1'), e.capText());
  const h = e.horns(), txt = e.capText();
  e.advance(300); e.sandbox.COMM.emit('goal');
  ok('duplicate goal deduped (no 2nd horn/caption)', e.horns()===h && e.capText()===txt);
}

// ---------- conceded goal: groan, no horn, sympathetic line ----------
{
  const e = makeEnv({ moShow:true, ST:{master:.8,crowd:.6,sfx:1,comm:1} }); e.load();
  e.fire('pointerdown');
  e.sandbox.LM = match({x:324,y:990,vx:0,vy:0,own:null,last:player(1,324,940)}, null,
                       {state:'goal', concede:0, sc:[0,1]});
  e.sandbox.COMM.emit('goal');
  ok('conceded goal: no horn', e.horns()===0);
  ok('conceded goal: crowd dips', e.sandbox.__el6Sound.debug().crowdTarget<=.05,
     String(e.sandbox.__el6Sound.debug().crowdTarget));
  ok('conceded goal: non-celebratory caption', !e.capText().includes('جوووول'), e.capText());
}

// ---------- foul -> card: caption upgrades, single whistle ----------
{
  const e = makeEnv({ moShow:true, ST:{master:.8,crowd:.6,sfx:1,comm:1} }); e.load();
  e.fire('pointerdown');
  e.sandbox.COMM.emit('foul');
  const foulTxt = e.capText(), w = e.whistles();
  e.advance(150); e.sandbox.COMM.emit('card');
  ok('card caption upgrades foul', e.capText()!==foulTxt && e.sandbox.COMM.debug().capCat==='card', e.capText());
  ok('card adds no second whistle', e.whistles()===w);
  e.advance(1000); const t2 = e.capText();
  e.sandbox.COMM.emit('foul');
  ok('foul cooldown blocks machine-gun captions', e.capText()===t2);
}

// ---------- commentary toggle vs match sound are independent ----------
{
  const e = makeEnv({ moShow:true, ST:{master:.8,crowd:.6,sfx:1,comm:0},
                      storage:{legend_comm:'1'} }); e.load();
  e.fire('pointerdown');
  e.sandbox.COMM.emit('foul');
  ok('ST.comm=0 blocks caption despite stale legend_comm=1', e.capText()==='');
  ok('ST.comm=0 still whistles (sfx setting governs)', e.whistles()>0);
  e.sandbox.ST.comm = 1; e.advance(8000);
  e.sandbox.COMM.emit('foul');
  ok('ST.comm=1 restores caption', e.capText().length>0, e.capText());
}

// ---------- missing manifest fetched once, not per category ----------
{
  const e = makeEnv({ moShow:true, ST:{master:.8,crowd:.6,sfx:1,comm:1} }); e.load();
  e.sandbox.COMM.emit('corner'); await flush();
  e.advance(10000); e.sandbox.COMM.emit('sub'); await flush();
  e.advance(10000); e.sandbox.COMM.emit('offside'); await flush();
  ok('manifest 404 remembered (1 fetch for 3 categories)', e.fetches===1, 'fetches='+e.fetches);
}

// ---------- line variety: no immediate repeats across reshuffles ----------
{
  const e = makeEnv({}); e.load();
  let prev = '', repeat = false;
  for (let i=0;i<40;i++){ const l = e.sandbox.COMM.line('goal'); if (l===prev) repeat = true; prev = l; }
  ok('goal lines never repeat back-to-back (40 draws)', !repeat);
  prev = ''; repeat = false;
  for (let i=0;i<20;i++){ const l = e.sandbox.COMM.line('penalty'); if (l===prev) repeat = true; prev = l; }
  ok('penalty lines never repeat back-to-back (20 draws)', !repeat);
}

// ---------- derived events: slide / clearance / shot / attack ----------
{
  const e = makeEnv({ moShow:true, ST:{master:.8,crowd:.6,sfx:1,comm:1} }); e.load();
  e.fire('pointerdown');
  const me = player(0,324,700), opp = player(1,340,660);
  e.sandbox.LM = match({x:330,y:680,vx:0,vy:0,own:opp}, [me,opp]);
  e.poll();
  const srcBefore = e.sources.length;
  me.slide = 1; me.lunge = .4; e.poll();
  ok('slide tackle: grass swish from real p.slide state', e.sources.length>srcBefore);
  me.slide = 0; me.lunge = 0;

  // clearance: user defender hoofs it from deep (depth 150) at speed
  e.advance(5000);
  e.sandbox.LM = match({x:200,y:850,vx:0,vy:0,own:me}, [me,opp]);
  e.poll();
  e.sandbox.LM.ball = {x:200,y:840,vx:60,vy:-265,own:null,last:me};
  const th = e.thumps(); e.poll();
  ok('clearance: boot thump', e.thumps()>th);
  ok('danger clearance: caption', e.sandbox.COMM.debug().capCat==='clearance', e.capText());

  // user shot toward goal mouth -> anticipatory gasp; save is a groan-gasp, not relief
  e.advance(6000);
  e.sandbox.LM = match({x:324,y:300,vx:0,vy:0,own:me}, [me,opp]);
  e.poll();
  e.sandbox.LM.ball = {x:324,y:290,vx:10,vy:-285,own:null,last:me};
  const th2 = e.thumps(); e.poll();
  ok('shot: thump + crowd excite', e.thumps()>th2 && e.sandbox.__el6Sound.debug().crowdTarget>=.15,
     String(e.sandbox.__el6Sound.debug().crowdTarget));
  e.advance(400); e.sandbox.COMM.emit('save');
  ok('opponent keeper save: no relief cheer', e.sandbox.__el6Sound.debug().crowdTarget<.22);

  // opponent shot -> user keeper save = relief cheer
  e.advance(6000);
  e.sandbox.LM = match({x:324,y:700,vx:0,vy:0,own:opp}, [me,opp]);
  e.poll();
  e.sandbox.LM.ball = {x:324,y:710,vx:-8,vy:285,own:null,last:opp};
  e.poll(); e.advance(400); e.sandbox.COMM.emit('save');
  ok('user keeper save: relief cheer', e.sandbox.__el6Sound.debug().crowdTarget>=.22,
     String(e.sandbox.__el6Sound.debug().crowdTarget));
}
{
  const e = makeEnv({ moShow:true, ST:{master:.8,crowd:.6,sfx:1,comm:1} }); e.load();
  e.fire('pointerdown');
  const me = player(0,324,300), opp = player(1,324,200);
  e.sandbox.LM = match({x:324,y:300,vx:0,vy:-40,own:me}, [me,opp]);
  e.poll();
  ok('final-third surge: attack caption', e.sandbox.COMM.debug().capCat==='attack', e.capText());
  const txt = e.capText();
  e.sandbox.LM.ball = {x:324,y:500,vx:0,vy:0,own:me}; e.poll();      // back to middle: reset
  e.advance(5000);
  e.sandbox.LM.ball = {x:324,y:300,vx:0,vy:-40,own:me}; e.poll();    // surge again, too soon
  ok('attack caption throttled (35s)', e.capText()===txt);
}

// ---------- event excite floor survives ambient poll ----------
{
  const e = makeEnv({ moShow:true, ST:{master:.8,crowd:.6,sfx:1,comm:1} }); e.load();
  e.fire('pointerdown');
  e.sandbox.LM = match({x:324,y:500,vx:0,vy:0,own:null});
  e.sandbox.COMM.emit('corner');
  e.poll();
  ok('corner excite not cancelled by next poll',
     e.sandbox.__el6Sound.debug().crowdTarget>=.14,
     String(e.sandbox.__el6Sound.debug().crowdTarget));
}

// ---------- cheer timers cancelled by full-time / hidden tab ----------
{
  const e = makeEnv({ moShow:true, ST:{master:.8,crowd:.6,sfx:1,comm:1} }); e.load();
  e.fire('pointerdown');
  e.sandbox.LM = match({x:324,y:10,vx:0,vy:0,own:null}, null, {state:'goal', concede:1, sc:[1,0]});
  e.sandbox.COMM.emit('goal');
  e.advance(200); e.sandbox.COMM.emit('full');
  e.advance(6000);
  ok('full-time cancels cheer timers (crowd stays 0)',
     e.sandbox.__el6Sound.debug().crowdTarget===0 && !e.sandbox.__el6Sound.debug().matchOn);
}
{
  const e = makeEnv({ moShow:true, ST:{master:.8,crowd:.6,sfx:1,comm:1} }); e.load();
  e.fire('pointerdown');
  e.sandbox.LM = match({x:324,y:500,vx:0,vy:0,own:null});
  e.poll();
  e.sandbox.document.hidden = true; e.fire('visibilitychange'); e.poll();
  ok('hidden tab: crowd silenced and poll does not revive it',
     e.sandbox.__el6Sound.debug().crowdTarget===0);
  e.sandbox.document.hidden = false; e.fire('visibilitychange');
  ok('visible again: crowd returns during match',
     e.sandbox.__el6Sound.debug().crowdTarget>0);
}

// ---------- voice clips obey master volume + duck safety ----------
{
  const fetchOk = async () => ({ ok:true, status:200,
    json: async () => ({ events:{ goal:['g1.ogg','g2.ogg'] } }) });
  const e = makeEnv({ moShow:true, ST:{master:0,crowd:.6,sfx:1,comm:1}, fetch:fetchOk }); e.load();
  await e.sandbox.COMM.preload('goal'); await flush();
  e.sandbox.COMM.emit('goal'); await flush();
  ok('master=0: clip not played, caption still shown, no duck',
     e.audios.every(a=>a.played===0) && e.capText().length>0 && !e.sandbox.__commDuck);
  const e2 = makeEnv({ moShow:true, ST:{master:.8,crowd:.6,sfx:1,comm:1}, fetch:fetchOk }); e2.load();
  await e2.sandbox.COMM.preload('goal'); await flush();
  e2.sandbox.COMM.emit('goal'); await flush();
  const played = e2.audios.find(a=>a.played>0);
  ok('clip plays at master volume and ducks crowd',
     !!played && Math.abs(played.volume-.8)<.01 && !!e2.sandbox.__commDuck);
  if (played && played.onended) played.onended();
  ok('clip end unducks', !e2.sandbox.__commDuck);
}

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
