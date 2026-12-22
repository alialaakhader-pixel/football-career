import assert from 'node:assert';
import {createRequire} from 'node:module';
const F=createRequire(import.meta.url)('../football-plus.js');
assert.equal(F.SHOTS.length,36);
assert.equal(new Set(F.SHOTS.map(s=>s.name)).size,36);
/* engine-like physics sim (BP constants from the game design) */
const G=127.5,DRAG=.0006,MAXV=330;
function sim(ball,secs=2.5){
 const B={...ball,cv:ball.cv?{...ball.cv}:null};const dt=1/240;let t=0,maxH=B.h||0;
 while(t<secs){
  if(B.h>0||B.vh>0){const v3=Math.hypot(B.vx,B.vy,B.vh),k=DRAG*v3;
   B.vx-=B.vx*k*dt;B.vy-=B.vy*k*dt;B.vh-=B.vh*k*dt;B.vh-=G*dt;}
  else{const sp=Math.hypot(B.vx,B.vy);
   if(sp>0){const dd=Math.min(sp,65*dt);B.vx-=B.vx/sp*dd;B.vy-=B.vy/sp*dd;}B.vh=0;}
  const v=Math.hypot(B.vx,B.vy,B.vh);
  if(v>MAXV){const s=MAXV/v;B.vx*=s;B.vy*=s;B.vh*=s;}
  if(B.cv&&B.cv.t>0){const r=F.rotate(B.vx,B.vy,B.cv.w*dt);
   B.vx=r.vx;B.vy=r.vy;B.cv.t-=dt;if(B.cv.t<=0)B.cv=null;}
  B.x+=B.vx*dt;B.y+=B.vy*dt;B.h+=B.vh*dt;t+=dt;
  if(B.h<=0){B.h=0;B.vh=B.vh<-8?-B.vh*.62:0;}
  maxH=Math.max(maxH,B.h);
  if(B.y<=0||B.y>=1000)break;
 }
 return{B,maxH,t};
}
/* every style, from 3 spots, aimed at goal centre-ish: must arrive sane */
let onTarget=0,total=0;
for(const s of F.SHOTS)for(const [x,y] of [[324,300],[180,420],[470,260]]){
 const gx=324+(x<324?22:-22),gy=-6,d=Math.hypot(gx-x,gy-y),sp=255;
 const ball={x,y,h:1.5,vx:(gx-x)/d*sp,vy:(gy-y)/d*sp,vh:20};
 assert.ok(F.applyShot(ball,s,{}),s.name+' applies');
 assert.ok(ball.vh>=2&&ball.vh<=88,s.name+' vh clamped '+ball.vh);
 assert.ok(Math.hypot(ball.vx,ball.vy)<=318.01,s.name+' speed cap');
 const{B,maxH}=sim(ball);total++;
 if(B.y<=2&&Math.abs(B.x-324)<70&&B.h<26)onTarget++;
 assert.ok(maxH<46,s.name+' apex sane '+maxH.toFixed(1));
}
console.log('on-target-ish',onTarget+'/'+total);
assert.ok(onTarget/total>=0.72,'most styles reach goal area');
/* curve actually bends, and ends near aim (pre-rotation compensation) */
{
 const mk=()=>({x:180,y:380,h:1.5,vx:38,vy:-252,vh:20});
 const straight=sim(mk()).B;
 const b=mk();F.applyShot(b,F.SHOTS[0],{});const curved=sim(b).B;
 assert.ok(Math.abs(curved.x-straight.x)>6,'curve bends path');
 assert.ok(Math.abs(curved.x-324)<95,'curved still near goal '+curved.x);
}
/* no double curve on native finesse */
{
 const b={x:300,y:350,h:1.5,vx:0,vy:-240,vh:20,cv:{w:1.2,t:.8}};
 F.applyShot(b,F.SHOTS[0],{});
 assert.equal(b.cv.w,1.2,'native curve untouched');
}
/* detection: passes/clearances/slow balls not treated as shots */
assert.equal(F.isUserShot({vx:0,vy:-260,recv:{}},{user:true,t:0}),false,'pass');
assert.equal(F.isUserShot({vx:0,vy:260},{user:true,t:0}),false,'clearance back');
assert.equal(F.isUserShot({vx:0,vy:-120},{user:true,t:0}),false,'slow');
assert.equal(F.isUserShot({vx:10,vy:-260},{user:true,t:0}),true,'real shot');
assert.equal(F.isUserShot({vx:10,vy:-260,own:{}},{user:true,t:0}),false,'owned');
/* roles */
assert.equal(F.rolePose({gk:true,x:324,y:30,vx:0,vy:0},
 {x:360,y:120,vx:60,vy:-220}).pose,'keeper-dive');
assert.equal(F.rolePose({role:'DF',x:0,y:0,vx:5,vy:0},
 {x:40,y:0,vx:0,vy:0,own:{t:1}}).pose,'jockey');
assert.equal(F.rolePose({x:0,y:0,vx:0,vy:0,cel:1},{x:9,y:9}).pose,'celebrate');
console.log('ALL PASS (football-plus v2)');
