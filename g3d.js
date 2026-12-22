import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';
const PS=+(localStorage.getItem('legend_ps')||1)||1;const PW=Math.round(760*PS),PH=Math.round(1140*PS),SC=.111/PS;
const G={ready:false,failed:false};window.G3D=G;
let hemi,sun,pitchMesh,composer,bloom,crowdTex=[],QL=1,fpsA=60,fpsN=0,renderer,scene,cam,gltf,baseMap,texCache={},pl=[],ballM,ballShadow,markerM,camPos=new THREE.Vector3(32,30,70),camLook=new THREE.Vector3(32,0,50),clock=new THREE.Clock(),rendered=false,curKey='';
const cvs=document.getElementById('m3');
/* PURE-BEGIN — dependency-free helpers (extracted + unit-tested in Node).
   facingYaw: model front is +Z, back number at -Z. rotation.y=atan2(fx,fy)
   maps facing (0,-1)->PI (front to -Z, up-field), (1,0)->PI/2 (front to +X),
   (0,1)->0 (front to +Z, toward default camera), (-1,0)->-PI/2. Verified in
   tests/movement.test.mjs for 8 directions — never flip a sign here. */
const _cl=(v,a,b)=>v<a?a:v>b?b:v;
function facingYaw(fx,fy){return Math.atan2(fx||0,fy==null?1:fy)}
/* Torso lean (rad, Euler YXZ so +x tips the chest toward the model's front):
   acceleration term + a small steady sprint lean, hard-capped so clip chest
   (<20deg measured) + lean can never read as falling (<25deg total). */
function leanCalc(along,side,sp){
 const a=_cl(along||0,-900,900),s=_cl(side||0,-900,900);
 return{x:_cl(_cl(a/2600,-.06,.08)+_cl(((sp||0)-55)/900,0,.035),-.06,.09),z:_cl(-s/3200,-.05,.05)}}
/* Render scale: QL0 used to inherit the QL2 dpr cap (2) — a weak phone at
   dpr 2.6 rendered 1.7x CSS pixels (1.09Mpx). Caps are now per-quality. */
function renderScaleFor(q,dpr,rs,app){
 const dprCap=[1.25,1.5,2][q]||1.5,totalCap=(app?[1.25,1.9,2.6]:[1.15,1.8,2.2])[q]||1.8;
 return Math.min(totalCap,(rs||1)*(app?1.2:1)*Math.min(dpr||1,dprCap)*(q===0?.85:1))}
function shadowSizeFor(q,override){if(override!=null)return override;return[512,1024,2048][q]||1024}
function crowdVisibleCount(total,frac){return Math.max(0,Math.floor(total*_cl(frac==null?1:frac,.12,1)))}
/* Animation LOD stride: controlled/near players every frame, far players at
   1/2 or 1/3 rate with accumulated dt (same clip speed, ~40% less mixer CPU
   for a full 22 on a weak phone). */
function animStride(dist,isCtrl){if(isCtrl||dist<34)return 1;return dist<52?2:3}
function previewPlan(weak){return weak?{pr:.85,minPr:.55,maxPr:1,fpsCap:30}:{pr:1,minPr:.6,maxPr:1.25,fpsCap:60}}
/* PURE-END */
G._pure={facingYaw,leanCalc,renderScaleFor,shadowSizeFor,crowdVisibleCount,animStride,previewPlan};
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
/* ---- character variety + balanced skin tones ----
   The realistic model's Body mesh keeps its painted texture (face, lips,
   shading), whose skin texels sit around sRGB (.75,.59,.52). Multiplying a
   raw skin colour by that texture double-darkens it: the lightest tone
   rendered as mid tan and the darkest collapsed to flat grey-brown (the old
   code also lerped every tone 45% toward white, compressing the range).
   skinTint() divides the wanted tone by the texture reference in linear
   space, so albedo at a reference texel equals the tone exactly while the
   texture's detail ratios (eyes, lips, baked shading) are preserved. */
const SKIN=['#f8e2c6','#efc69e','#e0af80','#cc9663','#b67a4d','#925a35','#744626','#52341d'];
const HAIRC=['#100c0a','#1b1512','#2e2118','#4a3423','#7a5230','#a83c1e','#b98b4e','#e3d3a8','#8a8a8a','#2456c8','#c82e7a','#5a3a1e'];
const HAIR_STYLES=['classic','fade','bald','afro','mohawk','long','curly','ponytail','bun','sideShave','spiky','dreads'];
const HAIR_SEQ=[0,3,1,7,6,2,5,4,0,8,1,9,6,3,10,1,5,2,11,0,7,1];
const SKIN_TEX_REF=[.75,.59,.52];
const _srgbLin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
function skinTintRGB(hex){const n=parseInt(String(hex).replace('#',''),16);
 return [16,8,0].map((sh,i)=>Math.max(0,Math.min(2.6,_srgbLin(((n>>sh)&255)/255)/_srgbLin(SKIN_TEX_REF[i]))))}
function skinTint(hex){const t=skinTintRGB(hex);return new THREE.Color(t[0],t[1],t[2])}
/* 22 hand-balanced archetypes: [skin,style,hair,beard,brow,h,b,shoulder,chest,headW]
   beard 0 none 1 full 2 moustache 3 goatee 4 stubble; brow 1 soft 2 thick 3 high.
   A match spawns 22 consecutive players, so every archetype appears exactly
   once per match and no (skin,style,hair,beard) combination repeats inside a
   team; the kN offset rotates between matches and hash jitter keeps bodies
   from being exact clones. Proportions stay inside realistic footballer
   ranges (height .93-1.09 of base, build .89-1.11). */
const CHAR_ARCH=[
 [0,1,6,0,1,1.02,.94,.99,.97,1.00],[7,3,0,1,2,1.05,1.05,1.06,1.05,1.02],
 [3,0,2,0,1,.98,.96,1.00,.98,.99],[5,11,1,4,2,1.00,.98,1.02,1.00,1.01],
 [1,6,11,3,1,.96,.93,.97,.96,.98],[6,2,0,1,2,1.03,1.08,1.07,1.06,1.03],
 [2,9,3,0,3,1.01,.92,.98,.95,.97],[4,4,9,2,2,.99,.95,1.01,.99,1.00],
 [0,5,4,4,1,1.04,.90,.97,.94,.98],[7,1,1,0,2,.97,1.02,1.04,1.03,1.01],
 [3,7,2,0,1,1.06,.93,.99,.96,.99],[5,6,0,1,2,.95,1.00,1.03,1.02,1.02],
 [1,0,5,4,1,1.00,.97,1.00,.98,1.00],[6,10,1,3,2,1.02,.94,1.01,.97,.98],
 [2,3,2,0,2,.94,1.04,1.05,1.04,1.03],[4,8,3,2,1,1.07,.95,1.00,.96,.97],
 [0,2,8,1,1,.99,1.06,1.04,1.05,1.02],[7,9,0,4,3,1.01,.91,.98,.95,.99],
 [3,11,1,0,2,1.08,.96,1.02,.98,1.00],[5,5,11,3,1,.93,.99,1.00,1.00,1.01],
 [1,7,7,0,3,1.03,.89,.96,.94,.97],[6,0,2,2,2,.98,1.10,1.08,1.07,1.04]];
function charProfile(kN){const a=CHAR_ARCH[((kN%22)+22)%22];
 const hs=(kN*2654435761)>>>0,fr=i=>((hs>>(i*5))&31)/31;
 return{skin:SKIN[a[0]],skinIdx:a[0],style:a[1],hair:HAIRC[a[2]],hairIdx:a[2],
  beard:a[3],brow:a[4],h:a[5]+(fr(0)-.5)*.016,b:a[6]+(fr(1)-.5)*.024,
  shoulder:a[7],chest:a[8],headW:a[9],headH:.97+fr(2)*.07,
  leg:.95+fr(3)*.11,arm:.95+fr(4)*.10,tor:.97+fr(5)*.06,
  thigh:.93+((a[6]-.89)/.22)*.16+(fr(0)-.5)*.04,
  upperArm:.93+((a[6]-.89)/.22)*.15+(fr(1)-.5)*.04,
  nose:.85+fr(2)*.35,seq:HAIR_SEQ[kN%HAIR_SEQ.length]}}
G.charProfile=charProfile;G.skinTones=SKIN;G.hairStyles=HAIR_STYLES;G.hairSeq=HAIR_SEQ;
function makeQ(hex,av,num){
 const o=SU.clone(G.qg.scene);
 const kit=new THREE.Color(hex),dark=kit.clone().multiplyScalar(.55);
 const kN=(G._n=(G._n||0)+1);const prof=charProfile(kN);const skin=av?av.skin:prof.skin,hair=av?av.hair:prof.hair;
 const qStyle=(av&&av.style!=null)?Math.max(0,Math.min(6,Math.round(av.style))):prof.style;
 o.traverse(n=>{if(n.isMesh){n.frustumCulled=false;n.castShadow=QL>=1;if([2,4,9].includes(qStyle)&&(Array.isArray(n.material)?n.material:[n.material]).some(m=>m.name==='Hair'))n.visible=false;n.material=(Array.isArray(n.material)?n.material:[n.material]).map(m=>{m=m.clone();
   if(m.name==='Shirt'){m.color.copy(kit);const KP=window.__KP;if(KP&&KP.pat>0&&normHex(KP.hex)===hex){const sec=new THREE.Color(KP.sec);const pt=KP.pat;m.onBeforeCompile=sh=>{sh.uniforms.kS={value:sec};sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLP=position;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLP;uniform vec3 kS;').replace('#include <color_fragment>','#include <color_fragment>\nfloat kk='+(pt===1?'step(.5,fract(vLP.x*4.2))':pt===2?'step(.5,fract(vLP.y*5.0))':'step(0.0,vLP.x+vLP.y*0.5-0.1)*step(vLP.x+vLP.y*0.5-0.1,0.14)')+';diffuseColor.rgb=mix(diffuseColor.rgb,kS,kk);')}}}else if(false){}else if(m.name==='Pants'){const L=kit.r*.3+kit.g*.59+kit.b*.11;m.color.set(L>.4?'#16203a':'#f4f4f4')}else if(m.name==='Belt')m.color.copy(dark);else if(m.name==='Skin'||m.name==='Face')m.color.set(skin);else if(m.name==='Hair')m.color.set(hair);
   m.roughness=(m.name==='Skin'||m.name==='Face')?.58:.85;m.metalness=0;
   if(m.name==='Skin'||m.name==='Face'){try{enhanceSkinMaterial(m,skin)}catch(e){}}
   if(m.name==='Hair'&&QL>=1){m.map=strandTexture();m.needsUpdate=true}
   return m});if(n.material.length===1)n.material=n.material[0]}});
 const bb=new THREE.Box3().setFromObject(o);const hgt=bb.max.y-bb.min.y||1.8;const s=2.254/hgt;const vb=av?av.b:prof.b,vh=av?av.h:prof.h;o.scale.set(s*vb,s*vh,s*vb);
 o.updateMatrixWorld(true);
 try{const ws=new THREE.Vector3();const sockM=new THREE.MeshStandardMaterial({color:kit,roughness:.8});const bootM=new THREE.MeshStandardMaterial({color:['#111','#e8e8e8','#ff5a1f','#19c3ff','#c6ff3d'][kN%5],roughness:.45,metalness:.2});const soleM=new THREE.MeshStandardMaterial({color:0x080808});
  o.traverse(b=>{if(!b.isBone)return;const side=b.name.endsWith('.L')||b.name.endsWith('.R');if(!side&&b.name!=='Head'&&b.name!=='Torso')return;b.getWorldScale(ws);const ch=b.children.find(c=>c.isBone);
   if(b.name.startsWith('LowerLeg')){const len=ch?ch.position.length():.4;const m=new THREE.Mesh(new THREE.CylinderGeometry(.26,.2,1,10),sockM);m.scale.set(1/ws.x*1,len*.62,1/ws.z*1);m.position.y=len*.45;m.castShadow=false;b.add(m)}
   if(b.name.startsWith('Foot')){const len=ch?ch.position.length():.3;const m=new THREE.Mesh(new THREE.BoxGeometry(.3,1,.3),bootM);m.scale.set(.3/ws.x*1,Math.max(len,.3/ws.y*1.1),.22/ws.z*1);m.position.y=Math.max(len,.3)*.4;b.add(m)}
   if(b.name==='Head'){b.scale.set(.8*prof.headW,.8*prof.headH,.8*prof.headW);b.updateMatrixWorld(true);b.getWorldScale(ws);const hs=HAIR_STYLES[qStyle];const hc=new THREE.MeshStandardMaterial({color:hair,roughness:.9});if(QL>=1)hc.map=strandTexture();const add=(geo,x,y,z,sx,sy,sz,rx,rz)=>{const m=new THREE.Mesh(geo,hc);m.scale.set(sx/ws.x,sy/ws.y,sz/ws.z);m.position.set(x/ws.x,y/ws.y,z/ws.z);m.rotation.set(rx||0,0,rz||0);m.castShadow=false;m.userData.noShadow=true;b.add(m)};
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
    const bd=av?(av.beard?1:0):prof.beard;if(bd===1)add(SP,0,-.42,.2,.2,.19,.16);else if(bd===2)add(SP,0,-.3,.3,.13,.045,.07);else if(bd===3)add(SP,0,-.48,.22,.11,.13,.1);else if(bd===4)add(SP,0,-.42,.19,.22,.17,.15)}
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

 let rleg=null;o.traverse(n=>{if(n.isBone&&n.name==='UpperLeg.R')rleg=n});
 const sh=new THREE.Mesh(new THREE.CircleGeometry(1.5,16),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.03;g.add(sh);
  try{if(av&&window.FACE_EDITOR&&window.FACE_EDITOR.applyTo)window.FACE_EDITOR.applyTo(o,THREE)}catch(e){console.warn('face editor',e)}
 try{let _fe=null;o.traverse(n=>{if(n.name==='FaceEditor')_fe=n});if(_fe)enhanceFaceEditor(_fe,(av&&av.skin)||'#cf9a68')}catch(e){}
 return{g,mixer,A,q:true,rleg,hex,ang:0,run:A.Run,walk:A.Walk,la:null,ra:null,hairStyle:HAIR_STYLES[qStyle],prof,skin}}
const QV=new THREE.Vector3();const BAX=new THREE.Vector3(1,0,0);
function qAnim(c,p,sp,dt){const A=c.A;let w={Idle:0,Walk:0,Jog:0,Run:0,Sprint:0,Victory:0,Roll:0,Defeat:0,RecieveHit:0,Kick:0,Pass:0,Skill:0,Tackle:0,Header:0,Throw:0,Jump:0,Dance:0,Bicycle:0};
 const ov=(n,t0,ts,du)=>{const a=A[n];if(!a)return;c.ov=n;c.ovT=du;a.reset();a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.time=t0;a.timeScale=ts;a.play()};
 if(p.skT>0&&!c.skOn)ov('Skill',0,1.5,p.skDur||.55);c.skOn=p.skT>0;
 if(p.kk>.25&&!c.kkOn){if(p.kd===2)ov('Pass',0,1.45,.8);else ov('Kick',0,1.55,.85)}c.kkOn=p.kk>.05;
 if(c.ovT>0){c.ovT-=dt}
 const down=p.lunge>0&&!!p.slide;if(down&&!c.downOn&&A.Roll){A.Roll.reset();A.Roll.setLoop(THREE.LoopOnce,1);A.Roll.clampWhenFinished=true;A.Roll.timeScale=1.35;A.Roll.play()}c.downOn=down;
 if(p.cel>0)w.Victory=1;else if(c.ovT>0&&!(p.sad>0||p.hit>0))w[c.ov]=1;else if(p.sad>0&&A.Defeat)w.Defeat=1;else if(p.hit>0&&A.RecieveHit)w.RecieveHit=1;else if(p.lunge>0&&p.slide)w.Roll=1;else{/* gait bands matched to engine speeds (u/s): walk ~19, jog ~38, run ~62, sprint ~88.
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
 /* Gait clips are real Mixamo locomotion (walk 8da20730, jog 93bbfe34, run mocaprun01):
    chest up-vector stays within ~17deg of vertical for the whole clip. The old q*
    clips were all one tripping/falling take and must never be used for locomotion. */
 A.Idle&&(A.Idle.timeScale=1);A.Defeat&&(A.Defeat.timeScale=.6);A.Walk&&(A.Walk.timeScale=cl2(sp/15,.8,1.55));A.Jog&&(A.Jog.timeScale=cl2(sp/31,.85,1.5));
 A.Run&&(A.Run.timeScale=cl2(sp/62,.8,1.35));A.Sprint&&(A.Sprint.timeScale=cl2(sp/62,.9,1.45));
 if(A.Roll)A.Roll.timeScale=1.45;
 c.mixer.update(dt);if(c.fbones&&c.fbones.length){c.g.updateMatrixWorld(true);let by=1e9;const v=QV;c.fbones.forEach(b=>{b.getWorldPosition(v);c.g.worldToLocal(v);if(v.y<by)by=v.y});const sole=by+G.rpK*c.sc;if(isFinite(sole)){const ty=cl2(c.o.position.y-sole,(c.baseY||0)-.3,(c.baseY||0)+.3);c.o.position.y+=(ty-c.o.position.y)*Math.min(1,dt*14)}}}

/* v5 realistic legal moves: gf_* = GameplayFootball animations (Unlicense,
   via soccerviewer MIT glTF conversion), ua_* = Quaternius Universal
   Animation Library (CC0), both retargeted onto this Mixamo skeleton
   (world-space delta, 30fps) into assets/p/clips.json. The old q* clips
   were one broken take resampled and were removed. Locomotion Run/Sprint
   keep the mocap run (UA sprint lean measured ~38deg, too much). */
const RMAP={Idle:'ua_idle',Walk:'ua_walk',Jog:'ua_jog',Sprint:'ua_sprint',Run:'mocaprun01'/* v6: use the real jog/sprint clips that were downloaded but never wired */,Kick:'gf_kick',Pass:'gf_pass',Skill:'gf_dribble',Victory:'gf_celebrate',Defeat:'gf_sad',Roll:'gf_slide',RecieveHit:'gf_trip',Header:'gf_header',Throw:'gf_throw',Jump:'ua_jump',Dance:'ua_dance',Bicycle:'gf_bicycle'};
function rClip(c,bones,rest){const tr=c.tr.map(t=>{const k=t.n.split('.');const b=bones[k[0].replace('mixamorig','')];if(!b)return null;
  if(k[1]==='position'){const v=new Float32Array(t.v.length);for(let i=0;i<v.length;i+=3){v[i]=rest[0];v[i+1]=t.v[i+1]*.01;v[i+2]=rest[2]}return new THREE.VectorKeyframeTrack(b+'.position',t.t,v)}
  return new THREE.QuaternionKeyframeTrack(b+'.quaternion',t.t,Float32Array.from(t.v))}).filter(Boolean);return new THREE.AnimationClip(c.id,c.dur,tr)}
const FIXROT={'mocaprun01':-1,'885b149d':-1};const TRIMT={};/* gf_* clips are already trimmed action takes */
function withTimeout(p,ms,label){return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error(label+' timeout')),ms))])}
/* ---- light preview model path ----
   Character preview must NOT wait for the full match init (stadium 1.36MB
   with no timeout + grass + player.glb + clips.json 1.29MB + ... >9MB),
   which timed out / hung forever on weak devices and left only the 2D
   drawing. This loads ONLY the one realistic character (~3.15MB total:
   gltf 86KB + scene_lo.bin 2.64MB + body.jpg 211KB + hair.png 215KB),
   streaming bytes for true progress, retrying each file, then handing
   GLTFLoader blob URLs so nothing downloads twice. No clips: the preview
   poses procedurally (arms down + breathing sway). */
const PV_FILES=[['assets/p/player_lo.gltf',86514],['assets/p/scene_lo.bin',2640920],['assets/p/body.jpg',211135],['assets/p/hair.png',215203]];
let rpModelP=null;
async function pvFetch(url,expect,onBytes){
 for(let a=0;a<3;a++){try{
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),60000);
  const r=await fetch(url,{signal:ctl.signal});if(!r.ok)throw new Error(url+' '+r.status);
  if(!r.body||!r.body.getReader){const b=await r.blob();clearTimeout(to);onBytes(b.size);return b}
  const rd=r.body.getReader(),parts=[];let got=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onBytes(value.length)}
  clearTimeout(to);return new Blob(parts);
 }catch(e){if(a===2)throw e;await new Promise(r=>setTimeout(r,800*(a+1)))}}
}
function loadRealModel(onP){
 if(G.rp&&G.rp.scene)return Promise.resolve(G.rp);
 if(rpModelP)return rpModelP;
 const total=PV_FILES.reduce((a,f)=>a+f[1],0);let loaded=0;
 const report=()=>{try{onP&&onP(Math.min(loaded,total),total)}catch(e){}};
 rpModelP=(async()=>{
  const blobs={};
  /* parallel: the 2.64MB bin dominates; sequential added ~1.2s of RTT+small
     files on a slow link for no reason (measured in perf simulateLoad) */
  await Promise.all(PV_FILES.map(async([url,sz])=>{
   blobs[url.split('/').pop()]=await pvFetch(url,sz,n=>{loaded+=n;report()})}));
  loaded=total;report();
  const mgr=new THREE.LoadingManager();
  mgr.setURLModifier(u=>{const b=blobs[u.split('/').pop().split('?')[0]];return b?URL.createObjectURL(b):u});
  const gl=await withTimeout(new Promise((res,rej)=>new GLTFLoader(mgr).load('assets/p/player_lo.gltf',res,undefined,rej)),60000,'player model');
  if(!G.rp)G.rp={scene:gl.scene,clips:{}};else if(!G.rp.scene)G.rp.scene=gl.scene;
  return G.rp;
 })().catch(e=>{rpModelP=null;throw e});
 return rpModelP;
}
G.loadPreviewModel=loadRealModel;
async function loadReal(){
 const rp=await loadRealModel();
 if(rp.clips&&rp.clips.Idle)return;
 /* default cache: sw.js serves assets/ stale-while-revalidate, so repeat
    opens skip the 1.29MB revalidation the old no-cache forced every time */
 const attempt=()=>withTimeout(fetch('assets/p/clips.json?v=20261222-5').then(r=>{if(!r.ok)throw new Error('clips '+r.status);return r.json()}),45000,'clips');
 let cj,ce;for(let a=0;a<3&&!cj;a++){try{cj=await attempt()}catch(e){ce=e;console.warn('loadReal retry',a,e);await new Promise(r=>setTimeout(r,800*(a+1)))}}if(!cj)throw ce||new Error('clips failed')
 const gl={scene:rp.scene};
 const bones={};let hips=null;gl.scene.traverse(n=>{if(n.isBone){const k=n.name.replace(/^mixamorig5/,'').replace(/_\d+$/,'');bones[k]=n.name;if(k==='Hips')hips=n}});
 const rest=hips.position.toArray();const clips=rp.clips||(rp.clips={});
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
  clips[k]=cl}}
