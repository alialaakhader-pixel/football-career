import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';
const PW=760,PH=1140,SC=.111;/* v8: pitch-size setting removed, one true scale */
const G={ready:false,failed:false};window.G3D=G;
let hemi,sun,pitchMesh,composer,bloom,crowdTex=[],QL=1,fpsA=60,fpsN=0,renderer,scene,cam,gltf,baseMap,texCache={},pl=[],ballM,ballShadow,markerM,camPos=new THREE.Vector3(32,30,70),camLook=new THREE.Vector3(32,0,50),clock=new THREE.Clock(),rendered=false,curKey='';
const cvs=document.getElementById('m3');
function kitTex(hex,av){
 const key=hex+(av?JSON.stringify([av.skin,av.hair,av.style]):'');
 if(texCache[key])return texCache[key];
 const img=baseMap.image,w=img.width,h=img.height;const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,0,0);
 const id=x.getImageData(0,0,w,h),d=id.data;
 const tc=new THREE.Color(hex);const th={};tc.getHSL(th);
 const hx=h=>{const n=parseInt(h.slice(1),16);return[n>>16,(n>>8)&255,n&255]};const sk=av?hx(av.skin):0,hr=av?hx(av.hair):0;
 for(let i=0;i<d.length;i+=4){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);
  if(b===mx&&b-Math.max(r,g)>.12&&mx-mn>.25){ // blue-ish kit pixel
   const l=(mx+mn)/2,s=mx-mn;
   const col=new THREE.Color().setHSL(th.h,Math.min(1,th.s*(.6+s*.5)),Math.min(.95,Math.max(.05,th.l*(.55+l*.9))));
   d[i]=col.r*255;d[i+1]=col.g*255;d[i+2]=col.b*255;continue}
  if(av){const R=d[i],Gg=d[i+1],Bb=d[i+2];
   const ds=Math.hypot(R-240,Gg-176,Bb-140),dh=Math.hypot(R-107,Gg-70,Bb-41);
   if(ds<46){const f=(R*.3+Gg*.59+Bb*.11)/(240*.3+176*.59+140*.11);d[i]=Math.min(255,sk[0]*f);d[i+1]=Math.min(255,sk[1]*f);d[i+2]=Math.min(255,sk[2]*f)}
   else if(dh<38&&R>Bb+25){const f=(R*.3+Gg*.59+Bb*.11)/(107*.3+70*.59+41*.11);const t=av.style===2?sk:hr;d[i]=Math.min(255,t[0]*f);d[i+1]=Math.min(255,t[1]*f);d[i+2]=Math.min(255,t[2]*f)}}}
 x.putImageData(id,0,0);
 const t=new THREE.CanvasTexture(c);t.flipY=baseMap.flipY;t.colorSpace=baseMap.colorSpace;t.anisotropy=2;
 texCache[key]=t;return t}
function makeQ(hex,av,num){
 const o=SU.clone(G.qg.scene);
 const kit=new THREE.Color(hex),dark=kit.clone().multiplyScalar(.55);
 const SKN=['#f1c8a5','#d9a07a','#b9794f','#8a5a3a','#5e3b25'],HRS=['#1a1210','#2c1e14','#5a3a1e','#c9a24a','#8a2f1a'];const kN=(G._n=(G._n||0)+1);const skin=av?av.skin:SKN[(kN*7+(kN>>2))%5],hair=av?av.hair:HRS[(kN*3+(kN>>1))%5];
 const qStyle=(av&&av.style!=null)?Math.max(0,Math.min(6,Math.round(av.style))):HAIR_SEQ[kN%HAIR_SEQ.length];
 o.traverse(n=>{if(n.isMesh){n.frustumCulled=false;n.castShadow=QL>=1;if([2,4,9].includes(qStyle)&&(Array.isArray(n.material)?n.material:[n.material]).some(m=>m.name==='Hair'))n.visible=false;n.material=(Array.isArray(n.material)?n.material:[n.material]).map(m=>{m=m.clone();
   if(m.name==='Shirt'){m.color.copy(kit);const KP=window.__KP;if(KP&&KP.pat>0&&normHex(KP.hex)===hex){const sec=new THREE.Color(KP.sec);const pt=KP.pat;m.onBeforeCompile=sh=>{sh.uniforms.kS={value:sec};sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLP=position;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLP;uniform vec3 kS;').replace('#include <color_fragment>','#include <color_fragment>\nfloat kk='+(pt===1?'step(.5,fract(vLP.x*4.2))':pt===2?'step(.5,fract(vLP.y*5.0))':'step(0.0,vLP.x+vLP.y*0.5-0.1)*step(vLP.x+vLP.y*0.5-0.1,0.14)')+';diffuseColor.rgb=mix(diffuseColor.rgb,kS,kk);')}}}else if(false){}else if(m.name==='Pants'){const L=kit.r*.3+kit.g*.59+kit.b*.11;m.color.set(L>.4?'#16203a':'#f4f4f4')}else if(m.name==='Belt')m.color.copy(dark);else if(m.name==='Skin')m.color.set(skin);else if(m.name==='Hair')m.color.set(hair);
   m.roughness=m.name==='Skin'?.55:.85;m.metalness=0;return m});if(n.material.length===1)n.material=n.material[0]}});
 const bb=new THREE.Box3().setFromObject(o);const hgt=bb.max.y-bb.min.y||1.8;const s=2.254/hgt;const vb=av?av.b:.86+((kN*13)%7)/70,vh=av?av.h:1.02+((kN*11)%8)/80;o.scale.set(s*vb,s*vh,s*vb);
 o.updateMatrixWorld(true);
 try{const ws=new THREE.Vector3();const sockM=new THREE.MeshStandardMaterial({color:kit,roughness:.8});const bootM=new THREE.MeshStandardMaterial({color:['#111','#e8e8e8','#ff5a1f','#19c3ff','#c6ff3d'][kN%5],roughness:.45,metalness:.2});const soleM=new THREE.MeshStandardMaterial({color:0x080808});
  o.traverse(b=>{if(!b.isBone)return;const side=b.name.endsWith('.L')||b.name.endsWith('.R');if(!side&&b.name!=='Head'&&b.name!=='Torso')return;b.getWorldScale(ws);const ch=b.children.find(c=>c.isBone);
   if(b.name.startsWith('LowerLeg')){const len=ch?ch.position.length():.4;const m=new THREE.Mesh(new THREE.CylinderGeometry(.26,.2,1,10),sockM);m.scale.set(1/ws.x*1,len*.62,1/ws.z*1);m.position.y=len*.45;m.castShadow=false;b.add(m)}
   if(b.name.startsWith('Foot')){const len=ch?ch.position.length():.3;const m=new THREE.Mesh(new THREE.BoxGeometry(.3,1,.3),bootM);m.scale.set(.3/ws.x*1,Math.max(len,.3/ws.y*1.1),.22/ws.z*1);m.position.y=Math.max(len,.3)*.4;b.add(m)}
   if(b.name==='Head'){b.scale.multiplyScalar(.8);b.updateMatrixWorld(true);b.getWorldScale(ws);const hs=HAIR_STYLES[qStyle];const hc=new THREE.MeshStandardMaterial({color:hair,roughness:.9});const add=(geo,x,y,z,sx,sy,sz,rx,rz)=>{const m=new THREE.Mesh(geo,hc);m.scale.set(sx/ws.x,sy/ws.y,sz/ws.z);m.position.set(x/ws.x,y/ws.y,z/ws.z);m.rotation.set(rx||0,0,rz||0);m.castShadow=false;m.userData.noShadow=true;b.add(m)};
    const SP=new THREE.SphereGeometry(1,10,8),CY=new THREE.CylinderGeometry(1,.45,2,7,1,true);
    if(hs==='fade')add(SP,0,.3,-.02,.36,.16,.36);
    else if(hs==='afro')add(SP,0,.26,-.02,.5,.46,.5);
    else if(hs==='mohawk')add(new THREE.BoxGeometry(1,1,1),0,.52,-.02,.07,.3,.8);
    else if(hs==='long'){add(SP,0,-.1,-.3,.34,.68,.17);add(SP,-.32,-.05,0,.12,.5,.18);add(SP,.32,-.05,0,.12,.5,.18)}
    else if(hs==='curly'){add(SP,0,.28,-.02,.38,.3,.38);for(let i=0;i<7;i++){const a=i/7*Math.PI*2;add(SP,Math.cos(a)*.29,.42,Math.sin(a)*.29-.02,.13,.13,.13)}}
    else if(hs==='ponytail'){add(SP,0,.42,-.34,.13,.13,.13);add(CY,0,-.05,-.5,.12,.58,.12,.42)}
    else if(hs==='bun'){add(SP,0,.68,-.18,.16,.16,.16)}
    else if(hs==='sideShave'){add(SP,.13,.32,-.02,.3,.34,.38);add(SP,.19,.48,.02,.24,.18,.34)}
    else if(hs==='spiky'){for(let i=0;i<5;i++)add(new THREE.ConeGeometry(1,2,6,1,true),-.18+i*.09,.62,(i%2?.08:-.08),.1,.24,.1,0,(i-2)*.18)}
    else if(hs==='dreads'){for(let i=0;i<7;i++){const a=Math.PI*i/6;add(CY,Math.cos(a)*.33,-.08,-Math.sin(a)*.33-.02,.055,.44,.055,-Math.sin(a)*.18,-Math.cos(a)*.18)}}
    if(!av&&(kN*7)%5<2)add(SP,0,-.42,.2,.2,.19,.16)}
   if(b.name==='Torso'){const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');x.fillStyle='#fff';x.font='bold 84px sans-serif';x.textAlign='center';x.textBaseline='middle';x.strokeStyle='#0008';x.lineWidth=6;const num=String(num||1+(kN*7)%23);x.strokeText(num,64,70);x.fillText(num,64,70);const tx=new THREE.CanvasTexture(cv);const pm=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));pm.scale.set(.55/ws.x,.55/ws.y,1/ws.z);pm.position.set(0,.05/ws.y,-.27/ws.z);pm.rotation.y=Math.PI;pm.castShadow=false;b.add(pm);window.__numM=pm}
   if(b.name.startsWith('LowerLeg')){const len=ch?ch.position.length():.4;const r=new THREE.Mesh(new THREE.CylinderGeometry(.262,.255,1,10),new THREE.MeshStandardMaterial({color:'#f4f4f4',roughness:.8}));r.scale.set(1/ws.x,len*.07,1/ws.z);r.position.y=len*.78;r.castShadow=false;b.add(r)}
  })}catch(e){console.warn('kit parts',e)}
 const g=new THREE.Group();g.add(o);
 const mixer=new THREE.AnimationMixer(o);const A={};
 ['Idle','Walk','Run','Victory','Defeat','Roll','RecieveHit'].forEach(n=>{const cl=G.qg.animations.find(a=>a.name===n);if(cl){A[n]=mixer.clipAction(cl);A[n].play();A[n].setEffectiveWeight(n==='Idle'?1:0)}});
 // Some lightweight player models do not include football-specific clips.
 // Build procedural kick/pass/skill clips so actions never silently disappear.
 const bones={};o.traverse(n=>{if(n.isBone)bones[n.name]=n});
 const qTrack=(bone,angles)=>{if(!bone)return null;const times=[0,.12,.25,.4,.62];const values=[];angles.forEach(v=>{const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(v,0,0));values.push(q.x,q.y,q.z,q.w)});return new THREE.QuaternionKeyframeTrack(bone.name+'.quaternion',times,values)};
 const makeAction=(name,defs)=>{if(A[name])return;const tracks=[];defs.forEach(([bone,angles])=>{const tr=qTrack(bones[bone],angles);if(tr)tracks.push(tr)});if(!tracks.length)return;const clip=new THREE.AnimationClip('EL6_'+name,.62,tracks);const a=mixer.clipAction(clip);a.play();a.setEffectiveWeight(0);A[name]=a};
 makeAction('Kick', [['UpperLeg.R',[0,-.25,-1.05,.58,0]],['LowerLeg.R',[0,.12,1.05,.22,0]],['UpperLeg.L',[0,.12,.22,-.08,0]]]);
 makeAction('Pass', [['UpperLeg.R',[0,-.16,-.62,.3,0]],['LowerLeg.R',[0,.08,.62,.12,0]],['UpperLeg.L',[0,.08,.16,-.04,0]]]);
 makeAction('Skill', [['UpperLeg.R',[0,-.22,.28,-.16,0]],['UpperLeg.L',[0,.18,-.25,.12,0]],['UpperArm.R',[0,-.22,.32,-.12,0]],['UpperArm.L',[0,.18,-.3,.1,0]]]);
 /* v8: procedural stand-ins so the fallback rig shows the same per-skill
    differentiation as the realistic rig (never a silent no-op action). */
 makeAction('Kick2', [['UpperLeg.R',[0,-.35,-1.25,.75,0]],['LowerLeg.R',[0,.2,1.2,.3,0]],['UpperArm.L',[0,.3,-.5,.15,0]]]);
 makeAction('SoleRoll', [['UpperLeg.R',[0,.45,-.15,.5,0]],['UpperLeg.L',[0,-.4,.2,-.45,0]],['UpperArm.R',[0,-.4,.45,-.2,0]],['UpperArm.L',[0,.4,-.45,.2,0]]]);
 makeAction('Header', [['Torso',[0,.38,-.42,.1,0]],['UpperArm.R',[0,-.7,-1.1,-.4,0]],['UpperArm.L',[0,-.7,-1.1,-.4,0]],['UpperLeg.R',[0,-.3,.25,-.1,0]]]);
 makeAction('Throw', [['UpperArm.R',[0,-2.7,-2.9,-.6,0]],['UpperArm.L',[0,-2.7,-2.9,-.6,0]],['Torso',[0,.3,-.35,.08,0]]]);
 makeAction('Jump', [['UpperLeg.R',[0,.7,-.55,.35,0]],['UpperLeg.L',[0,.7,-.55,.35,0]],['UpperArm.R',[0,-1.9,-2.4,-.8,0]],['UpperArm.L',[0,-1.9,-2.4,-.8,0]]]);
 makeAction('Bicycle', [['UpperLeg.R',[0,-1.5,.9,-.4,0]],['UpperLeg.L',[0,.9,-1.4,.4,0]],['Torso',[0,-.8,.55,-.2,0]]]);
 makeAction('Dance', [['UpperArm.R',[0,-2.2,-.6,-2.2,0]],['UpperArm.L',[0,-.6,-2.2,-.6,0]],['UpperLeg.R',[0,-.45,.15,-.45,0]],['UpperLeg.L',[0,.15,-.45,.15,0]]]);
 makeAction('Hit', [['Torso',[0,-.45,.3,-.1,0]],['UpperArm.R',[0,-1.1,-.5,-.2,0]],['UpperArm.L',[0,-1.1,-.5,-.2,0]]]);
 makeAction('Tackle', [['UpperLeg.R',[0,-.85,-1.0,-.35,0]],['LowerLeg.R',[0,.15,.1,.1,0]],['UpperLeg.L',[0,.5,.65,.25,0]],['Torso',[0,-.3,-.38,-.12,0]]]);

 let rleg=null;o.traverse(n=>{if(n.isBone&&n.name==='UpperLeg.R')rleg=n});
 const sh=new THREE.Mesh(new THREE.CircleGeometry(.75,16)/* v8: blob shadow ~1.2m across, not 2.4m */,new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.03;g.add(sh);
  return{g,mixer,A,q:true,rleg,hex,ang:0,seed:kN,run:A.Run,walk:A.Walk,la:null,ra:null,hairStyle:HAIR_STYLES[qStyle]}}
const QV=new THREE.Vector3();const BAX=new THREE.Vector3(1,0,0);
/* v8 skill/shot clip map (skty from index skillMove + pro-skills + football-plus
   shot poses). Every skty gets its own clip and/or speed, plus a body transform
   in renderCore, so no skill press is visually identical to another:
   0 stepover/nutmeg=Kick2 leg swing, 1 roulette=Skill+360 spin (720 if long),
   2 body feint/ball roll=slow Skill+sway, 3 burst=Sprint, 4 drag back=ua_roll,
   7 rainbow/heel=Jump, 8 heel-to-heel=Kick+partial turn, 9 elastico=Skill+sway,
   10 sharp cut=fast Skill+lean. Shot poses (ball already released):
   1 curved/outside=Kick2, 7 power=Kick+hop, 9 lob/precise=Jump, 10 driven=Kick. */
const SKILL_CLIP={0:['Kick2',0,1.6],1:['Skill',0,1.2],2:['Skill',0,1.0],3:['Sprint',0,1.5],4:['SoleRoll',.1,2.0],7:['Jump',.3,2.2],8:['Kick',0,1.8],9:['Skill',0,1.9],10:['Skill',0,2.4]};
const SHOT_CLIP={1:['Kick2',0,1.5],7:['Kick',0,1.3],9:['Jump',.3,2.4],10:['Kick',0,1.75]};
const OV_FALLBACK={Kick2:'Kick',SoleRoll:'Skill',Bicycle:'Jump',Jump:'Skill',Header:'Skill',Throw:'Pass',Dance:'Victory',Hit:'RecieveHit',Tackle:'Kick'};
function qAnim(c,p,sp,dt,ctx){const A=c.A;ctx=ctx||{};let w={Idle:0,Walk:0,Jog:0,Run:0,Sprint:0,Victory:0,Roll:0,Defeat:0,RecieveHit:0,Hit:0,Kick:0,Kick2:0,Pass:0,Skill:0,SoleRoll:0,Tackle:0,Header:0,Throw:0,Jump:0,Dance:0,Bicycle:0};
 const ov=(n,t0,ts,du)=>{if(!A[n])n=OV_FALLBACK[n]||'Skill';const a=A[n];if(!a)return;c.ov=n;c.ovT=du;a.reset();a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.time=t0;a.timeScale=ts;a.play()};
 let justSkilled=false;
 if(p.skT>0&&!c.skOn){justSkilled=true;const dur=p.skDur||.55;
  if(p._pose==='jockey'||p._pose==='block')ov('Tackle',0,1.5,.38);/* football-plus jockey/block sway: a defensive stance, not a dribble */
  else{const m=(!ctx.carrier&&SHOT_CLIP[p.skty])?SHOT_CLIP[p.skty]:(SKILL_CLIP[p.skty]||['Skill',0,1.5]);ov(m[0],m[1],m[2],dur)}}
 c.skOn=p.skT>0;
 if(p.kk>.25&&!c.kkOn&&!justSkilled){
  /* Header/Tackle/Throw wired from g3d context alone (engine untouched):
     prevH = ball height last rendered frame (doShoot resets B.h the same step
     it sets kk, so the previous frame is the only place the meeting height
     survives); prevSP/sp = throw-in set piece whose taker is this player. */
  const prevH=ctx.prevH||0;
  const throwIn=(ctx.prevSP&&ctx.prevSP.kind==='throw'&&ctx.prevSP.taker===p)||(ctx.sp&&ctx.sp.kind==='throw'&&ctx.sp.taker===p);
  if(p.kd===2)ov(throwIn?'Throw':'Pass',0,throwIn?1.35:1.45,.8);
  else if(p._tk==='tackle'||(p.lunge>0&&!p.slide&&ctx.ball&&ctx.ball.own&&ctx.ball.own!==p))ov('Tackle',0,1.6,.55);
  else if(prevH>21)ov('Header',0,1.35,.85);
  else if(prevH>11)ov('Bicycle',0,1.3,.8);
  else if(prevH>5.5)ov('Kick2',0,1.55,.8);
  else ov('Kick',0,1.55,.85)}
 c.kkOn=p.kk>.05;
 if(c.ovT>0){c.ovT-=dt}
 const down=p.lunge>0&&!!p.slide;if(down&&!c.downOn&&A.Roll){A.Roll.reset();A.Roll.setLoop(THREE.LoopOnce,1);A.Roll.clampWhenFinished=true;A.Roll.timeScale=1.35;A.Roll.play()}c.downOn=down;
 if(p.cel>0)w[((c.seed||0)%3===0&&A.Dance)?'Dance':'Victory']=1;else if(c.ovT>0&&!(p.sad>0||p.hit>0))w[c.ov]=1;else if(p.sad>0&&A.Defeat)w.Defeat=1;else if(p.hit>0)w[((c.seed||0)%2&&A.Hit)?'Hit':'RecieveHit']=1;else if(p.lunge>0&&p.slide)w.Roll=1;else{/* gait bands matched to engine speeds (u/s): walk ~19, jog ~38, run ~62, sprint ~88.
   The old bands left a sprinting player mostly in Jog and never used the Sprint clip at all. */
  const band=(a,b)=>cl2((sp-a)/(b-a),0,1);
  if(sp<=9)w.Idle=1;
  else if(sp<30){w.Walk=band(9,17);w.Idle=1-w.Walk}
  else if(sp<52){w.Jog=band(30,44);w.Walk=1-w.Jog}
  else if(sp<78){w.Run=band(52,66);w.Jog=1-w.Run}
  else if(A.Sprint){w.Sprint=band(78,92);w.Run=1-w.Sprint}
  else w.Run=1;
  if(!A.Jog){w.Walk+=w.Jog;w.Jog=0}if(!A.Run){w.Jog+=w.Run;w.Run=0}}
 for(const k in w){const a=A[k];if(!a)continue;const cur=a.getEffectiveWeight();a.setEffectiveWeight(cur+(w[k]-cur)*Math.min(1,dt*9))}
 /* Gait clips are ua_walk/ua_jog (Quaternius CC0) + mocaprun01 (CMU mocap run);
    the ten unused hash-named Mixamo takes were trimmed from clips.json in v8. */
 A.Idle&&(A.Idle.timeScale=1);A.Defeat&&(A.Defeat.timeScale=.6);A.Walk&&(A.Walk.timeScale=cl2(sp/15,.8,1.55));A.Jog&&(A.Jog.timeScale=cl2(sp/31,.85,1.5));
 A.Run&&(A.Run.timeScale=cl2(sp/62,.8,1.35));if(A.Sprint&&!(c.ov==='Sprint'&&c.ovT>0))A.Sprint.timeScale=cl2(sp/62,.9,1.45);/* burst-skill Sprint keeps its ov speed */
 if(A.Roll)A.Roll.timeScale=1.45;
 c.mixer.update(dt);if(c.fbones&&c.fbones.length){c.g.updateMatrixWorld(true);let by=1e9;const v=QV;c.fbones.forEach(b=>{b.getWorldPosition(v);c.g.worldToLocal(v);if(v.y<by)by=v.y});const sole=by+G.rpK*c.sc;if(isFinite(sole)){const ty=cl2(c.o.position.y-sole,(c.baseY||0)-.3,(c.baseY||0)+.3);c.o.position.y+=(ty-c.o.position.y)*Math.min(1,dt*14)}}}

/* v5 realistic legal moves: gf_* = GameplayFootball (Unlicense, via
   soccerviewer MIT conversion), ua_* = Quaternius UAL (CC0), retargeted
   onto this Mixamo skeleton into assets/p/clips.json. Old q* broken take removed. */
const RMAP={Idle:'ua_idle',Walk:'ua_walk',Jog:'ua_jog',Sprint:'ua_sprint',Run:'mocaprun01',Kick:'gf_kick',Kick2:'gf_kick2',Pass:'gf_pass',Skill:'gf_dribble',SoleRoll:'ua_roll',Victory:'gf_celebrate',Dance:'ua_dance',Defeat:'gf_sad',Roll:'gf_slide',RecieveHit:'gf_trip',Hit:'ua_hit',Header:'gf_header',Throw:'gf_throw',Jump:'ua_jump',Bicycle:'gf_bicycle'};/* v8: every clip in clips.json has an RMAP entry and a trigger in qAnim; the 10 unused hash takes were trimmed (1.40MB -> 0.52MB) */
function rClip(c,bones,rest){const tr=c.tr.map(t=>{const k=t.n.split('.');const b=bones[k[0].replace('mixamorig','')];if(!b)return null;
  if(k[1]==='position'){const v=new Float32Array(t.v.length);for(let i=0;i<v.length;i+=3){v[i]=rest[0];v[i+1]=t.v[i+1]*.01;v[i+2]=rest[2]}return new THREE.VectorKeyframeTrack(b+'.position',t.t,v)}
  return new THREE.QuaternionKeyframeTrack(b+'.quaternion',t.t,Float32Array.from(t.v))}).filter(Boolean);return new THREE.AnimationClip(c.id,c.dur,tr)}
const FIXROT={'mocaprun01':-1};
const TRIMT={};/* gf_* clips are already trimmed action takes */
function withTimeout(p,ms,label){return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error(label+' timeout')),ms))])}
async function loadReal(){
 const attempt=()=>Promise.all([
  withTimeout(new Promise((res,rej)=>new GLTFLoader().load('assets/p/player_lo.gltf',res,undefined,rej)),20000,'player model'),
  withTimeout(fetch('assets/p/clips.json?v=20261222-8').then(r=>{if(!r.ok)throw new Error('clips '+r.status);return r.json()}),20000,'clips')]);
 let gl,cj;try{[gl,cj]=await attempt()}catch(e){console.warn('loadReal retry',e);[gl,cj]=await attempt()}
 const bones={};let hips=null;gl.scene.traverse(n=>{if(n.isBone){const k=n.name.replace(/^mixamorig5/,'').replace(/_\d+$/,'');bones[k]=n.name;if(k==='Hips')hips=n}});
 const rest=hips.position.toArray();const clips={};
 for(const k in RMAP){const c=cj.find(x=>x.id===RMAP[k]);if(!c)continue;const cl=rClip(c,bones,rest).clone();cl.name=k;
  if(FIXROT[c.id]){const _q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),FIXROT[c.id]*Math.PI/2);
   cl.tracks.forEach(t=>{if(!/Hips_\d+\.quaternion$/.test(t.name))return;const v=t.values;
    for(let i=0;i<v.length;i+=4){const _s=new THREE.Quaternion(v[i],v[i+1],v[i+2],v[i+3]).premultiply(_q);v[i]=_s.x;v[i+1]=_s.y;v[i+2]=_s.z;v[i+3]=_s.w}})}
  if(TRIMT[k]){const lim=TRIMT[k];let md=0;
   cl.tracks.forEach(t=>{const T=[],V=t.getValueSize();for(let i=0;i<t.times.length;i++){if(t.times[i]<=lim){T.push(i);md=Math.max(md,t.times[i])}}
    const nt=new Float32Array(T.length),nv=new Float32Array(T.length*V);
    T.forEach((ix,j)=>{nt[j]=t.times[ix];for(let c2=0;c2<V;c2++)nv[j*V+c2]=t.values[ix*V+c2]});
    t.times=nt;t.values=nv});
   cl.duration=md>0?md:cl.duration}

  if(k==='IdleHold'){cl.tracks.forEach(t=>{const n=t.getValueSize();const v=t.values.slice(0,n);const nv=new Float32Array(n*2);nv.set(v,0);nv.set(v,n);t.times=new Float32Array([0,1]);t.values=nv});cl.duration=1;cl.resetDuration&&cl.resetDuration()}
  clips[k]=cl}
 G.rp={scene:gl.scene,clips}}
