/* ui5: in-game phone hub. Original art, inline SVG, optional save fields (S.mh, S.inv) guarded. */
(function(){
const $=s=>document.querySelector(s);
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
const APPS=[['mail','الرسائل','#2f6fb5'],['chat','الشات','#25a85a'],['news','الكورة اليوم','#b5502f'],['social','السوشيال','#7a44c8'],['inv','الاستثمار','#1f8a6a'],['acc','المحاسب','#6a7a1f'],['agent','الوكيل','#8a5a1a'],['fix','المباريات','#c0392b'],['coach','المدرب','#2f8a5a'],['shop','المكتب','#1a7a8a'],['log','السجل','#445a7a']];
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
   {f:'وكيلك',s:'تجديد العقد',b:'الرصيد الحالي '+fm(S.money)+' ج. لو مستواك كده، نقدر نطلب زيادة في الجلسة الجاية.'},
   {f:'النادي',s:'خطة الجولة '+(wk+1),b:'المدرب طالب ضغط عالي من أول دقيقة. لو سجلت النهارده فيه زيادة في المكافأة.'},
   {f:'المدرب',s:g>2?'شغل كويس':'محتاجين منك أكتر',b:g>2?('سجلت '+g+' أهداف، كمّل بنفس الروح.'):'التسديد قليل. جرب تسدد من بره المنطقة.'},
   {f:'الراعي',s:'ظهور إعلاني',b:fame>20?'الجمهور عارفك. عندنا عرض تصوير الأسبوع الجاي.':'لسه محتاجين ظهور أكتر قبل ما ندخل في إعلانات.'},
   {f:'إدارة الدوري',s:'جدول الجولة',b:'الجولة '+(wk+1)+' من 38. شوف مبارياتك في تبويب المباريات.'}
  ];
  return `<h4>الرسائل</h4>${M.map(m=>`<div class="row5"><b>${m.f}</b> — ${m.s}<div style="color:#9fb0d8;font-size:12px;margin-top:3px">${m.b}</div></div>`).join('')}`}
 if(k==='chat'){
  const g=(S.st&&S.st.goals)||0;
  const B=[['زميلك في الفريق','يلا بينا النهارده'],['انت',g>2?'أنا جاهز، هسجل':'محتاج كورة في نص الملعب'],['زميلك في الفريق','ابعتلي الباص على الجناح وأنا هجيبها'],['انت','ماشي، بس اضغط معايا في الدفاع']];
  return `<h4>الشات</h4>${B.map(([w,t])=>{const me=w==='انت';return `<div style="display:flex;justify-content:${me?'flex-start':'flex-end'};margin:7px 0"><div style="max-width:75%;background:${me?'#1f8a5a':'#182449'};color:#fff;padding:7px 10px;border-radius:12px;font-size:13px">${t}<div style="font-size:10px;color:#cfe0ff;opacity:.7;margin-top:3px">${w}</div></div></div>`}).join('')}`}
 if(k==='social'){
  const g=(S.st&&S.st.goals)||0,fame=S.fame||0,likes=Math.round(120+fame*37+g*140);
  const P=[[myClub().name+' — الحساب الرسمي','تشكيلة الجولة جاهزة، وكلنا ورا اللاعيبة',likes],['جمهور',(g>0?'الولد ده موهبة حقيقية':'مستنين أول هدف ليه'),Math.round(likes*.6)],['صفحة الدوري','ترتيب الجولة اتغير. شوف الجدول',Math.round(likes*.35)]];
  return `<h4>السوشيال</h4><div class="row5">المتابعين: <b>${fm(likes)}</b></div>${P.map(([w,t,n])=>`<div class="row5"><b>${w}</b><div style="font-size:12px;color:#9fb0d8;margin:3px 0">${t}</div><span style="font-size:11px;color:#7dffa8">${fm(n)} إعجاب</span></div>`).join('')}`}
 if(k==='log')return `<h4>السجل</h4>${(S.log||[]).slice(-25).reverse().map(x=>`<div class="row5">${x}</div>`).join('')||'-'}`;
 if(k==='news'){const H=headlines();return `<div class="np5"><div class="mh"><b>الكورة اليوم</b><small>الجولة ${(S.week||0)+1} • موسم ${S.season||1}</small></div><div class="hd">${H[0].h}</div>${H.slice(1,7).map(x=>`<div class="sm">${x.h}</div>`).join('')}</div>`}
 if(k==='inv'){const h=mh(),inv=S.inv&&S.inv.amt>0?S.inv:null,val=inv?inv.amt*(1+.004*Math.max(0,(S.week||0)-inv.wk)):0;
  return `<h4>الاستثمار</h4><div class="row5">رصيدك: <b>${fm(S.money)} ج</b></div><div style="margin:8px 0">${spark(h,290,80)}</div>
  <div class="row5">صندوق نمو: <b>${fm(val)} ج</b> ${inv?`<small style="color:#7dffa8">(+0.4% كل أسبوع)</small>`:''}</div>
  <button class="bt5" id="iv1" ${S.money<1000?'disabled':''}>استثمر 1,000 ج</button><button class="bt5" id="iv2" ${val<=0?'disabled':''}>اسحب الكل</button>`}
 if(k==='acc'){const wk=(S.wage||0)+(S.sp?S.sp.pay:0),left=Math.max(0,38-(S.week||0));
  return `<h4>المحاسب</h4><div class="row5">الراتب الأسبوعي: <b>${fm(S.wage)} ج</b></div><div class="row5">الرعاية: <b>${S.sp?fm(S.sp.pay)+' ج':'لا يوجد'}</b></div><div class="row5">دخل أسبوعي: <b>${fm(wk)} ج</b></div><div class="row5">المتوقع حتى نهاية الموسم (${left} جولة): <b>${fm(wk*left)} ج</b></div><div class="row5">الرصيد الحالي: <b>${fm(S.money)} ج</b></div>`}
 if(k==='fix'){const f=(S.fixtures||[]).slice(S.week||0,(S.week||0)+6);return `<h4>المباريات القادمة</h4>${f.map((x,i)=>{const o=S.clubs[x.opp];return o?`<div class="row5">الجولة ${(S.week||0)+i+1}: ${x.home?'على أرضك ضد':'خارج الأرض ضد'} <b>${o.name}</b> <small>(تقييم ${o.str})</small></div>`:''}).join('')||'<div class="row5">لا مباريات</div>'}`}
 if(k==='agent')return `<h4>وكيل الأعمال</h4><div class="row5">المستوى ${S.agent||0}/3: عروض وراتب أفضل</div><button class="bt5" id="b2" ${(S.agent||0)>=3||S.money<4000*((S.agent||0)+1)?'disabled':''}>ترقية: ${fm(4000*((S.agent||0)+1))} ج</button>`;
 if(k==='coach')return `<h4>المدرب الخاص</h4><div class="row5">المستوى ${S.coach||0}/3: يضاعف تطور التدريب</div><button class="bt5" id="b1" ${(S.coach||0)>=3||S.money<3000*((S.coach||0)+1)?'disabled':''}>ترقية: ${fm(3000*((S.coach||0)+1))} ج</button>`;
 if(k==='shop')return `<h4>أخصائي تغذية وتعافي</h4><div class="row5">يعيد 40 طاقة ويشفي الإصابة</div><button class="bt5" id="b3" ${S.money<1500?'disabled':''}>شراء: 1,500 ج</button>`;
 return ''}