/* ---- hairstyles: one merged low-poly mesh per player, parented to the Head
   bone so it follows every clip rigidly (no clip changes). Parts are authored
   in model metres around the original hair bbox centre (0,1.672,.008),
   front = +Z. Styles 0-6 keep the avatar-picker meaning (classic, fade,
   bald, afro, mohawk, long, curly); 7-11 are extra NPC cuts. For styles >=2
   the original 4844-triangle hair mesh is hidden and replaced by ~150-650
   triangles of shared, cached geometry: net triangle saving, +0 net draw
   calls (one mesh swapped for one mesh; beard rides in the same mesh). */
function hairParts(style,beard){
 const face=arguments[2];const P=[];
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
 const bd=beard===true?1:(beard|0);
 if(bd===1)ball(0,-.112,.056,.064,.056,.042);
 else if(bd===2)ball(0,-.09,.084,.04,.013,.018);
 else if(bd===3)ball(0,-.13,.06,.032,.04,.03);
 else if(bd===4)P.push(['ball',0,-.108,.05,.07,.05,.045,0,0,0,'stubble']);
 if(face&&face.brow){const bw=face.brow,by=bw===3?-.038:-.046,bt=bw===2?.0055:.0035,ba=bw===2?.16:.07;
  P.push(['box',-.037,by,.09,.017,bt,.005,-.15,0,ba]);P.push(['box',.037,by,.09,.017,bt,.005,-.15,0,-ba])}
 if(face&&face.nose){const nz=face.nose;P.push(['ball',0,-.084,.096,.016*nz,.027*nz,.02*nz,0,0,0,'skin'])}
 return P}
const _hairGeoC={},_hairMatC={};
function hairGeometry(style,beard,face,hcol,skinHex){
 const key=style+'|'+beard+'|'+(face?face.brow+'/'+face.nose.toFixed(2):'')+'|'+hcol+'|'+skinHex;
 if(_hairGeoC[key])return _hairGeoC[key];
 const base={cap:new THREE.SphereGeometry(1,11,7,0,Math.PI*2,0,1.95),ball:new THREE.SphereGeometry(1,10,7),curl:new THREE.SphereGeometry(1,6,4),box:new THREE.BoxGeometry(2,2,2),tail:new THREE.CylinderGeometry(1,.45,2,7,1,true),cone:new THREE.ConeGeometry(1,2,7,1,true)};
 const pos=[],nor=[],col=[],uvA=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
 const cHair=new THREE.Color(hcol||'#1b1512'),cSkin=new THREE.Color(skinHex||'#cf9a68');
 const cStub=cSkin.clone().lerp(cHair,.55);
 hairParts(style,beard,face).forEach(p=>{const g=base[p[0]].clone();e.set(p[7],p[8],p[9]);q.setFromEuler(e);
  m.compose(new THREE.Vector3(p[1],p[2],p[3]),q,new THREE.Vector3(p[4],p[5],p[6]));g.applyMatrix4(m);
  const ng=g.index?g.toNonIndexed():g;pos.push(...ng.attributes.position.array);nor.push(...ng.attributes.normal.array);
  const c=p[10]==='skin'?cSkin:p[10]==='stubble'?cStub:cHair;
  const pa=ng.attributes.position;
  for(let i=0;i<pa.count;i++){col.push(c.r,c.g,c.b);uvA.push(pa.getX(i)*7,pa.getY(i)*7)}});
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvA,2));
 geo.computeBoundingSphere();_hairGeoC[key]=geo;return geo}
/* Head-bone anchor shared by the hair mesh and the face-detail mesh: measure
   where the original skinned hair actually sits in bind-pose world space
   (sampled skinned vertices) instead of guessing the model scale, then
   convert that placement through the head bone's inverse world matrix: the
   mesh becomes a rigid child of the head, so every clip moves it exactly
   with the skull, never independently. */
function headAnchor(o,hairMesh){
 let head=null;o.traverse(n=>{if(n.isBone&&/Head_\d+$/.test(n.name))head=n});
 if(!head)return null;
 o.updateMatrixWorld(true);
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
 return{head,center,scaleV}}
function attachHair(o,style,beard,hcol,hairMesh,face,skinHex){
 if(!hairParts(style,beard,face).length)return null;
 const placed=headAnchor(o,hairMesh);if(!placed)return null;
 const mat=_hairMatC.vc||(_hairMatC.vc=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0}));
 if(QL>=1&&!mat.map){mat.map=strandTexture();mat.needsUpdate=true}
 const mesh=new THREE.Mesh(hairGeometry(style,beard,face,hcol,skinHex),mat);
 mesh.name='HairStyle_'+HAIR_STYLES[style];mesh.castShadow=false;mesh.frustumCulled=false;mesh.userData.noShadow=true;
 const desired=new THREE.Matrix4().compose(placed.center,new THREE.Quaternion(),placed.scaleV);
 new THREE.Matrix4().copy(placed.head.matrixWorld).invert().multiply(desired)
  .decompose(mesh.position,mesh.quaternion,mesh.scale);
 placed.head.add(mesh);return mesh}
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
/* ================= face realism (procedural, no external assets) =================
   The realistic model's face is painted into the Body texture and NPCs had no
   3D eyes at all, so faces read flat in close-ups. This layer adds:
   1. A per-skin-tone procedural detail texture (mottling, pores, freckles,
      soft redness) multiplied over the painted Body map, plus a matching
      bump/roughness map so pores catch the stadium light.
   2. ONE merged "FaceDetail" mesh per player (eyes with veined sclera,
      radial iris, pupil, catchlight, upper lid + lash line, strand-textured
      brows, striated lips, cheek/nose/ear flush, eye-socket shading) sharing
      one canvas atlas + one material: +1 draw call per player, hidden by the
      distance LOD in renderCore. It rides the same head-bone anchor as the
      hair mesh, in the same authored frame (front = +Z, brow y=-.046).
   3. The same textures applied to the face-editor group of the user's own
      character (its flat-coloured parts gain skin/eye/lip/hair detail).
   Quality: QL0 = none of it (painted face + old brow boxes, +0 draw calls);
   QL1 = overlay + 128px skin detail; QL2 = 256px skin detail, 512px atlas,
   extra lash cones. Textures/geometries are cached with hard LRU caps.
   The pure painters/specs between the FACE-REALISM markers take a canvas-like
   ctx and are unit-tested in Node (tests/realism-face.test.mjs). */
