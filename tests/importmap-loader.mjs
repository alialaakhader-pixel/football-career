export async function resolve(spec,ctx,next){
  if(spec==='three')return{url:new URL('../../../repo/lib/three.module.js',import.meta.url).href,shortCircuit:true};
  if(spec.startsWith('three/addons/'))return{url:new URL('../../../repo/lib/addons/'+spec.slice(13),import.meta.url).href,shortCircuit:true};
  return next(spec,ctx);
}
