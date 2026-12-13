/* commentary.js - Arabic commentary layer (event driven, lazy loaded, phone first)
   Public: window.COMM = {emit(event,opts), setEnabled(v), enabled(), ready(), debug()}
   Events: kickoff goal miss save foul offside corner half full
   Clips come from commentary/manifest.json; each event category is fetched only
   when that event first fires, then cached. Nothing is fetched on page load. */
(function(){
const MAN='commentary/manifest.json';
const PRI={goal:5,full:4,half:3,penalty:3,kickoff:2,corner:1,save:1,foul:1,offside:1,miss:1,card:1,sub:1};
const CATS=['kickoff','goal','miss','save','foul','offside','corner','half','full','penalty','card','sub'];
const LBL={goal:'هدف!',miss:'قريب جداً!',save:'تصدّى الحارس',foul:'خطأ',offside:'تسلل',corner:'ركلة ركنية',kickoff:'انطلاق المباراة',half:'نهاية الشوط الأول',full:'صافرة النهاية',penalty:'ركلة جزاء',card:'بطاقة',sub:'تبديل'};
const S={man:null,manErr:0,clips:{},busy:{},cur:null,curPri:0,lastAt:0,cap:null,capT:0,ready:false};
function on(){try{const v=localStorage.getItem('legend_comm');return v===null?true:v==='1'}catch(e){return true}}
function setOn(v){v=!!v;if(v===on()){if(!v)stop();return}try{localStorage.setItem('legend_comm',v?'1':'0')}catch(e){}if(!v)stop();else S.lastAt=0}
function duck(v){window.__commDuck=v?1:0}
function stop(){try{if(S.cur){S.cur.pause();S.cur=null}}catch(e){}S.curPri=0;duck(false);hideCap()}
function cap(){if(S.cap)return S.cap;const d=document.createElement('div');d.id='commcap';
 d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:172px;z-index:95;max-width:84vw;box-sizing:border-box;padding:10px 16px 13px;border-radius:12px;background:#000000c4;color:#fff;font:800 15px/1.75 system-ui,sans-serif;text-align:center;direction:rtl;white-space:normal;word-break:break-word;pointer-events:none;opacity:0;transition:opacity .18s;border:1px solid #ffffff22;box-shadow:0 6px 20px #0008';
 document.body.appendChild(d);S.cap=d;return d}
function showCap(t){if(!t)return;const d=cap();d.textContent=t;d.style.opacity='1';clearTimeout(S.capT);S.capT=setTimeout(hideCap,4200)}
function hideCap(){try{if(S.cap)S.cap.style.opacity='0'}catch(e){}}
function abs(base,f){try{if(/^https?:|^\//.test(f))return f;return (base||'commentary/')+f}catch(e){return f}}
function norm(j){
 const ev={};let base='commentary/';
 if(!j||typeof j!=='object')return {base,ev};
 if(typeof j.base==='string')base=j.base;
 const src=j.events&&typeof j.events==='object'?j.events:(Array.isArray(j)?null:j);
 if(Array.isArray(j)){j.forEach(x=>{if(!x)return;const e=String(x.event||x.e||'');if(!e)return;(ev[e]=ev[e]||[]).push({f:x.file||x.f||'',t:x.text||x.t||''})});return {base,ev}}
 if(src)Object.keys(src).forEach(k=>{const v=src[k];if(!Array.isArray(v))return;
  ev[k]=v.map(x=>typeof x==='string'?{f:x,t:''}:{f:(x&&(x.file||x.f))||'',t:(x&&(x.text||x.t))||''}).filter(x=>x.f)});
 return {base,ev}}
function loadMan(){
 if(S.man)return Promise.resolve(S.man);
 if(S.manP)return S.manP;
 S.manP=fetch(MAN,{cache:'force-cache'}).then(r=>{if(!r.ok)throw new Error('manifest '+r.status);return r.json()})
  .then(j=>{S.man=norm(j);S.ready=true;return S.man})
  .catch(e=>{S.manErr++;S.manP=null;throw e});
 return S.manP}
function loadCat(cat){
 if(S.clips[cat])return Promise.resolve(S.clips[cat]);
 if(S.busy[cat])return S.busy[cat];
 S.busy[cat]=loadMan().then(m=>{
  const list=(m.ev[cat]||[]).filter(x=>x&&x.f);
  if(!list.length){S.clips[cat]=[];return []}
  const made=list.map(x=>{const a=new Audio();a.preload='auto';a.src=abs(m.base,x.f);a.__t=x.t||'';return a});
  S.clips[cat]=made;return made}).catch(e=>{S.clips[cat]=[];return []});
 return S.busy[cat]}
function play(cat,list){
 if(!list||!list.length)return false;
 const a=list[Math.floor(Math.random()*list.length)];
 try{a.currentTime=0;a.volume=1;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){return false}
 S.cur=a;S.curPri=PRI[cat]||1;S.lastAt=Date.now();duck(true);showCap(a.__t||LBL[cat]||'');
 a.onended=()=>{if(S.cur===a){S.cur=null;S.curPri=0;duck(false);hideCap()}};
 a.onerror=()=>{if(S.cur===a){S.cur=null;S.curPri=0;duck(false);hideCap()}};
 return true}
function emit(cat,opt){
 try{
  if(!on())return false;
  if(CATS.indexOf(cat)<0)return false;
  const pri=PRI[cat]||1;
  if(S.cur&&pri<=(S.curPri||0))return false;
  if(S.cur&&pri>S.curPri)stop();
  if(!S.cur&&Date.now()-S.lastAt<1200&&cat!=='goal'&&cat!=='full')return false;
  const c=S.clips[cat];
  if(c&&c.length)return play(cat,c);
  loadCat(cat).then(list=>{if(!on())return;if(S.cur&&(PRI[cat]||1)<=(S.curPri||0))return;if(list&&list.length)play(cat,list)});
  return true;
 }catch(e){return false}}
window.COMM={emit:emit,setEnabled:setOn,enabled:on,ready:()=>S.ready,debug:()=>({man:!!S.man,err:S.manErr,cats:Object.keys(S.clips),cur:S.cur?S.cur.src:'',pri:S.curPri,duck:!!window.__commDuck,on:on()}),stop:stop,preload:loadCat};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