/* FACE-REALISM-BEGIN */
const FACE_EYE_COLORS=['#3a2415','#2a1a10','#4a2e1a','#5a3a20','#6b4a26','#7a5a30','#8a6a3a','#5c5a2e','#3f5a3a','#2e4a5e','#4a6a8a','#6a6a6a'];
function faceRng(seed){let a=(seed>>>0)||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function faceHexRGB(hex){const n=parseInt(String(hex||'#cf9a68').replace('#',''),16);return[(n>>16)&255,(n>>8)&255,n&255]}
function faceMixHex(a,b,t){const A=faceHexRGB(a),B=faceHexRGB(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function faceLum(hex){const c=faceHexRGB(hex);return(.2126*c[0]+.7152*c[1]+.0722*c[2])/255}
function faceLipColor(skin){const lum=faceLum(skin);
 let c=faceMixHex(skin,'#a03a2c',.5+(1-lum)*.18);
 if(lum<.32)c=faceMixHex(c,'#452118',.55);return c}
function faceEyeColor(kN,avEye){if(avEye&&/^#[0-9a-f]{6}$/i.test(avEye))return avEye;
 const h=((kN||1)*2654435761)>>>0;return FACE_EYE_COLORS[h%FACE_EYE_COLORS.length]}
function faceDetailPlan(ql){if(ql<=0)return{overlay:false,skinSize:0,atlasSize:0,pores:0,lashes:0,drawCallsPerPlayer:0};
 if(ql===1)return{overlay:true,skinSize:128,atlasSize:256,pores:1100,lashes:0,drawCallsPerPlayer:1};
 return{overlay:true,skinSize:256,atlasSize:512,pores:2400,lashes:5,drawCallsPerPlayer:1}}
function faceCacheGet(cache,key,limit,create,onEvict){
 if(cache.has(key)){const v=cache.get(key);cache.delete(key);cache.set(key,v);return v}
 const v=create();cache.set(key,v);
 while(cache.size>limit){const k0=cache.keys().next().value;const old=cache.get(k0);cache.delete(k0);if(onEvict)onEvict(old,k0)}
 return v}
function facePoreList(seed,pores,size){const rng=faceRng(seed),out=[];
 for(let i=0;i<pores;i++)out.push([rng()*size,rng()*size,.6+rng()*1.3,rng()]);
 return out}
const _faceWrap=(x,y,size,margin,fn)=>{const xs=[0];if(x<margin)xs.push(size);if(x>size-margin)xs.push(-size);
 const ys=[0];if(y<margin)ys.push(size);if(y>size-margin)ys.push(-size);
 for(const dx of xs)for(const dy of ys)fn(x+dx,y+dy)};
function paintSkinDetail(x,ox,oy,size,skinHex,seed,pores,poreList){
 const rng=faceRng(seed^0x9e37),lum=faceLum(skinHex);
 x.fillStyle='rgb(252,247,242)';x.fillRect(ox,oy,size,size);
 const blotchCols=lum>.5?['214,120,96','196,96,80','226,170,120','205,150,110']
  :lum>.28?['176,92,64','150,74,52','196,128,84','128,72,48']
  :['140,76,50','112,58,40','160,102,64','96,54,38'];
 const blotchA=.05+(1-lum)*.03;
 for(let i=0;i<38;i++){const cx=rng()*size,cy=rng()*size,r=size*(.08+rng()*.2);
  const col=blotchCols[(rng()*blotchCols.length)|0],a=blotchA*(.5+rng());
  _faceWrap(cx,cy,size,r,(wx,wy)=>{const g=x.createRadialGradient(ox+wx,oy+wy,0,ox+wx,oy+wy,r);
   g.addColorStop(0,'rgba('+col+','+a.toFixed(3)+')');g.addColorStop(1,'rgba('+col+',0)');
   x.fillStyle=g;x.beginPath();x.arc(ox+wx,oy+wy,r,0,7);x.fill()})}
 /* soft redness patches (cheek/nose/ear flush is geometric; this is the
    general subsurface warmth that tiles over arms/legs too) */
 for(let i=0;i<12;i++){const cx=rng()*size,cy=rng()*size,r=size*(.05+rng()*.09);
  const a=(.035+rng()*.04)*(1.15-lum*.55);
  _faceWrap(cx,cy,size,r,(wx,wy)=>{const g=x.createRadialGradient(ox+wx,oy+wy,0,ox+wx,oy+wy,r);
   g.addColorStop(0,'rgba(198,84,66,'+a.toFixed(3)+')');g.addColorStop(1,'rgba(198,84,66,0)');
   x.fillStyle=g;x.beginPath();x.arc(ox+wx,oy+wy,r,0,7);x.fill()})}
 const freckles=lum>.45?240:lum>.25?110:40;
 for(let i=0;i<freckles;i++){const cx=rng()*size,cy=rng()*size,r=.7+rng()*1.6;
  x.fillStyle='rgba(120,72,44,'+(.05+rng()*.1).toFixed(3)+')';
  _faceWrap(cx,cy,size,r+1,(wx,wy)=>{x.beginPath();x.arc(ox+wx,oy+wy,r,0,7);x.fill()})}
 const list=poreList||facePoreList(seed,pores,size);
 for(const[px,py,pr,pv]of list){
  x.fillStyle='rgba(96,58,40,'+(.05+pv*.07).toFixed(3)+')';
  _faceWrap(px,py,size,3,(wx,wy)=>x.fillRect(ox+wx,oy+wy,pr,pr));
  x.fillStyle='rgba(255,255,255,'+(.04+pv*.05).toFixed(3)+')';
  _faceWrap(px,py,size,3,(wx,wy)=>x.fillRect(ox+wx+pr,oy+wy+pr,pr,pr))}
 x.lineWidth=1;
 for(let i=0;i<130;i++){const cx=rng()*size,cy=rng()*size,a=rng()*Math.PI,l=3+rng()*7;
  x.strokeStyle='rgba(110,70,50,'+(.03+rng()*.04).toFixed(3)+')';
  _faceWrap(cx,cy,size,l+2,(wx,wy)=>{x.beginPath();x.moveTo(ox+wx,oy+wy);
   x.lineTo(ox+wx+Math.cos(a)*l,oy+wy+Math.sin(a)*l);x.stroke()})}
}
function paintSkinBump(x,ox,oy,size,seed,pores,poreList){
 const rng=faceRng(seed^0x51f7);
 x.fillStyle='rgb(202,202,202)';x.fillRect(ox,oy,size,size);
 for(let i=0;i<26;i++){const cx=rng()*size,cy=rng()*size,r=size*(.07+rng()*.18);
  const v=rng()<.5?168:226,a=.10+rng()*.14;
  _faceWrap(cx,cy,size,r,(wx,wy)=>{const g=x.createRadialGradient(ox+wx,oy+wy,0,ox+wx,oy+wy,r);
   g.addColorStop(0,'rgba('+v+','+v+','+v+','+a.toFixed(3)+')');
   g.addColorStop(1,'rgba('+v+','+v+','+v+',0)');
   x.fillStyle=g;x.beginPath();x.arc(ox+wx,oy+wy,r,0,7);x.fill()})}
 const list=poreList||facePoreList(seed,pores,size);
 for(const[px,py,pr,pv]of list){
  x.fillStyle='rgba(105,105,105,'+(.35+pv*.4).toFixed(3)+')';
  _faceWrap(px,py,size,3,(wx,wy)=>x.fillRect(ox+wx,oy+wy,pr,pr));
  x.fillStyle='rgba(240,240,240,'+(.3+pv*.35).toFixed(3)+')';
  _faceWrap(px,py,size,3,(wx,wy)=>x.fillRect(ox+wx+pr,oy+wy+pr,pr,pr))}
 x.lineWidth=1;
 for(let i=0;i<170;i++){const cx=rng()*size,cy=rng()*size,a=rng()*Math.PI,l=4+rng()*10;
  x.strokeStyle='rgba(120,120,120,'+(.10+rng()*.16).toFixed(3)+')';
  _faceWrap(cx,cy,size,l+2,(wx,wy)=>{x.beginPath();x.moveTo(ox+wx,oy+wy);
   x.quadraticCurveTo(ox+wx+Math.cos(a)*l*.5,oy+wy+Math.sin(a)*l*.5+1.5,
    ox+wx+Math.cos(a)*l,oy+wy+Math.sin(a)*l);x.stroke()})}
}
function paintSclera(x,ox,oy,w,h,seed,full){
 const rng=faceRng(seed^0x31a5),cx=ox+w/2,cy=oy+h/2;
 x.save();
 if(full){x.fillStyle='#f2ede6';x.fillRect(ox,oy,w,h)}
 else{x.beginPath();x.moveTo(ox+w*.02,cy);
  x.quadraticCurveTo(cx,oy-h*.06,ox+w*.98,cy);
  x.quadraticCurveTo(cx,oy+h*1.06,ox+w*.02,cy);x.closePath();
  const g=x.createRadialGradient(cx,cy,2,cx,cy,w*.52);
  g.addColorStop(0,'#fbf8f3');g.addColorStop(.72,'#f1eadf');g.addColorStop(1,'#d9cdbd');
  x.fillStyle=g;x.fill();x.clip()}
 for(let i=0;i<16;i++){const side=i%2?1:-1,sx=cx+side*w*(.3+rng()*.18),sy=cy+(rng()-.5)*h*.7;
  x.strokeStyle='rgba(186,72,64,'+(.10+rng()*.16).toFixed(3)+')';x.lineWidth=Math.max(1,w*.004);
  x.beginPath();x.moveTo(sx,sy);
  x.quadraticCurveTo(sx-side*w*.14,sy+(rng()-.5)*h*.3,cx+side*w*.1,cy+(rng()-.5)*h*.34);x.stroke()}
 const sh=x.createLinearGradient(0,oy,0,oy+h);
 sh.addColorStop(0,'rgba(90,60,48,.34)');sh.addColorStop(.3,'rgba(90,60,48,0)');
 sh.addColorStop(.82,'rgba(90,60,48,0)');sh.addColorStop(1,'rgba(90,60,48,.20)');
 x.fillStyle=sh;x.fillRect(ox,oy,w,h);
 x.fillStyle='rgba(214,130,116,.5)';
 x.beginPath();x.ellipse(ox+w*.045,cy,w*.028,h*.11,0,0,7);x.fill();
 x.beginPath();x.ellipse(ox+w*.955,cy,w*.028,h*.11,0,0,7);x.fill();
 if(!full){x.strokeStyle='rgba(38,26,20,.92)';x.lineWidth=Math.max(1.4,h*.045);
  x.beginPath();x.moveTo(ox+w*.03,cy);x.quadraticCurveTo(cx,oy-h*.055,ox+w*.97,cy);x.stroke();
  x.lineWidth=Math.max(1,h*.02);
  for(let i=0;i<17;i++){const t=i/16,lx=ox+w*(.08+.84*t);
   const ly=cy-(Math.sin(t*Math.PI)*h*.5)+h*.04;
   x.beginPath();x.moveTo(lx,ly);x.lineTo(lx+(t-.5)*w*.03,ly-h*.13);x.stroke()}}
 x.restore();
}
function paintIris(x,ox,oy,w,h,seed,cxFrac){
 const rng=faceRng(seed^0x77c3),cx=ox+w*(cxFrac==null?.5:cxFrac),cy=oy+h/2,r=Math.min(w,h)*.48;
 x.save();x.beginPath();x.arc(cx,cy,r,0,7);x.clip();
 const g=x.createRadialGradient(cx,cy,r*.1,cx,cy,r);
 g.addColorStop(0,'#8f8f8f');g.addColorStop(.45,'#c9c9c9');g.addColorStop(.8,'#a8a8a8');g.addColorStop(1,'#3c3c3c');
 x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2);
 for(let i=0;i<110;i++){const a=rng()*Math.PI*2,r0=r*(.3+rng()*.18),r1=r*(.82+rng()*.15);
  const dark=rng()<.62;
  x.strokeStyle=dark?'rgba(30,30,30,'+(.25+rng()*.45).toFixed(3)+')'
   :'rgba(245,245,245,'+(.2+rng()*.4).toFixed(3)+')';
  x.lineWidth=Math.max(1,r*.016);
  x.beginPath();x.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);
  x.lineTo(cx+Math.cos(a+.03)*r1,cy+Math.sin(a+.03)*r1);x.stroke()}
 x.strokeStyle='rgba(24,24,24,.85)';x.lineWidth=r*.09;
 x.beginPath();x.arc(cx,cy,r*.94,0,7);x.stroke();
 x.strokeStyle='rgba(40,40,40,.5)';x.lineWidth=r*.05;
 x.beginPath();x.arc(cx,cy,r*.52,0,7);x.stroke();
 x.fillStyle='rgba(255,255,255,.95)';
 x.beginPath();x.arc(cx-r*.34,cy-r*.38,r*.13,0,7);x.fill();
 x.fillStyle='rgba(255,255,255,.35)';
 x.beginPath();x.arc(cx+r*.4,cy+r*.42,r*.08,0,7);x.fill();
 x.restore();
}
function paintLip(x,ox,oy,w,h,seed,full){
 const rng=faceRng(seed^0x2b9d),cx=ox+w/2,cy=oy+h/2;
 x.save();
 if(full){x.fillStyle='#efe2dc';x.fillRect(ox,oy,w,h)}
 else{x.beginPath();x.ellipse(cx,cy,w*.49,h*.47,0,0,7);
  const g=x.createLinearGradient(0,oy,0,oy+h);
  g.addColorStop(0,'#e8d5cd');g.addColorStop(.42,'#f6ece6');
  g.addColorStop(.62,'#fbf3ec');g.addColorStop(1,'#dfc8bd');
  x.fillStyle=g;x.fill();x.clip()}
 for(let i=0;i<90;i++){const lx=ox+rng()*w;
  x.strokeStyle='rgba(120,70,60,'+(.06+rng()*.13).toFixed(3)+')';
  x.lineWidth=Math.max(1,w*.003);
  x.beginPath();x.moveTo(lx,oy+h*.08);
  x.quadraticCurveTo(lx+(rng()-.5)*w*.02,cy,lx+(rng()-.5)*w*.015,oy+h*.92);x.stroke()}
 const sheen=x.createLinearGradient(0,oy+h*.34,0,oy+h*.72);
 sheen.addColorStop(0,'rgba(255,255,255,0)');sheen.addColorStop(.5,'rgba(255,255,255,.4)');
 sheen.addColorStop(1,'rgba(255,255,255,0)');
 x.fillStyle=sheen;x.fillRect(ox,oy,w,h);
 x.restore();
}
function paintBrow(x,ox,oy,w,h,seed){
 const rng=faceRng(seed^0x64e1);
 x.save();x.beginPath();
 x.moveTo(ox+w*.02,oy+h*.62);
 x.quadraticCurveTo(ox+w*.4,oy+h*.08,ox+w*.98,oy+h*.44);
 x.quadraticCurveTo(ox+w*.55,oy+h*.78,ox+w*.1,oy+h*.92);
 x.quadraticCurveTo(ox+w*.02,oy+h*.8,ox+w*.02,oy+h*.62);x.closePath();x.clip();
 x.fillStyle='rgba(70,70,70,.55)';x.fillRect(ox,oy,w,h);
 for(let i=0;i<170;i++){const t=rng(),lx=ox+w*(.04+.92*t);
  const ly=oy+h*(.78-.42*Math.sin(t*Math.PI*.85))+(rng()-.5)*h*.34;
  const ang=-.9+t*1.15+(rng()-.5)*.35,l=h*(.3+rng()*.42);
  const v=20+((rng()*70)|0);
  x.strokeStyle='rgba('+v+','+v+','+v+','+(.5+rng()*.5).toFixed(3)+')';
  x.lineWidth=Math.max(1,h*.028);
  x.beginPath();x.moveTo(lx,ly);x.lineTo(lx+Math.cos(ang)*l,ly+Math.sin(ang)*l);x.stroke()}
 x.restore();
}
function paintStrands(x,ox,oy,w,h,seed){
 const rng=faceRng(seed^0x19f3);
 x.fillStyle='rgb(216,216,216)';x.fillRect(ox,oy,w,h);
 for(let i=0;i<340;i++){const lx=ox+rng()*w,drift=(rng()-.5)*w*.06;
  const dark=rng()<.72,v=dark?70+((rng()*80)|0):235+((rng()*20)|0);
  x.strokeStyle='rgba('+v+','+v+','+v+','+(.16+rng()*.3).toFixed(3)+')';
  x.lineWidth=Math.max(1,w*.004);
  x.beginPath();x.moveTo(lx,oy-2);
  x.quadraticCurveTo(lx+drift,oy+h*.5,lx+drift*1.6,oy+h+2);x.stroke()}
}
/* atlas regions in UV space (v measured from the bottom, CanvasTexture flipY) */
const FACE_ATLAS={sclera:[0,.75,.5,.25],iris:[.5,.75,.25,.25],lip:[0,.5,.5,.25],
 brow:[.5,.5,.5,.25],skin:[0,0,.5,.5],strand:[.5,0,.5,.5]};
const FACE_ROUGH={sclera:44,iris:28,lip:96,brow:228,skin:204,strand:236};
function faceAtlasRect(region,size){const r=FACE_ATLAS[region];
 return[r[0]*size,(1-r[1]-r[3])*size,r[2]*size,r[3]*size]}
function paintFaceAtlas(x,size,skinHex){
 const seed=0xFACE;
 let[ox,oy,w,h]=faceAtlasRect('sclera',size);paintSclera(x,ox,oy,w,h,seed,false);
 [ox,oy,w,h]=faceAtlasRect('iris',size);paintIris(x,ox,oy,w,h,seed,.5);
 [ox,oy,w,h]=faceAtlasRect('lip',size);paintLip(x,ox,oy,w,h,seed,false);
 [ox,oy,w,h]=faceAtlasRect('brow',size);paintBrow(x,ox,oy,w,h,seed);
 [ox,oy,w,h]=faceAtlasRect('skin',size);
 paintSkinDetail(x,ox,oy,w,skinHex||'#cf9a68',seed,700);
 [ox,oy,w,h]=faceAtlasRect('strand',size);paintStrands(x,ox,oy,w,h,seed);
}
function paintFaceRoughAtlas(x,size){
 for(const k in FACE_ATLAS){const[ox,oy,w,h]=faceAtlasRect(k,size),v=FACE_ROUGH[k];
  x.fillStyle='rgb('+v+','+v+','+v+')';x.fillRect(ox,oy,w,h)}
}
/* merged face-detail parts in the hair-mesh authored frame. Colours are baked
   as vertex colours; the atlas supplies shape/alpha/detail per region. */
function facePartSpecs(o){
 const skin=o.skin||'#cf9a68',hair=o.hair||'#1b1512',eye=o.eye||'#3a2415';
 const lum=faceLum(skin),flush=.2-lum*.1,lip=faceLipColor(skin);
 const P=[];const add=(kind,region,color,x,y,z,sx,sy,sz,rx,ry,rz,flip)=>
  P.push({kind,region,color,x,y,z,sx,sy,sz,rx:rx||0,ry:ry||0,rz:rz||0,flip:!!flip});
 const socket=faceMixHex(skin,'#6b4a3a',.3),lid=faceMixHex(skin,'#8a5a44',.17);
 const cheek=faceMixHex(skin,'#c25a44',flush),noseC=faceMixHex(skin,'#b85a44',flush*.55);
 const earC=faceMixHex(skin,'#c25a44',flush*.8),browC=faceMixHex(hair,'#000000',.15);
 const lashC=faceMixHex(hair,'#000000',.4);
 for(const s of[-1,1]){
  add('ball','skin',socket,s*.036,-.061,.073,.020,.014,.007,0,-s*.18,0);
  add('ball','sclera','#ffffff',s*.036,-.062,.079,.0152,.0098,.0062,0,-s*.15,0,s<0);
  add('ball','iris',eye,s*.036,-.062,.0845,.0069,.0069,.0028);
  add('ball','skin','#0a0806',s*.036,-.062,.0868,.0034,.0034,.0018);
  add('ball','skin','#ffffff',s*.036-.0022,-.0594,.088,.0016,.0016,.0009);
  add('ball','skin',lid,s*.036,-.0542,.0805,.0162,.0062,.0052,-.25,-s*.15,0);
  add('box','strand',lashC,s*.036,-.0556,.0858,.0148,.0016,.0016,0,-s*.12,-s*.05);
  const bw=o.brow||1,by=bw===3?-.040:-.0465,bt=bw===2?.0052:.0038,ba=bw===2?.14:.08;
  add('ball','brow',browC,s*.037,by,.088,.0195,bt,.0045,0,-s*.1,-s*ba,s<0);
  add('ball','skin',cheek,s*.054,-.096,.056,.027,.019,.012,0,-s*.55,0);
  add('ball','skin',noseC,s*.0145,-.104,.081,.0095,.007,.007,0,-s*.3,0);
  add('ball','skin',earC,s*.091,-.072,-.002,.009,.021,.015,0,0,s*.1);
  const lashes=o.lashes||0;
  for(let i=0;i<lashes;i++){const t=lashes===1?.5:i/(lashes-1);
   add('cone','strand',lashC,s*(.0245+.023*t),-.0568+Math.sin(t*Math.PI)*.0022,.0865,
    .0009,.0034,.0009,2.35,0,s*(t-.5)*.7)}
 }
 const nz=o.nose||1;
 add('ball','skin',noseC,0,-.084,.093,.0155*nz,.026*nz,.019*nz);
 add('ball','lip',lip,0,-.1375,.070,.024,.0062,.0085);
 add('ball','lip',faceMixHex(lip,'#ffffff',.07),0,-.149,.069,.020,.0072,.009);
 add('box','skin',faceMixHex(skin,'#3a1c14',.62),0,-.1432,.0765,.021,.0013,.002);
 return P;
}
/* FACE-REALISM-END */
/* ---- THREE glue: cached textures, merged geometry, material enhancement ---- */
const _skinTexC=new Map(),_faceGeoC=new Map();
let _faceAtlasT=null,_strandT=null,_scleraT=null,_irisT=null,_lipT=null;
function _faceCanvas(size){const c=document.createElement('canvas');c.width=c.height=size;
 return[c,c.getContext('2d')]}
function skinTextures(skinHex){
 const plan=faceDetailPlan(QL);if(!plan.overlay)return null;
 const key=String(skinHex).toLowerCase()+'|'+plan.skinSize;
 return faceCacheGet(_skinTexC,key,10,()=>{
  const size=plan.skinSize,seed=parseInt(String(skinHex).replace('#',''),16)^0x5eed;
  const pores=facePoreList(seed,plan.pores,size);
  const[cc,cx]=_faceCanvas(size);paintSkinDetail(cx,0,0,size,skinHex,seed,plan.pores,pores);
  const[bc,bx]=_faceCanvas(size);paintSkinBump(bx,0,0,size,seed,plan.pores,pores);
  const color=new THREE.CanvasTexture(cc);
  color.colorSpace=THREE.SRGBColorSpace;color.wrapS=color.wrapT=THREE.RepeatWrapping;
  color.anisotropy=QL>=2?4:2;
  const bump=new THREE.CanvasTexture(bc);
  bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.repeat.set(9,9);
  bump.anisotropy=QL>=2?4:2;
  return{color,bump};
 },old=>{try{old.color.dispose();old.bump.dispose()}catch(e){}})}
function strandTexture(){
 if(_strandT)return _strandT;
 const[c,x]=_faceCanvas(128);paintStrands(x,0,0,128,128,0x57a1);
 _strandT=new THREE.CanvasTexture(c);_strandT.wrapS=_strandT.wrapT=THREE.RepeatWrapping;
 _strandT.anisotropy=2;return _strandT}
function _standaloneTex(kind){
 const[c,x]=_faceCanvas(128);
 if(kind==='sclera')paintSclera(x,0,0,128,128,0x31a5,true);
 else if(kind==='iris')paintIris(x,0,0,128,128,0x77c3,.25);
 else paintLip(x,0,0,128,128,0x2b9d,true);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=2;return t}
function faceAtlasTextures(){
 const plan=faceDetailPlan(QL);if(!plan.overlay)return null;
 if(_faceAtlasT&&_faceAtlasT.size>=plan.atlasSize)return _faceAtlasT;
 const size=plan.atlasSize;
 const[c,x]=_faceCanvas(size);paintFaceAtlas(x,size,'#cf9a68');
 const[rc,rx]=_faceCanvas(size);paintFaceRoughAtlas(rx,size);
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 const rough=new THREE.CanvasTexture(rc);rough.anisotropy=2;
 const mat=new THREE.MeshStandardMaterial({map,roughnessMap:rough,roughness:1,metalness:0,
  vertexColors:true,alphaTest:.42,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 if(_faceAtlasT){try{_faceAtlasT.map.dispose();_faceAtlasT.rough.dispose();
  _faceAtlasT.mat.dispose()}catch(e){}}
 _faceAtlasT={size,map,rough,mat};return _faceAtlasT}
function enhanceSkinMaterial(mat,skinHex){
 const plan=faceDetailPlan(QL);if(!plan.overlay||!mat)return mat;
 if(mat.userData&&mat.userData.__faceEnhanced)return mat;
 if(mat.userData)mat.userData.__faceEnhanced=1;
 const pair=skinTextures(skinHex);if(!pair)return mat;
 mat.bumpMap=pair.bump;mat.bumpScale=.28;mat.roughnessMap=pair.bump;
 if(mat.map){const tex=pair.color;
  mat.onBeforeCompile=sh=>{sh.uniforms.uSkinDetail={value:tex};
   sh.fragmentShader=sh.fragmentShader
    .replace('#include <common>','#include <common>\nuniform sampler2D uSkinDetail;')
    .replace('#include <map_fragment>',
     '#include <map_fragment>\n diffuseColor.rgb*=texture2D(uSkinDetail,vMapUv*9.0).rgb;')};
  mat.customProgramCacheKey=()=>'faceSkinDetail1';
 }else mat.map=pair.color;
 mat.needsUpdate=true;return mat}
function faceDetailGeometry(specs){
 const base={ball:new THREE.SphereGeometry(1,8,6),box:new THREE.BoxGeometry(2,2,2),
  cone:new THREE.ConeGeometry(1,2,5,1,true)};
 const pos=[],nor=[],col=[],uv=[];
 const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
 for(const p of specs){
  const g0=p.kind==='ball'&&Math.max(p.sx,p.sy)<.012
   ?new THREE.SphereGeometry(1,7,5):base[p.kind];
  const g=g0.clone();const src=g.index?g.toNonIndexed():g;
  const sp=src.attributes.position,sn=src.attributes.normal;
  e.set(p.rx,p.ry,p.rz);q.setFromEuler(e);
  m.compose(new THREE.Vector3(p.x,p.y,p.z),q,new THREE.Vector3(p.sx,p.sy,p.sz));
  const nm=new THREE.Matrix3().getNormalMatrix(m);
  const c=new THREE.Color(p.color),reg=FACE_ATLAS[p.region]||FACE_ATLAS.skin;
  const v=new THREE.Vector3(),nv=new THREE.Vector3();
  for(let i=0;i<sp.count;i++){
   const lx=sp.getX(i),ly=sp.getY(i);
   v.fromBufferAttribute(sp,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);
   nv.fromBufferAttribute(sn,i).applyMatrix3(nm).normalize();nor.push(nv.x,nv.y,nv.z);
   col.push(c.r,c.g,c.b);
   let fx=Math.max(0,Math.min(1,lx*.5+.5));if(p.flip)fx=1-fx;
   const fy=Math.max(0,Math.min(1,ly*.5+.5));
   uv.push(reg[0]+fx*reg[2],reg[1]+fy*reg[3])}
  if(src!==g)src.dispose();g.dispose();
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geo.computeBoundingSphere();return geo}
function enhanceFaceEditor(grp,skinHex){
 if(!grp||QL<1)return;
 grp.traverse(n=>{if(!n.isMesh||!n.material)return;const mat=n.material;
  if(n.name==='Face_skin')enhanceSkinMaterial(mat,skinHex);
  else if(n.name==='Face_eyeW'){mat.map=_scleraT||(_scleraT=_standaloneTex('sclera'));
   mat.roughness=.18;mat.needsUpdate=true}
  else if(n.name==='Face_iris'){mat.map=_irisT||(_irisT=_standaloneTex('iris'));
   mat.roughness=.12;mat.needsUpdate=true}
  else if(n.name==='Face_pupil'){mat.roughness=.1}
  else if(n.name==='Face_lip'){mat.map=_lipT||(_lipT=_standaloneTex('lip'));
   mat.roughness=.34;mat.needsUpdate=true}
  else if(n.name==='Face_hair'||n.name==='Face_beard'||n.name==='Face_beardLight'){
   mat.map=strandTexture();mat.needsUpdate=true}
  else if(n.name==='Face_mouth'){mat.roughness=.5}})}
function applyFaceRealism(o,opts){
 const plan=faceDetailPlan(QL);if(!plan.overlay||!o)return null;
 let editor=null;o.traverse(n=>{if(n.name==='FaceEditor')editor=n});
 if(editor){enhanceFaceEditor(editor,opts.skin);return editor}
 const atlas=faceAtlasTextures();if(!atlas)return null;
 const eye=faceEyeColor(opts.kN,opts.av&&opts.av.face&&opts.av.face.eyeColor);
 const key=[opts.skin,opts.hair,eye,opts.brow||1,(opts.nose||1).toFixed(2),plan.lashes].join('|');
 const geo=faceCacheGet(_faceGeoC,key,24,()=>faceDetailGeometry(facePartSpecs(
  {skin:opts.skin,hair:opts.hair,eye,brow:opts.brow,nose:opts.nose,lashes:plan.lashes})),
  old=>{try{old.dispose()}catch(e){}});
 const mesh=new THREE.Mesh(geo,atlas.mat);
 mesh.name='FaceDetail';mesh.castShadow=false;mesh.frustumCulled=false;
 mesh.userData.noShadow=true;mesh.userData.faceDetail=true;
 const anchor=opts.anchor;
 if(anchor&&anchor.parent){mesh.position.copy(anchor.position);
  mesh.quaternion.copy(anchor.quaternion);mesh.scale.copy(anchor.scale);
  anchor.parent.add(mesh);return mesh}
 const placed=headAnchor(o,opts.hairMesh);
 if(!placed)return null;
 const desired=new THREE.Matrix4().compose(placed.center,new THREE.Quaternion(),placed.scaleV);
 new THREE.Matrix4().copy(placed.head.matrixWorld).invert().multiply(desired)
  .decompose(mesh.position,mesh.quaternion,mesh.scale);
 placed.head.add(mesh);return mesh}
G.faceRealism={plan:faceDetailPlan,skinTextures,atlas:faceAtlasTextures,strand:strandTexture,
 eyeColor:faceEyeColor,lipColor:faceLipColor,
 stats:()=>({skinCache:_skinTexC.size,geoCache:_faceGeoC.size,
  drawCallsPerPlayer:faceDetailPlan(QL).drawCallsPerPlayer})};
const _kitTexC={};
function kitTexture(hex){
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
 x.globalAlpha=1;x.fillStyle='rgba(255,255,255,.92)';x.fillRect(0,52,256,7);x.fillRect(0,196,256,10);
 x.fillStyle='#e8b94a';x.fillRect(0,62,256,3);x.fillRect(0,209,256,3);
 const vg=x.createLinearGradient(0,0,0,256);vg.addColorStop(0,'rgba(255,255,255,.20)');vg.addColorStop(.5,'rgba(255,255,255,0)');vg.addColorStop(1,'rgba(0,0,0,.28)');x.fillStyle=vg;x.fillRect(0,0,256,256);
 x.globalAlpha=.10;for(let i=0;i<2600;i++){x.fillStyle=Math.random()<.5?'#000':'#fff';x.fillRect(Math.random()*256,Math.random()*256,1.4,1.4)}x.globalAlpha=1;
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;_kitTexC[hex]=t;return t}
let _shadowTex=null;
function blobShadow(r,op){
 if(!_shadowTex){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  const g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.55,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g;x.fillRect(0,0,128,128);_shadowTex=new THREE.CanvasTexture(c)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2.6,r*1.7),new THREE.MeshBasicMaterial({map:_shadowTex,transparent:true,opacity:op,depthWrite:false}));
 m.rotation.x=-Math.PI/2;m.position.y=.03;m.renderOrder=1;m.userData.blob=1;return m}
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


function makeR(hex,av,num){
 const o=SU.clone(G.rp.scene);const kit=new THREE.Color(hex);const L=kit.r*.3+kit.g*.59+kit.b*.11;
 const kN=(G._n=(G._n||0)+1);const boot=['#151515','#f2f2f2','#ff5a1f','#19c3ff','#c6ff3d','#ff2e88','#ffd21a','#7a2bff'][(kN*3)%8];
 const flat=(c,r)=>new THREE.MeshStandardMaterial({color:c,roughness:r||.8,metalness:0});
 const prof=charProfile(kN);
 const skinHex=(av&&av.skin)?av.skin:prof.skin;
 const hcol=(av&&av.hair)?av.hair:prof.hair;
 /* Per-player proportions from the archetype: limb lengths AND thickness,
    shoulder width, chest depth, hip width, neck and head size. Bone scale
    is safe here: no clip carries scale tracks, and the foot-grounding pass
    in qAnim absorbs the leg-length differences. */
 const LEGL=prof.leg,ARML=prof.arm,TORL=prof.tor;
 o.traverse(n=>{if(!n.isBone)return;const nm=n.name;
  if(/(Left|Right)Leg_\d+$/.test(nm))n.scale.set(prof.thigh*.96,LEGL,prof.thigh*.96);
  else if(/(Left|Right)UpLeg_\d+$/.test(nm))n.scale.set(prof.thigh,1+(LEGL-1)*0.5,prof.thigh);
  else if(/(Left|Right)ForeArm_\d+$/.test(nm))n.scale.set(prof.upperArm*.94,ARML,prof.upperArm*.94);
  else if(/(Left|Right)Arm_\d+$/.test(nm))n.scale.set(prof.upperArm,1+(ARML-1)*0.5,prof.upperArm);
  else if(/Spine1_\d+$/.test(nm))n.scale.set(prof.chest,TORL,prof.chest*.98);
  else if(/Spine2_\d+$/.test(nm))n.scale.set(prof.chest,1,prof.chest);
  else if(/Hips_\d+$/.test(nm)){const hw=.97+(prof.b-.89)*.3;n.scale.set(hw,1,hw)}
  else if(/Neck_\d+$/.test(nm)){const nw=.98+(prof.chest-1)*.3;n.scale.set(nw,1,nw)}
  else if(/Head_\d+$/.test(nm))n.scale.set(prof.headW,prof.headH,prof.headW*.99);
  else if(/(Left|Right)Shoulder_\d+$/.test(nm))n.scale.set(prof.shoulder,1,1)});
 const hst=(av&&av.style!=null)?Math.max(0,Math.min(6,Math.round(av.style))):prof.style;
 const beard=av?(av.beard?1:0):prof.beard;let hairMesh=null;
 o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=QL>=1;const RN={Object_8:'Body',Object_10:'Lash',Object_12:'Hair',Object_14:'Shirt',Object_16:'Shoes',Object_18:'Shorts',Object_20:'Socks'};const own=RN[n.name]||n.name;
  if(/Shirt/.test(own)){n.material=flat(0xffffff,.72);n.material.map=kitTexture(hex)}else if(/Shorts/.test(own))n.material=flat(L>.4?'#16203a':'#f4f4f4',.85);else if(/Socks/.test(own)){n.material=flat(0xffffff,.85);n.material.map=kitTexture(hex)}else if(/Shoes/.test(own)){n.material=flat(boot,.28);n.material.emissive=new THREE.Color(boot).multiplyScalar(.34)}
  else{n.material=n.material.clone();if(/Body/.test(own)){n.material.color.copy(skinTint(skinHex));n.material.roughness=.58;n.material.metalness=0;try{enhanceSkinMaterial(n.material,skinHex)}catch(e){}}if(/Lash/.test(own)){n.material.color.set(hcol).multiplyScalar(.45);n.material.roughness=.6}if(/Hair/.test(own)){hairMesh=n;n.material.color.set(hcol);n.material.roughness=.92;if(QL>=1){n.material.bumpMap=strandTexture();n.material.bumpScale=.3}n.visible=hst<2;if(hst<2)styleHairMesh(n,hst)}}});
 if(G.rpFoot===undefined&&!(G.rp.clips&&G.rp.clips.Run)){G.rpFoot=-1.04;G.rpK=-.05}
 if(G.rpFoot===undefined){const tm=new THREE.AnimationMixer(o);const R=tm.clipAction(G.rp.clips.Run);R.play();o.position.set(0,0,0);o.scale.set(1,1,1);o.updateMatrixWorld(true);const v=new THREE.Vector3();let sum=0,cnt=0,lo=1e9,ksum=0;const sk=[];const fb=[];o.traverse(n=>{if(n.isBone&&/(Left|Right)(Foot|ToeBase)_/.test(n.name))fb.push(n)});o.traverse(n=>{if(n.isSkinnedMesh&&n.name==='Object_16')sk.push(n)});
  const d=G.rp.clips.Run.duration;for(let i=0;i<8;i++){tm.setTime(d*i/8);o.updateMatrixWorld(true);let mn=1e9;sk.forEach(n=>{n.skeleton.update();const pa=n.geometry.attributes.position;for(let k=0;k<pa.count;k+=2){n.getVertexPosition(k,v);v.applyMatrix4(n.matrixWorld);if(v.y<mn)mn=v.y}});let by=1e9;fb.forEach(b=>{b.getWorldPosition(v);by=Math.min(by,v.y)});if(mn<1e8){ksum+=mn-by;sum+=mn;cnt++;lo=Math.min(lo,mn);G._fr=(G._fr||[]);G._fr.push(+mn.toFixed(3))}}
  G.rpFoot=cnt?lo:-1.04;G.rpK=cnt?ksum/cnt:-.05;tm.stopAllAction();tm.uncacheRoot(o);}
 const s=2.254/2.25;const vb=av?av.b:prof.b,vh=av?av.h:prof.h;o.scale.set(s*vb,s*vh,s*vb);o.position.y=-G.rpFoot*s*vh+.01;
 /* shirt number on the back, parented to Spine2 so it follows the torso;
    world-space placement converted into bone-local space (bone scale ~0.01) */
 try{let sp=null;o.traverse(n=>{if(n.isBone&&/Spine2_/.test(n.name))sp=n});
  if(sp&&num){o.updateMatrixWorld(true);const wp=new THREE.Vector3();sp.getWorldPosition(wp);wp.y-=.04;wp.z-=.31;
   const ws=new THREE.Vector3();sp.getWorldScale(ws);
   const pm=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:numTexture(num),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide}));
   pm.scale.set(.62/Math.abs(ws.x),.62/Math.abs(ws.y),1/Math.abs(ws.z));
   const bq=new THREE.Quaternion();sp.getWorldQuaternion(bq);
   pm.quaternion.copy(bq.clone().invert()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,Math.PI,0)));
   pm.position.copy(sp.worldToLocal(wp));pm.castShadow=false;pm.renderOrder=2;pm.userData.ownGeo=1;sp.add(pm);
   const wp2=new THREE.Vector3();sp.getWorldPosition(wp2);wp2.y+=.2;wp2.z+=.34;
   const fm=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:numTexture(num),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide}));
   fm.scale.set(.3/Math.abs(ws.x),.3/Math.abs(ws.y),1/Math.abs(ws.z));
   fm.quaternion.copy(bq.invert());
   fm.position.copy(sp.worldToLocal(wp2));fm.castShadow=false;fm.renderOrder=2;fm.userData.ownGeo=1;sp.add(fm)}}catch(e){console.warn('shirt number',e)}
 /* QL>=1: brows/nose move into the textured FaceDetail mesh; QL0 keeps the
    old brow boxes + nose ball riding in the hair mesh. */
 let hairAttach=null;
 try{hairAttach=attachHair(o,hst,beard,hcol,hairMesh,
  faceDetailPlan(QL).overlay?{nose:0}:{brow:av?(av.brow||1):prof.brow,nose:prof.nose},skinHex)}catch(e){console.warn('hair',e)}
 try{if(av&&window.FACE_EDITOR&&window.FACE_EDITOR.applyTo)window.FACE_EDITOR.applyTo(o,THREE)}catch(e){console.warn('face editor',e)}
 try{applyFaceRealism(o,{av,skin:skinHex,hair:hcol,kN,brow:av?(av.brow||1):prof.brow,
  nose:prof.nose,anchor:hairAttach,hairMesh})}catch(e){console.warn('face realism',e)}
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
 g.add(blobShadow(1.0,.62));

 const fbones=[];o.traverse(n=>{if(n.isBone&&/(Left|Right)(Foot|ToeBase)_/.test(n.name))fbones.push(n)});
 return{g,o,fbones,sc:s*vh,baseY:o.position.y,mixer,A,q:true,rleg,hex,ang:0,run:A.Run,walk:A.Walk,la:null,ra:null,hairStyle:HAIR_STYLES[hst],beard,prof,skin:skinHex}}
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
 const sh=new THREE.Mesh(new THREE.CircleGeometry(1.5,16),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.03;g.add(sh);
 try{if(av&&window.FACE_EDITOR&&window.FACE_EDITOR.applyTo)window.FACE_EDITOR.applyTo(o,THREE)}catch(e){console.warn('face editor',e)}
 try{let _fe=null;o.traverse(n=>{if(n.name==='FaceEditor')_fe=n});if(_fe)enhanceFaceEditor(_fe,(av&&av.skin)||'#cf9a68')}catch(e){}
 return{g,mixer,run,walk,rleg,la,ra,rotq:rleg?rleg.quaternion.clone():null,hex,ang:0}}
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
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));sp.scale.set(5.2,1.95,1);sp.position.y=4.2;sp.renderOrder=9;return sp}
function pitchTex(detail){
 const c=document.createElement('canvas');c.width=1024;c.height=1600;const x=c.getContext('2d');x.scale(1.6,1.6);
 for(let i=0;i<20;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?'#35a854':'#1d7a36';x.fillRect(j*80,i*50,80,50)}for(let j=0;j<8;j++){const lg2=x.createLinearGradient(j*80,0,j*80+80,0);lg2.addColorStop(0,'rgba(0,0,0,.16)');lg2.addColorStop(.5,'rgba(255,255,230,.10)');lg2.addColorStop(1,'rgba(0,0,0,.16)');x.fillStyle=lg2;x.fillRect(j*80,0,80,1000)}const vg=x.createLinearGradient(0,0,0,1000);vg.addColorStop(0,'rgba(0,40,10,.28)');vg.addColorStop(.5,'rgba(255,255,220,.06)');vg.addColorStop(1,'rgba(0,40,10,.28)');x.fillStyle=vg;x.fillRect(0,0,640,1000)
 
 for(const gy of [0,1000]){const gg=x.createRadialGradient(320,gy,5,320,gy,150);gg.addColorStop(0,'rgba(120,95,50,.07)');gg.addColorStop(1,'rgba(120,95,50,0)');x.fillStyle=gg;x.fillRect(120,gy-150,400,300)}
 x.globalAlpha=.09;for(let i=0;i<9000;i++){x.fillStyle=Math.random()<.5?'#000':'#cfe';x.fillRect(Math.random()*640,Math.random()*1000,2,2)}x.globalAlpha=1;
 if(detail&&detail.image){x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='soft-light';x.globalAlpha=.85;const im=detail.image;for(let ty=0;ty<4;ty++)for(let tx=0;tx<3;tx++)x.drawImage(im,tx*400,ty*420,400,420);x.restore();x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=.35;x.globalCompositeOperation='multiply';x.fillStyle='#fff';x.restore();x.scale(1.6,1.6)}
 x.strokeStyle='#ffffffcc';x.lineWidth=4;x.strokeRect(4,4,632,992);x.beginPath();x.moveTo(0,500);x.lineTo(640,500);x.stroke();x.beginPath();x.arc(320,500,87,0,7);x.stroke();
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
function buildStadium(){
 const L=PW*SC,Wd=PH*SC;
 // ad boards
 const adT=adTexture('LEGEND CUP  •  كأس الأساطير  •  LEGEND CUP');
 const adM=new THREE.MeshBasicMaterial({map:adT});
 [[L/2,-2.2,L+6,0],[L/2,Wd+2.2,L+6,0]].forEach(([x,z,w])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,1.1,.25),adM);b.position.set(x,.55,z);scene.add(b)});
 [[-2.2],[L+2.2]].forEach(([x])=>{const t2=adT.clone();t2.needsUpdate=true;const b=new THREE.Mesh(new THREE.BoxGeometry(.25,1.1,Wd+6),new THREE.MeshBasicMaterial({map:t2}));b.position.set(x,.55,Wd/2);scene.add(b)});
 // stands: sloped planes with crowd texture, two tiers + roof
 const mk=(w,h,px,py,pz,ry,rx,seed)=>{const t=crowdTexture(seed);t.repeat.set(w/5,h/2.6);crowdTex.push(t);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,color:0xffffff,side:THREE.DoubleSide}));m.position.set(px,py,pz);m.rotation.set(rx,ry,0,'YXZ');scene.add(m);return m};
 const slope=.62;
 // long sides (x = -k, x = L+k)
 for(let tier=0;tier<2;tier++){const off=6+tier*9,hgt=3+tier*8;
  mk(Wd+24,9,-off,hgt,Wd/2,Math.PI/2,-slope,tier*3+1);
  mk(Wd+24,9,L+off,hgt,Wd/2,-Math.PI/2,-slope,tier*3+2);
  mk(L+24,9,L/2,hgt,-off,0,-slope,tier*3+3);
  mk(L+24,9,L/2,hgt,Wd+off,Math.PI,-slope,tier*3+4)}
 // corner stands (close the bowl)
 for(let tier=0;tier<2;tier++){const off=6+tier*9,hgt=3+tier*8;
  [[-off,-off,Math.PI/4],[L+off,-off,-Math.PI/4],[-off,Wd+off,3*Math.PI/4],[L+off,Wd+off,-3*Math.PI/4]].forEach(([x,z,ry],i)=>mk(off*1.5+10,9,x,hgt,z,ry,-slope,tier*7+i+10))}
 // roof rim lights (steel white edge) and concourse fascia
 const rimM=new THREE.MeshBasicMaterial({color:0xe9eef5});
 [[L/2,-11.5,L+34,.5],[L/2,Wd+11.5,L+34,.5]].forEach(([x,z,w])=>{const r=new THREE.Mesh(new THREE.BoxGeometry(w,.5,.5),rimM);r.position.set(x,18.6,z);scene.add(r)});
 [[-11.5],[L+11.5]].forEach(([x])=>{const r=new THREE.Mesh(new THREE.BoxGeometry(.5,.5,Wd+34),rimM);r.position.set(x,18.6,Wd/2);scene.add(r)});
 // dark shells + roofs behind the crowd
 const shell=new THREE.MeshStandardMaterial({color:0x27314e,roughness:.85,metalness:.05});
 const roof=(w,d,x,z)=>{const r=new THREE.Mesh(new THREE.BoxGeometry(w,.6,d),shell);r.position.set(x,19,z);scene.add(r)};
 roof(10,Wd+30,-16,Wd/2);roof(10,Wd+30,L+16,Wd/2);roof(L+30,10,L/2,-16);roof(L+30,10,L/2,Wd+16);
 // concrete fascia at the foot of the stands so the wall does not read as a black slab
 {const fascia=new THREE.MeshStandardMaterial({color:0x5a6478,roughness:.95});
  const band=(w,d,x,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,1.5,d),fascia);m.position.set(x,1.1,z);scene.add(m)};
  band(L+34,.7,L/2,-5.2);band(L+34,.7,L/2,Wd+5.2);band(.7,Wd+34,-5.2,Wd/2);band(.7,Wd+34,L+5.2,Wd/2)}
 // LED ring band, big screens, camera flashes
 const ledC=document.createElement('canvas');ledC.width=1024;ledC.height=32;const lx=ledC.getContext('2d');lx.fillStyle='#050505';lx.fillRect(0,0,1024,32);const lg=lx.createLinearGradient(0,0,1024,0);['#19e3ff','#c6ff3d','#ff3df0','#ffd23f','#19e3ff'].forEach((c,i)=>lg.addColorStop(i/4,c));lx.fillStyle=lg;lx.font='bold 22px sans-serif';for(let i=0;i<4;i++)lx.fillText('★ LEGEND CUP ★ كأس الأساطير ★',i*256,23);
 const ledT=new THREE.CanvasTexture(ledC);ledT.wrapS=THREE.RepeatWrapping;ledT.colorSpace=THREE.SRGBColorSpace;G.led=ledT;
 const ledM=new THREE.MeshBasicMaterial({map:ledT});
 [[L/2,-9,L+30,0],[L/2,Wd+9,L+30,0]].forEach(([x,z,w])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,.8,.2),ledM);b.position.set(x,6.2,z);scene.add(b)});
 [[-9],[L+9]].forEach(([x])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(.2,.8,Wd+30),ledM);b.position.set(x,6.2,Wd/2);scene.add(b)});
 const scC=document.createElement('canvas');scC.width=256;scC.height=96;const sx=scC.getContext('2d');sx.fillStyle='#0a1630';sx.fillRect(0,0,256,96);sx.fillStyle='#c6ff3d';sx.font='bold 34px sans-serif';sx.textAlign='center';sx.fillText('LEGEND CUP',128,44);sx.fillStyle='#19e3ff';sx.font='bold 22px sans-serif';sx.fillText('كأس الأساطير',128,78);
 const scT=new THREE.CanvasTexture(scC);scT.colorSpace=THREE.SRGBColorSpace;
 [[L/2,15,-14,0],[L/2,15,Wd+14,Math.PI]].forEach(([x,y,z,ry])=>{const s=new THREE.Mesh(new THREE.PlaneGeometry(22,8.2),new THREE.MeshBasicMaterial({map:scT}));s.position.set(x,y,z);s.rotation.y=ry;scene.add(s)});
 { const n=90,pos=new Float32Array(n*3);const cp=[];for(let i=0;i<n;i++){const side=i%4,t=Math.random(),h=2+Math.random()*16,off=7+h*.55;let x,z;if(side===0){x=-off;z=t*Wd}else if(side===1){x=L+off;z=t*Wd}else if(side===2){z=-off;x=t*L}else{z=Wd+off;x=t*L}pos.set([x,h,z],i*3)}
  const gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.BufferAttribute(pos,3));G.flashM=new THREE.PointsMaterial({color:0xffffff,size:1.6,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});G.flashP=new THREE.Points(gm,G.flashM);G.flashP.frustumCulled=false;scene.add(G.flashP);G.flashPos=pos}
 // floodlight towers
 const lampM=new THREE.MeshBasicMaterial({color:0xffffff});const poleM=new THREE.MeshStandardMaterial({color:0x888e9a});
 [[-14,-14],[L+14,-14],[-14,Wd+14],[L+14,Wd+14]].forEach(([x,z])=>{
  const p=new THREE.Mesh(new THREE.CylinderGeometry(.5,.8,30),poleM);p.position.set(x,15,z);scene.add(p);
  const pan=new THREE.Mesh(new THREE.BoxGeometry(7,4.5,.6),lampM);pan.position.set(x,31,z);pan.lookAt(L/2,0,Wd/2);scene.add(pan);
  const glow=new THREE.Mesh(new THREE.PlaneGeometry(14,10),new THREE.MeshBasicMaterial({color:0xcfe4ff,transparent:true,opacity:.25,depthWrite:false,blending:THREE.AdditiveBlending}));glow.position.set(x,31,z);glow.lookAt(L/2,31,Wd/2);scene.add(glow)});
 // corner flags + benches
 [[0,0],[L,0],[0,Wd],[L,Wd]].forEach(([x,z])=>{const f=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,1.8),new THREE.MeshBasicMaterial({color:0xffe14a}));f.position.set(x,.9,z);scene.add(f)});stadiumDecor()}