/* ---- hairstyles: one merged low-poly mesh per player, parented to the Head
   bone so it follows every clip rigidly (no clip changes). Parts are authored
   in model metres around the original hair bbox centre (0,1.672,.008),
   front = +Z. Styles 0-6 keep the avatar-picker meaning (classic, fade,
   bald, afro, mohawk, long, curly); 7-11 are extra NPC cuts. For styles >=2
   the original 4844-triangle hair mesh is hidden and replaced by ~150-650
   triangles of shared, cached geometry: net triangle saving, +0 net draw
   calls (one mesh swapped for one mesh; beard rides in the same mesh). */
const HAIR_STYLES=['classic','fade','bald','afro','mohawk','long','curly','ponytail','bun','sideShave','spiky','dreads'];
const HAIR_SEQ=[0,3,1,7,6,2,5,4,0,8,1,9,6,3,10,1,5,2,11,0,7,1];
G.hairStyles=HAIR_STYLES;G.hairSeq=HAIR_SEQ;
function hairParts(style,beard){
 const P=[];
 const cap=(x,y,z,sx,sy,sz,rx)=>P.push(['cap',x||0,y==null?.028:y,z==null?-.014:z,sx||.106,sy||.118,sz||.112,rx==null?-.2:rx,0,0]);
 const ball=(x,y,z,sx,sy,sz)=>P.push(['ball',x,y,z,sx,sy,sz,0,0,0]);
 if(style===3){cap(0,.052,-.01,.146,.138,.146,-.12)}
 else if(style===4){P.push(['box',0,.132,-.005,.024,.108,.1,-.08,0,0]);P.push(['box',0,.112,.075,.022,.075,.04,-.35,0,0]);P.push(['box',0,.106,-.085,.022,.068,.04,.3,0,0])}
 else if(style===5){cap();ball(0,-.105,-.088,.086,.19,.046);P.push(['curl',-.098,-.07,-.02,.028,.15,.048,0,0,0]);P.push(['curl',.098,-.07,-.02,.028,.15,.048,0,0,0])}
 else if(style===6){cap(0,.022,-.01,.104,.11,.11);for(let i=0;i<7;i++){const a=i/7*Math.PI*2;P.push(['curl',Math.cos(a)*.082,.098+(i%2)*.018,Math.sin(a)*.082-.01,.04,.04,.04,0,0,0])}P.push(['curl',0,.138,-.01,.045,.045,.045,0,0,0])}
 else if(style===7){cap();ball(0,.082,-.102,.042,.042,.042);P.push(['tail',0,-.068,-.148,.04,.17,.04,.42,0,0])}
 else if(style===8){cap();ball(0,.145,-.055,.05,.05,.05)}
 else if(style===9){cap(.05,.03,-.01,.076,.112,.11,-.18);ball(.068,.082,.01,.064,.055,.1)}
 else if(style===10){cap(0,.012,-.01,.104,.1,.11);[[-.05,.02],[0,.045],[.05,.02],[-.025,-.05],[.025,-.05]].forEach(([x,z])=>P.push(['cone',x,.112,z,.04,.056,.04,z>0?-.22:.18,0,x*2.4]))}
 else if(style===11){cap(0,.032,-.01,.108,.115,.114);for(let i=0;i<7;i++){const a=Math.PI*i/6;P.push(['tail',Math.cos(a)*.102,-.115,-Math.sin(a)*.102-.01,.021,.155,.021,-Math.sin(a)*.18,0,-Math.cos(a)*.18])}}
 if(beard)ball(0,-.112,.056,.064,.056,.042);
 return P}
const _hairGeoC={},_hairMatC={};
function hairGeometry(style,beard){
 const key=style+(beard?'b':'');if(_hairGeoC[key])return _hairGeoC[key];
 const base={cap:new THREE.SphereGeometry(1,11,7,0,Math.PI*2,0,1.95),ball:new THREE.SphereGeometry(1,10,7),curl:new THREE.SphereGeometry(1,6,4),box:new THREE.BoxGeometry(2,2,2),tail:new THREE.CylinderGeometry(1,.45,2,7,1,true),cone:new THREE.ConeGeometry(1,2,7,1,true)};
 const pos=[],nor=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
 hairParts(style,beard).forEach(p=>{const g=base[p[0]].clone();e.set(p[7],p[8],p[9]);q.setFromEuler(e);
  m.compose(new THREE.Vector3(p[1],p[2],p[3]),q,new THREE.Vector3(p[4],p[5],p[6]));g.applyMatrix4(m);
  const ng=g.index?g.toNonIndexed():g;pos.push(...ng.attributes.position.array);nor.push(...ng.attributes.normal.array)});
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
 geo.computeBoundingSphere();_hairGeoC[key]=geo;return geo}
function attachHair(o,style,beard,hcol,hairMesh){
 if(!hairParts(style,beard).length)return null;
 let head=null;o.traverse(n=>{if(n.isBone&&/Head_\d+$/.test(n.name))head=n});
 if(!head)return null;
 o.updateMatrixWorld(true);
 const mat=_hairMatC[hcol]||(_hairMatC[hcol]=new THREE.MeshStandardMaterial({color:hcol,roughness:.92,metalness:0}));
 const mesh=new THREE.Mesh(hairGeometry(style,beard),mat);
 mesh.name='HairStyle_'+HAIR_STYLES[style];mesh.castShadow=false;mesh.frustumCulled=false;mesh.userData.noShadow=true;
 /* Measure where the original skinned hair actually sits in bind-pose world
    space (sampled skinned vertices) instead of guessing the model scale,
    then convert that placement through the head bone's inverse world
    matrix: the mesh becomes a rigid child of the head, so every clip moves
    it exactly with the skull, never independently. */
 let center=null,scaleV=null;
 if(hairMesh&&hairMesh.geometry&&hairMesh.getVertexPosition){
  try{if(hairMesh.skeleton)hairMesh.skeleton.update();
   const pa=hairMesh.geometry.attributes.position,v=new THREE.Vector3(),bb=new THREE.Box3();let any=false;
   for(let i=0;i<pa.count;i+=32){hairMesh.getVertexPosition(i,v);v.applyMatrix4(hairMesh.matrixWorld);
    if(isFinite(v.x+v.y+v.z)){bb.expandByPoint(v);any=true}}
   if(any&&bb.max.y>bb.min.y){center=bb.getCenter(new THREE.Vector3());
    const sz=bb.getSize(new THREE.Vector3());
    scaleV=new THREE.Vector3(sz.x/.2007,sz.y/.2247,sz.z/.2143);
    scaleV.y=Math.max(scaleV.y,(scaleV.x+scaleV.z)/2*.95)}}
  catch(e){center=null;scaleV=null}}
 if(!center){const S=1.263;center=new THREE.Vector3(0,o.position.y+1.672*S*o.scale.y,.008*S*o.scale.z);
  scaleV=new THREE.Vector3(S*o.scale.x,S*o.scale.y,S*o.scale.z)}
 const desired=new THREE.Matrix4().compose(center,new THREE.Quaternion(),scaleV);
 new THREE.Matrix4().copy(head.matrixWorld).invert().multiply(desired)
  .decompose(mesh.position,mesh.quaternion,mesh.scale);
 head.add(mesh);return mesh}
function styleHairMesh(mesh,style){
 if(!mesh||!mesh.geometry)return;
 style=Math.max(0,Math.min(6,Math.round(+style||0)));
 const u=mesh.userData||(mesh.userData={});
 if(u.__legendHairStyle===style)return;
 if(!u.__legendHairBase)u.__legendHairBase=mesh.geometry.clone();
 const g=u.__legendHairBase.clone(),p=g.attributes.position;
 g.computeBoundingBox();const b=g.boundingBox;
 const cx=(b.min.x+b.max.x)/2,cy=(b.min.y+b.max.y)/2,cz=(b.min.z+b.max.z)/2;
 const scales=[[1,1,1],[.96,.70,.96],[1,1,1],[1.24,1.12,1.24],[.48,1.30,.95],[1.08,1.55,1.08],[1.16,1.15,1.16]][style];
 for(let i=0;i<p.count;i++){const x=p.getX(i)-cx,y=p.getY(i)-cy,z=p.getZ(i)-cz;p.setXYZ(i,cx+x*scales[0],cy+y*scales[1],cz+z*scales[2])}
 p.needsUpdate=true;g.computeVertexNormals();mesh.geometry=g;mesh.visible=style!==2;u.__legendHairStyle=style;
}
const _kitTexC={};
function kitTexture(hex,geo){
 if(_kitTexC[hex])return _kitTexC[hex];
 const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d');
 const base=new THREE.Color(hex),dark=base.clone().multiplyScalar(.62),lite=base.clone().lerp(new THREE.Color(1,1,1),.35);
 const css=col=>'#'+col.getHexString();
 x.fillStyle=css(base);x.fillRect(0,0,256,256);
 const _pat=window.kitPatternFor?window.kitPatternFor(hex):0;
 const _sec=window.kitSecondaryFor?new THREE.Color(window.kitSecondaryFor(hex)):new THREE.Color('#ffffff');
 if(_pat===1){x.fillStyle=css(_sec);for(let i=0;i<8;i+=2)x.fillRect(i*32,0,32,256)}
 else if(_pat===2){x.fillStyle=css(_sec);for(let i=0;i<8;i+=2)x.fillRect(0,i*32,256,32)}
 else if(_pat===3){x.save();x.translate(128,128);x.rotate(-Math.PI/4);x.fillStyle=css(_sec);x.fillRect(-220,-26,440,52);x.restore()}
 else if(_pat===4){x.fillStyle=css(_sec);x.fillRect(0,0,128,256)}
 else {for(let i=0;i<8;i++){x.fillStyle=i%2?css(dark):css(lite);x.globalAlpha=i%2?.34:.16;x.fillRect(i*32,0,32,256)}}
 const vg=x.createLinearGradient(0,0,0,256);vg.addColorStop(0,'rgba(255,255,255,.08)');vg.addColorStop(.55,'rgba(255,255,255,0)');vg.addColorStop(1,'rgba(0,0,0,.10)');x.fillStyle=vg;x.fillRect(0,0,256,256);
 x.globalAlpha=.03;for(let i=0;i<700;i++){x.fillStyle=Math.random()<.5?'#000':'#fff';x.fillRect(Math.random()*256,Math.random()*256,1.1,1.1)}x.globalAlpha=1;

 /* collar and sleeve cuffs are painted from the shirt mesh's own vertex UVs,
    so they land on the neck opening and the sleeve ends without guessing the unwrap */
 try{
  if(geo&&geo.attributes&&geo.attributes.position&&geo.attributes.uv){
   const pa=geo.attributes.position,ua=geo.attributes.uv;let maxY=-9,maxX=0;
   for(let i=0;i<pa.count;i++){const y=pa.getY(i),ax=Math.abs(pa.getX(i));if(y>maxY)maxY=y;if(ax>maxX)maxX=ax}
   const yT=maxY-(maxY-.95)*.05,xT=maxX*.9;
   const trim=L>.62?'#16203a':'#101728';
   x.fillStyle=trim;x.globalAlpha=.97;
   for(let i=0;i<pa.count;i++){const y=pa.getY(i),ax=Math.abs(pa.getX(i));if(y<yT&&ax<xT)continue;const u=ua.getX(i),v=ua.getY(i);x.beginPath();x.arc(u*256,(1-v)*256,(y>=yT?5.2:4.6),0,6.2832);x.fill()}
   x.globalAlpha=1;
  }
 }catch(e){}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;_kitTexC[hex]=t;return t}
let _shadowTex=null;
function blobShadow(r,op){
 if(!_shadowTex){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  const g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.55,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g;x.fillRect(0,0,128,128);_shadowTex=new THREE.CanvasTexture(c)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2.6,r*1.7),new THREE.MeshBasicMaterial({map:_shadowTex,transparent:true,opacity:op,depthWrite:false}));
 m.rotation.x=-Math.PI/2;m.position.y=.03;m.renderOrder=1;return m}
const _numTexC={};
function numTexture(num){if(_numTexC[num])return _numTexC[num];const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');const t=String(num);x.font='900 '+(t.length>1?168:196)+'px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=26;x.strokeStyle='rgba(8,12,22,.92)';x.strokeText(t,128,134);x.lineWidth=7;x.strokeStyle='#e8b94a';x.strokeText(t,128,134);x.fillStyle='#ffffff';x.fillText(t,128,134);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;_numTexC[num]=tx;return tx}

const _fa1=new THREE.Vector3(),_fa2=new THREE.Vector3(),_fa3=new THREE.Vector3(),_UP=new THREE.Vector3(0,1,0),_fq1=new THREE.Quaternion(),_fq2=new THREE.Quaternion(),_fq3=new THREE.Quaternion();
/* keep the upper arms from drifting above the shoulder: some mocap/idle poses
   leave the hands over the head, which reads as a bug on the pitch */
function fixArms(c){
 try{
  if(!c._arms){const L=[];c.o.traverse(n=>{if(n.isBone&&/(Left|Right)Arm/.test(n.name)&&!/Fore|Hand/.test(n.name))L.push(n)});c._arms=L}
  if(!c._arms.length)return;
  c.o.updateMatrixWorld(true);
  for(const b of c._arms){
   const ch=b.children.find(x=>x.isBone);if(!ch)continue;
   b.getWorldPosition(_fa1);ch.getWorldPosition(_fa2);_fa2.sub(_fa1);
   if(_fa2.lengthSq()<1e-8)continue;_fa2.normalize();
   const target=-0.85;
   if(_fa2.y<=target+0.05)continue;
   const ang=Math.asin(Math.max(-1,Math.min(1,_fa2.y)))-Math.asin(target);
   _fa3.crossVectors(_fa2,_UP);if(_fa3.lengthSq()<1e-8)continue;_fa3.normalize();
   _fq1.setFromAxisAngle(_fa3,-ang);
   b.getWorldQuaternion(_fq2);
   _fq1.multiply(_fq2);
   b.parent.getWorldQuaternion(_fq3);
   b.quaternion.copy(_fq3.invert().multiply(_fq1));
   b.updateMatrixWorld(true);
  }
 }catch(e){}
}


/* per-player faces: repaint the head area of the shared body map so each player
   has his own skin tone, brow shape, eye colour and stubble */
const _faceC={};
const _hsh=(x,y)=>{const v=Math.sin(x*12.9898+y*78.233)*43758.5453;return v-Math.floor(v)};
function faceTex(base,seed,skinHex,hairHex,beard){
 const key=seed+'|'+skinHex+'|'+hairHex+'|'+(beard?1:0);
 if(_faceC[key])return _faceC[key];
 const W=base.width||512,H=base.height||512,S=W/512;
 const c=document.createElement('canvas');c.width=W;c.height=H;
 const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(base,0,0,W,H);
 const X0=Math.round(298*S),X1=Math.round(502*S),Y0=Math.round(18*S),Y1=Math.round(152*S);
 const bw=X1-X0,bh=Y1-Y0;
 const img=x.getImageData(X0,Y0,bw,bh),d=img.data;
 const tr=parseInt(skinHex.slice(1,3),16),tg=parseInt(skinHex.slice(3,5),16),tb=parseInt(skinHex.slice(5,7),16);
 let sum=0,n=0;
 for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];if(r>g&&g>=b-6&&r>90){sum+=r*.3+g*.59+b*.11;n++}}
 const ref=n?sum/n:180;
 const hr2=parseInt(hairHex.slice(1,3),16),hg2=parseInt(hairHex.slice(3,5),16),hb2=parseInt(hairHex.slice(5,7),16);
 const stubR=60,stubY=120;
 for(let y=0;y<bh;y++)for(let xx=0;xx<bw;xx++){
  const i=(y*bw+xx)*4,r=d[i],g=d[i+1],b=d[i+2];
  if(!(r>g&&g>=b-6&&r>80))continue;
  const lum=r*.3+g*.59+b*.11;
  let f=lum/ref;if(f<.68)f=.68;if(f>1.18)f=1.18;
  if(beard){
   const sx=(xx/S)+298,sy=(y/S)+18;
   const dx=(sx-384)/stubR,dy=(sy-stubY)/27,rr=dx*dx+dy*dy;
   if(rr<1&&!(sy>94&&sy<110&&Math.abs(sx-384)<16)){
    const mx=Math.max(r,g,b),mn=Math.min(r,g,b);
    if(mx-mn>16){
     const hh=_hsh(xx,y);
     if(hh<(1-rr)*0.30){const a=.12+((hh*991)%1)*.10;
      d[i]=Math.round(r*(1-a)+hr2*a);d[i+1]=Math.round(g*(1-a)+hg2*a);d[i+2]=Math.round(b*(1-a)+hb2*a)}
    }
   }
  }
 }
 x.putImageData(img,X0,Y0);
 const cx2=W/2, sc=S;
 const hr=parseInt(hairHex.slice(1,3),16),hg=parseInt(hairHex.slice(3,5),16),hb=parseInt(hairHex.slice(5,7),16);
 const br=Math.round(hr*.55+18),bgc=Math.round(hg*.55+14),bb=Math.round(hb*.55+12);
 const IR=['#4a3a2a','#5a4a34','#3a4a2e','#2e3a4a','#4a4a52','#5c4630','#3a2e26','#2a3a3a'];
 const iris=IR[seed%IR.length];
 const pt=(px,py)=>[(px-298)*sc+X0,(py-18)*sc+Y0];
 /* per-player facial features: eye size and spacing, brow weight and height, mouth width and curve,
    nose shadow. Seeded from the player seed so a player keeps the same face every match. */
 let _sd=((seed||1)*2654435761)%2147483647;const frnd=()=>{_sd=(_sd*1103515245+12345)&0x7fffffff;return _sd/0x7fffffff};
 const eyeS=2.75+frnd()*1.0, eyeDX=2.4+frnd()*1.5, eyeY=67.5+(frnd()-.5)*3;
 const browT=.8+frnd()*.55, browY=56+(frnd()-.5)*4;
 const mouthW=7+frnd()*4, mouthC=.016+frnd()*.028, mouthY=99+(frnd()-.5)*3.5;
 const noseW=.9+frnd()*1.6, noseA=.06+frnd()*.10, noseSide=frnd()<.5?-1:1;
 x.save();
 /* brows */
 for(const bx of [384-eyeDX,384+eyeDX]){
  for(let dx=-11;dx<=11;dx++){
   const t=Math.abs(dx)/11,h=1.7*browT*(1-0.5*t*t),cy=browY-1.6*(1-t*t),a=Math.round(165*(1-0.30*t*t));
   const [cx0,cy0]=pt(bx+dx,cy);
   x.fillStyle='rgba('+br+','+bgc+','+bb+','+(a/255).toFixed(3)+')';
   x.beginPath();x.ellipse(cx0,cy0,1.05*sc,h*sc,0,0,6.2832);x.fill();
  }
 }
 /* nose ridge shadow */
 {const nx=384+noseSide*1.2;const [na,nb]=pt(nx,66),[nc,nd]=pt(nx+0.6,91);x.strokeStyle='rgba(28,12,8,'+noseA.toFixed(3)+')';x.lineWidth=noseW*sc;x.lineCap='round';x.beginPath();x.moveTo(na,nb);x.lineTo(nc,nd);x.stroke()}
 /* eyes */
 for(const ex of [384-eyeDX,384+eyeDX]){
  const [ax,ay]=pt(ex,eyeY);
  x.fillStyle=iris;x.beginPath();x.ellipse(ax,ay,eyeS*sc,eyeS*sc,0,0,6.2832);x.fill();
  x.fillStyle='#120e0a';x.beginPath();x.ellipse(ax,ay,eyeS*0.47*sc,eyeS*0.47*sc,0,0,6.2832);x.fill();
  x.fillStyle='rgba(255,255,255,.22)';x.beginPath();x.ellipse(ax-eyeS*0.3*sc,ay-eyeS*0.42*sc,eyeS*0.3*sc,eyeS*0.3*sc,0,0,6.2832);x.fill();
 }
 /* mouth */
 for(let dx=-mouthW;dx<=mouthW;dx+=0.6){
  const cy=mouthY+mouthC*dx*dx;const [mx,my]=pt(384+dx,cy);
  x.fillStyle='rgba(112,60,54,.72)';x.beginPath();x.ellipse(mx,my,0.75*sc,0.75*sc,0,0,6.2832);x.fill();
 }
 x.restore();
 const tx=new THREE.CanvasTexture(c);
 tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;tx.needsUpdate=true;
 _faceC[key]=tx;return tx;
}

