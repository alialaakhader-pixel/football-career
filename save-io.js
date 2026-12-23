/* Save export / import (free, local file or clipboard).
   v10: covers every game save family (legend_* career/avatar/settings,
   el6_* life/wardrobe/signature, lc_* legacy) — the old legend_-only export
   silently dropped the life world + wardrobe on a device move. Import is a
   true replace (stale keys deleted, not merged), the backup key can never
   be overwritten by the import itself, and a quota failure mid-write rolls
   back to the pre-import snapshot instead of leaving a half-written save. */
(function(){
const BAK='legend_bak_prev';
/* v11: life.html stores its world under el6life_v1 (no underscore after el6),
   so the old regex silently dropped that whole world from every export/import. */
const OWN=/^(legend_|el6_|el6life_v1$|lc_)/;
const own=k=>!!k&&OWN.test(k)&&k!==BAK;
function snap(){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(own(k))o[k]=localStorage.getItem(k)}return o}
function sum(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16)}
function pack(){const data=snap();return JSON.stringify({app:'masirat-najm',fmt:3,ts:Date.now(),ver:window.__V||'',sum:sum(JSON.stringify(data)),data})}
function msg(t){if(typeof toast==='function')toast(t);else alert(t)}
function replaceAll(data,prev){
 const keep=new Set(Object.keys(data));
 const stale=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(own(k)&&!keep.has(k))stale.push(k)}
 try{
  stale.forEach(k=>localStorage.removeItem(k));
  Object.keys(data).forEach(k=>localStorage.setItem(k,data[k]));
  return true;
 }catch(e){
  try{const now=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(own(k))now.push(k)}
   now.forEach(k=>localStorage.removeItem(k));
   Object.keys(prev).forEach(k=>localStorage.setItem(k,prev[k]));}catch(_){}
  return false;
 }
}
function exp(){const txt=pack(),d=new Date(),n='masirat-najm-save-'+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'-'+String(d.getHours()).padStart(2,'0')+String(d.getMinutes()).padStart(2,'0')+'.json';
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=n;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);msg('تم تنزيل ملف الحفظ')}catch(e){copy()}}
function copy(){const txt=pack();(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>msg('تم نسخ الحفظ — الصقه في ملاحظات للاحتفاظ به'),()=>{const t=document.getElementById('sioTxt');if(t){t.value=txt;t.select();msg('انسخ النص من الصندوق')}})}
function apply(txt){let j;try{j=JSON.parse(txt)}catch(e){return msg('الملف غير صالح')}
 if(!j||j.app!=='masirat-najm'||!j.data||typeof j.data!=='object'||Array.isArray(j.data))return msg('هذا ليس ملف حفظ من اللعبة');
 if(j.sum&&j.sum!==sum(JSON.stringify(j.data)))return msg('ملف الحفظ تالف (بصمة التحقق لا تطابق) — لم يتغير تقدمك');
 const rawKs=Object.keys(j.data);if(rawKs.length>200)return msg('ملف الحفظ غير طبيعي (عناصر كثيرة)');
 const data={};let bytes=0,bad=false;
 rawKs.forEach(k=>{if(own(k)&&typeof j.data[k]==='string'){if(j.data[k].length>2*1024*1024)bad=true;data[k]=j.data[k];bytes+=k.length+j.data[k].length}});
 if(bad)return msg('ملف الحفظ غير طبيعي (عنصر ضخم)');
 const ks=Object.keys(data);
 if(!ks.length)return msg('الملف فارغ');
 if(bytes>4*1024*1024)return msg('ملف الحفظ كبير بشكل غير طبيعي');
 const when=j.ts?new Date(j.ts).toLocaleString('ar-EG'):'غير معروف';
 if(!confirm('استيراد حفظ من '+when+' ('+ks.length+' عنصر، '+Math.max(1,Math.round(bytes/1024))+'KB)؟\nسيتم استبدال التقدم الحالي، وسيُحفظ نسخة منه للتراجع.'))return;
 const prev=snap();
 try{localStorage.setItem(BAK,JSON.stringify(prev))}catch(e){return msg('لا توجد مساحة كافية لنسخة التراجع — الاستيراد ملغي')}
 if(!replaceAll(data,prev))return msg('تعذّر الاستيراد (مساحة التخزين) — تقدمك الحالي كما هو');
 msg('تم الاستيراد — جارٍ إعادة التشغيل');setTimeout(()=>location.reload(),900)}
