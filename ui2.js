/* ui2: landscape career shell (top nav, dashboard, player tab, match prep). Original design, no real clubs/players. */
(function(){
const MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const NAV=[['hub','الرئيسية'],['profile','لاعبي'],['table','البطولات'],['phone','الموبايل'],['history','مسيرتي']];
const css=document.createElement('style');
css.textContent=`
#gearH{display:none!important}
.nav{visibility:hidden!important;pointer-events:none!important}
#app.c2{max-width:none;padding:62px 14px 80px}
#tn{position:fixed;top:0;left:0;right:0;z-index:8;height:54px;display:none;align-items:center;gap:10px;padding:0 14px;background:linear-gradient(90deg,#071633f2,#0b2a4af2 55%,#0e5c36e8);border-bottom:2px solid #ffd23f;backdrop-filter:blur(10px)}
#tn .lk{display:flex;gap:2px;margin:0 auto}
#tn .lk button{background:none;border:0;border-bottom:3px solid transparent;color:#aab6d8;font-weight:700;font-size:15px;font-family:inherit;padding:14px 14px 11px;cursor:pointer;position:relative}
#tn .lk button.on{color:#fff;border-color:#ffd23f}
#tn .lk b{position:absolute;top:6px;left:4px;background:#ffd23f;color:#071633;font-size:10px;border-radius:9px;padding:0 5px}
#tn .cl{display:flex;align-items:center;gap:8px;min-width:150px}#tn .cl small{display:block;color:#8d9bc4;font-size:11px}
#tn .mn{color:#ffd23f;font-weight:800;font-size:14px}
#tn .ib{background:linear-gradient(145deg,#12315e,#0e5c36);border:1px solid #243468;color:#fff;border-radius:9px;width:36px;height:36px;font-size:17px}
.fxs{display:flex;gap:8px;overflow-x:auto;padding:2px 0 10px;margin:0 -2px}
.fxc{flex:1 0 108px;background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border:1px solid #1c2a52;border-radius:10px;padding:4px 6px 5px;text-align:center;position:relative;min-width:100px}
.fxc.cur{border-color:#ffd23f;box-shadow:0 0 0 1px #ffd23f55 inset}.fxc.done{opacity:.55}
.fxc i{display:inline-block;font-style:normal;font-size:10px;font-weight:800;background:#ffd23f;color:#0a1200;border-radius:3px;padding:0 6px}
.fxc b{display:block;font-size:12px;margin:2px 0 0}.fxc s{text-decoration:none;display:block;font-size:11px;color:#8d9bc4}
.dg{display:grid;grid-template-columns:1.05fr 1.15fr 1fr;gap:12px;align-items:start}
.pn{background:radial-gradient(420px 180px at 85% -40px,rgba(255,210,63,.16),transparent 65%),linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border:1px solid #1c2a52;border-radius:14px;padding:12px;position:relative;overflow:hidden}
.pn h4{margin:0 0 8px;font-size:13px;color:#ffd23f;text-align:center}
.pn.nb:before{display:none}
.mt{background:linear-gradient(160deg,#143a2a,#0a1a22)!important;text-align:center}
.mt .vs{display:flex;align-items:center;justify-content:space-around;margin:14px 0 6px;gap:6px}
.mt .vs b{font-size:22px;color:#6d7aa6}.mt .tm{flex:1}.mt .tm div:nth-child(2){font-weight:900;font-size:17px;margin-top:6px}.mt .tm small{color:#8d9bc4}
.go{position:fixed;bottom:12px;left:12px;z-index:7;background:linear-gradient(135deg,#ffe98a,#1b8244);color:#0a1200;border:0;font-weight:900;font-size:17px;font-family:inherit;padding:14px 26px 14px 40px;clip-path:polygon(0 0,100% 0,calc(100% - 16px) 100%,0 100%);cursor:pointer;display:flex;gap:14px;align-items:center;box-shadow:0 8px 24px #000a}
.go small{font-weight:600;font-size:12px;opacity:.75}
.go[disabled]{opacity:.5}
.lt{width:100%;border-collapse:collapse;font-size:12px}.lt td{padding:3px 4px;border-bottom:1px solid #16224a;text-align:center}.lt td:nth-child(2){text-align:right}
.lt tr.me td{background:#ffd23f;color:#0a1200;font-weight:800}
.lt tr.pro td:first-child{box-shadow:inset 3px 0 #35d06a}
.pc{border-radius:16px;background:linear-gradient(180deg,rgba(7,22,51,.25),rgba(7,22,51,.78) 62%),var(--fc-player);background-size:cover;background-position:center;border:2px solid #ffd23f;padding:10px;text-align:center;position:relative}
.pc .ov{position:absolute;top:8px;left:8px;background:#ffd23f;color:#2a1a00;border-radius:6px 6px 14px 14px;padding:3px 10px 6px;font-weight:900;font-size:26px;line-height:1}.pc .ov small{display:block;font-size:10px}
.pc .kit{margin:2px auto;width:64px;height:82px}
.pc .pm{display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:center;margin:6px 0}.pc .sx{display:flex;flex-direction:column;gap:5px}.pc .sx div{background:linear-gradient(145deg,rgba(7,22,51,.78),rgba(14,92,54,.72));border-radius:7px;padding:4px 0;font-size:10px;color:#cdd6f4}.pc .sx b{display:block;color:#fff;font-size:15px}
.pc .st{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:8px}
.pc .st div{background:linear-gradient(145deg,rgba(7,22,51,.78),rgba(14,92,54,.72));border-radius:7px;padding:4px 0;font-size:10px;color:#cdd6f4}.pc .st b{display:block;color:#fff;font-size:15px}
.ob{display:flex;justify-content:space-between;font-size:12px;margin:5px 0}
.ob+.pr{height:4px;background:linear-gradient(90deg,#0b1e3f,#12315e);border-radius:3px;margin-bottom:6px;overflow:hidden}.pr i{display:block;height:100%;background:#35d06a}
.nw div{font-size:12px;margin:7px 0;color:#d6defa}.nw b{color:#ffd23f}
.pl{display:grid;grid-template-columns:2.2fr 1fr;gap:14px}
.ar{display:grid;grid-template-columns:62px 1fr 30px 76px 76px;gap:8px;align-items:center;margin:9px 0;font-size:14px}
.ar .bb{height:7px;background:linear-gradient(90deg,#0b1e3f,#12315e);border-radius:4px;overflow:hidden}.ar .bb i{display:block;height:100%;background:#ffd23f}
.sb{border:0;border-radius:5px;padding:7px 4px;font-weight:700;font-size:12px;font-family:inherit;cursor:pointer;background:linear-gradient(145deg,#1b8244,#0e5c36);color:#ffe98a}
.sb.t{background:linear-gradient(145deg,#12315e,#0b3d27);color:#cdd6f4}.sb[disabled]{opacity:.35}
.mv{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.mv span{padding:7px 10px;border-radius:6px;background:linear-gradient(145deg,#12315e,#0b3d27);font-size:12px}.mv span.on{background:#ffd23f;color:#0a1200;font-weight:800}
.cs{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.cs div{background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border:1px solid #1c2a52;border-radius:12px;padding:12px;text-align:center}.cs b{display:block;font-size:26px;margin-top:4px}
.pp{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.app{background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border:1px solid #1c2a52;border-radius:14px;height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;cursor:pointer;position:relative;font-weight:800}
.app .ic{width:62px;height:62px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:30px}
.app em{position:absolute;top:10px;right:12px;background:#ffd23f;color:#071633;font-style:normal;font-size:11px;border-radius:10px;padding:1px 7px}
.mp{max-width:860px;margin:0 auto}
.mp .tp{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
.mp .tpn{font-size:20px;font-weight:900}
.mp .big2{display:flex;align-items:center;justify-content:space-around;background:linear-gradient(180deg,rgba(7,22,51,.35),rgba(7,22,51,.82)),var(--fc-ball);background-size:cover;background-position:center 62%;border:1px solid #1c2a52;border-radius:16px;padding:18px;margin-bottom:12px}
.mp .big2 .tm{text-align:center;font-weight:900;font-size:20px}.mp .big2 .tm small{display:block;color:#8d9bc4;font-weight:500;font-size:13px;margin-top:4px}
.mp .big2 b{color:#6d7aa6;font-size:26px}
.mp .ctl{display:flex;gap:14px;flex-wrap:wrap;align-items:center;background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border:1px solid #1c2a52;border-radius:14px;padding:10px 14px;margin-bottom:12px}
.mp .ctl .gp{display:flex;gap:6px;align-items:center}.mp .ctl .gp>span{color:#8d9bc4;font-size:13px;margin-left:4px}
.ch{border:0;border-radius:999px;padding:8px 16px;font-weight:700;font-size:14px;font-family:inherit;background:linear-gradient(145deg,#12315e,#0b3d27);color:#cdd6f4;cursor:pointer}.ch.on{background:#ffd23f;color:#0a1200}
.mp .c3{display:grid;grid-template-columns:1.1fr 1fr;gap:12px;margin-bottom:16px}
.mp .play{display:block;margin:14px auto 0;min-width:220px;padding:16px 30px;border:0;font-weight:900;font-size:20px;font-family:inherit;background:linear-gradient(135deg,#ffe98a,#1b8244);color:#0a1200;clip-path:polygon(14px 0,100% 0,calc(100% - 14px) 100%,0 100%);cursor:pointer}
.mp .play[disabled]{opacity:.4}
.mp .tr{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
@media(max-width:760px){.dg,.pl,.mp .c3{grid-template-columns:1fr}.pp{grid-template-columns:repeat(2,1fr)}#tn .cl{display:none}}
`;
document.head.appendChild(css);

const tn=document.createElement('div');tn.id='tn';
document.body.appendChild(tn);
function topbar(){
 if(!S){tn.innerHTML='';tn.style.display='none';return}const c=myClub();
 tn.innerHTML=`<button class="ib" id="tmenu">☰</button><button class="ib" id="tset">⚙</button><span class="mn">$${(S.money||0).toLocaleString('en-US')}</span><div class="lk">${NAV.map(([k,n])=>`<button data-t="${k}" class="${S.tab===k?'on':''}">${n}${k==='phone'&&mailCount()?`<b>${mailCount()}</b>`:''}</button>`).join('')}</div><div class="cl">${clubBadge(c,36)}<div><b>${c.name}</b><small>${TIERS[c.tier]} • الموسم ${S.season} • ${S.age} سنة</small></div></div>`;
 tn.querySelectorAll('.lk button').forEach(b=>b.onclick=()=>setTab(b.dataset.t));
 tn.querySelector('#tmenu').onclick=()=>goHome();
 tn.querySelector('#tset').onclick=()=>{if(window.openSettings)openSettings()};
}
window.topbar=topbar;
/* v16: menu screens must hide this fixed panel explicitly — visibility was
   derived only from #nav style mutations, so returning home when #nav was
   already hidden left the panel covering the top menu cards. */
window.hideTopbar=function(){tn.style.display='none';app.classList.remove('c2')};
function mailCount(){return (S.press!=null&&PRESS[S.press]?1:0)+((S.obj||[]).length?0:0)+(S.spo?1:0)}
const nav=$('#nav');
new MutationObserver(()=>{tn.style.display=(nav.style.display==='none'||!S)?'none':'flex';app.classList.toggle('c2',tn.style.display==='flex')}).observe(nav,{attributes:true,attributeFilter:['style']});

function dateOf(w){const d=new Date(S.year,7,15+7*w);return d.getDate()+' '+MON[d.getMonth()]}
function kitSvg(col){return `<svg viewBox="0 0 92 118" class="kit"><circle cx="46" cy="22" r="14" fill="#e0ac84"/><path d="M26 44 Q46 36 66 44 L82 58 L72 70 L66 62 L66 108 L26 108 L26 62 L20 70 L10 58Z" fill="${col}"/><rect x="26" y="108" width="40" height="10" fill="#fff"/><text x="46" y="82" text-anchor="middle" font-size="26" font-weight="900" fill="#fff">7</text></svg>`}

function playerCard(){const c=myClub();const T=[['مباريات',S.career.apps+S.st.apps],['أهداف',S.career.goals+S.st.goals],['صناعة',S.career.ast+S.st.ast],['بطولات',S.trophies.length],['جوائز',S.awards.length],['شهرة',S.fame]];const bx=a=>`<div class="sx">${a.map(([n,v])=>`<div><b>${v}</b>${n}</div>`).join('')}</div>`;
 return `<div class="pc"><div class="ov">${me()}<small>${S.pos}</small></div><div style="font-weight:900;font-size:17px;margin-top:2px">كن أسطورة</div><div style="font-size:10px;color:#d9f2e2">${POS[S.pos].n} • ${natHTML(S.nat)}</div>
 <div class="pm">${bx(T.slice(0,3))}${kitSvg(c.kit)}${bx(T.slice(3))}</div>
 <div style="font-weight:900;font-size:17px">${S.name}</div><div style="font-size:11px;color:#d9f2e2">${c.name} • ${S.age} سنة</div></div>
 <div style="margin-top:8px">${[['اللياقة',S.energy,'#ffd23f'],['المعنويات',S.morale,'#35d06a'],['الفورمة',S.form,'#ffd23f']].map(([n,v,c2])=>`<div class="ob"><span>${n}</span><b>${Math.round(v)}</b></div><div class="pr"><i style="width:${v}%;background:${c2}"></i></div>`).join('')}</div>`}

function fxStrip(){const fx=S.fixtures||[],a=Math.max(0,Math.min((S.week||0)-1,fx.length-8));
 return `<div class="fxs">${fx.slice(a,a+8).map((f,i)=>{const w=a+i,o=(f&&S.clubs[f.opp])||{name:'—'},done=w<S.week,sc=done&&f.score?f.score[0]+' - '+f.score[1]:'';return `<div class="fxc ${w===S.week?'cur':''} ${done?'done':''}"><i>${w===S.week?'التالية':done?'انتهت':'دوري'}</i><b>${o.name||'—'}</b><s>${sc||dateOf(w)+' '+(f.home?'• على أرضك':'• خارج')}</s></div>`}).join('')}</div>`} /* v17: نتيجة الملعوبة بس، الجاية ما تتكشفش */

function miniTable(){const t=sorted(),me2=t.findIndex(x=>x.id===S.club),a=Math.max(0,Math.min(me2-3,t.length-8));
 return `<div class="pn nb"><h4>${TIERS[myClub().tier]} • المركز ${me2+1}</h4><table class="lt">${t.slice(a,a+8).map((c,i)=>`<tr class="${c.id===S.club?'me':''}"><td>${a+i+1}</td><td>${clubBadge(c,16)+' '+c.name}</td><td>${c.pl}</td><td>${c.pts}</td></tr>`).join('')}</table></div>`}

function newsList(){const l=S.log.slice(-6).reverse();const items=l.length?l:['أهلاً بك في '+myClub().name];
 return items.map((t,i)=>`<div><b>${i?'النادي':'المدرب'}:</b> ${String(t).replace(/^\[\d+\]\s*/,'')}</div>`).join('')}

function objectives(){return (S.obj||[]).map(o=>{const p=objProg(o),max=o.k==='top'?1:o.v,pc=o.k==='top'?(objOk(o)?100:Math.max(0,100-(p-o.v)*12)):Math.min(100,p/max*100);return `<div class="ob"><span>${objOk(o)?'✅ ':''}${o.t}</span><b>${o.k==='top'?'#'+p:p+'/'+o.v}</b></div><div class="pr"><i style="width:${pc}%"></i></div>`}).join('')}

window.rHub=function(){
 const c=myClub(),fx=(S.fixtures||[])[S.week],opp=fx&&(S.clubs[fx.opp]||{name:'—',str:0}),inj=S.injury>0;
 let pr='';
 if(S.press!=null&&PRESS[S.press]){const P=PRESS[S.press];pr=`<div class="pn nb" style="border-color:#ffd23f;margin-bottom:12px"><h4 style="color:#ffd23f">🎙️ مؤتمر صحفي</h4><div style="font-size:13px;margin-bottom:8px">${P.q}</div>${P.a.map((a,i)=>`<button class="ch" style="display:block;width:100%;margin:5px 0;text-align:right" data-pr="${i}">${a[0]}</button>`).join('')}</div>`}
 let sp='';if(!S.sp&&S.fame>=6){S.spo=S.spo||[{n:'سبونسر أحذية',pay:300+S.fame*20,fm:1},{n:'سبونسر مشروبات',pay:500+S.fame*25,fm:0}];sp=`<div class="pn nb" style="margin-top:12px"><h4>💼 عروض رعاية</h4>${S.spo.map((o,i)=>`<button class="ch" style="display:block;width:100%;margin:5px 0" data-sp="${i}">${o.n}: +${fmtMoney(o.pay)} أسبوعياً</button>`).join('')}</div>`}
 else if(S.sp)sp=`<div class="pn nb" style="margin-top:12px"><h4>💼 الرعاية</h4><div style="text-align:center;font-size:13px">${S.sp.n}: <b>+${fmtMoney(S.sp.pay)}</b> أسبوعياً</div></div>`;
 const mid=fx?`<div class="pn mt nb"><div style="font-size:12px;color:#9fe3c0">${dateOf(S.week)} ${S.year} • ${TIERS[c.tier]} • الجولة ${S.week+1}/${S.fixtures.length} • ${fx.home?'على أرضك':'خارج الأرض'}</div>
 <div class="vs">${(fx.home?[c,opp]:[opp,c]).map((t,i)=>`${i?'<b>VS</b>':''}<div class="tm">${clubBadge(t,64)}<div>${t.name}</div><small>قوة ${t.str}</small></div>`).join('')}</div>
 <div style="font-size:12px;color:#9fe3c0;margin-top:10px">${inj?'🤕 مصاب — '+S.injury+' أسابيع':'لياقتك '+Math.round(S.energy)+'%'}</div></div>`:`<div class="pn mt nb"><h4>انتهى الموسم</h4><button class="ch on" id="endS">ملخص الموسم ▶</button></div>`;
 app.innerHTML=`${fxStrip()}<div class="dg"><div>${miniTable()}${S.lastMatch?`<div class="pn nb" style="margin-top:12px"><h4>آخر مباراة</h4><div style="font-size:12px;text-align:center">${S.lastMatch}</div></div>`:''}</div>
 <div>${pr}<div class="pn nb"><h4>أهداف الموسم من المدرب</h4>${objectives()||'<div class="mut" style="text-align:center">-</div>'}</div><div style="height:12px"></div>${tipPanel()}<div style="height:12px"></div>${mid}<div style="height:12px"></div><div class="pn nb nw"><h4>آخر الأخبار • القيمة السوقية ${fmtVal()}</h4>${newsList()}</div></div>
 <div>${playerCard()}${sp}</div></div>
 <button class="go" id="cont" ${fx?'':'style="display:none"'}>${inj?'تخطي الأسبوع':'كمّل'}<small>${fx?(fx.home?c.name+' ضد '+opp.name:opp.name+' ضد '+c.name):''}</small></button>`;
 bindExtra();
 if($('#endS'))$('#endS').onclick=endSeason;
 if($('#cont'))$('#cont').onclick=()=>{if(inj){weekPass(true);render()}else prep()};
 topbar();
};
function fmtVal(){const v=Math.round(Math.pow(me()/10,4)*0.6+S.fame*40);return '$'+(v>=1000?Math.round(v/1000)+'K':v)}

window.rProfile=function(){
 const sp=S.skp||0;
 const rows=ATTRS.map(([k,n])=>`<div class="ar"><span>${n}</span><div class="bb"><i style="width:${S.a[k]}%;background:${S.a[k]>=80?'linear-gradient(90deg,#ffd23f,#ff9d2e)':S.a[k]>=65?'linear-gradient(90deg,#35d06a,#ffd23f)':S.a[k]>=50?'linear-gradient(90deg,#35d06a,#7fd4a8)':'linear-gradient(90deg,#ff5d6c,#ff9d2e)'}"></i></div><b style="color:${S.a[k]>=80?'#ffd23f':S.a[k]>=65?'#ffd23f':S.a[k]>=50?'#7fd4a8':'#ff8a96'}">${Math.round(S.a[k])}</b><button class="sb" data-up="${k}" ${sp>0&&S.a[k]<99?'':'disabled'}>تطوير ⭐1</button><button class="sb t" data-tr="${k}" ${S.trained||S.injury>0?'disabled':''}>تمرين</button></div>`).join('');
 const mvs=[['ستيب أوفر',0],['روليت',0],['سحب الكورة',1],['ستيب أوفر مزدوج',2],['إلاستيكو',4],['سحب وولف',5],['لفة كرويف',7],['رينبو فليك',9]];
 app.innerHTML=`<div class="pl"><div><div class="pn nb" style="margin-bottom:12px"><h4 style="text-align:right;font-size:18px;color:#fff">لاعبي</h4><div style="font-size:13px;color:#aab6d8">كل مباراة تعطيك نقاط مهارة (+1 للمشاركة، +1 للهدف، +1 للفوز). استخدمها لتطوير مهارة بعينها، أو تدرّب مرة واحدة في الأسبوع. <b style="color:#ffd23f">نقاط المهارة: ${sp}</b></div></div>
 <div class="pn nb"><div class="hint2">🎯 أضعف مهارة عندك: <b>${ATTRS.reduce((m,a)=>S.a[a[0]]<S.a[m[0]]?a:m,ATTRS[0])[1]}</b> — درّبها الأسبوع ده أو طوّرها بنقطة مهارة. الألوان: <span style="color:#ffd23f">ذهبي 80+</span> • <span style="color:#ffd23f">أخضر 65+</span> • <span style="color:#7fd4a8">أخضر فاتح 50+</span></div>${rows}<div class="ar" style="grid-template-columns:62px 1fr 30px 160px"><span>⚡ قوى</span><div></div><span></span><span style="font-size:11px;color:#8d9bc4">تُفتح من الأسفل</span></div>
 <div style="font-size:13px;font-weight:800;margin-top:10px">⚡ القوى الخارقة</div>${[['ss',2],['tb',2],['mg',3]].map(([k,c])=>{const has=(S.pws||[]).includes(k);return `<div class="ar" style="grid-template-columns:1fr 100px"><b>${PWN[k][0]} ${PWN[k][1]}</b>${has?'<span style="color:#ffd23f">مفعّلة ✅</span>':`<button class="sb" data-pw="${k}" ${sp>=c?'':'disabled'}>فتح ⭐${c}</button>`}</div>`}).join('')}
 <div class="mv">${mvs.map(([n,l])=>`<span class="${me()>=l*6+40?'on':''}">${me()>=l*6+40?'✓ ':'🔒 '}${n}</span>`).join('')}</div></div></div>
 <div>${playerCard()}<div style="height:10px"></div><button class="ch" id="av1" style="width:100%">🧍 مجسم لاعبي</button><button class="ch" id="rs" style="width:100%;margin-top:8px;background:linear-gradient(145deg,#5a1023,#2a0712)">حذف المسيرة</button></div></div>`;
 app.querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>train(b.dataset.tr));
 app.querySelectorAll('[data-pw]').forEach(b=>b.onclick=()=>{const k=b.dataset.pw,c={ss:2,tb:2,mg:3}[k];if((S.skp||0)<c||(S.pws||[]).includes(k))return;S.skp-=c;S.pws=[...(S.pws||[]),k];save();vib(40);toast('تم فتح '+PWN[k][1]);rProfile()});
 app.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{if((S.skp||0)<=0)return;const k=b.dataset.up;S.skp--;S.a[k]=Math.min(99,Math.round((S.a[k]+1)*10)/10);save();vib(30);toast('+1 '+ATTRS.find(a=>a[0]===k)[1]);rProfile()});
 $('#av1').onclick=()=>{$('#nav').style.display='none';avatarScreen()};
 $('#rs').onclick=()=>{if(confirm('متأكد؟ سيتم حذف كل شيء')){localStorage.removeItem(KEY);S=null;render()}};
 topbar();
};
const _train=window.train;