function makeR(hex,av,num){
 const o=SU.clone(G.rp.scene);const kit=new THREE.Color(hex);const L=kit.r*.3+kit.g*.59+kit.b*.11;
 const kN=(G._n=(G._n||0)+1);const boot=['#151515','#f2f2f2','#ff5a1f','#19c3ff','#c6ff3d','#ff2e88','#ffd21a','#7a2bff'][(kN*3)%8];
 const flat=(c,r)=>new THREE.MeshStandardMaterial({color:c,roughness:r||.8,metalness:0});
 const SKIN=['#f7dcc1','#f0cfae','#e8c09a','#dcaa80','#cd9670','#bb8058','#a86b45','#8f5734','#774527','#5e3a22'];
 const HAIRC=['#100c0a','#1b1512','#2e2118','#100c0a','#4a3423','#7a5230','#2e2118','#a83c1e','#b98b4e','#4a3423','#e3d3a8','#8a8a8a','#1b1512','#7a5230','#2b2018','#5a3a22'];
 const skinHex=(av&&av.skin)?av.skin:SKIN[(kN*7+((kN>>3)*3))%SKIN.length];const tone=new THREE.Color(skinHex);
 const hcol=(av&&av.hair)?av.hair:HAIRC[(kN*7+5)%HAIRC.length];
 // per-player body proportions: not every player has the same limb lengths
 const LEGL=0.94+((kN*7)%11)/11*0.11, ARML=0.95+((kN*13)%7)/7*0.10, TORL=0.97+((kN*5)%7)/7*0.06;
 const WIDE=0.94+((kN*17)%9)/9*0.14, HEADS=0.95+((kN*23)%7)/7*0.10;
 o.traverse(n=>{if(!n.isBone)return;const nm=n.name;
  if(/(Left|Right)Leg_\d+$/.test(nm))n.scale.set(1,LEGL,1);
  else if(/(Left|Right)UpLeg_\d+$/.test(nm))n.scale.set(1,1+(LEGL-1)*0.5,1);
  else if(/(Left|Right)ForeArm_\d+$/.test(nm))n.scale.set(1,ARML,1);
  else if(/(Left|Right)Arm_\d+$/.test(nm))n.scale.set(1,1+(ARML-1)*0.5,1);
  else if(/Spine1_\d+$/.test(nm))n.scale.set(WIDE,TORL,WIDE);
  else if(/Head_\d+$/.test(nm))n.scale.setScalar(HEADS);
  else if(/(Left|Right)Shoulder_\d+$/.test(nm))n.scale.set(1+(kN%5)*0.012,1,1)});
 const hst=(av&&av.style!=null)?Math.max(0,Math.min(6,Math.round(av.style))):HAIR_SEQ[kN%HAIR_SEQ.length];
 const beard=av?!!av.beard:(kN*7)%5<2;let hairMesh=null;
 o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=QL>=1;const RN={Object_8:'Body',Object_10:'Lash',Object_12:'Hair',Object_14:'Shirt',Object_16:'Shoes',Object_18:'Shorts',Object_20:'Socks'};const own=RN[n.name]||n.name;
  if(/Shirt/.test(own)){n.material=flat(0xffffff,.72);n.material.map=kitTexture(hex,n.geometry);
   /* collar: a ring built from the shirt's own neck opening, in the model's local space
      so it sits exactly on the neckline and turns with the body */
   try{const pa=n.geometry.attributes.position;let maxY=-9;
    for(let i=0;i<pa.count;i++){const y=pa.getY(i);if(y>maxY)maxY=y}
    let cx=0,cz=0,cn=0;
    for(let i=0;i<pa.count;i++){if(pa.getY(i)<maxY-.055)continue;cx+=pa.getX(i);cz+=pa.getZ(i);cn++}
    if(cn){cx/=cn;cz/=cn;let rr=0;
     for(let i=0;i<pa.count;i++){if(pa.getY(i)<maxY-.055)continue;const d=Math.hypot(pa.getX(i)-cx,pa.getZ(i)-cz);if(d>rr)rr=d}
     const vC=new THREE.Vector3(cx,maxY,cz),vE=new THREE.Vector3(cx+rr,maxY,cz);
     n.localToWorld(vC);n.localToWorld(vE);const Rw=vC.distanceTo(vE);o.worldToLocal(vC);
     const R=Math.max(.072,Rw*1.02),H=.06;
     const cm=new THREE.Mesh(new THREE.CylinderGeometry(R,R*1.05,H,26,1,true),new THREE.MeshStandardMaterial({color:L>.62?'#16203a':'#e8b94a',roughness:.7,side:THREE.DoubleSide}));
     cm.position.set(vC.x,vC.y+H*.35,vC.z);cm.castShadow=false;o.add(cm)}
   }catch(e){}
  }else if(/Shorts/.test(own))n.material=flat(L>.62?'#16203a':new THREE.Color(hex).multiplyScalar(.78).getHex(),.85);else if(/Socks/.test(own)){n.material=flat(hex,.85)}else if(/Shoes/.test(own)){n.material=flat(boot,.28);n.material.emissive=new THREE.Color(boot).multiplyScalar(.34)}
  else{n.material=n.material.clone();if(/Body/.test(own)){n.material.color.copy(tone).lerp(new THREE.Color(1,1,1),.10);n.material.roughness=.58;try{const om=n.material.map,bm=om&&om.image;if(bm&&bm.width&&bm.width>8){const ft=faceTex(bm,(kN*37+(num||0)*11)%997,skinHex,hcol,beard);ft.flipY=om.flipY;ft.wrapS=om.wrapS;ft.wrapT=om.wrapT;ft.offset.copy(om.offset);ft.repeat.copy(om.repeat);n.material.map=ft;n.material.needsUpdate=true}}catch(e){console.warn('face',e)}}if(/Lash/.test(own)){n.material.color.set(hcol).multiplyScalar(.45)}if(/Hair/.test(own)){hairMesh=n;n.material.color.set(hcol);n.material.roughness=.92;n.visible=hst<2;if(hst<2)styleHairMesh(n,hst)}}});
 if(G.rpFoot===undefined){const tm=new THREE.AnimationMixer(o);const R=tm.clipAction(G.rp.clips.Run);R.play();o.position.set(0,0,0);o.scale.set(1,1,1);o.updateMatrixWorld(true);const v=new THREE.Vector3();let sum=0,cnt=0,lo=1e9,ksum=0;const sk=[];const fb=[];o.traverse(n=>{if(n.isBone&&/(Left|Right)(Foot|ToeBase)_/.test(n.name))fb.push(n)});o.traverse(n=>{if(n.isSkinnedMesh&&n.name==='Object_16')sk.push(n)});
  const d=G.rp.clips.Run.duration;for(let i=0;i<8;i++){tm.setTime(d*i/8);o.updateMatrixWorld(true);let mn=1e9;sk.forEach(n=>{n.skeleton.update();const pa=n.geometry.attributes.position;for(let k=0;k<pa.count;k+=2){n.getVertexPosition(k,v);v.applyMatrix4(n.matrixWorld);if(v.y<mn)mn=v.y}});let by=1e9;fb.forEach(b=>{b.getWorldPosition(v);by=Math.min(by,v.y)});if(mn<1e8){ksum+=mn-by;sum+=mn;cnt++;lo=Math.min(lo,mn);G._fr=(G._fr||[]);G._fr.push(+mn.toFixed(3))}}
  G.rpFoot=cnt?lo:-1.04;G.rpK=cnt?ksum/cnt:-.05;tm.stopAllAction();tm.uncacheRoot(o);}
 const s=2.254/2.25;const vb=av?av.b:.88+((kN*13)%11)/11*0.24,vh=av?av.h:.93+((kN*11)%10)/10*0.17;o.scale.set(s*vb,s*vh,s*vb);o.position.y=-G.rpFoot*s*vh+.01;
 /* shirt number on the back, parented to Spine2 so it follows the torso;
    world-space placement converted into bone-local space (bone scale ~0.01) */
 try{let sp=null;o.traverse(n=>{if(n.isBone&&/Spine2_/.test(n.name))sp=n});
  if(sp&&num){o.updateMatrixWorld(true);const wp=new THREE.Vector3();sp.getWorldPosition(wp);wp.y-=.04;wp.z-=.31;
   const ws=new THREE.Vector3();sp.getWorldScale(ws);
   const pm=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:numTexture(num),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide}));
   pm.scale.set(.62/Math.abs(ws.x),.62/Math.abs(ws.y),1/Math.abs(ws.z));
   const bq=new THREE.Quaternion();sp.getWorldQuaternion(bq);
   pm.quaternion.copy(bq.clone().invert()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,Math.PI,0)));
   pm.position.copy(sp.worldToLocal(wp));pm.castShadow=false;pm.renderOrder=2;sp.add(pm);
   const wp2=new THREE.Vector3();sp.getWorldPosition(wp2);wp2.y+=.2;wp2.z+=.34;
   const fm=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:numTexture(num),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide}));
   fm.scale.set(.3/Math.abs(ws.x),.3/Math.abs(ws.y),1/Math.abs(ws.z));
   fm.quaternion.copy(bq.invert());
   fm.position.copy(sp.worldToLocal(wp2));fm.castShadow=false;fm.renderOrder=2;sp.add(fm)}}catch(e){console.warn('shirt number',e)}
 try{attachHair(o,hst,false,hcol,hairMesh)}catch(e){console.warn('hair',e)}
 const g=new THREE.Group();g.add(o);
 const mixer=new THREE.AnimationMixer(o);const A={};
 for(const k in G.rp.clips){const a=mixer.clipAction(G.rp.clips[k]);a.play();a.setEffectiveWeight(k==='Idle'?1:0);if(/^(Idle|Victory|Defeat)$/.test(k))a.setLoop(THREE.LoopPingPong,Infinity);if(/^(Idle|Walk|Jog|Run|Defeat|RecieveHit)$/.test(k)){const d=G.rp.clips[k].duration||1;a.time=Math.random()*d}A[k]=a}
 if(!A.Tackle){try{
  const FB=nm=>{let r=null;o.traverse(x=>{if(!r&&x.isBone&&x.name.indexOf(nm)>=0)r=x});return r};
  const tq=(b,seq)=>{const times=[0,.1,.24,.42,.55];const v=[];seq.forEach(([x,z])=>{const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(x,0,z||0));v.push(q.x,q.y,q.z,q.w)});return new THREE.QuaternionKeyframeTrack(b.name+'.quaternion',times,v)};
  const parts=[];const ru=FB('RightUpLeg'),rl=FB('RightLeg'),lu=FB('LeftUpLeg'),ll=FB('LeftLeg'),sp=FB('Spine_1'),ra=FB('RightArm'),la=FB('LeftArm');
  if(ru)parts.push(tq(ru,[[0,-.08],[-.32,-.2],[-.48,-.34],[-.3,-.2],[0,-.08]]));
  if(rl)parts.push(tq(rl,[[0,.18],[.24,.34],[.16,.26],[.12,.2],[0,.18]]));
  if(lu)parts.push(tq(lu,[[0,.08],[.22,.3],[.32,.42],[.2,.3],[0,.08]]));
  if(ll)parts.push(tq(ll,[[0,-.2],[-.38,-.5],[-.46,-.6],[-.3,-.45],[0,-.2]]));
  if(sp)parts.push(tq(sp,[[0,.08],[-.22,0],[-.34,0],[-.2,0],[0,.08]]));
  if(ra)parts.push(tq(ra,[[0,-.3],[-.9,-.5],[-1.1,-.6],[-.7,-.4],[0,-.3]]));
  if(la)parts.push(tq(la,[[0,-.2],[-.6,-.35],[-.8,-.45],[-.5,-.3],[0,-.2]]));
  if(parts.length){const clip=new THREE.AnimationClip('EL6_Tackle',.55,parts);const a=mixer.clipAction(clip);a.play();a.setEffectiveWeight(0);A.Tackle=a}
 }catch(e){}}
 let rleg=null;o.traverse(n=>{if(n.isBone&&/RightUpLeg/.test(n.name))rleg=n});
 g.add(blobShadow(.55,.62));/* v8: ~1.15m wide blob, was ~2.1m */

 const fbones=[];o.traverse(n=>{if(n.isBone&&/(Left|Right)(Foot|ToeBase)_/.test(n.name))fbones.push(n)});
 return{g,o,fbones,sc:s*vh,baseY:o.position.y,mixer,A,q:true,rleg,hex,ang:0,seed:kN,run:A.Run,walk:A.Walk,la:null,ra:null,hairStyle:HAIR_STYLES[hst],beard}}
function makeChar(hex,av,num){
 if(G.rp)return makeR(hex,av,num);
 if(G.qg)return makeQ(hex,av,num);
 const o=SU.clone(gltf.scene);
 o.traverse(n=>{if(n.isMesh){n.material=n.material.clone();const kt=kitTex(hex,av);n.material.map=kt;n.material.emissiveMap=kt;n.material.emissiveIntensity=.55;n.material.needsUpdate=true;n.frustumCulled=false}});
 const s=2.65*1.15/1.8;o.scale.set(s*(av?av.b:1),s*(av?av.h:1),s*(av?av.b:1));
 const g=new THREE.Group();g.add(o);o.traverse(n=>{if(n.isMesh)n.castShadow=QL>=1});
 const mixer=new THREE.AnimationMixer(o);
 const run=mixer.clipAction(gltf.animations.find(a=>a.name==='Run'));const walk=mixer.clipAction(gltf.animations.find(a=>a.name==='Walk'));
 run.play();walk.play();run.setEffectiveWeight(0);walk.setEffectiveWeight(1);
 let rleg=null,la=null,ra=null;o.traverse(n=>{if(n.isBone&&n.name==='RightUpLeg')rleg=n;if(n.isBone&&n.name==='LeftArm')la=n;if(n.isBone&&n.name==='RightArm')ra=n});
 const sh=blobShadow(0.55,.6);sh.position.y=.03;g.add(sh);
 return{g,mixer,run,walk,rleg,la,ra,sh,rotq:rleg?rleg.quaternion.clone():null,hex,ang:0}}
let idleT=0;
function calcIdle(){
 try{const o=SU.clone(gltf.scene);const m=new THREE.AnimationMixer(o);const a=m.clipAction(gltf.animations.find(x=>x.name==='Walk'));a.play();
  let lf,rf;o.traverse(n=>{if(n.isBone){if(n.name==='LeftFoot')lf=n;if(n.name==='RightFoot')rf=n}});
  const dur=a.getClip().duration;let best=1e9,bt=0;const v1=new THREE.Vector3(),v2=new THREE.Vector3();
  for(let i=0;i<40;i++){a.time=dur*i/40;m.update(0);o.updateMatrixWorld(true);lf.getWorldPosition(v1);rf.getWorldPosition(v2);
   const sep=Math.abs(v1.z-v2.z)+Math.abs(v1.x-v2.x)*.2+Math.abs(v1.y-v2.y)*2;if(sep<best){best=sep;bt=a.time}}
  idleT=bt}catch(e){idleT=0}}
function labelSprite(name,num){
 const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d');
 x.textAlign='center';x.lineJoin='round';x.lineWidth=7;x.strokeStyle='#000c';
 if(name){x.font='bold 30px sans-serif';x.strokeText(String(name).slice(0,12),128,42);x.fillStyle='#ffcf3a';x.fillText(String(name).slice(0,12),128,42)}
 x.font='bold 28px sans-serif';x.strokeText('#'+num,128,name?78:56);x.fillStyle='#fff';x.fillText('#'+num,128,name?78:56);
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));sp.scale.set(2.73,1.02,1);sp.position.y=3.41;/* v8: 2.2x0.82m label at 2.75m, was 4.19x1.57m at 3.39m */sp.renderOrder=9;return sp}
function pitchTex(detail,snow){
 const c=document.createElement('canvas');c.width=1024;c.height=1600;const x=c.getContext('2d');x.scale(1.6,1.6);
 for(let i=0;i<20;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?(snow?'#eef4fb':'#35a854'):(snow?'#dde8f3':'#1d7a36');x.fillRect(j*80,i*50,80,50)}for(let j=0;j<8;j++){const lg2=x.createLinearGradient(j*80,0,j*80+80,0);lg2.addColorStop(0,snow?'rgba(120,150,190,.12)':'rgba(0,0,0,.16)');lg2.addColorStop(.5,snow?'rgba(255,255,255,.18)':'rgba(255,255,230,.10)');lg2.addColorStop(1,snow?'rgba(120,150,190,.12)':'rgba(0,0,0,.16)');x.fillStyle=lg2;x.fillRect(j*80,0,80,1000)}const vg=x.createLinearGradient(0,0,0,1000);vg.addColorStop(0,snow?'rgba(150,175,205,.16)':'rgba(0,40,10,.28)');vg.addColorStop(.5,snow?'rgba(255,255,255,.10)':'rgba(255,255,220,.06)');vg.addColorStop(1,snow?'rgba(150,175,205,.16)':'rgba(0,40,10,.28)');x.fillStyle=vg;x.fillRect(0,0,640,1000)
 
 if(!snow)for(const gy of [0,1000]){const gg=x.createRadialGradient(320,gy,5,320,gy,150);gg.addColorStop(0,'rgba(120,95,50,.07)');gg.addColorStop(1,'rgba(120,95,50,0)');x.fillStyle=gg;x.fillRect(120,gy-150,400,300)}
 x.globalAlpha=snow?.07:.09;for(let i=0;i<9000;i++){x.fillStyle=snow?(Math.random()<.5?'#c9d8ea':'#ffffff'):(Math.random()<.5?'#000':'#cfe');x.fillRect(Math.random()*640,Math.random()*1000,2,2)}x.globalAlpha=1;
 /* snow relief: the flat white needs form, so bake soft drifts, wind ripples and trodden patches into the same canvas */
 if(snow){let sd=7;const R=()=>((sd=(sd*1103515245+12345)&0x7fffffff)/0x7fffffff);
  for(let i=0;i<26;i++){const cx=R()*680-20,cy=R()*1040-20,rx=45+R()*115,ry=28+R()*75,low=R()<.58;
   const g=x.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,low?'rgba(118,143,180,.26)':'rgba(255,255,255,.16)');
   g.addColorStop(.6,low?'rgba(126,150,186,.10)':'rgba(255,255,255,.06)');
   g.addColorStop(1,'rgba(0,0,0,0)');
   x.save();x.translate(cx,cy);x.scale(rx,ry);x.fillStyle=g;x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore()}
  for(let i=0;i<80;i++){const y=R()*1040-20,w2=70+R()*270,x0=R()*700-40;
   const g=x.createLinearGradient(x0,y,x0+w2,y);
   g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.11)');g.addColorStop(1,'rgba(255,255,255,0)');
   x.fillStyle=g;x.fillRect(x0,y,w2,1.5+R()*2.5)}
  [[320,70,200],[320,930,200],[320,500,130]].forEach(([cx,cy,rr])=>{const g=x.createRadialGradient(cx,cy,rr*.2,cx,cy,rr);
   g.addColorStop(0,'rgba(132,152,182,.16)');g.addColorStop(1,'rgba(132,152,182,0)');x.fillStyle=g;x.fillRect(cx-rr,cy-rr,rr*2,rr*2)});
  for(let i=0;i<15000;i++){x.globalAlpha=.05+R()*.10;x.fillStyle=R()<.5?'#b3c4da':'#ffffff';x.fillRect(R()*640,R()*1000,1.5+R()*2,1.5+R()*2)}x.globalAlpha=1}
 if(detail&&detail.image&&!snow){x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='soft-light';x.globalAlpha=.85;const im=detail.image;for(let ty=0;ty<4;ty++)for(let tx=0;tx<3;tx++)x.drawImage(im,tx*400,ty*420,400,420);x.restore();x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=.35;x.globalCompositeOperation='multiply';x.fillStyle='#fff';x.restore();x.scale(1.6,1.6)}
 x.strokeStyle=snow?'#7d93adcc':'#ffffffcc';x.lineWidth=snow?5:4;x.strokeRect(4,4,632,992);x.beginPath();x.moveTo(0,500);x.lineTo(640,500);x.stroke();x.beginPath();x.arc(320,500,87,0,7);x.stroke();
 /* real proportions at 9.53 units/m: 18-yard box 40.32x16.5 m, 6-yard box 18.32x5.5 m */
 x.strokeRect(128,0,384,157);x.strokeRect(128,843,384,157);x.strokeRect(232.5,0,175,52);x.strokeRect(232.5,948,175,52);
 x.beginPath();x.arc(320,500,4,0,7);x.fill();x.lineWidth=3;x.beginPath();x.arc(320,105,87,.41,Math.PI-.41);x.stroke();x.beginPath();x.arc(320,895,87,Math.PI+.41,2*Math.PI-.41);x.stroke();[[0,0,0],[640,0,.5],[640,1000,1],[0,1000,1.5]].forEach(([cx,cy,a])=>{x.beginPath();x.arc(cx,cy,14,a*Math.PI,(a+.5)*Math.PI);x.stroke()});x.beginPath();x.arc(320,105,3,0,7);x.fill();x.beginPath();x.arc(320,895,3,0,7);x.fill();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function ballTex(){const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#f4f6f8';x.fillRect(0,0,256,128);const pent=(cx,cy,r,col)=>{x.fillStyle=col;x.beginPath();for(let k=0;k<5;k++){const a=-Math.PI/2+k*2*Math.PI/5;const px=cx+r*Math.cos(a),py=cy+r*Math.sin(a);k?x.lineTo(px,py):x.moveTo(px,py)}x.closePath();x.fill()};for(let i=0;i<6;i++){pent(22+i*44,32,15,'#14181f');pent(44+i*44,92,15,'#14181f');pent(22+i*44,32,6,'#e8b94a')}x.strokeStyle='rgba(20,24,31,.35)';for(let i=0;i<6;i++){x.beginPath();x.moveTo(22+i*44,32);x.lineTo(44+i*44,92);x.stroke()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const GOAL_METERS={width:7.32,height:2.44,depth:2.2};/* v6: visual goal = engine goal (was 8.6x2.9, shots passed through posts) */
const FIELD_UNITS_PER_METER=(PW*SC)/68;
let netTex=null;
function getNetTex(){if(netTex)return netTex;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
 x.clearRect(0,0,64,64);
 x.strokeStyle='rgba(255,255,255,.96)';x.lineWidth=4.6;x.beginPath();x.moveTo(1.6,0);x.lineTo(1.6,64);x.moveTo(0,1.6);x.lineTo(64,1.6);x.stroke();
 x.strokeStyle='rgba(210,220,230,.55)';x.lineWidth=1.4;x.beginPath();x.moveTo(32,0);x.lineTo(32,64);x.moveTo(0,32);x.lineTo(64,32);x.stroke();
 netTex=new THREE.CanvasTexture(c);netTex.wrapS=netTex.wrapT=THREE.RepeatWrapping;netTex.anisotropy=4;netTex.premultiplyAlpha=false;return netTex}
function goalMesh(z,dir){
 const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:0xf2f5f8,roughness:.32,metalness:.05});
 const w=GOAL_METERS.width*FIELD_UNITS_PER_METER,h=GOAL_METERS.height*FIELD_UNITS_PER_METER,d=GOAL_METERS.depth*FIELD_UNITS_PER_METER,pr=.07*FIELD_UNITS_PER_METER;
 [-w/2,w/2].forEach(x=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(pr,pr,h,10),m);p.position.set(x,h/2,0);g.add(p);const bk=new THREE.Mesh(new THREE.CylinderGeometry(pr*.6,pr*.6,h,8),m);bk.position.set(x,h/2,dir*d);g.add(bk)});
 const bar=new THREE.Mesh(new THREE.CylinderGeometry(pr,pr,w,10),m);bar.rotation.z=Math.PI/2;bar.position.y=h;g.add(bar);
 const bb=new THREE.Mesh(new THREE.CylinderGeometry(pr*.6,pr*.6,w,8),m);bb.rotation.z=Math.PI/2;bb.position.set(0,h,dir*d);g.add(bb);
 const mk=(pw,ph,rx,ry,pos)=>{const st=.55,pos3=[],nx=Math.max(1,Math.round(pw/st)),ny=Math.max(1,Math.round(ph/st));
  for(let i=0;i<=nx;i++){const x=-pw/2+pw*i/nx;pos3.push(x,-ph/2,0,x,ph/2,0)}
  for(let j=0;j<=ny;j++){const y=-ph/2+ph*j/ny;pos3.push(-pw/2,y,0,pw/2,y,0)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos3,3));
  const lm=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.6,depthWrite:false});
  const l=new THREE.LineSegments(geo,lm);l.rotation.x=rx;l.rotation.y=ry;l.position.set(pos[0],pos[1],pos[2]);g.add(l);return l};
 const back=mk(w,h,0,0,[0,h/2,dir*d]);
 mk(d,h,0,Math.PI/2,[-w/2,h/2,dir*d/2]);
 mk(d,h,0,Math.PI/2,[w/2,h/2,dir*d/2]);
 mk(w,d,-Math.PI/2,0,[0,h,dir*d/2]);
 g.userData.back=back;g.userData.d=d;g.userData.dir=dir;g.userData.frameMat=m;back.userData.base=back.geometry.attributes.position.array.slice();
 g.position.set(PW/2*SC,0,z);(G._goals=G._goals||[]).push(g);return g}
