/* audit-theme.js — هوية «كحلي/أسود عميق + أزرق كهربائي + أبيض + فضي»
   يُحمَّل آخر سكربت. يحقن <style id="auditTheme"> فقط، بلا واجهة جديدة.
   لا يلمس أزرار/HUD/كانفس المباراة (#mo .gb .pwbtn #hud #ctl ...).
   التحكم البرمجي: window.AUDIT_THEME.on() / .off()  (localStorage: legend_theme_audit) */
(function () {
  'use strict';
  var KEY = 'legend_theme_audit';

  /* ---------- خلفيات لحظات كورة مولّدة (SVG أصلي، بلا أصول خارجية) ---------- */
  function crowd(x, y, w, h, id) {
    return '<pattern id="' + id + '" width="18" height="14" patternUnits="userSpaceOnUse">' +
      '<circle cx="4" cy="5" r="3" fill="#c9d6ea" opacity=".5"/>' +
      '<circle cx="13" cy="10" r="3" fill="#2f7bff" opacity=".45"/>' +
      '<circle cx="9" cy="2" r="2.2" fill="#ffffff" opacity=".35"/></pattern>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="url(#' + id + ')"/>';
  }
  function flood(x, flip) {
    var d = flip ? -1 : 1;
    return '<g><polygon points="' + x + ',96 ' + (x + d * 330) + ',430 ' + (x + d * 60) + ',430" fill="#bcd6ff" opacity=".07"/>' +
      '<rect x="' + (x - 4) + '" y="96" width="8" height="150" fill="#0a1428"/>' +
      '<rect x="' + (x - 42) + '" y="52" width="84" height="46" rx="7" fill="#060d1e" stroke="#8fa8cc" stroke-width="2"/>' +
      '<g fill="#ffffff"><circle cx="' + (x - 24) + '" cy="66" r="6"/><circle cx="' + x + '" cy="66" r="6"/><circle cx="' + (x + 24) + '" cy="66" r="6"/>' +
      '<circle cx="' + (x - 24) + '" cy="84" r="6"/><circle cx="' + x + '" cy="84" r="6"/><circle cx="' + (x + 24) + '" cy="84" r="6"/></g>' +
      '<circle cx="' + x + '" cy="75" r="86" fill="url(#glow)"/></g>';
  }
  function ball(cx, cy, r, rim) {
    var p = 'M0 ' + (-r * .38) + ' L' + (r * .36) + ' ' + (-r * .12) + ' L' + (r * .22) + ' ' + (r * .31) +
            ' L' + (-r * .22) + ' ' + (r * .31) + ' L' + (-r * .36) + ' ' + (-r * .12) + ' Z';
    return '<g transform="translate(' + cx + ' ' + cy + ')">' +
      '<ellipse cx="0" cy="' + (r * 1.04) + '" rx="' + (r * 1.05) + '" ry="' + (r * .17) + '" fill="#000" opacity=".45"/>' +
      '<circle r="' + r + '" fill="#eef3fb"/><path d="' + p + '" fill="#0a1a38"/>' +
      '<g fill="#274b85" opacity=".85">' +
      '<path d="M0 ' + (-r) + ' L' + (r * .18) + ' ' + (-r * .62) + ' L' + (-r * .18) + ' ' + (-r * .62) + ' Z"/>' +
      '<path d="M' + (r * .95) + ' ' + (-r * .3) + ' L' + (r * .52) + ' ' + (-r * .16) + ' L' + (r * .6) + ' ' + (-r * .52) + ' Z"/>' +
      '<path d="M' + (r * .6) + ' ' + (r * .8) + ' L' + (r * .3) + ' ' + (r * .42) + ' L' + (r * .62) + ' ' + (r * .3) + ' Z"/>' +
      '<path d="M' + (-r * .6) + ' ' + (r * .8) + ' L' + (-r * .62) + ' ' + (r * .3) + ' L' + (-r * .3) + ' ' + (r * .42) + ' Z"/>' +
      '<path d="M' + (-r * .95) + ' ' + (-r * .3) + ' L' + (-r * .6) + ' ' + (-r * .52) + ' L' + (-r * .52) + ' ' + (-r * .16) + ' Z"/></g>' +
      '<circle r="' + r + '" fill="none" stroke="' + rim + '" stroke-width="' + Math.max(2, r * .045) + '"/></g>';
  }
  var stadium =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 760" preserveAspectRatio="xMidYMid slice">' +
    '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#0a1c42"/><stop offset=".45" stop-color="#050d22"/><stop offset="1" stop-color="#02040a"/></linearGradient>' +
    '<radialGradient id="glow"><stop offset="0" stop-color="#dbeafe" stop-opacity=".85"/>' +
    '<stop offset=".4" stop-color="#2f7bff" stop-opacity=".28"/><stop offset="1" stop-color="#2f7bff" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="pitch" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#0d3a5c"/><stop offset="1" stop-color="#04101f"/></linearGradient></defs>' +
    '<rect width="1280" height="760" fill="url(#sky)"/>' +
    '<ellipse cx="640" cy="120" rx="560" ry="190" fill="url(#glow)" opacity=".55"/>' +
    flood(150, false) + flood(1130, true) +
    '<rect x="0" y="238" width="1280" height="150" fill="#071228"/>' + crowd(0, 246, 1280, 134, 'cr') +
    '<rect x="0" y="232" width="1280" height="7" fill="#2f7bff" opacity=".8"/>' +
    '<rect x="0" y="388" width="1280" height="34" fill="#0a1834"/>' +
    '<g fill="#d7e4f7" opacity=".75"><rect x="70" y="398" width="210" height="13" rx="6"/><rect x="370" y="398" width="210" height="13" rx="6" fill="#2f7bff"/>' +
    '<rect x="670" y="398" width="210" height="13" rx="6"/><rect x="970" y="398" width="210" height="13" rx="6" fill="#2f7bff"/></g>' +
    '<polygon points="0,760 210,422 1070,422 1280,760" fill="url(#pitch)"/>' +
    '<g fill="#ffffff" opacity=".05"><polygon points="210,422 350,422 250,760 60,760"/>' +
    '<polygon points="490,422 630,422 600,760 420,760"/><polygon points="770,422 910,422 960,760 780,760"/></g>' +
    '<g fill="none" stroke="#eaf2ff" stroke-opacity=".5" stroke-width="4">' +
    '<polygon points="120,724 268,452 1012,452 1160,724"/><line x1="640" y1="452" x2="640" y2="724"/>' +
    '<ellipse cx="640" cy="592" rx="170" ry="54"/></g>' +
    '<g transform="translate(1015 470)" fill="#02060f" opacity=".82">' +
    '<ellipse cx="6" cy="252" rx="118" ry="17" fill="#000" opacity=".5"/>' +
    '<circle cx="0" cy="-118" r="27"/><path d="M-22-92h46l12 96-24 4-4 92-30 4-8-88-38 76-28-12 44-86-14-92-58-58 20-22 52 48 22-8 24 6 50-52 22 20-56 60Z"/></g>' +
    ball(905, 688, 40, '#7db4ff') + '</svg>';
  var ballScene =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 560" preserveAspectRatio="xMidYMid slice">' +
    '<defs><linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#0a1e46"/><stop offset="1" stop-color="#02050d"/></linearGradient>' +
    '<radialGradient id="glow2"><stop offset="0" stop-color="#dbeafe" stop-opacity=".8"/>' +
    '<stop offset="1" stop-color="#2f7bff" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="900" height="560" fill="url(#sky2)"/>' +
    '<rect x="0" y="150" width="900" height="104" fill="#071228"/>' + crowd(0, 156, 900, 92, 'cr2') +
    '<rect x="0" y="146" width="900" height="6" fill="#2f7bff" opacity=".8"/>' +
    '<circle cx="110" cy="80" r="120" fill="url(#glow2)"/><circle cx="790" cy="80" r="120" fill="url(#glow2)"/>' +
    '<polygon points="0,560 150,254 750,254 900,560" fill="#07263f"/>' +
    '<g fill="#ffffff" opacity=".05"><polygon points="150,254 300,254 210,560 40,560"/>' +
    '<polygon points="450,254 600,254 590,560 400,560"/></g>' +
    '<g fill="none" stroke="#eaf2ff" stroke-opacity=".45" stroke-width="4">' +
    '<ellipse cx="450" cy="430" rx="250" ry="72"/><line x1="450" y1="254" x2="450" y2="560"/></g>' +
    ball(690, 408, 92, '#2f7bff') + '</svg>';
  var STADIUM = 'url("data:image/svg+xml,' + encodeURIComponent(stadium) + '")';
  var BALL = 'url("data:image/svg+xml,' + encodeURIComponent(ballScene) + '")';

  /* ---------- الثيم ---------- */
  var css = [
    ':root{--bg:#04070f;--card:#0a1226;--card2:#101c3d;--line:rgba(178,196,226,.30);' +
      '--g:#2f7bff;--o:#7db4ff;--gold:#d7dee9;--red:#ff5d6d;--tx:#f4f7ff;--mut:#aebdd8;' +
      '--audit-blue:#2f7bff;--audit-blue2:#5b9bff;--audit-silver:#d7dee9;--audit-line:rgba(192,208,234,.32);' +
      '--audit-glass:linear-gradient(160deg,rgba(18,32,68,.90),rgba(5,10,24,.94));' +
      '--audit-stadium:' + STADIUM + ';--audit-ball:' + BALL + '}',
    /* استثناء المباراة: إعادة متغيراتها الأصلية داخلها حتى لا تتسرب الهوية إليها */
    '#mo,#ov,#hud{--g:#c6ff3d;--o:#19e3ff;--gold:#ffd23f;--line:#27365e;--mut:#8d9bc0}',

    /* خلفية الجسم: لحظة ملعب ثابتة خلف كل الشاشات (ليست خلفية سادة) */
    'html{background:#03060e!important;scroll-padding-bottom:130px}',
    'body{background:transparent!important;color:var(--tx)}',
    'body:before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;' +
      'background:linear-gradient(180deg,rgba(3,7,17,.62),rgba(2,5,12,.88) 78%),var(--audit-stadium) center top/cover no-repeat,#04070f}',
    'html,body{overflow-x:clip}',
    '#app{max-width:100%;padding-bottom:calc(122px + env(safe-area-inset-bottom))}',
    'body.hubOn #app{padding-bottom:calc(122px + env(safe-area-inset-bottom))}',
    '#app img{max-width:100%}',

    /* أرقام لاتينية داخل العربي: عزل اتجاهي + أرقام جدولية */
    '.coin,.big,.ovr b,.fo b,.fxc b,.fxc i,.cs b,.pc .ov,.pc .sx b,.pc .st b,.s8r b,.mn .hd span,' +
    'table td,.lt td,.attr,.ar,.ob{unicode-bidi:isolate;font-variant-numeric:tabular-nums}',
    '.coin{direction:ltr}',

    /* الشاشة الرئيسية والبطاقات الكبيرة: مشهد ملعب مع تعتيم للقراءة */
    '.mn,.cr{background:linear-gradient(180deg,rgba(4,10,26,.80),rgba(2,6,16,.93)),var(--audit-stadium) center top/cover no-repeat,#050b1a;' +
      'border:1px solid var(--audit-line);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 22px 54px rgba(0,0,0,.65)}',
    '.mcard{background:linear-gradient(180deg,rgba(4,10,26,.30),rgba(2,6,16,.90) 84%),var(--audit-stadium) center 38%/cover no-repeat,#071630;' +
      'border:1px solid rgba(125,180,255,.55);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 24px 60px rgba(0,0,0,.7),0 0 44px rgba(47,123,255,.22)}',
    '.hero,.goldhero{background:linear-gradient(180deg,rgba(4,10,26,.42),rgba(2,6,16,.90)),var(--audit-ball) center/cover no-repeat,#071630!important;' +
      'border:1px solid rgba(192,208,234,.45);box-shadow:0 18px 44px rgba(0,0,0,.6)}',
    '.goldhero:before{background:conic-gradient(from 0deg,transparent,rgba(125,180,255,.16),transparent 25%,rgba(215,222,233,.12),transparent 60%)}',
    '.gh-card{filter:drop-shadow(0 0 16px rgba(125,180,255,.55))}',
    '.bg3,.sp,.scn{background:linear-gradient(180deg,rgba(3,8,20,.66),rgba(2,5,12,.92)),var(--audit-stadium) center/cover no-repeat,#04070f}',
    '.s8m{background:linear-gradient(180deg,rgba(3,8,20,.60),rgba(2,5,12,.92)),var(--audit-stadium) center/cover no-repeat}',
    '.mdl{background:linear-gradient(180deg,rgba(3,8,20,.74),rgba(2,5,12,.92)),var(--audit-stadium) center/cover no-repeat}',
    '.mp .big2{background:linear-gradient(180deg,rgba(4,10,26,.34),rgba(2,6,16,.88)),var(--audit-ball) center 62%/cover no-repeat,#071630;border:1px solid var(--audit-line)}',
    '.pc{border-color:rgba(192,208,234,.65);box-shadow:0 14px 34px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.2)}',
    '.pc .ov{background:linear-gradient(160deg,#f2f6fc,#aebdd8);color:#0a1830}',
    '#cp8stage{border-color:rgba(192,208,234,.5)}',
    '#cp8stage .cp8n{border-color:rgba(125,180,255,.55)}',

    /* بطاقات زجاجية داكنة بحدود فضية */
    '.card,.pn,.cp8box,.s8c,.tip2{background:linear-gradient(160deg,rgba(18,32,68,.90),rgba(5,10,24,.95)),var(--audit-ball) center/cover no-repeat,#070f22;' +
      'border:1px solid var(--audit-line);box-shadow:0 10px 28px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.12)}',
    '.card:before{background:linear-gradient(180deg,var(--audit-blue2),var(--audit-silver))}',
    '.cp8box{border-top:3px solid var(--audit-blue)}',
    '.tile,.li,.cc,.fm,.mdl>div,.app,.fxc,.cs div,.mp .ctl,.seg,.pn3{' +
      'background:var(--audit-glass);border:1px solid var(--audit-line);' +
      'box-shadow:0 10px 26px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.10)}',
    '.tile:after{background:radial-gradient(circle,rgba(47,123,255,.35),transparent 70%)}',
    '.tile small,.li small,.cc small,.fm label,.cr .tp small,.mn .mut,.cr .mut{color:#c3d2ec}',
    '.li i{background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.4),transparent 55%),linear-gradient(150deg,#2f7bff,#0d2a63);' +
      'border:1px solid rgba(215,222,233,.4);color:#fff}',
    '.li .chev{color:var(--audit-blue2);text-shadow:0 0 14px rgba(47,123,255,.55)}',
    '.li:hover,.cc:hover{border-color:rgba(125,180,255,.7)}',
    '.cc.on,.mdl .po.on,.fxc.cur{border-color:var(--audit-blue2);box-shadow:0 0 0 2px rgba(47,123,255,.45),0 12px 28px rgba(0,0,0,.55)}',
    '.fxc i{background:var(--audit-blue);color:#fff}',
    '.fxc s,.mt .tm small,.mp .big2 .tm small,.mp .ctl .gp>span{color:#aebdd8}',
    '.mt{background:linear-gradient(180deg,rgba(4,10,26,.45),rgba(2,6,16,.92)),var(--audit-ball) center/cover no-repeat,#071630!important}',
    '.mt .vs b{color:#eaf2ff}',
    '.pn h4,.cp8box h4,.tip2 h4,.mdl h4{color:#bcd3ff}',
    '.tip2 div,.s8bg{color:#dbe7ff}',
    '.s8bg{background:rgba(10,24,54,.72);border:1px solid var(--audit-line)}',
    '.s8c h3{color:#eaf2ff}.s8r span{color:#aebdd8}.s8r{border-bottom-color:rgba(192,208,234,.16)}',
    '.cp8box .c8t{background:rgba(10,24,54,.78);border:1px solid rgba(192,208,234,.22)}',
    '.cp8box .c8t.on{border-color:var(--audit-blue2);background:rgba(16,42,96,.9);box-shadow:0 0 0 1px rgba(47,123,255,.5)}',
    '.cp8box .c8t small,.cp8box .c8cnt{color:#aebdd8}',
    '.cp8box label{color:#dbe7ff}.cp8box label b{color:#bcd3ff}',
    '.nw b{color:#bcd3ff}.nw div{color:#dbe7ff}',
    '.hint2{color:#b9c9e4}',
    '.app em{background:var(--audit-blue);color:#fff}',
    '.mchips span{color:#eaf2ff}',

    /* عناوين وهوية نصية */
    '.mn .hd b{background-image:linear-gradient(90deg,#fff,#d7dee9,#7db4ff,#fff)}',
    '.mn .hd span{border-color:rgba(192,208,234,.5);color:#fff}',
    '.mcard .tg{background:linear-gradient(90deg,#1f63e0,#2f7bff,#7db4ff,#2f7bff);color:#fff;box-shadow:0 4px 16px rgba(47,123,255,.45)}',
    '.mcard h2{color:#fff;text-shadow:0 6px 30px rgba(0,0,0,.8),0 0 34px rgba(47,123,255,.4)}',
    '.mcard .msub{color:#dbe7ff}',
    '.sp .lg{border-color:var(--audit-silver);color:#eaf2ff;background:radial-gradient(circle at 35% 28%,rgba(125,180,255,.35),rgba(47,123,255,.06))}',
    '.sp h1 b{background-image:linear-gradient(90deg,#fff,#d7dee9,#2f7bff)}',
    '.sp small{color:#aebdd8}.sp .ld{background:#101c3d}',
    '.sp .ld i{background:linear-gradient(90deg,#1f63e0,#7db4ff)}',
    '.coin{background:rgba(7,15,34,.85);border-color:rgba(215,222,233,.65);color:#eef3fb;box-shadow:0 0 14px rgba(125,180,255,.25)}',
    '.lvl{background:linear-gradient(160deg,#7db4ff,#1f63e0);color:#fff}',
    '.tag{background:rgba(10,24,54,.85);border-color:var(--audit-line);color:#bcd3ff}',
    '.ovr{background:linear-gradient(160deg,#f2f6fc,#b9c6dc 60%,#7e93b5);color:#0a1830}',
    '.toast{background:linear-gradient(160deg,#f2f6fc,#c3d2ec);color:#0a1830}',
    '.mut{color:var(--mut)}',
    '.ev{border-bottom-color:rgba(192,208,234,.18)}',
    '.ppr{border-color:var(--audit-silver)}.ppr h3{color:#0d2a63}',
    '.scn .qb{border-color:var(--audit-silver)}',
    '#el6Build{color:#dbe7ff;border-color:rgba(125,180,255,.5)}',
    '#lifeOpen{color:#eaf2ff;border-color:rgba(125,180,255,.55)}',

    /* أزرار أساسية: أزرق كهربائي، لمس ≥48px */
    '.btn,.org,.go,.mp .play{min-height:52px;background:linear-gradient(135deg,#5b9bff,#2f7bff 55%,#1f63e0);color:#fff;' +
      'box-shadow:0 4px 0 #123a7d,0 10px 26px rgba(47,123,255,.35)}',
    '.btn:active{box-shadow:0 1px 0 #123a7d}',
    '.org{background-image:linear-gradient(110deg,#1f63e0 20%,#2f7bff 42%,#bcd6ff 50%,#2f7bff 58%,#1f63e0 80%)}',
    '.org:hover{box-shadow:0 10px 30px rgba(47,123,255,.5)}',
    '.btn.alt{background:linear-gradient(135deg,#f2f6fc,#b9c6dc);color:#0a1830;box-shadow:0 4px 0 #5d7296,0 8px 22px rgba(185,198,220,.25)}',
    '.btn.dark,.bt .dk,.cr .tp .dk{background:rgba(10,24,54,.9);color:#eaf2ff;border:1px solid var(--audit-line);box-shadow:0 4px 0 #050b1a}',
    '.btn.red{background:linear-gradient(135deg,#ff7a93,#e0304f);color:#fff;box-shadow:0 4px 0 #8f1830}',
    '.playbig{animation:none}',
    '.sb,.s8c .bt8 button,.scn .an button{min-height:48px}',
    '.sb{background:linear-gradient(145deg,#2f7bff,#1f63e0);color:#fff}',
    '.sb.t{background:rgba(10,24,54,.9);color:#dbe7ff;border:1px solid var(--audit-line)}',
    '.s8c .bt8 .ok{background:linear-gradient(135deg,#5b9bff,#1f63e0);color:#fff}',
    '.s8c .bt8 .ed{background:rgba(10,24,54,.9);color:#eaf2ff;border:1px solid var(--audit-line)}',
    '.scn .an button{background:rgba(10,24,54,.9);border:1px solid rgba(125,180,255,.5);color:#fff}',
    '.upb{background:var(--audit-blue);color:#fff;width:44px;height:44px;border-radius:10px}',
    '.sellb{background:rgba(10,24,54,.9);border-color:var(--audit-line);color:#bcd3ff;min-height:40px;padding:6px 10px}',
    '.mv span{background:rgba(10,24,54,.85);color:#dbe7ff;border:1px solid rgba(192,208,234,.2)}',
    '.mv span.on{background:var(--audit-blue);color:#fff}',

    /* شرائح/تبويبات/اختيارات */
    '.chip,.ch,.lgs button,.seg button{min-height:48px;background:rgba(10,24,54,.88);border:1px solid var(--audit-line);color:#dbe7ff}',
    '.chip.on,.ch.on,.lgs button.on,.seg button.on,#cp8id .chip.on{background:linear-gradient(135deg,#5b9bff,#1f63e0);color:#fff;border-color:transparent;box-shadow:0 6px 18px rgba(47,123,255,.4)}',
    '#cp8id .chip{background:rgba(10,24,54,.88);color:#eaf2ff;border-color:var(--audit-line)}',
    '.mdl .po{background:rgba(10,24,54,.85);border:1px solid var(--audit-line);color:#eaf2ff;min-height:52px}',
    '.mdl .po em{background:var(--audit-blue);color:#fff}',
    '.li{min-height:64px}.tile{min-height:104px}.cc{min-height:64px}',
    'button:not(.gb):not(.pwbtn):focus-visible,.li:focus-visible,.cc:focus-visible,.tile:focus-visible{' +
      'outline:2px solid var(--audit-blue2);outline-offset:2px}',

    /* حقول وأشرطة تقدم وجداول */
    'input,select,.srch,.fm input,.fm select,.fm .pk{min-height:52px;background:rgba(5,12,28,.92)!important;' +
      'border:1px solid var(--audit-line)!important;color:#fff!important}',
    'input:focus,select:focus{border-color:var(--audit-blue2)!important;box-shadow:0 0 0 3px rgba(47,123,255,.35);outline:none}',
    'label{color:#aebdd8}',
    'input[type=range],.cp8box input[type=range]{accent-color:var(--audit-blue)}',
    '.bar{background:#060f22;border-color:rgba(192,208,234,.25)}',
    '.bar>i,.pr i,.ar .bb i{background:linear-gradient(90deg,#1f63e0,#7db4ff)}',
    '.ob+.pr,.ar .bb{background:#0a1834}',
    'td,th{border-bottom-color:rgba(192,208,234,.16)}',
    'tr.me{background:rgba(47,123,255,.28);color:#fff}',
    '.lt td{border-bottom-color:rgba(192,208,234,.14)}',
    '.lt tr.me td{background:var(--audit-blue);color:#fff}',
    '.lt tr.pro td:first-child{box-shadow:inset 3px 0 var(--audit-blue2)}',
    '.pitch{border-color:rgba(215,222,233,.45)}',
    '.slot.sel .fc{outline-color:var(--audit-blue2)}',
    '.fc.empty{background:rgba(7,15,34,.9)!important;border-color:var(--audit-line);color:#aebdd8}',

    /* شريط علوي #tn وشريط تنقل سفلي */
    '#tn{background:linear-gradient(90deg,rgba(4,8,20,.96),rgba(8,20,48,.96) 55%,rgba(5,12,28,.96));' +
      'border-bottom:2px solid rgba(125,180,255,.65)}',
    '#tn .lk button{color:#aebdd8;min-height:50px}',
    '#tn .lk button.on{color:#fff;border-color:var(--audit-blue)}',
    '#tn .lk b{background:var(--audit-blue);color:#fff}',
    '#tn .cl small{color:#aebdd8}#tn .mn{color:#eef3fb}',
    '#tn .ib{background:linear-gradient(145deg,#12315e,#0a1834);border:1px solid var(--audit-line);color:#fff;width:44px;height:44px}',
    '#nav2,.nav{background:rgba(4,9,22,.94)!important;border:1px solid var(--audit-line)!important;' +
      'box-shadow:0 10px 30px rgba(0,0,0,.6);backdrop-filter:blur(12px)}',
    '#nav2 button,.nav button{color:#aebdd8;min-height:58px;font-size:12.5px}',
    '#nav2 button.on,.nav button.on{color:#7db4ff!important;text-shadow:0 0 12px rgba(47,123,255,.7)}',

    /* بطاقات اللاعبين .fc: رفع النصوص 8–9px دون تغيير أبعاد البطاقة
       (sm ‏62×82 وكبيرة ‏112×150 كما هي، فلا يتأثر الملعب/القوائم).
       التعويض داخلي فقط: مواضع سفلية محسوبة، التفاف الاسم لسطرين كحد
       أقصى مع قصّ نظيف، وشارة القوة في sm تنتقل لركن علوي بدل تغطية
       التقييم. لا يمسّ أزرار المباراة (.gb/‏ui4) إطلاقًا. */
    '.fc .fn{font-size:13px;line-height:1.15;bottom:57px;padding:0 5px;box-sizing:border-box;' +
      'display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;' +
      'text-overflow:ellipsis;text-shadow:0 1px 2px rgba(0,0,0,.30)}',
    '.fc .pwb{bottom:37px;font-size:11.5px;line-height:1.35;padding:1px 0}',
    '.fc .fs{font-size:10.5px;line-height:1.15;bottom:6px;left:5px;right:5px;gap:2px 1px;' +
      'font-weight:650;text-shadow:0 1px 2px rgba(0,0,0,.30)}',
    '.fc .fs b{font-size:12px}',
    '.fc .fs>span{white-space:nowrap;overflow:hidden}',
    '.fc.sm .fo b{line-height:1}',
    '.fc.sm .fo span{display:block;font-size:11px;line-height:1.15;font-weight:850;letter-spacing:.4px}',
    '.fc.sm .fn{font-size:10px;line-height:1.18;bottom:5px;padding:0 3px}',
    '.fc.sm .pwb{top:4px;bottom:auto;left:4px;right:auto;margin:0;padding:1px 4px;' +
      'font-size:11px;line-height:1.25;border-radius:7px}',
    /* بطاقة الكشف أكبر أصلًا: إبقاء مقاساتها مع فكّ تداخل الاسم/القوة */
    '.reveal .fc .fn{font-size:17px;bottom:80px;padding:0 8px}',
    '.reveal .fc .pwb{bottom:54px}',
    '.reveal .fc .fs{font-size:12.5px;bottom:8px;left:8px;right:8px}',
    '.reveal .fc .fs b{font-size:15.5px}',
    '.citem{font-size:11.5px}.sellb{font-size:11.5px}',

    /* مقروئية على التابلت: رفع النصوص الصغيرة جدًا خارج البطاقات */
    '@media (min-width:700px){.mut{font-size:14px}.li small,.tile small{font-size:12.5px}' +
      '.fxc s{font-size:12px}.fxc b{font-size:13px}.lt{font-size:13px}.tag{font-size:12.5px}' +
      '.mchips span{font-size:12px}.hint2{font-size:13.5px}.cp8box .c8t small{font-size:12.5px}' +
      '.s8r{font-size:14px}.ob{font-size:13px}.citem{font-size:12px}}',
    /* موبايل أفقي قصير: الحفاظ على انضغاط القائمة مع لمس مريح */
    '@media (max-height:540px){.li{min-height:54px}.org{min-height:48px}.tile{min-height:84px}}',
    /* هوية موحدة لطبقات المسيرة/الهاتف/المؤتمر: لحظات كورة لا خلفيات سادة */
    '#proLayer{background:linear-gradient(180deg,rgba(3,7,17,.66),rgba(2,5,12,.93) 80%),var(--audit-stadium) center top/cover no-repeat,#04070f!important;color:var(--tx);direction:rtl}',
    '.proCard,.proPlayer,.proNotif{background:linear-gradient(160deg,rgba(18,32,68,.88),rgba(5,10,24,.94)),var(--audit-ball) center/cover no-repeat,#070f22!important;border:1px solid var(--audit-line)!important;border-radius:16px;box-shadow:0 10px 28px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.12)}',
    '.proBtn{background:linear-gradient(135deg,#5b9bff,#2f7bff 55%,#1f63e0)!important;color:#fff!important;border:1px solid rgba(255,255,255,.35)!important;min-height:44px;border-radius:13px;font-weight:900}',
    '.proBtn.dark{background:rgba(10,24,54,.92)!important;color:#eaf2ff!important;border:1px solid var(--audit-line)!important}',
    '.proBtn.alt{background:linear-gradient(135deg,#f2f6fc,#b9c6dc)!important;color:#0a1830!important}',
    '.proBtn:disabled,.btn:disabled,button:disabled{opacity:.45;filter:saturate(.4)}',
    '.pp-ov{background:linear-gradient(180deg,rgba(3,7,17,.55),rgba(2,5,12,.92)),var(--audit-stadium) center/cover no-repeat,#04070f!important;direction:rtl}',
    '.pp-wall{background:linear-gradient(180deg,rgba(4,10,26,.35),rgba(2,6,16,.85)),var(--audit-ball) center 30%/cover no-repeat!important}',
    /* عربي RTL سليم: محاذاة منطقية، عزل الأرقام/اللاتيني، عناوين متوازنة */
    '[dir="rtl"],.proWrap,.pp-ov{text-align:right}',
    'h1,h2,h3,.proCard h3{text-wrap:balance}',
    '.proStat,.proCard b,.proPlayer b,.pp-row b{unicode-bidi:isolate;font-variant-numeric:tabular-nums}',
    'input,select,textarea{background:rgba(10,24,54,.92);color:#eef3ff;border:1px solid var(--audit-line);border-radius:12px;min-height:44px;direction:rtl}',
    'input[type="number"],input[type="tel"]{direction:ltr;text-align:center}',
    /* لمس وتركيز واضحان لكل زر خارج المباراة وداخلها دون تغيير شكلها */
    'button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid var(--audit-blue2);outline-offset:2px}',
    '::selection{background:#2f7bff;color:#fff}',
    '*{scrollbar-width:thin;scrollbar-color:#2f7bff rgba(10,24,54,.6)}',
    '@media (prefers-reduced-motion:reduce){.goldhero:before{animation:none}}'
  ].join('\n');

  var el = document.getElementById('auditTheme');
  if (!el) {
    el = document.createElement('style');
    el.id = 'auditTheme';
    (document.head || document.documentElement).appendChild(el);
  }
  el.textContent = css;

  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function apply(on) { el.disabled = !on; }
  apply(stored() !== 'off'); /* الافتراضي: مشغّل */

  window.AUDIT_THEME = {
    on: function () { apply(true); save('on'); },
    off: function () { apply(false); save('off'); },
    isOn: function () { return !el.disabled; },
    /* هوية قابلة للاستهلاك برمجيًا من أي شاشة جديدة (قيم فقط، بلا أصول خارجية) */
    tokens: function () {
      return { bg: '#04070f', card: '#0a1226', blue: '#2f7bff', blue2: '#5b9bff',
        silver: '#d7dee9', text: '#f4f7ff', muted: '#aebdd8', line: 'rgba(192,208,234,.32)',
        dir: 'rtl', backgrounds: ['stadium', 'ball'] };
    }
  };
})();
