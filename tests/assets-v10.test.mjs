// v10 asset tests: parse every staged GLB with the game's own three.js
// GLTFLoader, and validate clips.json against the player skeleton names.
globalThis.self=globalThis; URL.createObjectURL=()=>'blob:stub';
import fs from 'fs'; import path from 'path';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
let fail=0; const ok=(c,m)=>{console.log((c?'PASS':'FAIL'),m); if(!c)fail++};
const stage=new URL('../',import.meta.url).pathname;
const loader=new GLTFLoader();
async function parseGLB(file){
  const buf=fs.readFileSync(file);
  const ab=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);
  return loader.parseAsync(ab,'');
}
const props=fs.readdirSync(stage+'assets/props').filter(f=>f.endsWith('.glb'));
for(const f of props){
  try{const g=await parseGLB(stage+'assets/props/'+f);
    let meshes=0,tris=0; const box=new THREE.Box3().setFromObject(g.scene);
    g.scene.traverse(n=>{if(n.isMesh){meshes++;const i=n.geometry.index;tris+=(i?i.count:n.geometry.attributes.position.count)/3}});
    const size=box.getSize(new THREE.Vector3());
    ok(meshes>0&&isFinite(size.x),`prop ${f} meshes=${meshes} tris=${tris} size=${size.toArray().map(v=>v.toFixed(2)).join('x')}m`);
  }catch(e){ok(false,`prop ${f}: ${e.message}`)}
}
/* alt/ body candidate removed from published stage (unwired) — not tested here */
// clips.json validation
const clips=JSON.parse(fs.readFileSync(stage+'assets/p/clips.json','utf8'));
const gltf=JSON.parse(fs.readFileSync(new URL('../../../repo/assets/p/player_lo.gltf',import.meta.url),'utf8'));
const boneNames=new Set(gltf.nodes.map(n=>(n.name||'').replace(/[:.]/g,'').replace(/^mixamorig5/,'').replace(/_\d+$/,'')));
const newIds=['gf_gk_hold','gf_gk_high','gf_gk_ground','gf_trap','gf_showcard','av_dive_l','av_dive_r','av_volley','av_injured','ua_crouch','ua_throwin','ua_foldarms','ua_knockback'];
ok(clips.length===33,`clips.json count=${clips.length}`);
for(const id of newIds){
  const c=clips.find(x=>x.id===id); if(!c){ok(false,`clip ${id} missing`);continue}
  let good=c.dur>0&&c.tr.length>=14;
  for(const t of c.tr){
    const [bone,path_]=t.n.split('.');
    if(!boneNames.has(bone.replace('mixamorig','')))good=false;
    const vs=path_==='quaternion'?4:3;
    if(t.v.length!==t.t.length*vs)good=false;
    for(let i=1;i<t.t.length;i++)if(t.t[i]<=t.t[i-1])good=false;
    if(vs===4)for(let i=0;i<t.v.length;i+=4){const q=t.v.slice(i,i+4);const n=Math.hypot(...q);if(Math.abs(n-1)>0.02)good=false}
    if(t.v.some(v=>!isFinite(v)))good=false;
  }
  // build a real three AnimationClip the same way rClip does
  const tracks=c.tr.map(t=>{const[b,p]=t.n.split('.');
    return p==='position'?new THREE.VectorKeyframeTrack(b+'.position',t.t,Float32Array.from(t.v))
                         :new THREE.QuaternionKeyframeTrack(b+'.quaternion',t.t,Float32Array.from(t.v))});
  const clip=new THREE.AnimationClip(c.id,c.dur,tracks);
  ok(good&&clip.tracks.length===c.tr.length,`clip ${id} dur=${c.dur} tracks=${c.tr.length}`);
}
// g3d wiring present
const g3d=fs.readFileSync(stage+'g3d.js','utf8');
for(const k of ['GkDiveL','GkHold','ThrowIn','Crouch','Volley','Knockback','mannequin','substitution-board','clips.json?v=20261222-10'])
  ok(g3d.includes(k),`g3d wiring ${k}`);
// audio embedded base64 in audio-v10.js (text-snapshot publish, no binary mp3)
{const aj=fs.readFileSync(stage+'audio-v10.js','utf8');
 const uris=[...aj.matchAll(/data:audio\/mpeg;base64,([A-Za-z0-9+/=]+)/g)];
 ok(uris.length>=9,'audio embedded clips='+uris.length);
 for(const m of uris){const b=Buffer.from(m[1],'base64');
   ok(b.length>3000&&(b[0]===0x49&&b[1]===0x44&&b[2]===0x33||b[0]===0xff),'embedded mp3 '+b.length+'B');}
 ok(!/new Audio\('assets\/audio/.test(aj)&&!/FILES=\{[^}]*assets\/audio/.test(aj),'no dead assets/audio request');}
console.log(fail?`\n${fail} FAILURES`:'\nALL PASS'); process.exit(fail?1:0);