window.rTable=function(){
 const t=sorted();
 app.innerHTML=`<div class="pl" style="grid-template-columns:1.6fr 1fr"><div class="pn nb"><h4 style="text-align:right;font-size:17px;color:#fff">${TIERS[myClub().tier]} — الموسم ${S.season}</h4><table class="lt" style="font-size:14px"><tr style="color:#8d9bc4"><td>#</td><td>النادي</td><td>لعب</td><td>له</td><td>عليه</td><td>+/-</td><td>نقاط</td></tr>${t.map((c,i)=>`<tr class="${c.id===S.club?'me':''} ${i===0?'pro':i===t.length-1?'rel':''}"><td>${i+1}</td><td>${clubBadge(c,17)+' '+c.name}</td><td>${c.pl}</td><td>${c.gf}</td><td>${c.ga}</td><td>${c.gf-c.ga}</td><td><b>${c.pts}</b></td></tr>`).join('')}</table><div class="mut" style="margin-top:8px;font-size:12px"><span style="color:#35d06a">▎</span> الأول يصعد/يتوّج • <span style="color:#ff5d6c">▎</span> الأخير يهبط (باستثناء الدرجة الأدنى) • <span style="color:#ffd23f">■</span> فريقك</div></div>
 <div>${fxStrip().replace('class="fxs"','class="fxs" style="flex-direction:column;overflow:visible"')}</div></div>`;topbar()};