function openApp(k){
 const body=appBody(k);
 app.innerHTML=`<div class="ph5">${shell(`<div class="ap5">${body}</div>`,true)}</div>`;
 $('#h5').onclick=()=>window.rPhone();
 const buy=(id,cost,fn)=>{const b=$(id);if(b)b.onclick=()=>{if(S.money<cost)return;S.money-=cost;fn();save();toast('تم ✔');openApp(k)}};
 buy('#b1',3000*((S.coach||0)+1),()=>S.coach=(S.coach||0)+1);buy('#b2',4000*((S.agent||0)+1),()=>S.agent=(S.agent||0)+1);buy('#b3',1500,()=>{S.energy=Math.min(100,(S.energy||0)+40);S.injury=0});
 buy('#iv1',1000,()=>{const inv=S.inv&&S.inv.amt>0?S.inv:null;if(inv){inv.amt=inv.amt*(1+.004*Math.max(0,(S.week||0)-inv.wk))+1000;inv.wk=S.week||0}else S.inv={amt:1000,wk:S.week||0}});
 const w=$('#iv2');if(w)w.onclick=()=>{const inv=S.inv;if(!inv||!(inv.amt>0))return;const v=Math.round(inv.amt*(1+.004*Math.max(0,(S.week||0)-inv.wk)));S.money+=v;S.inv=null;save();toast('تم سحب '+fm(v)+' ج');openApp(k)};
 if(window.topbar)topbar()}
window.rPhone=function(sub){
 if(!S)return;if(sub&&sub!==true)return openApp(sub);
 const h=mh(),n=unread();
 const home=`<div class="bal5"><small>رصيدك</small><b>$${fm(S.money)}</b><div>${spark(h,290,38,'#7dffa8')}</div></div>
 <div class="g5">${APPS.map(([k,nm,col])=>`<div class="t5" data-a="${k}"><i style="background:${col}">${svg(k)}</i>${nm}${k==='mail'&&n?`<em>${n}</em>`:''}</div>`).join('')}</div>`;
 const H=headlines();
 app.innerHTML=`<div class="ph5">${shell(home,false)}<div class="side5"><div class="np5"><div class="mh"><b>الكورة اليوم</b><small>الجولة ${(S.week||0)+1}</small></div><div class="hd" style="font-size:17px">${H[0].h}</div>${H.slice(1,3).map(x=>`<div class="sm">${x.h}</div>`).join('')}</div></div></div>`;
 app.querySelectorAll('.t5').forEach(a=>a.onclick=()=>openApp(a.dataset.a));
 if(window.topbar)topbar()};
})();
