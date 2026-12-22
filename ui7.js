/* ui7: 3D negotiation room. CC0 room asset, original dialogue. Optional save fields only. */
(function(){
const css=document.createElement('style');css.textContent=`
#ng7{--fc-trophy:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%201200%20700%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23071633%27%2F%3E%3Cstop%20offset%3D%27.55%27%20stop-color%3D%27%230b2a4a%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%27g%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23ffffff%27%20stop-opacity%3D%27.95%27%2F%3E%3Cstop%20offset%3D%27.35%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%27.45%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%270%27%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%27p%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%231b8244%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3Cpattern%20id%3D%27c%27%20width%3D%2716%27%20height%3D%2712%27%20patternUnits%3D%27userSpaceOnUse%27%3E%3Ccircle%20cx%3D%274%27%20cy%3D%274%27%20r%3D%272.6%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.55%27%2F%3E%3Ccircle%20cx%3D%2712%27%20cy%3D%279%27%20r%3D%272.6%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.5%27%2F%3E%3C%2Fpattern%3E%3C%2Fdefs%3E%3Crect%20width%3D%271200%27%20height%3D%27700%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cpolygon%20points%3D%27110%2C105%20430%2C360%2040%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Cpolygon%20points%3D%271090%2C105%201160%2C360%20770%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%3E%3Crect%20x%3D%2772%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%271052%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Ccircle%20cx%3D%2792%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27128%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271072%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271108%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3C%2Fg%3E%3Crect%20x%3D%270%27%20y%3D%27168%27%20width%3D%271200%27%20height%3D%27168%27%20fill%3D%27%230b1e3f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27178%27%20width%3D%271200%27%20height%3D%27142%27%20fill%3D%27url%28%23c%29%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27164%27%20width%3D%271200%27%20height%3D%278%27%20fill%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27322%27%20width%3D%271200%27%20height%3D%2718%27%20fill%3D%27%230e5c36%27%2F%3E%3Crect%20x%3D%27150%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.85%27%2F%3E%3Crect%20x%3D%27810%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.85%27%2F%3E%3Cpolygon%20points%3D%270%2C700%20190%2C340%201010%2C340%201200%2C700%27%20fill%3D%27url%28%23p%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%3E%3Cpolygon%20points%3D%27190%2C340%20330%2C340%20250%2C700%200%2C700%27%2F%3E%3Cpolygon%20points%3D%27470%2C340%20610%2C340%20610%2C700%20430%2C700%27%2F%3E%3Cpolygon%20points%3D%27750%2C340%20890%2C340%20970%2C700%20790%2C700%27%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%27none%27%20stroke%3D%27%23ffffff%27%20stroke-opacity%3D%27.55%27%20stroke-width%3D%274%27%3E%3Cpolygon%20points%3D%2770%2C682%20225%2C362%20975%2C362%201130%2C682%27%2F%3E%3Cline%20x1%3D%27600%27%20y1%3D%27362%27%20x2%3D%27600%27%20y2%3D%27682%27%2F%3E%3Cellipse%20cx%3D%27600%27%20cy%3D%27520%27%20rx%3D%27150%27%20ry%3D%2752%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%28600%2C300%29%27%3E%3Cellipse%20cx%3D%270%27%20cy%3D%27190%27%20rx%3D%27150%27%20ry%3D%2722%27%20fill%3D%27%2304140b%27%20opacity%3D%27.4%27%2F%3E%3Cpath%20d%3D%27M-82-120h164v34c0%2072-34%20118-82%20118s-82-46-82-118Z%27%20fill%3D%27%23ffd23f%27%2F%3E%3Cpath%20d%3D%27M-82-104c-62-8-74%2062-18%2088l10-26c-32-16-28-44%208-40ZM82-104c62-8%2074%2062%2018%2088l-10-26c32-16%2028-44-8-40Z%27%20fill%3D%27%23e8b91f%27%2F%3E%3Crect%20x%3D%27-16%27%20y%3D%2730%27%20width%3D%2732%27%20height%3D%2762%27%20fill%3D%27%23e8b91f%27%2F%3E%3Crect%20x%3D%27-62%27%20y%3D%2792%27%20width%3D%27124%27%20height%3D%2726%27%20rx%3D%276%27%20fill%3D%27%23071633%27%2F%3E%3Cpath%20d%3D%27M0-92l13%2027%2030%204-22%2021%205%2030-26-14-26%2014%205-30-22-21%2030-4Z%27%20fill%3D%27%23ffffff%27%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E");--fc-ball:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%201200%20700%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23071633%27%2F%3E%3Cstop%20offset%3D%27.55%27%20stop-color%3D%27%230b2a4a%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%27g%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23ffffff%27%20stop-opacity%3D%27.95%27%2F%3E%3Cstop%20offset%3D%27.35%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%27.45%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%270%27%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%27p%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%231b8244%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3Cpattern%20id%3D%27c%27%20width%3D%2716%27%20height%3D%2712%27%20patternUnits%3D%27userSpaceOnUse%27%3E%3Ccircle%20cx%3D%274%27%20cy%3D%274%27%20r%3D%272.6%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.55%27%2F%3E%3Ccircle%20cx%3D%2712%27%20cy%3D%279%27%20r%3D%272.6%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.5%27%2F%3E%3C%2Fpattern%3E%3C%2Fdefs%3E%3Crect%20width%3D%271200%27%20height%3D%27700%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cpolygon%20points%3D%27110%2C105%20430%2C360%2040%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Cpolygon%20points%3D%271090%2C105%201160%2C360%20770%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%3E%3Crect%20x%3D%2772%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%271052%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Ccircle%20cx%3D%2792%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27128%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271072%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271108%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3C%2Fg%3E%3Crect%20x%3D%270%27%20y%3D%27168%27%20width%3D%271200%27%20height%3D%27168%27%20fill%3D%27%230b1e3f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27178%27%20width%3D%271200%27%20height%3D%27142%27%20fill%3D%27url%28%23c%29%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27164%27%20width%3D%271200%27%20height%3D%278%27%20fill%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27322%27%20width%3D%271200%27%20height%3D%2718%27%20fill%3D%27%230e5c36%27%2F%3E%3Crect%20x%3D%27150%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.85%27%2F%3E%3Crect%20x%3D%27810%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.85%27%2F%3E%3Cpolygon%20points%3D%270%2C700%20190%2C340%201010%2C340%201200%2C700%27%20fill%3D%27url%28%23p%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%3E%3Cpolygon%20points%3D%27190%2C340%20330%2C340%20250%2C700%200%2C700%27%2F%3E%3Cpolygon%20points%3D%27470%2C340%20610%2C340%20610%2C700%20430%2C700%27%2F%3E%3Cpolygon%20points%3D%27750%2C340%20890%2C340%20970%2C700%20790%2C700%27%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%27none%27%20stroke%3D%27%23ffffff%27%20stroke-opacity%3D%27.55%27%20stroke-width%3D%274%27%3E%3Cpolygon%20points%3D%2770%2C682%20225%2C362%20975%2C362%201130%2C682%27%2F%3E%3Cline%20x1%3D%27600%27%20y1%3D%27362%27%20x2%3D%27600%27%20y2%3D%27682%27%2F%3E%3Cellipse%20cx%3D%27600%27%20cy%3D%27520%27%20rx%3D%27150%27%20ry%3D%2752%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%281010%2C548%29%27%3E%3Cellipse%20cx%3D%270%27%20cy%3D%2786%27%20rx%3D%2786%27%20ry%3D%2716%27%20fill%3D%27%2304140b%27%20opacity%3D%27.45%27%2F%3E%3Ccircle%20r%3D%2778%27%20fill%3D%27%23ffffff%27%2F%3E%3Cpath%20d%3D%27M0-30%2029-9%2018%2025%20-18%2025%20-29-9Z%27%20fill%3D%27%23071633%27%2F%3E%3Cpath%20d%3D%27M0-78%2014-48%20-14-48Z%20M74-24%2040-6%2029-9%2046-34Z%20M46%2063%2018%2025%2034%208%2066%2030Z%20M-46%2063%20-66%2030%20-34%208%20-18%2025Z%20M-74-24%20-46-34%20-29-9%20-40-6Z%27%20fill%3D%27%2314532d%27%2F%3E%3Ccircle%20r%3D%2778%27%20fill%3D%27none%27%20stroke%3D%27%23ffd23f%27%20stroke-width%3D%275%27%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E");position:fixed;inset:0;z-index:100100;background:linear-gradient(180deg,rgba(7,22,51,.55),rgba(4,20,11,.88)),var(--fc-trophy);background-size:cover;background-position:center;color:#fff;direction:rtl;font-family:inherit}
#ng7 canvas{display:block;width:100%;height:100%}
#ng7 .cv7{position:absolute;inset:0;animation:fade7 .6s ease both}
#ng7 .vig7{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,#0000 45%,#0009 100%)}
@keyframes fade7{from{opacity:0}to{opacity:1}}
#ng7 .fl7{position:absolute;inset:0;background:#fff;pointer-events:none;animation:fl7 .55s ease-out both}
@keyframes fl7{0%{opacity:.9}100%{opacity:0}}
#ng7 .ov7{position:absolute;inset:0;pointer-events:none}
#ng7 .ov7>*{pointer-events:auto}
#ng7 .bar7{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:linear-gradient(rgba(7,22,51,.88),rgba(7,22,51,0));font-size:13px}
#ng7 .dlg7{position:absolute;left:0;right:0;bottom:0;padding:14px 16px 18px;background:linear-gradient(rgba(7,22,51,0),rgba(4,20,11,.92) 42%)}
#ng7 .who7{font-size:12px;color:#9fe0b4;margin-bottom:6px}
#ng7 .say7{font-size:16px;line-height:1.6;margin-bottom:10px;max-width:900px}
#ng7 .opt7{display:flex;flex-wrap:wrap;gap:8px}
#ng7 .o7{background:linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border:1px solid rgba(255,210,63,.4);color:#fff;border-radius:12px;padding:9px 13px;font-size:13px;cursor:pointer;font-family:inherit;text-align:right;max-width:420px}
#ng7 .o7:hover{background:linear-gradient(145deg,#12315e,#0e5c36);border-color:#ffd23f}
#ng7 .o7 b{color:#ffd23f;font-weight:800}
#ng7 .skip7{background:rgba(7,22,51,.72);border:1px solid #ffffff33;color:#fff;border-radius:10px;padding:6px 12px;font-size:12px;cursor:pointer;font-family:inherit}
#ng7 .ld7{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,rgba(7,22,51,.45),rgba(4,20,11,.9)),var(--fc-ball);background-size:cover;background-position:center;font-size:16px;font-weight:800;color:#fff;text-shadow:0 2px 10px #000}
#ng7 .end7{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(180deg,rgba(7,22,51,.35),rgba(4,20,11,.92) 72%),var(--fc-trophy)!important;background-size:cover!important;background-position:center!important;gap:12px;text-align:center}
#ng7 .end7 b{font-size:26px;color:#ffd23f}
@keyframes dr7{to{stroke-dashoffset:0}}
#ng7 .sg7w{width:min(72vw,340px);margin:2px auto}
`;
document.head.appendChild(css);
function esc(s){return String(s==null?'':s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))}
function dom(){try{return PERS?PERS.top():'conf'}catch(e){return 'conf'}}
function rounds(club,wage,sign){
 const R=[];
 const money=n=>{const v=Math.round(wage*n);try{if(typeof fmtMoney==='function')return fmtMoney(v)}catch(e){}return '$'+v.toLocaleString('en-US')};
 if(sign){
  R.push({who:'مدير النادي',say:'أهلاً بيك في '+club+'. أول عقد ليك معانا. الرقم اللي في إيدنا '+money(1.00)+' في الأسبوع، وبنشوف إنك تستاهل أكتر لو أثبتت نفسك. قول عايز كام.',
   opts:[
    {t:'أنا واثق في نفسي. عايز أعلى من كده: '+money(1.26)+' في الأسبوع',k:'conf',wage:1.26,rel:-1,xp:12,rep:2,drift:'press_good'},
    {t:'الحمد لله على أي حاجة، المهم ألعب. '+money(1.00)+' كفاية',k:'hum',wage:1.00,rel:2,xp:8,rep:0,drift:'praise'},
    {t:'قبل أي رقم، عايز أعرف خطة الفريق معايا. وبعدين نتكلم في '+money(1.12),k:'lead',wage:1.12,rel:1,xp:10,rep:1,drift:'praise'}
   ]});
  R.push({who:'الوكيل',say:'أنا وكيلك في أول عقد ليك، وده أهم توقيع في حياتك. النادي عايز يوقّعك بأقل رقم. نضغط مع بعض ولا نمشي هادي؟',
   opts:[
    {t:'اضغط. أنا مش محتاج حد يشفق عليّ: '+money(1.20)+' في الأسبوع',k:'conf',wage:1.20,rel:-2,xp:14,rep:2,drift:'press_bad'},
    {t:'خليها هادية، أنا مش عايز مشاكل قبل أول ماتش. '+money(1.08)+' مقبول',k:'calm',wage:1.08,rel:2,xp:9,rep:0,drift:'praise'},
    {t:'اتكلم بصراحة، الجمهور يستاهل يعرف إني جاي ألعب: '+money(1.14)+' في الأسبوع',k:'media',wage:1.14,rel:-1,xp:11,rep:3,drift:'press_good'}
   ]});
  R.push({who:'مدير النادي',say:'آخر حاجة قبل ما نمضي: مدة العقد. سنتين، ولا تلاتة، ولا نحط شرط جزائي يسمح لك تمشي في أي وقت؟',
   opts:[
    {t:'سنتين وخلاص، أنا عايز أكون حر: '+money(1.16)+' في الأسبوع',k:'amb',wage:1.16,rel:0,xp:10,rep:1,drift:'press_good'},
    {t:'تلاتة، أنا مبسوط إني هنا: '+money(1.06)+' في الأسبوع',k:'hum',wage:1.06,rel:2,xp:9,rep:0,drift:'praise'},
    {t:'تلاتة بشرط جزائي، وخلّوا الباب مفتوح: '+money(1.13)+' في الأسبوع',k:'lead',wage:1.13,rel:1,xp:12,rep:1,drift:'praise'}
   ]});
  return R;
 }
 R.push({who:'مدير النادي',say:'عقدك مع '+club+' خلص خلاص. آخر رقم عندنا '+money(1.06)+' في الأسبوع. قول عايز كام.',
  opts:[
   {t:'أنا واثق في نفسي. عايز أعلى من كده: '+money(1.28)+' في الأسبوع',k:'conf',wage:1.28,rel:-1,xp:12,rep:2,drift:'press_good'},
   {t:'الحمد لله على أي حاجة، المهم ألعب. '+money(1.06)+' كفاية',k:'hum',wage:1.06,rel:2,xp:8,rep:0,drift:'praise'},
   {t:'قبل أي رقم، عايز أعرف خطة الفريق للموسم الجاي. وبعدين نتكلم في '+money(1.14),k:'lead',wage:1.14,rel:1,xp:10,rep:1,drift:'praise'}
  ]});
 R.push({who:'الوكيل',say:'الرقم اللي عرضه النادي أقل من قيمتك في السوق. أضغط معاك، ولا نمشي بهدوء؟',
  opts:[
   {t:'اضغط. أنا مش محتاج حد يشفق عليّ: '+money(1.22)+' في الأسبوع',k:'conf',wage:1.22,rel:-2,xp:14,rep:2,drift:'press_bad'},
   {t:'خليها هادية، أنا مش عايز مشاكل. '+money(1.10)+' مقبول',k:'calm',wage:1.10,rel:2,xp:9,rep:0,drift:'praise'},
   {t:'اتكلم بصراحة، الجمهور يستاهل يعرف: '+money(1.16)+' في الأسبوع',k:'media',wage:1.16,rel:-1,xp:11,rep:3,drift:'press_good'}
  ]});
 R.push({who:'مدير النادي',say:'آخر حاجة: مدة العقد. سنتين، ولا تلاتة، ولا نحط شرط جزائي يسمح لك تمشي في أي وقت؟',
  opts:[
   {t:'سنتين وخلاص، أنا عايز أكون حر: '+money(1.18)+' في الأسبوع',k:'amb',wage:1.18,rel:0,xp:10,rep:1,drift:'press_good'},
   {t:'تلاتة، أنا مبسوط هنا: '+money(1.08)+' في الأسبوع',k:'hum',wage:1.08,rel:2,xp:9,rep:0,drift:'praise'},
   {t:'تلاتة بشرط جزائي، وخلّوا الباب مفتوح: '+money(1.15)+' في الأسبوع',k:'lead',wage:1.15,rel:1,xp:12,rep:1,drift:'praise'}
  ]});
 return R;
}
function start(opts){
 const SIGN=!!(opts&&opts.mode==='sign');
 if(window.__ng7busy){if(SIGN)try{opts.done&&opts.done(opts.wage||200)}catch(e){}return}
 if(!SIGN&&(typeof S==='undefined'||!S))return;
 /* v10: the hub card allowed unlimited renegotiation — wage x1.84 per visit,
    xp/fame farmed. One negotiation per season. */
 if(!SIGN&&S.__negoSeason!=null&&S.__negoSeason===S.season){
   try{if(typeof toast==='function')toast('تفاوضت على عقدك هذا الموسم بالفعل — العقد الجديد الموسم الجاي')}catch(e){}
   return}
 window.__ng7busy=true;
 const club=SIGN?opts.club:(typeof myClub==='function'?myClub().name:'النادي');
 const baseWage=SIGN?(opts.wage||200):(S.wage||500);
 const R=rounds(club,baseWage,SIGN);
 document.querySelectorAll('.scn,.ptScene,#pm5').forEach(e=>e.remove());
 const root=document.createElement('div');root.id='ng7';
 root.innerHTML='<div class="cv7"></div><div class="vig7"></div><div class="ov7"></div><div class="ld7" style="flex-direction:column;gap:14px">جاري تجهيز غرفة التفاوض...<button class="skip7" id="sk7ld">تخطي</button></div>';
 document.body.appendChild(root);
 let renderer,scene,cam,raf,shot=0,idx=0,signCam=null,onResize=null,closed=false;const heads=[];
 /* v9: release the WebGL context on every exit (skip / sign / done / error).
    The old exits only removed the DOM node, leaking a context per visit.
    Cached template assets are shared and not disposed; forceContextLoss
    frees this renderer's GPU side. */
 let _closedOnce=false;
 const closeScene=()=>{if(_closedOnce)return;_closedOnce=true;closed=true;window.__ng7busy=false;
  ['__sigDbg','__sigFull','__ngSignBeat'].forEach(k=>{try{delete window[k]}catch(e){window[k]=null}});
  try{if(raf)cancelAnimationFrame(raf)}catch(e){}
  try{if(onResize)removeEventListener('resize',onResize)}catch(e){}
  try{if(renderer){renderer.dispose();renderer.forceContextLoss();renderer=null}}catch(e){}
  root.remove()};
 let sigTex=null,sigSrc=null,sigProg=0,sigOn=false;
 try{const _sk=root.querySelector('#sk7ld');if(_sk)_sk.onclick=()=>{closeScene();if(SIGN)try{opts.done&&opts.done(baseWage)}catch(e){}}}catch(e){}
 const total={wage:1,rel:0,xp:0,rep:0};
 Promise.all([
  import('three'),
  import('three/addons/loaders/GLTFLoader.js'),
  import('three/addons/libs/meshopt_decoder.module.js'),
  import('three/addons/loaders/KTX2Loader.js'),
  import('three/addons/utils/SkeletonUtils.js')
 ]).then(async ([THREE,G,MK,KX,SU])=>{
  if(closed)return;
  renderer=new THREE.WebGLRenderer({antialias:true});
  const VS=(window.__viewSize?window.__viewSize():{w:innerWidth,h:innerHeight});renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.setSize(VS.w,VS.h);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=true;
  root.querySelector('.cv7').appendChild(renderer.domElement);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x071633);
  cam=new THREE.PerspectiveCamera(46,VS.w/VS.h,.05,120);
  scene.add(new THREE.HemisphereLight(0xffe8cc,0x3a342c,1.35));
  {const cv=document.createElement('canvas');cv.width=512;cv.height=256;const x=cv.getContext('2d');
   const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#0b1730');g.addColorStop(.55,'#0b2a4a');g.addColorStop(.8,'#14532d');g.addColorStop(1,'#2a2620');
   x.fillStyle=g;x.fillRect(0,0,512,256);
   let rr=7;const rnd=()=>{rr=(rr*1103515245+12345)%2147483648;return rr/2147483648};
   for(let i=0;i<90;i++){const bx=rnd()*512,by=90+rnd()*140,w=3+rnd()*10,h=6+rnd()*40;x.fillStyle='rgba(20,26,40,.85)';x.fillRect(bx,by,w,h);
    for(let k=0;k<5;k++){if(rnd()<.6){x.fillStyle='rgba(255,214,150,'+(.25+rnd()*.5)+')';x.fillRect(bx+1+rnd()*(w-2),by+2+rnd()*(h-4),1.5,1.5)}}}
   const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
   const bd=new THREE.Mesh(new THREE.PlaneGeometry(26,12),new THREE.MeshBasicMaterial({map:tx}));
   bd.position.set(0,4.2,-7.2);scene.add(bd);
   const bd2=bd.clone();bd2.position.set(-8.4,4.2,0);bd2.rotation.y=Math.PI/2;scene.add(bd2);
   const bd3=bd.clone();bd3.position.set(8.4,4.2,0);bd3.rotation.y=-Math.PI/2;scene.add(bd3);}
  /* v10: duplicated backdrop block removed (identical planes z-fought) */
  const key=new THREE.DirectionalLight(0xffd9a8,2.1);key.position.set(2.4,3.4,1.8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0012;scene.add(key);
  const rim=new THREE.DirectionalLight(0x9fc4ff,.55);rim.position.set(-3,2.4,-2.4);scene.add(rim);
  const lamp=new THREE.PointLight(0xffcf9a,18,9,2);lamp.position.set(0,2.55,0);scene.add(lamp);
  const L=new G.GLTFLoader();L.setMeshoptDecoder(MK.MeshoptDecoder);
  L.setKTX2Loader(new KX.KTX2Loader().setTranscoderPath('lib/addons/libs/basis/').detectSupport(renderer));
  if(!window.__roomSuitAssets)window.__roomSuitAssets=(async()=>({
    room:await new Promise((res,rej)=>L.load('assets/rooms/meeting.glb',res,undefined,rej)),
    suit:await new Promise((res,rej)=>L.load('assets/chars/suit_real.glb',res,undefined,rej))
  }))().catch(e=>{window.__roomSuitAssets=null;throw e});
  const __assets=await window.__roomSuitAssets; /* v10: shared with cp11 press */
  if(closed){try{renderer.dispose();renderer.forceContextLoss()}catch(e){}return}
  const room=__assets.room;
  const ro=SU.clone(room.scene);
  try{ro.traverse(n=>{if(n.isMesh&&/chair/i.test(n.name)){n.material=n.material.clone();n.material.map=null;n.material.color.set('#2b3138');n.material.roughness=.9;n.material.needsUpdate=true}})}catch(e){}
  const bb=new THREE.Box3().setFromObject(ro);
  ro.position.y-=bb.min.y;scene.add(ro);
  const size=bb.getSize(new THREE.Vector3());
  const mixers=[];const sitters=[];
  try{
   const [pg,cj]=await Promise.all([
     new Promise((res,rej)=>new G.GLTFLoader().load('assets/p/player_lo.gltf',res,undefined,rej)),
     (window.__clipsJsonP||(window.__clipsJsonP=fetch('assets/p/clips.json').then(r=>{if(!r.ok)throw new Error('clips '+r.status);return r.json()}).catch(e=>{window.__clipsJsonP=null;throw e})))
   ]);
   const bones={};let hips=null;
   pg.scene.traverse(n=>{if(n.isBone){const k=n.name.replace(/^mixamorig5/,'').replace(/_\d+$/,'');bones[k]=n.name;if(k==='Hips')hips=n}});
   const rest=hips?hips.position.toArray():[0,0,0];
   const RC=(id)=>{const c=cj.find(x=>x.id===id);if(!c)return null;
     const tr=c.tr.map(t=>{const k=t.n.split('.');const b=bones[k[0].replace('mixamorig','')];if(!b)return null;
       if(k[1]==='position'){const v=new Float32Array(t.v.length);for(let i=0;i<v.length;i+=3){v[i]=rest[0];v[i+1]=t.v[i+1]*.01;v[i+2]=rest[2]}return new THREE.VectorKeyframeTrack(b+'.position',t.t,v)}
       return new THREE.QuaternionKeyframeTrack(b+'.quaternion',t.t,Float32Array.from(t.v))}).filter(Boolean);
     return new THREE.AnimationClip(c.id,c.dur,tr)};
   const idleClip=RC('c63fff66');
   const pb=new THREE.Box3().setFromObject(pg.scene);const ph=pb.max.y-pb.min.y||1.8;
   const base=1.78/ph;
   const suitOf=(n)=>{const RN={Object_8:'Body',Object_10:'Lash',Object_12:'Hair',Object_14:'Shirt',Object_16:'Shoes',Object_18:'Shorts',Object_20:'Socks'};return RN[n.name]||n.name};
   const sg=__assets.suit;
   const sbox=new THREE.Box3().setFromObject(sg.scene);const sh0=sbox.max.y-sbox.min.y||1.8;const sBase=1.80/sh0;
   const SEAT=.455;
   const V3=(x,y,z)=>new THREE.Vector3(x,y,z).normalize();
   const makeRig=(root)=>{
    const B={},AX={},QR={};
    root.updateMatrixWorld(true);
    root.traverse(n=>{if(n.isBone){B[n.name]=n;QR[n.name]=n.quaternion.clone()}});
    for(const k in B){const b=B[k];const ch=b.children.filter(c=>c.isBone)[0];if(!ch)continue;
     const wp=new THREE.Vector3(),cp=new THREE.Vector3();b.getWorldPosition(wp);ch.getWorldPosition(cp);
     const dir=cp.sub(wp);if(dir.lengthSq()<1e-9)continue;
     const Qp=new THREE.Quaternion();b.parent.getWorldQuaternion(Qp);
     AX[k]=dir.normalize().applyQuaternion(Qp.clone().multiply(QR[k])).normalize();}
    const aim=(name,dir)=>{
     const b=B[name],ax=AX[name];if(!b||!ax)return;
     b.parent.updateWorldMatrix(true,false);
     const Qp=new THREE.Quaternion();b.parent.getWorldQuaternion(Qp);
     const v=ax.clone().applyQuaternion(Qp.clone().multiply(QR[name])).normalize();
     const R=new THREE.Quaternion().setFromUnitVectors(v,dir.clone().normalize());
     b.quaternion.copy(Qp.clone().invert().multiply(R).multiply(Qp).multiply(QR[name]));
     b.updateMatrixWorld(true)};
    const twist=(name,ang)=>{
     const b=B[name];if(!b)return;
     b.parent.updateWorldMatrix(true,false);
     const Qp=new THREE.Quaternion();b.parent.getWorldQuaternion(Qp);
     const Qy=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ang);
     b.quaternion.copy(Qp.clone().invert().multiply(Qy).multiply(Qp).multiply(b.quaternion.clone()));
     b.updateMatrixWorld(true)};
    return {B,aim,twist};
   };
   const poseSeat=(root,opt)=>{
    const B={};root.updateMatrixWorld(true);
    root.traverse(n=>{if(n.isBone)B[n.name]=n});
    const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0);
    const rot=(nm,axis,ang)=>{const b=B[nm];if(!b)return;b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,ang))};
    const lean=opt.leanAmt==null?.10:opt.leanAmt;
    // torso: small forward lean from bind pose (keeps the skin clean)
    rot('Spine',X,-lean*.35);rot('Spine01',X,-lean*.35);rot('Spine02',X,-lean*.3);
    // seated legs: thighs forward, knees bent, shins down, feet flat
    rot('LeftUpLeg',X,-1.42);rot('RightUpLeg',X,-1.42);
    rot('LeftLeg',X,1.40);rot('RightLeg',X,1.40);
    rot('LeftFoot',X,-.02);rot('RightFoot',X,-.02);
    const Z=new THREE.Vector3(0,0,1);
    const aZ=opt.armZ==null?.35:opt.armZ, aX=opt.armX==null?.95:opt.armX, faA=opt.faA==null?-.90:opt.faA;
    rot('LeftArm',Z,aZ);rot('RightArm',Z,-aZ);
    rot('LeftArm',X,aX);rot('RightArm',X,aX);
    rot('LeftForeArm',X,faA);rot('RightForeArm',X,faA);
    if(opt.froll){rot('LeftForeArm',Y,opt.froll);rot('RightForeArm',Y,opt.froll)}
    if(!opt.froll){rot('LeftForeArm',Y,.15);rot('RightForeArm',Y,-.15)}
    if(opt.turn){rot('Head',Y,opt.turn);rot('neck',Y,opt.turn*.3)}
    if(opt.headUp){rot('Head',X,-opt.headUp);rot('neck',X,-opt.headUp*.5)}
    root.updateMatrixWorld(true);
    const v=new THREE.Vector3();let hipY=null;
    if(B.Hips){B.Hips.getWorldPosition(v);hipY=v.y}
    const sway=[];
    ['Spine','Spine01','Head'].forEach(k=>{if(B[k])sway.push({b:B[k],q:B[k].quaternion.clone()})});
    return {hipY,sway};
   };
   const sit=(o,opt)=>{
    o.position.y=0;o.updateMatrixWorld(true);
    const r=poseSeat(o,opt);
    o.position.y=SEAT-(r.hipY==null?SEAT:r.hipY)+0.08;   // hips rest on the seat, not 8 cm inside it
    sitters.push({sway:r.sway,ph:opt.ph||0,lean:opt.lean==null?1:opt.lean});
    try{o.updateMatrixWorld(true);const hb=o.getObjectByName('Head')||o.getObjectByName('head');if(hb){const hv=new THREE.Vector3();hb.getWorldPosition(hv);heads.push({obj:o,hv})}}catch(e){}
    return o};
   const mkSuit=(x,z,rot,opt)=>{
    const o=SU.clone(sg.scene);
    o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;
     n.material=n.material.clone();
     if(n.material.color)n.material.color.lerp(new THREE.Color(opt.suit),.5);
     n.material.roughness=.78;n.material.metalness=.04});
    const sc=sBase*opt.h;o.scale.setScalar(sc);
    o.position.set(x,-sbox.min.y*sc+opt.seatY,z);o.rotation.y=rot;
    scene.add(o);
    sit(o,opt);
    return o};
   const mk=(x,z,rot,opt)=>{
    const o=SU.clone(sg.scene);
    o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;
     n.material=n.material.clone();
     if(n.material.color)n.material.color.lerp(new THREE.Color(opt.suit||'#4a5568'),.62);
     n.material.roughness=.82;n.material.metalness=.02});
    const sc=sBase*(opt.h||1.0);o.scale.setScalar(sc);
    o.position.set(x,-sbox.min.y*sc+opt.seatY,z);o.rotation.y=rot;
    scene.add(o);
    sit(o,opt);
    return o};
   const mkLook=(x,z,rot,look,opt)=>{
    const o=SU.clone(sg.scene);
    o.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;
     n.material=n.material.clone();
     if(n.material.map&&typeof window.__suitLookTex==='function'){try{const tl=Object.assign({},look,{hair:(+look.style===2?(look.skin||'#c98a63'):(look.hair||'#2a1a10'))});n.material.map=window.__suitLookTex(THREE,n.material.map,tl)}catch(e){}}
     n.material.roughness=.78;n.material.metalness=.04});
    const style=Math.max(0,Math.min(6,Math.round(+look.style||0)));
    const head=o.getObjectByName('Head')||o.getObjectByName('head');
    if(head&&look.style!=null&&style!==2){
     const mat=new THREE.MeshStandardMaterial({color:look.hair||'#2a1a10',roughness:.94});
     const add=(geo,pos,scale)=>{const m=new THREE.Mesh(geo,mat);m.name='BeALegendHairStyle';m.position.set(pos[0],pos[1],pos[2]);m.scale.set(scale[0],scale[1],scale[2]);m.castShadow=true;head.add(m)};
     const sp=new THREE.SphereGeometry(1,16,12);
     if(style===0)add(sp,[0,.105,0],[.145,.075,.145]);
     if(style===1)add(sp,[0,.095,0],[.132,.050,.132]);
     if(style===3)add(sp,[0,.115,0],[.175,.145,.17]);
     if(style===4)add(new THREE.BoxGeometry(1,1,1),[0,.15,0],[.060,.20,.22]);
     if(style===5){add(sp,[0,.10,0],[.15,.08,.15]);add(sp,[-.105,-.015,0],[.052,.15,.07]);add(sp,[.105,-.015,0],[.052,.15,.07]);}
     if(style===6){add(sp,[0,.105,0],[.15,.09,.15]);for(let j=0;j<7;j++){const a=j*Math.PI*2/7;add(new THREE.SphereGeometry(.045,10,8),[Math.cos(a)*.115,.12,Math.sin(a)*.115],[1,1,1]);}}
    }
    const sc=sBase*(opt.h||1);o.scale.setScalar(sc);
    o.position.set(x,-sbox.min.y*sc+opt.seatY,z);o.rotation.y=rot;
    scene.add(o);
    sit(o,opt);
    return o};
   const tz=size.z/2;const seatY=0;
   window.__ngRoom={x:size.x,y:size.y,z:size.z,tz};
   mk(-0.85,-0.91,0.62,{suit:'#59616f',h:1.0,seatY,ph:0,turn:0.0,headUp:0.0,armZ:.15,armX:0.30,faA:-0.40,lean:0.15});
   {const lookP=(SIGN?(opts.look||{}):(S.look||{}))||{};
    // the created player sits on the same suit rig as the club man, wearing his own skin,
    // hair, height and build instead of the low-poly kit model
    const pl=mkLook(-0.82,0.80,Math.PI-0.45,
      {skin:lookP.skin||'#c98a63',hair:lookP.hair||'#2a1a10',style:(lookP.style||0),suit:'#1b2029',shirt:'#f2f4f7'},
      {h:lookP.h||1,seatY,ph:.7,lean:0.15,armZ:.15,armX:0.30,faA:-0.40,turn:0.16,headUp:-0.24});
    try{window.__ngPlayer=pl}catch(e){}
   }
   // (the club official is the mk() figure above; a second body here doubled his head)
   if(!SIGN){mkSuit(2.40,0.04,-Math.PI/2,{suit:'#3a3f4a',h:1.035,seatY,ph:1.3,turn:0.20,armZ:.35,armX:.95,faA:-.90});}
   const t=new THREE.Mesh(new THREE.BoxGeometry(.34,.012,.24),new THREE.MeshStandardMaterial({color:0xf2efe6,roughness:.9}));
   t.position.set(SIGN?-.85:-.05,.747,SIGN?-.50:-.10);t.rotation.y=.18;t.castShadow=true;scene.add(t);
  if(SIGN){const t2=t.clone();t2.position.set(-.66,.747,.36);t2.rotation.y=-.10;scene.add(t2);}
   const pen=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.16,10),new THREE.MeshStandardMaterial({color:0x14161a,roughness:.35,metalness:.4}));
   pen.position.set(SIGN?-0.46:.10,.7615,SIGN?.62:-.02);pen.rotation.z=Math.PI/2;pen.rotation.y=.5;scene.add(pen);
  if(SIGN){
   const cre=document.createElement('canvas');cre.width=1024;cre.height=512;const cx2=cre.getContext('2d');
   const gg=cx2.createLinearGradient(0,0,0,512);gg.addColorStop(0,'#0d1a33');gg.addColorStop(1,'#050a14');
   cx2.fillStyle=gg;cx2.fillRect(0,0,1024,512);
   cx2.strokeStyle='#c9a24a';cx2.lineWidth=6;cx2.strokeRect(20,20,984,472);
   cx2.textAlign='center';cx2.textBaseline='middle';
   cx2.fillStyle='#e8c05a';cx2.font='bold 72px serif';cx2.fillText('كن أسطورة',512,148);
   cx2.font='bold 52px Arial';cx2.fillText(club,512,250);
   cx2.fillStyle='#9fb4d8';cx2.font='bold 36px Arial';cx2.fillText('غرفة التوقيع',512,340);
   for(let i=0;i<8;i++){cx2.fillStyle=i%2?'rgba(27,130,68,.55)':'rgba(14,92,54,.55)';cx2.fillRect(20+i*123,428,123,64)}
   cx2.beginPath();cx2.arc(512,405,26,0,7);cx2.fillStyle='#fff';cx2.fill();cx2.strokeStyle='#ffd23f';cx2.lineWidth=4;cx2.stroke();
   cx2.beginPath();cx2.arc(512,405,9,0,7);cx2.fillStyle='#071633';cx2.fill();
   const tx3=new THREE.CanvasTexture(cre);tx3.colorSpace=THREE.SRGBColorSpace;
   const ban=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.05),new THREE.MeshStandardMaterial({map:tx3,roughness:.92}));
   ban.position.set(-2.58,1.62,-0.30);ban.rotation.y=Math.PI/2;scene.add(ban);
   const rug=new THREE.Mesh(new THREE.BoxGeometry(3.4,.02,2.8),new THREE.MeshStandardMaterial({color:0x1d2430,roughness:1}));
   rug.position.set(-0.8,.012,0);scene.add(rug);
   {const catchl=new THREE.PointLight(0xfff6e8,0.9,4.5,2);catchl.position.set(1.35,1.55,0.55);scene.add(catchl);
    const fill=new THREE.DirectionalLight(0xe6efff,0.85);fill.position.set(3.0,1.9,1.6);scene.add(fill);
    const fill2=new THREE.DirectionalLight(0xfff0d8,0.45);fill2.position.set(2.2,1.2,-2.2);scene.add(fill2);}
   // العقد مفتوح على الطاولة بين اللاعب ورئيس النادي، ومقروء من ناحية اللاعب
   {const cc=document.createElement('canvas');cc.width=1000;cc.height=760;const cg=cc.getContext('2d');
    cg.fillStyle='#f7f3e7';cg.fillRect(0,0,1000,760);
    cg.strokeStyle='#d9d2bf';cg.lineWidth=3;cg.beginPath();cg.moveTo(500,20);cg.lineTo(500,740);cg.stroke();
    cg.direction='rtl';cg.textAlign='right';
    cg.fillStyle='#141c28';cg.font='bold 52px serif';cg.fillText('عقد لاعب محترف',950,96);
    cg.font='24px sans-serif';cg.fillStyle='#4a5768';cg.fillText('بين النادي واللاعب',950,144);
    cg.fillStyle='#2a3442';cg.font='23px sans-serif';
    const lines=['مدة العقد: ثلاثة مواسم','الراتب الأسبوعي: حسب الاتفاق','بدل التوقيع: يُدفع عند التوقيع','شرط الجزاء: يُحدد بالاتفاق','حق البيع: للنادي مع إشعار اللاعب','الالتزامات: التدريب والمباريات','الحقوق: الرعاية والتأمين الطبي'];
    lines.forEach((t,i)=>{cg.fillText('• '+t,950,224+i*56)});
    cg.strokeStyle='#8a93a3';cg.lineWidth=2.5;
    cg.beginPath();cg.moveTo(620,650);cg.lineTo(880,650);cg.stroke();
    cg.beginPath();cg.moveTo(120,650);cg.lineTo(380,650);cg.stroke();
    cg.fillStyle='#6b7686';cg.font='20px sans-serif';
    cg.fillText('توقيع اللاعب',880,688);cg.fillText('توقيع النادي',380,688);
    const ctex=new THREE.CanvasTexture(cc);ctex.colorSpace=THREE.SRGBColorSpace;ctex.anisotropy=8;
    const doc=new THREE.Group();doc.position.set(-0.02,.757,0.24);doc.rotation.y=-0.30;scene.add(doc);
    const fol=new THREE.Mesh(new THREE.BoxGeometry(.56,.016,.44),new THREE.MeshStandardMaterial({color:0x16202c,roughness:.85}));
    fol.position.y=.008;doc.add(fol);
    const sheet=new THREE.Mesh(new THREE.PlaneGeometry(.50,.38),
     new THREE.MeshStandardMaterial({map:ctex,roughness:.96}));
    sheet.rotation.x=-Math.PI/2;sheet.rotation.z=Math.PI/2;sheet.position.y=.0208;doc.add(sheet);
    // توقيع اللاعب بخط اليد، ماشي على سطر توقيعه
    {const c=document.createElement('canvas');c.width=640;c.height=200;sigSrc=c;
     const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;sigTex=t;
     const sp=new THREE.Mesh(new THREE.PlaneGeometry(.20,.062),
      new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
     sp.rotation.x=-Math.PI/2;sp.rotation.z=Math.PI/2;sp.position.set(.120,.0225,-.112);doc.add(sp);}}
  }
  }catch(e){window.__ngCharErr=String(e&&e.message||e)}
  const wide=[
   {p:[-2.35,1.72,-1.75],l:[0.25,1.02,0.35]},
   {p:[0.86,1.55,-0.42],l:[0.10,1.46,-1.05]},
   {p:[0.12,1.50,-0.62],l:[0.02,1.42,1.05]},
   {p:[1.55,1.62,1.25],l:[-0.20,1.10,-0.30]}
  ];
  const faces=heads.map((h,fi)=>{const fw=new THREE.Vector3(0,0,1).applyQuaternion(h.obj.quaternion).normalize();
   const side=new THREE.Vector3(fw.z,0,-fw.x).normalize();
   const c=h.hv.clone().addScaledVector(fw,.92).addScaledVector(side,fi%2?-.22:.22);c.y=h.hv.y+.10;
   return{p:[c.x,c.y,c.z],l:[h.hv.x,h.hv.y+.01,h.hv.z]}});
  let signWide=null;
  if(SIGN){signWide={p:[2.00,1.02,-0.06],l:[-0.84,1.16,-0.06],fov:58};window.__signWide=signWide;}
  const shots=[signWide||wide[0]];
  for(let i=0;i<faces.length;i++){shots.push(faces[i]);if(wide[i+1])shots.push(wide[i+1])}
  if(shots.length<2)shots.push(...wide.slice(1));
  window.__ng7Shot=i=>{shot=i;shotT=0};
  window.__ngCam=(p,l,f)=>{signCam={p:p,l:l,fov:f||null};shotT=0};
  function place(){const s=shots[shot%shots.length];cam.position.set(s.p[0],s.p[1],s.p[2]);cam.lookAt(s.l[0],s.l[1],s.l[2]);if(s.fov&&cam.fov!==s.fov){cam.fov=s.fov;cam.updateProjectionMatrix()}}
  place();
  let last=performance.now();
  let shotT=0;
  function loop(){raf=requestAnimationFrame(loop);const now=performance.now();const dt=Math.min(.05,(now-last)/1000);last=now;
   mixers.forEach(m=>m.update(dt));shotT+=dt;
   for(const st of sitters){const t=performance.now()/1000+st.ph;
    for(const sv of st.sway){const e=new THREE.Euler(.018*Math.sin(t*.9)*st.lean,0,.012*Math.sin(t*.55),'XYZ');
     sv.b.quaternion.copy(sv.q).multiply(new THREE.Quaternion().setFromEuler(e))}
   }
   if(sigOn){sigProg=Math.min(1,sigProg+dt*0.62);sigPaint(sigProg);if(sigProg>=1)sigOn=false}
   if(signCam){
    if(signCam.fov&&cam.fov!==signCam.fov){cam.fov=signCam.fov;cam.updateProjectionMatrix()}
    const k2=Math.min(1,shotT*.14)*0.35;   // only a slight push-in, so the framing stays as set
    cam.position.set(signCam.p[0]-(signCam.p[0]-signCam.l[0])*.14*k2,signCam.p[1]-(signCam.p[1]-signCam.l[1])*.14*k2,signCam.p[2]-(signCam.p[2]-signCam.l[2])*.14*k2);
    cam.lookAt(signCam.l[0],signCam.l[1],signCam.l[2]);
   }else{
   const s=shots[shot%shots.length];
   const k=Math.min(1,shotT*.16);
   const px=s.p[0]+(s.l[0]-s.p[0])*.10*k, py=s.p[1]+(s.l[1]-s.p[1])*.06*k, pz=s.p[2]+(s.l[2]-s.p[2])*.10*k;
   cam.position.set(px,py,pz);cam.lookAt(s.l[0],s.l[1],s.l[2]);}
   renderer.render(scene,cam)}
  loop();
  onResize=()=>{if(!renderer)return;const V2=(window.__viewSize?window.__viewSize():{w:innerWidth,h:innerHeight});cam.aspect=V2.w/V2.h;cam.updateProjectionMatrix();renderer.setSize(V2.w,V2.h)};
  addEventListener('resize',onResize);
  const ld=root.querySelector('.ld7');if(ld)ld.remove();
  ui();
 }).catch(e=>{if(closed)return;const d=root.querySelector('.ld7');if(d)d.textContent='تعذّر تحميل الغرفة';
   setTimeout(()=>{try{closeScene()}catch(x){}if(SIGN)try{opts.done&&opts.done(baseWage)}catch(x){}},1800)});
 function ui(){
  const r=R[idx];
  try{shot=idx%shots.length;shotT=0}catch(e){}
  const head='<div class="bar7"><div>غرفة التفاوض — '+esc(club)+'</div><div><button class="skip7" id="sk7">تخطي</button></div></div>';
  const NM={conf:'واثق',hum:'متواضع',calm:'هادي',lead:'قيادي',media:'إعلامي',amb:'طموح'};
  const opts=r.opts.map((o,i)=>'<button class="o7" data-i="'+i+'">'+esc(o.t)+' <b>'+(NM[o.k]||'')+'</b></button>').join('');
  root.querySelector('.ov7').innerHTML=head+'<div class="dlg7"><div class="who7">'+esc(r.who)+'</div><div class="say7">'+esc(r.say)+'</div><div class="opt7">'+opts+'</div></div>';
  root.querySelector('#sk7').onclick=()=>{closeScene();
   if(SIGN)try{opts.done&&opts.done(baseWage)}catch(e){}}; /* v10: skipping signing used to hang career creation */
  let _answered=false;
  root.querySelectorAll('.o7').forEach(b=>b.onclick=()=>{
   if(_answered)return;_answered=true;
   const o=r.opts[+b.dataset.i];
   total.wage*=o.wage;total.rel+=o.rel;total.xp+=o.xp;total.rep+=o.rep;
   try{if(window.PERS)PERS.drift(o.drift)}catch(e){}
   idx++;shot++;shotT=0;
   if(idx<R.length)ui();else sign();
  });
 }
 function sigPaint(p){
  try{
   if(!sigSrc)return;
   const g=sigSrc.getContext('2d');const W=sigSrc.width,H=sigSrc.height;
   g.clearRect(0,0,W,H);
   const nm=String((opts&&opts.name)||'').trim()||'اللاعب';
   let h=0;for(let i=0;i<nm.length;i++)h=(h*31+nm.charCodeAt(i))|0;
   const rnd=()=>{h=(h*1103515245+12345)&0x7fffffff;return (h>>>8)/16777216};
   // الاسم بخط اليد ماشي على السطر من اليمين للشمال
   g.save();g.translate(612,118);g.rotate(-0.06);
   g.fillStyle='#16202c';g.textAlign='right';g.direction='rtl';
   g.font='italic 700 74px "Noto Naskh Arabic","Segoe UI",Arial,serif';
   g.fillText(nm,0,0);g.restore();
   // خط واحد متصل تحت الاسم مع ذيل سريع
   g.strokeStyle='#16202c';g.lineCap='round';g.lineJoin='round';
   g.beginPath();g.lineWidth=5;
   const y0=152;g.moveTo(600,y0);
   for(let i=1;i<=11;i++){const x=600-i*48;g.lineTo(x,y0+Math.sin(i*1.35+(rnd()*2-1))*7)}
   g.stroke();
   g.beginPath();g.lineWidth=3.5;g.moveTo(72,y0+4);g.quadraticCurveTo(46,y0-22,24,y0+6);g.stroke();
   g.beginPath();g.lineWidth=2.5;g.moveTo(560,y0-46);g.quadraticCurveTo(300,y0-64,60,y0-30);g.stroke();
   if(p!=null&&p<1){ // مسح من اليمين للشمال: القلم بيكتب
    const cw=Math.round(W*p);
    const img=g.getImageData(0,0,W,H);
    g.clearRect(0,0,W,H);
    g.putImageData(img,0,0);
    if(cw<W){g.clearRect(0,0,W-cw,H)}
   }
   if(sigTex)sigTex.needsUpdate=true;
  }catch(e){window.__sigErr=String(e&&e.message||e)}
 }
 function startSig(){sigOn=true;sigProg=0;sigPaint(0);}
 window.__sigDbg=()=>({png:(sigSrc?sigSrc.toDataURL():null),prog:sigProg,on:sigOn});