function stadiumDecor(){
 if(window.__el6Decor||!scene)return;window.__el6Decor=1;
 try{
  const L=PW*SC,Wd=PH*SC;
  const c=document.createElement('canvas');c.width=1024;c.height=64;const x=c.getContext('2d');
  const cols=[['#0b2a4a','#3fd0ff'],['#4a0b1a','#ff5a6e'],['#0b3a1a','#8dff6a'],['#3a2a0b','#ffd24a']];
  for(let i=0;i<4;i++){x.fillStyle=cols[i][0];x.fillRect(i*256,0,256,64);x.fillStyle=cols[i][1];x.font='bold 30px sans-serif';x.textAlign='center';x.fillText(i%2?'LEGEND CUP':'\u0643\u0623\u0633 \u0627\u0644\u0623\u0633\u0627\u0637\u064a\u0631',i*256+128,42)}
  const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.repeat.set(5,1);G.adT=t;
  const bm=new THREE.MeshBasicMaterial({map:t});
  const bar=(w,d,px,pz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,1.15,d),bm);m.position.set(px,2.0,pz);scene.add(m)};
  bar(L+30,.35,L/2,-4.4);bar(L+30,.35,L/2,Wd+4.4);bar(.35,Wd+30,-4.4,Wd/2);bar(.35,Wd+30,L+4.4,Wd/2);
 }catch(e){}
}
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
 const A=a+18, B=b+15;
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
  const grd=c.createLinearGradient(0,0,0,h);grd.addColorStop(0,'#0d1526');grd.addColorStop(.55,'#16223c');grd.addColorStop(1,'#1d2c4c');
  c.fillStyle=grd;c.fillRect(0,0,w,h);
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
  /* banner strip + scattered phone lights baked in: reads as a real crowd
     at match distance for zero extra draw calls */
  c.fillStyle='#12308f';c.fillRect(0,h-26,w,20);
  c.fillStyle='#e8b94a';c.font='900 15px Arial';c.textAlign='center';
  for(let x=64;x<w;x+=128)c.fillText('EL6 ★ LEGEND',x,h-11);
  c.fillStyle='rgba(255,255,240,.9)';
  for(let i=0;i<70;i++)c.fillRect(Math.random()*w,Math.random()*(h-34),2,2);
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
  ring([[0,1.6],[16,11]],crowdM,44,96);
  ring([[16,11],[18.5,11.8]],concM,26,96);
  ring([[18.5,11.8],[18.5,13]],darkM,26,96);
  ring([[18.5,13],[34,25]],crowdM,56,96);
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
  const px=sx*(A+7), pz=sz*(B+5);
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(.6,.95,42,8),steelM);
  mast.position.set(px,21,pz);grp.add(mast);
  const head=new THREE.Mesh(new THREE.BoxGeometry(10,5,.8),darkM);
  head.position.set(px,42.5,pz);head.lookAt(0,12,0);grp.add(head);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(9.4,4.4),lampM);
  face.position.set(px,42.5,pz);face.lookAt(0,12,0);face.translateZ(.45);grp.add(face);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(17,46,12,1,true),new THREE.MeshBasicMaterial({color:0xbcd6ff,transparent:true,opacity:.045,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  cone.position.set(px*.55,22,pz*.55);cone.lookAt(0,0,0);cone.rotateX(-Math.PI/2);cone.userData.fxOver=1;(G._fxOver=G._fxOver||[]).push(cone);grp.add(cone);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:gfxGlowTex(),color:0xd8ecff,transparent:true,opacity:.42,depthWrite:false,blending:THREE.AdditiveBlending}));
  glow.scale.set(26,15,1);glow.position.set(px,42.5,pz);glow.userData.fxOver=1;(G._fxOver=G._fxOver||[]).push(glow);grp.add(glow);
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
  fl.rotation.x=-Math.PI/2;fl.position.set(0,.06,dz*(Wd/2+8));grp.add(fl);
 });
 // night blue light
 const rim=new THREE.DirectionalLight(0x6f9dff,.55);rim.position.set(-70,45,-55);grp.add(rim);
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
   const head=new THREE.InstancedMesh(new THREE.SphereGeometry(.145,7,5),new THREE.MeshLambertMaterial({emissive:0x201a18}),N);
   const dm2=new THREE.Object3D();const cA=new THREE.Color(),cB=new THREE.Color();
   let i=0;
   for(let r=0;r<rows;r++){
    const t=(r+1)/rows, rad=r0+(r1-r0)*t, yy=y0+(y1-y0)*t;
    for(let k=0;k<per;k++){
     const th=(k/per)*TAU+((r%2)*.5/per)*TAU+rnd()*0.02;
     const p=ell(th,rad+rnd()*.5,yy+rnd()*.25);
     const sc=1.12+rnd()*.4;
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
   [body,shoul,head].forEach(m=>{m.userData.full=N;m.frustumCulled=false});
   body.instanceMatrix.needsUpdate=true;shoul.instanceMatrix.needsUpdate=true;head.instanceMatrix.needsUpdate=true;
   if(body.instanceColor)body.instanceColor.needsUpdate=true;if(shoul.instanceColor)shoul.instanceColor.needsUpdate=true;if(head.instanceColor)head.instanceColor.needsUpdate=true;
   const g=new THREE.Group();g.add(body);g.add(shoul);g.add(head);grp.add(g);return g;
  };
  const lower=mkTier(1.6,1.9,15.4,10.6,14,170);
  const upper=mkTier(19.0,13.6,33.4,24.4,14,170);
  G.crowdGroups=[lower,upper];
  G.crowdBase=0;
  if(G._crowdFrac!=null)G.setCrowdDensity(G._crowdFrac);
 }catch(e){window.__crowdErr=String(e&&e.message||e)}
 G.stadDetail=detail;
 G.stadLod=v=>G.setStadDetail(v);if(G._detailOn!=null)detail.visible=G._detailOn;
 return {grp,detail,center:new THREE.Vector3(L/2,0,Wd/2)};
}

