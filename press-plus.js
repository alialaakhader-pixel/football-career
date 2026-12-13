/* press-plus.js — مؤتمر صحفي + غرفة تعاقد بشخصية المستخدم + توقيع بالإصبع.
 *
 * ترتيب التحميل (المنسّق): بعد ui3.js وui7.js وcp11.js، وقبل life-mode.js إن أمكن:
 *   <script src="ui3.js"></script><script src="ui7.js"></script><script src="cp11.js"></script>
 *   <script src="press-plus.js?v=1"></script>
 * يعمل دفاعيًا بأي ترتيب (يعيد محاولة الربط بعد 0.5s و2s)، وغياب أي واجهة لا يكسر اللعبة.
 *
 * ما يستخدمه من القائم:
 *  - cp11.js window.openPress3D: غرفة مؤتمر 3D (شخصية جالسة خلف طاولة، صحفيون،
 *    ميكروفونات، كاميرات، فلاشات، إيماءات idle، أسئلة بأثر morale/fame/media/board/xp + save).
 *    cp11 يقرأ الشكل من opts.look||S.look فقط، لذا نمرّر له window.AVATAR صراحةً.
 *  - ui7.js window.openNego: غرفة التفاوض 3D؛ توقيعها الحالي مرسوم جاهز (اسم بخط يد/SVG)
 *    وليس رسم المستخدم، لذا نلفّ done في وضع sign ونطلب توقيع إصبع حقيقي قبل بدء المسيرة.
 *  - ui3.js pressScene/contract: pressScene يُلفّ ليمرّ عبر openPress؛ و__cc.contract يُستبدل
 *    بغرفة التعاقد هنا (ملحوظة: استدعاء contract() الداخلي في startSigning لا يمرّ بـ__cc،
 *    لكنه لا يُستخدم إلا عند غياب openNego أصلًا — عندها يبقى المسار القديم كما هو دون كسر).
 *
 * API لعامل الحياة وغيره:
 *   PRESS_PLUS.openPress({questions?|q?,a?,done?})   // questions بصيغة cp11 أو {q,a:[[نص,{m,f}]]}
 *   PRESS_PLUS.openContract({name?,club?,league?,pos?,wage?,years?,nat?,done(res),onCancel?})
 *        res={signed:true,signature:dataURL} | {signed:false,cancelled:true}
 *   PRESS_PLUS.signature() -> dataURL|null   (localStorage: el6_signature_v1)
 *   PRESS_PLUS.clearSignature()
 *   PRESS_PLUS.injectSignature()  // حقن دفاعي على بطاقة اللاعب (.card.hero) و. ppr .sig
 *
 * محرّر الوجه: إن وُجد window.FACE_EDITOR.applyTo وAVATAR.face نمرّر face داخل look إلى cp11،
 * ونستدعي applyTo(rootEl, window.THREE) دفاعيًا على مشاهدنا الاحتياطية. لتطبيقه على شخصية
 * cp11/ui7 الـ3D يحتاج المنسّق سطرًا بعد إنشاء الشخصية هناك:
 *   try{window.FACE_EDITOR&&FACE_EDITOR.applyTo(playerRoot,THREE)}catch(e){}
 * لأن cp11/ui7 لا يعرّضان جذر شخصية المستخدم للخارج.
 */
