import fs from 'node:fs';
const idx=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const g3d=fs.readFileSync(new URL('../g3d.js',import.meta.url),'utf8');
let fails=0;const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)fails++};
ok('no dead-end preview message',!idx.includes('المعاينة ثلاثية الأبعاد غير متاحة على هذا الجهاز'));
ok('2D fallback exists',idx.includes('function drawAvatar2D'));
ok('retrying light preview exists',idx.includes('function avatarPreview')&&idx.includes('{light:true}'));
ok('g3d light preview low power',g3d.includes("powerPreference:'low-power'")&&g3d.includes('forceContextLoss'));
// extract and run drawAvatar2D + avatarPreview with mocked canvas (WebGL absent)
const src=idx.slice(idx.indexOf('function drawAvatar2D'),idx.indexOf('/* ============ AVATAR EDITOR'));
const calls=[];const ctx={scale(){},createLinearGradient:()=>({addColorStop(){}}),beginPath(){},ellipse(){},arc(){},fill(){calls.push(this.fillStyle)},fillRect(){calls.push(this.fillStyle)},save(){},restore(){},translate(){},rotate(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fillText(t){calls.push('text:'+t)}};
const cv={clientWidth:360,clientHeight:300,isConnected:true,getContext:()=>ctx};
const fn=new Function('window','setTimeout',src+';return{drawAvatar2D,avatarPreview}');
const {drawAvatar2D,avatarPreview}=fn({},(f)=>0);
ok('2D draws with skin/hair/kit',drawAvatar2D(cv,{skin:'#7a4a2a',hair:'#151515',kit:'#e03131',style:0,h:1,b:1,num:9,name:'نجم'})&&calls.includes('#7a4a2a')&&calls.includes('#151515')&&calls.includes('#e03131')&&calls.includes('text:9'));
const note={textContent:''};const stop=avatarPreview(cv,{skin:'#f0b08c',hair:'#c79a42',kit:'#26c06a',style:2,num:10},note);
ok('fallback preview returns stop, never throws without WebGL',typeof stop==='function'&&(stop(),true));
console.log(fails?fails+' FAILURES':'ALL PASS (preview-fallback)');process.exit(fails?1:0);