async function buildReal(){
 try{if(window.__weakDev){console.warn('weak device: built-in stadium, skipping stadium.glb');return false}
  const gl=await withTimeout(new Promise((res,rej)=>new GLTFLoader().load('assets/stadium.glb',res,undefined,rej)),18000,'stadium.glb');
  const L=PW*SC,Wd=PH*SC;const root=new THREE.Group();root.add(gl.scene);root.rotation.y=Math.PI/2;root.position.set(L/2,0,Wd/2);root.scale.setScalar(Wd/105*1.10);
  const mx=renderer.capabilities.getMaxAnisotropy();let pm=null;
  gl.scene.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=true;n.matrixAutoUpdate=false;n.updateMatrix();
   const ms=Array.isArray(n.material)?n.material:[n.material];ms.forEach(m=>{if(m.map){m.map.anisotropy=Math.min(8,mx);m.map.needsUpdate=true}if(m.name==='Grass pitch with markings'){pm=n;n.receiveShadow=true}});
   if(ms.some(m=>m.name==='Blue stadium seat rows')){const ct=stadiumCrowdTex();crowdTex.push(ct);n.material=new THREE.MeshBasicMaterial({map:ct,color:0x9fb0c8})}
   if(n.name==='Perimeter boards'||n.name==='Perimeter_boards'){const at=adTexture('LEGEND CUP  \u2022  \u0643\u0623\u0633 \u0627\u0644\u0623\u0633\u0627\u0637\u064a\u0631  \u2022  LEGEND CUP');at.wrapS=at.wrapT=THREE.RepeatWrapping;at.repeat.set(6,1);n.material=new THREE.MeshBasicMaterial({map:at})}
   if(n.name==='Pitch'){n.receiveShadow=true}});
  const _hide=new Set(['Concourse','Lower_tier_1','Lower_tier_2','Upper_tier_1','Upper_tier_2','Roof','Roof_translucent_edge','Floodlights_1','Floodlights_2']);
  gl.scene.traverse(n=>{if(n.isMesh&&_hide.has(n.name))n.visible=false});
  const _ring=buildRingStadium(L,Wd);scene.add(_ring.grp);G.stadCenter=_ring.center;
  if(pitchMesh){scene.remove(pitchMesh)}
  scene.add(root);scene.add(wearOverlay(L,Wd));
  gl.scene.traverse(n=>{if(n.isMesh&&n.name==='Pitch'){pitchMesh=n;n.material=(Array.isArray(n.material)?n.material:[n.material]).find(m=>m.name==='Grass pitch with markings')||n.material}});
  [[0,0],[L,0],[0,Wd],[L,Wd]].forEach(([x,z])=>{const f=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,1.5),new THREE.MeshBasicMaterial({color:0xffe14a}));f.position.set(x,.75,z);scene.add(f)});
  G.realStadium=true;return true}catch(e){console.warn('stadium asset failed, using built-in',e);return false}}