window.__sigFull=()=>{try{sigOn=false;sigProg=1;sigPaint(1);return 'ok'}catch(e){return 'err'}};
window.__ngSignBeat=()=>{try{idx=R.length;sign();return 'ok'}catch(e){window.__sigErr2=String(e&&e.message);return 'err'}};
 let _signed=false;
 function sign(){
  if(_signed)return;_signed=true; /* v10: double-tap multiplied wage twice */
  if(SIGN){
   const wageNow=Math.round(baseWage*total.wage);
   signCam={p:[0.86,1.74,0.70],l:[-0.02,0.775,0.27],fov:29};
   startSig();
   root.querySelector('.ov7').innerHTML='<div class="bar7"><div>التوقيع — '+esc(club)+'</div></div>'+
    '<div class="end7" id="end7" style="background:linear-gradient(#0000,#000c 62%);opacity:0;transition:opacity .55s ease"><b>تم الاتفاق</b>'+
    '<div style="font-size:14px">'+esc(opts.name||'')+' • '+esc(club)+' • '+((typeof fmtMoney==='function')?fmtMoney(wageNow):'$'+wageNow.toLocaleString('en-US'))+' في الأسبوع</div>'+
    '<svg class="sg7w" viewBox="0 0 300 80"><path d="M10 55 C 40 8, 62 82, 92 36 S 132 16, 152 56 S 192 76, 216 30 S 262 36, 292 16" stroke="#0b2a8a" stroke-width="3" fill="none" stroke-dasharray="600" stroke-dashoffset="600" style="animation:dr7 1.3s .3s forwards"/></svg>'+
    '<div style="font-size:13px;color:#9fe0b4">XP +'+total.xp+' • علاقة الإدارة '+(total.rel>=0?'+':'')+total.rel+' • سمعة +'+total.rep+'</div>'+
    '<button class="o7" id="ok7" style="margin-top:10px">ابدأ مسيرتي ▶</button></div>';
   setTimeout(()=>{const e=root.querySelector('#end7');if(e)e.style.opacity=1},1500);
   root.querySelector('#ok7').onclick=()=>{closeScene();try{opts.done&&opts.done(wageNow)}catch(e){}
    /* v10: xp/rep/rel were displayed but never applied in sign mode; done()
       creates S synchronously, so apply on top of the fresh career */
    try{if(typeof S!=='undefined'&&S){S.xp=(S.xp||0)+total.xp;S.fame=Math.max(0,(S.fame||0)+total.rep);
     S.board=Math.max(0,Math.min(100,(S.board==null?50:S.board)+total.rel));if(typeof save==='function')save()}}catch(e){}};
   return;
  }
  root.querySelector('.ov7').innerHTML='<div class="fl7"></div><div class="bar7"><div>التوقيع — '+esc(club)+'</div></div>'+
   '<div class="end7"><b>تم التوقيع</b><div>الراتب الجديد: '+((typeof fmtMoney==='function')?fmtMoney(Math.round((S.wage||500)*total.wage)):'$'+Math.round((S.wage||500)*total.wage).toLocaleString('en-US'))+' في الأسبوع</div>'+
   '<div style="font-size:13px;color:#9fe0b4">XP +'+total.xp+' • علاقة الإدارة '+(total.rel>=0?'+':'')+total.rel+' • سمعة +'+total.rep+'</div>'+
   '<button class="o7" id="ok7" style="margin-top:10px">تمام</button></div>';
  try{S.wage=Math.round((S.wage||500)*total.wage);S.xp=(S.xp||0)+total.xp;S.fame=Math.max(0,(S.fame||0)+total.rep);S.board=Math.max(0,Math.min(100,(S.board==null?50:S.board)+total.rel));S.__negoSeason=S.season;if(typeof save==='function')save()}catch(e){}
  root.querySelector('#ok7').onclick=()=>{closeScene();try{if(S.tab==='hub')render()}catch(e){}};
 }
}
window.openNego=start;
function hook(){
 if(!window.rHub||window.rHub.__h)return;
 const old=window.rHub;
 const w=function(){old.apply(this,arguments);
  try{const c=document.createElement('div');c.className='card';c.style.cursor='pointer';
   c.innerHTML='<h3>غرفة التفاوض (3D)</h3><div class="mut">تفاوض على عقدك مع مدير النادي ووكيلك — كلامك بيتأثر بشخصيتك</div>';
   c.onclick=()=>start();
   if(window.app&&app.appendChild)app.appendChild(c)}catch(e){}}
 w.__h=1;window.rHub=w;
}
setTimeout(hook,400);setTimeout(hook,2500);
})();