window.rHistory=function(){
 const row=(a,b)=>`<div class="pn nb" style="text-align:center">${a}<b style="display:block;font-size:26px;margin-top:4px">${b}</b></div>`;
 const hi=S.hist||[];
 const steps=TIERS.slice().reverse().concat(['دوري أقوى','دوري أوروبي كبير','نادي عملاق','قمة العالم']);
 const cur=2-myClub().tier;
 app.innerHTML=`<div style="display:flex;gap:10px;justify-content:space-between;align-items:center;margin-bottom:12px"><div style="font-size:20px;font-weight:900">مسيرتي</div><div class="mut" style="font-size:13px">${S.name} • ${S.age} سنة • ${S.nat}</div></div>
 <div class="pn nb" style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;direction:ltr">${steps.slice().reverse().map((n,i)=>{const idx=steps.length-1-i,on=idx===cur;return `<div style="text-align:center;flex:1;font-size:11px;color:${on?'#ffd23f':'#8d9bc4'}"><div style="width:22px;height:22px;border-radius:50%;margin:0 auto 5px;background:${on?'linear-gradient(135deg,#ffe98a,#ffd23f)':idx<cur?'linear-gradient(135deg,#35d06a,#0e5c36)':'linear-gradient(135deg,#12315e,#071633)'}"></div>${n}</div>`}).join('')}</div></div>
 <div class="pl" style="grid-template-columns:1.6fr 1fr"><div><div class="pn nb"><h4 style="text-align:right">📅 المواسم</h4>${hi.length?`<table class="lt" style="font-size:13px"><tr style="color:#8d9bc4"><td>عمر</td><td>النادي</td><td>مباريات</td><td>أهداف</td><td>صناعة</td><td>تقييم</td></tr>${hi.map(h=>`<tr><td>${h.age}</td><td>${h.club}</td><td>${h.apps}</td><td>${h.g}</td><td>${h.a}</td><td>${h.r}</td></tr>`).join('')}</table>`:'<div class="mut">لم يكتمل أي موسم بعد</div>'}</div>
 <div class="pn nb" style="margin-top:12px"><h4 style="text-align:right">🏆 البطولات والجوائز</h4>${[...S.trophies,...S.awards].map(t=>`<div style="font-size:13px;margin:5px 0">${t}</div>`).join('')||'<div class="mut">لسه مافيش... الطريق طويل</div>'}</div></div>
 <div class="cs">${row('القيمة',fmtVal())}${row('التقييم',me())}${row('مباريات',S.career.apps+S.st.apps)}${row('أهداف',S.career.goals+S.st.goals)}${row('صناعة',S.career.ast+S.st.ast)}${row('العقد',S.contract+' موسم')}</div></div>`;topbar()};

