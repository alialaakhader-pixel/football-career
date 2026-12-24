/* ui3: splash, main menu, create-career flow (club picker by league, form, contract, press conference), competitions sub-tabs */
(function(){
const LG={
 eg:{n:'مصر',t:['الدوري المصري الممتاز','الدرجة الثانية','الدرجة الثالثة'],c:[
  ['الأهلي','الزمالك','بيراميدز','سيراميكا كليوباترا','المصري','سموحة','الإسماعيلي','الاتحاد السكندري'],
  ['إنبي','طلائع الجيش','غزل المحلة','المقاولون العرب','البنك الأهلي','فاركو','زد','حرس الحدود'],
  ['أسوان','دكرنس','أبو قير للأسمدة','الألومنيوم','مصر المقاصة','الداخلية','المنصورة','ديروط']]},
 en:{n:'إنجلترا',t:['الدوري الإنجليزي الممتاز','التشامبيونشيب','الدرجة الرابعة'],c:[
  ['مانشستر سيتي','أرسنال','ليفربول','تشيلسي','مانشستر يونايتد','توتنهام','نيوكاسل','أستون فيلا'],
  ['ليدز يونايتد','ليستر سيتي','ساوثهامبتون','نوريتش سيتي','سندرلاند','ميدلزبره','وست بروميتش','واتفورد'],
  ['بورت فايل','فليتوود تاون','غريمسبي','جيلينغهام','نورثهامبتون','أولدهام','روتشديل','نيوبورت كاونتي']]},
 es:{n:'إسبانيا',t:['الدوري الإسباني','الدرجة الثانية','الدرجة الثالثة'],c:[
  ['ريال مدريد','برشلونة','أتلتيكو مدريد','إشبيلية','ريال سوسيداد','فياريال','ريال بيتيس','أتلتيك بلباو'],
  ['ليفانتي','ملقا','راسينغ سانتاندير','ديبورتيفو لاكورونيا','ريال سرقسطة','ريال أوفييدو','سبورتينغ خيخون','غرناطة'],
  ['بلد الوليد','ليغانيس','بورغوس','ريال مورسيا','كاستيون','لوغرونيس','ألكوركون','ألميريا ب']]},
 it:{n:'إيطاليا',t:['الدوري الإيطالي','الدرجة الثانية','الدرجة الثالثة'],c:[
  ['إنتر ميلان','ميلان','يوفنتوس','نابولي','روما','لاتسيو','أتالانتا','فيورنتينا'],
  ['كومو','كريمونيزي','ساسولو','بيزا','فينيتسيا','باري','بريشيا','مودينا'],
  ['فيتشنزا','بادوفا','ريجيانا','لانسيانو','أسكولي','تيرنانا','سيزينا','بونتيدرا']]},
 de:{n:'ألمانيا',t:['الدوري الألماني','الدرجة الثانية','الدرجة الثالثة'],c:[
  ['بايرن ميونخ','بوروسيا دورتموند','باير ليفركوزن','لايبزيغ','آينتراخت فرانكفورت','شتوتغارت','فولفسبورغ','فرايبورغ'],
  ['هامبورغ','شالكه','هانوفر','كولن','هيرتا برلين','نورنبيرغ','كايزرسلاوترن','فورتونا دوسلدورف'],
  ['ساربروكن','فيرين','ديناموا درسدن','هانزا روستوك','فيسبادن','آخن','أوبرهاوزن','ساندهاوزن']]},
 fr:{n:'فرنسا',t:['الدوري الفرنسي','الدرجة الثانية','الدرجة الثالثة'],c:[
  ['باريس سان جيرمان','مارسيليا','موناكو','ليل','ليون','نيس','رين','لانس'],
  ['سانت إتيان','بوردو','نانت','ميتز','ستراسبورغ','مونبلييه','أنجيه','أوكسير'],
  ['نانسي','كان','فالنسيان','رودز','ديجون','بيزييه','ستاد نيون','لومان']]},
 sa:{n:'السعودية',t:['دوري روشن السعودي','دوري يلو','الدرجة الثانية'],c:[
  ['الهلال','النصر','الاتحاد','الأهلي السعودي','الشباب','الاتفاق','الفتح','الفيحاء'],
  ['ضمك','الخليج','الرائد','التعاون','الأخدود','العروبة','أبها','الوحدة'],
  ['الباطن','الجبلين','الحزم','العدالة','الطائي','الجندل','الصفا','الرياض']]}
};
const hv=n=>{let h=7;const name=String(n==null?'':n);for(const ch of name)h=(h*31+ch.charCodeAt(0))%9973;return h};
/* v15: kit colour from club identity, not a name hash (Ahly was pink,
   Zamalek blue). Hash remains only inside MatchCore for unknown clubs. */
const col=n=>window.MatchCore?MatchCore.kitInfoFor(n).pri:`hsl(${hv(n)%360},62%,${44+hv(n+'x')%14}%)`;
const kitOf=n=>window.MatchCore?MatchCore.kitInfoFor(n):{pri:col(n),sec:'#ffffff',pat:0,shorts:'#16203a'};
const ovrOfName=n=>46+hv(n)%15;
function applyLeague(k){
 const L=LG[k]||LG.eg;const names=[].concat(...L.c);
 CLUBNAMES.splice(0,24,...names);KITS.splice(0,24,...names.map(col));TIERS.splice(0,3,...L.t);
 if(S&&S.clubs){S.clubs.forEach((c,i)=>{
  /* v15: rename by club id, not array position — position != id after any
     save reorder, which is how picking Zamalek fielded Ahly. */
  const ix=(typeof c.id==='number'&&c.id>=0&&c.id<24)?c.id:i;
  const nm=CLUBNAMES[ix];
  if(nm){c.name=nm;const ki=kitOf(nm);c.kit=ki.pri;c.kit2=ki.sec;c.pat=ki.pat;c.shorts=ki.shorts;if(c.tier===2)c.str=ovrOfName(c.name);return}
  const ex=(window.CLUBEXTRA||[])[ix-24]||c.name;
  if(ex){c.name=c.name||ex;const ki=kitOf(c.name);c.kit=ki.pri;c.kit2=ki.sec;c.pat=ki.pat;c.shorts=ki.shorts;if(c.tier===2)c.str=ovrOfName(c.name)}
 });
 /* v14-career: إعادة التسمية كانت تسيب نسخ مكررة (أسوان في درجتين) بتقييمات مختلفة */
 if(typeof dedupeClubs==='function')dedupeClubs(S.clubs,S.club);
}}
if(S){S.league=S.league||'eg';applyLeague(S.league)}else applyLeague('eg');

Object.assign(POS,{
 GK:{n:'حارس مرمى',w:{pace:.05,shoot:0,pass:.15,drib:0,def:.5,phys:.3},base:{pace:40,shoot:20,pass:45,drib:30,def:62,phys:58},m:['defend','defend','pass','defend','defend']},
 RB:{n:'ظهير أيمن',w:{pace:.2,shoot:.05,pass:.15,drib:.1,def:.35,phys:.15},base:{pace:56,shoot:32,pass:50,drib:44,def:55,phys:52},m:['defend','pass','dribble','defend','pass']},
 LB:{n:'ظهير أيسر',w:{pace:.2,shoot:.05,pass:.15,drib:.1,def:.35,phys:.15},base:{pace:56,shoot:32,pass:50,drib:44,def:55,phys:52},m:['defend','pass','dribble','defend','pass']},
 DM:{n:'ارتكاز',w:{pace:.05,shoot:.05,pass:.25,drib:.1,def:.35,phys:.2},base:{pace:48,shoot:40,pass:55,drib:46,def:56,phys:56},m:['defend','pass','defend','pass','shoot']},
 RW:{n:'جناح أيمن',w:POS.W.w,base:POS.W.base,m:POS.W.m},
 LW:{n:'جناح أيسر',w:POS.W.w,base:POS.W.base,m:POS.W.m}});
Object.assign(SLOT,{GK:0,RB:2,LB:1,DM:3,RW:5,LW:4});
/* Generated stadium moment (original, programmatic SVG: floodlit pitch, crowd lights,
   pitch lines, ball, gold trophy, celebrating player). No external/copyrighted images. */
const art3=(()=>{let s=1234567;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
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
<g transform="translate(96,58)"><path d="M-30,-34 h60 v18 q0,34 -30,40 q-30,-6 -30,-40z" fill="url(#gold)"/>
<path d="M-30,-26 q-30,2 -22,24 q6,16 28,14 M30,-26 q30,2 22,24 q-6,16 -28,14" fill="none" stroke="url(#gold)" stroke-width="7"/>
<rect x="-6" y="24" width="12" height="20" fill="url(#gold)"/><rect x="-24" y="44" width="48" height="9" rx="3" fill="url(#gold)"/>
<path d="M0,-24 l4,9 10,1 -7,7 2,10 -9,-5 -9,5 2,-10 -7,-7 10,-1z" fill="#07122e"/></g>
<g transform="translate(548,252) scale(1.12) translate(-50,0)"><path d="M30 40 L15 68 L21 73 L32 54 Z" fill="#c98a63"/><path d="M70 40 L85 68 L79 73 L68 54 Z" fill="#c98a63"/><path d="M31 34 L17 52 L25 58 L33 47 Z" fill="#0d6b38"/><path d="M69 34 L83 52 L75 58 L67 47 Z" fill="#0d6b38"/><path d="M32 96 L45 96 L44 119 L33 119 Z" fill="#c98a63"/><path d="M55 96 L68 96 L67 119 L56 119 Z" fill="#c98a63"/><path d="M33 117 L44 117 L44 131 L33 131 Z" fill="#0d6b38"/><path d="M56 117 L67 117 L67 131 L56 131 Z" fill="#0d6b38"/><path d="M31 131 L45 131 L47 138 L29 138 Z" fill="#10151c"/><path d="M55 131 L69 131 L71 138 L53 138 Z" fill="#10151c"/><path d="M27 76 L73 76 L71 99 L55 99 L50 87 L45 99 L29 99 Z" fill="#141c2e"/><path d="M30 31 Q50 25 70 31 L74 79 L26 79 Z" fill="#0d6b38"/><path d="M26 62 L74 62 L74 70 L26 70 Z" fill="#ffd23f" opacity=".85"/><path d="M42 28 L50 38 L58 28 L54 26 L50 31 L46 26 Z" fill="#ffd23f"/><text x="50" y="58" text-anchor="middle" font-size="21" font-weight="900" fill="#ffffff">6</text><rect x="45" y="22" width="10" height="8" fill="#c98a63"/><circle cx="50" cy="15" r="11" fill="#c98a63"/><path d="M39 14 Q40 3 50 3 Q61 3 61 14 Q56 8 50 8 Q44 8 39 14 Z" fill="#1c1410"/></g>
<g transform="translate(636,386)"><circle r="27" fill="#ffffff"/><polygon points="0,-11 10,-4 6,9 -6,9 -10,-4" fill="#07122e"/>
<path d="M0,-11 V-26 M10,-4 L24,-12 M6,9 L16,22 M-6,9 L-16,22 M-10,-4 L-25,-10" stroke="#07122e" stroke-width="3"/></g>
</svg>`;
return 'data:image/svg+xml;utf8,'+svg.replace(/"/g,"'").replace(/%/g,'%25').replace(/#/g,'%23').replace(/</g,'%3C').replace(/>/g,'%3E')})();
const st=document.createElement('style');
st.textContent=`
.bg3{min-height:calc(100vh / var(--z,1));background:radial-gradient(ellipse at 50% -10%,#1d3a8a55,transparent 60%),#070d1f}
.sp{position:fixed;inset:0;z-index:60;background:radial-gradient(ellipse at 50% 0,#1d3a8a99,transparent 60%),#070d1f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;cursor:pointer}
.sp .lg{width:64px;height:64px;border-radius:50%;border:3px solid #ffb800;display:flex;align-items:center;justify-content:center;font-size:30px;color:#ffb800;margin-bottom:6px}
.sp h1{font-size:42px;margin:0;color:#fff}.sp h1 b{display:block;color:#ffb800;font-size:48px}
.sp small{letter-spacing:5px;color:#8d9bc4;font-size:11px}
.sp .ld{width:60%;height:3px;background:#16224a;margin-top:16px;position:relative}.sp .ld i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#ff7a00,#ffb800);animation:ldx 1.4s forwards}@keyframes ldx{from{width:0}to{width:100%}}
.sp p{color:#cdd6f4;font-size:14px;margin:6px;opacity:0;animation:fi .5s 1.2s forwards}@keyframes fi{to{opacity:1}}
.mn{max-width:900px;margin:0 auto;padding-top:6px}
.mn .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.mn .hd b{font-size:22px}.mn .hd span{color:#ffb800;font-weight:800}
.mn .gr{display:grid;grid-template-columns:1.25fr 1fr;gap:12px}
.mcard{background:radial-gradient(420px 200px at 85% -10%,#3fd0ff33,transparent 60%),radial-gradient(520px 260px at 10% 115%,#19c37d2e,transparent 62%),linear-gradient(160deg,#1a3178,#0a1436 70%);border:1px solid #3553b8;border-radius:18px;min-height:240px;padding:20px;position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;box-shadow:inset 0 1px 0 #ffffff2a,0 18px 44px #0009}
.mcard:before{content:"";position:absolute;width:340px;height:340px;border:2px solid #ffffff14;border-radius:50%;left:60px;top:-90px;box-shadow:0 0 0 34px #ffffff06,0 0 90px #3fd0ff22 inset}
.mcard:after{content:"EL6";position:absolute;left:26px;top:18px;font:italic 900 92px Arial,sans-serif;color:#ffffff10;letter-spacing:2px;pointer-events:none}
.mcard .tg{background:#ffb800;color:#2a1a00;font-size:11px;font-weight:800;padding:2px 10px;border-radius:5px;margin-bottom:10px}
.mcard h2{font-size:30px;margin:0 0 16px}
.org{border:0;background:linear-gradient(135deg,#ff7a00,#ffb800);color:#fff;font-weight:900;font-size:17px;padding:13px 26px;border-radius:10px;font-family:inherit;cursor:pointer;box-shadow:0 6px 18px #ff7a0044}
.org[disabled]{opacity:.4}
.li{display:flex;align-items:center;gap:12px;background:linear-gradient(160deg,#16286a,#0c1840);border:1px solid #2a3f8a;border-radius:12px;padding:12px 14px;margin-bottom:9px;cursor:pointer}
.li i{width:38px;height:38px;border-radius:10px;background:#1f3a7a;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:19px}
.li b{display:block;font-size:15px}.li small{color:#8d9bc4;font-size:11px}
.li:active{transform:scale(.98)}
.cr{max-width:900px;margin:0 auto;padding:6px 0 20px}
.cr .tp{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}.cr .tp h2{font-size:22px;margin:0}.cr .tp small{display:block;color:#8d9bc4;font-size:11px;text-align:left}
.lgs{display:flex;gap:7px;overflow-x:auto;padding:2px 2px 8px}.lgs button{flex:none;border:1px solid #2a3f8a;background:#12204f;color:#cdd6f4;border-radius:999px;padding:7px 15px;font-family:inherit;font-weight:700;font-size:13px;cursor:pointer}.lgs button.on{background:#ffb800;color:#2a1a00;border-color:#ffb800}
.srch{width:100%;margin:6px 0 10px;background:#0f1a44!important;border:1px solid #2a3f8a!important;color:#fff!important;border-radius:9px!important;padding:11px!important;font-size:14px!important}
.cg{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;max-height:calc(100vh / var(--z,1) - 290px);overflow-y:auto;padding:2px}
.cc{background:linear-gradient(160deg,#16286a,#0c1840);border:1px solid #2a3f8a;border-radius:10px;padding:12px 6px;text-align:center;cursor:pointer;font-size:13px;font-weight:800}
.cc.on{border-color:#ffb800;box-shadow:0 0 0 2px #ffb80066}.cc small{display:block;color:#8d9bc4;font-weight:600;font-size:11px;margin-top:2px}
.bt{display:flex;gap:10px;margin-top:12px}.bt .org{flex:1}.bt .dk{background:#0f1a44;border:1px solid #2a3f8a;color:#fff;border-radius:10px;padding:0 18px;font-family:inherit;font-weight:700;cursor:pointer}
.fm{background:linear-gradient(160deg,#16286a,#0c1840);border:1px solid #2a3f8a;border-radius:14px;padding:18px}
.fm label{color:#8d9bc4;font-size:12px;margin:10px 0 4px}
.fm input,.fm select,.fm .pk{background:#0a1338!important;border:1px solid #2a3f8a!important;color:#fff!important;border-radius:9px!important;padding:11px!important;font-size:14px!important;width:100%;text-align:right;font-family:inherit;cursor:pointer}
.fm .g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.mdl{position:fixed;inset:0;z-index:70;background:#000a;display:flex;align-items:center;justify-content:center}
.mdl>div{background:#0c1840;border:1px solid #2a3f8a;border-radius:12px;width:min(92vw,640px);max-height:88vh;overflow:auto;padding:12px}
.mdl h4{margin:6px 0;color:#ffb800;font-size:14px}.mdl .pg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:6px}
.mdl .po{background:#16286a;border:1px solid #2a3f8a;border-radius:8px;padding:10px;font-weight:800;cursor:pointer;display:flex;justify-content:space-between;align-items:center}.mdl .po.on{border-color:#ffb800}.mdl .po em{font-style:normal;background:#ffb800;color:#2a1a00;font-size:11px;border-radius:4px;padding:0 6px}
.ppr{max-width:640px;margin:0 auto;background:#fbf6dc;color:#1c1c1c;border-radius:6px;padding:16px 22px;font-family:Georgia,"Noto Naskh Arabic",serif}
.ppr h3{margin:0 0 6px;color:#4a8fd0;text-align:center;border-bottom:2px solid #111;padding-bottom:6px}
.ppr .r{display:flex;justify-content:space-between;border-bottom:1px dotted #777;padding:5px 0;font-size:13px}.ppr .r b{color:#000}
.sig{height:90px;position:relative}.sig svg{position:absolute;inset:0;width:100%;height:100%}
.sig path{stroke:#0b2a8a;stroke-width:3;fill:none;stroke-dasharray:600;stroke-dashoffset:600}.sig.go path{animation:dr 1.4s forwards}@keyframes dr{to{stroke-dashoffset:0}}
.scn{position:fixed;inset:0;z-index:55;background:radial-gradient(ellipse at 50% 0,#1d3a8a88,transparent 60%),#070d1f;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.scn .qb{position:absolute;top:10px;right:10px;left:10px;text-align:center;background:#fbf6dc;color:#111;border:2px solid #ffb800;border-radius:12px;padding:8px 14px;font-weight:800;font-size:14px;z-index:2}
.scn svg{width:min(96vw,720px);height:calc(100vh - 150px)}
.scn .an{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:min(96vw,760px);padding:8px 8px 14px}
.scn .an button{background:#0f1f5a;border:1px solid #3a56b0;color:#fff;border-radius:9px;padding:12px 6px;font-family:inherit;font-weight:700;font-size:13px;cursor:pointer}
.seg{display:flex;gap:8px;margin-bottom:10px;overflow-x:auto}.seg button{flex:none;border:0;background:#12204f;color:#cdd6f4;border-radius:8px;padding:8px 18px;font-family:inherit;font-weight:700;cursor:pointer}.seg button.on{background:linear-gradient(135deg,#ff7a00,#ffb800);color:#fff}
@media(min-width:761px){.dg>div{max-height:calc(100vh / var(--z,1) - 208px);overflow-y:auto;scrollbar-width:none}.dg>div::-webkit-scrollbar{display:none}
.fxc s{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fxs{padding-bottom:7px}
#app.c2{padding-bottom:70px}}
@media(max-width:700px){.cg{grid-template-columns:repeat(2,1fr)}.mn .gr{grid-template-columns:1fr}}

/* ===== AAA presentation polish (injected; no index.html edits) ===== */
@keyframes mnIn{from{opacity:0;transform:translateY(16px) scale(.985)}to{opacity:1;transform:none}}
@keyframes sheen{0%{background-position:180% 0}100%{background-position:-80% 0}}
@keyframes ringPulse{0%,100%{box-shadow:0 0 0 0 #ffb80055,0 0 34px #ffb80044}50%{box-shadow:0 0 0 14px #ffb80000,0 0 54px #ffb80077}}
@keyframes goldFlow{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
.mn{animation:mnIn .55s cubic-bezier(.2,.8,.2,1) both}
.mn .hd b{background:linear-gradient(90deg,#fff,#ffe9a8,#ffb800,#fff);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:goldFlow 6s ease infinite;filter:drop-shadow(0 2px 10px #ffb80033)}
.mn .hd span{background:linear-gradient(160deg,#ffffff1f,#ffffff08);border:1px solid #ffb80055;border-radius:999px;padding:4px 14px;backdrop-filter:blur(8px);box-shadow:inset 0 1px 0 #ffffff33,0 6px 18px #0007}
.mcard{border-color:#4d6fe0;box-shadow:inset 0 1px 0 #ffffff38,inset 0 -30px 60px #0006,0 24px 60px #000b,0 0 44px #2a6bff2e;animation:mnIn .6s .05s cubic-bezier(.2,.8,.2,1) both}
.mcard .tg{background:linear-gradient(90deg,#ff7a00,#ffb800,#ffe9a8,#ffb800);background-size:220% 100%;animation:goldFlow 4s ease infinite;box-shadow:0 4px 16px #ffb80055;letter-spacing:.04em}
.mcard h2{font-size:clamp(28px,4.6vw,40px);text-shadow:0 6px 30px #000c,0 0 34px #3fd0ff44;margin-bottom:8px}
.mcard .msub{color:#cdd6f4;font-size:13px;margin:0 0 14px;text-shadow:0 2px 10px #000}
.mchips{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:16px}
.mchips span{background:#ffffff14;border:1px solid #ffffff2e;border-radius:999px;padding:4px 11px;font-size:11px;font-weight:800;color:#eaf0ff;backdrop-filter:blur(6px);box-shadow:inset 0 1px 0 #ffffff2a}
.org{position:relative;overflow:hidden;transition:transform .14s ease,box-shadow .2s ease,filter .2s ease;background-image:linear-gradient(110deg,#ff7a00 20%,#ffb800 42%,#fff3c4 50%,#ffb800 58%,#ff7a00 80%);background-size:220% 100%}
.org:hover{filter:brightness(1.08);box-shadow:0 10px 30px #ff7a0066}
.org:active{transform:scale(.965)}
.li{background:linear-gradient(160deg,#1b3278cc,#0c1840d9);border-color:#3a56b0;backdrop-filter:blur(10px);box-shadow:inset 0 1px 0 #ffffff26,0 12px 30px #0008;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease;animation:mnIn .55s cubic-bezier(.2,.8,.2,1) both}
.mn .gr>div:last-child .li:nth-child(1){animation-delay:.10s}.mn .gr>div:last-child .li:nth-child(2){animation-delay:.17s}
.mn .gr>div:last-child .li:nth-child(3){animation-delay:.24s}.mn .gr>div:last-child .li:nth-child(4){animation-delay:.31s}
.li:hover{transform:translateY(-2px);border-color:#ffb80088;box-shadow:inset 0 1px 0 #ffffff33,0 16px 36px #000a,0 0 26px #ffb80026}
.li i{background:radial-gradient(circle at 32% 28%,#ffffff40,transparent 55%),linear-gradient(150deg,#2a6bff,#122a6e);border:1px solid #ffffff30;box-shadow:0 6px 16px #0009,inset 0 1px 0 #ffffff40}
.li .chev{margin-right:auto;color:#ffb800;font-size:22px;font-weight:900;opacity:.75;text-shadow:0 0 14px #ffb80066}
.cc,.fm{background:linear-gradient(160deg,#1b3278b8,#0c1840d9);backdrop-filter:blur(10px);box-shadow:inset 0 1px 0 #ffffff22,0 12px 28px #0007;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.cc:hover{transform:translateY(-3px);border-color:#5f7fe0}
.cc.on{border-color:#ffb800;box-shadow:0 0 0 2px #ffb80088,0 0 30px #ffb80044,0 14px 30px #0009}
.lgs button,.seg button{transition:all .18s ease}.lgs button.on{box-shadow:0 6px 20px #ffb80055}
.mdl>div{background:linear-gradient(165deg,#16286ae6,#0a1436f2);backdrop-filter:blur(14px);border-color:#3a56b0;border-radius:18px;box-shadow:0 30px 80px #000c,inset 0 1px 0 #ffffff2a;animation:mnIn .35s cubic-bezier(.2,.8,.2,1) both}
.mdl .po{transition:all .15s ease}.mdl .po:hover{border-color:#ffb80099;transform:translateY(-1px)}
.sp .lg{animation:ringPulse 2.2s ease-in-out infinite;background:radial-gradient(circle at 35% 30%,#ffb80033,#ffb80008)}
.sp h1 b{background:linear-gradient(90deg,#ff7a00,#ffb800,#fff3c4,#ffb800);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:goldFlow 5s ease infinite}
.sp .ld{border-radius:99px;overflow:hidden;box-shadow:0 0 22px #ffb80044}
.sp p{animation:fi .5s 1.2s forwards}
/* broadcast scorebug (elements live in index.html; styled from here) */
#mtop{background:linear-gradient(180deg,#0a1436e6,#0a1436b3)!important;border:1px solid #ffffff2b!important;border-top:0!important;border-radius:0 0 16px 16px!important;backdrop-filter:blur(10px);box-shadow:0 14px 34px #000a,inset 0 -2px 0 #ffb80088;padding:7px 14px!important}
#mh0{background:linear-gradient(135deg,#ff7a00,#ffb800);color:#241300!important;border-radius:8px;padding:2px 14px;font-weight:1000;box-shadow:0 4px 18px #ffb80055;letter-spacing:.03em;white-space:nowrap}
#mh1,#mh2{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:34vw;color:#fff}
#msg3{letter-spacing:.02em;text-shadow:0 3px 6px #000,0 0 34px #ffb80088!important}
/* loading overlay polish (created by index.html ld3()) */
#ld3{background:radial-gradient(ellipse at 50% -10%,#2a6bff40,transparent 55%),radial-gradient(circle at 50% 32%,#123a24,#030b06 72%)!important}
#ld3b{background:linear-gradient(90deg,#19c37d,#7be495,#ffd23f)!important;border-radius:99px;box-shadow:0 0 18px #38d56f88;transition:width .35s ease}
#ld3t{text-shadow:0 4px 22px #000}
button:focus-visible,.li:focus-visible,.cc:focus-visible{outline:2px solid #ffb800;outline-offset:2px}
/* short landscape phones: whole menu fits without scrolling */
@media(max-height:540px){.mn{padding-top:2px}.mn .hd{margin-bottom:6px}.mn .hd b{font-size:18px}
.mcard{min-height:0;padding:14px 18px}.mcard h2{font-size:26px;margin-bottom:4px}.mcard .msub{display:none}
.mchips{margin-bottom:10px}.mchips span{padding:2px 9px;font-size:10px}.org{padding:10px 22px;font-size:15px}
.li{padding:8px 12px;margin-bottom:7px}.li i{width:32px;height:32px;font-size:16px;border-radius:9px}.li b{font-size:14px}}
@media(prefers-reduced-motion:reduce){.mn,.mcard,.li,.mdl>div,.sp .lg,.mn .hd b,.mcard .tg,.sp h1 b{animation:none!important}.org,.li,.cc{transition:none}}
/* ===== Unified identity: deep pitch green / gold / navy / white.
   Every surface below layers the generated stadium moment (art3) under a
   contrast overlay, so no screen in this file sits on a flat fill. ===== */
:root{--fc3:url("${art3}")}
.bg3,.sp,.scn{background:linear-gradient(180deg,rgba(4,18,38,.66),rgba(3,26,16,.9)),var(--fc3) center/cover no-repeat,#07122e}
.mn,.cr{background:linear-gradient(180deg,rgba(5,22,44,.84),rgba(3,30,18,.92)),var(--fc3) center top/cover no-repeat,#07122e;border:1px solid rgba(255,184,0,.35);border-radius:22px;padding:14px;box-shadow:inset 0 1px 0 #ffffff2a,0 22px 54px #000a}
.mn .mut,.cr .mut{color:#c7d6f2}
.mcard{background:linear-gradient(180deg,rgba(5,22,44,.28),rgba(3,26,16,.9) 82%),var(--fc3) center/cover no-repeat,#0a2a4a;border-color:rgba(255,184,0,.55)}
.mcard h2{color:#fff}.mcard .msub{color:#eaf2ff}
.li,.cc,.fm,.mdl>div,.pn3{background:linear-gradient(160deg,rgba(10,28,68,.9),rgba(4,42,24,.93)),var(--fc3) center/cover no-repeat,#0a1c44;border:1px solid rgba(123,228,149,.35)}
.cc:nth-child(3n){background-position:center,bottom}.cc:nth-child(3n+1){background-position:center,top}
.cc small,.li small,.fm label,.cr .tp small{color:#c7d6f2}
.cc.on,.mdl .po.on{border-color:#ffb800}
.li i{background:radial-gradient(circle at 32% 28%,#ffffff55,transparent 55%),linear-gradient(150deg,#128a4c,#07122e);border-color:rgba(255,184,0,.6);color:#ffe9a8}
.org,.seg button.on{color:#2a1a00}
.cr .tp .dk,.bt .dk{background:linear-gradient(160deg,rgba(10,28,68,.88),rgba(4,42,24,.92)),var(--fc3) center/cover no-repeat,#0a1c44;border:1px solid rgba(255,184,0,.5);color:#fff;border-radius:10px;font-family:inherit;font-weight:800;cursor:pointer}
.lgs button,.seg button{background:linear-gradient(160deg,rgba(10,28,68,.9),rgba(4,42,24,.93)),var(--fc3) center/cover no-repeat,#0a1c44;border:1px solid rgba(123,228,149,.4);color:#eaf2ff}
.lgs button.on{background:linear-gradient(135deg,#ffb800,#ffe9a8);color:#2a1a00;border-color:#ffb800}
.srch,.fm input,.fm select,.fm .pk{background:linear-gradient(160deg,rgba(7,18,46,.94),rgba(4,42,24,.94)),var(--fc3) center/cover no-repeat,#07122e!important;border-color:rgba(123,228,149,.45)!important;color:#fff!important}
.mdl{background:linear-gradient(180deg,rgba(4,18,38,.78),rgba(3,26,16,.9)),var(--fc3) center/cover no-repeat}
.mdl .po{background:linear-gradient(160deg,rgba(13,90,52,.82),rgba(7,18,46,.92)),var(--fc3) center/cover no-repeat,#0a1c44;border-color:rgba(123,228,149,.4);color:#fff}
.ppr{background:radial-gradient(circle at 50% -10%,rgba(255,184,0,.35),transparent 55%),repeating-linear-gradient(90deg,rgba(13,107,56,.07) 0 46px,rgba(255,255,255,0) 46px 92px),linear-gradient(180deg,#fffbe8,#f3ead2);border:2px solid #ffb800;box-shadow:0 18px 44px #0009,inset 0 0 0 4px rgba(13,107,56,.18)}
.ppr h3{color:#06351f;border-bottom-color:#ffb800}
.scn .qb{background:linear-gradient(180deg,#fffbe8,#f3ead2);color:#07122e}
.scn .an button{background:linear-gradient(160deg,rgba(10,28,68,.9),rgba(4,42,24,.93)),var(--fc3) center/cover no-repeat,#0a1c44;border-color:rgba(255,184,0,.55);color:#fff}
.sp .lg{background:radial-gradient(circle at 35% 28%,rgba(255,233,168,.55),transparent 58%),linear-gradient(150deg,#128a4c,#07122e);color:#ffe9a8}
.sp small{color:#c7d6f2}
.pn3{border-radius:16px;color:#fff}.pn3 .card{background:linear-gradient(160deg,rgba(10,28,68,.92),rgba(4,42,24,.94)),var(--fc3) center/cover no-repeat,#0a1c44}
.seg{background:linear-gradient(160deg,rgba(7,18,46,.72),rgba(4,42,24,.78)),var(--fc3) center/cover no-repeat;border:1px solid rgba(255,184,0,.3);border-radius:14px;padding:7px}
#ckshape{background:linear-gradient(160deg,rgba(10,28,68,.92),rgba(4,42,24,.94)),var(--fc3) center/cover no-repeat!important;border-color:rgba(255,184,0,.45)!important}
#ckpv{background:linear-gradient(180deg,rgba(5,22,44,.35),rgba(3,26,16,.72)),var(--fc3) center/cover no-repeat!important}
@media(max-height:540px){.mn,.cr{padding:8px 10px;border-radius:16px}}
.mcard .mfig{position:absolute;left:6px;bottom:0;height:min(238px,92%);z-index:1;pointer-events:none;filter:drop-shadow(0 10px 18px rgba(0,0,0,.55))}
.mcard .mfig svg{display:block;height:100%;width:auto}
.mcard>*:not(.mfig){position:relative;z-index:2}
.mcard:after{font-size:64px;left:14px;top:10px}
@media (orientation:landscape) and (max-height:540px){
 .mn .gr{grid-template-columns:1.25fr 1fr}
 .mcard{min-height:0;padding:14px 18px}
 .mcard .mfig{height:min(196px,94%)}
 .mcard h2{font-size:26px}
 .li{padding:8px 12px;margin-bottom:7px}
 .li i{width:34px;height:34px;flex:none}
 .li b,.li small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .li>div{min-width:0}
}
@media(max-width:520px){.mn,.cr{padding:10px}}

`;
document.head.appendChild(st);

/* ---------- splash ---------- */
function splash(){
 try{if(window.__el6Intro||sessionStorage.getItem('el6_intro_done')==='1')return}catch(e){}
 const d=document.createElement('div');d.className='sp';
 d.innerHTML=`<div class="lg">★</div><h1>كن أسطورة<b>لاعب</b></h1><small>BE A LEGEND</small><div class="ld"><i></i></div><p>اضغط في أي مكان للبدء</p>`;
 d.onclick=()=>{d.remove();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}};
 document.body.appendChild(d)}

/* ---------- main menu ---------- */
window._oldHome=window.homeScreen;
window.homeScreen=function(){
 $('#nav').style.display='none';$('#nav2').style.display='none';
 try{const f=document.getElementById('lifeFab');if(f)f.style.display=''}catch(_){}
 if(window.hideTopbar)hideTopbar(); /* v16: panel must not cover menu cards */
 document.body.classList.remove('hubOn');
 const has=!!S;
 const kitCol=has?myClub().kit:'#0d6b38'; /* v16: figure wears chosen club kit, not default green */
 app.innerHTML=`<div class="mn"><div class="hd"><b>★ كن أسطورة</b><span>${typeof U!=='undefined'&&U?'🪙 '+U.coins.toLocaleString('en-US'):''}</span></div>
 <div class="gr"><div class="mcard"><div class="mfig"><svg viewBox="0 0 100 140" aria-hidden="true"><path d="M30 40 L15 68 L21 73 L32 54 Z" fill="#c98a63"/><path d="M70 40 L85 68 L79 73 L68 54 Z" fill="#c98a63"/><path d="M31 34 L17 52 L25 58 L33 47 Z" fill="${kitCol}"/><path d="M69 34 L83 52 L75 58 L67 47 Z" fill="${kitCol}"/><path d="M32 96 L45 96 L44 119 L33 119 Z" fill="#c98a63"/><path d="M55 96 L68 96 L67 119 L56 119 Z" fill="#c98a63"/><path d="M33 117 L44 117 L44 131 L33 131 Z" fill="${kitCol}"/><path d="M56 117 L67 117 L67 131 L56 131 Z" fill="${kitCol}"/><path d="M31 131 L45 131 L47 138 L29 138 Z" fill="#10151c"/><path d="M55 131 L69 131 L71 138 L53 138 Z" fill="#10151c"/><path d="M27 76 L73 76 L71 99 L55 99 L50 87 L45 99 L29 99 Z" fill="#141c2e"/><path d="M30 31 Q50 25 70 31 L74 79 L26 79 Z" fill="${kitCol}"/><path d="M26 62 L74 62 L74 70 L26 70 Z" fill="#ffd23f" opacity=".85"/><path d="M42 28 L50 38 L58 28 L54 26 L50 31 L46 26 Z" fill="#ffd23f"/><text x="50" y="58" text-anchor="middle" font-size="21" font-weight="900" fill="#ffffff">6</text><rect x="45" y="22" width="10" height="8" fill="#c98a63"/><circle cx="50" cy="15" r="11" fill="#c98a63"/><path d="M39 14 Q40 3 50 3 Q61 3 61 14 Q56 8 50 8 Q44 8 39 14 Z" fill="#1c1410"/></svg></div><span class="tg">مباراة عادية • 3D</span><h2>ادخل الملعب</h2><p class="msub">مباراة سريعة بتحكم FC Mobile — مراوغة، باور شوت، وكورة منحنية.</p><div class="mchips"><span>⚽ ملعب 3D كامل</span><span>🎮 أزرار لمس احترافية</span><span>📺 أجواء بث مباشر</span></div><button class="org" id="mq1">ابدأ المباراة ▶</button></div>
 <div><div class="li" id="mn1"><i>★</i><div><b>${has?'كمّل مسيرتك':'مهنة لاعب'}</b><small>${has?S.name+' • '+myClub().name:'نجمك وتشكيلتك وتطويرك'}</small></div><span class="chev">‹</span></div>
 <div class="li" id="mn2"><i>🏆</i><div><b>الكأس</b><small>كأس الأساطير • خروج المغلوب</small></div><span class="chev">‹</span></div>
 <div class="li" id="mn3"><i>🎯</i><div><b>التدريب</b><small>مهارات وتسديد</small></div><span class="chev">‹</span></div>
 <div class="li" id="mn4"><i><svg viewBox="0 0 40 44" width="19" height="21" style="vertical-align:-4px" aria-hidden="true"><path d="M20 3 L35 8 V20 C35 29 28 35 20 39 C12 35 5 29 5 20 V8 Z" fill="#0e5c36" stroke="#ffd23f" stroke-width="2.4"/><path d="M20 12 L22.4 17.6 L29.4 17.9 L23.9 22.1 L25.9 28.9 L20 24.9 L14.1 28.9 L16.1 22.1 L10.6 17.9 L17.6 17.6 Z" fill="#ffd23f"/></svg></i><div><b>الفريق والباكات</b><small>التشكيلة، المتجر، المهام</small></div><span class="chev">‹</span></div></div></div>
 <div class="mut" style="margin-top:14px;font-size:12px;text-align:center">${has?(S.name+' • '+myClub().name+' • الموسم '+S.season+' • الجولة '+((S.week||0)+1)+' • $'+(S.money||0).toLocaleString('en-US')):'لا توجد مسيرة بعد — ابدأ من «مهنة لاعب»'}<br>أسماء الأندية للتعريف فقط وبدون شعارات • لاعبون خياليون • مجانية بالكامل</div></div>`;
 $('#mq1').onclick=()=>quickSetup();
 $("#mn1").onclick=()=>{if(S){S.tab='hub';render()}else if(window.__anySlot&&window.__anySlot())slotsUI();else createFlow()};
 $("#mn2").onclick=cupScreen;$("#mn3").onclick=drillsScreen;$("#mn4").onclick=window._oldHome;
};

/* ---------- create career ---------- */
let CF={lg:'all',q:'',club:null,name:'',nat:NATS[0],pos:'RW'};
const POSG=[['هجوم',[['RW','جناح أيمن'],['LW','جناح أيسر'],['ST','رأس حربة']]],['وسط',[['CAM','صانع ألعاب'],['DM','ارتكاز'],['CM','محور']]],['دفاع',[['RB','ظهير أيمن'],['LB','ظهير أيسر'],['CB','قلب دفاع']]],['حارس',[['GK','حارس مرمى']]]];
function lows(){const ks=CF.lg==='all'?Object.keys(LG):[CF.lg];let a=[];ks.forEach(k=>LG[k].c[2].forEach(n=>a.push({k,n,o:ovrOfName(n)})));return a}
window.createFlow=window.renderStart=function(){
 if(window.hideTopbar)hideTopbar();
 try{['lifeFab','lifeMenu'].forEach(id=>{const e=document.getElementById(id);if(e)e.style.display='none'})}catch(_){} /* v17: زر الحياة الواحد */
 $('#nav').style.display='none';$('#nav2').style.display='none';
 const q=CF.q.trim(),list=lows().filter(c=>!q||c.n.includes(q));
 app.innerHTML=`<div class="cr"><div class="tp"><button class="dk" style="padding:9px 16px;font-size:14px" id="bk">‹ رجوع</button><div><h2>اختر ناديك</h2><small>الخطوة 1 / 3</small></div></div>
 <div class="lgs"><button data-l="all" class="${CF.lg==='all'?'on':''}">الكل</button>${Object.keys(LG).map(k=>`<button data-l="${k}" class="${CF.lg===k?'on':''}">${LG[k].n}</button>`).join('')}</div>
 <input class="srch" id="sq" placeholder="ابحث عن نادٍ..." value="${CF.q}" style="user-select:text">
 <div class="cg">${list.map(c=>`<div class="cc ${CF.club&&CF.club.n===c.n?'on':''}" data-n="${c.n}" data-k="${c.k}"><div style="display:flex;justify-content:center;margin-bottom:6px">${clubBadge({kit:col(c.n),name:c.n},44)}</div>${c.n}<small>${LG[c.k].t[2]} • OVR ${c.o}</small></div>`).join('')}</div>
 <div class="mut" style="font-size:11px;margin:8px 0">في مهنة لاعب تبدأ من الدرجة الأخيرة في الدوري وتصعد بأدائك.</div>
 <div class="bt"><button class="org" id="nx" ${CF.club?'':'disabled'}>التالي: ${CF.club?CF.club.n:'اختر نادي'} ▶</button><button class="dk" id="rn">🎲 عشوائي</button></div></div>`;
 app.querySelectorAll('.lgs button').forEach(b=>b.onclick=()=>{CF.lg=b.dataset.l;createFlow()});
 const si=$('#sq');si.oninput=()=>{CF.q=si.value;const p=si.selectionStart;createFlow();const n=$('#sq');n.focus();n.setSelectionRange(p,p)};
 app.querySelectorAll('.cc').forEach(c=>c.onclick=()=>{CF.club={n:c.dataset.n,k:c.dataset.k};createFlow()});
 $('#rn').onclick=()=>{const a=lows();const c=a[Math.floor(Math.random()*a.length)];CF.club={n:c.n,k:c.k};createFlow()};
 $('#nx').onclick=form;$('#bk').onclick=()=>{S?render():homeScreen()}};
function posName(k){return POS[k].n}
function form(){
 const L=LG[CF.club.k];
 try{window.__kitNow=col(CF.club.n);window.__kitName=CF.club.n;window.__numNow=(typeof SLOT!=='undefined'&&SLOT&&SLOT[CF.pos]!=null)?SLOT[CF.pos]:9}catch(e){}
 app.innerHTML=`<div class="cr" style="max-width:640px"><div class="tp"><button class="dk" style="padding:9px 16px;font-size:14px" id="bk">‹ رجوع</button><div><h2>بيانات اللاعب</h2><small>الخطوة 2 / 3</small></div></div>
 <div class="fm"><label>اكتب اسم لاعبك</label><input id="nm" maxlength="18" placeholder="اسم اللاعب" value="${CF.name}" style="user-select:text">
 <div class="g2"><div><label>الدولة</label><select id="nt">${NATS.map(n=>`<option value="${n}" ${n===CF.nat?'selected':''}>${natName(n)}</option>`).join('')}</select></div><div><label>الدوري</label><div class="pk">🏆 ${L.t[2]} • ${L.n}</div></div></div>
 <label>النادي</label><div class="pk">${CF.club.n}</div>
 <label>المركز</label><div class="pk" id="pp">${posName(CF.pos)} <b style="background:#ffb800;color:#2a1a00;border-radius:4px;padding:0 6px;font-size:11px">${CF.pos}</b></div>
 <div class="mut" style="font-size:12px;margin:12px 0">في مهنة لاعب تبدأ من الدرجة الأخيرة فقط ولا يمكنك اللعب مع أندية الدرجة الممتازة في البداية.</div>
 <button class="org" id="go" style="width:100%">ابدأ مسيرتي ▶</button></div></div>`;
 $('#bk').onclick=createFlow;
 {const A=window.AVATAR;A.on=true;const sv=()=>{try{localStorage.setItem(AVK,JSON.stringify(A))}catch(_){}};
  const sw=(id,arr,key)=>arr.map(c=>`<div class="chip ${c===A[key]?'on':''}" data-k="${c}" style="background:${c};width:38px;height:38px;padding:0"></div>`).join('');
  $('#go').insertAdjacentHTML('beforebegin',`<div id="ckshape" style="border:1px solid #2a3f8a;border-radius:12px;padding:10px;margin:10px 0;background:#0c1840"><b>🧍 شكل لاعبك (يظهر في المباراة)</b>
  <canvas id="ckpv" style="width:100%;height:270px;display:block;background:#0a1020;border-radius:10px;margin:8px 0"></canvas>
  <label>لون البشرة</label><div class="chips" id="cksk">${sw('',SKINS,'skin')}</div>
  <label>لون الشعر</label><div class="chips" id="ckhr">${sw('',HAIRS,'hair')}</div>
  <label>قصة الشعر</label><div class="chips" id="ckst">${['كلاسيك','تدريج قصير','حليق','أفرو','موهوك','طويل','كيرلي'].map((n,i)=>`<div class="chip ${i===A.style?'on':''}" data-k="${i}">${n}</div>`).join('')}</div>
  <label>الطول <b id="ckhv" style="color:#7de5ff">${Math.round((A.h||1)*180)} سم</b></label><input type="range" id="ckh" min="165" max="200" step="1" value="${Math.round((A.h||1)*180)}" style="width:100%;accent-color:#26c06a">
  <label>البنية <b id="ckbv" style="color:#7de5ff">${(A.b||1)<.95?'نحيف':((A.b||1)>1.05?'قوي':'عادي')}</b></label><input type="range" id="ckb" min=".8" max="1.15" step=".01" value="${A.b||1}" style="width:100%;accent-color:#26c06a">
  <div class="chips" id="cksum" style="justify-content:center;margin-top:6px"></div></div>`);
  const pick=(id,key,num)=>$(id).onclick=e=>{const c=e.target.closest('[data-k]');if(!c)return;A[key]=num?+c.dataset.k:c.dataset.k;$(id).querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===c));sv()};
  let apT=0,stopAp=null;const apv=$('#ckpv');
  const apDraw=()=>{clearTimeout(apT);apT=setTimeout(()=>{try{if(stopAp)stopAp();stopAp=(window.G3D&&G3D.ready&&apv)?G3D.preview(apv,{...A,on:true},col(CF.club.n)):null /* v16: preview in chosen club kit, not default green */}catch(e){}},160)};
  const shp=$('#ckshape');if(shp)shp.addEventListener('click',()=>setTimeout(apDraw,30));
  pick('#cksk','skin');pick('#ckhr','hair');pick('#ckst','style',1);
  const ckSum=()=>{const e=$('#cksum');if(!e)return;const cm=Math.round((A.h||1)*180),bd=(A.b||1)<.95?'نحيف':((A.b||1)>1.05?'قوي':'عادي');e.innerHTML=`<div class="chip on">الطول ${cm} سم</div><div class="chip on">${bd}</div><div class="chip on">رقم ${window.__numNow||9}</div><div class="chip on" style="background:${col(CF.club.n)};color:#08140c">طقم ${CF.club.n}</div>`};$('#ckh').oninput=e=>{const cm=+e.target.value;A.h=cm/180;$('#ckhv').textContent=cm+' سم';ckSum();sv();apDraw()};$('#ckb').oninput=e=>{A.b=+e.target.value;$('#ckbv').textContent=(A.b<.95?'نحيف':(A.b>1.05?'قوي':'عادي'));ckSum();sv();apDraw()};ckSum();
  let apTry=0;const apWait=()=>{const G=window.G3D;
   if(G&&G.ready)return apDraw();
   if(G&&G.load&&!G._p){try{const pr=G.load();if(pr&&pr.then)pr.then(()=>apDraw()).catch(()=>{if(apv)apv.style.display='none'})}catch(e){}}
   if(apTry++<50)return setTimeout(apWait,300);
   if(apv&&!G)apv.style.display='none'};
  setTimeout(apWait,150);window.__stopAp=()=>{try{stopAp&&stopAp()}catch(e){}}}
 $('#nm').oninput=e=>CF.name=e.target.value;$('#nt').onchange=e=>CF.nat=e.target.value;
 $('#pp').onclick=()=>{const m=document.createElement('div');m.className='mdl';m.innerHTML=`<div><h4 style="text-align:center;font-size:15px">اختر المركز</h4>${POSG.map(([g,a])=>`<h4>${g}</h4><div class="pg">${a.map(([k,n])=>`<div class="po ${k===CF.pos?'on':''}" data-k="${k}"><span>${n}</span><em>${k}</em></div>`).join('')}</div>`).join('')}</div>`;m.onclick=e=>{const o=e.target.closest('.po');if(o){CF.pos=o.dataset.k;m.remove();form()}else if(e.target===m)m.remove()};document.body.appendChild(m)};
 $('#go').onclick=()=>{CF.name=$('#nm').value.trim();if(!CF.name)return toast('اكتب اسم اللاعب أولاً');startSigning()}}
function startSigning(){
 try{const nmEl=document.getElementById('nm');const v=nmEl&&nmEl.value.trim();if(v)CF.name=v;
  const ntEl=document.getElementById('nt');if(ntEl&&ntEl.value)CF.nat=ntEl.value}catch(e){}
 if(!CF.club||!CF.name){try{toast(!CF.club?'اختر ناديك أولاً':'اكتب اسم اللاعب أولاً')}catch(e){}return}
 try{CF.wage=(window.__bgWage?window.__bgWage():200)}catch(e){CF.wage=200}
 if(window.openNego){
  try{
   const look=(()=>{try{return window.AVATAR||{}}catch(e){return{}}})();
   window.openNego({mode:'sign',club:CF.club.n,league:LG[CF.club.k].n,name:CF.name,nat:CF.nat,pos:CF.pos,wage:(CF.wage||200),kit:col(CF.club.n),look:look,
    done:(w)=>{startCareer();try{if(typeof S!=='undefined'&&S&&w){S.wage=w;save()}}catch(e){}}});
   return;
  }catch(e){window.__signErr=String(e&&e.message||e)}
 }
 contract();
}
function contract(){
 const L=LG[CF.club.k],y=2026;
 app.innerHTML=`<div class="cr"><div class="ppr"><h3>عقد لاعب محترف</h3><div style="font-size:13px;margin:8px 0">أنا اللاعب <b>${CF.name}</b> أتعهد باللعب لصالح نادي <b>${CF.club.n}</b> وفق الشروط التالية:</div>
 ${[['اللاعب',CF.name],['الدولة',natName(CF.nat)],['النادي',CF.club.n],['الدوري',L.t[2]+' - '+L.n],['المركز',posName(CF.pos)],['مدة العقد','موسم '+y+'/'+(y+1)],['قيمة الصفقة','انتقال حر'],['الراتب','$'+(CF.wage||200)+' أسبوعياً']].map(([a,b])=>`<div class="r"><span>${a}</span><b>${b}</b></div>`).join('')}
 <div style="margin-top:10px;font-size:12px">التوقيع</div><div class="sig" id="sg"><svg viewBox="0 0 300 90"><path d="M10 60 C 40 10, 60 90, 90 40 S 130 20, 150 60 S 190 80, 215 35 S 260 40, 290 20"/></svg></div></div>
 <div class="bt" style="max-width:640px;margin:10px auto"><button class="org" id="sn" style="flex:1">وقّع العقد ✍</button><button class="dk" id="cx">إلغاء</button></div></div>`;
 $('#cx').onclick=form;
 $('#sn').onclick=()=>{$('#sg').classList.add('go');$('#sn').disabled=true;setTimeout(()=>{startCareer()},1700)}}
function startCareer(){
 applyLeague(CF.club.k);
 const L=LG[CF.club.k];let idx=L.c[2].indexOf(CF.club.n);
 if(idx<0)idx=0;
 newCareer(CF.name,CF.pos,CF.nat,undefined,16+idx);
 S.league=CF.club.k;
 /* لو الاسم مش في مكانه لأي سبب، النادي المختار هو اللي يتكتب — مش نادي تاني */
 if(S.clubs[S.club].name!==CF.club.n){const found=S.clubs.find(c=>c.tier===2&&c.name===CF.club.n);
  if(found)S.club=found.id;else S.clubs[S.club].name=CF.club.n}
 S.clubs.forEach(c=>{if(c.tier===2)c.str=ovrOfName(c.name)});
 {const ki=kitOf(CF.club.n);const mc=S.clubs[S.club];mc.kit=ki.pri;mc.kit2=ki.sec;mc.pat=ki.pat;mc.shorts=ki.shorts}
 S.identity={name:CF.name,club:CF.club.n,league:CF.club.k};
 startSeason();
 try{if(window.__bgEffect)window.__bgEffect(S)}catch(e){}
 S.log.push('['+S.year+'] '+CF.name+' ('+CF.nat+') يوقع مع '+CF.club.n+' في '+L.t[2]+(S.bg?(' — الخلفية: '+(window.__bgOf?window.__bgOf(S.bg)[1]:'')):''));save();
 const bgQ={academy:'مؤتمر صحفي • طالع من أكاديمية '+CF.club.n+' نفسها — إيه اللي هتضيفه للفريق الأول؟',
  street:'مؤتمر صحفي • جاي من شوارع الحي — إيه اللي هيخليك تستحمل الاحتراف؟',
  family:'مؤتمر صحفي • ابن لاعب معروف — الضغط عليك أكتر من أي ناشئ، هتتعامل معاه إزاي؟',
  abroad:'مؤتمر صحفي • راجع من برّه بدري — ليه اخترت الدوري ده بالتحديد؟'}[S.bg]||('مؤتمر صحفي • ما شعورك بعد التوقيع مع '+CF.club.n+'؟');
 const toHub=()=>pressScene({q:bgQ,a:[['سعيد جداً وسأقدم كل ما عندي',{m:6,f:1}],['جئت لأكون النجم الأول هنا',{m:-2,f:4}],['سأحترم المدرب وأتعلم من زملائي',{m:5,f:1}]]},()=>{S.tab='hub';render()});
 try{
  if(window.playCine)window.playCine({name:CF.name,club:CF.club.n,pos:(typeof posName==='function'?posName(CF.pos):CF.pos),
   bgText:(window.__bgText?window.__bgText():'')},toHub);
  else toHub();
 }catch(e){toHub()}
}

window.__cc={CF:function(){return CF},form:form,contract:contract,startCareer:startCareer,startSigning:startSigning};
/* ---------- press conference scene ---------- */
function pressScene(P,done){
 // Prefer the actual Three.js press room; keep the SVG only as a safe fallback.
 if(window.openPress3D){
  const answers=(P.a||[]).map(a=>[a[0],{xp:6,media:a[1].f||0,fans:0,board:0,morale:a[1].m||0,kind:'calm'}]);
  try{return window.openPress3D({questions:[{who:'صحفي — المؤتمر الرسمي',q:String(P.q||'سؤال من الصحافة'),a:answers}],done:done});}
  catch(err){window.__press3DFallback=String(err&&err.message||err);}
 }
 const d=document.createElement('div');d.className='scn';
 const person=(x,shirt,hair)=>`<g transform="translate(${x},0)"><rect x="-34" y="250" width="68" height="150" rx="16" fill="${shirt}"/><circle cx="0" cy="215" r="34" fill="#e0ac69"/><path d="M-34 205 Q0 160 34 205 L34 195 Q0 150 -34 195Z" fill="${hair}"/></g>`;
 let pd='';for(let i=0;i<90;i++)pd+=`<circle cx="${(i*47)%720}" cy="${18+(i*29)%86}" r="${1.5+(i%3)}" fill="${['#ffe9a8','#fff','#7be495','#ffd23f'][i%4]}" opacity=".75"/>`;
 d.innerHTML=`<div class="qb">🎙️ ${P.q}</div><svg viewBox="0 0 720 420" preserveAspectRatio="xMidYMax meet"><rect width="720" height="420" fill="#07122e"/><rect width="720" height="118" fill="#0a1c44"/>${pd}<rect y="118" width="720" height="6" fill="#ffb800"/><polygon points="0,420 720,420 600,250 120,250" fill="#0a5a34"/><polygon points="0,420 180,420 300,250 120,250" fill="#0d6b38"/><polygon points="360,420 540,420 480,250 390,250" fill="#0d6b38"/><g fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width="3"><ellipse cx="360" cy="392" rx="120" ry="30"/><line x1="360" y1="250" x2="360" y2="420"/></g><rect x="150" y="10" width="420" height="110" rx="10" fill="#07122e" fill-opacity=".55" stroke="#ffb800" stroke-opacity=".6"/>${[0,1,2,3,4].map(i=>`<path d="M${195+i*82} 22 h34 v24 q-17 16 -34 0z" fill="${i%2?'#128a4c':'#ffb800'}"/>`).join('')}
 ${person(80,'#2f5fb0','#222')}${person(640,'#8a3a63','#222')}
 <g><rect x="270" y="300" width="180" height="120" fill="#6a4423"/><rect x="250" y="292" width="220" height="16" rx="4" fill="#7a5230"/>
 <rect x="296" y="196" width="128" height="104" rx="30" fill="#2a8ae8"/><circle cx="360" cy="160" r="38" fill="#e0ac69"/><path d="M322 150 Q360 100 398 150 L398 140 Q360 92 322 140Z" fill="#2a1a10"/><circle cx="347" cy="160" r="4" fill="#222"/><circle cx="373" cy="160" r="4" fill="#222"/><path d="M345 175 q15 14 30 0" stroke="#222" stroke-width="3" fill="none"/><rect x="330" y="250" width="10" height="38" fill="#222"/><rect x="380" y="250" width="10" height="38" fill="#222"/></g></svg>
 <div class="an">${P.a.map((a,i)=>`<button data-i="${i}">${a[0]}</button>`).join('')}</div>`;
 d.querySelectorAll('.an button').forEach(b=>b.onclick=()=>{const e=P.a[+b.dataset.i][1];S.morale=cl(S.morale+e.m,0,100);S.fame+=e.f;if(e.fm)S.form=cl(S.form+e.fm,0,100);save();d.remove();toast('المؤتمر: معنويات '+(e.m>=0?'+':'')+e.m+' • شهرة +'+e.f);done&&done()});
 document.body.appendChild(d)}
window.pressScene=pressScene;

/* ---------- competitions sub-tabs ---------- */
const baseTable=window.rTable;
window.rTable=function(){
 const sub=S.sub||'table';
 const seg=`<div class="seg">${[['table','الترتيب'],['fix','الجدول'],['news','أخباري'],['trans','الانتقالات']].map(([k,n])=>`<button data-s="${k}" class="${sub===k?'on':''}">${n}</button>`).join('')}</div>`;
 if(sub==='table'){baseTable();app.insertAdjacentHTML('afterbegin',seg)}
 else{
  let body='';
  if(sub==='fix'){body=`<div class="pn nb"><table class="lt" style="font-size:13px"><tr style="color:#8d9bc4"><td>الجولة</td><td>المباراة</td><td>النتيجة</td></tr>${(S.fixtures||[]).map((f,i)=>{const o=S.clubs[f.opp]||{name:'—'},c=myClub(),played=i<S.week,res=played?(f.score?f.score[0]+' - '+f.score[1]:(f.res||'لُعبت')):'—';return `<tr class="${i===S.week?'me':''}"><td>${i+1}</td><td>${f.home?c.name+' - '+o.name:o.name+' - '+c.name}</td><td>${res}</td></tr>`}).join('')}</table></div>`} /* v17: النتيجة من score (كل مسارات اللعب) وللملعوب بس */
  else if(sub==='news'){body=`<div class="pn nb">${(S.log.slice(-15).reverse()).map(t=>`<div style="font-size:13px;margin:8px 0">• ${String(t).replace(/^\[\d+\]\s*/,'')}</div>`).join('')||'<div class="mut">لا أخبار</div>'}</div>`}
  else{if(!S.tOff||S.tOffWk!==S.week){const o=genOffers();S.tOff=o.map(f=>({cid:f.club.id,wage:f.wage,years:f.years,role:f.role}));S.tOffWk=S.week}
   const tl=S.tOff.map(f=>{const c=S.clubs[f.cid];if(!c)return'';const ri=roleInfo({club:c}),on=S.fav===f.cid;return `<div class="card" style="border-top:3px solid ${c.kit};margin:8px 0"><div class="row" style="gap:10px">${clubBadge(c,40)}<div style="flex:1"><b style="color:${c.kit}">${c.name}</b><div class="mut" style="font-size:12px">${TIERS[c.tier]} • قوة ${c.str} • ${f.years} مواسم</div></div><div style="text-align:left"><b class="pos">${fmtMoney(f.wage)}</b><div class="mut" style="font-size:11px">أسبوعياً</div></div></div><div style="display:flex;gap:6px;margin-top:8px;align-items:center"><span class="chip" style="color:${ri[1]}">${ri[0]}</span><button class="chip ${on?'on':''}" data-fav="${f.cid}" style="margin-right:auto">${on?'✓ مفضّل لنهاية الموسم':'☆ ضعه في المفضلة'}</button></div></div>`}).join('');
   body=`<div class="pn nb"><div style="background:linear-gradient(135deg,#0d6b38,#07122e);border:1px solid rgba(255,184,0,.5);border-radius:10px;padding:10px;font-size:13px;color:#9fe3c0;margin-bottom:10px">سوق الانتقالات: أندية مهتمة بك الآن. اختر نادياً مفضلاً ليظهر أول عرض في نهاية الموسم، والانتقال الرسمي يتم عند انتهاء العقد.</div><div style="font-size:13px;margin-bottom:6px">عقدك الحالي: ${myClub().name} • ${S.contract} موسم متبقي • راتب ${fmtMoney(S.wage)} أسبوعياً</div>${tl||'<div class="mut">لا توجد أندية مهتمة بعد. ارفع تقييمك وشهرتك.</div>'}</div>`;if(0){body=`<div class="pn nb"><div style="background:linear-gradient(135deg,#0d6b38,#07122e);border:1px solid rgba(255,184,0,.5);border-radius:10px;padding:10px;font-size:13px;color:#9fe3c0;margin-bottom:10px">سوق الانتقالات مفتوح في نهاية كل موسم — تأتيك العروض حسب تقييمك ووكيلك</div><div style="font-size:13px">عقدك الحالي: ${myClub().name} • ${S.contract} موسم متبقي • راتب ${fmtMoney(S.wage)} أسبوعياً</div></div>`}}
  app.innerHTML=`${seg}${body}`;
 }
 app.querySelectorAll('.pn').forEach(e=>e.classList.add('pn3'));
 app.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{S.sub=b.dataset.s;rTable()});
 app.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>{const v=+b.dataset.fav;S.fav=S.fav===v?null:v;if(window.save)save();rTable()});
 if(window.topbar)topbar()};
window.rTable=window.rTable;

const _ar=window.applyResult;
window.applyResult=function(fx,opp,tg,og,M,res){fx.res=fx.home?tg+' - '+og:og+' - '+tg;return _ar(fx,opp,tg,og,M,res)};

/* start */
splash();homeScreen();
})();
/* ---------- multi-career slots UI ---------- */
window.__anySlot=function(){try{for(let i=1;i<=3;i++){if(slotRead(i))return true}}catch(e){}return false};
window.slotsUI=function(){
 $('#nav').style.display='none';$('#nav2').style.display='none';
 const act=slotAct();
 app.innerHTML=`<div class="cr" style="max-width:640px"><div class="tp"><button class="dk" style="padding:9px 16px;font-size:14px" id="sbk">‹ رجوع</button><div><h2>المسيرات</h2><small>ثلاث مسيرات مستقلة</small></div></div>
 ${[1,2,3].map(i=>{const m=slotMeta(slotRead(i));const cur=i===act;return `<div class="fm" style="margin-bottom:10px;border:1px solid ${cur?'#ffb800':'#2a3f8a'}"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><b>المسيرة ${i}</b> ${cur?'<span class="tg" style="font-size:11px">الحالية</span>':''}<div class="mut" style="font-size:12px">${m?(m.name+' • '+m.club+' • الموسم '+m.season+' • الجولة '+m.week+' • '+m.goals+' هدف'):'خانة فارغة'}</div></div>
 <div style="display:flex;gap:6px">${m&&!cur?`<button class="org" data-open="${i}" style="padding:8px 12px;font-size:13px">فتح</button>`:''}${!m?`<button class="org" data-new="${i}" style="padding:8px 12px;font-size:13px">ابدأ</button>`:''}${m&&!cur?`<button class="dk" data-del="${i}" style="padding:8px 12px;font-size:13px">حذف</button>`:''}</div></div></div>`}).join('')}
 <div class="mut" style="font-size:12px;text-align:center">كل مسيرة تحفظ تقدمها لوحدها. الحذف نهائي.</div></div>`;
 $('#sbk').onclick=()=>{try{if(S)render();else homeScreen()}catch(e){}};
 app.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{try{slotSwitch(+b.dataset.open)}catch(e){}});
 app.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>{const i=+b.dataset.new;if(confirm('ابدأ مسيرة جديدة في الخانة '+i+'؟')){try{slotNewIn(i)}catch(e){}}});
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{const i=+b.dataset.del;if(confirm('حذف المسيرة في الخانة '+i+' نهائياً؟')){try{slotDelete(i)}catch(e){}}});
};
(function(){const oldCF=window.createFlow;
 window.createFlow=function(){oldCF.apply(this,arguments);
  try{const act=slotAct();const bar=document.createElement('div');bar.className='fm';bar.style.marginBottom='10px';
   bar.innerHTML='<div class="mut" style="font-size:12px;margin-bottom:6px">الخانة: أكمل مسيرة موجودة أو ابدأ في خانة فارغة</div><div style="display:flex;gap:6px">'+[1,2,3].map(i=>{const m=slotMeta(slotRead(i));return '<button class="chip '+(i===act?'on':'')+'" data-sl="'+i+'" style="flex:1;font-size:12px;padding:8px 4px;line-height:1.5">'+(m?('مسيرة '+i+'<br><small>'+m.name+'</small>'):('خانة '+i+'<br><small>فارغة</small>'))+'</button>'}).join('')+'</div>';
   const cr=app.querySelector('.cr');if(cr)cr.insertBefore(bar,cr.firstChild);
   bar.querySelectorAll('[data-sl]').forEach(b=>b.onclick=()=>{const i=+b.dataset.sl;const m=slotMeta(slotRead(i));
    if(m&&i!==slotAct())return slotSwitch(i);
    if(i!==slotAct()){slotSetAct(i);toast('ستبدأ المسيرة في الخانة '+i);createFlow()}else toast('هذه هي الخانة الحالية')});
  }catch(e){window.__slotBarErr=String(e&&e.message||e)}}})();
(function(){const old=window.rHub;if(typeof old!=='function')return;
 window.rHub=function(){old.apply(this,arguments);try{
  if(document.getElementById('slotsBtn'))return;
  const b=document.createElement('button');b.className='dk';b.id='slotsBtn';b.textContent='🗂️ المسيرات';b.style.cssText='width:100%;margin:10px 0';
  b.onclick=slotsUI;app.appendChild(b)}catch(e){}};})();
