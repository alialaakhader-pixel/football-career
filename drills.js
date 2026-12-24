/* Playable training drills on top of the match engine (real 3D rig, stadium, controls). */
(function(){
'use strict';
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const dst=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const GRADES=[[.9,'أسطوري','#ffd23a'],[.75,'ممتاز','#7dff9b'],[.55,'جيد','#7fd0ff'],[.35,'متوسط','#ffb15a'],[0,'ضعيف','#ff6b6b']];
const grade=r=>GRADES.find(g=>r>=g[0]);
const TITLES={shoot:'إنهاء الهجمات',set:'الركلات الثابتة',drib:'مراوغة الأقماع',pass:'دقة التمرير',phys:'السرعة وتغيير الاتجاه'};
const GOALS={shoot:'تحرك بالعصا واضغط تسديد. استهدف الزوايا الصفراء',set:'اضغط تسديد والمؤشر في الأخضر',drib:'مرّ من بوابات الأقماع بالترتيب وتجنب المدافعين',pass:'مرّر للزميل المضيء. وجّه العصا نحوه ثم اضغط تمرير',phys:'اجمع الدوائر الخضراء بأسرع وقت. استخدم الجري السريع'};
const SPOTS_ALL=[[324,150],[324,270],[200,130],[450,130],[120,215],[528,215],[324,350],[240,300]];
const SPOTS_BOX=[[324,140],[230,120],[418,120],[150,170],[498,170],[324,240],[260,200],[388,200]];
function lvOf(k){try{const b=(S.drillBest||{})[k];const r=b?b.ratio:0;return 1+(r>=.55?1:0)+(r>=.75?1:0)}catch(e){return 1}}
function weekly(){try{const key=(S.season||1)+'-'+(S.week||0),ks=['shoot','drib','pass','set','phys'];if(!S.weeklyCh||S.weeklyCh.key!==key){S.weeklyCh={key,k:ks[((S.season||1)*7+(S.week||0))%5],done:false}}return S.weeklyCh}catch(e){return null}}
function U(M){return M.P[M.cfg.userSlot]}
function place(M,x,y,fx,fy){const u=U(M),B=M.ball;u.x=x;u.y=y;u.vx=u.vy=0;u.fx=fx;u.fy=fy;B.own=u;B.last=u;B.prev=null;B.x=x+fx*13;B.y=y+fy*13;B.vx=B.vy=0;B.lob=0;M.ctrl=M.cfg.userSlot}
function park(p,x,y,show){p.park=true;p.hide=!show;p.x=x;p.y=y;p.vx=p.vy=0}
function say(M,t,big){M.fl=t;M.flT=big?2:1.3}
function resolve(M,pts,msg,ok){const d=M.d;if(d.phase!=='fly'&&d.phase!=='ready')return;d.score+=pts;if(ok)d.ok++;d.log.push([msg,pts]);d.phase='wait';d.wt=1.15;say(M,(pts>0?'+'+pts+' ':'')+msg,pts>=100)}
function finish(M){if(M.dEnd)return;M.dEnd=true;const d=M.d;const r=cl(d.score/d.max,0,1);M.drill={k:d.k,title:d.title,score:Math.round(d.score),max:d.max,ratio:r,ok:d.ok,n:d.n,N:d.N,log:d.log,time:M.t};say(M,'انتهى التمرين',true);M.dur=.0001;M.half=2;M.state='play';{const g=document.getElementById('drPw');g&&g.remove()}try{G3D.setProps([])}catch(e){}}
// ---------- drills
const D={};
D.shoot={N:8,per:9,max:8*160,setup(M){const d=M.d;d.spots=(d.box?SPOTS_BOX:SPOTS_ALL).slice();d.tg=(window.MatchCore&&MatchCore.cornerTargets)?MatchCore.cornerTargets(GX0,GX1):[{id:'t1',k:'tgt',x:GX0+6,y:2,h:.55,r:7,c:'#ffd23a'},{id:'t2',k:'tgt',x:GX1-6,y:2,h:2.75,r:7,c:'#ffd23a'}]},
 next(M){const d=M.d,s=d.spots[(d.n-1)%d.spots.length];place(M,s[0],s[1],0,-1);const g=M.gk1;g.park=false;g.hide=false;g.x=PW/2;g.y=34;g.vx=g.vy=0;g.gkDiveT=0;g.lunge=0;d.wall=null},
 goalAt(M){const r=(window.MatchCore&&MatchCore.drillGoalPoints)?MatchCore.drillGoalPoints(M.ball.x,M.ball.h||0,GX0,GX1):{pts:100,label:'هدف'};resolve(M,r.pts,r.label,true)}};
D.set={N:5,per:12,max:5*160,setup(M){const d=M.d;d.spots=[[200,300],[324,290],[448,300],[110,230],'pen'];d.tg=(window.MatchCore&&MatchCore.cornerTargets)?MatchCore.cornerTargets(GX0,GX1):[{id:'t1',k:'tgt',x:GX0+6,y:2,h:.55,r:7,c:'#ffd23a'},{id:'t2',k:'tgt',x:GX1-6,y:2,h:2.75,r:7,c:'#ffd23a'}]},
 next(M){const d=M.d,s=d.spots[(d.n-1)%d.spots.length],g=M.gk1;g.park=false;g.hide=false;g.x=PW/2;g.y=34;g.vx=g.vy=0;g.gkDiveT=0;g.lunge=0;
  if(s==='pen'){place(M,PW/2,150,0,-1);M.opp.slice(0,4).forEach(p=>park(p,-900,-900,false));d.wall=null;say(M,'ضربة جزاء',true);return}
  const bx=s[0],by=s[1],dx=PW/2-bx,dy=-by,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;place(M,bx-ux*13,by-uy*13,ux,uy);M.ball.x=bx;M.ball.y=by;
  d.wall=[bx+ux*92,by+uy*92];M.opp.slice(0,4).forEach((p,i)=>{const o=(i-1.5)*19;park(p,d.wall[0]-uy*o,d.wall[1]+ux*o,true);p.fx=-ux;p.fy=-uy})},
 goalAt:D.shoot.goalAt,
 shot(M,p){const d=M.d,B=M.ball,pw=d.pwv==null?.7:d.pwv,sp=Math.hypot(B.vx,B.vy)||600;
  if(pw>.92){setTimeout(()=>{if(M.d&&M.d.phase==='fly')resolve(M,0,'فوق العارضة! قوة زائدة')},350);B.lobTot=B.lob=3;return}
  if(!d.wall){if(pw<.4){B.vx*=.55;B.vy*=.55}return}
  const dw=Math.hypot(d.wall[0]-B.x,d.wall[1]-B.y);B.lobTot=B.lob=pw<.45?dw*.5/sp:(dw+45)/sp}};
D.drib={N:8,per:60,max:8*100+110,setup(M){const d=M.d;d.gates=[];d.cones=[];for(let i=0;i<8;i++){const cx=PW/2+(i%2?95:-95)*(i===0?.6:1),gy=790-i*76;d.gates.push({x:cx,y:gy,done:false});d.cones.push({x:cx-36,y:gy,hit:false},{x:cx+36,y:gy,hit:false})}
  d.timeLimit=55;d.g=0;d.py=880},
 next(M){const d=M.d;if(d.n===1){place(M,PW/2,880,0,-1);d.py=880;d.start=M.t;const df=M.opp.slice(0,2);df.forEach((p,i)=>{p.park=false;p.hide=false;p.x=PW/2+(i?70:-70);p.y=520-i*170;p.sp=82+((d.lv||1)-1)*24;p.str=38;p.at=null});d.df=df}}};
D.pass={N:10,per:9,max:10*140,setup(M){const d=M.d;d.mates=M.mine.slice(0,d.mt||3);d.last=-1},
 next(M){const d=M.d,B=M.ball;const ps=[[130,520],[324,420],[518,520],[324,560]];
  d.mates.forEach((m,i)=>{const b=ps[i];park(m,b[0]+rnd(-40,40),b[1]+rnd(-50,50),true);m.fx=0;m.fy=1});
  let t;do{t=Math.floor(Math.random()*d.mates.length)}while(t===d.last&&d.mates.length>1);d.last=t;d.target=d.mates[t];d.t0=M.t;
  place(M,PW/2+rnd(-60,60),780,0,-1);say(M,'مرّر للزميل المضيء',false)}};
D.phys={N:99,per:999,max:18*80,setup(M){const d=M.d;d.timeLimit=45;d.ring=null;d.rings=0},
 next(M){const d=M.d;if(d.n===1){place(M,PW/2,860,0,-1);d.start=M.t;D.phys.newRing(M)}},
 newRing(M){const d=M.d,u=U(M);let x,y,k=0;do{x=rnd(80,568);y=rnd(200,860);k++}while(Math.hypot(x-u.x,y-u.y)<300&&k<30);d.ring={x,y}}};
// ---------- hooks
const DRL=window.DRL={
 setup(M){const k=M.cfg.drill,def=D[k];if(!def)return;
  /* v18: الإعداد كان يُستدعى مرتين من index على نفس المباراة، والمرة
     الثانية تعيد تصنيف اللاعبين بعد تحويل الزملاء لـt=2 فتخفيهم من
     doPass (تمريرة مستحيلة) وتصفّر الانتظار. إعداد واحد لكل مباراة. */
  if(M._drillSetupDone)return;M._drillSetupDone=true;
  const u=U(M);
  M.dEnd=false;M.state='play';M.half=2;M.dur=9999;M.t=0;
  const mine=[],opp=[];M.P.forEach((p,i)=>{if(p.gk)return;if(p.t===0&&p!==u)mine.push(p);else if(p.t===1)opp.push(p)});
  M.gk0=M.P.find(p=>p.gk&&p.t===0);M.gk1=M.P.find(p=>p.gk&&p.t===1);M.mine=mine;M.opp=opp;M.hidden=[];
  const hide=p=>{if(!p)return;p.t=2;park(p,-900,-900,false);M.hidden.push(p)};
  hide(M.gk0);mine.forEach(p=>{p.t=2;park(p,-900,-900,false);M.hidden.push(p)});
  opp.forEach(p=>{park(p,-900,-900,false)});
  if(k!=='shoot'&&k!=='set'&&M.gk1){park(M.gk1,-900,-900,false);M.gk1.hide=true}else if(M.gk1){M.gk1.park=false;M.gk1.hide=false}
  // pass drill mates must be real team 0 players
  if(k==='pass'){const n=M.cfg.mates||3;for(let i=0;i<n;i++){const p=M.hidden.find(q=>q.i!==undefined&&!q.gk&&q.mate===undefined&&q!==M.gk0);if(!p)break;p.mate=1;p.t=0;p.hide=false;M.hidden.splice(M.hidden.indexOf(p),1);}M.mine=M.P.filter(p=>p.mate===1)}
  const fat=cl(window.__PTFATIGUE||0,0,100),f=1-fat/400;u.at=Object.assign({},M.cfg.attrs);['shoot','pass','drib'].forEach(a=>{u.at[a]=(u.at[a]||60)*f});
  M.stats={g:0,a:0,sh:0,pa:0,pc:0,tk:0,lost:0,touch:0};
  M.d=Object.assign({k,title:M.cfg.drillTitle+(M.cfg.lv>1?' • م'+M.cfg.lv:''),score:0,ok:0,n:0,N:def.N,max:def.max,log:[],phase:'wait',wt:1.2,box:M.cfg.box,mt:M.cfg.mates},{});
  const lv=M.cfg.lv||1;M.d.lv=lv;def.setup(M);if(k==='shoot'||k==='set'){M.gk1.str=62+(lv-1)*14;M.gk1.at=null}if(k==='drib'){M.d.timeLimit-=(lv-1)*5;(M.d.df||[]).forEach(p=>{p.sp=82+(lv-1)*24})}if(k==='pass'){D.pass.per=9-(lv-1)*1.5}M.dd=def;M.cfg.homeName=M.d.title;M.cfg.awayName='';
  /* v18: البداية كانت انتظار 2.2ث واللاعب عند y=700 والكاميرا منحازة
     للمرمى — ملعب فاضي في الكادر (لا لاعب لا مرمى) وعداد «محاولة 0/8»
     ثابت. الآن أول محاولة جاهزة من أول فريم في مكانها الحقيقي:
     اللاعب والحارس/الزملاء والمرمى في الكادر والعداد 1/N فورًا. */
  M.d.n=1;M.d.phase='ready';M.d.timer=0;M.d.wt=0;
  if(def.next)def.next(M);
  say(M,GOALS[k],true);M.flT=3.5;M.fatigueF=f},
 pre(M,dt){return false},
 post(M,dt){const d=M.d;if(!d||M.dEnd)return;const B=M.ball,u=U(M),k=d.k;
  const props=[];
  if(d.tg&&(k==='shoot'||k==='set'))d.tg.forEach(t=>props.push(t));
  if(d.wait!==undefined){}
  if(k==='set'){let g=document.getElementById('drPw');if(!g){g=document.createElement('div');g.id='drPw';g.style.cssText='position:fixed;left:50%;bottom:78px;transform:translateX(-50%);width:200px;height:14px;border-radius:8px;background:linear-gradient(90deg,#c0392b 0 40%,#e6b800 40% 55%,#2ecc71 55% 90%,#c0392b 90%);border:2px solid #fff;z-index:30;opacity:.95';g.innerHTML='<i style="position:absolute;top:-5px;width:6px;height:20px;background:#fff;border-radius:3px;box-shadow:0 0 6px #000"></i>';(document.getElementById('mo')||document.body).appendChild(g)}
   if(d.phase==='ready'||d.phase==='wait'){d.pwv=.5+.5*Math.sin(M.t*3.2-1.57)}g.firstChild.style.left=(d.pwv*100)+'%';g.style.display=d.phase==='fly'||d.phase==='ready'?'block':'none'}
  if(d.phase==='wait'){d.wt-=dt;if(d.wt<=0){if(k==='phys'){d.phase='ready';d.n=1;D.phys.next(M)}else if(k==='drib'){if(d.n===0){d.n=1;d.phase='ready';D.drib.next(M)}else d.phase='ready'}
   else{d.n++;if(d.n>d.N)return finish(M);d.phase='ready';d.timer=0;D[k].next(M)}}}
  else if(k==='shoot'||k==='set'){d.timer=(d.timer||0)+dt;
   if(d.phase==='ready'&&d.timer>D[k].per)resolve(M,0,'انتهى الوقت');
   else if(d.phase==='fly'){d.fly=(d.fly||0)+dt;
    if(B.prev&&B.prev===M.gk1&&B.pt>=d.shotAt-.01)resolve(M,(window.MatchCore&&MatchCore.drillOutcomePoints)?MatchCore.drillOutcomePoints('save'):0,'تصدى الحارس',false);
    else if(B.own&&B.own!==u)resolve(M,0,B.own.gk?'تصدى الحارس':'اعترضها الجدار');
    else if(!B.own&&Math.hypot(B.vx,B.vy)<30&&d.fly>1)resolve(M,0,'أخطأت');
    else if(d.fly>4)resolve(M,0,'أخطأت')}
   if(d.phase==='ready'||d.phase==='fly'){} }
  else if(k==='pass'){d.timer=(d.timer||0)+dt;
   if(d.phase==='ready'&&d.timer>D.pass.per)resolve(M,0,'انتهى الوقت');
   else if(d.phase==='fly'){d.fly=(d.fly||0)+dt;
    const m=d.mates.find(q=>!B.own&&dst(q,B)<24);
    if(m){B.own=m;B.last=m;B.x=m.x;B.y=m.y;B.vx=B.vy=0;if(m===d.target){const sp=Math.max(0,8-(M.t-d.t0));resolve(M,100+Math.round(sp*5),'تمريرة دقيقة',true)}else resolve(M,20,'زميل خاطئ')}
    else if(d.fly>3.2)resolve(M,0,'لم تصل')}
   if(d.target)props.push({id:'pt',k:'ring',x:d.target.x,y:d.target.y,r:26,c:'#7dff9b'})}
  else if(k==='drib'&&d.phase==='ready'){
   const T=d.timeLimit-(M.t-d.start);
   d.gates.forEach((g,i)=>{if(g.done)return;if(d.py>g.y&&u.y<=g.y){g.done=true;const inside=Math.abs(u.x-g.x)<=38;d.g++;if(inside){d.score+=100;d.ok++;d.log.push(['بوابة',100]);say(M,'+100 بوابة '+d.g+'/8')}else{d.log.push(['فاتتك البوابة',0]);say(M,'فاتتك البوابة')}}});
   d.cones.forEach(c=>{if(!c.hit&&dst(u,c)<13){c.hit=true;d.score-=15;d.log.push(['لمست قمعاً',-15]);say(M,'-15 لمست القمع')}});
   if(B.own&&B.own!==u){d.score-=20;d.log.push(['فقدت الكرة',-20]);say(M,'-20 فقدت الكرة');B.own=u;B.last=u;u.fx=0;u.fy=-1;d.df.forEach((p,i)=>{p.x=PW/2+(i?90:-90);p.y=Math.max(60,u.y-260-i*160);p.tcd=2.5})}
   if(!B.own&&dst(u,B)>70){B.x=u.x+u.fx*13;B.y=u.y+u.fy*13;B.vx=B.vy=0;B.own=u;B.last=u}
   d.py=u.y;
   const g=d.gates.find(q=>!q.done);if(g)props.push({id:'pg',k:'ring',x:g.x,y:g.y,r:34,c:'#7dff9b'});
   d.cones.forEach((c,i)=>props.push({id:'c'+i,k:'cone',x:c.x,y:c.y,c:c.hit?'#ff3b3b':'#ff8a1f'}));
   if(!g||T<=0){if(!g)d.score+=Math.max(0,Math.round(T*2));d.max=8*100+Math.round(d.timeLimit*.5)*2*0+110;finish(M)}}
  else if(k==='phys'&&d.phase==='ready'){
   const T=d.timeLimit-(M.t-d.start);
   if(d.ring&&dst(u,d.ring)<26){d.rings++;d.score+=80;d.ok++;d.log.push(['دائرة',80]);say(M,'+80 '+d.rings);D.phys.newRing(M)}
   if(d.ring)props.push({id:'pr',k:'ring',x:d.ring.x,y:d.ring.y,r:26,c:'#7dff9b'});
   if(T<=0)finish(M)}
  try{G3D.setProps(props)}catch(e){}},
 onGoal(M,team){const B=M.ball;if(team===0&&M.d&&M.d.phase==='fly'&&M.dd.goalAt)M.dd.goalAt(M);B.own=null;B.vx=B.vy=0;B.lob=0;B.x=clampX(B.x);B.y=team===0?70:PH-70},
 onOut(M){const B=M.ball,d=M.d;if(d&&d.phase==='fly')resolve(M,0,'خارج الملعب');B.x=cl(B.x,20,PW-20);B.y=cl(B.y,24,PH-24);B.vx=B.vy=0;B.lob=0;if(d&&d.k==='shoot'||d&&d.k==='set')B.own=null},
 onShot(M,p){const d=M.d;if(!d||p!==U(M)||d.phase!=='ready')return;d.phase='fly';d.fly=0;d.shotAt=M.t;if(M.dd.shot)M.dd.shot(M,p)},
 onPass(M,p){const d=M.d;if(!d||p!==U(M)||d.phase!=='ready'||d.k!=='pass')return;d.phase='fly';d.fly=0},
 hud(M){const d=M.d;if(!d)return '';const k=d.k;
  if(k==='drib'||k==='phys'){const T=Math.max(0,Math.ceil(d.timeLimit-(M.t-(d.start||M.t))));return d.title+' • '+(k==='drib'?'بوابات '+d.g+'/8':'دوائر '+d.rings)+' • ⏱ '+T+' • '+Math.round(d.score)}
  return d.title+' • محاولة '+Math.min(d.n,d.N)+'/'+d.N+' • ⭐ '+Math.round(d.score)}
};
function clampX(x){return cl(x,GX0+4,GX1-4)}
// ---------- entry: replaces the old 3D training runner when the match engine is available
const old=()=>window.G3DTraining;
function overlay(res,again,done){
 const g=grade(res.ratio),o=document.createElement('div');o.id='drRes';o.style.cssText='position:fixed;inset:0;z-index:10001;background:rgba(4,10,20,.88);display:flex;align-items:center;justify-content:center;direction:rtl;font-family:inherit;color:#fff';
 const rows=res.log.slice(-12).map(r=>`<div style="display:flex;justify-content:space-between;padding:2px 0;font-size:13px;opacity:.9"><span>${r[0]}</span><b style="color:${r[1]>0?'#7dff9b':r[1]<0?'#ff8a8a':'#999'}">${r[1]>0?'+':''}${r[1]}</b></div>`).join('');
 o.innerHTML=`<div style="width:min(92vw,420px);max-height:92vh;overflow:auto;background:linear-gradient(160deg,#10243a,#0a1422);border:1px solid #2c5a86;border-radius:18px;padding:16px;text-align:center"><div style="opacity:.7;font-size:13px">نتيجة التمرين</div><h2 style="margin:4px 0">${res.title}</h2><div style="font-size:42px;font-weight:900;color:${g[2]};margin:6px 0">${g[1]}</div><div style="font-size:15px">النقاط <b>${res.score}</b> من ${res.max} • نجاح ${res.ok}</div>${res.extra?`<div style="margin:8px 0;color:#ffd23a;font-size:13px">${res.extra}</div>`:''}<div style="background:#0b1626;border-radius:10px;padding:8px 12px;margin:10px 0;text-align:right">${rows||'<div style="opacity:.6">لا توجد محاولات</div>'}</div><div style="display:flex;gap:8px"><button id="drAg" style="flex:1;padding:12px;border-radius:12px;border:1px solid #3b6c9a;background:#13314d;color:#fff;font-weight:800">🔁 إعادة التمرين</button><button id="drOk" style="flex:1;padding:12px;border-radius:12px;border:0;background:#c6ff3d;color:#102000;font-weight:900">متابعة ▶</button></div></div>`;
 document.body.appendChild(o);o.querySelector('#drAg').onclick=()=>{o.remove();again()};o.querySelector('#drOk').onclick=()=>{o.remove();done()}}
function kindFor(k){
 if(k==='pos'){const p=(typeof S!=='undefined'&&S&&S.pos)||'ST';if(['ST','CF'].includes(p))return{k:'shoot',box:true,title:'إنهاء داخل المنطقة'};if(['W','LW','RW','LM','RM'].includes(p))return{k:'drib',title:'مراوغة الأجنحة'};return{k:'pass',title:'صناعة اللعب',mates:3}}
 if(k==='team')return{k:'pass',title:'اللعب الجماعي',mates:4};
 if(k==='pace')return{k:'phys',title:TITLES.phys};
 return{k:k,title:TITLES[k]}}
function run(k,cb){
 const m=kindFor(k);
 if(!D[m.k]||typeof startLive!=='function'||typeof S==='undefined'||!S||!S.clubs||(window.G3D&&G3D.failed)){const o=old();return o&&o.run0?o.run0(k,cb):cb(0,{score:0,actions:0,success:0,seconds:0})}
 let best=null;
 const go=()=>{const c=myClub();
  /* v16-cosmetic: training wears the selected club's real kit (name ->
     MatchCore kit table), locked so the wardrobe default green cannot
     overwrite it; homeName stays the drill title for the HUD. */
  const ki=(window.MatchCore&&MatchCore.kitInfoFor)?MatchCore.kitInfoFor(c.name,c.kit):{pri:c.kit,sec:'#ffffff',pat:0,shorts:'#16203a'};
  startLive({homeName:m.title,homeKit:ki.pri,homeKit2:ki.sec,homePat:ki.pat,homeShorts:ki.shorts,kitLocked:true,homeStr:c.str,awayName:'',awayKit:'#d52b3d',awayStr:50,dur:9999,diff:1,career:true,userSlot:SLOT[S.pos]!=null?SLOT[S.pos]:9,attrs:Object.assign({pace:60,shoot:60,pass:60,drib:60,def:60,phys:60},S.a),drill:m.k,lv:lvOf(m.k),drillTitle:m.title,box:m.box,mates:m.mates},r=>{
   const res=r.drill;if(!res){cb(.3,{score:0,actions:0,success:0,seconds:0});return}
   if(!best||res.score>best.score)best=res;
   let extra='';try{S.drillBest=S.drillBest||{};const pb=S.drillBest[m.k];const lv0=lvOf(m.k);if(!pb||res.ratio>pb.ratio)S.drillBest[m.k]={ratio:+res.ratio.toFixed(3),score:res.score};const lv1=lvOf(m.k);
    if(lv1>lv0)extra+='🔓 فتحت المستوى '+lv1+' لهذا التمرين';
    const wk=weekly();if(wk&&wk.k===m.k&&!wk.done&&res.ratio>=.7){wk.done=true;S.money=(S.money||0)+500;S.morale=Math.min(100,(S.morale||50)+4);extra+=(extra?'<br>':'')+'🏅 أنجزت تحدي الأسبوع! +$500 ومعنويات +4'}
    else if(wk&&wk.k===m.k&&!wk.done)extra+=(extra?'<br>':'')+'🏅 تحدي الأسبوع: حقق 70% أو أكثر في هذا التمرين'
    else if(wk&&!wk.done)extra+=(extra?'<br>':'')+'🏅 تحدي الأسبوع: '+(TITLES[wk.k]||wk.k);
    if(typeof save==='function')save()}catch(e){}
   res.extra=extra;
   try{G3D.setProps([])}catch(e){}
   const show=()=>overlay(res,go,()=>{const q=cl(best.ratio,0,1); /* v17: earned ratio only, no free floor */$('#nav')&&($('#nav').style.display='block');cb(q,{score:best.score,actions:best.N,success:best.ok,seconds:Math.round(best.time)})});
   // match overlay is removed by endLive's callback; wait a tick
   setTimeout(show,50)})};
 go()}

// weekly challenge banner on the career hub
function banner(){try{if(typeof S==='undefined'||!S||!S.clubs)return;const wk=weekly();if(!wk||document.getElementById('wkCh'))return;const tr=document.querySelector('#app [data-tr]'),trc=tr&&(tr.closest('.card')||tr.parentElement.parentElement),host=document.getElementById('ptOpen')||trc||document.querySelector('#app .card.hero');if(!host)return;const where=document.getElementById('ptOpen')?'afterend':trc?'beforebegin':'afterend';
 const b=(S.drillBest||{})[wk.k],pct=b?Math.round(b.ratio*100):0;const d=document.createElement('div');d.id='wkCh';d.className='card';d.style.cssText='border:1px solid #c9a227;background:linear-gradient(120deg,#2a2208,#14110a)';
 d.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><div class="mut">🏅 تحدي الأسبوع</div><b>${TITLES[wk.k]}</b><div class="mut" style="font-size:12px">${wk.done?'✅ أنجزته هذا الأسبوع':'حقق 70% للحصول على $500 ومعنويات +4 • أفضل نتيجة لك '+pct+'%'}</div></div><button class="btn" id="wkGo" style="width:auto;padding:10px 16px">${wk.done?'العب مجدداً':'ابدأ'}</button></div>`;
 host.insertAdjacentElement(where,d);d.querySelector('#wkGo').onclick=()=>run(wk.k,()=>{try{if(typeof save==='function')save();if(typeof render==='function')render()}catch(e){}})}catch(e){}}
function wrapHub(){if(wrapHub.on)return;wrapHub.on=1;const a=document.getElementById('app');if(!a)return;let busy=0;new MutationObserver(()=>{if(busy)return;busy=1;setTimeout(()=>{banner();busy=0},60)}).observe(a,{childList:true})}
// keep the old module reachable as a fallback and install ours
function install(){const o=window.G3DTraining;if(o&&!o.run0){window.G3DTraining={run:run,run0:o.run,drills:o.drills}}else if(!o){window.G3DTraining={run:run,run0:null}}}
setInterval(()=>{if(typeof LM==='undefined'||!LM){const g=document.getElementById('drPw');g&&g.remove()}},600);
install();window.addEventListener('load',()=>setTimeout(()=>{install();wrapHub()},50));wrapHub();
// training-3d.js is a module that assigns window.G3DTraining at load; re-install after it.
const iv=setInterval(()=>{const o=window.G3DTraining;if(o&&!o.run0){install();clearInterval(iv)}},100);setTimeout(()=>clearInterval(iv),8000);
})();