/* phone: apps */
const APPS=[['mail','الميل','✉','#12315e'],['chat','الشات','💬','#1b8244'],['news','الأخبار','📰','#b8860b'],['social','السوشيال','♥','#0b2a4a'],['agent','الوكيل','☎','#8a6d1a'],['coach','المدرب','✦','#0e5c36'],['shop','المكتب','💼','#14532d'],['log','السجل','📜','#12315e']];
window.rPhone=function(sub){
 if(sub){phoneApp(sub);return}
 app.innerHTML=`<div class="pl" style="grid-template-columns:2.2fr 1fr"><div class="pp">${APPS.map(([k,n,ic,col])=>`<div class="app" data-a="${k}"><div class="ic" style="background:${col}">${ic}</div>${n}${k==='mail'&&mailCount()?`<em>${mailCount()}</em>`:''}</div>`).join('')}</div>
 <div class="pn nb"><h4>رصيدك</h4><div style="text-align:center;font-size:32px;font-weight:900;color:#ffd23f;margin:10px 0">$${S.money.toLocaleString('en-US')}</div><div style="text-align:center;font-size:12px;color:#8d9bc4">راتب أسبوعي ${fmtMoney(S.wage)}${S.sp?' + رعاية '+fmtMoney(S.sp.pay):''}</div></div></div>`;
 app.querySelectorAll('.app').forEach(a=>a.onclick=()=>phoneApp(a.dataset.a));topbar()};
function phoneApp(k){
 const back=`<button class="ch" id="bk" style="margin-bottom:12px">‹ رجوع</button>`;
 let body='';
 if(k==='mail'||k==='chat'||k==='news'||k==='social'){const l=S.log.slice(-12).reverse();body=`<div class="pn nb"><h4>${APPS.find(a=>a[0]===k)[1]}</h4>${(l.length?l:['أهلاً بك في '+myClub().name]).map(t=>`<div style="font-size:13px;margin:8px 0;border-bottom:1px solid #16224a;padding-bottom:6px">${String(t).replace(/^\[\d+\]\s*/,'')}</div>`).join('')}</div>`}
 else if(k==='log'){body=`<div class="pn nb"><h4>السجل</h4>${S.log.slice(-25).reverse().map(l=>`<div style="font-size:13px;margin:6px 0">${l}</div>`).join('')||'-'}</div>`}
 else if(k==='coach'){body=`<div class="pn nb"><h4>المدرب الخاص</h4><div style="text-align:center">المستوى ${S.coach}/3 — يضاعف تطور التدريب</div><button class="ch on" id="b1" style="display:block;margin:10px auto" ${S.coach>=3||S.money<3000*(S.coach+1)?'disabled':''}>ترقية — ${fmtMoney(3000*(S.coach+1))}</button></div>`}
 else if(k==='agent'){body=`<div class="pn nb"><h4>وكيل الأعمال</h4><div style="text-align:center">المستوى ${S.agent}/3 — عروض وراتب أفضل</div><button class="ch on" id="b2" style="display:block;margin:10px auto" ${S.agent>=3||S.money<4000*(S.agent+1)?'disabled':''}>ترقية — ${fmtMoney(4000*(S.agent+1))}</button></div>`}
 else if(k==='shop'){body=`<div class="pn nb"><h4>أخصائي تغذية وتعافي</h4><div style="text-align:center">يعيد 40 طاقة ويشفي الإصابة</div><button class="ch on" id="b3" style="display:block;margin:10px auto" ${S.money<1500?'disabled':''}>شراء — ${fmtMoney(1500)}</button></div>`}
 app.innerHTML=`<div class="phoneWrap" style="max-width:700px;margin:0 auto">${back}${body}</div>`;
 $('#bk').onclick=()=>rPhone();
 const buy=(id,cost,fn)=>$(id)&&($(id).onclick=()=>{if(S.money<cost)return;S.money-=cost;fn();save();toast('تم ✔');phoneApp(k)});
 buy('#b1',3000*(S.coach+1),()=>S.coach++);buy('#b2',4000*(S.agent+1),()=>S.agent++);buy('#b3',1500,()=>{S.energy=cl(S.energy+40,0,100);S.injury=0});
 topbar()}