G.dbg=()=>pl;
G.__feet=function(){try{const M=curKey;if(!M)return null;const c=pl[M.ctrl];if(!c||!c.fbones)return null;const v=new THREE.Vector3();return {b:[c.g.position.x,c.g.position.z],f:c.fbones.map(fb=>{fb.getWorldPosition(v);return [v.x,v.y,v.z]})}}catch(e){return null}};G.camObj=()=>cam;G.scene=()=>scene;G.T=THREE;function crowdTexture(seed){
 const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#2b3550';x.fillRect(0,0,256,128);
 const cols=['#aeb8c8','#6e3a40','#33507e','#8a7a52','#46685a','#8b95a8','#7a5c44','#4c4464'];
 let r=seed*9301+49297;const rnd=()=>{r=(r*9301+49297)%233280;return r/233280};
 for(let y=4;y<128;y+=7){x.fillStyle='#4a5470';x.fillRect(0,y+5,256,2);for(let xx=(y%14?3:0);xx<256;xx+=7){x.fillStyle='#3a4258';x.fillRect(xx,y+3,5,4);x.fillStyle=cols[Math.floor(rnd()*cols.length)];x.fillRect(xx,y+1,6,4);x.fillStyle='#e8c4a0';x.fillRect(xx+1,y-1,4,3)}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
function stadiumCrowdTex(){
 const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');
 x.fillStyle='#10131f';x.fillRect(0,0,512,256);
 const SH=['#aeb8c8','#6e3a40','#33507e','#8a7a52','#46685a','#8b95a8','#7a5c44','#4c4464','#6e4a56','#3f6664','#3d3654','#39482f'];
 const SK=['#f1c8a5','#d9a07a','#b9794f','#8a5a3a','#5e3b25'];
 let r=1234567;const rnd=()=>{r=(r*1103515245+12345)%2147483648;return r/2147483648};
 for(let row=0;row<24;row++){const y=row*10.5+2;const off=row%2?4:0;
  for(let px=off;px<512;px+=8){if(rnd()<.06)continue;
   x.fillStyle='#000';x.globalAlpha=.25;x.fillRect(px-1,y+7,7,3);x.globalAlpha=1;
   x.fillStyle=SH[(rnd()*SH.length)|0];x.fillRect(px,y+3,6,5);
   x.fillStyle=SK[(rnd()*SK.length)|0];x.fillRect(px+1,y,4,3)}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
function adTexture(txt){const c=document.createElement('canvas');c.width=1024;c.height=64;const x=c.getContext('2d');
 const cols=[['#111','#ffd21a'],['#00c8e6','#06212a'],['#ffd21a','#111'],['#111','#00c8e6']];const tx=['MASIRET NAGM','\u0645\u0633\u064a\u0631\u0629 \u0646\u062c\u0645','\u0643\u0623\u0633 \u0627\u0644\u0623\u0633\u0627\u0637\u064a\u0631','MASIRET NAGM'];
 for(let i=0;i<4;i++){x.fillStyle=cols[i][0];x.fillRect(i*256,0,256,64);x.fillStyle=cols[i][1];x.font='bold 30px sans-serif';x.textAlign='center';x.fillText(tx[i],i*256+128,43)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
/* v8 ad boards on the ground, outside the net: 4.0u=3.2m behind each goal
   line (net back is at 2.73u; the old 2.2u boards sat INSIDE the net) and
   3.4u=2.7m outside each touchline, dugouts behind them. The old floating
   second ring at y=2.0 (stadiumDecor) is deleted. One set for both the
   stadium.glb path (its perimeter boards are hidden) and the fallback. */
function addAdBoards(L,Wd){
 if(G._adBoards||!scene)return;G._adBoards=1;
 const mkBoard=(w,x,z,ry)=>{
  const t=adTexture('LEGEND CUP');t.wrapS=THREE.RepeatWrapping;t.repeat.set(Math.max(1,Math.round(w/22)),1);
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,1.1,.25),new THREE.MeshBasicMaterial({map:t}));
  b.position.set(x,.55,z);b.rotation.y=ry;scene.add(b)};
 mkBoard(L+8,L/2,-4.0,0);mkBoard(L+8,L/2,Wd+4.0,Math.PI);
 mkBoard(Wd+8,-3.4,Wd/2,Math.PI/2);mkBoard(Wd+8,L+3.4,Wd/2,-Math.PI/2);
}
function buildStadium(){
 const L=PW*SC,Wd=PH*SC;
 addAdBoards(L,Wd);
 // stands: sloped planes with crowd texture, two tiers + roof
 const mk=(w,h,px,py,pz,ry,rx,seed)=>{const t=crowdTexture(seed);t.repeat.set(w/3.6,h/2.0);/* v8 denser crowd */crowdTex.push(t);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,color:0xffffff,side:THREE.DoubleSide}));m.position.set(px,py,pz);m.rotation.set(rx,ry,0,'YXZ');scene.add(m);return m};
 const slope=.62;
 // long sides (x = -k, x = L+k)
 for(let tier=0;tier<2;tier++){const off=4.5+tier*8,hgt=3+tier*8;/* v8 stands closer */
  mk(Wd+24,9,-off,hgt,Wd/2,Math.PI/2,-slope,tier*3+1);
  mk(Wd+24,9,L+off,hgt,Wd/2,-Math.PI/2,-slope,tier*3+2);
  mk(L+24,9,L/2,hgt,-off,0,-slope,tier*3+3);
  mk(L+24,9,L/2,hgt,Wd+off,Math.PI,-slope,tier*3+4)}
 // corner stands (close the bowl)
 for(let tier=0;tier<2;tier++){const off=4.5+tier*8,hgt=3+tier*8;
  [[-off,-off,Math.PI/4],[L+off,-off,-Math.PI/4],[-off,Wd+off,3*Math.PI/4],[L+off,Wd+off,-3*Math.PI/4]].forEach(([x,z,ry],i)=>mk(off*1.5+10,9,x,hgt,z,ry,-slope,tier*7+i+10))}
 // roof rim lights (steel white edge) and concourse fascia
 const rimM=new THREE.MeshBasicMaterial({color:0xe9eef5});
 [[L/2,-10,L+34,.5],[L/2,Wd+10,L+34,.5]].forEach(([x,z,w])=>{const r=new THREE.Mesh(new THREE.BoxGeometry(w,.5,.5),rimM);r.position.set(x,18.6,z);scene.add(r)});
 [[-10],[L+10]].forEach(([x])=>{const r=new THREE.Mesh(new THREE.BoxGeometry(.5,.5,Wd+34),rimM);r.position.set(x,18.6,Wd/2);scene.add(r)});
 // dark shells + roofs behind the crowd
 const shell=new THREE.MeshStandardMaterial({color:0x27314e,roughness:.85,metalness:.05});
 const roof=(w,d,x,z)=>{const r=new THREE.Mesh(new THREE.BoxGeometry(w,.6,d),shell);r.position.set(x,19,z);scene.add(r)};
 roof(10,Wd+30,-13.5,Wd/2);roof(10,Wd+30,L+13.5,Wd/2);roof(L+30,10,L/2,-13.5);roof(L+30,10,L/2,Wd+13.5);
 // concrete fascia at the foot of the stands so the wall does not read as a black slab
 {const fascia=new THREE.MeshStandardMaterial({color:0x5a6478,roughness:.95});
  const band=(w,d,x,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,1.5,d),fascia);m.position.set(x,1.1,z);scene.add(m)};
  band(L+34,.7,L/2,-4.6);band(L+34,.7,L/2,Wd+4.6);band(.7,Wd+34,-4.6,Wd/2);band(.7,Wd+34,L+4.6,Wd/2)}
 // LED ring band, big screens, camera flashes
 const ledC=document.createElement('canvas');ledC.width=1024;ledC.height=32;const lx=ledC.getContext('2d');lx.fillStyle='#050505';lx.fillRect(0,0,1024,32);const lg=lx.createLinearGradient(0,0,1024,0);['#19e3ff','#c6ff3d','#ff3df0','#ffd23f','#19e3ff'].forEach((c,i)=>lg.addColorStop(i/4,c));lx.fillStyle=lg;lx.font='bold 22px sans-serif';for(let i=0;i<4;i++)lx.fillText('★ LEGEND CUP ★ كأس الأساطير ★',i*256,23);
 const ledT=new THREE.CanvasTexture(ledC);ledT.wrapS=THREE.RepeatWrapping;ledT.colorSpace=THREE.SRGBColorSpace;G.led=ledT;
 const ledM=new THREE.MeshBasicMaterial({map:ledT});
 [[L/2,-7.5,L+30,0],[L/2,Wd+7.5,L+30,0]].forEach(([x,z,w])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,.8,.2),ledM);b.position.set(x,6.2,z);scene.add(b)});
 [[-7.5],[L+7.5]].forEach(([x])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(.2,.8,Wd+30),ledM);b.position.set(x,6.2,Wd/2);scene.add(b)});
 const scC=document.createElement('canvas');scC.width=256;scC.height=96;const sx=scC.getContext('2d');sx.fillStyle='#0a1630';sx.fillRect(0,0,256,96);sx.fillStyle='#c6ff3d';sx.font='bold 34px sans-serif';sx.textAlign='center';sx.fillText('LEGEND CUP',128,44);sx.fillStyle='#19e3ff';sx.font='bold 22px sans-serif';sx.fillText('كأس الأساطير',128,78);
 const scT=new THREE.CanvasTexture(scC);scT.colorSpace=THREE.SRGBColorSpace;
 [[L/2,15,-11.5,0],[L/2,15,Wd+11.5,Math.PI]].forEach(([x,y,z,ry])=>{const s=new THREE.Mesh(new THREE.PlaneGeometry(22,8.2),new THREE.MeshBasicMaterial({map:scT}));s.position.set(x,y,z);s.rotation.y=ry;scene.add(s)});
 { const n=90,pos=new Float32Array(n*3);const cp=[];for(let i=0;i<n;i++){const side=i%4,t=Math.random(),h=2+Math.random()*16,off=7+h*.55;let x,z;if(side===0){x=-off;z=t*Wd}else if(side===1){x=L+off;z=t*Wd}else if(side===2){z=-off;x=t*L}else{z=Wd+off;x=t*L}pos.set([x,h,z],i*3)}
  const gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.BufferAttribute(pos,3));G.flashM=new THREE.PointsMaterial({color:0xffffff,size:1.6,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});G.flashP=new THREE.Points(gm,G.flashM);G.flashP.frustumCulled=false;scene.add(G.flashP);G.flashPos=pos}
 // floodlight towers
 const lampM=new THREE.MeshBasicMaterial({color:0xffffff});const poleM=new THREE.MeshStandardMaterial({color:0x888e9a});
 [[-11,-11],[L+11,-11],[-11,Wd+11],[L+11,Wd+11]].forEach(([x,z])=>{
  const p=new THREE.Mesh(new THREE.CylinderGeometry(.5,.8,30),poleM);p.position.set(x,15,z);scene.add(p);
  const pan=new THREE.Mesh(new THREE.BoxGeometry(7,4.5,.6),lampM);pan.position.set(x,31,z);pan.lookAt(L/2,0,Wd/2);scene.add(pan);
  const glow=new THREE.Mesh(new THREE.PlaneGeometry(14,10),new THREE.MeshBasicMaterial({color:0xcfe4ff,transparent:true,opacity:.25,depthWrite:false,blending:THREE.AdditiveBlending}));glow.position.set(x,31,z);glow.lookAt(L/2,31,Wd/2);scene.add(glow)});
 // corner-flag fallbacks (removed once the CC0 corner-flag prop loads)
 G._flagFallbacks=G._flagFallbacks||[];
 [[0,0],[L,0],[0,Wd],[L,Wd]].forEach(([x,z])=>{const f=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,1.8),new THREE.MeshBasicMaterial({color:0xffe14a}));f.position.set(x,.9,z);scene.add(f);G._flagFallbacks.push(f)})}

/* v8: stadiumDecor's floating ad ring (y=2.0) deleted; ground boards only. */
function wearOverlay(L,Wd){
 const c=document.createElement('canvas');c.width=512;c.height=768;const x=c.getContext('2d');let r=987654;const rnd=()=>{r=(r*1103515245+12345)%2147483648;return r/2147483648};
 const blob=(cx,cy,rad,col,a)=>{const gr=x.createRadialGradient(cx,cy,0,cx,cy,rad);gr.addColorStop(0,col.replace('A',a));gr.addColorStop(1,col.replace('A',0));x.fillStyle=gr;x.beginPath();x.arc(cx,cy,rad,0,7);x.fill()};
 const D='rgba(120,80,38,A)',L2='rgba(190,205,110,A)';
 [[256,40],[256,728]].forEach(([cx,cy])=>{blob(cx,cy,120,D,.06);blob(cx,cy+(cy<300?60:-60),90,D,.04)});
 blob(256,384,70,D,.07);blob(256,384,140,D,.03);
 [[256,150],[256,618]].forEach(([cx,cy])=>blob(cx,cy,26,D,.65));
 for(let i=0;i<46;i++){blob(20+rnd()*472,20+rnd()*728,16+rnd()*46,rnd()<.6?D:L2,.12+rnd()*.2)}
 for(let i=0;i<10;i++){blob(rnd()<.5?30:482,60+rnd()*650,40+rnd()*40,D,.28)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(L*.93,Wd*.96),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 m.rotation.x=-Math.PI/2;m.position.set(L/2,.2,Wd/2);m.renderOrder=1;return m}

/* ================= EL6 ring stadium (procedural, lofted) ================= */
function el6Tex(w,h,draw,rep){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}
 return t;
}
let _glowTex=null;
function gfxGlowTex(){if(_glowTex)return _glowTex;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,2,64,64,62);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);_glowTex=new THREE.CanvasTexture(c);return _glowTex}
function buildRingStadium(L,Wd){
 const a=L/2, b=Wd/2, TAU=Math.PI*2;
 const A=a+8, B=b+7;/* v8: first row ~6.5m from touchline / ~5.6m behind goal (was 14.5m/12.1m of empty apron) */
 const ell=(th,r,y)=>new THREE.Vector3((A+r)*Math.cos(th), y, (B+r)*Math.sin(th));
 const acc=new Map();
 function ring(prof,mat,uRep,N){
  N=N||96;
  let e=acc.get(mat);if(!e){e={pos:[],uv:[],idx:[]};acc.set(mat,e)}
  const M=prof.length,vs=[0];
  for(let j=1;j<M;j++)vs.push(vs[j-1]+Math.hypot(prof[j][0]-prof[j-1][0],prof[j][1]-prof[j-1][1]));
  const base=e.pos.length/3;
  for(let i=0;i<=N;i++){const th=i/N*TAU;for(let j=0;j<M;j++){const p=ell(th,prof[j][0],prof[j][1]);e.pos.push(p.x,p.y,p.z);e.uv.push(i/N*uRep,vs[j]/2.2)}}
  for(let i=0;i<N;i++)for(let j=0;j<M-1;j++){const q=base+i*M+j,w2=base+(i+1)*M+j;e.idx.push(q,w2,q+1,w2,w2+1,q+1)}
 }
 const crowdT=el6Tex(512,256,(c,w,h)=>{
  c.fillStyle='#141e33';c.fillRect(0,0,w,h);
  const cols=['#33507e','#aeb8c8','#6e3a40','#8a7a52','#46648c','#4c6a52','#8a6a52','#c2cad8'];
  for(let row=0;row<16;row++){
   const y=8+row*15.5;
   c.fillStyle='rgba(255,255,255,.05)';c.fillRect(0,y+11,w,1.5);
   for(let x=0;x<84;x++){
    const px=x*6+((row%2)*3)+Math.random()*2, py=y+Math.random()*2;
    c.fillStyle=cols[(Math.random()*cols.length)|0];
    c.beginPath();c.ellipse(px,py,3.2,3.9,0,0,6.3);c.fill();
    c.fillStyle='rgba(28,38,70,.85)';c.fillRect(px-3,py+3,6,6);
   }
  }
 },null);
 crowdTex.push(crowdT);
 const crowdM=new THREE.MeshBasicMaterial({map:crowdT,color:0x9fb0c8});
 const darkM=new THREE.MeshLambertMaterial({color:0x2b3a5c,side:THREE.DoubleSide});
 const concM=new THREE.MeshLambertMaterial({color:0x555f6b,side:THREE.DoubleSide});
 const oliveM=new THREE.MeshLambertMaterial({color:0x49523c,side:THREE.DoubleSide});
 const steelM=new THREE.MeshLambertMaterial({color:0x9aa4b1,side:THREE.DoubleSide});
 const neonM=new THREE.MeshBasicMaterial({color:0x3b8cff});G.neonM=neonM;G._neonBase=new THREE.Color(0x3b8cff);
 const lampM=new THREE.MeshBasicMaterial({color:0xe8f2ff});
 const grp=new THREE.Group();grp.position.set(L/2,0,Wd/2);
 // two tiers
  ring([[0,1.6],[16,11]],crowdM,58,96);/* v8 denser crowd texture */
  ring([[16,11],[18.5,11.8]],concM,26,96);
  ring([[18.5,11.8],[18.5,13]],darkM,26,96);
  ring([[18.5,13],[34,25]],crowdM,72,96);
  ring([[34,25],[36,26]],concM,26,96);
  ring([[36,26],[36,27.4]],darkM,26,96);
  ring([[18.4,12.6],[18.4,13.1]],neonM,44,96);
  ring([[35.9,26.9],[35.9,27.5]],neonM,44,96);
 // facade
  ring([[38.5,0],[38.5,28]],concM,30,72);
  ring([[38.6,4],[38.6,10]],oliveM,30,72);
  ring([[38.6,16],[38.6,22]],oliveM,30,72);
  ring([[38.7,1.4],[38.7,2.2]],neonM,44,96);
  ring([[38.7,26.6],[38.7,27.4]],neonM,44,96);
 // canopy + lighting ring
  ring([[18,30.5],[38.5,27.4]],steelM,30,96);
  ring([[18,29.7],[18,30.9]],neonM,44,96);
  ring([[30,28.4],[30,29.1]],lampM,36,96);
 acc.forEach((e,mat)=>{
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(e.pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(e.uv,2));
  g.setIndex(e.idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.matrixAutoUpdate=false;m.updateMatrix();grp.add(m);
 });
 const detail=new THREE.Group();grp.add(detail);
 const dm=new THREE.Object3D();
 // roof trusses
 const NR=64,truss=new THREE.InstancedMesh(new THREE.BoxGeometry(.6,.6,1),steelM,NR);
 for(let i=0;i<NR;i++){const th=i/NR*TAU,p1=ell(th,18,30.5),p2=ell(th,38.5,27.4);
  dm.position.copy(p1).add(p2).multiplyScalar(.5);dm.lookAt(p2.x,p2.y,p2.z);dm.scale.set(1,1,p1.distanceTo(p2));dm.updateMatrix();truss.setMatrixAt(i,dm.matrix)}
 truss.instanceMatrix.needsUpdate=true;detail.add(truss);
 // instanced seats on the lower tier
 const rows=9,perRing=200;
 const seat=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,.3,.5),new THREE.MeshLambertMaterial({color:0x1f4fd0}),rows*perRing);
 let si=0;
 for(let r=0;r<rows;r++){
  const rad=1.2+r*1.65, yy=1.6+(11-1.6)*(rad/16);
  for(let k=0;k<perRing;k++){const th=k/perRing*TAU,p=ell(th,rad,yy);
   dm.position.copy(p);dm.rotation.set(0,-th,0);dm.scale.set(1,1,1);dm.updateMatrix();seat.setMatrixAt(si++,dm.matrix)}
 }
 seat.instanceMatrix.needsUpdate=true;detail.add(seat);
 // floodlight towers
 [[1,1],[-1,1],[1,-1],[-1,-1]].forEach(([sx,sz])=>{
  const px=sx*(A+12), pz=sz*(B+10);
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(.6,.95,42,8),steelM);
  mast.position.set(px,21,pz);grp.add(mast);
  const head=new THREE.Mesh(new THREE.BoxGeometry(10,5,.8),darkM);
  head.position.set(px,42.5,pz);head.lookAt(0,12,0);grp.add(head);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(9.4,4.4),lampM);
  face.position.set(px,42.5,pz);face.lookAt(0,12,0);face.translateZ(.45);grp.add(face);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(17,46,20,1,true),new THREE.MeshBasicMaterial({color:0xbcd6ff,transparent:true,opacity:.055,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  cone.position.set(px*.55,22,pz*.55);cone.lookAt(0,0,0);cone.rotateX(-Math.PI/2);grp.add(cone);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:gfxGlowTex(),color:0xd8ecff,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));
  glow.scale.set(34,20,1);glow.position.set(px,42.5,pz);grp.add(glow);
 });
 // EL6 logo textures
 const logoT=el6Tex(512,288,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#07123a');g.addColorStop(.5,'#12308f');g.addColorStop(1,'#050b24');
  c.fillStyle=g;c.fillRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#e4f1ff';c.font='italic 900 150px Arial Black,Arial,sans-serif';c.fillText('EL6',w/2,h*.46);
  c.fillStyle='#7fb4ff';c.font='italic 34px Georgia,serif';c.fillText('BE A LEGEND',w/2,h*.78);
 });
 const scrM=new THREE.MeshBasicMaterial({map:logoT});
 // centre-hung jumbotron under the roof
 const jum=new THREE.Group();
 const jbox=new THREE.Mesh(new THREE.BoxGeometry(15,8.6,15),darkM);jum.add(jbox);
 [[0,7.55,0,0],[-7.55,0,Math.PI/2,0],[7.55,0,-Math.PI/2,0],[0,-7.55,Math.PI,0]].forEach(([x,z,ry])=>{
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(14.4,7.6),scrM);
  if(Math.abs(x)>1){sc.position.set(x,0,0);sc.rotation.y=ry}else{sc.position.set(0,0,z);sc.rotation.y=ry}
  jum.add(sc);
 });
 jum.position.set(0,27,0);detail.add(jum);
 // EL6 banners on the upper-tier wall, facing the pitch
 const banT=el6Tex(128,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#12308f');g.addColorStop(1,'#060c22');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.fillStyle='#e8b94a';c.font='900 46px Arial';c.textAlign='center';c.fillText('EL6',w/2,92);
  c.fillStyle='#9fc4ff';c.font='bold 19px Arial';c.fillText('BE A LEGEND',w/2,130);
  c.strokeStyle='#2f6fd0';c.lineWidth=5;c.strokeRect(7,7,w-14,h-14);
 });
 const ban=new THREE.InstancedMesh(new THREE.PlaneGeometry(2.8,4.6),new THREE.MeshBasicMaterial({map:banT,side:THREE.DoubleSide}),30);
 for(let i=0;i<30;i++){const th=i/30*TAU,p=ell(th,18.35,12.35);
  dm.position.copy(p);dm.lookAt(0,12.35,0);dm.scale.set(1,1,1);dm.updateMatrix();ban.setMatrixAt(i,dm.matrix)}
 ban.instanceMatrix.needsUpdate=true;detail.add(ban);
 // player tunnels + logo floor at both ends
 const logoFloor=el6Tex(256,256,(c,w,h)=>{
  c.fillStyle='#0a1030';c.fillRect(0,0,w,h);
  c.strokeStyle='#2f80ff';c.lineWidth=6;c.beginPath();c.arc(w/2,h/2,w*.42,0,Math.PI*2);c.stroke();
  c.fillStyle='#e8b94a';c.font='900 74px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('EL6',w/2,h/2);
 });
 [[0,-1],[0,1]].forEach(([dx,dz])=>{
  const mouth=new THREE.Mesh(new THREE.BoxGeometry(7,4.6,3),darkM);
  mouth.position.set(0,2.3,dz*(Wd/2+9));grp.add(mouth);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshBasicMaterial({map:logoFloor}));
  fl.rotation.x=-Math.PI/2;fl.position.set(0,.06,dz*(Wd/2+5.5));grp.add(fl);
 });
 // night blue light
 const rim=new THREE.DirectionalLight(0x6f9dff,.5);rim.position.set(-70,45,-55);grp.add(rim);
 const rim2=new THREE.DirectionalLight(0x9fc0ff,.28);rim2.position.set(80,35,65);grp.add(rim2);
 // ---- real low-poly spectators (instanced, two draw calls per tier) ----
 try{
  const rnd=Math.random;
  const skin=[0xe8b98f,0xd6a077,0xb87b52,0x8d5a38,0x5e3a24];
  const kitA=[0x33507e,0x1b3fa0,0xd6dce8,0x8b95a8,0x2b3a5c];
  const kitB=[0x8a3a44,0xb99a4a,0x3d6b52,0xd6dce8,0xa87a5a];
  const mkTier=(r0,y0,r1,y1,rows,per)=>{
   const N=rows*per;
   const body=new THREE.InstancedMesh(new THREE.BoxGeometry(.46,1.02,.28),new THREE.MeshLambertMaterial({emissive:0x151b2b}),N);
   const shoul=new THREE.InstancedMesh(new THREE.BoxGeometry(.64,.22,.32),new THREE.MeshLambertMaterial({emissive:0x151b2b}),N);
   const head=new THREE.InstancedMesh(new THREE.SphereGeometry(.145,6,4),new THREE.MeshLambertMaterial({emissive:0x201a18}),N);/* v8: cheaper heads fund 260/row */
   const dm2=new THREE.Object3D();const cA=new THREE.Color(),cB=new THREE.Color();
   let i=0;
   for(let r=0;r<rows;r++){
    const t=(r+1)/rows, rad=r0+(r1-r0)*t, yy=y0+(y1-y0)*t;
    for(let k=0;k<per;k++){
     const th=(k/per)*TAU+((r%2)*.5/per)*TAU+rnd()*0.02;
     const p=ell(th,rad+rnd()*.5,yy+rnd()*.25);
     const sc=.78+rnd()*.22;/* v8: seated spectator ~0.9-1.1m head height, was up to 1.7m giants */
     dm2.rotation.set(0,-th+Math.PI/2,0);
     dm2.scale.set(sc,sc,sc);
     dm2.position.set(p.x,p.y+.52*sc,p.z);dm2.updateMatrix();body.setMatrixAt(i,dm2.matrix);
     dm2.position.set(p.x,p.y+1.06*sc,p.z);dm2.updateMatrix();shoul.setMatrixAt(i,dm2.matrix);
     dm2.position.set(p.x,p.y+1.26*sc,p.z);dm2.updateMatrix();head.setMatrixAt(i,dm2.matrix);
     const team=rnd()<.62?0:1;
     cA.setHex((team?kitB:kitA)[(rnd()*5)|0]);
     if(rnd()<.12)cA.setHex(0x22283a);
     cA.offsetHSL(0,0,(rnd()-.5)*.13);
     body.setColorAt(i,cA);shoul.setColorAt(i,cA);
     cB.setHex(skin[(rnd()*skin.length)|0]);head.setColorAt(i,cB);
     i++;
    }
   }
   body.instanceMatrix.needsUpdate=true;shoul.instanceMatrix.needsUpdate=true;head.instanceMatrix.needsUpdate=true;
   if(body.instanceColor)body.instanceColor.needsUpdate=true;if(shoul.instanceColor)shoul.instanceColor.needsUpdate=true;if(head.instanceColor)head.instanceColor.needsUpdate=true;
   const g=new THREE.Group();g.add(body);g.add(shoul);g.add(head);grp.add(g);return g;
  };
  const lower=mkTier(1.6,1.9,15.4,10.6,14,260);/* v8: 260/row, was 170 (one fan per 2.3m) */
  const upper=mkTier(19.0,13.6,33.4,24.4,14,260);
  G.crowdGroups=[lower,upper];
  G.crowdBase=0;
 }catch(e){window.__crowdErr=String(e&&e.message||e)}
 G.stadDetail=detail;
 G.stadLod=v=>{detail.visible=!!v};
 return {grp,detail,center:new THREE.Vector3(L/2,0,Wd/2)};
}