/* Quality setters usable before init finishes: values are stored and applied
   when the stadium/players exist, so PERF can govern from the first frame. */
G.setCrowdDensity=function(f,auto){G._crowdAuto=!!auto;G._crowdFrac=Math.max(.12,Math.min(1,+f||1));
 if(G.crowdGroups)G.crowdGroups.forEach((g,gi)=>{g.visible=gi===0||G._crowdFrac>.35;
  g.children.forEach(m=>{if(m.userData&&m.userData.full)m.count=crowdVisibleCount(m.userData.full,G._crowdFrac)})});
 return G._crowdFrac};
G.setShadowSize=function(n){G._shadowSize=n==null?null:Math.max(0,+n||0);if(renderer&&sun)G.setQuality(QL);return G._shadowSize};
G.setFxOverdraw=function(on){G._fxOverOn=!!on;if(G._fxOver)G._fxOver.forEach(m=>m.visible=!!on)};
G.setStadDetail=function(on){G._detailOn=!!on;if(G.stadDetail)G.stadDetail.visible=!!on};
G.setQuality=function(q){
 q=Math.max(0,Math.min(2,q|0));QL=q;localStorage.setItem('legend_q',String(q));if(!renderer)return;
 renderer.setPixelRatio(renderScaleFor(q,window.devicePixelRatio||1,G.rs||1,!!window.__APP));
 /* shadows stay enabled for the whole session (toggling shadowMap.enabled at
    runtime leaves materials compiled against a map nobody writes: black/flat
    models). Quality changes only resolution/frustum, or sun.castShadow for
    the potato rung where blob shadows carry the grounding alone. */
 renderer.shadowMap.enabled=!G.noSh;renderer.shadowMap.type=q>=2?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;
 const shSz=shadowSizeFor(q,G._shadowSize);
 sun.castShadow=!G.noSh&&shSz>0;
 if(sun.castShadow){const sh=sun.shadow;if(sh.mapSize.x!==shSz){sh.mapSize.set(shSz,shSz);if(sh.map){sh.map.dispose();sh.map=null}}
  const ext=q===0?24:30;sh.camera.left=-ext;sh.camera.right=ext;sh.camera.top=ext;sh.camera.bottom=-ext;sh.camera.near=10;sh.camera.far=q===0?140:160;sh.bias=-.0004;sh.normalBias=.03;sh.radius=2;sh.camera.updateProjectionMatrix()}
 pl.forEach(c=>c.g.traverse(n=>{if(n.userData&&n.userData.blob)n.material.opacity=q===0?.55:.4;
  else if((n.isSkinnedMesh||n.isMesh&&n.material&&n.material.map)&&!n.userData.noShadow)n.castShadow=!G.noSh&&shSz>0}));
 if(pitchMesh)pitchMesh.receiveShadow=!G.noSh&&shSz>0;
 /* composer is cached: rebuilding bloom targets on every rs-only governor
    step was a visible hitch + GPU memory churn on weak devices */
 if(q>=2){if(!composer){composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,cam));
   bloom=new UnrealBloomPass(new THREE.Vector2(180,300),.38,.55,.78);composer.addPass(bloom);composer.addPass(new OutputPass())}}
 else if(q===0&&composer){try{composer.dispose&&composer.dispose()}catch(e){}composer=null;bloom=null}
 /* defaults per rung; PERF.applyToG3D runs after setQuality and overrides */
 if(G._crowdFrac==null||G._crowdAuto)G.setCrowdDensity([.45,.75,1][q],true);
 G.setFxOverdraw(G._fxOverOn!=null?G._fxOverOn:q>=1);
 if(G.stadDetail)G.stadDetail.visible=G._detailOn!=null?G._detailOn:q>0;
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
   const skyT=new THREE.CanvasTexture(skyC);skyT.colorSpace=THREE.SRGBColorSpace;const sky=new THREE.Mesh(new THREE.SphereGeometry(380,24,14),new THREE.MeshBasicMaterial({map:skyT,side:THREE.BackSide,fog:false}));sky.position.set(42,0,65);scene.add(sky);G._sky=sky}
  renderer=new THREE.WebGLRenderer({canvas:cvs,antialias:false,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  cam=new THREE.PerspectiveCamera(46,360/600,.5,400);G.cam=cam;
  const tl=new THREE.TextureLoader();const ld=(u,cs)=>new Promise(r=>tl.load(u,t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;if(cs)t.colorSpace=cs;r(t)},undefined,()=>r(null)));
  const weakDev=/Mobi|Android|iPhone/i.test(navigator.userAgent)&&((navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4));window.__weakDev=weakDev;
  /* start the heavy downloads NOW, in parallel with grass+stadium build:
     the old waterfall (grass -> stadium -> player.glb -> model+clips) serialised
     ~9MB behind each other on exactly the devices that can least afford it */
  const gltfP=(async()=>{let e;for(let a=0;a<3;a++){try{return await withTimeout(new Promise((res,rej)=>new GLTFLoader().load('assets/player.glb',res,undefined,rej)),60000,'player.glb')}catch(x){e=x;await new Promise(r=>setTimeout(r,800*(a+1)))}}throw e})();
  gltfP.catch(()=>{});
  const realP=loadReal().catch(e=>{console.warn('realistic player failed',e);G.rp=null});
  P(.15,'تحميل العشب');const lowQ=(localStorage.getItem('legend_q')==='0')||(window.__Q0)||weakDev;
  const [gd,gn,gr]=await Promise.all([ld('assets/grass/diff.jpg',THREE.SRGBColorSpace),lowQ?null:ld('assets/grass/nor_gl.jpg'),lowQ?null:ld('assets/grass/rough.jpg')]);P(.35,'بناء الملعب');
  hemi=new THREE.HemisphereLight(0xd8e6ff,0x1e4028,1.5);scene.add(hemi);
  sun=new THREE.DirectionalLight(0xfff1d8,2.9);sun.position.set(30,70,40);sun.castShadow=false;scene.add(sun);scene.add(sun.target);const rim=new THREE.DirectionalLight(0xaecbff,.65);rim.position.set(-25,35,-45);scene.add(rim);
  const pitchMap=pitchTex(gd);
  const pm=lowQ?new THREE.MeshLambertMaterial({map:pitchMap}):new THREE.MeshStandardMaterial({map:pitchMap,roughness:.95,metalness:0});
  if(gn){gn.repeat.set(26,40);pm.normalMap=gn;pm.normalScale.set(.6,.6)}
  if(gr){gr.repeat.set(26,40);pm.roughnessMap=gr}
  pitchMesh=new THREE.Mesh(new THREE.PlaneGeometry(PW*SC,PH*SC),pm);pitchMesh.rotation.x=-Math.PI/2;pitchMesh.position.set(PW*SC/2,0,PH*SC/2);pitchMesh.receiveShadow=true;scene.add(pitchMesh);
  const outM=lowQ?new THREE.MeshLambertMaterial({color:0x1d4a2a}):new THREE.MeshStandardMaterial({color:0x1d4a2a,roughness:1});if(gd){const gt=gd.clone();gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(56,56);gt.needsUpdate=true;outM.map=gt;outM.color.set(0x39543c)}const out=new THREE.Mesh(new THREE.PlaneGeometry(600,600),outM);out.rotation.x=-Math.PI/2;out.position.set(PW*SC/2,-.06,PH*SC/2);scene.add(out);
  if(!(await buildReal()))buildStadium();
  scene.add(goalMesh(0,-1));scene.add(goalMesh(PH*SC,1));G.realGoal=true;
  ballM=new THREE.Mesh(new THREE.SphereGeometry(.11*FIELD_UNITS_PER_METER,/* v6: real 22cm ball (was 31cm) */20,14),new THREE.MeshStandardMaterial({map:ballTex(),roughness:.45,metalness:.02}));scene.add(ballM);new THREE.TextureLoader().load('assets/ball_alrihla.jpg',t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;ballM.material.map=t;ballM.material.needsUpdate=true},undefined,()=>{});G.trail=[];G.th=Array.from({length:60},()=>[0,0,0]);G._thI=0;for(let i=0;i<20;i++){const m=new THREE.Mesh(new THREE.SphereGeometry((.10-i*.003)*FIELD_UNITS_PER_METER,8,6)/* v6: trail thinner than the ball */,new THREE.MeshBasicMaterial({color:0xeaffff,transparent:true,opacity:.9-i*.03,depthWrite:false,blending:THREE.AdditiveBlending}));m.visible=false;scene.add(m);G.trail.push(m)}
  G._ball=ballM;ballShadow=new THREE.Mesh(new THREE.CircleGeometry(.19*FIELD_UNITS_PER_METER,12),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.4,depthWrite:false}));ballShadow.rotation.x=-Math.PI/2;ballShadow.position.y=.04;scene.add(ballShadow);
  markerM=new THREE.Mesh(new THREE.ConeGeometry(.34,.8,4),new THREE.MeshBasicMaterial({color:0xffe84a}));markerM.rotation.x=Math.PI;scene.add(markerM);
  {const rg=new THREE.Mesh(new THREE.RingGeometry(1.5,1.95,40),new THREE.MeshBasicMaterial({color:0xffe84a,transparent:true,opacity:.95,depthWrite:false,side:THREE.DoubleSide}));rg.rotation.x=-Math.PI/2;rg.renderOrder=3;scene.add(rg);G._ctrlRing=rg;}
  P(.5,'تحميل اللاعبين');await realP;
  P(.7,'تحميل الحركات');gltf=await gltfP.catch(e=>{if(G.rp){console.warn('player.glb optional, realistic model ready',e);return null}throw e});if(!G.rp)try{G.qg=await withTimeout(new Promise((res,rej)=>new GLTFLoader().load('assets/Casual_Male.glb',res,undefined,rej)),20000,'Casual_Male');G.qg.animations.forEach(c=>{c.tracks=c.tracks.filter(t=>!/Head\.scale$/.test(t.name));const lim={Idle:.6,Walk:.6,Run:.6,Victory:.6,Defeat:.6,RecieveHit:.34}[c.name];if(lim&&c.duration>lim){c.tracks.forEach(tr=>{const keep=[];for(let i=0;i<tr.times.length;i++)if(tr.times[i]<=lim)keep.push(i);const V=tr.getValueSize(),nt=new Float32Array(keep.length),nv=new Float32Array(keep.length*V);keep.forEach((ix,j)=>{nt[j]=tr.times[ix];for(let k=0;k<V;k++)nv[j*V+k]=tr.values[ix*V+k]});tr.times=nt;tr.values=nv});c.duration=lim}})}catch(e){G.qg=null}
  baseMap=null;if(gltf)gltf.scene.traverse(n=>{if(n.isMesh&&n.material.map)baseMap=n.material.map});
  if(!baseMap&&!G.rp)throw new Error('no map');
  G.setStadium(localStorage.getItem('legend_st')||0);P(.95,'تشغيل');calcIdle();
  G.setQuality(+(localStorage.getItem('legend_q')??(weakDev?0:2)));G.ready=true;
  try{const pp=window.PERF&&PERF.current&&PERF.current();
   if(pp&&PERF.applyToG3D)PERF.applyToG3D(G,pp,null,{force:true})}catch(e){}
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
 curKey=M;camPos.set(32,28,PH*SC*.7);try{stadiumDecor()}catch(e){}}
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
 resize();const dt=Math.min(.05,clock.getDelta());G._frame=(G._frame||0)+1;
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
 M.P.forEach((p,i)=>{const c=pl[i];const sp=Math.hypot(p.vx,p.vy);c.g.visible=!p.hide;if(p.hide)return;
  c.g.position.set(p.x*SC,0,p.y*SC);
  if(!G.noLod){if(!c._lod){const t=[];c.g.traverse(n=>{if(n.isMesh&&n.isSkinnedMesh){const gm=n.geometry;if(!gm.boundingSphere)gm.computeBoundingSphere();if(gm.boundingSphere&&gm.boundingSphere.radius<.02)t.push(n)}});c._lod=t}
  {const dcam=c.g.position.distanceTo(cam.position),hide=dcam>12;if(c._h!==hide){c._h=hide;for(let li=0;li<c._lod.length;li++)c._lod[li].visible=!hide}const shc=c._s?dcam<37:dcam<31;if(c._s!==shc){c._s=shc;c.g.traverse(n=>{if(n.isMesh)n.castShadow=shc&&!n.userData.noShadow})}c._dcam=dcam;
  /* face detail only pays off in close-ups: hide beyond 36u or on QL0 */
  if(c._face===undefined){c._face=[];c.g.traverse(n=>{if(n.userData&&n.userData.faceDetail)c._face.push(n)})}
  const fv=dcam<36&&QL>=1;if(c._fv!==fv){c._fv=fv;for(let li=0;li<c._face.length;li++)c._face[li].visible=fv}}}
  const target=facingYaw(p.fx,p.fy);let d=target-c.ang;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;c.ang+=cl2(d*Math.min(1,dt*9),-dt*7,dt*7);
  const skP=p.skT>0?cl2(1-p.skT/(p.skDur||.55),0,1):0;
  c.g.rotation.y=c.ang+(p.skty===1?skP*Math.PI*2*(p.sd||1):p.skty===9?Math.sin(skP*Math.PI)*.55*(p.sd||1):0);
  if(p.skty===7&&p.skT>0)c.g.position.y=Math.sin(skP*Math.PI)*.5;
  // EL6 locomotion response: translate velocity changes into subtle body lean.
  // This is presentation-only; match movement and saved career state remain untouched.
  if(c._lvx===undefined){c._lvx=p.vx||0;c._lvy=p.vy||0;c._leanX=0;c._leanZ=0}
  const avx=((p.vx||0)-c._lvx)/Math.max(dt,.001),avy=((p.vy||0)-c._lvy)/Math.max(dt,.001);
  const along=avx*(p.fx||0)+avy*(p.fy||1),side=avx*(p.fy||1)-avy*(p.fx||0);
  const _lean=leanCalc(along,side,sp),leanX=_lean.x,leanZ=_lean.z;
  const blend=Math.min(1,dt*7);
  c._leanX+=(leanX-c._leanX)*blend;c._leanZ+=(leanZ-c._leanZ)*blend;
  c._lvx=p.vx||0;c._lvy=p.vy||0;
  c.g.rotation.x=c._leanX;c.g.rotation.z=c._leanZ+(p.skty===10&&p.skT>0?Math.sin(skP*Math.PI)*.1*(p.sd||1):0);
  if(p.gk){p.gkDiveT=Math.max(0,(p.gkDiveT||0)-dt);
   if(p.gkDiveT>0){const dp=1-p.gkDiveT/.55,arc=Math.sin(Math.min(1,dp*1.12)*Math.PI);
    c.g.rotation.z+=(p.sd||1)*1.12*arc;/* v6: committed keeper dive silhouette */
    c.g.position.y=Math.max(c.g.position.y,arc*.42)}}
  if(p.skT>0)c.ang+=dt*0;c.g.rotation.order='YXZ';const rw=cl2((sp-42)/48,0,1),ww=sp>12?1-rw:0;
  /* animation LOD: far players mix at 1/2-1/3 rate with accumulated dt,
     staggered by index so no frame pays for all 22 mixers at once */
  const stride=(G.noAnimLod||G.noLod)?1:animStride(c._dcam||0,i===M.ctrl);
  c._adt=(c._adt||0)+dt;
  if(stride===1||((G._frame+i)%stride)===0){const adt=Math.min(.12,c._adt);c._adt=0;
   if(c.q){qAnim(c,p,sp,adt)}else{
   c.run.setEffectiveWeight(rw);c.walk.setEffectiveWeight(sp>12?Math.max(ww,.001):1);
   const ts=sp>12?cl2(sp/24,.45,3.2):0;c.mixer.timeScale=ts;if(sp<=12){c.walk.time=idleT;c.run.time=0}c.mixer.update(adt);if(sp<=12)c.walk.time=idleT;c._af=((c._af||0)+1)%3;if(c._af===0)fixArms(c)}}
  // Only explicit slide actions may lower the fallback rig; routine AI tackles must not tip the whole player over.
  if(!c.q&&p.lunge>0&&p.slide){c.g.rotation.x=Math.max(c.g.rotation.x,-.28);c.g.position.y=-.04}
  if(p.cel>0){const t=2-p.cel;c.g.position.y=Math.abs(Math.sin(t*6))*(c.q?.28:.5);if(!c.q){c.g.rotation.y=c.ang+t*5;if(c.la){c.la.rotation.z=2.4;c.ra.rotation.z=-2.4}}}
  if(p.kk>0){p.kk-=dt;if(c.rleg&&!c.q){const k=Math.sin((1-p.kk/.3)*Math.PI);c.rleg.rotateX(-k*1.3)}}
 });
 {const B0=M.ball;G._thI=(G._thI+1)%60;const _tp=G.th[G._thI];_tp[0]=B0.x*SC;_tp[1]=.3+(B0.h||0)*SC;_tp[2]=B0.y*SC;/* the trail belongs to a curling shot: it runs while the spin is live, newest point at the ball */const cvOn=!!(M.ball.cv&&M.ball.cv.t>0);G.trail.forEach((m,i)=>{const h=G.th[(G._thI-i*3+180)%60];m.visible=!!(cvOn&&G.fx!==false);if(m.visible)m.position.set(h[0],h[1],h[2])})}
 const B=M.ball;ballM.position.set(B.x*SC,.11*FIELD_UNITS_PER_METER+(B.h||0)*SC,B.y*SC);{const bs=Math.hypot(B.vx||0,B.vy||0);if(bs>1){BAX.set((B.vy||0)/bs,0,-(B.vx||0)/bs);ballM.rotateOnWorldAxis(BAX,bs*SC*dt/(.11*FIELD_UNITS_PER_METER)*((B.h||0)>2?.55:1))}if(B.cv&&B.cv.w)ballM.rotation.y+=B.cv.w*dt*2.2;}ballShadow.position.x=B.x*SC;ballShadow.position.z=B.y*SC;{const bh=B.h||0;ballShadow.scale.setScalar(1+bh/45);ballShadow.material.opacity=Math.max(.05,.4/(1+bh/28))}
 const c=M.P[M.ctrl];if(c){markerM.position.set(c.x*SC,2.9+Math.sin(performance.now()/180)*.18,c.y*SC);markerM.visible=markerM.position.distanceTo(cam.position)>6;markerM.rotation.y+=.08;if(G._ctrlRing){G._ctrlRing.visible=true;G._ctrlRing.position.set(c.x*SC,.24,c.y*SC);const rs=1+.06*Math.sin(performance.now()/220);G._ctrlRing.scale.set(rs,rs,1)}}else if(G._ctrlRing)G._ctrlRing.visible=false;if(false){}
 const fx=B.own?B.own.x:B.x,fy=B.own?B.own.y:B.y;
 const tx=fx*SC*.85+PW*SC*.15,tz=fy*SC;
 camLook.x+=(tx-camLook.x)*Math.min(1,dt*4);camLook.z+=(tz-8-camLook.z)*Math.min(1,dt*4);
 {if(G.cm===5){const cx=PW*SC*.5,cz=PH*SC*.5;cam.position.set(cx,7.5,cz+2);cam.lookAt(cx,9,cz+26);}else{const CM=CAMS[G.cm|0];const nearGoal=Math.min(fy,PH-fy)<PH*.3;const wanted=nearGoal?-4.6:0;G._dynamicZoom=(G._dynamicZoom||0)+(wanted-(G._dynamicZoom||0))*Math.min(1,dt*2.8);const playerFocus=M.cfg.career&&M.P[M.cfg.userSlot]?M.P[M.cfg.userSlot]:c;const fxCam=playerFocus?playerFocus.x*SC:camLook.x;const focusX=camLook.x*.78+fxCam*.22;const zf=1,hf=1,lf=1;cam.position.set(focusX*.9+PW*SC*.05+CM[2]*zf,CM[0]*hf+G._dynamicZoom,camLook.z+CM[1]*zf);cam.lookAt(focusX,1.45,camLook.z-CM[3]*lf)}}
 if(G.pmCine)G.pmCine(dt);else if(G.camOv)G.camOv(dt);
 {const cp=!G.camOv&&!G.pmCine&&M.P.find(p=>p.cel>.5&&p.cel<1.95);if(cp){const px=cp.x*SC,pz=cp.y*SC,cz=PH*SC/2,dz=pz<cz?1:-1;const ct=Math.min(1,Math.max(0,(1.95-cp.cel)/1.45)),ca=ct*1.15,cr=8.2-ct*2.1;const tp=(G._tp=G._tp||new THREE.Vector3()).set(px+Math.sin(ca)*cr+.8,3.1-ct*.9,pz+dz*Math.cos(ca)*cr);if(!G._cu||!G._cp)G._cp=tp.clone();else G._cp.lerp(tp,Math.min(1,dt*6));cam.position.copy(G._cp);cam.fov+=(32-cam.fov)*Math.min(1,dt*3);cam.lookAt(px,2.9,pz);cam.updateProjectionMatrix();G._cu=1;markerM.visible=false}else if(G._cu){cam.fov+=(46-cam.fov)*Math.min(1,dt*6);cam.updateProjectionMatrix();if(Math.abs(cam.fov-46)<.5){cam.fov=46;cam.updateProjectionMatrix();G._cu=0}}}
 if(G.fp){const c4=M.P[M.ctrl];if(c4){const ex=c4.x*SC,ez=c4.y*SC,B3=M.ball;const bwx=B3.x*SC,bwz=B3.y*SC,dx=bwx-ex,dz=bwz-ez,bd=Math.hypot(dx,dz)||.001;let vx=c4.fx||0,vy=c4.fy||1;if(bd>.3&&bd<26){const dot=(dx*vx+dz*vy)/bd;if(dot>-.45){const w=Math.min(.8,.5+(1-dot)*.18);vx=vx*(1-w)+dx/bd*w;vy=vy*(1-w)+dz/bd*w}}G._fvx=G._fvx===undefined?vx:G._fvx+(vx-G._fvx)*Math.min(1,dt*7);G._fvy=G._fvy===undefined?vy:G._fvy+(vy-G._fvy)*Math.min(1,dt*7);const near=bd<11,tl=near?Math.max(4.6,Math.min(7.5,bd+2.4)):9;const ax=ex+G._fvx*tl,az=ez+G._fvy*tl,ay=near?.12:1.05;G._fax=G._fax===undefined?ax:G._fax+(ax-G._fax)*Math.min(1,dt*7);G._fay=G._fay===undefined?ay:G._fay+(ay-G._fay)*Math.min(1,dt*7);G._faz=G._faz===undefined?az:G._faz+(az-G._faz)*Math.min(1,dt*7);const sp4=Math.hypot(c4.vx||0,c4.vy||0),bob=Math.sin(performance.now()/125)*.02*(sp4>20?1:.3);cam.position.set(ex,1.66+bob,ez);cam.lookAt(G._fax,G._fay,G._faz);if(cam.fov!==76){cam.fov=76;cam.updateProjectionMatrix()}if(pl[M.ctrl])pl[M.ctrl].g.visible=false;markerM.visible=false;if(G._ctrlRing)G._ctrlRing.visible=false}}
 sun.position.set(camLook.x+25,70,camLook.z+30);sun.target.position.set(camLook.x,0,camLook.z);
 if(G.led)G.led.offset.x=(performance.now()/9000)%1;if(G.adT)G.adT.offset.x=(performance.now()/26000)%1;if(G.flashM&&G.fx!==false){const fp=G.flashPos;if(Math.random()<.07){G.flashM.opacity=.85;G._fl=2;G.flashM.size=1+Math.random()*1.4}if(G._fl>0){G._fl--}else G.flashM.opacity*=.7}
 gfxFxTick(dt);
 crowdTex.forEach((t,i)=>{t.offset.y=Math.abs(Math.sin(performance.now()/(380+i*37)))*.01});
 if(composer)composer.render();else renderer.render(scene,cam);
 G.rainTick(Math.min(dt,.05));fpsN++;fpsA=fpsA*.95+(1/Math.max(dt,.001))*.05;if(QL===0&&fpsN>240&&fpsA<13&&!G.noAuto&&(G.rs||1)>0.5){G.rs=Math.max(0.5,(G.rs||1)*0.85);G.setQuality(QL);fpsN=0}if(fpsN>120&&fpsA<26&&!G.noAuto){if((G.rs||1)>0.74){G.rs=Math.max(0.72,(G.rs||1)*0.86);G.setQuality(QL)}else if(QL>0){QL--;G.setQuality(QL);G.autoDrop=QL}fpsN=0;fpsA=60}};