/* match prep */
let opts=JSON.parse(localStorage.getItem('legend_prep')||'{"ctl":0,"btn":0,"aid":1}');
function prep(){
 const c=myClub(),fx=(S.fixtures||[])[S.week],opp=(fx&&S.clubs[fx.opp])||{name:'—',str:0};
 const tips=[`عايزك تسجل النهارده`,`سدد كتير: 3 تسديدات على الأقل`,S.energy<50?'لياقتك قليلة، ممكن تقعد على الدكة الماتش الجاي':'لياقتك كويسة، اضغط في الدفاع'];
 const plan=['هجوم شامل: الكل بيهاجم وبنخاطر ورا','ضغط عالي ولعب على الأجنحة','دفاع منظم وهجمات مرتدة'][(S.week+c.id)%3];
 const trained=S.trained;
 app.classList.add('c2');
 app.innerHTML=`<div class="mp"><div class="tp"><button class="ch" id="bk">رجوع ›</button><div class="tpn">${TIERS[c.tier]} — الجولة ${S.week+1}</div><span class="mut" style="font-size:13px">${fx.home?'على أرضك':'خارج الأرض'} • لياقة ${Math.round(S.energy)}%</span></div>
 <div class="big2">${(fx.home?[c,opp]:[opp,c]).map((t,i)=>`${i?'<b>VS</b>':''}<div class="tm">${clubBadge(t,76)}<div style="margin-top:8px">${t.name}</div><small>تقييم ${t.str}</small></div>`).join('')}</div>
 <div class="pn nb" style="margin-bottom:12px"><h4>1) تدريب الأسبوع ${trained?'✅':'(اختر واحد)'}</h4><div class="hint2">${trained?'تمام، تدريب الأسبوع خلص — جاهز للمباراة 💪':'التدريب مرة واحدة في الأسبوع: اختر المهارة الأهم لمركزك، أو «😴 راحة» لو لياقتك قليلة.'}</div><div class="tr">${ATTRS.map(([k,n])=>`<button class="ch" data-tr="${k}" ${trained?'disabled':''}>${n}</button>`).join('')}<button class="ch" data-tr="rest" ${trained?'disabled':''}>😴 راحة</button></div></div>
 <div class="ctl"><div class="gp"><span>التحكم</span><button class="ch ${opts.ctl?'':'on'}" data-o="ctl:0">لاعبي بس</button><button class="ch ${opts.ctl?'on':''}" data-o="ctl:1">الفريق كله</button></div><div class="gp"><span>شكل الأزرار</span><button class="ch ${opts.btn?'':'on'}" data-o="btn:0">قديم</button><button class="ch ${opts.btn?'on':''}" data-o="btn:1">جديد</button></div><div class="gp"><span>التسلل</span><button class="ch ${opts.aid?'on':''}" data-o="aid:1">شغّال</button><button class="ch ${opts.aid?'':'on'}" data-o="aid:0">مقفول</button></div></div>
 <div class="c3"><div class="pn nb"><h4>تعليمات المدرب ليك</h4>${tips.map(t=>`<div style="font-size:13px;margin:6px 0">• ${t}</div>`).join('')}</div><div class="pn nb"><h4>خطتنا: ${plan.split(':')[0]}</h4><div style="font-size:13px;text-align:center">${plan.split(':')[1]||''}</div></div></div>
 <div style="display:flex;gap:12px;justify-content:center;align-items:center;flex-wrap:wrap"><button class="ch" id="sk" ${trained?'':'disabled'}>⚡ لحظات المباراة (سريع)</button></div>
 <button class="play" id="pl" ${trained?'':'disabled'}>العب الماتش</button>${trained?'':'<div class="hint2" style="text-align:center;margin-top:8px">👆 اختر تدريب الأسبوع أولًا عشان تفتح المباراة</div>'}</div>`;
 $('#bk').onclick=()=>{S.tab='hub';render()};
 app.querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>{train(b.dataset.tr);prep()});
 app.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const[k,v]=b.dataset.o.split(':');opts[k]=+v;localStorage.setItem('legend_prep',JSON.stringify(opts));prep()});
 $('#sk').onclick=()=>{loadTip();playMatch()};$('#pl').onclick=()=>{loadTip();playLiveCareer()};
}
window.prep=prep;

/* v17 هوية النادي بالاسم لا برقم id: ui3 بيبدّل CLUBNAMES حسب الدوري
   (الأهلي id=0 في مصر، ريال مدريد id=0 في القائمة الأصلية)، فالشعار
   بالـid كان بيحط هوية ريال مدريد فوق الأهلي وبرشلونة فوق الزمالك.
   بناخد نسخة القائمة الأصلية قبل التبديل، والشعار الأصلي يُستخدم بس
   لو الاسم مطابق لهوية الـid فعلًا؛ غير كده درع بلون الطقم وحروف الاسم. */
const CANON_CLUBS=(typeof CLUBNAMES!=='undefined'?CLUBNAMES.slice():[]);
window.clubBadge=function(c,sz){sz=sz||46;c=c||{};
 if(window.crestSVG&&typeof c.id==='number'&&CANON_CLUBS[c.id]===c.name)
  return crestSVG(c.id,c.kit,sz,{name:c.name||''});
 const ini=String(c.name||'?').replace(/^(نادي|فريق)\s*/,'').replace(/^ال/,'').trim().slice(0,2)||'?';
 const light=/^#(f|e)/i.test(c.kit||'');
 return `<svg width="${sz}" height="${Math.round(sz*1.1)}" viewBox="0 0 40 44" style="flex:none;vertical-align:-3px" role="img" aria-label="${c.name||''}"><path d="M20 3 L35 8 V20 C35 29 28 35 20 39 C12 35 5 29 5 20 V8 Z" fill="${c.kit||'#8899aa'}" stroke="#ffffff88" stroke-width="1.5"/><text x="20" y="26" text-anchor="middle" font-size="12" font-weight="900" fill="${light?'#16203a':'#fff'}">${ini}</text></svg>`};
/* v17: اتشالت إعادة تسمية الأندية بالـid هنا — كانت بتشتغل قبل ما ui3
   يطبّق الدوري، فتقلب الأهلي/الزمالك لريال مدريد/برشلونة في أول رندر.
   applyLeague في ui3 هو صاحب الهوية الوحيد. */