/* v8 CC0 props from assets/props/ (3dassets.dev football club grounds pack,
   CC0 1.0, see CREDITS.txt). Models are authored in real metres with the
   origin on the ground, so one uniform scale of FIELD_UNITS_PER_METER
   (1.241 scene units per metre, same as the goal/ball) puts them at true
   size next to the players: corner flag 1.525m, cone 0.345m, dugout unit
   4.0x2.18m (two units = an 8m bench), floodlight mast 12.35m, scoreboard
   4x4m scaled x1.5 to a 6m board. Front faces +Z in the source files
   (scoreboard/floodlight panels offset +Z, dugout back panel offset -Z,
   corner flag flies toward +X). Any prop that fails to load is skipped;
   the cylinder corner-flag fallbacks stay until the real flag arrives. */
async function loadStadiumProps(){
 if(G._props||!scene)return;G._props=1;
 const L=PW*SC,Wd=PH*SC,U=FIELD_UNITS_PER_METER;
 const names=['corner-flag','dugout','scoreboard','floodlight','cone'];
 const B64={"corner-flag": "Z2xURgIAAAAIGQAALAkAAEpTT057ImFzc2V0Ijp7ImdlbmVyYXRvciI6IjNkYXNzZXRzLmRldiBpbmdlc3QiLCJ2ZXJzaW9uIjoiMi4wIn0sImFjY2Vzc29ycyI6W3sidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MTQ0LCJtYXgiOlszMjc2Nyw0MDk2LDMyNzY3XSwibWluIjpbLTMyNzY3LC00MDk2LC0zMjc2N10sIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjAsImJ5dGVPZmZzZXQiOjB9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MTQ0LCJub3JtYWxpemVkIjp0cnVlLCJidWZmZXJWaWV3IjowLCJieXRlT2Zmc2V0Ijo4fSx7InR5cGUiOiJWRUMzIiwiY29tcG9uZW50VHlwZSI6NTEyMiwiY291bnQiOjE0NCwibWF4IjpbNjU2LDMyNzY3LDY1Nl0sIm1pbiI6Wy02NTYsLTMyNzY3LC02NTZdLCJub3JtYWxpemVkIjp0cnVlLCJidWZmZXJWaWV3IjoxLCJieXRlT2Zmc2V0IjowfSx7InR5cGUiOiJWRUMzIiwiY29tcG9uZW50VHlwZSI6NTEyMiwiY291bnQiOjM2LCJtYXgiOlszMjc2NywyNTQ4NywxMDkyXSwibWluIjpbLTMyNzY3LC0yNTQ4NywtMTA5Ml0sIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjIsImJ5dGVPZmZzZXQiOjB9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MzYsIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjIsImJ5dGVPZmZzZXQiOjh9XSwiYnVmZmVyVmlld3MiOlt7ImJ1ZmZlciI6MCwiYnl0ZU9mZnNldCI6MCwiYnl0ZUxlbmd0aCI6MjMwNCwiYnl0ZVN0cmlkZSI6MTYsInRhcmdldCI6MzQ5NjJ9LHsiYnVmZmVyIjowLCJieXRlT2Zmc2V0IjoyMzA0LCJieXRlTGVuZ3RoIjoxMTUyLCJieXRlU3RyaWRlIjo4LCJ0YXJnZXQiOjM0OTYyfSx7ImJ1ZmZlciI6MCwiYnl0ZU9mZnNldCI6MzQ1NiwiYnl0ZUxlbmd0aCI6NTc2LCJieXRlU3RyaWRlIjoxNiwidGFyZ2V0IjozNDk2Mn1dLCJidWZmZXJzIjpbeyJieXRlTGVuZ3RoIjo0MDMyfV0sIm1hdGVyaWFscyI6W3sibmFtZSI6Im1ldGFsIiwicGJyTWV0YWxsaWNSb3VnaG5lc3MiOnsiYmFzZUNvbG9yRmFjdG9yIjpbMC4xLDAuMTQsMC4xNywxXSwicm91Z2huZXNzRmFjdG9yIjowLjUsIm1ldGFsbGljRmFjdG9yIjowLjU1fX0seyJuYW1lIjoid2hpdGUiLCJwYnJNZXRhbGxpY1JvdWdobmVzcyI6eyJiYXNlQ29sb3JGYWN0b3IiOlswLjkxLDAuOTEsMC44NCwxXSwicm91Z2huZXNzRmFjdG9yIjowLjY1LCJtZXRhbGxpY0ZhY3RvciI6MH19LHsibmFtZSI6ImFjY2VudCIsInBick1ldGFsbGljUm91Z2huZXNzIjp7ImJhc2VDb2xvckZhY3RvciI6WzAuOTEsMC40OCwwLjExLDFdLCJyb3VnaG5lc3NGYWN0b3IiOjAuNiwibWV0YWxsaWNGYWN0b3IiOjB9fV0sIm1lc2hlcyI6W3sibmFtZSI6ImNvcm5lci1mbGFnXzAiLCJwcmltaXRpdmVzIjpbeyJhdHRyaWJ1dGVzIjp7IlBPU0lUSU9OIjowLCJOT1JNQUwiOjF9LCJtb2RlIjo0LCJtYXRlcmlhbCI6MH1dfSx7Im5hbWUiOiJjb3JuZXItZmxhZ18xIiwicHJpbWl0aXZlcyI6W3siYXR0cmlidXRlcyI6eyJQT1NJVElPTiI6MiwiTk9STUFMIjoxfSwibW9kZSI6NCwibWF0ZXJpYWwiOjF9XX0seyJuYW1lIjoiY29ybmVyLWZsYWdfMiIsInByaW1pdGl2ZXMiOlt7ImF0dHJpYnV0ZXMiOnsiUE9TSVRJT04iOjMsIk5PUk1BTCI6NH0sIm1vZGUiOjQsIm1hdGVyaWFsIjoyfV19XSwibm9kZXMiOlt7Im5hbWUiOiJjb3JuZXItZmxhZyIsImNoaWxkcmVuIjpbMSwyLDNdfSx7Im5hbWUiOiJjb3JuZXItZmxhZ18wIiwidHJhbnNsYXRpb24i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", "dugout": "Z2xURgIAAAAgTwAARAkAAEpTT057ImFzc2V0Ijp7ImdlbmVyYXRvciI6IjNkYXNzZXRzLmRldiBpbmdlc3QiLCJ2ZXJzaW9uIjoiMi4wIn0sImFjY2Vzc29ycyI6W3sidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MzYsIm1heCI6WzMyNzY3LDY1NiwxNDc0NV0sIm1pbiI6Wy0zMjc2NywtNjU2LC0xNDc0NV0sIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjAsImJ5dGVPZmZzZXQiOjB9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MzYsIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjAsImJ5dGVPZmZzZXQiOjh9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6NTA0LCJtYXgiOlszMjc2NywxNjc2Miw2OTEyXSwibWluIjpbLTMyNzY3LC0xNjc2MiwtNjkxMl0sIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjEsImJ5dGVPZmZzZXQiOjB9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6NTA0LCJub3JtYWxpemVkIjp0cnVlLCJidWZmZXJWaWV3IjoxLCJieXRlT2Zmc2V0Ijo4fSx7InR5cGUiOiJWRUMzIiwiY29tcG9uZW50VHlwZSI6NTEyMiwiY291bnQiOjU3NiwibWF4IjpbMzI3NjcsMTcyMDIsMTUxNTNdLCJtaW4iOlstMzI3NjcsLTE3MjAyLC0xNTE1M10sIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjIsImJ5dGVPZmZzZXQiOjB9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6NTc2LCJub3JtYWxpemVkIjp0cnVlLCJidWZmZXJWaWV3IjoyLCJieXRlT2Zmc2V0Ijo4fV0sImJ1ZmZlclZpZXdzIjpbeyJidWZmZXIiOjAsImJ5dGVPZmZzZXQiOjAsImJ5dGVMZW5ndGgiOjU3NiwiYnl0ZVN0cmlkZSI6MTYsInRhcmdldCI6MzQ5NjJ9LHsiYnVmZmVyIjowLCJieXRlT2Zmc2V0Ijo1NzYsImJ5dGVMZW5ndGgiOjgwNjQsImJ5dGVTdHJpZGUiOjE2LCJ0YXJnZXQiOjM0OTYyfSx7ImJ1ZmZlciI6MCwiYnl0ZU9mZnNldCI6ODY0MCwiYnl0ZUxlbmd0aCI6OTIxNiwiYnl0ZVN0cmlkZSI6MTYsInRhcmdldCI6MzQ5NjJ9XSwiYnVmZmVycyI6W3siYnl0ZUxlbmd0aCI6MTc4NTZ9XSwibWF0ZXJpYWxzIjpbeyJuYW1lIjoiY29uY3JldGUiLCJwYnJNZXRhbGxpY1JvdWdobmVzcyI6eyJiYXNlQ29sb3JGYWN0b3IiOlswLjU4LDAuNTksMC41NSwxXSwicm91Z2huZXNzRmFjdG9yIjowLjksIm1ldGFsbGljRmFjdG9yIjowfX0seyJuYW1lIjoibWV0YWwiLCJwYnJNZXRhbGxpY1JvdWdobmVzcyI6eyJiYXNlQ29sb3JGYWN0b3IiOlswLjEsMC4xNCwwLjE3LDFdLCJyb3VnaG5lc3NGYWN0b3IiOjAuNSwibWV0YWxsaWNGYWN0b3IiOjAuNTV9fSx7Im5hbWUiOiJibHVlIiwicGJyTWV0YWxsaWNSb3VnaG5lc3MiOnsiYmFzZUNvbG9yRmFjdG9yIjpbMC4xMiwwLjI4LDAuMzksMV0sInJvdWdobmVzc0ZhY3RvciI6MC43LCJtZXRhbGxpY0ZhY3RvciI6MH19XSwibWVzaGVzIjpbeyJuYW1lIjoiZHVnb3V0LXNoZWx0ZXJfMCIsInByaW1pdGl2ZXMiOlt7ImF0dHJpYnV0ZXMiOnsiUE9TSVRJT04iOjAsIk5PUk1BTCI6MX0sIm1vZGUiOjQsIm1hdGVyaWFsIjowfV19LHsibmFtZSI6ImR1Z291dC1zaGVsdGVyXzEiLCJwcmltaXRpdmVzIjpbeyJhdHRyaWJ1dGVzIjp7IlBPU0lUSU9OIjoyLCJOT1JNQUwiOjN9LCJtb2RlIjo0LCJtYXRlcmlhbCI6MX1dfSx7Im5hbWUiOiJkdWdvdXQtc2hlbHRlcl8yIiwicHJpbWl0aXZlcyI6W3siYXR0cmlidXRlcyI6eyJQT1NJVElPTiI6NCwiTk9STUFMIjo1fSwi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", "scoreboard": "Z2xURgIAAAD0JwAAuAsAAEpTT057ImFzc2V0Ijp7ImdlbmVyYXRvciI6IjNkYXNzZXRzLmRldiBpbmdlc3QiLCJ2ZXJzaW9uIjoiMi4wIn0sImFjY2Vzc29ycyI6W3sidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MTA4LCJtYXgiOlszMDI5MSwzMjc2NywxOTQ0XSwibWluIjpbLTMwMjkxLC0zMjc2NywtMTk0NF0sIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjAsImJ5dGVPZmZzZXQiOjB9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MTA4LCJub3JtYWxpemVkIjp0cnVlLCJidWZmZXJWaWV3IjowLCJieXRlT2Zmc2V0Ijo4fSx7InR5cGUiOiJWRUMzIiwiY29tcG9uZW50VHlwZSI6NTEyMiwiY291bnQiOjM2LCJtYXgiOlszMjc2NywxMjI4OSwxODA0XSwibWluIjpbLTMyNzY3LC0xMjI4OSwtMTgwNF0sIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjEsImJ5dGVPZmZzZXQiOjB9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MzYsIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjEsImJ5dGVPZmZzZXQiOjh9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6Mjg4LCJtYXgiOlszMjc2Nyw4ODMzLDM1Nl0sIm1pbiI6Wy0zMjc2NywtODgzMywtMzU2XSwibm9ybWFsaXplZCI6dHJ1ZSwiYnVmZmVyVmlldyI6MiwiYnl0ZU9mZnNldCI6MH0seyJ0eXBlIjoiVkVDMyIsImNvbXBvbmVudFR5cGUiOjUxMjIsImNvdW50IjoyODgsIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjIsImJ5dGVPZmZzZXQiOjh9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MzYsIm1heCI6WzMyNzY3LDMyNzY3LDY4MjRdLCJtaW4iOlstMzI3NjcsLTMyNzY3LC02ODI0XSwibm9ybWFsaXplZCI6dHJ1ZSwiYnVmZmVyVmlldyI6MywiYnl0ZU9mZnNldCI6MH1dLCJidWZmZXJWaWV3cyI6W3siYnVmZmVyIjowLCJieXRlT2Zmc2V0IjowLCJieXRlTGVuZ3RoIjoxNzI4LCJieXRlU3RyaWRlIjoxNiwidGFyZ2V0IjozNDk2Mn0seyJidWZmZXIiOjAsImJ5dGVPZmZzZXQiOjE3MjgsImJ5dGVMZW5ndGgiOjU3NiwiYnl0ZVN0cmlkZSI6MTYsInRhcmdldCI6MzQ5NjJ9LHsiYnVmZmVyIjowLCJieXRlT2Zmc2V0IjoyMzA0LCJieXRlTGVuZ3RoIjo0NjA4LCJieXRlU3RyaWRlIjoxNiwidGFyZ2V0IjozNDk2Mn0seyJidWZmZXIiOjAsImJ5dGVPZmZzZXQiOjY5MTIsImJ5dGVMZW5ndGgiOjI4OCwiYnl0ZVN0cmlkZSI6OCwidGFyZ2V0IjozNDk2Mn1dLCJidWZmZXJzIjpbeyJieXRlTGVuZ3RoIjo3MjAwfV0sIm1hdGVyaWFscyI6W3sibmFtZSI6Im1ldGFsIiwicGJyTWV0YWxsaWNSb3VnaG5lc3MiOnsiYmFzZUNvbG9yRmFjdG9yIjpbMC4xLDAuMTQsMC4xNywxXSwicm91Z2huZXNzRmFjdG9yIjowLjUsIm1ldGFsbGljRmFjdG9yIjowLjU1fX0seyJuYW1lIjoiYmx1ZSIsInBick1ldGFsbGljUm91Z2huZXNzIjp7ImJhc2VDb2xvckZhY3RvciI6WzAuMTIsMC4yOCwwLjM5LDFdLCJyb3VnaG5lc3NGYWN0b3IiOjAuNywibWV0YWxsaWNGYWN0b3IiOjB9fSx7Im5hbWUiOiJ3aGl0ZSIsInBick1ldGFsbGljUm91Z2huZXNzIjp7ImJhc2VDb2xvckZhY3RvciI6WzAuOTEsMC45MSwwLjg0LDFdLCJyb3VnaG5lc3NGYWN0b3IiOjAuNjUsIm1ldGFsbGljRmFjdG9yIjowfX0seyJuYW1lIjoiYWNjZW50IiwicGJyTWV0YWxsaWNSb3VnaG5lc3MiOnsiYmFzZUNvbG9yRmFjdG9yIjpbMC45MSwwLjQ4LDAuMTEsMV0sInJvdWdobmVzc0ZhY3RvciI6MC42LCJtZXRhbGxpY0ZhY3RvciI6MH19XSwibWVzaGVzIjpbeyJuYW1lIjoic2NvcmVib2FyZF8wIiwicHJpbWl0aXZlcyI6W3siYXR0cmlidXRlcyI6eyJQT1NJVElPTiI6MCwiTk9STUFMIjoxfSwibW9kZSI6NCwibWF0ZXJpYWwiOjB9XX0seyJuYW1lIjoic2NvcmVib2FyZF8xIiwicHJpbWl0aXZlcyI6W3siYXR0cmlidXRlcyI6eyJQT1NJVElPTiI6MiwiTk9STUFMIjozfSwibW9kZSI6NCwibWF0ZXJpYWwiOjF9XX0seyJuYW1lIjoic2NvcmVib2FyZF8yIiwicHJpbWl0aXZlcyI6W3siYXR0cmlidXRlcyI6eyJQT1NJVElPTiI6NCwiTk9STUFMIjo1fSwibW9kZSI6NCwibWF0ZXJpYWwiOjJ9XX0seyJuYW1lIjoic2NvcmVib2FyZF8zIiwicHJpbWl0aXZlcyI6W3siYXR0cmlidXRlcyI6eyJQT1NJVElPTiI6NiwiTk9STUFMIjozfSwibW9kZSI6NCwibWF0ZXJpYWwiOjN9XX1dLCJub2RlcyI6W3sibmFtZSI6InNjb3JlYm9hcmQiLCJjaGlsZHJlbiI6WzEsMiwzLDRdfSx7Im5hbWUiOiJzY29yZWJvYXJkXzAiLCJ0cmFuc2xhdGlvbiI6WzAsMi4wMDExOTk5NjA3MDg2MTgsMC4wMjg3NDk5OTQ5MzM2MDUxOTRdLCJzY2FsZSI6WzIuMDAxMTk5OTYwNzA4NjE4LDIuMDAxMTk5OTYwNzA4NjE4LDIuMDAxMTk5OTYwNzA4NjE4XSwibWVzaCI6MH0seyJuYW1lIjoic2NvcmVib2FyZF8xIiwidHJhbnNsYXRpb24iOlswLDMuMjUxMjAwMDc5OTE3OTA3NywwXSwic2NhbGUiOlsyLDIsMl0sIm1lc2giOjF9LHsibmFtZSI6InNjb3JlYm9hcmRfMiIsInRyYW5zbGF0aW9uIjpbMCwzLjIxMDAwMDAzODE0Njk3MjcsMC4xNTk5OTk5OTY0MjM3MjEzXSwic2NhbGUiOlsxLjE0OTk5OTk3NjE1ODE0MiwxLjE0OTk5OTk3NjE1ODE0MiwxLjE0OTk5OTk3NjE1ODE0Ml0sIm1lc2gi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", "floodlight": "Z2xURgIAAAAwKQAAlAkAAEpTT057ImFzc2V0Ijp7ImdlbmVyYXRvciI6IjNkYXNzZXRzLmRldiBpbmdlc3QiLCJ2ZXJzaW9uIjoiMi4wIn0sImFjY2Vzc29ycyI6W3sidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MzYsIm1heCI6WzMyNzY3LDg0MjUsMzI3NjddLCJtaW4iOlstMzI3NjcsLTg0MjUsLTMyNzY3XSwibm9ybWFsaXplZCI6dHJ1ZSwiYnVmZmVyVmlldyI6MCwiYnl0ZU9mZnNldCI6MH0seyJ0eXBlIjoiVkVDMyIsImNvbXBvbmVudFR5cGUiOjUxMjIsImNvdW50IjozNiwibm9ybWFsaXplZCI6dHJ1ZSwiYnVmZmVyVmlldyI6MCwiYnl0ZU9mZnNldCI6OH0seyJ0eXBlIjoiVkVDMyIsImNvbXBvbmVudFR5cGUiOjUxMjIsImNvdW50IjozMjQsIm1heCI6WzcwMDAsMzI3NjcsNTQwXSwibWluIjpbLTcwMDAsLTMyNzY3LC01NDBdLCJub3JtYWxpemVkIjp0cnVlLCJidWZmZXJWaWV3IjoxLCJieXRlT2Zmc2V0IjowfSx7InR5cGUiOiJWRUMzIiwiY29tcG9uZW50VHlwZSI6NTEyMiwiY291bnQiOjMyNCwibm9ybWFsaXplZCI6dHJ1ZSwiYnVmZmVyVmlldyI6MSwiYnl0ZU9mZnNldCI6OH0seyJ0eXBlIjoiVkVDMyIsImNvbXBvbmVudFR5cGUiOjUxMjIsImNvdW50IjoxNDQsIm1heCI6WzMyNzY3LDYyNTYsMzcyXSwibWluIjpbLTMyNzY3LC02MjU2LC0zNzJdLCJub3JtYWxpemVkIjp0cnVlLCJidWZmZXJWaWV3IjoyLCJieXRlT2Zmc2V0IjowfSx7InR5cGUiOiJWRUMzIiwiY29tcG9uZW50VHlwZSI6NTEyMiwiY291bnQiOjE0NCwibm9ybWFsaXplZCI6dHJ1ZSwiYnVmZmVyVmlldyI6MiwiYnl0ZU9mZnNldCI6OH1dLCJidWZmZXJWaWV3cyI6W3siYnVmZmVyIjowLCJieXRlT2Zmc2V0IjowLCJieXRlTGVuZ3RoIjo1NzYsImJ5dGVTdHJpZGUiOjE2LCJ0YXJnZXQiOjM0OTYyfSx7ImJ1ZmZlciI6MCwiYnl0ZU9mZnNldCI6NTc2LCJieXRlTGVuZ3RoIjo1MTg0LCJieXRlU3RyaWRlIjoxNiwidGFyZ2V0IjozNDk2Mn0seyJidWZmZXIiOjAsImJ5dGVPZmZzZXQiOjU3NjAsImJ5dGVMZW5ndGgiOjIzMDQsImJ5dGVTdHJpZGUiOjE2LCJ0YXJnZXQiOjM0OTYyfV0sImJ1ZmZlcnMiOlt7ImJ5dGVMZW5ndGgiOjgwNjR9XSwibWF0ZXJpYWxzIjpbeyJuYW1lIjoiY29uY3JldGUiLCJwYnJNZXRhbGxpY1JvdWdobmVzcyI6eyJiYXNlQ29sb3JGYWN0b3IiOlswLjU4LDAuNTksMC41NSwxXSwicm91Z2huZXNzRmFjdG9yIjowLjksIm1ldGFsbGljRmFjdG9yIjowfX0seyJuYW1lIjoibWV0YWwiLCJwYnJNZXRhbGxpY1JvdWdobmVzcyI6eyJiYXNlQ29sb3JGYWN0b3IiOlswLjEsMC4xNCwwLjE3LDFdLCJyb3VnaG5lc3NGYWN0b3IiOjAuNSwibWV0YWxsaWNGYWN0b3IiOjAuNTV9fSx7Im5hbWUiOiJ3aGl0ZSIsInBick1ldGFsbGljUm91Z2huZXNzIjp7ImJhc2VDb2xvckZhY3RvciI6WzAuOTEsMC45MSwwLjg0LDFdLCJyb3VnaG5lc3NGYWN0b3IiOjAuNjUsIm1ldGFsbGljRmFjdG9yIjowfX1dLCJtZXNoZXMiOlt7Im5hbWUiOiJmbG9vZGxpZ2h0LW1hc3RfMCIsInByaW1pdGl2ZXMiOlt7ImF0dHJpYnV0ZXMiOnsiUE9TSVRJT04iOjAsIk5PUk1BTCI6MX0sIm1vZGUiOjQsIm1hdGVyaWFsIjowfV19LHsibmFtZSI6ImZsb29kbGlnaHQtbWFzdF8xIiwicHJpbWl0aXZlcyI6W3siYXR0cmlidXRlcyI6eyJQT1NJVElPTiI6MiwiTk9STUFMIjozfSwibW9kZSI6NCwibWF0ZXJpYWwiOjF9XX0seyJuYW1lIjoiZmxvb2RsaWdodC1tYXN0XzIiLCJwcmltaXRpdmVzIjpbeyJhdHRyaWJ1dGVzIjp7IlBPU0lUSU9OIjo0LCJOT1JNQUwiOjV9LCJtb2Rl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RAF7deT9AAAAAAAAAYAAAEQB/3/k/QAAAAAAAAGAAABcC3t15P0AAAAAAAABgAAARAH/f+T9AAAAAAAAAYAAAFwL/3/k/QAAAAAAAAGAAABEAXt15P0AAAGAAAAAAAAARAF7dRwCAAABgAAAAAAAAEQB/38cAgAAAYAAAAAAAABEAXt15P0AAAGAAAAAAAAARAH/fxwCAAABgAAAAAAAAEQB/3/k/QAAAYAAAAAAAABcC3t1HAIAAP9/AAAAAAAAXAt7deT9AAD/fwAAAAAAAFwL/3/k/QAA/38AAAAAAABcC3t1HAIAAP9/AAAAAAAAXAv/f+T9AAD/fwAAAAAAAFwL/38cAgAA/38AAAAAAABEAf9/HAIAAAAA/38AAAAAXAv/fxwCAAAAAP9/AAAAAFwL/3/k/QAAAAD/fwAAAABEAf9/HAIAAAAA/38AAAAAXAv/f+T9AAAAAP9/AAAAAEQB/3/k/QAAAAD/fwAAAABEAXt15P0AAAAAAYAAAAAAXAt7deT9AAAAAAGAAAAAAFwLe3UcAgAAAAABgAAAAABEAXt15P0AAAAAAYAAAAAAXAt7dRwCAAAAAAGAAAAAAEQBe3UcAgAAAAABgAAAAADgDXt1HAIAAAAAAAD/fwAA/Bd7dRwCAAAAAAAA/38AAPwX/38cAgAAAAAAAP9/AADgDXt1HAIAAAAAAAD/fwAA/Bf/fxwCAAAAAAAA/38AAOAN/38cAgAAAAAAAP9/AAD8F3t15P0AAAAAAAABgAAA4A17deT9AAAAAAAAAYAAAOAN/3/k/QAAAAAAAAGAAAD8F3t15P0AAAAAAAABgAAA4A3/f+T9AAAAAAAAAYAAAPwX/3/k/QAAAAAAAAGAAADgDXt15P0AAAGAAAAAAAAA4A17dRwCAAABgAAAAAAAAOAN/38cAgAAAYAAAAAAAADgDXt15P0AAAGAAAAAAAAA4A3/fxwCAAABgAAAAAAAAOAN/3/k/QAAAYAAAAAAAAD8F3t1HAIAAP9/AAAAAAAA/Bd7deT9AAD/fwAAAAAAAPwX/3/k/QAA/38AAAAAAAD8F3t1HAIAAP9/AAAAAAAA/Bf/f+T9AAD/fwAAAAAAAPwX/38cAgAA/38AAAAAAADgDf9/HAIAAAAA/38AAAAA/Bf/fxwCAAAAAP9/AAAAAPwX/3/k/QAAAAD/fwAAAADgDf9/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", "cone": "Z2xURgIAAAAwGwAA1AYAAEpTT057ImFzc2V0Ijp7ImdlbmVyYXRvciI6IjNkYXNzZXRzLmRldiBpbmdlc3QiLCJ2ZXJzaW9uIjoiMi4wIn0sImFjY2Vzc29ycyI6W3sidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MTgwLCJtYXgiOlsyNjU5NSwzMjc2NywyNjU5NV0sIm1pbiI6Wy0yNjU5NSwtMzI3NjcsLTI2NTk1XSwibm9ybWFsaXplZCI6dHJ1ZSwiYnVmZmVyVmlldyI6MCwiYnl0ZU9mZnNldCI6MH0seyJ0eXBlIjoiVkVDMyIsImNvbXBvbmVudFR5cGUiOjUxMjIsImNvdW50IjoxODAsIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjAsImJ5dGVPZmZzZXQiOjh9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MTQ0LCJtYXgiOlszMjc2Nyw5MjI5LDMyNzY3XSwibWluIjpbLTMyNzY3LC05MjI5LC0zMjc2N10sIm5vcm1hbGl6ZWQiOnRydWUsImJ1ZmZlclZpZXciOjEsImJ5dGVPZmZzZXQiOjB9LHsidHlwZSI6IlZFQzMiLCJjb21wb25lbnRUeXBlIjo1MTIyLCJjb3VudCI6MTQ0LCJub3JtYWxpemVkIjp0cnVlLCJidWZmZXJWaWV3IjoxLCJieXRlT2Zmc2V0Ijo4fV0sImJ1ZmZlclZpZXdzIjpbeyJidWZmZXIiOjAsImJ5dGVPZmZzZXQiOjAsImJ5dGVMZW5ndGgiOjI4ODAsImJ5dGVTdHJpZGUiOjE2LCJ0YXJnZXQiOjM0OTYyfSx7ImJ1ZmZlciI6MCwiYnl0ZU9mZnNldCI6Mjg4MCwiYnl0ZUxlbmd0aCI6MjMwNCwiYnl0ZVN0cmlkZSI6MTYsInRhcmdldCI6MzQ5NjJ9XSwiYnVmZmVycyI6W3siYnl0ZUxlbmd0aCI6NTE4NH1dLCJtYXRlcmlhbHMiOlt7Im5hbWUiOiJhY2NlbnQiLCJwYnJNZXRhbGxpY1JvdWdobmVzcyI6eyJiYXNlQ29sb3JGYWN0b3IiOlswLjkxLDAuNDgsMC4xMSwxXSwicm91Z2huZXNzRmFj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"};/* CC0 props embedded (snapshot push is text-only) */
 const load=n=>withTimeout((async()=>{const bin=atob(B64[n]);const buf=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);const g=await new GLTFLoader().parseAsync(buf.buffer,'');return g.scene})(),6000,'prop '+n);
 const settled=await Promise.allSettled(names.map(load));
 const src={};settled.forEach((r,i)=>{if(r.status==='fulfilled')src[names[i]]=r.value;else console.warn('prop failed',names[i],r.reason&&r.reason.message||r.reason)});
 const put=(name,x,z,ry,extra)=>{
  if(!src[name])return null;
  const o=src[name].clone(true);
  o.traverse(n=>{if(n.isMesh){n.castShadow=false;n.receiveShadow=false}});
  o.scale.setScalar(U*(extra||1));o.position.set(x,0,z);o.rotation.y=ry||0;scene.add(o);return o};
 [[0,0,-Math.PI/4],[L,0,-3*Math.PI/4],[0,Wd,Math.PI/4],[L,Wd,3*Math.PI/4]].forEach(([x,z,ry])=>put('corner-flag',x,z,ry));
 if(src['corner-flag']&&G._flagFallbacks){G._flagFallbacks.forEach(f=>scene.remove(f));G._flagFallbacks=[]}
 [-8,8].forEach(dz=>[-2.5,2.5].forEach(off=>put('dugout',L+5.6,Wd/2+dz+off,-Math.PI/2)));/* behind the side board, facing the pitch */
 put('scoreboard',L/2,-6.0,0,1.5);/* behind the far goal, in front of the first row */
 [[-6,-6],[L+6,-6],[-6,Wd+6],[L+6,Wd+6]].forEach(([x,z])=>put('floodlight',x,z,Math.atan2(L/2-x,Wd/2-z)));
 for(let i=0;i<6;i++)put('cone',-2.2,Wd/2-15+i*6,0);
 put('cone',L+2.2,Wd/2-20,0);put('cone',L+2.2,Wd/2+20,0);
 G.propsLoaded=Object.keys(src);
}
async function buildReal(){
 try{
  const gl=await new Promise((res,rej)=>new GLTFLoader().load('assets/stadium.glb',res,undefined,rej));
  const L=PW*SC,Wd=PH*SC;const root=new THREE.Group();root.add(gl.scene);root.rotation.y=Math.PI/2;root.position.set(L/2,0,Wd/2);root.scale.setScalar(Wd/105*1.10);
  const mx=renderer.capabilities.getMaxAnisotropy();let pm=null;
  gl.scene.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=true;n.matrixAutoUpdate=false;n.updateMatrix();
   const ms=Array.isArray(n.material)?n.material:[n.material];ms.forEach(m=>{if(m.map){m.map.anisotropy=Math.min(8,mx);m.map.needsUpdate=true}if(m.name==='Grass pitch with markings'){pm=n;n.receiveShadow=true}});
   if(ms.some(m=>m.name==='Blue stadium seat rows')){const ct=stadiumCrowdTex();crowdTex.push(ct);n.material=new THREE.MeshBasicMaterial({map:ct,color:0x9fb0c8})}
   if(n.name==='Pitch'){n.receiveShadow=true}});
  const _hide=new Set(['Concourse','Lower_tier_1','Lower_tier_2','Upper_tier_1','Upper_tier_2','Roof','Roof_translucent_edge','Floodlights_1','Floodlights_2','Perimeter boards','Perimeter_boards']);/* v8: glb boards hidden, addAdBoards places ours outside the net */
  gl.scene.traverse(n=>{if(n.isMesh&&_hide.has(n.name))n.visible=false});
  const _ring=buildRingStadium(L,Wd);scene.add(_ring.grp);G.stadCenter=_ring.center;
  if(pitchMesh){scene.remove(pitchMesh)}
  scene.add(root);scene.add(wearOverlay(L,Wd));
  gl.scene.traverse(n=>{if(n.isMesh&&n.name==='Pitch'){pitchMesh=n;n.material=(Array.isArray(n.material)?n.material:[n.material]).find(m=>m.name==='Grass pitch with markings')||n.material}});
  addAdBoards(L,Wd);
  G._flagFallbacks=G._flagFallbacks||[];
  [[0,0],[L,0],[0,Wd],[L,Wd]].forEach(([x,z])=>{const f=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,1.5),new THREE.MeshBasicMaterial({color:0xffe14a}));f.position.set(x,.75,z);scene.add(f);G._flagFallbacks.push(f)});
  G.realStadium=true;return true}catch(e){console.warn('stadium asset failed, using built-in',e);return false}}
