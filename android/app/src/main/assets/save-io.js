/* Save export / import (free, local file or clipboard). Only touches legend_* keys. */
(function(){
const BAK='legend_bak_prev';
function snap(){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.indexOf('legend_')===0&&k!==BAK)o[k]=localStorage.getItem(k)}return o}
function pack(){return JSON.stringify({app:'masirat-najm',fmt:1,ts:Date.now(),ver:window.__V||'',data:snap()})}
function msg(t){if(typeof toast==='function')toast(t);else alert(t)}
function exp(){const txt=pack(),d=new Date(),n='masirat-najm-save-'+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'.json';
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=n;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);msg('تم تنزيل ملف الحفظ ✔')}catch(e){copy()}}
function copy(){const txt=pack();(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>msg('تم نسخ الحفظ ✔ الصقه في ملاحظات للاحتفاظ به'),()=>{const t=document.getElementById('sioTxt');if(t){t.value=txt;t.select();msg('انسخ النص من الصندوق')}})}
function apply(txt){let j;try{j=JSON.parse(txt)}catch(e){return msg('الملف غير صالح')}
 if(!j||j.app!=='masirat-najm'||!j.data||typeof j.data!=='object')return msg('هذا ليس ملف حفظ من اللعبة');
 const ks=Object.keys(j.data).filter(k=>k.indexOf('legend_')===0&&typeof j.data[k]==='string');
 if(!ks.length)return msg('الملف فارغ');
 if(!confirm('سيتم استبدال التقدم الحالي بالحفظ المستورد ('+ks.length+' عنصر). سيُحفظ نسخة من التقدم الحالي للتراجع. متابعة؟'))return;
 try{localStorage.setItem(BAK,JSON.stringify(snap()))}catch(e){}
 ks.forEach(k=>localStorage.setItem(k,j.data[k]));msg('تم الاستيراد ✔ جارٍ إعادة التشغيل');setTimeout(()=>location.reload(),900)}
function file(inp){const f=inp.files&&inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>apply(String(r.result));r.readAsText(f);inp.value=''}
function paste(){const t=document.getElementById('sioTxt');if(t&&t.value.trim())apply(t.value.trim());else msg('الصق نص الحفظ أولاً')}
function undo(){const b=localStorage.getItem(BAK);if(!b)return msg('لا توجد نسخة سابقة');if(!confirm('التراجع إلى التقدم قبل آخر استيراد؟'))return;try{const o=JSON.parse(b);Object.keys(o).forEach(k=>localStorage.setItem(k,o[k]));msg('تم التراجع ✔');setTimeout(()=>location.reload(),900)}catch(e){msg('تعذر التراجع')}}
window.SIO={exp,copy,file,paste,undo,html(){return `<div class="mut">احتفظ بنسخة من مسيرتك أو انقلها إلى جهاز آخر (مجاني، ملف على جهازك)</div>
 <div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0"><button class="btn" style="flex:1;min-width:150px" onclick="SIO.exp()">⬇️ تنزيل ملف الحفظ</button><button class="btn dark" style="flex:1;min-width:150px" onclick="SIO.copy()">📋 نسخ الحفظ كنص</button></div>
 <label class="btn alt" style="display:block;text-align:center;margin:6px 0">⬆️ استيراد ملف حفظ<input type="file" accept=".json,application/json" style="display:none" onchange="SIO.file(this)"></label>
 <textarea id="sioTxt" placeholder="أو الصق نص الحفظ هنا" style="width:100%;height:70px;border-radius:10px;background:#0b1626;color:#fff;border:1px solid #2c5a86;padding:6px;box-sizing:border-box"></textarea>
 <div style="display:flex;gap:8px;margin-top:8px"><button class="btn dark" style="flex:1" onclick="SIO.paste()">استيراد من النص</button><button class="btn dark" style="flex:1" onclick="SIO.undo()">↩️ تراجع عن آخر استيراد</button></div>
 <div class="mut" style="margin-top:8px;font-size:12px">لتثبيت اللعبة على الشاشة الرئيسية: من قائمة المتصفح اختر «إضافة إلى الشاشة الرئيسية».</div>`}};
})();
