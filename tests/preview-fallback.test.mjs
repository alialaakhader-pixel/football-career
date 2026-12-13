import fs from 'node:fs';
const idx=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const g3d=fs.readFileSync(new URL('../g3d.js',import.meta.url),'utf8');
let fails=0;const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)fails++};
ok('no dead-end preview message',!idx.includes('المعاينة ثلاثية الأبعاد غير متاحة على هذا الجهاز'));
ok('no 2D avatar fallback anywhere',!idx.includes('drawAvatar2D')&&!g3d.includes('drawAvatar2D'));
ok('real 3D preview wired',idx.includes('function avatarPreview')&&idx.includes('G3D.previewReal'));
ok('g3d light preview low power',g3d.includes("powerPreference:'low-power'")&&g3d.includes('forceContextLoss'));
// extract and run avatarPreview with mocked canvas (WebGL absent): must not throw,
// must show loading note and return a stop function; error state is tap-to-retry.
const src=idx.slice(idx.indexOf('function avatarPreview'),idx.indexOf('/* ============ AVATAR EDITOR'));
const cv={clientWidth:360,clientHeight:300,isConnected:true,getContext:()=>({})};
const fn=new Function('window','setTimeout',src+';return{avatarPreview}');
const {avatarPreview}=fn({},(f)=>0);
const note={textContent:''};const stop=avatarPreview(cv,{skin:'#f0b08c',hair:'#c79a42',kit:'#26c06a',style:2,num:10},note);
ok('preview returns stop, never throws without WebGL',typeof stop==='function'&&(stop(),true));
ok('preview shows real-3D loading note',note.textContent.includes('3D'));
ok('preview error is retryable state, not silent 2D',g3d.includes("onS&&onS('error',e)")&&idx.includes('المس المعاينة لإعادة المحاولة'));
ok('PSK tactical AI wired in match loop',idx.includes('PSK.ai.apply(p,M')&&idx.includes('PSK.ai.carrierSkill(p,M'));
console.log(fails?fails+' FAILURES':'ALL PASS (preview-fallback)');process.exit(fails?1:0);