G.setQuality=function(q){
 QL=q;localStorage.setItem('legend_q',String(q));if(!renderer)return;
 const dpr=Math.min(window.devicePixelRatio||1,q===1?1.5:2);
 const pr=Math.min(window.__APP?2.6:2.2,(G.rs||1)*(window.__APP?1.2:1)*dpr*(q===0?.85:1));
 renderer.setPixelRatio(pr);
 /* shadows stay on for the whole session: toggling them at runtime leaves materials compiled
    against a shadow map nobody writes any more, which shows up as black or flat models.
    Quality changes now only touch shadow resolution and render scale. */
 renderer.shadowMap.enabled=!G.noSh;renderer.shadowMap.type=q>=2?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;
 sun.castShadow=!G.noSh;if(!G.noSh){const sh=sun.shadow;const sz=q>=2?2048:1024;if(sh.mapSize.x!==sz){sh.mapSize.set(sz,sz);if(sh.map){sh.map.dispose();sh.map=null}}sh.camera.left=-30;sh.camera.right=30;sh.camera.top=30;sh.camera.bottom=-30;sh.camera.near=10;sh.camera.far=160;sh.bias=-.0006;sh.normalBias=.02;sh.camera.updateProjectionMatrix()}
 pl.forEach(c=>c.g.traverse(n=>{if(n.isSkinnedMesh||n.isMesh&&n.material&&n.material.map)n.castShadow=!G.noSh}));
 if(pitchMesh)pitchMesh.receiveShadow=!G.noSh;
 composer=null;
 if(q>=2){composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,cam));bloom=new UnrealBloomPass(new THREE.Vector2(360,600),.38,.55,.78);composer.addPass(bloom);composer.addPass(new OutputPass())}
 curSize='';};
let curSize='';
G.init=async function(cb){
 const P=(v,t)=>{try{cb&&cb(v,t)}catch(e){}};
 try{P(.05,'تجهيز المحرك');
  scene=new THREE.Scene();scene.background=new THREE.Color(0x070d1c);scene.fog=new THREE.Fog(0x0a1428,120,340);G.scene=scene;
  {const skyC=document.createElement('canvas');skyC.width=1024;skyC.height=512;const sx2=skyC.getContext('2d');const sg=sx2.createLinearGradient(0,0,0,512);sg.addColorStop(0,'#01030a');sg.addColorStop(.38,'#071630');sg.addColorStop(.62,'#12305e');sg.addColorStop(.78,'#2a4d80');sg.addColorStop(.9,'#5a7396');sg.addColorStop(1,'#7d8aa0');sx2.fillStyle=sg;sx2.fillRect(0,0,1024,512);
   for(let i=0;i<900;i++){const sy=Math.pow(Math.random(),1.6)*300;sx2.fillStyle='rgba(255,255,255,'+(.25+Math.random()*.75)*(1-sy/380)+')';const ss=Math.random()<.06?2:1;sx2.fillRect(Math.random()*1024,sy,ss,ss)}
   const mg=sx2.createRadialGradient(790,92,4,790,92,70);mg.addColorStop(0,'rgba(240,246,255,.95)');mg.addColorStop(.18,'rgba(210,228,255,.55)');mg.addColorStop(1,'rgba(180,210,255,0)');sx2.fillStyle=mg;sx2.fillRect(700,10,190,190);sx2.fillStyle='#eef4ff';sx2.beginPath();sx2.arc(790,92,17,0,7);sx2.fill();sx2.fillStyle='rgba(190,205,230,.5)';sx2.beginPath();sx2.arc(783,86,4,0,7);sx2.arc(797,100,3,0,7);sx2.fill();
   sx2.fillStyle='rgba(160,190,230,.10)';for(let i=0;i<26;i++){const cy=120+Math.random()*190,cx=Math.random()*1024,cw=90+Math.random()*220;sx2.beginPath();sx2.ellipse(cx,cy,cw,7+Math.random()*9,0,0,7);sx2.fill()}
   sx2.fillStyle='#0a1426';let bx=0;while(bx<1024){const bw=18+Math.random()*46,bh=14+Math.random()*46;sx2.fillRect(bx,512-bh-58,bw,bh+58);sx2.fillStyle='rgba(255,214,130,.85)';for(let wy=512-bh-48;wy<446;wy+=9)for(let wx=bx+3;wx<bx+bw-3;wx+=7)if(Math.random()<.4)sx2.fillRect(wx,wy,2.4,3.2);sx2.fillStyle='#0a1426';bx+=bw+2}
   const skyT=new THREE.CanvasTexture(skyC);skyT.colorSpace=THREE.SRGBColorSpace;const sky=new THREE.Mesh(new THREE.SphereGeometry(380,32,18),new THREE.MeshBasicMaterial({map:skyT,side:THREE.BackSide,fog:false}));sky.position.set(42,0,65);scene.add(sky);G._sky=sky}
  renderer=new THREE.WebGLRenderer({canvas:cvs,antialias:false,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  cam=new THREE.PerspectiveCamera(46,360/600,.5,400);G.cam=cam;
  const tl=new THREE.TextureLoader();const ld=(u,cs)=>new Promise(r=>tl.load(u,t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;if(cs)t.colorSpace=cs;r(t)},undefined,()=>r(null)));
  P(.15,'تحميل العشب');const lowQ=(localStorage.getItem('legend_q')==='0')||(window.__Q0);
  const [gd,gn,gr]=await Promise.all([ld('assets/grass/diff.jpg',THREE.SRGBColorSpace),lowQ?null:ld('assets/grass/nor_gl.jpg'),lowQ?null:ld('assets/grass/rough.jpg')]);P(.35,'بناء الملعب');
  hemi=new THREE.HemisphereLight(0xd8e6ff,0x1e4028,1.5);scene.add(hemi);
  sun=new THREE.DirectionalLight(0xfff1d8,2.9);sun.position.set(30,70,40);sun.castShadow=false;scene.add(sun);scene.add(sun.target);const rim=new THREE.DirectionalLight(0xaecbff,.55);rim.position.set(-25,35,-45);scene.add(rim);
  const pitchMap=pitchTex(gd);grassTex=pitchMap;snowTex=pitchTex(gd,true);
  const pm=new THREE.MeshStandardMaterial({map:pitchMap,roughness:.95,metalness:0});
  if(gn){gn.repeat.set(26,40);pm.normalMap=gn;pm.normalScale.set(.6,.6)}
  if(gr){gr.repeat.set(26,40);pm.roughnessMap=gr}
  pitchMesh=new THREE.Mesh(new THREE.PlaneGeometry(PW*SC,PH*SC),pm);if((STD[G.st||0]||{}).snow)pitchMesh.visible=false;pitchMesh.rotation.x=-Math.PI/2;pitchMesh.position.set(PW*SC/2,0,PH*SC/2);pitchMesh.receiveShadow=true;scene.add(pitchMesh);
  const outM=new THREE.MeshStandardMaterial({color:0x1d4a2a,roughness:1});if(gd){const gt=gd.clone();gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(56,56);gt.needsUpdate=true;outM.map=gt;outM.color.set(0x39543c)}const out=new THREE.Mesh(new THREE.PlaneGeometry(600,600),outM);out.rotation.x=-Math.PI/2;out.position.set(PW*SC/2,-.06,PH*SC/2);scene.add(out);
  if(!(await buildReal()))buildStadium();
  await loadStadiumProps();
  scene.add(goalMesh(0,-1));scene.add(goalMesh(PH*SC,1));G.realGoal=true;
  ballM=new THREE.Mesh(new THREE.SphereGeometry(.11*FIELD_UNITS_PER_METER,/* v6: real 22cm ball (was 31cm) */24,18),new THREE.MeshStandardMaterial({map:ballTex(),roughness:.45,metalness:.02}));scene.add(ballM);new THREE.TextureLoader().load('assets/ball_alrihla.jpg',t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;ballM.material.map=t;ballM.material.needsUpdate=true},undefined,()=>{});G.trail=[];G.th=[];for(let i=0;i<20;i++){const m=new THREE.Mesh(new THREE.SphereGeometry((.10-i*.003)*FIELD_UNITS_PER_METER,8,6)/* v6: trail thinner than the ball */,new THREE.MeshBasicMaterial({color:0xeaffff,transparent:true,opacity:.9-i*.03,depthWrite:false,blending:THREE.AdditiveBlending}));m.visible=false;scene.add(m);G.trail.push(m)}
  G._ball=ballM;ballShadow=blobShadow(.19*FIELD_UNITS_PER_METER,.5);ballShadow.position.y=.04;scene.add(ballShadow);
  markerM=new THREE.Mesh(new THREE.ConeGeometry(.22,.55,4),new THREE.MeshBasicMaterial({color:0xffe84a}));/* v8 smaller indicator */markerM.rotation.x=Math.PI;scene.add(markerM);
  {const rg=new THREE.Mesh(new THREE.RingGeometry(.68,.92,40),/* v8: 0.55-0.74m control ring, was 1.2-1.57m radius */new THREE.MeshBasicMaterial({color:0xffe84a,transparent:true,opacity:.95,depthWrite:false,side:THREE.DoubleSide}));rg.rotation.x=-Math.PI/2;rg.renderOrder=3;scene.add(rg);G._ctrlRing=rg;}
  P(.5,'تحميل اللاعبين');gltf=await withTimeout(new Promise((res,rej)=>new GLTFLoader().load('assets/player.glb',res,undefined,rej)),25000,'player.glb');
  P(.7,'تحميل الحركات');try{await loadReal()}catch(e){console.warn('realistic player failed',e);G.rp=null}if(!G.rp)try{G.qg=await withTimeout(new Promise((res,rej)=>new GLTFLoader().load('assets/Casual_Male.glb',res,undefined,rej)),20000,'Casual_Male');G.qg.animations.forEach(c=>{c.tracks=c.tracks.filter(t=>!/Head\.scale$/.test(t.name));const lim={Idle:.6,Walk:.6,Run:.6,Victory:.6,Defeat:.6,RecieveHit:.34}[c.name];if(lim&&c.duration>lim){c.tracks.forEach(tr=>{const keep=[];for(let i=0;i<tr.times.length;i++)if(tr.times[i]<=lim)keep.push(i);const V=tr.getValueSize(),nt=new Float32Array(keep.length),nv=new Float32Array(keep.length*V);keep.forEach((ix,j)=>{nt[j]=tr.times[ix];for(let k=0;k<V;k++)nv[j*V+k]=tr.values[ix*V+k]});tr.times=nt;tr.values=nv});c.duration=lim}})}catch(e){G.qg=null}
  baseMap=null;gltf.scene.traverse(n=>{if(n.isMesh&&n.material.map)baseMap=n.material.map});
  if(!baseMap)throw new Error('no map');
  G.setStadium(localStorage.getItem('legend_st')||0);P(.95,'تشغيل');calcIdle();G.setQuality(+(localStorage.getItem('legend_q')??(/Mobi|Android|iPhone/i.test(navigator.userAgent)||(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)?0:2)));G.ready=true;try{G.setStadium(G.st||0)}catch(e){}
 }catch(e){G.failed=true;G.err=e.message;console.warn('3D unavailable',e)}};