let hist=[],rpBadge=null,rpLast=null;
function badge(on){if(!rpBadge){rpBadge=document.createElement('div');rpBadge.style.cssText='position:absolute;top:44px;right:12px;z-index:6;background:#e22;color:#fff;font:900 14px sans-serif;padding:4px 10px;border-radius:6px;letter-spacing:1px;pointer-events:none';rpBadge.textContent='🎬 إعادة';(cvs.parentNode||document.body).appendChild(rpBadge)}rpBadge.style.display=on?'block':'none'}
G.render=function(M){
 const now=performance.now();
 const frameDt=Math.min(.05,(now-(G._lt||now))/1000||.016);
 if(curKey!==M){hist=[];}
 if(M.state==='play'){
  /* pooled replay history: was 23 fresh arrays/frame (~1400 allocs/s) */
  if(!G._histPool)G._histPool=[];
  let he=G._histPool.pop();
  if(!he||he.P.length!==M.P.length)he={t:0,P:M.P.map(()=>[0,0,0,0,0,0,0,0]),b:[0,0,0,1]};
  he.t=now;M.P.forEach((p,i)=>{const d=he.P[i];d[0]=p.x;d[1]=p.y;d[2]=p.fx;d[3]=p.fy;d[4]=p.vx;d[5]=p.vy;d[6]=p.skT||0;d[7]=p.kk||0});
  he.b[0]=M.ball.x;he.b[1]=M.ball.y;he.b[2]=M.ball.lob||0;he.b[3]=M.ball.lobTot||1;
  hist.push(he);
  while(hist.length&&now-hist[0].t>3400){const old=hist.shift();if(G._histPool.length<260)G._histPool.push(old)}
  badge(false);G.camOv=null;rpLast=null;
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
G.dbg=()=>pl;G.T=THREE;G.info=()=>renderer?{calls:renderer.info.render.calls,tris:renderer.info.render.triangles,tex:renderer.info.memory.textures}:null;G.quality=()=>QL;const CAMS=[[13.5,22,0,6],[10,17,0,6],[34,42,0,2],[16,10,34,0],[15,25,0,6.5]];/* v6: broadcast cam closer, players readable */if(!localStorage.getItem('legend_cm_v4')){localStorage.setItem('legend_cm_v4','1');localStorage.setItem('legend_cm','0')}G.cm=+(localStorage.getItem('legend_cm')||0);if(!CAMS[G.cm])G.cm=4;G.setCam=n=>{G.cm=n;localStorage.setItem('legend_cm',n)};G.fp=0;G.setFP=v=>{G.fp=v?1:0;G._fvx=undefined;G._fvy=undefined;G._fax=undefined;G._fay=undefined;G._faz=undefined;if(!G.fp){cam.fov=46;cam.updateProjectionMatrix();try{const cc=M.P[M.ctrl];if(cc&&pl[cc.i])pl[cc.i].g.visible=true}catch(e){}}return G.fp};
const STD=[{bg:0x070d1c,fog:0x0a1226,fd:[90,260],hc:0xcfe0ff,hg:0x244a2a,hi:1.28,sc:0xfff4e0,si:2.05,ex:1.02,rain:0},
 {bg:0x6f7882,fog:0x77808a,fd:[45,170],hc:0xb8c2cc,hg:0x2c4a30,hi:1.4,sc:0xdfe6ee,si:1.15,ex:1,rain:1},
 {bg:0x8fcdf2,fog:0xe8d3a8,fd:[120,330],hc:0xffffff,hg:0xc9a46a,hi:1.5,sc:0xfff0c8,si:3.0,ex:1.08,rain:0}];
let rainM=null;
G.setStadium=function(i){if(renderer){renderer.toneMapping=QL>=1?THREE.ACESFilmicToneMapping:THREE.NoToneMapping}i=Math.max(0,Math.min(2,+i||0));localStorage.setItem('legend_st',String(i));G.st=i;if(!scene)return;const s=STD[i];
 scene.background=new THREE.Color(s.bg);scene.fog=new THREE.Fog(s.fog,s.fd[0],s.fd[1]);hemi.color.set(s.hc);hemi.groundColor.set(s.hg);hemi.intensity=s.hi;sun.color.set(s.sc);sun.intensity=s.si;if(renderer)renderer.toneMappingExposure=s.ex;
 if(!rainM){const n=QL>=1?700:300,pos=new Float32Array(n*6);for(let k=0;k<n;k++){const x=(Math.random()-.5)*160,y=Math.random()*50,z=(Math.random()-.5)*160;pos.set([x,y,z,x-.4,y-3,z],k*6)}const gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.BufferAttribute(pos,3));rainM=new THREE.LineSegments(gm,new THREE.LineBasicMaterial({color:0xcfd8e6,transparent:true,opacity:.45}));rainM.frustumCulled=false;scene.add(rainM)}
 rainM.visible=!!s.rain;G.applyThm()};
const THM=[null,{bg:0x04061a,fog:0x0a0a2a,hc:0x8fa8ff,hg:0x2a1a50,hi:1.1,sc:0xb8c8ff,si:1.8,ex:1.05,tint:0x9fffe6},{bg:0xf29a55,fog:0xf0b080,hc:0xffd9a8,hg:0x8a6a3a,hi:1.35,sc:0xffa850,si:2.8,ex:1.06,tint:0xfff0b8},{bg:0x080a0c,fog:0x101418,hc:0x9aa8b0,hg:0x1c2a22,hi:1.0,sc:0xdfe8ee,si:1.9,ex:1.0,tint:0xb4c8b4}];
G.thm=0;G.setTheme=function(i){G.thm=+i||0;G.applyThm()};
G.applyThm=function(){if(!scene||!pitchMesh)return;const t=THM[G.thm];pitchMesh.material.color.set(t?t.tint:0xffffff);if(!t)return;scene.background=new THREE.Color(t.bg);if(scene.fog)scene.fog.color.set(t.fog);hemi.color.set(t.hc);hemi.groundColor.set(t.hg);hemi.intensity=t.hi;sun.color.set(t.sc);sun.intensity=t.si;if(renderer)renderer.toneMappingExposure=t.ex};
G.setRes=function(f){G.rs=f;if(renderer)G.setQuality(QL)};
G.setShadows=function(on){G.noSh=!on;if(renderer)G.setQuality(QL)};
G.rainTick=function(dt){if(!rainM||!rainM.visible)return;rainM.position.set(camPos.x,0,camPos.z);rainM.position.y=-((performance.now()/1000*40)%50)*0;const a=rainM.geometry.attributes.position.array;for(let k=0;k<a.length;k+=6){a[k+1]-=dt*45;a[k+4]-=dt*45;if(a[k+1]<0){a[k+1]+=50;a[k+4]+=50}}rainM.geometry.attributes.position.needsUpdate=true};
const cl2=(v,a,b)=>Math.max(a,Math.min(b,v));
G.load=function(cb){if(G.ready)return Promise.resolve();if(!G._p)G._p=(async()=>{let e;for(let a=0;a<3;a++){G.failed=false;G.err=null;try{await G.init(cb);if(G.ready)return;throw new Error(G.err||'3D failed')}catch(x){e=x;console.warn('3D load attempt',a+1,x);if(cb)cb(.1+a*.1,'إعادة محاولة تحميل 3D ('+(a+2)+'/3)');await new Promise(r=>setTimeout(r,1000*(a+1)))}}throw e})().catch(e=>{G._p=null;throw e});return G._p};

let ultraP=null;const ultraTex={};
function ultraTexture(img,hex){if(ultraTex[hex])return ultraTex[hex];const w=img.width,h=img.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,0,0,w,h);const id=x.getImageData(0,0,w,h),d=id.data;const t=new THREE.Color(hex),hs={};t.getHSL(hs);
 for(let i=0;i<d.length;i+=4){const r=d[i]/255,g2=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,g2,b),mn=Math.min(r,g2,b),l=(mx+mn)/2,df=mx-mn;if(df<.12)continue;let hh;if(mx===r)hh=((g2-b)/df+6)%6;else if(mx===g2)hh=(b-r)/df+2;else hh=(r-g2)/df+4;hh*=60;
  if(hh>38&&hh<75){const sat=df/(1-Math.abs(2*l-1)+1e-6);const col=new THREE.Color().setHSL(hs.h,Math.min(1,hs.s*Math.min(1,sat)),l);d[i]=col.r*255;d[i+1]=col.g*255;d[i+2]=col.b*255}}
 x.putImageData(id,0,0);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.flipY=false;tx.anisotropy=4;ultraTex[hex]=tx;return tx}