/* ===== live match HUD like the reference ===== */
const hc=document.createElement('style');
hc.textContent=`
@media (orientation:landscape){
/* scorebug top-left, utility row top-right, stamina/LIVE centred below them,
   power buttons under the utility row, full touch cluster bottom corners.
   Every box is placed so nothing overlaps at 844x390 or 1280x800. */
#mtop{left:10px!important;right:auto!important;transform:none!important;top:8px!important;width:auto!important;max-width:min(44vw,380px)!important;display:flex!important;flex-direction:row-reverse;gap:0!important;padding:0!important;background:#071633ee;border-radius:3px;border-bottom:2px solid #ffd23f;overflow:hidden;font-size:12px!important;direction:ltr;align-items:stretch}
#mtop span{padding:5px 8px;min-width:0}
#mh1,#mh2{max-width:17vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mh0{background:#fff!important;color:#071633!important;border:0!important;border-radius:0!important;font-size:14px!important;letter-spacing:0!important;padding:5px 10px!important;white-space:nowrap;flex:none}
#msub{position:absolute;top:40px;left:10px;z-index:4;max-width:44vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;background:#071633cc;color:#ffd23f;padding:1px 8px;border-radius:0 0 4px 4px;direction:rtl;pointer-events:none}
body #staminaHud{top:44px!important}
#mlive{top:44px!important;left:calc(50% - 168px)!important;transform:none!important}
body #msg3{top:76px!important;left:170px!important;right:170px!important;font-size:20px!important;line-height:1.25;overflow-wrap:break-word}
#mq,#mqc,#mqq{left:auto!important;top:8px!important;height:36px;min-height:36px;background:#071633cc!important;color:#fff!important;border:1px solid #2a3a70!important;border-radius:8px!important;font-size:12px!important;padding:6px 8px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:6}
#mq{right:12px!important;width:auto!important;min-width:64px}#mq[data-arm]{background:#a1122a!important;border-color:#ff8a9a!important}#mqq{right:84px!important;width:64px}#mqc{right:156px!important;width:92px}
body #gearM{left:auto!important;right:12px!important;top:52px!important;width:40px!important;height:40px!important;z-index:6}
body #bCfg{left:auto!important;right:60px!important;top:52px!important;height:40px;min-height:40px!important;max-width:132px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:6}
.pwbtn{top:100px!important;bottom:auto!important;width:62px!important;height:62px!important;font-size:18px!important;z-index:5}
#mmap{position:absolute;bottom:6px;left:50%;transform:translateX(-50%);z-index:4;width:120px;height:62px;background:#071633aa;border:1px solid #ffffff44;border-radius:4px;pointer-events:none}
#joy{background:#ffffff14!important;border:2px solid #ffffff50!important;width:118px!important;height:118px!important;left:calc(24px + env(safe-area-inset-left))!important;bottom:calc(18px + env(safe-area-inset-bottom))!important}
#joy:before{width:80px;height:80px}
#knob{background:#ffd23fcc!important;box-shadow:0 0 12px #ffd23f88;width:52px;height:52px}
.gb{background:#07163399!important;border:2px solid var(--c,#fff)!important;color:#fff!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;line-height:1;box-shadow:none!important;padding:2px;overflow:hidden}
.gb i{font-style:normal;font-size:22px;color:var(--c);font-weight:900}.gb small{font-size:9px;margin-top:2px;font-weight:700;white-space:nowrap}
#bShoot{--c:#ff5d6c;right:calc(16px + env(safe-area-inset-right))!important;bottom:calc(14px + env(safe-area-inset-bottom))!important;width:84px!important;height:84px!important}
#bPass{--c:#6aa9ff;right:112px!important;bottom:12px!important;width:68px!important;height:68px!important}
#bThrough{--c:#19e3ff;right:192px!important;bottom:18px!important;width:60px!important;height:60px!important}
#bSlow{--c:#baf3ff;right:196px!important;bottom:92px!important;width:54px!important;height:54px!important}
#bTackle{--c:#ff8a5c;right:182px!important;bottom:150px!important;width:60px!important;height:60px!important}
#bRun{--c:#ffd23f;right:116px!important;bottom:94px!important;width:62px!important;height:62px!important}
#bRun i{font-size:13px}
#bSk1{--c:#35d06a;right:18px!important;bottom:112px!important;width:64px!important;height:64px!important}
#bSk2{--c:#ff7be5;right:94px!important;bottom:168px!important;width:58px!important;height:58px!important}
#bSwitch{--c:#c9d4ff;left:calc(152px + env(safe-area-inset-left))!important;right:auto!important;bottom:16px!important;width:56px!important;height:56px!important}
}`;
document.head.appendChild(hc);
const GB={bShoot:['○','تسديد / تدخل'],bPass:['✕','تمرير'],bThrough:['››','بينية'],bTackle:['⬣','افتكاك'],bSwitch:['⇄','تبديل'],bSlow:['◐','تبطيء'],bSk1:['△','مراوغة'],bSk2:['□','لوب'],bRun:['R2','ركض']};
Object.keys(GB).forEach(id=>{const b=document.getElementById(id);if(b)b.innerHTML=`<i>${GB[id][0]}</i><small>${GB[id][1]}</small>`});
const msub=document.createElement('div');msub.id='msub';document.getElementById('mo').appendChild(msub);
const mm=document.createElement('canvas');mm.id='mmap';mm.width=120;mm.height=62;document.getElementById('mo').appendChild(mm);
const mx2=mm.getContext('2d');
(function tick(){requestAnimationFrame(tick);
 const mo=document.getElementById('mo');if(!mo.classList.contains('show')||typeof LM==='undefined'||!LM)return;
 if(S&&S.fixtures&&S.fixtures[S.week]&&LM.cfg&&LM.cfg.career){msub.textContent=TIERS[myClub().tier]+' — الجولة '+(S.week+1)}else msub.textContent='';
 const W=120,H=62,sx=H/PW,sy=W/PH;mx2.clearRect(0,0,W,H);
 mx2.strokeStyle='#ffffff55';mx2.strokeRect(1,1,W-2,H-2);mx2.beginPath();mx2.moveTo(W/2,0);mx2.lineTo(W/2,H);mx2.stroke();
 LM.P.forEach((p,i)=>{mx2.fillStyle=p.t?'#ff5d5d':'#ffd23f';mx2.beginPath();mx2.arc(p.y*sy,p.x*sx,p.user?3:2,0,7);mx2.fill();if(i===LM.ctrl){mx2.strokeStyle='#fff';mx2.stroke()}});
 mx2.fillStyle='#fff';mx2.beginPath();mx2.arc(LM.ball.y*sy,LM.ball.x*sx,2,0,7);mx2.fill()})();