let propM={},propG=null,propMat={};
G.setProps=function(list){if(!scene)return;if(!propG){propG=new THREE.Group();scene.add(propG)}
 const seen={};const tm=performance.now()/1000;
 (list||[]).forEach(o=>{seen[o.id]=1;let m=propM[o.id];if(m&&m.userData.k!==o.k){propG.remove(m);m=null}
  if(!m){const mk=o.c+o.k;const mat=propMat[mk]||(propMat[mk]=o.k==='cone'?new THREE.MeshStandardMaterial({color:o.c,roughness:.6}):new THREE.MeshBasicMaterial({color:o.c,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));
   m=o.k==='cone'?new THREE.Mesh(new THREE.ConeGeometry(.32,.8,10),mat):o.k==='ring'?new THREE.Mesh(new THREE.RingGeometry(.78,1,32),mat):new THREE.Mesh(new THREE.CircleGeometry(1,24),mat);
   if(o.k==='ring')m.rotation.x=-Math.PI/2;m.userData.k=o.k;propG.add(m);propM[o.id]=m}
  m.visible=true;const s=(o.r||10)*SC;
  if(o.k==='cone'){m.position.set(o.x*SC,.4,o.y*SC)}
  else if(o.k==='ring'){const p=1+.08*Math.sin(tm*5);m.scale.setScalar(s*p);m.position.set(o.x*SC,.22,o.y*SC)}
  else{const p=1+.1*Math.sin(tm*6);m.scale.setScalar(s*p);m.position.set(o.x*SC,o.h||1.6,o.y*SC)}});
 for(const id in propM)if(!seen[id])propM[id].visible=false};
G.setup=function(M){
 pl.forEach(p=>scene.remove(p.g));pl=[];
 const av=window.AVATAR&&window.AVATAR.on?window.AVATAR:null;
 const ai=M.cfg.career?M.cfg.userSlot:(M.cfg.formH?M.cfg.formH.findIndex(f=>f[0]==='FW'):-1);
 const SQ=[2,3,4,5,6,8,10,7,9,11,12,14,15,16,17,18,19,20,21,22,23];const tc=[0,0];
 M.P.forEach((p,i)=>{const hex=p.gk?(p.t?'#ff9a1f':'#8a6cff'):(p.t?M.cfg.awayKit:M.cfg.homeKit);const mine=av&&i===ai&&p.t===0;const sq=p.gk?1:SQ[Math.min(tc[p.t]++,SQ.length-1)]||9;const c=makeChar(normHex(hex),mine?av:null,mine&&av.num?av.num:sq);if(mine&&(av.name||av.num)){c.g.add(labelSprite(av.name,av.num))}scene.add(c.g);pl.push(c)});
 curKey=M;camPos.set(32,28,PH*SC*.7)}
function normHex(h){const c=new THREE.Color();try{c.set(h)}catch(e){c.set('#d33')}return '#'+c.getHexString()}
function resize(){const w=cvs.clientWidth||360,h=cvs.clientHeight||600;const k=w+'x'+h;if(curSize!==k){curSize=k;renderer.setSize(w,h,false);if(composer)composer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}}
/* ---- goal FX (pooled, one Points draw call, idle cost ~0) ---- */
let gfxFx=null;
function gfxFxInit(){if(gfxFx||!scene)return gfxFx;const N=650;
 const pos=new Float32Array(N*3),col=new Float32Array(N*3),vel=new Float32Array(N*3);
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
 const rc=document.createElement('canvas');rc.width=16;rc.height=32;const rx=rc.getContext('2d');rx.fillStyle='#fff';rx.fillRect(3,2,10,28);const rTex=new THREE.CanvasTexture(rc);
 const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:.62,map:rTex,vertexColors:true,transparent:true,opacity:1,depthWrite:false,alphaTest:.08}));
 pts.frustumCulled=false;pts.visible=false;scene.add(pts);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.92,1,48),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.25;ring.visible=false;scene.add(ring);
 const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:gfxGlowTex(),color:0xffe9a8,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
 glow.visible=false;scene.add(glow);
 const SN=150,sPos=new Float32Array(SN*6),sCol=new Float32Array(SN*6),sVel=new Float32Array(SN*3),sPh=new Float32Array(SN);
 const sGeo=new THREE.BufferGeometry();sGeo.setAttribute('position',new THREE.BufferAttribute(sPos,3));sGeo.setAttribute('color',new THREE.BufferAttribute(sCol,3));
 const stream=new THREE.LineSegments(sGeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false}));
 stream.frustumCulled=false;stream.visible=false;scene.add(stream);
 const burst=new THREE.PointLight(0xffd98a,0,46,1.6);burst.position.y=4;scene.add(burst);
 gfxFx={N,pos,col,vel,geo,pts,ring,glow,life:0,SN,sPos,sCol,sVel,sPh,sGeo,stream,burst};return gfxFx}
function gfxGoalFx(M){if(G.fx===false)return;const F=gfxFxInit();if(!F)return;
 const gz=(M.ball&&M.ball.y<PH/2)?0:PH*SC,gx=PW*SC/2;
 const scorer=M.P.find(p=>p.cel>0);
 const origins=[[gx,3.2,gz],[gx-7,5,gz+(gz?6:-6)*-1],[gx+7,5,gz+(gz?6:-6)*-1]];
 if(scorer)origins.push([scorer.x*SC,3.4,scorer.y*SC]);
 const PAL=[[1,.82,.25],[.1,.9,1],[1,1,1],[1,.25,.85],[.55,1,.3]];
 for(let i=0;i<F.N;i++){const o=origins[i%origins.length];
  F.pos.set([o[0]+(Math.random()-.5)*3,o[1]+Math.random()*1.5,o[2]+(Math.random()-.5)*3],i*3);
  const a=Math.random()*Math.PI*2,sp=2+Math.random()*6;
  F.vel.set([Math.cos(a)*sp,7+Math.random()*8,Math.sin(a)*sp],i*3);
  const c=PAL[(Math.random()*PAL.length)|0];F.col.set(c,i*3)}
 F.geo.attributes.position.needsUpdate=true;F.geo.attributes.color.needsUpdate=true;
 F.pts.visible=true;F.pts.material.opacity=1;F.life=2.6;
 F.ring.position.x=gx;F.ring.position.z=gz;F.ring.scale.setScalar(1);F.ring.visible=true;F.ring.material.opacity=.85;
 F.glow.position.set(gx,3.4,gz);F.glow.scale.set(22,13,1);F.glow.visible=true;F.glow.material.opacity=.8;
 for(let i=0;i<F.SN;i++){const o=origins[i%origins.length];
  F.sPos.set([o[0]+(Math.random()-.5)*6,o[1]+Math.random()*2,o[2]+(Math.random()-.5)*6,o[0],o[1],o[2]],i*6);
  const a=Math.random()*Math.PI*2,sp=3+Math.random()*7;
  F.sVel.set([Math.cos(a)*sp,9+Math.random()*8,Math.sin(a)*sp],i*3);F.sPh[i]=Math.random()*9;
  const c=PAL[(Math.random()*PAL.length)|0];F.sCol.set([...c,...c],i*6)}
 F.sGeo.attributes.position.needsUpdate=true;F.sGeo.attributes.color.needsUpdate=true;
 F.stream.visible=true;F.stream.material.opacity=.95;
 F.burst.position.set(gx,4.5,gz);F.burst.intensity=260;
 if(G._goals){const gg=G._goals.slice(-2).reduce((a,q)=>Math.abs(q.position.z-gz)<Math.abs(a.position.z-gz)?q:a);
  if(gg&&gg.userData.frameMat){gg.userData.frameMat.emissive=new THREE.Color(0xffc21f);G._goalFlash={mat:gg.userData.frameMat,t:1}}}
 G._ledFlash=1}
function gfxFxTick(dt){const F=gfxFx;
 if(G._ledFlash>0){G._ledFlash=Math.max(0,G._ledFlash-dt*.55);
  if(G.neonM&&G._neonBase)G.neonM.color.copy(G._neonBase).lerp(new THREE.Color(0xffc21f),Math.min(1,G._ledFlash*1.4)*(.65+.35*Math.sin(performance.now()/90)))}
 if(G._goalFlash){const gf=G._goalFlash;gf.t-=dt*.45;const k=Math.max(0,gf.t)*(.7+.3*Math.sin(performance.now()/80));gf.mat.emissiveIntensity=k*1.6;if(gf.t<=0){gf.mat.emissiveIntensity=0;G._goalFlash=null}}
 if(!F||F.life<=0)return;F.life-=dt;
 if(F.life<=0){F.pts.visible=false;F.ring.visible=false;F.glow.visible=false;F.stream.visible=false;F.burst.intensity=0;return}
 const drag=Math.max(0,1-dt*.9);
 for(let i=0;i<F.N;i++){const j=i*3;
  F.vel[j+1]-=dt*6.5;F.vel[j]*=drag;F.vel[j+2]*=drag;
  F.pos[j]+=F.vel[j]*dt+Math.sin(performance.now()/160+i)*dt*.7;
  F.pos[j+1]+=F.vel[j+1]*dt;F.pos[j+2]+=F.vel[j+2]*dt;
  if(F.pos[j+1]<.15){F.pos[j+1]=.15;F.vel[j+1]*=-.25}}
 F.geo.attributes.position.needsUpdate=true;
 {const now=performance.now()/130;for(let i=0;i<F.SN;i++){const j=i*3,k=i*6;
   F.sVel[j+1]-=dt*7.5;F.sVel[j]*=drag;F.sVel[j+2]*=drag;
   let px=F.sPos[k]+F.sVel[j]*dt+Math.sin(now+F.sPh[i])*dt*1.6;
   let py=F.sPos[k+1]+F.sVel[j+1]*dt;
   let pz=F.sPos[k+2]+F.sVel[j+2]*dt+Math.cos(now*1.3+F.sPh[i])*dt*1.6;
   if(py<.2){py=.2;F.sVel[j+1]*=-.2}
   const wob=Math.sin(now*2.2+F.sPh[i]*3)*.55;
   F.sPos[k]=px;F.sPos[k+1]=py;F.sPos[k+2]=pz;
   F.sPos[k+3]=px+wob*.5;F.sPos[k+4]=py-.85;F.sPos[k+5]=pz+Math.cos(now*2+F.sPh[i])*.28}
  F.sGeo.attributes.position.needsUpdate=true;F.stream.material.opacity=.95*Math.min(1,F.life/.9)}
 F.burst.intensity*=Math.max(0,1-dt*2.6);
 F.pts.material.opacity=Math.min(1,F.life/.8);
 const rp=1-Math.max(0,F.life-1.6)/1.0;
 if(rp>=0&&rp<=1){F.ring.scale.setScalar(1+rp*15);F.ring.material.opacity=.85*(1-rp)}else F.ring.visible=false;
 F.glow.material.opacity=.8*Math.min(1,F.life/1.4)}
function renderCore(M){
 if(curKey!==M)G.setup(M);
 resize();const dt=Math.min(.05,clock.getDelta());
 try{
  if(G.crowdGroups){
   const tt=performance.now()/1000;
   if(G._sc0===undefined&&M.sc)G._sc0=(M.sc[0]||0)+(M.sc[1]||0);
   if(M.sc){const now=(M.sc[0]||0)+(M.sc[1]||0);if(now!==G._sc0){G._sc0=now;G.crowdJump=1;try{gfxGoalFx(M)}catch(e){}}}
   if(G.crowdJump>0)G.crowdJump=Math.max(0,G.crowdJump-dt*.4);
   const jp=G.crowdJump||0;
   for(let ci=0;ci<G.crowdGroups.length;ci++){
    const g=G.crowdGroups[ci];
    g.position.y=Math.sin(tt*(jp>.02?8.5:1.1)+ci*1.7)*(.03+jp*.22);
    g.rotation.y=Math.sin(tt*(.5+jp*1.5)+ci)*(.002+jp*.006);
   }
  }
 }catch(e){}
 const _pf=G._pf||{};const animCtx={ball:M.ball,prevH:_pf.h||0,prevSP:_pf.sp||null,sp:M.setPiece||null,carrier:false};
 M.P.forEach((p,i)=>{const c=pl[i];const sp=Math.hypot(p.vx,p.vy);c.g.visible=!p.hide;if(p.hide)return;
  c.g.position.set(p.x*SC,0,p.y*SC);
  if(!G.noLod){if(!c._lod){const t=[];c.g.traverse(n=>{if(n.isMesh&&n.isSkinnedMesh){const gm=n.geometry;if(!gm.boundingSphere)gm.computeBoundingSphere();if(gm.boundingSphere&&gm.boundingSphere.radius<.02)t.push(n)}});c._lod=t}
  {const dcam=c.g.position.distanceTo(cam.position),hide=dcam>12;if(c._h!==hide){c._h=hide;for(let li=0;li<c._lod.length;li++)c._lod[li].visible=!hide}const shc=dcam<34;if(c._s!==shc){c._s=shc;c.g.traverse(n=>{if(n.isMesh)n.castShadow=shc&&!n.userData.noShadow})}}}
  const target=Math.atan2(p.fx,p.fy);let d=target-c.ang;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;c.ang+=cl2(d*Math.min(1,dt*9),-dt*7,dt*7);
  const skP=p.skT>0?cl2(1-p.skT/(p.skDur||.55),0,1):0;
  /* v8: a body transform per skty (clip choice is in SKILL_CLIP/SHOT_CLIP):
     1 full spin (double roulette spins twice), 9 elastico sway, 8 heel turn,
     2 body-feint sway, 0 stepover sway, 4 drag-back turn. */
  const skArc=p.skT>0?Math.sin(skP*Math.PI):0,skSd=p.sd||1;
  c.g.rotation.y=c.ang+(p.skT<=0?0:
   p.skty===1?skP*Math.PI*2*((p.skDur||.55)>.85?2:1)*skSd:
   p.skty===9?skArc*.55*skSd:
   p.skty===8?skArc*.9*skSd:
   p.skty===2?skArc*.35*skSd:
   p.skty===0?skArc*.22*skSd:
   p.skty===4?skArc*.5*skSd:0);
  if(p.skty===7&&p.skT>0)c.g.position.y=skArc*.5;
  // EL6 locomotion response: translate velocity changes into subtle body lean.
  // This is presentation-only; match movement and saved career state remain untouched.
  if(c._lvx===undefined){c._lvx=p.vx||0;c._lvy=p.vy||0;c._leanX=0;c._leanZ=0}
  const avx=((p.vx||0)-c._lvx)/Math.max(dt,.001),avy=((p.vy||0)-c._lvy)/Math.max(dt,.001);
  const along=avx*(p.fx||0)+avy*(p.fy||1),side=avx*(p.fy||1)-avy*(p.fx||0);
  const leanX=cl2(along/2600,-.06,.08),leanZ=cl2(-side/3200,-.05,.05);
  const blend=Math.min(1,dt*7);
  c._leanX+=(leanX-c._leanX)*blend;c._leanZ+=(leanZ-c._leanZ)*blend;
  c._lvx=p.vx||0;c._lvy=p.vy||0;
  c.g.rotation.x=c._leanX+(p.skT>0?(p.skty===3?-skArc*.12:p.skty===4?skArc*.1:0):0);/* burst leans in, drag-back leans out */
  c.g.rotation.z=c._leanZ+(p.skT>0?(p.skty===10?skArc*.28*skSd:p.skty===2?skArc*.2*skSd:0):0);/* sharp cut / body feint lean */
  if(p.gk){p.gkDiveT=Math.max(0,(p.gkDiveT||0)-dt);
   if(p.gkDiveT>0){const dp=1-p.gkDiveT/.55,arc=Math.sin(Math.min(1,dp*1.12)*Math.PI);
    c.g.rotation.z+=(p.sd||1)*1.12*arc;/* v6: committed keeper dive silhouette */
    c.g.position.y=Math.max(c.g.position.y,arc*.42)}}
  if(p.skT>0)c.ang+=dt*0;c.g.rotation.order='YXZ';const rw=cl2((sp-42)/48,0,1),ww=sp>12?1-rw:0;
  if(c.q){animCtx.carrier=M.ball.own===p;qAnim(c,p,sp,dt,animCtx)}else{
  c.run.setEffectiveWeight(rw);c.walk.setEffectiveWeight(sp>12?Math.max(ww,.001):1);
  const ts=sp>12?cl2(sp/24,.45,3.2):0;c.mixer.timeScale=ts;if(sp<=12){c.walk.time=idleT;c.run.time=0}c.mixer.update(dt);if(sp<=12)c.walk.time=idleT;c._af=((c._af||0)+1)%3;if(c._af===0)fixArms(c);
  // Only explicit slide actions may lower the fallback rig; routine AI tackles must not tip the whole player over.
  if(p.lunge>0&&p.slide){c.g.rotation.x=Math.max(c.g.rotation.x,-.28);c.g.position.y=-.04}}
  if(c.sh){const gh=Math.max(0,c.g.position.y);c.sh.position.y=.035-gh;const gk=1+gh*.22;c.sh.scale.set(gk,gk,1);c.sh.material.opacity=Math.max(.16,.6/(1+gh*1.6))}
 if(p.cel>0){const t=2-p.cel;c.g.position.y=Math.abs(Math.sin(t*6))*(c.q?.28:.5);if(!c.q){c.g.rotation.y=c.ang+t*5;if(c.la){c.la.rotation.z=2.4;c.ra.rotation.z=-2.4}}}
  if(p.kk>0){p.kk-=dt;if(c.rleg&&!c.q){const k=Math.sin((1-p.kk/.3)*Math.PI);c.rleg.rotateX(-k*1.3)}}
 });
 G._pf={h:M.ball.h||0,sp:M.setPiece?{kind:M.setPiece.kind,taker:M.setPiece.taker}:null};/* v8: next frame's Header/Throw context */
 {const B0=M.ball;G.th.unshift([B0.x*SC,.3+(B0.h||0)*SC,B0.y*SC]);if(G.th.length>60)G.th.pop();/* the trail belongs to a curling shot: it runs while the spin is live, newest point at the ball */const cvOn=!!(M.ball.cv&&M.ball.cv.t>0);G.trail.forEach((m,i)=>{const h=G.th[i*3];m.visible=!!(h&&cvOn&&G.fx!==false);if(m.visible)m.position.set(h[0],h[1],h[2])})}
 const B=M.ball;ballM.position.set(B.x*SC,.11*FIELD_UNITS_PER_METER+(B.h||0)*SC,B.y*SC);{const bs=Math.hypot(B.vx||0,B.vy||0);if(bs>1){BAX.set((B.vy||0)/bs,0,-(B.vx||0)/bs);ballM.rotateOnWorldAxis(BAX,bs*SC*dt/(.11*FIELD_UNITS_PER_METER)*((B.h||0)>2?.55:1))}if(B.cv&&B.cv.w)ballM.rotation.y+=B.cv.w*dt*2.2;}ballShadow.position.x=B.x*SC;ballShadow.position.z=B.y*SC;{const bh=B.h||0;ballShadow.scale.setScalar(1+bh/45);ballShadow.material.opacity=Math.max(.05,.4/(1+bh/28))}
 const c=M.P[M.ctrl];if(c){markerM.position.set(c.x*SC,2.62+Math.sin(performance.now()/180)*.12,c.y*SC);/* v8: just above the head, was 2.34m up */markerM.visible=markerM.position.distanceTo(cam.position)>6;markerM.rotation.y+=.08;if(G._ctrlRing){G._ctrlRing.visible=true;G._ctrlRing.position.set(c.x*SC,.24,c.y*SC);const rs=1+.06*Math.sin(performance.now()/220);G._ctrlRing.scale.set(rs,rs,1)}}else if(G._ctrlRing)G._ctrlRing.visible=false;if(false){}
 const fx=B.own?B.own.x:B.x,fy=B.own?B.own.y:B.y;
 const tx=fx*SC*.85+PW*SC*.15,tz=fy*SC;
 camLook.x+=(tx-camLook.x)*Math.min(1,dt*4);camLook.z+=(tz-8-camLook.z)*Math.min(1,dt*4);
 {if(G.cm===5){const cx=PW*SC*.5,cz=PH*SC*.5;cam.position.set(cx,7.5,cz+2);cam.lookAt(cx,9,cz+26);}else{const CM=CAMS[G.cm|0];const nearGoal=Math.min(fy,PH-fy)<PH*.3;const wanted=nearGoal?-3.2:0;/* v8: gentler dip now the broadcast cam sits lower */G._dynamicZoom=(G._dynamicZoom||0)+(wanted-(G._dynamicZoom||0))*Math.min(1,dt*2.8);const playerFocus=M.cfg.career&&M.P[M.cfg.userSlot]?M.P[M.cfg.userSlot]:c;const fxCam=playerFocus?playerFocus.x*SC:camLook.x;const focusX=camLook.x*.78+fxCam*.22;const zf=1,hf=1,lf=1;cam.position.set(focusX*.9+PW*SC*.05+CM[2]*zf,CM[0]*hf+G._dynamicZoom,camLook.z+CM[1]*zf);cam.lookAt(focusX,1.45,camLook.z-CM[3]*lf)}}
 if(G.pmCine)G.pmCine(dt);else if(G.camOv)G.camOv(dt);
 {const cp=!G.camOv&&!G.pmCine&&M.P.find(p=>p.cel>.5&&p.cel<1.95);if(cp){const px=cp.x*SC,pz=cp.y*SC,cz=PH*SC/2,dz=pz<cz?1:-1;const ct=Math.min(1,Math.max(0,(1.95-cp.cel)/1.45)),ca=ct*1.15,cr=8.2-ct*2.1;const tp=new THREE.Vector3(px+Math.sin(ca)*cr+.8,3.1-ct*.9,pz+dz*Math.cos(ca)*cr);if(!G._cu||!G._cp)G._cp=tp.clone();else G._cp.lerp(tp,Math.min(1,dt*6));cam.position.copy(G._cp);cam.fov+=(32-cam.fov)*Math.min(1,dt*3);cam.lookAt(px,2.9,pz);cam.updateProjectionMatrix();G._cu=1;markerM.visible=false}else if(G._cu){cam.fov+=(46-cam.fov)*Math.min(1,dt*6);cam.updateProjectionMatrix();if(Math.abs(cam.fov-46)<.5){cam.fov=46;cam.updateProjectionMatrix();G._cu=0}}}
 if(G.fp){const c4=M.P[M.ctrl];if(c4){const ex=c4.x*SC,ez=c4.y*SC,B3=M.ball;const bwx=B3.x*SC,bwz=B3.y*SC,dx=bwx-ex,dz=bwz-ez,bd=Math.hypot(dx,dz)||.001;let vx=c4.fx||0,vy=c4.fy||1;if(bd>.3&&bd<26){const dot=(dx*vx+dz*vy)/bd;if(dot>-.45){const w=Math.min(.8,.5+(1-dot)*.18);vx=vx*(1-w)+dx/bd*w;vy=vy*(1-w)+dz/bd*w}}G._fvx=G._fvx===undefined?vx:G._fvx+(vx-G._fvx)*Math.min(1,dt*7);G._fvy=G._fvy===undefined?vy:G._fvy+(vy-G._fvy)*Math.min(1,dt*7);const near=bd<11,tl=near?Math.max(4.6,Math.min(7.5,bd+2.4)):9;const ax=ex+G._fvx*tl,az=ez+G._fvy*tl,ay=near?.12:1.05;G._fax=G._fax===undefined?ax:G._fax+(ax-G._fax)*Math.min(1,dt*7);G._fay=G._fay===undefined?ay:G._fay+(ay-G._fay)*Math.min(1,dt*7);G._faz=G._faz===undefined?az:G._faz+(az-G._faz)*Math.min(1,dt*7);const sp4=Math.hypot(c4.vx||0,c4.vy||0),bob=Math.sin(performance.now()/125)*.02*(sp4>20?1:.3);cam.position.set(ex,1.66+bob,ez);cam.lookAt(G._fax,G._fay,G._faz);if(cam.fov!==76){cam.fov=76;cam.updateProjectionMatrix()}if(pl[M.ctrl])pl[M.ctrl].g.visible=false;markerM.visible=false;if(G._ctrlRing)G._ctrlRing.visible=false}}
 if(G.stadLod)G.stadLod(QL>0);
 sun.position.set(camLook.x+25,70,camLook.z+30);sun.target.position.set(camLook.x,0,camLook.z);
 if(G.led)G.led.offset.x=(performance.now()/9000)%1;if(G.adT)G.adT.offset.x=(performance.now()/26000)%1;if(G.flashM&&G.fx!==false){const fp=G.flashPos;if(Math.random()<.07){G.flashM.opacity=.85;G._fl=2;G.flashM.size=1+Math.random()*1.4}if(G._fl>0){G._fl--}else G.flashM.opacity*=.7}
 gfxFxTick(dt);
 crowdTex.forEach((t,i)=>{t.offset.y=Math.abs(Math.sin(performance.now()/(380+i*37)))*.01});
 /* diagnostic camera hook: lets a test place the camera for close-up frames
    (legs, feet, poses) without changing gameplay. Never set in normal play. */
 try{if(typeof window.__camHook==='function')window.__camHook(cam,scene)}catch(e){}
 if(composer)composer.render();else renderer.render(scene,cam);
 G.rainTick(Math.min(dt,.05));fpsN++;fpsA=fpsA*.95+(1/Math.max(dt,.001))*.05;if(QL===0&&fpsN>240&&fpsA<13&&!G.noAuto&&(G.rs||1)>0.5){G.rs=Math.max(0.5,(G.rs||1)*0.85);G.setQuality(QL);fpsN=0}if(fpsN>120&&fpsA<26&&!G.noAuto){if((G.rs||1)>0.74){G.rs=Math.max(0.72,(G.rs||1)*0.86);G.setQuality(QL)}else if(QL>0){QL--;G.setQuality(QL);G.autoDrop=QL}fpsN=0;fpsA=60}};
