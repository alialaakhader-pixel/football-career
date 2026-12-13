/* ui6: player personality system. Optional save field S.pers (guarded). Original content, Arabic. */
(function(){
const T=[['conf','واثق'],['hum','متواضع'],['hot','عصبي'],['lead','قيادي'],['media','إعلامي'],['calm','هادئ'],['amb','طموح'],['contro','مثير للجدل']];
const DEF={conf:50,hum:55,hot:30,lead:40,media:40,calm:50,amb:60,contro:20};
/* Generated stadium moment (original, programmatic SVG: floodlit pitch, crowd lights,
   pitch lines, ball, gold trophy, celebrating player). No external/copyrighted images. */
const art6=(()=>{let s=555777;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
const cols=['#ffe9a8','#ffffff','#7be495','#ffd23f','#9fd8ff'];const byCol=cols.map(()=>'');
for(let i=0;i<120;i++)byCol[i%5]+=`<circle cx="${(rnd()*800).toFixed(0)}" cy="${(24+rnd()*112).toFixed(0)}" r="${(1.4+rnd()*2.2).toFixed(1)}" opacity="${(.35+rnd()*.6).toFixed(2)}"/>`;
const dots=byCol.map((d,i)=>`<g fill="${cols[i]}">${d}</g>`).join('');
let stripes='';for(let i=0;i<8;i++){const x0=i*100,x1=x0+100,t0=120+i*70,t1=t0+70;
 stripes+=`<polygon points="${x0},450 ${x1},450 ${t1},212 ${t0},212" fill="${i%2?'#0d6b38':'#095c2f'}"/>`}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07122e"/><stop offset=".62" stop-color="#0a2a4a"/><stop offset="1" stop-color="#06351f"/></linearGradient>
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".55" stop-color="#ffb800"/><stop offset="1" stop-color="#b97a00"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#fff8d6" stop-opacity=".95"/><stop offset="1" stop-color="#fff8d6" stop-opacity="0"/></radialGradient></defs>
<rect width="800" height="450" fill="url(#sky)"/>
<polygon points="60,0 190,0 430,300 210,300" fill="#ffffff" opacity=".06"/><polygon points="610,0 740,0 590,300 370,300" fill="#ffffff" opacity=".06"/>
<circle cx="105" cy="34" r="95" fill="url(#glow)"/><circle cx="695" cy="34" r="95" fill="url(#glow)"/>
<rect x="0" y="18" width="800" height="128" fill="#0a1c44" opacity=".88"/>${dots}
<rect x="0" y="146" width="800" height="7" fill="url(#gold)" opacity=".85"/>
<polygon points="0,450 800,450 680,212 120,212" fill="#0a5a34"/>${stripes}
<g fill="none" stroke="#ffffff" stroke-opacity=".8" stroke-width="3">
<polygon points="28,442 772,442 664,222 136,222"/><line x1="400" y1="222" x2="400" y2="442"/>
<ellipse cx="400" cy="356" rx="132" ry="40"/><polygon points="268,442 532,442 500,372 300,372"/></g>
<g transform="translate(120,58)"><path d="M-30,-34 h60 v18 q0,34 -30,40 q-30,-6 -30,-40z" fill="url(#gold)"/>
<path d="M-30,-26 q-30,2 -22,24 q6,16 28,14 M30,-26 q30,2 22,24 q-6,16 -28,14" fill="none" stroke="url(#gold)" stroke-width="7"/>
<rect x="-6" y="24" width="12" height="20" fill="url(#gold)"/><rect x="-24" y="44" width="48" height="9" rx="3" fill="url(#gold)"/>
<path d="M0,-24 l4,9 10,1 -7,7 2,10 -9,-5 -9,5 2,-10 -7,-7 10,-1z" fill="#07122e"/></g>
<g transform="translate(560,318)" stroke="#04101f" stroke-width="15" stroke-linecap="round" fill="none">
<path d="M0,-58 L-38,-104 M0,-58 L40,-108"/><path d="M0,-66 L0,-8"/><path d="M0,-8 L-30,58 M0,-8 L34,52"/></g>
<g transform="translate(560,318)"><circle cx="0" cy="-86" r="17" fill="#04101f"/>
<path d="M-17,-70 h34 l6,58 h-46z" fill="#0d6b38"/><rect x="-17" y="-70" width="34" height="8" fill="url(#gold)"/></g>
<g transform="translate(648,386)"><circle r="27" fill="#ffffff"/><polygon points="0,-11 10,-4 6,9 -6,9 -10,-4" fill="#07122e"/>
<path d="M0,-11 V-26 M10,-4 L24,-12 M6,9 L16,22 M-6,9 L-16,22 M-10,-4 L-25,-10" stroke="#07122e" stroke-width="3"/></g>
</svg>`;
return 'data:image/svg+xml;utf8,'+svg.replace(/"/g,"'").replace(/%/g,'%25').replace(/#/g,'%23').replace(/</g,'%3C').replace(/>/g,'%3E')})();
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

/* Unified identity: deep pitch green / gold / navy / white; generated stadium
   moment (art6) under contrast overlays on every personality surface. */
:root{--fc6:url("${art6}")}
.hd6{background:linear-gradient(160deg,rgba(10,28,68,.82),rgba(4,42,24,.9)),var(--fc6) center/cover no-repeat,#0a1c44;border:1px solid rgba(255,184,0,.5);border-radius:16px;padding:12px 14px;color:#fff;box-shadow:0 14px 34px #0008}
.pn6{background:linear-gradient(160deg,rgba(10,28,68,.91),rgba(4,42,24,.94)),var(--fc6) center/cover no-repeat,#0a1c44!important;border:1px solid rgba(123,228,149,.4);color:#fff}
.pn6 h4{color:#ffe9a8}
.tr6 span{color:#eaf2ff}
.tr6 .bar{background:linear-gradient(90deg,#07122e,#0a3a24);border:1px solid rgba(123,228,149,.4)}
.tr6 .bar i{background:linear-gradient(90deg,#19c37d,#7be495 55%,#ffb800)}
.tr6 button{background:linear-gradient(150deg,#128a4c,#07122e);border-color:rgba(255,184,0,.6);color:#ffe9a8}
.tr6 b{color:#ffe9a8}
.dlg6{background:linear-gradient(160deg,rgba(7,18,46,.92),rgba(4,42,24,.94)),var(--fc6) center/cover no-repeat,#07122e;border-color:rgba(255,184,0,.45);color:#fff}
.dlg6 .q{color:#c7d6f2}
.dlg6 .a{border-right-color:#ffb800}
.tag6{background:linear-gradient(135deg,#ffb800,#ffe9a8);color:#2a1a00;border-color:#fff3c4;font-weight:900}
.pers6card{background:linear-gradient(160deg,rgba(10,28,68,.9),rgba(4,42,24,.93)),var(--fc6) center/cover no-repeat,#0a1c44!important;border:1px solid rgba(255,184,0,.5);color:#fff}
.pers6card .mut{color:#c7d6f2}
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
 app.innerHTML=`<div class="hd6" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div style="font-size:20px;font-weight:900">شخصيتي</div><div><span class="tag6">${label()}</span>${mood()?`<span class="tag6">${mood()}</span>`:''}</div></div>
 <div class="pw6">
  <div class="pn nb pn6"><h4>السمات</h4>${T.map(t=>`<div class="tr6"><span>${t[1]}</span><div class="bar"><i style="width:${p[t[0]]}%"></i></div><b>${p[t[0]]}</b><button data-t="${t[0]}" data-d="-8">−</button><button data-t="${t[0]}" data-d="8">+</button></div>`).join('')}
   <div class="mut" style="font-size:12px;margin-top:8px">السمات بتتغير لوحدها مع نتايج المباريات وتصريحاتك، وتأثر على كلامك في المؤتمر الصحفي وغرفة التفاوض.</div></div>
  <div class="pn nb pn6"><h4>معاينة الكلام</h4><div class="dlg6"><div class="q">${q}</div>${ans.map(a=>`<div class="a">${a}</div>`).join('')}</div>
   <div class="mut" style="font-size:12px;margin-top:8px">الجمل دي بتتغير حسب أعلى سمة عندك.</div></div>
 </div>`;
 app.querySelectorAll('.tr6 button').forEach(b=>b.onclick=()=>{p[b.dataset.t]=Math.max(0,Math.min(100,p[b.dataset.t]+(+b.dataset.d)));try{if(typeof save==='function')save()}catch(e){}rPers()});
 if(window.topbar)topbar();
};
function hook(){
 if(!window.rProfile||window.rProfile.__h)return;
 const old=window.rProfile;
 const w=function(){old.apply(this,arguments);
  try{const c=document.createElement('div');c.className='card pers6card';c.style.cursor='pointer';
   c.innerHTML=`<h3>الشخصية</h3><div class="mut">${window.PERS.label()} — اضغط لتعديل السمات ومشاهدة تأثيرها على كلامك</div>`;
   c.onclick=()=>{S.tab='profile';rPers()};
   if(window.app&&app.appendChild)app.appendChild(c)}catch(e){}}
 w.__h=1;window.rProfile=w;
}
setTimeout(hook,300);setTimeout(hook,2000);
})();
