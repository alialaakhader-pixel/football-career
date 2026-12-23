/* v15-career: مصدر حقيقة واحد لبيانات الكارير/الحياة.
   الجذر: أربع جزر بيانات منفصلة كانت تعرض نفس اللاعب بأرقام مختلفة —
   S (legend_career_v1: money/energy/morale/fame/followers/name) مقابل
   life.js (legend_life_v1: money 25000/fitness 78/xp) مقابل
   career-life-plus (el6_life_plus_v1: money 18000/fitness 85) مقابل
   life-mode (el6_life_v1: cash 250/fitness 50/popularity) + AVATAR.name.
   الحل: S هو المصدر الوحيد؛ حقول المرايا تتحول getters/setters عليه
   (defineProperty) فأي قراءة/كتابة من أي شاشة تصيب نفس الرقم، و
   JSON.stringify للمرآة يكتب القيمة الموحدة في مفتاحها فلا تعود
   متناقضة بعد إعادة التحميل. بلا كارير (S=null) ترجع القيمة المحلية
   كما هي. أول ربط يزرع الحقول الناقصة في S (xp/media) من المرآة
   بدل تصفير تقدم قديم. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) { root.CAREER_TRUTH = api; api.install(root); }
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  function num(v, d) { v = +v; return Number.isFinite(v) ? v : d; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[<>&"']/g, function (c) {
      return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* لقطة موحدة للعرض/الاختبار: اللياقة هي S.energy (نفس ما يعرضه الهب) */
  function snapshot(S) {
    if (!S || typeof S !== 'object') return null;
    return {
      name: typeof S.name === 'string' ? S.name : '',
      money: Math.max(0, num(S.money, 0)),
      fitness: clamp(num(S.energy, 100), 0, 100),
      morale: clamp(num(S.morale, 60), 0, 100),
      fame: Math.max(0, num(S.fame, 0)),
      followers: Math.max(0, num(S.followers, 1200)),
      fanTrust: clamp(num(S.fanTrust, 50), 0, 100),
      xp: Math.max(0, num(S.xp, 0))
    };
  }

  var saveTimer = 0;
  function scheduleCareerSave(win) {
    if (!win || saveTimer) return;
    saveTimer = setTimeout(function () {
      saveTimer = 0;
      try {
        if (win.EL6Career && typeof win.EL6Career.save === 'function') win.EL6Career.save();
        else if (typeof win.save === 'function') win.save();
      } catch (e) {}
    }, 250);
    if (saveTimer && typeof saveTimer.unref === 'function') saveTimer.unref();
  }

  /* اربط obj[prop] بحقل S[field]. opts: {min,max,win} */
  function bindField(obj, prop, getS, field, opts) {
    if (!obj || typeof obj !== 'object') return false;
    opts = opts || {};
    var lo = opts.min == null ? -Infinity : opts.min;
    var hi = opts.max == null ? Infinity : opts.max;
    var desc = Object.getOwnPropertyDescriptor(obj, prop);
    if (desc && desc.get && desc.get.__truth === field) return true; /* مربوط أصلًا */
    var backing = clamp(num(obj[prop], 0), lo, hi);
    /* زرع ترحيلي: حقل ناقص في S (xp/media) يأخذ قيمة المرآة مرة واحدة */
    try {
      var S0 = getS();
      if (S0 && typeof S0 === 'object' && !Number.isFinite(+S0[field])) S0[field] = backing;
    } catch (e) {}
    var seededFor = null;
    var getter = function () {
      var S = null;
      try { S = getS(); } catch (e) {}
      if (S && typeof S === 'object') {
        if (Number.isFinite(+S[field])) return clamp(+S[field], lo, hi);
        if (seededFor !== S) { seededFor = S; S[field] = backing; return backing; } /* كارير جديد بنفس الجلسة */
      }
      return backing;
    };
    getter.__truth = field;
    Object.defineProperty(obj, prop, {
      enumerable: true, configurable: true, get: getter,
      set: function (v) {
        var nv = clamp(num(v, getter()), lo, hi);
        backing = nv;
        var S = null;
        try { S = getS(); } catch (e) {}
        if (S && typeof S === 'object') {
          S[field] = nv;
          scheduleCareerSave(opts.win || (typeof window !== 'undefined' ? window : null));
        }
      }
    });
    return true;
  }

  function bindName(av, getS, win) {
    if (!av || typeof av !== 'object') return false;
    var desc = Object.getOwnPropertyDescriptor(av, 'name');
    if (desc && desc.get && desc.get.__truth === 'name') return true;
    var backing = typeof av.name === 'string' ? av.name : '';
    var getter = function () {
      var S = null;
      try { S = getS(); } catch (e) {}
      if (S && typeof S.name === 'string' && S.name.trim()) return S.name;
      return backing;
    };
    getter.__truth = 'name';
    Object.defineProperty(av, 'name', {
      enumerable: true, configurable: true, get: getter,
      set: function (v) {
        backing = String(v == null ? '' : v);
        var S = null;
        try { S = getS(); } catch (e) {}
        if (S && typeof S === 'object' && backing.trim()) {
          S.name = backing.trim();
          if (S.identity && typeof S.identity === 'object') S.identity.name = S.name;
          scheduleCareerSave(win || (typeof window !== 'undefined' ? window : null));
        }
      }
    });
    return true;
  }

  var P100 = { min: 0, max: 100 }, P0 = { min: 0 };
  function withWin(spec, win) {
    var o = { min: spec.min, max: spec.max, win: win };
    return o;
  }
  function bindLife(state, getS, win) {
    if (!state) return false;
    bindField(state, 'money', getS, 'money', withWin(P0, win));
    bindField(state, 'xp', getS, 'xp', withWin(P0, win));
    bindField(state, 'followers', getS, 'followers', withWin(P0, win));
    if (state.stats) {
      bindField(state.stats, 'fitness', getS, 'energy', withWin(P100, win));
      bindField(state.stats, 'morale', getS, 'morale', withWin(P100, win));
      bindField(state.stats, 'fanRel', getS, 'fanTrust', withWin(P100, win));
      bindField(state.stats, 'mediaRel', getS, 'media', withWin(P100, win));
    }
    return true;
  }
  function bindLifePlus(s, getS, win) {
    if (!s) return false;
    bindField(s, 'money', getS, 'money', withWin(P0, win));
    bindField(s, 'fame', getS, 'fame', withWin(P0, win));
    bindField(s, 'followers', getS, 'followers', withWin(P0, win));
    bindField(s, 'fitness', getS, 'energy', withWin(P100, win));
    bindField(s, 'morale', getS, 'morale', withWin(P100, win));
    return true;
  }
  function bindLifeMode(state, getS, win) {
    if (!state) return false;
    bindField(state, 'cash', getS, 'money', withWin(P0, win));
    bindField(state, 'xp', getS, 'xp', withWin(P0, win));
    bindField(state, 'popularity', getS, 'fame', withWin(P0, win));
    bindField(state, 'fitness', getS, 'energy', withWin(P100, win));
    bindField(state, 'morale', getS, 'morale', withWin(P100, win));
    /* المستوى مشتق من XP الموحد دائمًا، لا رقمًا محفوظًا منفصلًا */
    var desc = Object.getOwnPropertyDescriptor(state, 'level');
    if (!desc || !desc.get || desc.get.__truth !== 'level') {
      var getter = function () { return Math.max(1, Math.floor(num(state.xp, 0) / 250) + 1); };
      getter.__truth = 'level';
      Object.defineProperty(state, 'level', {
        enumerable: true, configurable: true, get: getter,
        set: function () { /* مشتق: الكتابة لا تصنع مستوى وهميًا */ }
      });
    }
    return true;
  }

  /* ===== بوابة الـ3D الثقيل (تفاوض/مؤتمر) =====
     الجذر: تحميل+فك ضغط غرفة+بدلة 12MB+ على الخيط الرئيسي أثناء الحوار
     كان يجمد التبويب على التابلت حتى مع ظهور الحوار فورًا، ومهلة
     Promise.race لا توقف فك الضغط الجاري. الحل: على اللمس/الأجهزة
     الضعيفة الوضع الخفيف هو الافتراضي (حوار كامل بلا تحميل)، والـ3D
     بزر صريح؛ على سطح المكتب يبدأ بعد خمول قصير وبمهلة صارمة. */
  function shouldLoad3D(env) {
    env = env || {};
    if (env.saveData) return false;
    if (env.coarse) return false; /* تابلت/موبايل: خفيف افتراضيًا، 3D باختيار اللاعب */
    if (env.deviceMemory && env.deviceMemory <= 3) return false;
    if (env.hardwareConcurrency && env.hardwareConcurrency <= 2) return false;
    return true;
  }
  function envFromWindow(win) {
    var nav = (win && win.navigator) || {};
    var coarse = false;
    try { coarse = !!(win.matchMedia && win.matchMedia('(pointer:coarse)').matches); } catch (e) {}
    return {
      coarse: coarse,
      deviceMemory: nav.deviceMemory || 0,
      hardwareConcurrency: nav.hardwareConcurrency || 0,
      saveData: !!(nav.connection && nav.connection.saveData)
    };
  }
  /* مهلة صارمة: بعدها نكمل بالوضع الخفيف ولا نبني المشهد لو وصل متأخرًا */
  function withDeadline(promise, ms, onTimeout) {
    var timedOut = false;
    var timer = null;
    var deadline = new Promise(function (_, rej) {
      timer = setTimeout(function () {
        timedOut = true;
        if (onTimeout) try { onTimeout(); } catch (e) {}
        rej(new Error('deadline ' + ms + 'ms'));
      }, ms);
      if (timer && typeof timer.unref === 'function') timer.unref();
    });
    return Promise.race([promise, deadline]).then(function (v) {
      clearTimeout(timer);
      return v;
    }, function (e) {
      clearTimeout(timer);
      e = e || new Error('load failed');
      e.timedOut = timedOut;
      throw e;
    });
  }

  /* ===== مؤتمر صحفي: تحقق الأسئلة وتطبيق التأثير ===== */
  function pressQuestionsValid(qs) {
    return Array.isArray(qs) && qs.length > 0 && qs.every(function (q) {
      return q && typeof q.q === 'string' && q.q.length > 0 &&
        Array.isArray(q.a) && q.a.length >= 2 &&
        q.a.every(function (a) { return Array.isArray(a) && typeof a[0] === 'string' && a[0].length > 0; });
    });
  }
  function applyPressTotals(S, tot) {
    if (!S || typeof S !== 'object' || !tot) return null;
    S.xp = Math.max(0, num(S.xp, 0) + num(tot.xp, 0));
    S.fame = Math.max(0, num(S.fame, 0) + clamp(Math.round((num(tot.media, 0) + num(tot.fans, 0)) / 2), -3, 4));
    S.morale = clamp(num(S.morale, 50) + num(tot.morale, 0), 0, 100);
    S.media = clamp(num(S.media, 50) + num(tot.media, 0), 0, 100);
    S.board = clamp(num(S.board, 50) + num(tot.board, 0), 0, 100);
    S.fanTrust = clamp(num(S.fanTrust, 50) + num(tot.fans, 0), 0, 100);
    S.followers = Math.max(0, num(S.followers, 1200) + num(tot.fans, 0) * 120);
    return snapshot(S);
  }

  /* ===== معاينة لاعب غرفة الملابس (SVG أصلي، بلا أصول) =====
     اللاعب بوشه/شعره/رقمه من AVATAR واسمه من S، لابس الطقم المختار
     بنقشته (خطوط طولية/عرضية/وشاح) — تتحدث مع كل اختيار على العلاقة. */
  function kitPreviewSVG(it, av, name) {
    it = it || {};
    av = av || {};
    var c = /^#[0-9a-f]{6}$/i.test(it.c || '') ? it.c : '#26c06a';
    var c2 = /^#[0-9a-f]{6}$/i.test(it.c2 || '') ? it.c2 : '#0d5c33';
    var skin = /^#[0-9a-f]{6}$/i.test(av.skin || '') ? av.skin : '#d2a679';
    var hair = /^#[0-9a-f]{6}$/i.test(av.hair || '') ? av.hair : '#1c120c';
    var style = clamp(Math.round(num(av.style, 0)), 0, 6);
    var number = clamp(Math.round(num(av.num, 10)), 1, 99);
    var pat = it.pat === 1
      ? '<path d="M78 92v74M100 90v78M122 92v74" stroke="' + c2 + '" stroke-width="9"/>'
      : it.pat === 2
        ? '<path d="M66 112h68M66 134h68M66 156h68" stroke="' + c2 + '" stroke-width="9"/>'
        : it.pat === 3
          ? '<path d="M70 92L132 168" stroke="' + c2 + '" stroke-width="15"/>'
          : '';
    var hairSvg = style === 2 ? ''
      : style === 3 ? '<path d="M78 44a22 24 0 0 1 44 0l3 26h-9l-2-20a16 15 0 0 0-28 0l-2 20h-9z" fill="' + hair + '"/>'
      : style === 4 ? '<path d="M92 18h16l3 30H89z" fill="' + hair + '"/>'
      : style === 6 ? '<g fill="' + hair + '">' + [82, 92, 102, 112, 120].map(function (x) {
          return '<circle cx="' + x + '" cy="30" r="8"/>';
        }).join('') + '</g>'
      : '<path d="M78 46a22 22 0 0 1 44 0l-2-8a20 16 0 0 0-40 0z" fill="' + hair + '"/>';
    var beard = av.beard ? '<path d="M84 58a17 15 0 0 0 32 0l-3 12a14 10 0 0 1-26 0z" fill="' + hair + '" opacity=".9"/>' : '';
    return '<svg viewBox="0 0 200 320" role="img" aria-label="معاينة اللاعب بالطقم المختار" style="display:block;width:100%;height:auto">' +
      '<defs><clipPath id="kp-kit"><path d="M72 84L46 98l10 26 12-6v50h64v-50l12 6 10-26-26-14a28 15 0 0 1-56 0z"/></clipPath>' +
      '<linearGradient id="kp-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2c52"/><stop offset="1" stop-color="#0a1428"/></linearGradient></defs>' +
      '<rect width="200" height="320" fill="url(#kp-bg)"/>' +
      '<rect x="14" y="18" width="52" height="120" rx="6" fill="#101d3d" stroke="#2c4478"/><rect x="134" y="18" width="52" height="120" rx="6" fill="#101d3d" stroke="#2c4478"/>' +
      '<rect x="0" y="282" width="200" height="38" fill="#0e5c36"/><ellipse cx="100" cy="290" rx="62" ry="9" fill="#000" opacity=".35"/>' +
      /* رجلان وجوارب وحذاء */
      '<path d="M80 196h16l-2 62H80zM104 196h16l2 62h-14z" fill="' + skin + '"/>' +
      '<path d="M79 238h17l-1 24H80zM104 238h17l1 24h-14z" fill="' + c + '"/>' +
      '<path d="M74 262h26v10H70zM100 262h26l4 10h-30z" fill="#14161c"/>' +
      /* شورت */
      '<path d="M66 166h68l4 38h-30l-8-24-8 24H62z" fill="' + c2 + '" stroke="#0006"/>' +
      /* ذراعان */
      '<path d="M52 104l-14 58 12 4 16-48zM148 104l14 58-12 4-16-48z" fill="' + skin + '"/>' +
      /* قميص بالنقشة */
      '<path d="M72 84L46 98l10 26 12-6v50h64v-50l12 6 10-26-26-14a28 15 0 0 1-56 0z" fill="' + c + '" stroke="#0007" stroke-width="2"/>' +
      '<g clip-path="url(#kp-kit)">' + pat + '<rect x="66" y="160" width="68" height="8" fill="#000" opacity=".18"/></g>' +
      '<text x="100" y="140" text-anchor="middle" font-size="30" font-weight="900" fill="#fff" stroke="#0008" stroke-width=".8">' + number + '</text>' +
      /* رقبة ووش وشعر */
      '<rect x="91" y="66" width="18" height="20" rx="6" fill="' + skin + '"/>' +
      '<circle cx="100" cy="48" r="23" fill="' + skin + '"/>' +
      '<circle cx="91" cy="48" r="2.6" fill="#221a14"/><circle cx="109" cy="48" r="2.6" fill="#221a14"/>' +
      '<path d="M92 60q8 5 16 0" stroke="#8a5a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      beard + hairSvg +
      (name ? '<text x="100" y="308" text-anchor="middle" font-size="14" font-weight="800" fill="#ffe08a">' + esc(name) + '</text>' : '') +
      '</svg>';
  }

  /* ===== تركيب المتصفح: ربط المرايا كلما ظهرت (موديولات مؤجلة) ===== */
  function install(win) {
    if (!win || win.__careerTruthInstalled) return;
    win.__careerTruthInstalled = true;
    var getS = function () {
      try {
        if (win.EL6Career && typeof win.EL6Career.get === 'function') return win.EL6Career.get();
      } catch (e) {}
      try { return (typeof S !== 'undefined') ? S : null; } catch (e) { return null; }
    };
    var bindAll = function () {
      try { if (win.LIFE && typeof win.LIFE.state === 'function') bindLife(win.LIFE.state(), getS, win); } catch (e) {}
      try {
        if (win.EL6CareerLifePlus && typeof win.EL6CareerLifePlus._state === 'function') {
          bindLifePlus(win.EL6CareerLifePlus._state(), getS, win);
        }
      } catch (e) {}
      try { if (win.__EL6_LIFE_STATE) bindLifeMode(win.__EL6_LIFE_STATE, getS, win); } catch (e) {}
      try { if (win.AVATAR) bindName(win.AVATAR, getS, win); } catch (e) {}
    };
    bindAll();
    /* life-mode/career-life-plus مؤجلة (module/defer) وLIFE.reset يستبدل
       stats: إعادة ربط دورية خفيفة تلتقط الظهور والاستبدال معًا */
    var ticks = 0;
    var iv = setInterval(function () {
      bindAll();
      if (++ticks === 50) { clearInterval(iv); setInterval(bindAll, 3000); }
    }, 400);
    try { win.addEventListener('visibilitychange', bindAll); } catch (e) {}
    win.__careerTruthBind = bindAll;
  }

  return {
    snapshot: snapshot, bindField: bindField, bindName: bindName,
    bindLife: bindLife, bindLifePlus: bindLifePlus, bindLifeMode: bindLifeMode,
    shouldLoad3D: shouldLoad3D, envFromWindow: envFromWindow, withDeadline: withDeadline,
    pressQuestionsValid: pressQuestionsValid, applyPressTotals: applyPressTotals,
    kitPreviewSVG: kitPreviewSVG, install: install, esc: esc
  };
});
