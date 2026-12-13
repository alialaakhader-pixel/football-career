/* ui6: player personality system. Optional save field S.pers (guarded). Original content, Arabic. */
(function(){
const T=[['conf','واثق'],['hum','متواضع'],['hot','عصبي'],['lead','قيادي'],['media','إعلامي'],['calm','هادئ'],['amb','طموح'],['contro','مثير للجدل']];
const DEF={conf:50,hum:55,hot:30,lead:40,media:40,calm:50,amb:60,contro:20};
const css=document.createElement('style');css.textContent=`
.pw6{max-width:900px;margin:0 auto;display:grid;grid-template-columns:1.15fr .85fr;gap:14px}
@media(max-width:820px){.pw6{grid-template-columns:1fr}}
.tr6{display:flex;align-items:center;gap:8px;margin:7px 0;font-size:13px}
.tr6 span{width:92px;text-align:right;color:#cfe0ff}
.tr6 .bar{flex:1;height:10px;border-radius:6px;background:#16224a;overflow:hidden}
.tr6 .bar i{display:block;height:100%;background:linear-gradient(90deg,#26c06a,#ffd23f)}
.tr6 button{width:26px;height:26px;border-radius:8px;border:1px solid #2c3d70;background:#0e1836;color:#fff;font-weight:900;cursor:pointer}
.tr6 b{width:30px;text-align:center;color:#ffd23f;font-size:12px}
.dlg6{background:#0d1530;border:1px solid #1c2a52;border-radius:14px;padding:12px;font-size:14px;line-height:1.7}
.dlg6 .q{color:#8d9bc4;font-size:12px;margin-bottom:6px}
.dlg6 .a{margin:8px 0;padding-right:10px;border-right:3px solid #26c06a}
.tag6{display:inline-block;background:#1f8a5a33;color:#7dffa8;border:1px solid #2f8a5a66;border-radius:20px;padding:2px 10px;font-size:12px;margin-left:6px}
`;
document.head.appendChild(css);
function init(){if(!S)return DEF;if(!S.pers||typeof S.pers!=='object')S.pers=Object.assign({},DEF);for(const k in DEF)if(typeof S.pers[k]!=='number')S.pers[k]=DEF[k];return S.pers}
function top(){const p=init();let k='conf',v=-1;for(const t of T){if(p[t[0]]>v){v=p[t[0]];k=t[0]}}return k}
function label(){const k=top();return (T.find(t=>t[0]===k)||T[0])[1]}
function mood(){const p=init();if(p.contro>70)return 'مثير للجدل';if(p.hot>70)return 'مشحون';if(p.calm>75)return 'هادي';if(p.conf>75)return 'واثق جداً';return ''}
const VOICE={
 conf:['أنا واثق من نفسي. ','مستواي بيحكي عني. '],
 hum:['الحمد لله، لسه بدري عليّ. ','ده مجهود الفريق كله. '],
 hot:['اللي حصل ده مش مقبول. ','أنا مش هسكت على كده. '],
 lead:['أنا مسؤول عن الفريق. ','الفريق كله ورايا وأنا واراهم. '],
 media:['الجمهور يستاهل يعرف الحقيقة. ','الكلام ده هقوله قدام الكل. '],
 calm:['الأمور هادية، بنشوف كل حاجة بهدوء. ','مفيش داعي للعجلة. '],
 amb:['طموحي مبيوقفش هنا. ','عايز أوصل لأبعد من كده. '],
 contro:['اللي مش عاجبه ميتفرجش. ','مش مهم رأي الناس. ']
};
function voice(txt){const a=VOICE[top()]||VOICE.conf;return a[Math.floor(Math.random()*a.length)]+txt}
function drift(kind,n){const p=init();n=n||1;const add=(k,v)=>{p[k]=Math.max(0,Math.min(100,(p[k]||0)+v))};
 if(kind==='goal'){add('conf',3*n);add('amb',2*n);add('hum',-1*n)}
 else if(kind==='assist'){add('hum',2*n);add('lead',1*n)}
 else if(kind==='loss'){add('hot',2*n);add('conf',-2*n)}
 else if(kind==='win'){add('conf',2*n);add('lead',2*n)}
 else if(kind==='card'){add('contro',4*n);add('hot',3*n);add('calm',-3*n)}
 else if(kind==='press_good'){add('media',3*n);add('conf',1*n)}
 else if(kind==='press_bad'){add('contro',3*n);add('media',-2*n)}
 else if(kind==='praise'){add('hum',2*n);add('conf',1*n)}
 try{if(typeof save==='function')save()}catch(e){}}
window.PERS={init,top,label,mood,voice,drift,traits:T};
window.rPers=function(){
 const p=init();
 const q='صحفي: كلامك عن المدرب في آخر مباراة اعتبره البعض قلة أدب. ردك؟';
 const ans=[voice('أنا بحترم المدرب، وكل اللي يهمني مصلحة الفريق.'),voice('رأيي كان واضح، ومش هغيّره عشان حد زعل.')];
 app.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div style="font-size:20px;font-weight:900">شخصيتي</div><div><span class="tag6">${label()}</span>${mood()?`<span class="tag6">${mood()}</span>`:''}</div></div>
 <div class="pw6">
  <div class="pn nb"><h4>السمات</h4>${T.map(t=>`<div class="tr6"><span>${t[1]}</span><div class="bar"><i style="width:${p[t[0]]}%"></i></div><b>${p[t[0]]}</b><button data-t="${t[0]}" data-d="-8">−</button><button data-t="${t[0]}" data-d="8">+</button></div>`).join('')}
   <div class="mut" style="font-size:12px;margin-top:8px">السمات بتتغير لوحدها مع نتايج المباريات وتصريحاتك، وتأثر على كلامك في المؤتمر الصحفي وغرفة التفاوض.</div></div>
  <div class="pn nb"><h4>معاينة الكلام</h4><div class="dlg6"><div class="q">${q}</div>${ans.map(a=>`<div class="a">${a}</div>`).join('')}</div>
   <div class="mut" style="font-size:12px;margin-top:8px">الجمل دي بتتغير حسب أعلى سمة عندك.</div></div>
 </div>`;
 app.querySelectorAll('.tr6 button').forEach(b=>b.onclick=()=>{p[b.dataset.t]=Math.max(0,Math.min(100,p[b.dataset.t]+(+b.dataset.d)));try{if(typeof save==='function')save()}catch(e){}rPers()});
 if(window.topbar)topbar();
};
function hook(){
 if(!window.rProfile||window.rProfile.__h)return;
 const old=window.rProfile;
 const w=function(){old.apply(this,arguments);
  try{const c=document.createElement('div');c.className='card';c.style.cursor='pointer';
   c.innerHTML=`<h3>الشخصية</h3><div class="mut">${window.PERS.label()} — اضغط لتعديل السمات ومشاهدة تأثيرها على كلامك</div>`;
   c.onclick=()=>{S.tab='profile';rPers()};
   if(window.app&&app.appendChild)app.appendChild(c)}catch(e){}}
 w.__h=1;window.rProfile=w;
}
setTimeout(hook,300);setTimeout(hook,2000);
})();