(function (root) {
'use strict';
var SIG_KEY = 'el6_signature_v1';
var AVK = 'legend_av_v1';

/* ---------- pure helpers (قابلة للاختبار) ---------- */
function clamp(v, lo, hi) { v = +v || 0; return Math.max(lo, Math.min(hi, v)); }
function esc(s) { return String(s == null ? '' : s).replace(/[<>&"']/g, function (c) {
  return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function storage() { try { return root.localStorage || null; } catch (e) { return null; } }

function readSignature(store) {
  store = store || storage(); if (!store) return null;
  try {
    var raw = store.getItem(SIG_KEY); if (!raw) return null;
    if (raw.indexOf('data:image') === 0) return raw;
    var o = JSON.parse(raw);
    return (o && typeof o.img === 'string' && o.img.indexOf('data:image') === 0) ? o.img : null;
  } catch (e) { return null; }
}
function writeSignature(img, meta, store) {
  store = store || storage(); if (!store || !img) return false;
  try {
    store.setItem(SIG_KEY, JSON.stringify({ img: img, at: Date.now(),
      name: (meta && meta.name) || '', club: (meta && meta.club) || '' }));
    return true;
  } catch (e) { return false; }
}
function eraseSignature(store) {
  store = store || storage(); if (!store) return false;
  try { store.removeItem(SIG_KEY); return true; } catch (e) { return false; }
}
/* strokes: [[{x,y},...],...] بإحداثيات CSS px */
function inkLength(strokes) {
  var L = 0; (strokes || []).forEach(function (st) {
    for (var i = 1; i < st.length; i++)
      L += Math.hypot(st[i].x - st[i - 1].x, st[i].y - st[i - 1].y);
  }); return L;
}
function inkPoints(strokes) { return (strokes || []).reduce(function (n, s) { return n + s.length; }, 0); }
/* اعتماد التوقيع يتطلب رسمًا حقيقيًا: طول حبر كافٍ ونقاط كافية (لا نقرة واحدة) */
function canApprove(strokes) { return inkLength(strokes) >= 140 && inkPoints(strokes) >= 10; }

/* تطبيع الأسئلة إلى صيغة cp11: [{who,q,a:[[نص,{xp,media,fans,board,morale,kind}]]}] */
function normAnswer(a) {
  var t = Array.isArray(a) ? a[0] : (a && (a.t || a.text)) || '';
  var e = (Array.isArray(a) ? a[1] : a) || {};
  return [String(t), {
    xp: clamp(e.xp != null ? e.xp : 6, 0, 20),
    media: clamp(e.media != null ? e.media : (e.f || 0), -6, 6),
    fans: clamp(e.fans || 0, -6, 6),
    board: clamp(e.board || 0, -6, 6),
    morale: clamp(e.morale != null ? e.morale : (e.m || 0), -8, 8),
    kind: e.kind || 'calm'
  }];
}
function normalizeQuestions(opts) {
  opts = opts || {};
  var qs = null;
  if (Array.isArray(opts.questions) && opts.questions.length) qs = opts.questions;
  else if (opts.q) qs = [{ who: opts.who || 'صحفي — المؤتمر الرسمي', q: opts.q, a: opts.a || [] }];
  if (!qs) return null;
  return qs.map(function (q) {
    return { who: String(q.who || 'صحفي'), q: String(q.q || 'سؤال من الصحافة'),
             a: (q.a || q.opts || []).map(normAnswer) };
  }).filter(function (q) { return q.a.length; });
}
/* أثر إجابات المؤتمر ضمن حدود آمنة — يُستخدم في المشهد الاحتياطي فقط
   (cp11 يطبّق أثره بنفسه؛ لا تطبيق مزدوج). */
function applyEffects(state, tot) {
  if (!state) return null;
  tot = tot || {};
  var fameD = clamp(Math.round(((tot.media || 0) + (tot.fans || 0)) / 2), -3, 6);
  state.morale = clamp((state.morale == null ? 50 : state.morale) + clamp(tot.morale || 0, -12, 12), 0, 100);
  state.fame = Math.max(0, (state.fame || 0) + fameD);
  state.media = clamp((state.media == null ? 50 : state.media) + clamp(tot.media || 0, -12, 12), 0, 100);
  state.board = clamp((state.board == null ? 50 : state.board) + clamp(tot.board || 0, -12, 12), 0, 100);
  state.xp = Math.max(0, (state.xp || 0) + clamp(tot.xp || 0, 0, 40));
  return { morale: state.morale, fame: state.fame, fameDelta: fameD };
}

var DEFAULT_QS = [
  { who: 'صحفي — التلفزيون', q: 'إيه أول رسالة تحب توصلها للجمهور النهاردة؟', a: [
    ['أنا هنا أشتغل وأكسب ثقتكم في الملعب', { m: 5, f: 2, kind: 'lead' }],
    ['استعدوا… جاي أكتب اسمي هنا', { m: 2, f: 5, kind: 'conf' }],
    ['شكرًا على الاستقبال، وهنبدأ شغل على طول', { m: 6, f: 1, kind: 'hum' }]] },
  { who: 'صحفي — الجريدة', q: 'الضغط في النادي ده كبير. هتتعامل معاه إزاي؟', a: [
    ['الضغط جزء من اللعبة، وأنا بحبه', { m: 4, f: 3, kind: 'conf' }],
    ['هركّز في التدريب وأسمع للمدرب', { m: 6, f: 1, kind: 'calm' }],
    ['مش بفكر في الضغط أصلًا', { m: -2, f: 2, kind: 'hot' }]] },
  { who: 'صحفي — الراديو', q: 'هدفك الشخصي في أول موسم؟', a: [
    ['أثبّت مكاني وأساعد الفريق يكسب', { m: 6, f: 1, kind: 'lead' }],
    ['أكون هدّاف الفريق', { m: 1, f: 5, kind: 'amb' }],
    ['أتطور كل يوم وأتعلم من الكبار', { m: 5, f: 1, kind: 'hum' }]] }
];

/* أسئلة سياقية من حالة المسيرة الحقيقية (فورمة/إصابة/عقد/شهرة) — أو null بلا حالة */
function contextualQuestions(s) {
  s = s || getS();
  if (!s || typeof s !== 'object') return null;
  var st = s.st || {}, apps = +st.apps || 0;
  if (!apps && !(+s.injury > 0) && !(s.contract != null && +s.contract <= 1)) return null;
  var avg = apps ? (+st.rat || 0) / apps : 0, qs = [];
  var A = function (lead, conf, hum) { return [
    [lead, { morale: 5, media: 2, board: 2, xp: 8 }],
    [conf, { morale: 1, media: 5, fans: 4, xp: 8 }],
    [hum, { morale: 6, media: 1, board: 3, xp: 8 }]]; };
  if (+s.injury > 0) qs.push({ who: 'صحفي — الشؤون الطبية',
    q: 'إصابتك أبعدتك ' + Math.round(s.injury) + ' أسابيع. جاهز للعودة؟',
    a: A('ألتزم بخطة التأهيل وأعود جاهزًا 100%', 'سأعود أقوى مما كنت', 'أشكر الطاقم الطبي والجمهور') });
  if (apps >= 3 && avg >= 7.4) qs.push({ who: 'صحفي — التلفزيون',
    q: 'تقييمك ' + avg.toFixed(1) + ' وسجلت ' + (+st.goals || 0) + ' أهداف. سر التألق؟',
    a: A('الفضل للفريق والمدرب', 'لسه عندي أكثر، استعدوا', 'شغل يومي وتركيز كامل') });
  else if (apps >= 4 && avg > 0 && avg < 6.5) qs.push({ who: 'صحفي — الجريدة',
    q: 'أداؤك تراجع (تقييم ' + avg.toFixed(1) + '). هل تخشى فقدان مكانك؟',
    a: A('أتحمل المسؤولية وأعمل على العودة', 'الرد يكون في الملعب', 'فترة صعبة وستنتهي قريبًا') });
  if (s.contract != null && +s.contract <= 1) qs.push({ who: 'صحفي — سوق الانتقالات',
    q: 'عقدك يقترب من النهاية. باقٍ أم راحل؟',
    a: A('تركيزي مع فريقي ووكيلـي يدير الملف', 'من يريدني يدفع قيمتي', 'أحب هذا النادي وجمهوره') });
  if ((+s.fame || 0) >= 40) qs.push({ who: 'صحفي — السوشيال ميديا',
    q: 'شهرتك انفجرت مؤخرًا. كيف تتعامل مع الأضواء؟',
    a: A('الأضواء نتيجة الشغل، والملعب أولًا', 'أنا مولود للنجومية', 'أبقى قريبًا من الجمهور دائمًا') });
  if (!qs.length) qs.push({ who: 'صحفي — التلفزيون', q: 'إيه رسالتك للجمهور هذا الأسبوع؟',
    a: A('هنقاتل على كل نقطة', 'استعدوا لموسم كبير', 'شكرًا لدعمكم الدائم') });
  return qs.slice(0, 4);
}
/* بنود عقد مشتقة من الراتب والمدة — تُعرض في غرفة التوقيع وتُختبر وحدويًا */
function contractClauses(d) {
  d = d || {};
  var wage = Math.max(50, +d.wage || 200), years = Math.max(1, Math.min(6, +d.years || 3));
  var m = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  return [
    { t: 'مكافأة هدف', v: m(wage * 0.18) + ' عن كل هدف رسمي' },
    { t: 'مكافأة صناعة', v: m(wage * 0.12) + ' عن كل تمريرة حاسمة' },
    { t: 'مكافأة فوز', v: m(wage * 0.10) + ' عند فوز الفريق بمشاركتك' },
    { t: 'مكافأة ولاء', v: m(wage * 2) + ' نهاية كل موسم مكتمل' },
    { t: 'شرط جزائي', v: m(wage * 52 * years * 0.6) + ' للفسخ من طرف واحد' },
    { t: 'حقوق الصورة', v: 'للنادي استخدام صورتك تسويقيًا طوال مدة العقد' },
    { t: 'التأمين الطبي', v: 'علاج وتأهيل كامل على نفقة النادي عند الإصابة' }
  ];
}
function signatureScore(strokes) {
  var ink = inkLength(strokes), pts = inkPoints(strokes), n = (strokes || []).length;
  if (!ink || !pts) return 0;
  return Math.round(clamp(Math.min(ink / 420, 1) * 55 + Math.min(pts / 60, 1) * 30 +
    Math.min(n / 3, 1) * 15, 0, 100));
}
function signatureInfo(store) {
  var img = readSignature(store);
  if (!img) return { signed: false };
  var meta = {};
  try { var raw = JSON.parse((store || storage()).getItem(SIG_KEY) || '{}'); meta = raw.meta || raw || {}; } catch (e) {}
  return { signed: true, name: meta.name || '', club: meta.club || '', at: meta.at || null };
}

/* ---------- الوصول الدفاعي لحالة اللعبة ---------- */
function getS() {
  try { if (root.S) return root.S; } catch (e) {}
  try { return (typeof S !== 'undefined') ? S : null; } catch (e) { return null; }
}
function doSave() { try { if (typeof save === 'function') save(); else if (root.save) root.save(); } catch (e) {} }
function doToast(t) { try { if (typeof toast === 'function') toast(t); else if (root.toast) root.toast(t); } catch (e) {} }
function avatarLook() {
  var a = null;
  try { a = root.AVATAR || null; } catch (e) {}
  if (!a) { try { var st = storage(); a = st ? JSON.parse(st.getItem(AVK) || 'null') : null; } catch (e) {} }
  a = a || {};
  return { skin: a.skin || '#c98a63', hair: a.hair || '#2a1a10', style: a.style || 0,
           h: a.h || 1, b: a.b || 1, num: a.num || 10, kit: a.kit || '#26c06a',
           name: a.name || '', face: a.face || null };
}
function clubName() {
  try { if (typeof myClub === 'function') return myClub().name; } catch (e) {}
  var s = getS();
  try { return s.clubs[s.club].name; } catch (e) { return 'النادي'; }
}
function applyFace(el) {
  try {
    var fe = root.FACE_EDITOR, look = avatarLook();
    if (fe && typeof fe.applyTo === 'function' && look.face) fe.applyTo(el, root.THREE || null);
  } catch (e) {}
}
function once(fn) { var done = false; return function () {
  if (done) return; done = true; if (fn) fn.apply(null, arguments); }; }

/* ---------- شخصية جالسة (SVG من AVATAR) للمشاهد الاحتياطية/التعاقد ---------- */
function hairSVG(style, hair, skin) {
  switch (+style || 0) {
    case 1: return '<path d="M-34 -6 Q-36 -40 0 -42 Q36 -40 34 -6 Q20 -22 0 -22 Q-20 -22 -34 -6Z" fill="' + hair + '"/>';
    case 2: return '<path d="M-30 -18 Q0 -44 30 -18 Q0 -30 -30 -18Z" fill="' + skin + '" opacity=".35"/>';
    case 3: return '<g fill="' + hair + '"><circle cx="-26" cy="-26" r="20"/><circle cx="0" cy="-38" r="24"/><circle cx="26" cy="-26" r="20"/><circle cx="-34" cy="-6" r="14"/><circle cx="34" cy="-6" r="14"/></g>';
    case 4: return '<path d="M-9 -34 Q0 -78 9 -34 L7 -16 Q0 -24 -7 -16Z" fill="' + hair + '"/>';
    case 5: return '<path d="M-36 34 L-38 -14 Q-34 -44 0 -44 Q34 -44 38 -14 L36 34 L24 34 L26 -8 Q14 -24 0 -24 Q-14 -24 -26 -8 L-24 34Z" fill="' + hair + '"/>';
    case 6: return '<g fill="' + hair + '">' + [-28, -14, 0, 14, 28].map(function (x) {
      return '<circle cx="' + x + '" cy="' + (-30 - Math.abs(14 - Math.abs(x)) * .4) + '" r="13"/>'; }).join('') + '</g>';
    default: return '<path d="M-35 -4 Q-38 -42 0 -44 Q38 -42 35 -4 Q24 -26 0 -26 Q-24 -26 -35 -4Z" fill="' + hair + '"/>';
  }
}
function seatedSVG(look, suit) {
  var skin = esc(look.skin), hair = esc(look.hair), kit = esc(look.kit || '#26c06a');
  var bw = 1 + ((look.b || 1) - 1) * .5;
  return '<svg class="pp-fig" viewBox="0 0 300 300" aria-label="شخصيتك جالسة">' +
    '<rect x="62" y="96" width="176" height="150" rx="22" fill="#101a30" stroke="#2c3d70" stroke-width="3"/>' + /* ظهر الكرسي */
    '<g transform="translate(150,0) scale(' + bw.toFixed(2) + ',1)"><g class="pp-body">' +
      '<path d="M-58 300 L-52 168 Q-50 128 0 124 Q50 128 52 168 L58 300Z" fill="' + (suit ? '#1b2029' : kit) + '"/>' +
      (suit ? '<path d="M-20 126 L0 196 L20 126 L12 122 L0 140 L-12 122Z" fill="#f2f4f7"/>' +
              '<path d="M-4 140 L4 140 L6 196 L0 208 L-6 196Z" fill="' + kit + '"/>' :
              '<rect x="-52" y="176" width="104" height="12" fill="#ffffff33"/><text x="0" y="232" text-anchor="middle" font-size="34" font-weight="900" fill="#fff">' + esc(look.num || 10) + '</text>') +
      '<path class="pp-arm pp-arm-r" d="M48 150 Q86 176 92 224 L70 232 Q58 196 38 176Z" fill="' + (suit ? '#1b2029' : kit) + '"/>' +
      '<path class="pp-arm pp-arm-l" d="M-48 150 Q-86 176 -92 224 L-70 232 Q-58 196 -38 176Z" fill="' + (suit ? '#232a38' : kit) + '"/>' +
      '<circle cx="84" cy="232" r="12" fill="' + skin + '"/><circle cx="-84" cy="232" r="12" fill="' + skin + '"/>' +
      '<rect x="-11" y="102" width="22" height="30" rx="8" fill="' + skin + '"/>' +
      '<g class="pp-head" transform="translate(0,74)">' +
        '<ellipse cx="0" cy="0" rx="35" ry="40" fill="' + skin + '"/>' +
        hairSVG(look.style, hair, skin) +
        '<circle cx="-13" cy="2" r="3.4" fill="#1a120c"/><circle cx="13" cy="2" r="3.4" fill="#1a120c"/>' +
        '<path d="M-19 -8 Q-13 -12 -7 -8 M7 -8 Q13 -12 19 -8" stroke="#1a120c" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<path class="pp-mouth" d="M-10 18 Q0 26 10 18" stroke="#7a4632" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '</g></g></g></svg>';
}
function micSVG(x) {
  return '<svg class="pp-mic" style="left:' + x + '%" viewBox="0 0 40 90">' +
    '<ellipse cx="20" cy="86" rx="15" ry="4" fill="#11141c"/><rect x="18" y="34" width="4" height="50" fill="#22262f"/>' +
    '<rect x="9" y="6" width="22" height="34" rx="11" fill="#2a2f38"/><rect x="9" y="20" width="22" height="9" fill="#ffb800"/>' +
    '<path d="M12 12h16M12 17h16M12 33h16" stroke="#454c5c" stroke-width="2"/></svg>';
}
function camSVG(side) {
  return '<svg class="pp-cam pp-cam-' + side + '" viewBox="0 0 120 150">' +
    '<path d="M60 78 L34 148 M60 78 L86 148 M60 78 L60 148" stroke="#0c0f16" stroke-width="7" stroke-linecap="round"/>' +
    '<rect x="18" y="26" width="84" height="54" rx="9" fill="#141926"/><rect x="30" y="12" width="34" height="16" rx="5" fill="#141926"/>' +
    '<circle cx="60" cy="53" r="19" fill="#05080f" stroke="#39445e" stroke-width="4"/><circle cx="60" cy="53" r="8" fill="#274b7a"/>' +
    '<circle class="pp-rec" cx="92" cy="36" r="5" fill="#ff3b30"/></svg>';
}

/* ---------- CSS ---------- */
var cssDone = false;
function injectCSS() {
  if (cssDone || typeof document === 'undefined') return; cssDone = true;
  var st = document.createElement('style'); st.id = 'pp-css';
  st.textContent = [
    '.pp-ov{position:fixed;inset:0;z-index:100200;direction:rtl;font-family:inherit;color:#fff;overflow:hidden;background:radial-gradient(120% 90% at 50% 0%,#16305e 0%,#081226 55%,#04070f 100%)}',
    '.pp-wall{position:absolute;inset:0 0 34% 0;background:linear-gradient(180deg,#0d2147,#081630);border-bottom:4px solid #ffb800;overflow:hidden}',
    '.pp-wall:before{content:"EL 6 • BE A LEGEND • ";position:absolute;inset:8px 0 auto 0;text-align:center;font-weight:900;letter-spacing:6px;color:#ffffff14;font-size:clamp(18px,4vw,34px);white-space:nowrap}',
    '.pp-club{position:absolute;top:52px;left:0;right:0;text-align:center;font-size:clamp(15px,3vw,22px);font-weight:800;color:#ffd23f;text-shadow:0 2px 12px #000}',
    '.pp-stage{position:absolute;left:0;right:0;bottom:0;height:72%;display:flex;align-items:flex-end;justify-content:center}',
    '.pp-seat{position:relative;width:min(42vw,310px);margin-bottom:23vh;filter:drop-shadow(0 18px 24px #000a)}',
    '.pp-fig{width:100%;display:block}',
    '.pp-head{transform-origin:0 30px;animation:ppSway 4.6s ease-in-out infinite}',
    '.pp-body{animation:ppBob 3.8s ease-in-out infinite}',
    '@keyframes ppSway{0%,100%{transform:translate(0,74px) rotate(-1.6deg)}50%{transform:translate(0,72px) rotate(1.6deg)}}',
    '@keyframes ppBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}',
    '.pp-talk .pp-mouth{animation:ppTalk .28s ease-in-out infinite alternate}',
    '@keyframes ppTalk{from{transform:scaleY(.6)}to{transform:scaleY(1.35)}}',
    '.pp-gesture .pp-arm-r{transform-origin:44px 156px;animation:ppGes .9s ease-in-out}',
    '@keyframes ppGes{0%,100%{transform:rotate(0)}35%{transform:rotate(-16deg)}70%{transform:rotate(6deg)}}',
    '.pp-table{position:absolute;left:50%;transform:translateX(-50%);bottom:20vh;width:min(92vw,760px);height:9vh;background:linear-gradient(180deg,#7a5230,#4a2f18 30%,#2c1c0e);border-radius:10px 10px 4px 4px;box-shadow:0 22px 40px #000c,inset 0 3px 0 #a97c4c;z-index:3}',
    '.pp-plate{position:absolute;left:50%;top:16%;transform:translateX(-50%);background:#0e131b;border:1px solid #d9aa3e;color:#e8c05a;border-radius:6px;padding:3px 18px;font-weight:800;font-size:14px;white-space:nowrap}',
    '.pp-mic{position:absolute;bottom:27.5vh;width:34px;transform:translateX(-50%) rotate(-7deg);z-index:4;filter:drop-shadow(0 4px 6px #0009)}',
    '.pp-cam{position:absolute;bottom:4vh;width:min(20vw,130px);z-index:5;opacity:.96}',
    '.pp-cam-r{right:1.5vw}.pp-cam-l{left:1.5vw;transform:scaleX(-1)}',
    '.pp-rec{animation:ppRec 1.2s steps(1) infinite}@keyframes ppRec{50%{opacity:.15}}',
    '.pp-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:6;animation:ppFl 2.7s infinite}',
    '@keyframes ppFl{0%,91%,95%,100%{opacity:0}92.5%{opacity:.55}97%{opacity:.3}}',
    '.pp-press{position:absolute;left:0;right:0;bottom:-6px;height:9vh;z-index:5;background:radial-gradient(60px 46px at 12% 100%,#05080f 62%,transparent 63%),radial-gradient(70px 52px at 34% 100%,#070b14 62%,transparent 63%),radial-gradient(60px 46px at 58% 100%,#05080f 62%,transparent 63%),radial-gradient(72px 54px at 82% 100%,#070b14 62%,transparent 63%)}',
    '.pp-bar{position:absolute;top:0;left:0;right:0;z-index:8;display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:linear-gradient(#000a,#0000);font-size:13px;font-weight:700}',
    '.pp-skip{background:#0007;border:1px solid #ffffff44;color:#fff;border-radius:10px;padding:6px 14px;font-family:inherit;cursor:pointer}',
    '.pp-dlg{position:absolute;left:0;right:0;bottom:0;z-index:8;padding:14px 16px calc(16px + env(safe-area-inset-bottom));background:linear-gradient(#0000,#000e 40%)}',
    '.pp-who{font-size:12px;color:#ffd23f;margin-bottom:5px;font-weight:700}',
    '.pp-say{font-size:16px;line-height:1.6;margin-bottom:10px;max-width:900px}',
    '.pp-opts{display:flex;flex-direction:column;gap:8px;max-width:900px}',
    '.pp-o{background:#101c3ae8;border:1px solid #2c3d70;color:#fff;border-radius:12px;padding:10px 14px;font-size:14px;font-family:inherit;text-align:right;cursor:pointer}',
    '.pp-o:active{background:#1b2c58}',
    '.pp-sum{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;background:#000c;text-align:center;padding:18px}',
    '.pp-sum b{font-size:25px;color:#ffd23f}',
    '.pp-btn{background:linear-gradient(135deg,#ffb800,#ff7a00);border:0;border-radius:11px;padding:12px 22px;font-family:inherit;font-weight:800;color:#241500;font-size:15px;cursor:pointer}',
    '.pp-btn[disabled]{opacity:.38;cursor:not-allowed}',
    '.pp-btn2{background:#16244a;border:1px solid #2c3d70;color:#fff;border-radius:11px;padding:11px 18px;font-family:inherit;font-weight:700;font-size:14px;cursor:pointer}',
    /* غرفة التعاقد */
    '.pp-room{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:2vw;padding:54px 14px 14px;box-sizing:border-box}',
    '.pp-desk{position:relative;width:min(34vw,300px);align-self:flex-end;margin-bottom:4vh}',
    '.pp-paper{background:linear-gradient(180deg,#fdfaf0,#f1ead6);color:#1c2333;border-radius:8px;box-shadow:0 26px 60px #000d;padding:20px 22px;width:min(94vw,520px);max-height:calc(100dvh - 76px);overflow:auto;box-sizing:border-box;transform:rotate(-.4deg)}',
    '.pp-paper h3{text-align:center;margin:0 0 4px;font-size:20px;color:#0d2a5e}',
    '.pp-paper .pp-sub{text-align:center;font-size:12px;color:#6a7285;margin-bottom:12px}',
    '.pp-row{display:flex;justify-content:space-between;gap:12px;padding:6px 2px;border-bottom:1px dashed #c9c0a4;font-size:14px}',
    '.pp-row span{color:#6a7285}.pp-row b{color:#12244d}',
    '.pp-padwrap{margin-top:14px}',
    '.pp-padlabel{font-size:13px;font-weight:800;color:#0d2a5e;margin-bottom:6px;display:flex;justify-content:space-between}',
    '.pp-pad{width:100%;height:150px;display:block;background:#fffdf4;border:2px dashed #b8ab84;border-radius:10px;touch-action:none;cursor:crosshair}',
    '.pp-padline{border-top:2px solid #12244d;margin:2px 8px 0}',
    '.pp-actions{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}',
    '.pp-actions .pp-btn{flex:1}',
    '.pp-hint{font-size:12px;color:#8a7f5c;margin-top:8px;text-align:center}',
    '.pp-stamp{display:none;text-align:center;margin-top:10px}',
    '.pp-stamp img{max-width:78%;max-height:110px}',
    '.pp-stamp .pp-ok{display:inline-block;border:3px solid #128a4c;color:#128a4c;font-weight:900;border-radius:8px;padding:2px 14px;transform:rotate(-5deg);font-size:17px}',
    '.pp-sig-img{display:block;max-width:190px;max-height:64px;margin:8px auto 2px;background:rgba(253,250,240,.92);border-radius:8px;padding:3px 12px;box-sizing:border-box}',
    '@media (max-width:700px){.pp-desk{display:none}.pp-seat{width:min(58vw,280px);margin-bottom:30vh}.pp-table{bottom:27vh}.pp-mic{bottom:34.5vh}.pp-cam{width:21vw;bottom:24vh}}'
  ].join('\n');
  document.head.appendChild(st);
}

/* ---------- المؤتمر: احتياطي DOM/CSS عند غياب cp11 ---------- */
function pressFallback(opts) {
  injectCSS();
  var qs = normalizeQuestions(opts) || normalizeQuestions({ questions: DEFAULT_QS });
  var look = avatarLook(), idx = 0, tot = { xp: 0, media: 0, fans: 0, board: 0, morale: 0 };
  var finish = once(opts && opts.done);
  var rootEl = document.createElement('div'); rootEl.className = 'pp-ov'; rootEl.id = 'ppPress';
  rootEl.innerHTML =
    '<div class="pp-wall"><div class="pp-club">' + esc(clubName()) + ' — مؤتمر صحفي 🎙️</div></div>' +
    '<div class="pp-stage"><div class="pp-seat">' + seatedSVG(look, true) + '</div></div>' +
    '<div class="pp-table"><div class="pp-plate">' + esc(look.name || 'كن أسطورة') + '</div></div>' +
    micSVG(38) + micSVG(50) + micSVG(62) + camSVG('r') + camSVG('l') +
    '<div class="pp-press"></div><div class="pp-flash"></div>' +
    '<div class="pp-bar"><div>🎙️ مؤتمر صحفي</div><button class="pp-skip" data-pp="skip">تخطي</button></div>' +
    '<div class="pp-dlg"></div>';
  document.body.appendChild(rootEl);
  applyFace(rootEl);
  var close = function () { rootEl.remove(); finish(); };
  rootEl.querySelector('[data-pp=skip]').onclick = close;
  var dlg = rootEl.querySelector('.pp-dlg');
  function ask() {
    var q = qs[idx];
    if (!q) return summary();
    rootEl.classList.add('pp-talk');
    dlg.innerHTML = '<div class="pp-who">' + esc(q.who) + ' (' + (idx + 1) + '/' + qs.length + ')</div>' +
      '<div class="pp-say">' + esc(q.q) + '</div><div class="pp-opts">' +
      q.a.map(function (a, i) { return '<button class="pp-o" data-i="' + i + '">' + esc(a[0]) + '</button>'; }).join('') + '</div>';
    dlg.querySelectorAll('.pp-o').forEach(function (b) {
      b.onclick = function () {
        var e = q.a[+b.dataset.i][1];
        ['xp', 'media', 'fans', 'board', 'morale'].forEach(function (k) { tot[k] += e[k] || 0; });
        rootEl.classList.remove('pp-gesture'); void rootEl.offsetWidth; rootEl.classList.add('pp-gesture');
        idx++; ask();
      };
    });
  }
  function summary() {
    rootEl.classList.remove('pp-talk');
    var applied = applyEffects(getS(), tot);
    if (applied) doSave();
    var line = function (n, v) { return '<div>' + n + ' ' + (v >= 0 ? '+' : '') + v + '</div>'; };
    var d = document.createElement('div'); d.className = 'pp-sum';
    d.innerHTML = '<b>انتهى المؤتمر الصحفي</b>' + line('معنويات', tot.morale) +
      line('إعلام', tot.media) + line('جماهير', tot.fans) + line('ثقة الإدارة', tot.board) +
      line('شهرة', applied ? applied.fameDelta : 0) + line('خبرة', tot.xp) +
      '<button class="pp-btn" data-pp="ok">تمام</button>';
    rootEl.appendChild(d);
    d.querySelector('[data-pp=ok]').onclick = close;
  }
  ask();
  return true;
}

/* ---------- المؤتمر: الواجهة العامة ---------- */
function openPress(opts) {
  opts = opts || {};
  var finish = once(opts.done);
  try {
    if (!opts.forceFallback && typeof root.openPress3D === 'function') {
      var qs = normalizeQuestions(opts) ||
        normalizeQuestions({ questions: contextualQuestions() });
      var arg = { look: avatarLook(), done: finish };
      if (qs) arg.questions = qs; /* بلا أسئلة: أسئلة cp11 الافتراضية المتعددة */
      root.openPress3D(arg);
      return true;
    }
  } catch (e) { try { root.__ppPressErr = String(e && e.message || e); } catch (_) {} }
  if (!normalizeQuestions(opts)) {
    var cq = contextualQuestions();
    if (cq) opts = Object.assign({}, opts, { questions: cq });
  }
  try { return pressFallback(Object.assign({}, opts, { done: finish })); }
  catch (e) { finish(); return false; }
}

/* ---------- غرفة التعاقد + التوقيع بالإصبع ---------- */
function contractData(opts) {
  var cf = null, s = getS();
  try { cf = root.__cc && root.__cc.CF ? root.__cc.CF() : null; } catch (e) {}
  var look = avatarLook();
  return {
    name: opts.name || (cf && cf.name) || (s && s.name) || look.name || 'اللاعب',
    club: opts.club || (cf && cf.club && cf.club.n) || clubName(),
    league: opts.league || '',
    pos: opts.pos || (cf && cf.pos) || (s && s.pos) || '',
    nat: opts.nat || (cf && cf.nat) || (s && s.nat) || '',
    wage: opts.wage || (cf && cf.wage) || (s && s.wage) || 200,
    years: opts.years || (s && s.contract) || 3
  };
}
function openContract(opts) {
  opts = opts || {};
  if (typeof document === 'undefined' || !document.body) {
    var f0 = once(function (res) {
      if (opts.onCancel) opts.onCancel(res);
      if (opts.done) opts.done(res);
    });
    f0({ signed: false, cancelled: true });
    return false;
  }
  injectCSS();
  var d = contractData(opts), look = avatarLook();
  var finish = once(function (res) {
    if (res && res.signed && opts.onSigned) opts.onSigned(res);
    if (res && !res.signed && opts.onCancel) opts.onCancel(res);
    if (opts.done) opts.done(res);
  });
  var rootEl = document.createElement('div'); rootEl.className = 'pp-ov'; rootEl.id = 'ppContract';
  var money = '$' + (+d.wage || 0).toLocaleString('en-US');
  try { if (typeof fmtMoney === 'function') money = fmtMoney(+d.wage || 0); } catch (e) {}
  var rows = [['اللاعب', d.name], ['النادي', d.club]];
  if (d.league) rows.push(['الدوري', d.league]);
  if (d.pos) rows.push(['المركز', d.pos]);
  if (d.nat) rows.push(['الدولة', d.nat]);
  rows.push(['مدة العقد', d.years + (d.years === 1 ? ' موسم' : ' مواسم')],
            ['الراتب', money + ' أسبوعياً'], ['قيمة الصفقة', 'انتقال حر']);
  rootEl.innerHTML =
    '<div class="pp-wall"><div class="pp-club">غرفة التوقيع ✍️ ' + esc(d.club) + '</div></div>' +
    '<div class="pp-room"><div class="pp-desk"><div class="pp-seat" style="width:100%;margin:0">' +
      seatedSVG(look, true) + '</div><div class="pp-table" style="position:relative;left:auto;transform:none;width:112%;margin:12% -6% 0;height:54px"></div></div>' +
    '<div class="pp-paper"><h3>عقد لاعب محترف</h3><div class="pp-sub">أنا اللاعب <b>' + esc(d.name) +
      '</b> أتعهد باللعب لصالح نادي <b>' + esc(d.club) + '</b> وفق الشروط التالية:</div>' +
      rows.map(function (r) { return '<div class="pp-row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') +
      '<div class="pp-sub" style="margin-top:8px"><b>بنود إضافية ملزمة:</b></div>' +
      contractClauses(d).map(function (c) {
        return '<div class="pp-row"><span>' + esc(c.t) + '</span><b style="text-align:left">' + esc(c.v) + '</b></div>';
      }).join('') +
      '<div class="pp-padwrap"><div class="pp-padlabel"><span>✍️ توقيعك بإصبعك هنا</span><span data-pp="ink"></span></div>' +
      '<canvas class="pp-pad" data-pp="pad"></canvas><div class="pp-padline"></div>' +
      '<div class="pp-hint" data-pp="hint">ارسم توقيعك بإصبعك أو الفأرة — لا يُعتمد العقد بدون توقيعك الحقيقي</div></div>' +
      '<div class="pp-stamp" data-pp="stamp"><img alt="توقيعك"><br><span class="pp-ok">تم التوقيع ✓</span></div>' +
      '<div class="pp-actions"><button class="pp-btn" data-pp="approve" disabled>اعتماد التوقيع ✍</button>' +
      '<button class="pp-btn2" data-pp="undo">تراجع</button><button class="pp-btn2" data-pp="clear">مسح</button>' +
      '<button class="pp-btn2" data-pp="cancel">إلغاء</button></div></div></div>' +
    '<div class="pp-flash"></div>';
  document.body.appendChild(rootEl);
  applyFace(rootEl);

  var pad = rootEl.querySelector('[data-pp=pad]'), ctx = pad.getContext('2d');
  var approveBtn = rootEl.querySelector('[data-pp=approve]');
  var hint = rootEl.querySelector('[data-pp=hint]'), inkEl = rootEl.querySelector('[data-pp=ink]');
  var strokes = [], cur = null, lastT = 0;
  function fit() {
    var r = pad.getBoundingClientRect(), dpr = Math.min(2.5, root.devicePixelRatio || 1);
    pad.width = Math.max(280, Math.round(r.width * dpr));
    pad.height = Math.max(120, Math.round(r.height * dpr));
    redraw();
  }
  function redraw() {
    ctx.clearRect(0, 0, pad.width, pad.height);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#12244d';
    var sx = pad.width / pad.getBoundingClientRect().width;
    strokes.forEach(function (st) {
      for (var i = 1; i < st.length; i++) {
        ctx.beginPath();
        ctx.lineWidth = (st[i].w || 3) * sx;
        ctx.moveTo(st[i - 1].x * sx, st[i - 1].y * sx);
        var mx = (st[i - 1].x + st[i].x) / 2 * sx, my = (st[i - 1].y + st[i].y) / 2 * sx;
        ctx.quadraticCurveTo(st[i - 1].x * sx, st[i - 1].y * sx, mx, my);
        ctx.lineTo(st[i].x * sx, st[i].y * sx);
        ctx.stroke();
      }
      if (st.length === 1) { ctx.beginPath(); ctx.arc(st[0].x * sx, st[0].y * sx, 1.8 * sx, 0, 7); ctx.fillStyle = '#12244d'; ctx.fill(); }
    });
    var ok = canApprove(strokes);
    approveBtn.disabled = !ok;
    inkEl.textContent = strokes.length ? (ok ? '✓ توقيع جاهز (جودة ' + signatureScore(strokes) + '%)' : 'كمّل التوقيع…') : '';
  }
  function pos(e) { var r = pad.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  pad.addEventListener('pointerdown', function (e) {
    e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (_) {}
    var p = pos(e); p.w = 3.4; cur = [p]; strokes.push(cur); lastT = performance.now(); redraw();
  });
  pad.addEventListener('pointermove', function (e) {
    if (!cur) return; e.preventDefault();
    var p = pos(e), prev = cur[cur.length - 1];
    var dist = Math.hypot(p.x - prev.x, p.y - prev.y);
    if (dist < 1.2) return;
    var now = performance.now(), dt = Math.max(1, now - lastT); lastT = now;
    var speed = dist / dt; /* سماكة متغيرة: أسرع = أرفع، وضغط القلم إن توفر */
    var w = clamp(4.6 - speed * 1.5, 1.6, 4.6);
    if (e.pressure && e.pointerType === 'pen') w = clamp(1.4 + e.pressure * 4, 1.4, 5);
    p.w = prev.w + (w - prev.w) * .45;
    cur.push(p); redraw();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
    pad.addEventListener(ev, function () { cur = null; redraw(); });
  });
  rootEl.querySelector('[data-pp=clear]').onclick = function () { strokes = []; cur = null; redraw(); };
  rootEl.querySelector('[data-pp=undo]').onclick = function () { strokes.pop(); cur = null; redraw(); };
  rootEl.querySelector('[data-pp=cancel]').onclick = function () {
    rootEl.remove(); finish({ signed: false, cancelled: true });
  };
  approveBtn.onclick = function () {
    if (!canApprove(strokes)) { hint.textContent = '⚠️ وقّع بإصبعك أولًا — العقد لا يُعتمد بدون توقيع'; return; }
    var img = exportSignature(strokes);
    if (!img) { hint.textContent = 'تعذّر حفظ التوقيع، جرّب مرة أخرى'; return; }
    writeSignature(img, d);
    var stamp = rootEl.querySelector('[data-pp=stamp]');
    stamp.querySelector('img').src = img; stamp.style.display = 'block';
    approveBtn.disabled = true; approveBtn.textContent = 'تم اعتماد التوقيع ✓';
    doToast('تم التوقيع ✍️ أهلاً بيك في ' + d.club);
    injectSignature();
    setTimeout(function () { rootEl.remove(); finish({ signed: true, signature: img }); }, 1100);
  };
  fit();
  if (root.addEventListener) root.addEventListener('resize', fit);
  return true;
}
/* تصدير مضغوط: قصّ لحدود الحبر، عرض أقصى 640، خلفية شفافة */
function exportSignature(strokes) {
  try {
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    strokes.forEach(function (st) { st.forEach(function (p) {
      minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); }); });
    var padPx = 14, w = Math.max(40, maxX - minX + padPx * 2), h = Math.max(30, maxY - minY + padPx * 2);
    var scale = Math.min(2, 640 / w);
    var cv = document.createElement('canvas');
    cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
    var g = cv.getContext('2d');
    g.scale(scale, scale); g.translate(-minX + padPx, -minY + padPx);
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#12244d';
    strokes.forEach(function (st) {
      for (var i = 1; i < st.length; i++) {
        g.beginPath(); g.lineWidth = st[i].w || 3;
        g.moveTo(st[i - 1].x, st[i - 1].y); g.lineTo(st[i].x, st[i].y); g.stroke();
      }
    });
    return cv.toDataURL('image/png');
  } catch (e) { return null; }
}

/* ---------- حقن التوقيع على بطاقة اللاعب / العقد القائم ---------- */
function injectSignature() {
  try {
    if (typeof document === 'undefined') return false;
    var img = readSignature(); if (!img) return false;
    injectCSS();
    var targets = [];
    var sig = document.querySelector('.ppr .sig'); if (sig) targets.push(sig);
    var card = document.querySelector('.card.hero'); if (card) targets.push(card);
    var doneAny = false;
    targets.forEach(function (t) {
      if (t.querySelector('.pp-sig-img')) { doneAny = true; return; }
      var im = document.createElement('img');
      im.className = 'pp-sig-img'; im.alt = 'توقيع اللاعب'; im.src = img;
      t.appendChild(im); doneAny = true;
    });
    return doneAny;
  } catch (e) { return false; }
}
function watchCard() {
  try {
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    var t = 0;
    new MutationObserver(function () {
      clearTimeout(t); t = setTimeout(injectSignature, 450);
    }).observe(document.body, { childList: true, subtree: false });
  } catch (e) {}
}

/* ---------- لفّ التدفقات القائمة دفاعيًا ---------- */
function installWraps() {
  try {
    if (typeof root.pressScene === 'function' && !root.pressScene.__pp) {
      var origPress = root.pressScene;
      var wPress = function (P, done) {
        try { return openPress({ q: P && P.q, a: P && P.a, done: done }); }
        catch (e) { return origPress(P, done); }
      };
      wPress.__pp = 1; root.pressScene = wPress;
    }
  } catch (e) {}
  try {
    if (typeof root.openNego === 'function' && !root.openNego.__pp) {
      var origNego = root.openNego;
      var wNego = function (opts) {
        opts = opts || {};
        if (opts.mode !== 'sign' || typeof opts.done !== 'function')
          return origNego.apply(this, arguments);
        var origDone = opts.done;
        var wrapped = Object.assign({}, opts, { done: function (wage) {
          /* بعد اتفاق التفاوض: توقيع إصبع حقيقي قبل بدء المسيرة.
             إلغاء = عودة آمنة لنموذج الإنشاء (لا مسيرة ناقصة ولا كسر). */
          try {
            openContract({ name: opts.name, club: opts.club, league: opts.league,
              pos: opts.pos, nat: opts.nat, wage: wage || opts.wage,
              done: function (res) {
                if (res && res.signed) return origDone(wage);
                try { if (root.__cc && root.__cc.form) return root.__cc.form(); } catch (e) {}
                origDone(wage); /* لا مخرج آخر: لا نكسر الإنشاء */
              } });
          } catch (e) { origDone(wage); }
        } });
        return origNego.call(this, wrapped);
      };
      wNego.__pp = 1; root.openNego = wNego;
    }
  } catch (e) {}
  try {
    if (root.__cc && typeof root.__cc.contract === 'function' && !root.__cc.contract.__pp) {
      var wContract = function () {
        try {
          openContract({ done: function (res) {
            if (res && res.signed) { try { root.__cc.startCareer(); } catch (e) {} }
            else { try { root.__cc.form(); } catch (e) {} }
          } });
        } catch (e) { /* يبقى المسار القديم متاحًا عبر إعادة التحميل */ }
      };
      wContract.__pp = 1; root.__cc.contract = wContract;
    }
  } catch (e) {}
}

var api = {
  openPress: openPress,
  openContract: openContract,
  signature: function () { return readSignature(); },
  clearSignature: function () {
    var ok = eraseSignature();
    try { document.querySelectorAll('.pp-sig-img').forEach(function (n) { n.remove(); }); } catch (e) {}
    return ok;
  },
  injectSignature: injectSignature,
  questions: function (s) { return contextualQuestions(s) || DEFAULT_QS; },
  clauses: contractClauses,
  signatureInfo: function () { return signatureInfo(); },
  signatureScore: signatureScore,
  _test: { SIG_KEY: SIG_KEY, readSignature: readSignature, writeSignature: writeSignature,
    eraseSignature: eraseSignature, inkLength: inkLength, canApprove: canApprove,
    normalizeQuestions: normalizeQuestions, applyEffects: applyEffects,
    avatarLook: avatarLook, DEFAULT_QS: DEFAULT_QS, installWraps: installWraps,
    contextualQuestions: contextualQuestions, contractClauses: contractClauses,
    signatureScore: signatureScore, signatureInfo: signatureInfo }
};
root.PRESS_PLUS = api;

try {
  installWraps(); injectSignature(); watchCard();
  if (root.setTimeout) { root.setTimeout(installWraps, 500); root.setTimeout(installWraps, 2000);
    root.setTimeout(injectSignature, 800); }
} catch (e) {}
})(typeof window !== 'undefined' ? window : globalThis);