let hist=[],rpBadge=null,rpLast=null;
function badge(on){if(!rpBadge){rpBadge=document.createElement('div');rpBadge.style.cssText='position:absolute;top:44px;right:12px;z-index:6;background:#e22;color:#fff;font:900 14px sans-serif;padding:4px 10px;border-radius:6px;letter-spacing:1px;pointer-events:none';rpBadge.textContent='🎬 إعادة';(cvs.parentNode||document.body).appendChild(rpBadge)}rpBadge.style.display=on?'block':'none'}
G.render=function(M){
 const now=performance.now();
 const frameDt=Math.min(.05,(now-(G._lt||now))/1000||.016);
 if(curKey!==M){hist=[];}
 if(M.state==='play'){
  hist.push({t:now,P:M.P.map(p=>[p.x,p.y,p.fx,p.fy,p.vx,p.vy,p.skT||0,p.kk||0]),b:[M.ball.x,M.ball.y,M.ball.lob||0,M.ball.lobTot||1]});
  while(hist.length&&now-hist[0].t>3400)hist.shift();badge(false);G.camOv=null;rpLast=null;
  return renderCore(M)}
 {const gl=G._goals;if(gl&&gl.length){if(M.state==='goal'&&!G._ngo){G._ngo=1;G._ngT=0;const goalBallZ=(M.ball&&Number.isFinite(M.ball.y)?M.ball.y:0)*SC;G._ngG=gl.slice(-2).reduce((a,q)=>Math.abs(q.position.z-goalBallZ)<Math.abs(a.position.z-goalBallZ)?q:a)}if(M.state!=='goal')G._ngo=0;if(G._ngG){const U=G._ngG.userData;G._ngT+=frameDt;const q=Math.max(0,1-G._ngT/1.5);
   U.back.position.z=U.dir*(U.d+(Math.sin(G._ngT*11)*.28+.34)*q);
   const bp=U.back.geometry.attributes.position,base=U.back.userData.base;
   if(base){const amp=(Math.sin(G._ngT*14)*.5+.85)*q;
    for(let vi=0;vi<bp.count;vi++){const bx=base[vi*3],by=base[vi*3+1];
     const g2=Math.exp(-(bx*bx/9+(by-.2)*(by-.2)/2.2));
     bp.array[vi*3+2]=U.dir*amp*g2}
    bp.needsUpdate=true}
   if(q<=0){U.back.position.z=U.dir*U.d;if(base){bp.array.set(base);bp.needsUpdate=true}G._ngG=null}}}}
 if(M.state==='goal'){
  const dt0=Math.min(.05,(now-(G._lt||now))/1000);
  const rpOn=M.st<4.4&&M.st>.5&&hist.length>20&&G.replayOn!==false;
  if(!rpOn){badge(false);G.camOv=null;M.P.forEach(p=>{if(p.cel>0)p.cel-=dt0});G._lt=now;return renderCore(M)}
  badge(true);
  const prog=1-(M.st-.5)/3.9;const idx=Math.min(hist.length-1,Math.floor(prog*hist.length));const f=hist[idx];
  const sv=M.P.map(p=>[p.x,p.y,p.fx,p.fy,p.vx,p.vy,p.skT,p.kk,p.cel,p.lunge]);const sb=[M.ball.x,M.ball.y,M.ball.lob,M.ball.lobTot,M.ball.own];
  M.P.forEach((p,i)=>{const d=f.P[i];p.x=d[0];p.y=d[1];p.fx=d[2];p.fy=d[3];p.vx=d[4];p.vy=d[5];p.skT=d[6];p.kk=d[7];p.cel=0;p.lunge=0});
  M.ball.x=f.b[0];M.ball.y=f.b[1];M.ball.lob=f.b[2];M.ball.lobTot=f.b[3];M.ball.own=null;
  const fin=hist[hist.length-1].b;
  G.camOv=function(dt){const sx=fin[0]<320?1:-1;const tx=f.b[0]*SC,tz=f.b[1]*SC;const side=Math.abs(fin[1]-500)>250?(fin[1]<500?-1:1):-1;
   cam.position.set(tx+sx*(15-prog*4.5),5.8-prog*1.7,tz-side*(16-prog*3.5));cam.lookAt(tx,1.1,tz+(-side)*(-3))};
  renderCore(M);
  M.P.forEach((p,i)=>{const d=sv[i];p.x=d[0];p.y=d[1];p.fx=d[2];p.fy=d[3];p.vx=d[4];p.vy=d[5];p.skT=d[6];p.kk=d[7];p.cel=d[8];p.lunge=d[9]});
  M.ball.x=sb[0];M.ball.y=sb[1];M.ball.lob=sb[2];M.ball.lobTot=sb[3];M.ball.own=sb[4];G._lt=now;return}
 badge(false);G.camOv=null;G._lt=now;return renderCore(M)};
G.dbg=()=>pl;G.T=THREE;G.info=()=>renderer?{calls:renderer.info.render.calls,tris:renderer.info.render.triangles,tex:renderer.info.memory.textures}:null;G.quality=()=>QL;const CAMS=[[11,17,0,5],[10,17,0,6],[34,42,0,2],[16,10,34,0],[12.5,20,0,5.5]];/* v8: broadcast (0) and game (4) cams closer: player ~13% of screen height, was ~9% */if(!localStorage.getItem('legend_cm_v4')){localStorage.setItem('legend_cm_v4','1');localStorage.setItem('legend_cm','0')}G.cm=+(localStorage.getItem('legend_cm')||0);if(!CAMS[G.cm])G.cm=4;G.setCam=n=>{G.cm=n;localStorage.setItem('legend_cm',n)};G.fp=0;G.setFP=v=>{G.fp=v?1:0;G._fvx=undefined;G._fvy=undefined;G._fax=undefined;G._fay=undefined;G._faz=undefined;if(!G.fp){cam.fov=46;cam.updateProjectionMatrix();try{const cc=M.P[M.ctrl];if(cc&&pl[cc.i])pl[cc.i].g.visible=true}catch(e){}}return G.fp};
const STD=[{bg:0x070d1c,fog:0x0a1226,fd:[90,260],hc:0xcfe0ff,hg:0x244a2a,hi:1.1,sc:0xfff4e0,si:2.2,ex:1,rain:0},
 {bg:0x6f7882,fog:0x77808a,fd:[45,170],hc:0xb8c2cc,hg:0x2c4a30,hi:1.25,sc:0xdfe6ee,si:1.1,ex:.95,rain:1},
 {bg:0x8fcdf2,fog:0xe8d3a8,fd:[120,330],hc:0xffffff,hg:0xc9a46a,hi:1.5,sc:0xfff0c8,si:3.2,ex:1.12,rain:0},
 {bg:0x9fb3c8,fog:0xc9d8e6,fd:[55,210],hc:0xe3edf7,hg:0xdfe8f1,hi:1.45,sc:0xeaf3ff,si:2.6,ex:1.02,rain:0,snow:1,ground:0xe8eef6}];
let rainM=null,snowM=null,grassTex=null,snowTex=null,snowCover=null;
G.setStadium=function(i){if(renderer){renderer.toneMapping=QL>=1?THREE.ACESFilmicToneMapping:THREE.NoToneMapping}i=Math.max(0,Math.min(3,+i||0));localStorage.setItem('legend_st',String(i));G.st=i;if(!scene)return;const s=STD[i];
 scene.background=new THREE.Color(s.bg);scene.fog=new THREE.Fog(s.fog,s.fd[0],s.fd[1]);hemi.color.set(s.hc);hemi.groundColor.set(s.hg);hemi.intensity=s.hi;sun.color.set(s.sc);sun.intensity=s.si;if(renderer)renderer.toneMappingExposure=s.ex;
 if(!rainM){const n=QL>=1?700:300,pos=new Float32Array(n*6);for(let k=0;k<n;k++){const x=(Math.random()-.5)*160,y=Math.random()*50,z=(Math.random()-.5)*160;pos.set([x,y,z,x-.4,y-3,z],k*6)}const gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.BufferAttribute(pos,3));rainM=new THREE.LineSegments(gm,new THREE.LineBasicMaterial({color:0xcfd8e6,transparent:true,opacity:.45}));rainM.frustumCulled=false;scene.add(rainM)}
 rainM.visible=!!s.rain;if(!snowM){const n=QL>=1?520:220,pos=new Float32Array(n*3);for(let k=0;k<n;k++){pos[k*3]=(Math.random()-.5)*150;pos[k*3+1]=Math.random()*46;pos[k*3+2]=(Math.random()-.5)*150}const gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.BufferAttribute(pos,3));snowM=new THREE.Points(gm,new THREE.PointsMaterial({color:0xffffff,size:.55,transparent:true,opacity:.85,sizeAttenuation:true,depthWrite:false}));snowM.frustumCulled=false;scene.add(snowM)} snowM.visible=!!s.snow;try{if(window.__bp){window.__bp.WET=s.rain?1:0;window.__bp.SNOW=s.snow?1:0}}catch(e){}if(!snowCover&&snowTex&&scene){/* the stadium model carries its own grass, so winter lays a snow cover
   with the same painted lines just above it instead of recolouring that texture */
  snowCover=new THREE.Mesh(new THREE.PlaneGeometry(PW*SC,PH*SC),new THREE.MeshStandardMaterial({map:snowTex,roughness:.97,metalness:0}));
  snowCover.rotation.x=-Math.PI/2;snowCover.position.set(PW*SC/2,0.12,PH*SC/2);snowCover.receiveShadow=true;snowCover.renderOrder=2;scene.add(snowCover)}
 if(pitchMesh)pitchMesh.visible=!s.snow;try{snowGround(!!s.snow)}catch(e){}G.applyThm()};
const THM=[null,{bg:0x04061a,fog:0x0a0a2a,hc:0x8fa8ff,hg:0x2a1a50,hi:.95,sc:0xb8c8ff,si:1.7,ex:1.05,tint:0x9fffe6},{bg:0xf29a55,fog:0xf0b080,hc:0xffd9a8,hg:0x8a6a3a,hi:1.3,sc:0xffa850,si:3.0,ex:1.1,tint:0xfff0b8},{bg:0x080a0c,fog:0x101418,hc:0x9aa8b0,hg:0x1c2a22,hi:.85,sc:0xdfe8ee,si:1.9,ex:.95,tint:0xb4c8b4}];
G.thm=0;G.setTheme=function(i){G.thm=+i||0;G.applyThm()};
G._snowHit=[];
function snowGround(on){if(!scene)return;G._snowHit=[];G._snowObjs=G._snowObjs||[];
 try{const flat=[];scene.traverse(o=>{if(!o.isMesh)return;const b=new THREE.Box3().setFromObject(o),sz=b.getSize(new THREE.Vector3());
  if(sz.x>40&&sz.z>40){const m=o.material;const im=m&&m.map&&m.map.image;flat.push({o:o,n:o.name||'(mesh)',w:Math.round(sz.x),d:Math.round(sz.z),miny:+b.min.y.toFixed(2),maxy:+b.max.y.toFixed(2),tex:im?(im.width+'x'+im.height):'-',arr:Array.isArray(m)})}});
  G._flatObjs=flat.map(f=>f.o);G._flat=flat.map(f=>f.n+' '+f.w+'x'+f.d+' y'+f.miny+'..'+f.maxy+' tex'+f.tex+(f.arr?' ARRAY':''))}catch(e){G._flat=[String(e)]}
 const SURROUND=/surround|outfield|apron/i;
 scene.traverse(o=>{if(!o.isMesh||!o.material)return;const m=o.material;
  const named=/^(pitch|field|grass|turf)(_\d+)?$/i.test(o.name||'');
  const isSurround=SURROUND.test(o.name||'');
  const _im=m.map&&m.map.image;const turfTex=!!(_im&&_im.width===1024&&_im.height===1600);
  /* the turf is drawn by several unnamed overlays too: treat any near-ground, pitch-sized, non-strip
     textured mesh as a turf layer (ad boards are wide strips with a very short texture, so they stay) */
  const b0=new THREE.Box3().setFromObject(o),s0=b0.getSize(new THREE.Vector3());
  const lowPitch=b0.max.y<2.5&&s0.x>50&&s0.x<170&&s0.z>70&&s0.z<180&&(!_im||_im.height>=512);
  if(!named&&!isSurround&&!turfTex&&!lowPitch)return;
  let bb;try{bb=new THREE.Box3().setFromObject(o)}catch(e){return}
  const sz=bb.getSize(new THREE.Vector3());
  if(sz.x<PW*SC*0.05||sz.z<PH*SC*0.05)return;
  if(on){if(!o.userData._om){o.userData._om={map:m.map,ao:m.aoMap||null,light:m.lightMap||null,rough:m.roughnessMap||null,col:m.color.getHex()};o.userData._vc=m.vertexColors}
   if(isSurround){m.map=null;m.color.set(0xdfe8f2)}else{m.map=snowTex;m.color.set(0xffffff)}
   m.aoMap=null;m.lightMap=null;m.roughnessMap=null;m.vertexColors=false;m.needsUpdate=true;
   G._snowHit.push((o.name||'mesh')+' '+Math.round(sz.x)+'x'+Math.round(sz.z));if(G._snowObjs.indexOf(o)<0)G._snowObjs.push(o)}
  else if(o.userData._om){const u=o.userData._om;m.map=u.map;m.aoMap=u.ao;m.lightMap=u.light;m.roughnessMap=u.rough;m.vertexColors=!!o.userData._vc;if(u.col!==undefined)m.color.set(u.col);m.needsUpdate=true}})}
G.applyThm=function(){if(!scene||!pitchMesh)return;const t=THM[G.thm];pitchMesh.material.color.set(t?t.tint:0xffffff);if(!t)return;scene.background=new THREE.Color(t.bg);if(scene.fog)scene.fog.color.set(t.fog);hemi.color.set(t.hc);hemi.groundColor.set(t.hg);hemi.intensity=t.hi;sun.color.set(t.sc);sun.intensity=t.si;if(renderer)renderer.toneMappingExposure=t.ex};
G.setRes=function(f){G.rs=f;if(renderer)G.setQuality(QL)};
G.setShadows=function(on){G.noSh=!on;if(renderer)G.setQuality(QL)};
G.rainTick=function(dt){if(snowM&&snowM.visible){const sa=snowM.geometry.attributes.position.array;for(let k=0;k<sa.length;k+=3){sa[k+1]-=dt*5.5;sa[k]+=dt*Math.sin((performance.now()/900)+sa[k+1]*.3)*1.6;if(sa[k+1]<0)sa[k+1]+=46}sa.needsUpdate=true;snowM.position.set(camPos.x,0,camPos.z)}
 if(!rainM||!rainM.visible)return;rainM.position.set(camPos.x,0,camPos.z);rainM.position.y=-((performance.now()/1000*40)%50)*0;const a=rainM.geometry.attributes.position.array;for(let k=0;k<a.length;k+=6){a[k+1]-=dt*45;a[k+4]-=dt*45;if(a[k+1]<0){a[k+1]+=50;a[k+4]+=50}}rainM.geometry.attributes.position.needsUpdate=true};
const cl2=(v,a,b)=>Math.max(a,Math.min(b,v));
G.load=function(cb){if(G.ready)return Promise.resolve();if(G.failed)return Promise.reject(new Error(G.err||'3D failed'));if(!G._p)G._p=G.init(cb).then(()=>{if(G.failed)throw new Error(G.err||'3D failed')});return G._p};

let ultraP=null;const ultraTex={};
function ultraTexture(img,hex){if(ultraTex[hex])return ultraTex[hex];const w=img.width,h=img.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,0,0,w,h);const id=x.getImageData(0,0,w,h),d=id.data;const t=new THREE.Color(hex),hs={};t.getHSL(hs);
 for(let i=0;i<d.length;i+=4){const r=d[i]/255,g2=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,g2,b),mn=Math.min(r,g2,b),l=(mx+mn)/2,df=mx-mn;if(df<.12)continue;let hh;if(mx===r)hh=((g2-b)/df+6)%6;else if(mx===g2)hh=(b-r)/df+2;else hh=(r-g2)/df+4;hh*=60;
  if(hh>38&&hh<75){const sat=df/(1-Math.abs(2*l-1)+1e-6);const col=new THREE.Color().setHSL(hs.h,Math.min(1,hs.s*Math.min(1,sat)),l);d[i]=col.r*255;d[i+1]=col.g*255;d[i+2]=col.b*255}}
 x.putImageData(id,0,0);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.flipY=false;tx.anisotropy=4;ultraTex[hex]=tx;return tx}
G.previewUltra=function(canvas,hex,cb){
 const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});r.setPixelRatio(Math.min(window.devicePixelRatio||1,window.__APP?3:2));r.outputColorSpace=THREE.SRGBColorSpace;
 const sc=new THREE.Scene();const cm=new THREE.PerspectiveCamera(28,canvas.clientWidth/canvas.clientHeight,.1,100);
 sc.add(new THREE.HemisphereLight(0xffffff,0x446644,1.4));const dl=new THREE.DirectionalLight(0xffffff,2);dl.position.set(3,6,5);sc.add(dl);const rl=new THREE.DirectionalLight(0x9fc8ff,1);rl.position.set(-4,4,-5);sc.add(rl);
 const fl=new THREE.Mesh(new THREE.CircleGeometry(1.6,40),new THREE.MeshBasicMaterial({color:0x14502a}));fl.rotation.x=-Math.PI/2;sc.add(fl);
 let on=true,pivot=new THREE.Group();sc.add(pivot);
 (ultraP||(ultraP=new Promise((res,rej)=>new GLTFLoader().load('assets/fb/scene.gltf',res,undefined,rej)))).then(gl=>{if(!on)return;const o=SU.clone(gl.scene);let base=null;o.traverse(n=>{if(n.isMesh){n.frustumCulled=false;base=n.material.map;const m=n.material.clone();n.material=m}});
  const bb=new THREE.Box3().setFromObject(o);const hgt=bb.max.y-bb.min.y,s=2.254/hgt;o.scale.setScalar(s);const bb2=new THREE.Box3().setFromObject(o);o.position.y=-bb2.min.y;o.position.x=-(bb2.min.x+bb2.max.x)/2;o.position.z=-(bb2.min.z+bb2.max.z)/2;pivot.add(o);
  cm.position.set(0,1.2,5.2);cm.lookAt(0,1.0,0);
  o.traverse(n=>{if(n.isMesh&&base&&base.image){const t=ultraTexture(base.image,normHex(hex||'#26c06a'));n.material.map=t;n.material.needsUpdate=true}});cb&&cb(true)}).catch(e=>{cb&&cb(false)});
 const loop=()=>{if(!on||!canvas.isConnected){r.dispose();return}pivot.rotation.y+=.014;r.setSize(canvas.clientWidth,canvas.clientHeight,false);cm.aspect=canvas.clientWidth/canvas.clientHeight;cm.updateProjectionMatrix();r.render(sc,cm);requestAnimationFrame(loop)};loop();
 return()=>{on=false}};
G.preview=function(canvas,av,hex){
 if(!G.ready)return null;
 const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});r.setPixelRatio(Math.min(window.devicePixelRatio||1,window.__APP?3:2));r.outputColorSpace=THREE.SRGBColorSpace;
 const sc=new THREE.Scene();const cm=new THREE.PerspectiveCamera(30,canvas.clientWidth/canvas.clientHeight,.1,100);cm.position.set(0,2.6,9.5);cm.lookAt(0,2.2,0);
 sc.add(new THREE.HemisphereLight(0xffffff,0x446644,1.6));const dl=new THREE.DirectionalLight(0xffffff,1.5);dl.position.set(3,6,5);sc.add(dl);
 const c=makeChar(normHex(hex||'#26c06a'),av);if(!c.q){c.walk.time=idleT;c.mixer.timeScale=0}sc.add(c.g);
 const fl=new THREE.Mesh(new THREE.CircleGeometry(2.5,32),new THREE.MeshBasicMaterial({color:0x14502a}));fl.rotation.x=-Math.PI/2;sc.add(fl);
 let on=true;const loop=()=>{if(!on||!canvas.isConnected){r.dispose();return}c.g.rotation.y+=.012;if(c.q)c.mixer.update(.016);else{c.walk.time=idleT;c.mixer.update(0)}r.setSize(canvas.clientWidth,canvas.clientHeight,false);cm.aspect=canvas.clientWidth/canvas.clientHeight;cm.updateProjectionMatrix();r.render(sc,cm);requestAnimationFrame(loop)};loop();
 return()=>{on=false}};