/* ===== ui2 round 2: presentation polish, coach tips, loading tips ===== */
const css2=document.createElement('style');css2.textContent=`
.pn{box-shadow:0 10px 28px #0007,inset 0 1px 0 #ffffff14}
.pn h4{letter-spacing:.2px}
.mt{background:radial-gradient(ellipse at 50% -20%,#1e5c3d,#0a1a22 75%)!important}
.mt .vs b{font-size:15px;background:#ffffff14;border:1px solid #ffffff2a;border-radius:999px;padding:4px 12px;color:#eaffea}
.fxc{transition:transform .15s,border-color .15s}.fxc:hover{transform:translateY(-2px);border-color:#3a4f96}
.fxc.cur{border-color:#ffd23f;box-shadow:0 0 0 1px #ffd23f66,0 6px 18px #0008}
.lt tr:nth-child(even) td{background:#ffffff06}
.lt tr:hover td{background:#ffffff0d}
.lt tr.me:hover td{background:#ffd23f}
.lt tr.rel td:first-child{box-shadow:inset 3px 0 #ff5d6c}
.pr i,.ar .bb i{border-radius:4px;transition:width .6s ease}
.pc{box-shadow:0 14px 34px #000a,inset 0 1px 0 #ffffff33}
.pc:after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,#ffffff22 48%,transparent 62%);pointer-events:none}
.ch{transition:transform .12s,background .15s,box-shadow .15s}
.ch:hover:not([disabled]){transform:translateY(-1px);box-shadow:0 6px 16px #0007}
.ch:active:not([disabled]){transform:scale(.97)}
.ch[disabled]{opacity:.38;cursor:not-allowed}
.ch:focus-visible,.sb:focus-visible,.go:focus-visible,.play:focus-visible,#tn .lk button:focus-visible{outline:2px solid #ffd23f;outline-offset:2px}
.sb{transition:transform .12s,filter .15s}.sb:hover:not([disabled]){filter:brightness(1.25)}
.go,.mp .play{transition:filter .15s,transform .15s}
.go:hover,.mp .play:hover:not([disabled]){filter:brightness(1.08)}
.mp .play[disabled]{filter:grayscale(.6)}
.hint2{font-size:12.5px;color:#aab6d8;line-height:1.8;margin:2px 0 8px}
.tip2{background:linear-gradient(135deg,#14240f,#0d1530);border:1px solid #3d5a1e;border-radius:14px;padding:12px 14px}
.tip2 h4{margin:0 0 4px;font-size:13px;color:#ffd23f}
.tip2 div{font-size:13.5px;line-height:1.9;color:#e8f3d8}
#loadTip2{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:96;max-width:88vw;box-sizing:border-box;background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(14,92,54,.9));border:1px solid #ffd23f66;border-radius:14px;padding:12px 18px;text-align:center;direction:rtl;color:#fff;pointer-events:none;opacity:0;transition:opacity .25s;box-shadow:0 10px 30px #000a}
#loadTip2 b{display:block;color:#ffd23f;font-size:14px;margin-bottom:2px}
#loadTip2 span{font-size:13.5px;line-height:1.8;color:#d6defa}
@media (prefers-reduced-motion:reduce){.fxc,.ch,.pr i,.ar .bb i{transition:none}}
@media(max-width:760px){#tn .lk{overflow-x:auto;scrollbar-width:none}#tn .lk button{padding:14px 9px 11px;font-size:14px;white-space:nowrap}}
`;
document.head.appendChild(css2);
const TIPS2=[
'مرّر الكورة بدري قبل ما الضغط يقفل عليك — التمريرة السريعة بتفتح الملعب كله.',
'الركض السريع بيستهلك لياقتك؛ استخدمه في اللحظة الصح بس، مش طول الماتش.',
'سدّد من زاوية مفتوحة بدل التسديد في الزحمة — فرصة أهدى = هدف أقرب.',
'طوّر أضعف مهارة عندك الأول؛ نقطة واحدة فيها بتفرق أكتر من نقطة في أقوى مهارة.',
'تابع أهداف المدرب في الرئيسية: تحقيقها بيرفع ثقته فيك وفرص مشاركتك.',
'لو لياقتك قليلة قبل ماتش مهم، «راحة» في تدريب الأسبوع أذكى من تدريب زيادة.',
'المراوغة في نص الملعب مخاطرة، وعلى الجنب فرصة — اختار مكانك صح.',
'بعد كل ماتش بص على إحصائياتك: تسديداتك وتمريراتك بيقولولك تطوّر إيه الأسبوع الجاي.'];
function tipPanel(){
 let t=null;
 if(S.injury>0)t='إصابتك لسه '+S.injury+' أسبوع — ركّز على التعافي، واشتري أخصائي تغذية من الموبايل لو عايز ترجع أسرع.';
 else if(S.energy<45)t='لياقتك '+Math.round(S.energy)+'% بس! فكّر في «راحة» في تدريب الأسبوع أو زيارة أخصائي التعافي قبل الماتش.';
 else if((S.skp||0)>0)t='عندك '+S.skp+' نقطة مهارة لسه ما استخدمتهاش — ادخل «لاعبي» وطوّر مهارة أو افتح قوة خارقة.';
 else if(S.form<45)t='فورمتك نازلة شوية ('+Math.round(S.form)+') — ماتش كويس واحد بيرجعها، العب ببساطة: مرّر وسدّد في المضمون.';
 else if(!S.trained)t='لسه ما اتدربتش الأسبوع ده — اضغط «كمّل» واختر تدريبك قبل المباراة.';
 if(!t)t=TIPS2[((S.week||0)+(S.season||1)*3)%TIPS2.length];
 return `<div class="tip2"><h4>💡 نصيحة المدرب</h4><div>${t}</div></div>`}
let loadTipT=0;
function loadTip(){
 let d=document.getElementById('loadTip2');
 if(!d){d=document.createElement('div');d.id='loadTip2';document.body.appendChild(d)}
 const t=TIPS2[Math.floor(Math.random()*TIPS2.length)];
 d.innerHTML='<b>⚽ جارٍ تجهيز الملعب…</b><span>💡 '+t+'</span>';
 requestAnimationFrame(()=>{d.style.opacity='1'});
 clearTimeout(loadTipT);loadTipT=setTimeout(()=>{d.style.opacity='0'},3400)}
window.__loadTip=loadTip;


