/* ui5: in-game phone hub. Original art, inline SVG, optional save fields (S.mh, S.inv) guarded. */
(function(){
const $=s=>document.querySelector(s);
/* Generated stadium moment (original, programmatic SVG: floodlit pitch, crowd lights,
   pitch lines, ball, gold trophy, celebrating player). No external/copyrighted images. */
const art5=(()=>{let s=987654;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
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
<g transform="translate(400,58)"><path d="M-30,-34 h60 v18 q0,34 -30,40 q-30,-6 -30,-40z" fill="url(#gold)"/>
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
const css=document.createElement('style');
css.textContent=`
.ph5{display:flex;gap:18px;justify-content:center;align-items:flex-start;max-width:900px;margin:0 auto;direction:rtl}
.phone5{width:340px;max-width:100%;border-radius:34px;padding:9px;background:#05070f;border:3px solid #2a3a6a;box-shadow:0 14px 40px #000a,inset 0 0 0 2px #0c1430;position:relative}
.scr5{border-radius:28px;overflow:hidden;min-height:0;background:linear-gradient(160deg,#16306a,#4a1f6e 60%,#a23b4e);padding:10px 14px 16px;position:relative}
.st5{display:flex;justify-content:space-between;font-size:12px;color:#fff;direction:ltr;margin-bottom:8px;opacity:.9}
.bal5{background:#ffffff1f;border:1px solid #ffffff30;border-radius:18px;padding:10px 12px;margin-bottom:12px;backdrop-filter:blur(4px)}
.bal5 small{color:#d7dfff;font-size:11px}.bal5 b{display:block;font-size:26px;color:#ffe066;direction:ltr;text-align:right}
.g5{display:grid;grid-template-columns:repeat(4,1fr);gap:9px 6px}
.t5{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11px;color:#fff;cursor:pointer;position:relative}
.t5 i{width:46px;height:46px;border-radius:13px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px #0006}
.t5 i svg{width:26px;height:26px;stroke:#fff;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.t5 em{position:absolute;top:-4px;right:2px;background:#ff3d71;color:#fff;font-style:normal;font-size:10px;border-radius:9px;padding:1px 6px}
.t5:active i{transform:scale(.93)}
.home5{display:block;margin:12px auto 0;width:110px;height:5px;border-radius:3px;background:#fff8;border:0;cursor:pointer}
.ap5{background:#0b1229;border-radius:22px;padding:12px;min-height:300px;max-height:calc(100vh - 230px);overflow:auto;color:#e8eeff}
.ap5 h4{margin:0 0 10px;font-size:16px}
.row5{font-size:13px;margin:8px 0;border-bottom:1px solid #1b2a55;padding-bottom:6px}
.side5{width:300px;display:flex;flex-direction:column;gap:12px}
.np5{background:#f3ead2;color:#1c1a14;border-radius:8px;padding:12px;font-family:serif}
.np5 .mh{text-align:center;border-bottom:3px double #1c1a14;padding-bottom:6px;margin-bottom:8px}
.np5 .mh b{font-size:28px;display:block;letter-spacing:1px}.np5 .mh small{font-size:11px}
.np5 .hd{font-size:20px;font-weight:900;line-height:1.35;margin:6px 0}
.np5 .sm{font-size:13px;font-weight:700;border-top:1px solid #1c1a1455;padding:7px 0}
.bt5{background:#ffd23f;color:#111;border:0;border-radius:12px;padding:9px 14px;font-weight:800;font-family:inherit;cursor:pointer;margin:4px}
.bt5:disabled{opacity:.4}
@media(max-width:760px){.ph5{flex-direction:column;align-items:center}.side5{width:340px}}

/* Unified identity: deep pitch green / gold / navy / white; generated stadium
   moment (art5) under contrast overlays on every phone surface. */
:root{--fc5:url("${art5}")}
.phone5{background:linear-gradient(160deg,#1b2f6b,#05070f 42%,#0a3a24);border-color:rgba(255,184,0,.65)}
.scr5{background:linear-gradient(180deg,rgba(5,22,44,.52),rgba(3,26,16,.86) 78%),var(--fc5) center/cover no-repeat,#07122e}
.bal5{background:linear-gradient(150deg,rgba(13,107,56,.72),rgba(7,18,46,.82)),var(--fc5) center/cover no-repeat;border-color:rgba(255,184,0,.6)}
.bal5 small{color:#eaf2ff}.bal5 b{color:#ffe9a8;text-shadow:0 2px 12px #000}
.t5{color:#fff;text-shadow:0 1px 6px #000}.t5 i{border:1px solid rgba(255,233,168,.55);box-shadow:0 5px 14px #0009,inset 0 1px 0 #ffffff55}
.t5 em{background:#ffb800;color:#2a1a00;font-weight:900;border:1px solid #fff3c4}
.home5{background:linear-gradient(90deg,#128a4c,#ffb800,#128a4c)}
.ap5{background:linear-gradient(180deg,rgba(5,22,44,.93),rgba(3,30,18,.95)),var(--fc5) center/cover no-repeat,#07122e;border:1px solid rgba(123,228,149,.35);color:#fff}
.ap5 h4{color:#ffe9a8;border-bottom:2px solid rgba(255,184,0,.55);padding-bottom:7px}
.row5{border-bottom-color:rgba(123,228,149,.3)}
.np5{background:radial-gradient(circle at 50% -8%,rgba(255,184,0,.4),transparent 55%),repeating-linear-gradient(90deg,rgba(13,107,56,.08) 0 42px,rgba(255,255,255,0) 42px 84px),linear-gradient(180deg,#fffbe8,#f3ead2);border:2px solid #ffb800;box-shadow:0 16px 38px #0009}
.np5 .mh{border-bottom-color:#06351f}.np5 .mh b{color:#06351f}.np5 .hd{color:#07122e}
.bt5{background:linear-gradient(135deg,#ff9d00,#ffb800 55%,#ffe9a8);color:#2a1a00;border:1px solid #fff3c4;box-shadow:0 6px 18px #0008}
`;
document.head.appendChild(css);
const ic={
mail:'<path d="M3 6h18v12H3z"/><path d="M3 7l9 7 9-7"/>',
chat:'<path d="M4 5h16v11H9l-5 4z"/>',
news:'<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
social:'<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.500-7 10-7 10z"/>',
inv:'<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
acc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2M16 12v4"/>',
agent:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>',
fix:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
coach:'<path d="M12 3l2.500 6 6.500.5-5 4.200 1.600 6.300L12 16.500 6.400 20l1.600-6.300-5-4.200L9.500 9z"/>',
shop:'<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V5h6v3"/>',
log:'<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>'};
const svg=k=>`<svg viewBox="0 0 24 24">${ic[k]}</svg>`;
const APPS=[['mail','الرسائل','#1d4e89'],['chat','الشات','#128a4c'],['news','الكورة اليوم','#8a6408'],['social','السوشيال','#0f766e'],['inv','الاستثمار','#0a7a42'],['acc','المحاسب','#1b2f6b'],['agent','الوكيل','#9a6a10'],['fix','المباريات','#14532d'],['coach','المدرب','#0d6b38'],['shop','المكتب','#0e5a6e'],['log','السجل','#243b6e']];
const fm=n=>Math.round(n||0).toLocaleString('en-US');
function mh(){if(!Array.isArray(S.mh))S.mh=[];const l=S.mh[S.mh.length-1];if(!l||l.m!==S.money||l.w!==S.week){S.mh.push({m:S.money||0,w:S.week||0});if(S.mh.length>24)S.mh.shift()}return S.mh}
function spark(a,w,h,col){if(a.length<2)a=[a[0]||{m:0},a[0]||{m:0}];const v=a.map(x=>x.m),mn=Math.min(...v),mx=Math.max(...v),r=(mx-mn)||1;const pts=v.map((y,i)=>`${(i/(v.length-1)*w).toFixed(1)},${(mx===mn?h/2:h-3-(y-mn)/r*(h-6)).toFixed(1)}`).join(' ');return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="direction:ltr;width:100%;height:${h}px;display:block"><polyline points="${pts}" fill="none" stroke="${col||'#7dffa8'}" stroke-width="2.500" stroke-linejoin="round"/></svg>`}
function unread(){try{return window.mailCount?mailCount():0}catch(e){return 0}}
function tbl(){try{return sorted()}catch(e){return []}}
function headlines(){
 const t=tbl(),me=myClub(),H=[],wk=S.week||0,pos=Math.max(0,t.findIndex(c=>c.id===me.id));
 const lead=t[0],sec=t[1],last=t[t.length-1];
 const pl=(lead&&lead.pl)||0;
 if(!lead||!pl){H.push({h:'انطلاق موسم جديد: '+me.name+' يستعد للجولة الأولى'});H.push({h:'الجماهير تنتظر بداية قوية'});H.push({h:'التوقعات تضع '+(t[0]?t[0].name:'الكبار')+' بين المرشحين للقب'})}
 else{const gap=sec?lead.pts-sec.pts:0;
  H.push({h:lead.name+(gap>0?' يتصدر الدوري بفارق '+gap+(gap===1?' نقطة':' نقاط'):' يتصدر بفارق الأهداف')});
  H.push({h:me.name+(pos===0?' في القمة، والجماهير تحلم باللقب':' في المركز '+(pos+1)+' برصيد '+me.pts+' نقطة')});
  if(last&&last.id!==me.id)H.push({h:last.name+' في القاع ويحتاج انتفاضة عاجلة'});
  const bestAtk=t.slice().sort((a,b)=>b.gf-a.gf)[0];if(bestAtk&&bestAtk.gf>0)H.push({h:'أقوى هجوم: '+bestAtk.name+' بـ '+bestAtk.gf+' هدف'});
  const bestDef=t.slice().sort((a,b)=>a.ga-b.ga)[0];if(bestDef&&bestDef.pl>0)H.push({h:'أفضل دفاع: '+bestDef.name+' استقبل '+bestDef.ga+' فقط'})}
 const st=S.st||{};
 if(st.goals>0)H.push({h:S.name+' سجل '+st.goals+(st.goals===1?' هدف':' أهداف')+' هذا الموسم'});else H.push({h:'الجماهير تنتظر هدف '+S.name+' الأول هذا الموسم'});
 const fx=(S.fixtures||[])[wk];if(fx&&S.clubs[fx.opp])H.push({h:'القادم: '+me.name+(fx.home?' يستضيف ':' يزور ')+S.clubs[fx.opp].name});
 H.push({h:'الجولة '+(wk+1)+' من 38: الدوري يشتعل'});
 return H}
function shell(inner,onBack){
 const d=new Date(),tm=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');
 return `<div class="phone5"><div class="scr5"><div class="st5"><span>${tm}</span><span>▮▮▮ 5G</span></div>${inner}</div>${onBack?'<button class="home5" id="h5"></button>':''}</div>`}
function appBody(k){
 const l=(S.log||[]).slice(-12).reverse();
 if(k==='mail'){
  const wk=S.week||0,g=(S.st&&S.st.goals)||0,fame=S.fame||0;
  const M=[
   {f:'وكيلك',s:'تجديد العقد',b:'الرصيد الحالي $'+fm(S.money)+'. لو مستواك كده، نقدر نطلب زيادة في الجلسة الجاية.'},
   {f:'النادي',s:'خطة الجولة '+(wk+1),b:'المدرب طالب ضغط عالي من أول دقيقة. لو سجلت النهارده فيه زيادة في المكافأة.'},
   {f:'المدرب',s:g>2?'شغل كويس':'محتاجين منك أكتر',b:g>2?('سجلت '+g+' أهداف، كمّل بنفس الروح.'):'التسديد قليل. جرب تسدد من بره المنطقة.'},
   {f:'الراعي',s:'ظهور إعلاني',b:fame>20?'الجمهور عارفك. عندنا عرض تصوير الأسبوع الجاي.':'لسه محتاجين ظهور أكتر قبل ما ندخل في إعلانات.'},
   {f:'إدارة الدوري',s:'جدول الجولة',b:'الجولة '+(wk+1)+' من 38. شوف مبارياتك في تبويب المباريات.'}
  ];
  return `<h4>الرسائل</h4>${M.map(m=>`<div class="row5"><b>${m.f}</b> — ${m.s}<div style="color:#c7d6f2;font-size:12px;margin-top:3px">${m.b}</div></div>`).join('')}`}
 if(k==='chat'){
  const g=(S.st&&S.st.goals)||0;
  const B=[['زميلك في الفريق','يلا بينا النهارده'],['انت',g>2?'أنا جاهز، هسجل':'محتاج كورة في نص الملعب'],['زميلك في الفريق','ابعتلي الباص على الجناح وأنا هجيبها'],['انت','ماشي، بس اضغط معايا في الدفاع']];
  return `<h4>الشات</h4>${B.map(([w,t])=>{const me=w==='انت';return `<div style="display:flex;justify-content:${me?'flex-start':'flex-end'};margin:7px 0"><div style="max-width:75%;background:${me?'linear-gradient(150deg,#128a4c,#06351f)':'linear-gradient(150deg,#1b2f6b,#07122e)'};border:1px solid rgba(255,184,0,.45);color:#fff;padding:7px 10px;border-radius:12px;font-size:13px">${t}<div style="font-size:10px;color:#cfe0ff;opacity:.7;margin-top:3px">${w}</div></div></div>`}).join('')}`}
 if(k==='social'){
  const g=(S.st&&S.st.goals)||0,fame=S.fame||0,likes=Math.round(120+fame*37+g*140);
  const P=[[myClub().name+' — الحساب الرسمي','تشكيلة الجولة جاهزة، وكلنا ورا اللاعيبة',likes],['جمهور',(g>0?'الولد ده موهبة حقيقية':'مستنين أول هدف ليه'),Math.round(likes*.6)],['صفحة الدوري','ترتيب الجولة اتغير. شوف الجدول',Math.round(likes*.35)]];
  return `<h4>السوشيال</h4><div class="row5">المتابعين: <b>${fm(likes)}</b></div>${P.map(([w,t,n])=>`<div class="row5"><b>${w}</b><div style="font-size:12px;color:#c7d6f2;margin:3px 0">${t}</div><span style="font-size:11px;color:#7dffa8">${fm(n)} إعجاب</span></div>`).join('')}`}
 if(k==='log')return `<h4>السجل</h4>${(S.log||[]).slice(-25).reverse().map(x=>`<div class="row5">${x}</div>`).join('')||'-'}`;
 if(k==='news'){const H=headlines();return `<div class="np5"><div class="mh"><b>الكورة اليوم</b><small>الجولة ${(S.week||0)+1} • موسم ${S.season||1}</small></div><div class="hd">${H[0].h}</div>${H.slice(1,7).map(x=>`<div class="sm">${x.h}</div>`).join('')}</div>`}
 if(k==='inv'){const h=mh(),inv=S.inv&&S.inv.amt>0?S.inv:null,val=inv?inv.amt*(1+.004*Math.max(0,(S.week||0)-inv.wk)):0;
  return `<h4>الاستثمار</h4><div class="row5">رصيدك: <b>$${fm(S.money)}</b></div><div style="margin:8px 0">${spark(h,290,80)}</div>
  <div class="row5">صندوق نمو: <b>$${fm(val)}</b> ${inv?`<small style="color:#7dffa8">(+0.4% كل أسبوع)</small>`:''}</div>
  <button class="bt5" id="iv1" ${S.money<1000?'disabled':''}>استثمر $1,000</button><button class="bt5" id="iv2" ${val<=0?'disabled':''}>اسحب الكل</button>`}
 if(k==='acc'){const wk=(S.wage||0)+(S.sp?S.sp.pay:0),left=Math.max(0,38-(S.week||0));
  return `<h4>المحاسب</h4><div class="row5">الراتب الأسبوعي: <b>$${fm(S.wage)}</b></div><div class="row5">الرعاية: <b>${S.sp?'$'+fm(S.sp.pay):'لا يوجد'}</b></div><div class="row5">دخل أسبوعي: <b>$${fm(wk)}</b></div><div class="row5">المتوقع حتى نهاية الموسم (${left} جولة): <b>$${fm(wk*left)}</b></div><div class="row5">الرصيد الحالي: <b>$${fm(S.money)}</b></div>`}
 if(k==='fix'){const f=(S.fixtures||[]).slice(S.week||0,(S.week||0)+6);return `<h4>المباريات القادمة</h4>${f.map((x,i)=>{const o=S.clubs[x.opp];return o?`<div class="row5">الجولة ${(S.week||0)+i+1}: ${x.home?'على أرضك ضد':'خارج الأرض ضد'} <b>${o.name}</b> <small>(تقييم ${o.str})</small></div>`:''}).join('')||'<div class="row5">لا مباريات</div>'}`}
 if(k==='agent')return `<h4>وكيل الأعمال</h4><div class="row5">المستوى ${S.agent||0}/3: عروض وراتب أفضل</div><button class="bt5" id="b2" ${(S.agent||0)>=3||S.money<4000*((S.agent||0)+1)?'disabled':''}>ترقية: $${fm(4000*((S.agent||0)+1))}</button>`;
 if(k==='coach')return `<h4>المدرب الخاص</h4><div class="row5">المستوى ${S.coach||0}/3: يضاعف تطور التدريب</div><button class="bt5" id="b1" ${(S.coach||0)>=3||S.money<3000*((S.coach||0)+1)?'disabled':''}>ترقية: $${fm(3000*((S.coach||0)+1))}</button>`;
 if(k==='shop')return `<h4>أخصائي تغذية وتعافي</h4><div class="row5">يعيد 40 طاقة ويشفي الإصابة</div><button class="bt5" id="b3" ${S.money<1500?'disabled':''}>شراء: $1,500</button>`;
 return ''}
function openApp(k){
 const body=appBody(k);
 app.innerHTML=`<div class="ph5">${shell(`<div class="ap5">${body}</div>`,true)}</div>`;
 $('#h5').onclick=()=>window.rPhone();
 const buy=(id,cost,fn)=>{const b=$(id);if(b)b.onclick=()=>{if(S.money<cost)return;S.money-=cost;fn();save();toast('تم ✔');openApp(k)}};
 buy('#b1',3000*((S.coach||0)+1),()=>S.coach=(S.coach||0)+1);buy('#b2',4000*((S.agent||0)+1),()=>S.agent=(S.agent||0)+1);buy('#b3',1500,()=>{S.energy=Math.min(100,(S.energy||0)+40);S.injury=0});
 buy('#iv1',1000,()=>{const inv=S.inv&&S.inv.amt>0?S.inv:null;if(inv){inv.amt=inv.amt*(1+.004*Math.max(0,(S.week||0)-inv.wk))+1000;inv.wk=S.week||0}else S.inv={amt:1000,wk:S.week||0}});
 const w=$('#iv2');if(w)w.onclick=()=>{const inv=S.inv;if(!inv||!(inv.amt>0))return;const v=Math.round(inv.amt*(1+.004*Math.max(0,(S.week||0)-inv.wk)));S.money+=v;S.inv=null;save();toast('تم سحب $'+fm(v));openApp(k)};
 if(window.topbar)topbar()}
window.rPhone=function(sub){
 if(!S)return;if(sub&&sub!==true)return openApp(sub);
 const h=mh(),n=unread();
 const home=`<div class="bal5"><small>رصيدك</small><b>$${fm(S.money)}</b><div>${spark(h,290,38,'#7dffa8')}</div></div>
 <div class="g5">${APPS.map(([k,nm,col])=>`<div class="t5" data-a="${k}"><i style="background:linear-gradient(150deg,${col},#07122e)">${svg(k)}</i>${nm}${k==='mail'&&n?`<em>${n}</em>`:''}</div>`).join('')}</div>`;
 const H=headlines();
 app.innerHTML=`<div class="ph5">${shell(home,false)}<div class="side5"><div class="np5"><div class="mh"><b>الكورة اليوم</b><small>الجولة ${(S.week||0)+1}</small></div><div class="hd" style="font-size:17px">${H[0].h}</div>${H.slice(1,3).map(x=>`<div class="sm">${x.h}</div>`).join('')}</div></div></div>`;
 app.querySelectorAll('.t5').forEach(a=>a.onclick=()=>openApp(a.dataset.a));
 if(window.topbar)topbar()};
})();