G.previewUltra=function(canvas,hex,cb){
 const r=new THREE.WebGLRenderer({canvas,antialias:false,alpha:true,powerPreference:'low-power'});r.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));r.outputColorSpace=THREE.SRGBColorSpace;
 const sc=new THREE.Scene();const cm=new THREE.PerspectiveCamera(28,canvas.clientWidth/canvas.clientHeight,.1,100);
 sc.add(new THREE.HemisphereLight(0xffffff,0x446644,1.4));const dl=new THREE.DirectionalLight(0xffffff,2);dl.position.set(3,6,5);sc.add(dl);const rl=new THREE.DirectionalLight(0x9fc8ff,1);rl.position.set(-4,4,-5);sc.add(rl);
 const fl=new THREE.Mesh(new THREE.CircleGeometry(1.6,40),new THREE.MeshBasicMaterial({color:0x14502a}));fl.rotation.x=-Math.PI/2;sc.add(fl);
 let on=true,pivot=new THREE.Group();sc.add(pivot);
 (ultraP||(ultraP=new Promise((res,rej)=>new GLTFLoader().load('assets/fb/scene.gltf',res,undefined,rej)))).then(gl=>{if(!on)return;const o=SU.clone(gl.scene);let base=null;o.traverse(n=>{if(n.isMesh){n.frustumCulled=false;base=n.material.map;const m=n.material.clone();n.material=m}});
  const bb=new THREE.Box3().setFromObject(o);const hgt=bb.max.y-bb.min.y,s=2.254/hgt;o.scale.setScalar(s);const bb2=new THREE.Box3().setFromObject(o);o.position.y=-bb2.min.y;o.position.x=-(bb2.min.x+bb2.max.x)/2;o.position.z=-(bb2.min.z+bb2.max.z)/2;pivot.add(o);
  cm.position.set(0,1.2,5.2);cm.lookAt(0,1.0,0);
  o.traverse(n=>{if(n.isMesh&&base&&base.image){const t=ultraTexture(base.image,normHex(hex||'#26c06a'));n.material.map=t;n.material.needsUpdate=true}});cb&&cb(true)}).catch(e=>{cb&&cb(false)});
 let raf=0,skip=0;const weakU=(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4);
 const loop=()=>{if(!on||!canvas.isConnected){try{r.dispose();r.forceContextLoss&&r.forceContextLoss()}catch(e){}return}raf=requestAnimationFrame(loop);if(weakU&&(skip=!skip))return;pivot.rotation.y+=.014;const w=canvas.clientWidth||320,h=canvas.clientHeight||300;if(canvas.width!==Math.round(w*r.getPixelRatio())){r.setSize(w,h,false);cm.aspect=w/h;cm.updateProjectionMatrix()}r.render(sc,cm)};loop();
 return()=>{on=false;cancelAnimationFrame(raf);try{r.dispose();r.forceContextLoss&&r.forceContextLoss()}catch(e){}}};
G.preview=function(canvas,av,hex,opts){return G.previewReal(canvas,av,hex,opts)};

/* ---- REAL 3D character preview, independent of match init ----
   One cached renderer/context reused across redraws (slider drags used to
   spawn a fresh WebGL context each time, exhausting weak GPUs). Loads only
   the character model via loadRealModel, reflects skin/face/hair/kit/
   height/build via makeR, drag to rotate, idle auto-rotate + breathing.
   The 3D scene (podium + light ring) renders IMMEDIATELY while the model
   streams in — there is no 2D placeholder anywhere in this path. Weak
   devices get a 30fps cap + adaptive pixel ratio (0.55..1) so the preview
   stays real 3D instead of being refused. */
let pvState=null;
G.previewReal=function(canvas,av,hex,opts){
 opts=opts||{};const onP=opts.onProgress,onS=opts.onState;
 let st=pvState;
 if(st&&st.canvas!==canvas){try{st.stop(true)}catch(e){}st=null}
 if(!st){
  let r;try{r=new THREE.WebGLRenderer({canvas,antialias:false,alpha:true,powerPreference:'low-power'})}
  catch(e){onS&&onS('error',new Error('WebGL غير متاح على الجهاز: '+e.message));return()=>{}}
  const weak=/Mobi|Android|iPhone/i.test(navigator.userAgent)&&((navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4));
  const plan=previewPlan(weak);
  r.setPixelRatio(plan.pr);r.outputColorSpace=THREE.SRGBColorSpace;
  r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.08;
  const sc=new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xd8e6ff,0x2a4a30,1.5));
  const dl=new THREE.DirectionalLight(0xfff1d8,2.2);dl.position.set(3,6,5);sc.add(dl);
  const rl=new THREE.DirectionalLight(0x9fc8ff,.8);rl.position.set(-4,4,-5);sc.add(rl);
  const fl=new THREE.Mesh(new THREE.CircleGeometry(1.5,28),new THREE.MeshBasicMaterial({color:0x14502a}));
  fl.rotation.x=-Math.PI/2;sc.add(fl);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.18,1.32,40),
   new THREE.MeshBasicMaterial({color:0xe8b94a,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.02;sc.add(ring);
  const pivot=new THREE.Group();sc.add(pivot);
  st=pvState={canvas,r,sc,pivot,ring,plan,pr:plan.pr,emaMs:16,lastT:0,cm:new THREE.PerspectiveCamera(30,1,.1,100),char:null,rot:.5,tRot:.5,vel:0,drag:false,lx:0,on:false,raf:0,dead:false,t0:performance.now(),sig:'',buildAt:0,pendT:0,armFix:0};
  st.cm.position.set(0,1.35,4.6);st.cm.lookAt(0,1.05,0);
  canvas.style.touchAction='none';
  canvas.addEventListener('pointerdown',e=>{st.drag=true;st.lx=e.clientX;st.vel=0;try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
  canvas.addEventListener('pointermove',e=>{if(!st.drag)return;const dx=e.clientX-st.lx;st.lx=e.clientX;st.tRot+=dx*.012;st.vel=dx*.012});
  const end=()=>{st.drag=false};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  st.stop=(final)=>{st.on=false;cancelAnimationFrame(st.raf);clearTimeout(st.pendT);
   if(final){st.dead=true;try{st.r.dispose();st.r.forceContextLoss&&st.r.forceContextLoss()}catch(e){}if(pvState===st)pvState=null}};
 }
 st.on=true;
 const sig=JSON.stringify([av&&av.skin,av&&av.hair,av&&av.style,av&&av.beard,av&&av.h,av&&av.b,av&&av.num,hex||(av&&av.kit)]);
 const build=()=>{
  if(st.dead||!canvas.isConnected)return;
  if(st.char&&st.sig===sig){onS&&onS('ready');return}
  st.buildAt=performance.now();
  if(st.char){st.pivot.remove(st.char.g);
   st.char.g.traverse(n=>{if(n.material&&n.material.dispose)n.material.dispose();
    if(n.userData&&n.userData.ownGeo&&n.geometry)n.geometry.dispose()});st.char=null}
  const c=makeR(normHex(hex||(av&&av.kit)||'#26c06a'),av,av&&av.num);
  c.g.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(c.g);
  const h=Math.max(.1,bb.max.y-bb.min.y),k=2.05/h;c.g.scale.setScalar(k);
  c.g.position.y=-bb.min.y*k;c.g.position.x=-(bb.min.x+bb.max.x)/2*k;c.g.position.z=-(bb.min.z+bb.max.z)/2*k;
  st.pivot.add(c.g);st.char=c;st.sig=sig;st.armFix=14;
  for(let i=0;i<6;i++)fixArms(c);
  onS&&onS('ready');
 };
 /* coalesce slider drags: makeR is the expensive part, latest value wins */
 const queueBuild=()=>{
  const wait=180-(performance.now()-st.buildAt);
  if(st.char&&wait>0){clearTimeout(st.pendT);st.pendT=setTimeout(()=>{try{build()}catch(e){onS&&onS('error',e)}},wait)}
  else{clearTimeout(st.pendT);try{build()}catch(e){onS&&onS('error',e)}}
 };
 const loop=()=>{
  if(!st.on||st.dead)return;
  if(!canvas.isConnected){st.stop(true);return}
  st.raf=requestAnimationFrame(loop);
  const now=performance.now(),dtMs=st.lastT?now-st.lastT:16;st.lastT=now;
  if(dtMs>0&&dtMs<250)st.emaMs=st.emaMs*.92+dtMs*.08;
  st._rdt=(st._rdt||0)+dtMs;
  if(st.plan.fpsCap===30&&st._skip){st._skip=0;return}st._skip=1;
  const t=(now-st.t0)/1000;
  if(!st.drag){st.tRot+=st.vel;st.vel*=.94;if(Math.abs(st.vel)<.0015)st.tRot+=.006}
  st.rot+=(st.tRot-st.rot)*.12;st.pivot.rotation.y=st.rot;
  st.pivot.position.y=Math.sin(t*1.7)*.012;
  st.ring.material.opacity=st.char?.55:.35+.35*Math.abs(Math.sin(t*2.4));
  st.ring.rotation.z=t*.25;
  if(st.char){const dt=Math.min(.05,(st._rdt||dtMs)/1000);st._rdt=0;
   if(st.char.A&&st.char.A.Idle){st.char.A.Idle.timeScale=.5;st.char.mixer.update(dt)}
   if(st.armFix>0){st.armFix--;fixArms(st.char)}}
  /* adaptive resolution: step down under load, recover with headroom */
  if(st.emaMs>26&&st.pr>st.plan.minPr){st.pr=Math.max(st.plan.minPr,st.pr-.15);st.r.setPixelRatio(st.pr);st.emaMs=16}
  else if(st.emaMs<12&&st.pr<st.plan.maxPr){st.pr=Math.min(st.plan.maxPr,st.pr+.1);st.r.setPixelRatio(st.pr);st.emaMs=16}
  const w=canvas.clientWidth||320,h=canvas.clientHeight||300;
  const bw=Math.round(w*st.pr),bh=Math.round(h*st.pr);
  if(canvas.width!==bw||canvas.height!==bh){st.r.setSize(w,h,false);st.cm.aspect=w/h;st.cm.updateProjectionMatrix()}
  st.r.render(st.sc,st.cm);
 };
 onS&&onS(st.char?'ready':'loading');
 cancelAnimationFrame(st.raf);st.lastT=0;loop();
 loadRealModel((l,t)=>onP&&onP(t?l/t:0,l,t)).then(()=>{if(st.dead)return;queueBuild()})
  .catch(e=>{onS&&onS('error',e)});
 return()=>st.stop(false);
};
