/* hud-layout.js — v15 HUD root fix: ONE authoritative layout for every
   match-HUD element, replacing the pile-up of partial overrides that used
   to fight each other (index.html base + landscape block, ui2 landscape
   cluster, ui3 scorebug, ui4 extra buttons, football-plus top-right
   buttons, cine score bug). Those layers only agreed in landscape, so in
   portrait (body rotated 90deg by index.html, frame = landscape dims but
   the landscape media query does NOT match) buttons landed on top of each
   other: تبطيء over بينية, power buttons over مراوغة/لوب, تخصيص التحكم
   over the stick, stamina over LIVE, and the cine score bug sat on the
   top-right utility row duplicating the score.

   This sheet is unconditional (no orientation media query): the match
   frame is landscape-shaped in both orientations. Every box below is
   placed on a fixed grid anchored to the frame corners/centre, sized so
   nothing overlaps and nothing clips at 844x390, 1280x800, and the
   portrait equivalents (390x844 / 800x1280 rotated frames).
   BOXES is the single source: CSS is generated from it and
   tests/hud-layout.test.mjs computes rects from the same data.
   User-dragged control offsets (ui4 edit mode) are transforms on top of
   these boxes and remain the user's choice; defaults are overlap-free. */
(function (g) {
'use strict';
/* anchor: exactly one of left/right (+ optional center offset), one of
   top/bottom. dy = default transform translateY applied by ui4 (stick). */
var BOXES = [
  /* top-left: the ONE scorebug + sub-line + momentum (no second score) */
  { id: 'mtop',        sel: '#mtop',            left: 10,  top: 8,    w: 380, h: 34 },
  { id: 'msub',        sel: '#msub',            left: 10,  top: 44,   w: 220, h: 16 },
  { id: 'bcBug',       sel: '#bcBug',           left: 10,  top: 64,   w: 168, h: 38 },
  { id: 'bCfg',        sel: '#bCfg',            left: 10,  top: 104,  w: 132, h: 36 },
  /* top-centre: LIVE + stamina, flash message under them */
  { id: 'mlive',       sel: '#mlive',           cx: -168,  top: 46,   w: 56,  h: 20 },
  { id: 'staminaHud',  sel: '#staminaHud',      cx: -59,   top: 44,   w: 118, h: 24 },
  { id: 'msg3',        sel: '#msg3',            left: 220, right: 260, top: 90, h: 30 },
  /* top-right utility rows */
  { id: 'mq',          sel: '#mq',              right: 8,   top: 8,   w: 64,  h: 36 },
  { id: 'mqq',         sel: '#mqq',             right: 80,  top: 8,   w: 64,  h: 36 },
  { id: 'mqc',         sel: '#mqc',             right: 152, top: 8,   w: 92,  h: 36 },
  { id: 'gearM',       sel: '#gearM',           right: 8,   top: 50,  w: 40,  h: 36 },
  { id: 'fplusShot',   sel: '#fplusShot',       right: 56,  top: 50,  w: 150, h: 36 },
  { id: 'fplusWeatherBtn', sel: '#fplusWeatherBtn', right: 214, top: 50, w: 104, h: 36 },
  /* power buttons row (right offsets come from pwButtons(): 14 + i*72) */
  { id: 'pw0',         sel: null,               right: 14,  top: 94,  w: 62,  h: 62 },
  { id: 'pw1',         sel: null,               right: 86,  top: 94,  w: 62,  h: 62 },
  { id: 'pw2',         sel: null,               right: 158, top: 94,  w: 62,  h: 62 },
  /* left thumb: stick (ui4 default transform raises it 46px) + switch */
  { id: 'joy',         sel: '#joy',             left: 22,  bottom: 16, w: 118, h: 118, dy: -46 },
  { id: 'bSwitch',     sel: '#bSwitch',         left: 152, bottom: 14, w: 56,  h: 56 },
  /* minimap bottom-centre */
  { id: 'mmap',        sel: '#mmap',            cx: -60,   bottom: 6, w: 120, h: 62 },
  /* right thumb cluster, three rows, incl. optional ui4 extra buttons */
  { id: 'bShoot',      sel: '#bShoot',          right: 14,  bottom: 12,  w: 84, h: 84 },
  { id: 'bPass',       sel: '#bPass',           right: 108, bottom: 12,  w: 68, h: 68 },
  { id: 'bThrough',    sel: '#bThrough',        right: 186, bottom: 12,  w: 60, h: 60 },
  { id: 'bSlow',       sel: '#bSlow',           right: 256, bottom: 12,  w: 54, h: 54 },
  { id: 'chargeBar',   sel: '#chargeBar',       right: 14,  bottom: 102, w: 84, h: 10 },
  { id: 'bSk1',        sel: '#bSk1',            right: 16,  bottom: 118, w: 64, h: 64 },
  { id: 'bRun',        sel: '#bRun',            right: 110, bottom: 92,  w: 62, h: 62 },
  { id: 'bTackle',     sel: '#bTackle',         right: 186, bottom: 84,  w: 60, h: 60 },
  { id: 'bCur',        sel: '#bCur',            right: 256, bottom: 84,  w: 56, h: 56 },
  { id: 'bSk2',        sel: '#bSk2',            right: 96,  bottom: 168, w: 58, h: 58 },
  { id: 'bPow',        sel: '#bPow',            right: 186, bottom: 156, w: 56, h: 56 },
  { id: 'bThr',        sel: '#bThr',            right: 256, bottom: 156, w: 56, h: 56 }
];
function rectOf(b, W, H) {
  var w = (b.left != null && b.right != null) ? W - b.left - b.right : b.w;
  var x = b.cx != null ? W / 2 + b.cx
        : b.left != null ? b.left
        : W - b.right - w;
  var y = b.top != null ? b.top : H - b.bottom - b.h;
  return { id: b.id, x: x, y: y + (b.dy || 0), w: w, h: b.h,
           x2: x + w, y2: y + (b.dy || 0) + b.h };
}
function overlaps(a, b) {
  return a.x < b.x2 && b.x < a.x2 && a.y < b.y2 && b.y < a.y2;
}
function css() {
  var out = ['/* generated from BOXES in hud-layout.js — edit there */'];
  BOXES.forEach(function (b) {
    if (!b.sel) return;
    var p = ['position:absolute!important'];
    if (b.cx != null) p.push('left:calc(50% + ' + b.cx + 'px)!important', 'right:auto!important', 'transform:none!important');
    else if (b.left != null && b.right != null) p.push('left:' + b.left + 'px!important', 'right:' + b.right + 'px!important', 'width:auto!important');
    else if (b.left != null) p.push('left:' + b.left + 'px!important', 'right:auto!important');
    else p.push('right:calc(' + b.right + 'px + env(safe-area-inset-right))!important', 'left:auto!important');
    if (b.top != null) p.push('top:' + b.top + 'px!important', 'bottom:auto!important');
    else p.push('bottom:calc(' + b.bottom + 'px + env(safe-area-inset-bottom))!important', 'top:auto!important');
    if (!(b.left != null && b.right != null)) p.push('width:' + b.w + 'px!important');
    p.push('height:' + b.h + 'px!important', 'box-sizing:border-box!important');
    out.push('#mo ' + b.sel + '{' + p.join(';') + '}');
  });
  out.push(
    /* scorebug internals: names ellipsize inside the fixed box, no clip */
    '#mo #mtop{display:flex!important;flex-direction:row-reverse;align-items:stretch;gap:0!important;' +
      'padding:0!important;background:#071633ee!important;border-radius:3px;border-bottom:2px solid #ffd23f;' +
      'overflow:hidden;font-size:12px!important;direction:ltr;z-index:6}',
    '#mo #mtop span{padding:5px 8px;min-width:0;display:flex;align-items:center}',
    '#mo #mh1,#mo #mh2{max-width:128px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#mo #mh0{background:#fff!important;color:#071633!important;border:0!important;border-radius:0!important;' +
      'font-size:14px!important;letter-spacing:0!important;padding:5px 10px!important;white-space:nowrap;flex:none}',
    '#mo #msub{z-index:4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;' +
      'background:#071633cc;color:#ffd23f;padding:1px 8px;border-radius:0 0 4px 4px;direction:rtl;pointer-events:none}',
    /* momentum/possession only — the score lives in #mtop alone */
    '#mo #bcBug{right:auto!important;z-index:4;pointer-events:none}',
    '#mo #bcBug .bcIn{padding:4px 8px 5px;border-radius:8px}',
    '#mo #msg3{z-index:5;text-align:center;font-size:20px!important;line-height:1.25;' +
      'overflow:hidden;pointer-events:none}',
    '#mo #mlive{transform:none!important;z-index:5;justify-content:center}',
    '#mo #staminaHud{transform:none!important;z-index:5;justify-content:center;align-items:center}',
    '#mo #mq,#mo #mqc,#mo #mqq,#mo #gearM,#mo #bCfg,#mo #fplusShot,#mo #fplusWeatherBtn{' +
      'z-index:7;background:#071633cc!important;color:#fff!important;border:1px solid #2a3a70!important;' +
      'border-radius:8px!important;font-size:12px!important;padding:6px 8px!important;min-height:0!important;' +
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#mo #gearM{border-radius:50%!important;padding:0!important}',
    '#mo #mmap{z-index:4;background:#071633aa;border:1px solid #ffffff44;border-radius:4px;pointer-events:none}',
    '#mo .pwbtn{top:94px!important;bottom:auto!important;width:62px!important;height:62px!important;' +
      'font-size:18px!important;z-index:5}',
    '#mo #joy{z-index:4}',
    '#mo .gb{z-index:5;overflow:hidden}',
    /* decorative emoji strip used to run across the scorebug */
    '#mo #fplusCrowd{display:none!important}',
    'body.matchOn #el6Build{display:none!important}',
    /* v16: إنهاء must always be tappable — above broadcast chips, the
       loading pill and utility rows, and never pointer-events:none */
    '#mo #mq{z-index:30!important;pointer-events:auto!important}',
    '#mo #bcBug,#mo #bcStrip,#mo #bcTicker,#mo #bcPulse{pointer-events:none!important}',
    '#ld3{pointer-events:none!important}#ld3 button{pointer-events:auto!important}',
    /* v16: moments in portrait — canvas + HUD + message fit the frame,
       exit button never sits on the score HUD */
    '#ov.show{box-sizing:border-box;padding:calc(8px + env(safe-area-inset-top)) 10px calc(10px + env(safe-area-inset-bottom))}',
    '#ov #hud{max-width:100%;flex-wrap:wrap;justify-content:center;text-align:center}',
    '#ov #cv{max-height:calc(100dvh - 168px);width:auto;max-width:96vw}',
    '#ov #msg{max-width:96vw;text-align:center}',
    '#ov #ovExit{z-index:6;min-height:44px}',
    '@media (orientation:portrait){#ov.show{gap:8px}#ov #hud{padding-inline-end:92px}}'
  );
  return out.join('\n');
}
var api = { BOXES: BOXES, rectOf: rectOf, overlaps: overlaps, css: css };
g.HUDLAYOUT = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
/* v16: possession 100%/101% and frozen-clock fixes. cine.js computes
   possession by rounding both sides independently (51+50=101) and shows
   100-0 from the first sampled touch; its minute trusts any dur. Route
   both through MatchCore's tested helpers. */
try {
  if (typeof window !== 'undefined' && window.BCAST && window.BCAST.logic && g.MatchCore) {
    window.BCAST.logic.possession = function (poss) { return g.MatchCore.possessionPct(poss); };
    window.BCAST.logic.minute = function (M) {
      return M ? g.MatchCore.matchMinute(M.t || 0, M.dur) : 0;
    };
  }
} catch (e) {}
if (typeof document !== 'undefined' && document.head) {
  var st = document.createElement('style');
  st.id = 'hudLayout';
  st.textContent = css();
  document.head.appendChild(st);
}
})(typeof window !== 'undefined' ? window : globalThis);