/* ===== visuals2: generated stadium scenes (CSS/SVG only, no protected images) ===== */
const css3=document.createElement('style');css3.textContent=`:root{--fc-player:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%201200%20700%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23071633%27%2F%3E%3Cstop%20offset%3D%27.55%27%20stop-color%3D%27%230b2a4a%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%27g%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23ffffff%27%20stop-opacity%3D%27.95%27%2F%3E%3Cstop%20offset%3D%27.35%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%27.45%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%270%27%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%27p%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%231b8244%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3Cpattern%20id%3D%27c%27%20width%3D%2716%27%20height%3D%2712%27%20patternUnits%3D%27userSpaceOnUse%27%3E%3Ccircle%20cx%3D%274%27%20cy%3D%274%27%20r%3D%272.6%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.55%27%2F%3E%3Ccircle%20cx%3D%2712%27%20cy%3D%279%27%20r%3D%272.6%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.5%27%2F%3E%3C%2Fpattern%3E%3C%2Fdefs%3E%3Crect%20width%3D%271200%27%20height%3D%27700%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cpolygon%20points%3D%27110%2C105%20430%2C360%2040%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Cpolygon%20points%3D%271090%2C105%201160%2C360%20770%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%3E%3Crect%20x%3D%2772%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%271052%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Ccircle%20cx%3D%2792%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27128%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271072%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271108%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3C%2Fg%3E%3Crect%20x%3D%270%27%20y%3D%27168%27%20width%3D%271200%27%20height%3D%27168%27%20fill%3D%27%230b1e3f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27178%27%20width%3D%271200%27%20height%3D%27142%27%20fill%3D%27url%28%23c%29%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27164%27%20width%3D%271200%27%20height%3D%278%27%20fill%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27322%27%20width%3D%271200%27%20height%3D%2718%27%20fill%3D%27%230e5c36%27%2F%3E%3Crect%20x%3D%27150%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.85%27%2F%3E%3Crect%20x%3D%27810%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.85%27%2F%3E%3Cpolygon%20points%3D%270%2C700%20190%2C340%201010%2C340%201200%2C700%27%20fill%3D%27url%28%23p%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%3E%3Cpolygon%20points%3D%27190%2C340%20330%2C340%20250%2C700%200%2C700%27%2F%3E%3Cpolygon%20points%3D%27470%2C340%20610%2C340%20610%2C700%20430%2C700%27%2F%3E%3Cpolygon%20points%3D%27750%2C340%20890%2C340%20970%2C700%20790%2C700%27%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%27none%27%20stroke%3D%27%23ffffff%27%20stroke-opacity%3D%27.55%27%20stroke-width%3D%274%27%3E%3Cpolygon%20points%3D%2770%2C682%20225%2C362%20975%2C362%201130%2C682%27%2F%3E%3Cline%20x1%3D%27600%27%20y1%3D%27362%27%20x2%3D%27600%27%20y2%3D%27682%27%2F%3E%3Cellipse%20cx%3D%27600%27%20cy%3D%27520%27%20rx%3D%27150%27%20ry%3D%2752%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%28205%2C455%29%27%20fill%3D%27%2304140b%27%20opacity%3D%27.72%27%3E%3Cellipse%20cx%3D%278%27%20cy%3D%27218%27%20rx%3D%27105%27%20ry%3D%2717%27%2F%3E%3Ccircle%20cx%3D%270%27%20cy%3D%27-118%27%20r%3D%2727%27%2F%3E%3Cpath%20d%3D%27M-22-92h46l12%2096-24%204-4%2092-30%204-8-88-38%2076-28-12%2044-86-14-92-58-58%2020-22%2052%2048%2022-8%2024%206%2050-52%2022%2020-56%2060Z%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%28318%2C650%29%27%3E%3Ccircle%20r%3D%2734%27%20fill%3D%27%23fff%27%2F%3E%3Cpath%20d%3D%27M0-13%2013-4%208%2011-8%2011-13-4Z%27%20fill%3D%27%23071633%27%2F%3E%3Ccircle%20r%3D%2734%27%20fill%3D%27none%27%20stroke%3D%27%23ffd23f%27%20stroke-width%3D%273%27%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E");--fc-ball:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%201200%20700%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23071633%27%2F%3E%3Cstop%20offset%3D%27.55%27%20stop-color%3D%27%230b2a4a%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%27g%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23ffffff%27%20stop-opacity%3D%27.95%27%2F%3E%3Cstop%20offset%3D%27.35%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%27.45%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%270%27%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%27p%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%231b8244%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3Cpattern%20id%3D%27c%27%20width%3D%2716%27%20height%3D%2712%27%20patternUnits%3D%27userSpaceOnUse%27%3E%3Ccircle%20cx%3D%274%27%20cy%3D%274%27%20r%3D%272.6%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.55%27%2F%3E%3Ccircle%20cx%3D%2712%27%20cy%3D%279%27%20r%3D%272.6%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.5%27%2F%3E%3C%2Fpattern%3E%3C%2Fdefs%3E%3Crect%20width%3D%271200%27%20height%3D%27700%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cpolygon%20points%3D%27110%2C105%20430%2C360%2040%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Cpolygon%20points%3D%271090%2C105%201160%2C360%20770%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%3E%3Crect%20x%3D%2772%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%271052%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Ccircle%20cx%3D%2792%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27128%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271072%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271108%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3C%2Fg%3E%3Crect%20x%3D%270%27%20y%3D%27168%27%20width%3D%271200%27%20height%3D%27168%27%20fill%3D%27%230b1e3f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27178%27%20width%3D%271200%27%20height%3D%27142%27%20fill%3D%27url%28%23c%29%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27164%27%20width%3D%271200%27%20height%3D%278%27%20fill%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27322%27%20width%3D%271200%27%20height%3D%2718%27%20fill%3D%27%230e5c36%27%2F%3E%3Crect%20x%3D%27150%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.85%27%2F%3E%3Crect%20x%3D%27810%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.85%27%2F%3E%3Cpolygon%20points%3D%270%2C700%20190%2C340%201010%2C340%201200%2C700%27%20fill%3D%27url%28%23p%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%3E%3Cpolygon%20points%3D%27190%2C340%20330%2C340%20250%2C700%200%2C700%27%2F%3E%3Cpolygon%20points%3D%27470%2C340%20610%2C340%20610%2C700%20430%2C700%27%2F%3E%3Cpolygon%20points%3D%27750%2C340%20890%2C340%20970%2C700%20790%2C700%27%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%27none%27%20stroke%3D%27%23ffffff%27%20stroke-opacity%3D%27.55%27%20stroke-width%3D%274%27%3E%3Cpolygon%20points%3D%2770%2C682%20225%2C362%20975%2C362%201130%2C682%27%2F%3E%3Cline%20x1%3D%27600%27%20y1%3D%27362%27%20x2%3D%27600%27%20y2%3D%27682%27%2F%3E%3Cellipse%20cx%3D%27600%27%20cy%3D%27520%27%20rx%3D%27150%27%20ry%3D%2752%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%281010%2C548%29%27%3E%3Cellipse%20cx%3D%270%27%20cy%3D%2786%27%20rx%3D%2786%27%20ry%3D%2716%27%20fill%3D%27%2304140b%27%20opacity%3D%27.45%27%2F%3E%3Ccircle%20r%3D%2778%27%20fill%3D%27%23ffffff%27%2F%3E%3Cpath%20d%3D%27M0-30%2029-9%2018%2025%20-18%2025%20-29-9Z%27%20fill%3D%27%23071633%27%2F%3E%3Cpath%20d%3D%27M0-78%2014-48%20-14-48Z%20M74-24%2040-6%2029-9%2046-34Z%20M46%2063%2018%2025%2034%208%2066%2030Z%20M-46%2063%20-66%2030%20-34%208%20-18%2025Z%20M-74-24%20-46-34%20-29-9%20-40-6Z%27%20fill%3D%27%2314532d%27%2F%3E%3Ccircle%20r%3D%2778%27%20fill%3D%27none%27%20stroke%3D%27%23ffd23f%27%20stroke-width%3D%275%27%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E");}
#app.c2{position:relative;z-index:0}
.mn,.cr{margin-bottom:calc(var(--navH,66px) + 36px + env(safe-area-inset-bottom))} /* v16: last menu cards clear of fixed bottom panel */
.mn .li,.mn .mcard{scroll-margin-bottom:calc(var(--navH,66px) + 36px)}
#app.c2:before{content:'';position:fixed;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,rgba(7,22,51,.62),rgba(7,22,51,.86) 58%,rgba(4,20,11,.94)),var(--fc-ball);background-size:cover;background-position:center}
.mt{background:linear-gradient(180deg,rgba(7,22,51,.30),rgba(7,22,51,.84) 72%),var(--fc-ball)!important;background-size:cover!important;background-position:center 58%!important}
.pn,.fxc,.app,.cs div{border-color:rgba(255,210,63,.28)}
.app .ic{color:#fff;text-shadow:0 2px 6px #0009;box-shadow:inset 0 1px 0 #ffffff55,0 8px 18px #0007;border:1px solid rgba(255,255,255,.35)}
.ch.on,.mv span.on{background:linear-gradient(135deg,#ffe98a,#ffd23f);color:#071633}
.go,.mp .play{background:linear-gradient(135deg,#ffd23f,#1b8244);color:#071633}
.lt tr.me td{background:linear-gradient(90deg,#ffe98a,#ffd23f)}
.ob+.pr,.ar .bb{background:linear-gradient(90deg,#0b1e3f,#12315e)}
.tip2{background:linear-gradient(180deg,rgba(7,22,51,.45),rgba(7,22,51,.88)),var(--fc-player);background-size:cover;background-position:center 70%;border-color:rgba(255,210,63,.45)}
#loadTip2{background:linear-gradient(180deg,rgba(7,22,51,.55),rgba(7,22,51,.92)),var(--fc-ball);background-size:cover;background-position:center 65%}
#rs{background:linear-gradient(145deg,#5a1023,#2a0712)!important;color:#ffd9de}
@media (prefers-reduced-motion:reduce){#app.c2:before{background-attachment:scroll}}
`;
document.head.appendChild(css3);
const oldRender=window.render;
window.render=function(){
 if(!S){tn.style.display='none';app.classList.remove('c2');return oldRender()}
 $('#nav2').style.display='none';
 $('#nav').style.display='block';tn.style.display='flex';app.classList.add('c2');
 const __tabs={hub:rHub,profile:rProfile,table:rTable,phone:rPhone,history:rHistory,shop:rPhone};const __f=__tabs[S.tab];if(typeof __f==='function')__f();else{S.tab='hub';rHub()}
 try{const __h=S.tab==='hub';document.body.classList.toggle('hubOn',__h);const __fab=document.getElementById('lifeFab');if(__fab)__fab.style.display=''}catch(e){} /* v17: زر حياة واحد، والهب بيخفيه بـCSS */
 topbar(); /* v16: footer/top panel data refreshed on every render, not only some tabs */
 window.scrollTo(0,0)};
if(S)render();
})();