function file(inp){const f=inp.files&&inp.files[0];if(!f)return;
 /* v11: no size gate — picking a huge file froze the tab reading it as text,
    and a read error was silent. Save files are capped at 4MB in apply(). */
 if(f.size>5*1024*1024){inp.value='';return msg('ملف الحفظ كبير بشكل غير طبيعي')}
 const r=new FileReader();r.onload=()=>apply(String(r.result));r.onerror=()=>msg('تعذّرت قراءة الملف');r.readAsText(f);inp.value=''}
function paste(){const t=document.getElementById('sioTxt');if(t&&t.value.trim())apply(t.value.trim());else msg('الصق نص الحفظ أولاً')}
function undo(){const b=localStorage.getItem(BAK);if(!b)return msg('لا توجد نسخة سابقة');if(!confirm('التراجع إلى التقدم قبل آخر استيراد؟'))return;
 let o;try{o=JSON.parse(b)}catch(e){return msg('تعذر التراجع')}
 if(!o||typeof o!=='object'||Array.isArray(o))return msg('تعذر التراجع');
 const data={};Object.keys(o).forEach(k=>{if(own(k)&&typeof o[k]==='string')data[k]=o[k]});
 const cur=snap();
 if(!replaceAll(data,cur))return msg('تعذّر التراجع (مساحة التخزين)');
 try{localStorage.setItem(BAK,JSON.stringify(cur))}catch(e){}
 msg('تم التراجع');setTimeout(()=>location.reload(),900)}
function usage(btn){const done=t=>{if(btn)btn.textContent=t};
 try{let bytes=0,n=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(own(k)){n++;bytes+=k.length+(localStorage.getItem(k)||'').length}}
  done('حفظ اللعبة: '+n+' عنصر • '+Math.max(1,Math.round(bytes/1024))+'KB');
  if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>{if(e&&e.quota)done('حفظ اللعبة: '+n+' عنصر • '+Math.max(1,Math.round(bytes/1024))+'KB من '+Math.round(e.quota/1048576)+'MB متاحة')}).catch(()=>{});
 }catch(e){done('تعذّر حساب المساحة')}}
window.SIO={exp,copy,file,paste,undo,usage,_snap:snap,_replaceAll:replaceAll,_apply:apply,_sum:sum,html(){return `<div class="mut">احتفظ بنسخة من مسيرتك وعالم الحياة أو انقلها إلى جهاز آخر (مجاني، ملف على جهازك)</div>
 <div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0"><button type="button" class="btn" style="flex:1;min-width:150px;min-height:48px" onclick="SIO.exp()">تنزيل ملف الحفظ</button><button type="button" class="btn dark" style="flex:1;min-width:150px;min-height:48px" onclick="SIO.copy()">نسخ الحفظ كنص</button></div>
 <label class="btn alt" style="display:flex;align-items:center;justify-content:center;text-align:center;margin:6px 0;min-height:48px;cursor:pointer">استيراد ملف حفظ<input type="file" accept=".json,application/json" aria-label="اختيار ملف حفظ" style="display:none" onchange="SIO.file(this)"></label>
 <label for="sioTxt" class="mut">أو الصق نص الحفظ هنا</label>
 <textarea id="sioTxt" placeholder="الصق نص الحفظ هنا" style="width:100%;height:70px;border-radius:10px;background:#0b1626;color:#fff;border:1px solid #2c5a86;padding:6px;box-sizing:border-box;font-size:16px;font-family:inherit"></textarea>
 <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"><button type="button" class="btn dark" style="flex:1;min-width:140px;min-height:48px" onclick="SIO.paste()">استيراد من النص</button><button type="button" class="btn dark" style="flex:1;min-width:140px;min-height:48px" onclick="SIO.undo()">تراجع عن آخر استيراد</button></div>
 <button type="button" class="btn dark" style="min-height:44px" onclick="SIO.usage(this)">مساحة حفظ اللعبة</button>
 <div class="mut" style="margin-top:8px;font-size:12px">لتثبيت اللعبة على الشاشة الرئيسية: من قائمة المتصفح اختر «إضافة إلى الشاشة الرئيسية».</div>`}};
})();
