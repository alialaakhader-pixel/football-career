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

  /* ===== عملة واحدة: جنيه مصري في كل الشاشات =====
     الجذر: fmtMoney في index كانت $ بينما حياة 2.0 تكتب ج.م، فالرقم نفسه
     يظهر بعملتين. الصيغة الموحدة هنا، وindex/career-pro يستعملانها. */
  function formatEGP(n) {
    n = +n;
    return (Number.isFinite(n) ? Math.round(n) : 0).toLocaleString('en-US') + ' جنيه';
  }

  /* ===== أسعار أطقم غرفة الملابس =====
     الجذر: أطقم ui7 كانت 900..3500 بينما رصيد البداية 2000 جنيه والراتب
     200/أسبوع، فأغلب العلّاقة مقفولة من أول يوم. الأسعار هنا على مقاس
     اقتصاد اللعبة وسعر طقم replica واقعي في مصر: كلها في متناول رصيد
     البداية، والفاخر وحده يحتاج ادخار أسابيع قليلة. تُطبق على
     WARD13.items (نفس مرجع مصفوفة ui7) عند التركيب. */
  /* نصوص عملة قديمة في ملفات خارج نطاق هذا الإصلاح (ui2/ui5/ui7 fallback):
     $1,200 أو $12K أو ج.م تتحول كلها لصيغة جنيه واحدة عند العرض */
  function replaceCurrencyText(t) {
    if (typeof t !== 'string' || !/[$€£]|ج\.م/.test(t)) return t;
    return t.replace(/[$€£](\d[\d,]*(?:\.\d+)?)(K)?/g, function (_, n, k) {
      var v = parseFloat(String(n).replace(/,/g, '')) * (k ? 1000 : 1);
      return formatEGP(v);
    }).replace(/ج\.م/g, 'جنيه');
  }
  function fixCurrencyText(root) {
    try {
      if (!root || !root.ownerDocument) return;
      var doc = root.ownerDocument;
      var walker = doc.createTreeWalker(root, 4 /* SHOW_TEXT */, {
        acceptNode: function (node) {
          var parent = node.parentNode;
          if (!parent || /^(SCRIPT|STYLE|TEXTAREA|INPUT|CANVAS)$/.test(parent.nodeName)) return 2;
          return /[$€£]|ج\.م/.test(node.nodeValue) ? 1 : 2;
        }
      });
      var nodes = [], n;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(function (node) { node.nodeValue = replaceCurrencyText(node.nodeValue); });
    } catch (e) {}
  }


  /* ===== هوية نادٍ واحدة (v17) =====
     الجذر: كل شاشة كانت تخمّن النادي بطريقتها، وأي تخمين فاشل يقع على
     clubs[0] وهو ريال مدريد في ترتيب index — فيظهر ريال فوق الأهلي/
     الزمالك. الحل: محلّل واحد: بالـid أولًا، ثم اسم identity.club،
     ولا رجوع أبدًا لأول نادٍ في القائمة. repairIdentity يزامن
     S.club وS.identity.club على نفس النادي فلا تتناقض الشاشات. */
  function resolveClub(S) {
    if (!S || typeof S !== 'object' || !Array.isArray(S.clubs) || !S.clubs.length) return null;
    var clubs = S.clubs.filter(function (c) { return c && typeof c === 'object' && c.name; });
    if (!clubs.length) return null;
    var id = +S.club;
    if (Number.isFinite(id)) {
      var byId = clubs.filter(function (c) { return +c.id === id; })[0];
      if (byId) return byId;
    }
    var idName = S.identity && typeof S.identity.club === 'string' ? S.identity.club.trim() : '';
    if (idName) {
      var byName = clubs.filter(function (c) { return c.name === idName; })[0];
      if (byName) return byName;
    }
    /* قوائم قديمة بلا id: الفهرس نفسه هو الهوية، بشرط أن يكون داخل الحدود */
    if (Number.isFinite(id) && S.clubs[id] && S.clubs[id].name &&
        (S.clubs[id].id == null || +S.clubs[id].id === id)) return S.clubs[id];
    return null;
  }
  function repairIdentity(S) {
    var club = resolveClub(S);
    if (!club) return null;
    if (Number.isFinite(+club.id)) S.club = +club.id;
    if (!S.identity || typeof S.identity !== 'object') S.identity = {};
    S.identity.club = club.name;
    if (typeof S.name === 'string' && S.name.trim()) S.identity.name = S.name;
    return club;
  }
  /* طقم النادي الأساسي: الأهلي أحمر/أبيض، الزمالك أبيض بخطوط حمراء،
     وغيرهما لون kit المسجل للنادي نفسه — لا أخضر افتراضي فوق نادٍ أحمر. */
  var CLUB_KITS = {
    'الأهلي': { c: '#d22222', c2: '#ffffff', pat: 0 },
    'الزمالك': { c: '#f4f4f4', c2: '#d22222', pat: 1 },
    'ريال مدريد': { c: '#eeeeee', c2: '#c9a03e', pat: 0 }
  };
  function clubKit(S) {
    var club = resolveClub(S);
    if (!club) return null;
    var known = CLUB_KITS[club.name];
    if (known) return { id: 'home-green', n: 'طقم ' + club.name + ' الأساسي', club: club.name,
      c: known.c, c2: known.c2, pat: known.pat, price: 0, tag: 'طقم النادي' };
    var c = /^#[0-9a-f]{6}$/i.test(club.kit || '') ? club.kit : '#2277cc';
    var lum = (0.299 * parseInt(c.slice(1, 3), 16) + 0.587 * parseInt(c.slice(3, 5), 16) +
      0.114 * parseInt(c.slice(5, 7), 16)) / 255;
    return { id: 'home-green', n: 'طقم ' + club.name + ' الأساسي', club: club.name,
      c: c, c2: lum > 0.62 ? '#141a2e' : '#ffffff', pat: 0, price: 0, tag: 'طقم النادي' };
  }
  /* القطعة الأساسية في العلّاقة (home-green تاريخيًا) تصبح طقم ناديك
     فعلًا في الاسم واللون والنقشة، ولون المباراة legend_hk يتبعها ما
     دمت لم تختر طقمًا آخر بنفسك. */
  function applyClubKit(items, S, win) {
    var kit = clubKit(S);
    if (!kit || !Array.isArray(items)) return kit;
    items.forEach(function (it) {
      if (it && it.id === 'home-green') {
        it.n = kit.n; it.c = kit.c; it.c2 = kit.c2; it.pat = kit.pat; it.tag = kit.tag; it.price = 0;
      }
    });
    try {
      var eq = S.wardrobe && S.wardrobe.eq;
      if (win && win.localStorage && (!eq || eq === 'home-green')) {
        win.localStorage.setItem('legend_hk', kit.c);
        win.localStorage.setItem('legend_kp', String(kit.pat));
        if (win.AVATAR) win.AVATAR.kit = kit.c;
      }
    } catch (e) {}
    return kit;
  }

  var KIT_PRICES = {
    'home-green': 0, 'stripes-red': 300, 'hoops-blue': 450, 'sash-gold': 700,
    'white-away': 550, 'purple-night': 900, 'sand-68': 750, 'black-gold': 1200
  };
  function applyKitPrices(items) {
    if (!Array.isArray(items)) return items;
    items.forEach(function (it) {
      if (it && Object.prototype.hasOwnProperty.call(KIT_PRICES, it.id)) it.price = KIT_PRICES[it.id];
    });
    return items;
  }

  /* ===== مؤتمر صحفي: لا يقل عن 3 أسئلة أبدًا =====
     الجذر: حزمة عمق المسيرة كانت شرطية كلها (إصابة/فورمة/عقد/هدافين/خصم)
     فغالبًا تخرج بسؤال واحد = «زر بس». الحشو هنا أسئلة سياقية عامة
     بإجابات وتأثيرات حقيقية حتى يكتمل المشهد دائمًا. */
  var PRESS_FILLERS = [
    { who: 'صحفي — الجمهور', q: 'إيه رسالتك لجمهورك هذا الأسبوع؟', a: [
      ['هنقاتل على كل نقطة عشانكم', { morale: 4, media: 2, board: 1, fans: 4, xp: 8 }],
      ['استعدوا، اللي جاي أحلى', { morale: 2, media: 4, board: 0, fans: 3, xp: 8 }],
      ['شكرًا لدعمكم الدائم، أنتم السند', { morale: 5, media: 1, board: 2, fans: 5, xp: 8 }]] },
    { who: 'صحفي — غرفة الملابس', q: 'علاقتك بزملائك والمدرب عاملة إيه اليومين دول؟', a: [
      ['إحنا عيلة واحدة وهدفنا واحد', { morale: 5, media: 2, board: 3, fans: 2, xp: 8 }],
      ['أنا مركز في شغلي وبس', { morale: 1, media: 1, board: 1, fans: 0, xp: 8 }],
      ['المدرب بيطوّرني كل يوم', { morale: 4, media: 2, board: 4, fans: 1, xp: 8 }]] },
    { who: 'صحفي — الطموح', q: 'طموحك الشخصي لآخر الموسم إيه؟', a: [
      ['أكون أساسي وأساعد الفريق يصعد/ينافس', { morale: 4, media: 2, board: 3, fans: 3, xp: 8 }],
      ['أبقى نجم الدوري الأول', { morale: 2, media: 5, board: -1, fans: 3, xp: 8 }],
      ['أتطور خطوة بخطوة من غير استعجال', { morale: 5, media: 1, board: 3, fans: 2, xp: 8 }]] }
  ];
  function pressPackFill(qs, min) {
    var out = Array.isArray(qs) ? qs.filter(function (q) {
      return q && typeof q.q === 'string' && Array.isArray(q.a) && q.a.length >= 2;
    }) : [];
    var want = Math.max(3, Math.round(num(min, 3)));
    for (var i = 0; out.length < want && i < PRESS_FILLERS.length; i++) {
      var f = PRESS_FILLERS[i];
      if (!out.some(function (q) { return q.q === f.q; })) out.push(f);
    }
    return out.slice(0, Math.max(want, 4));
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
      xp: Math.max(0, num(S.xp, 0)),
      club: (resolveClub(S) || {}).name || ''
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

  /* ربط عكسي: الإرهاق في «حياتي» هو 100 - طاقة المسيرة، لا رقمًا منفصلًا */
  function bindInverse100(obj, prop, getS, field, win) {
    if (!obj || typeof obj !== 'object') return false;
    var desc = Object.getOwnPropertyDescriptor(obj, prop);
    if (desc && desc.get && desc.get.__truth === 'inv:' + field) return true;
    var backing = clamp(num(obj[prop], 20), 0, 100);
    var getter = function () {
      var S = null;
      try { S = getS(); } catch (e) {}
      if (S && typeof S === 'object' && Number.isFinite(+S[field])) return clamp(100 - (+S[field]), 0, 100);
      return backing;
    };
    getter.__truth = 'inv:' + field;
    Object.defineProperty(obj, prop, {
      enumerable: true, configurable: true, get: getter,
      set: function (v) {
        backing = clamp(num(v, getter()), 0, 100);
        var S = null;
        try { S = getS(); } catch (e) {}
        if (S && typeof S === 'object') {
          S[field] = clamp(100 - backing, 0, 100);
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
      /* v16: الشعبية هي شهرة المسيرة نفسها، والحدة هي الفورمة،
         والإرهاق عكس الطاقة — كانت ثلاث جزر منفصلة في «حياتي» */
      bindField(state.stats, 'popularity', getS, 'fame', withWin(P0, win));
      bindField(state.stats, 'sharpness', getS, 'form', withWin(P100, win));
      bindInverse100(state.stats, 'fatigue', getS, 'energy', win);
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
    /* v16: طاقة حياة 2.0 وحدّتها وثقة وكيلها ومهاراتها كانت أرقامًا
       موازية للمسيرة. الطاقة واللياقة حقل واحد (S.energy)، الحدة هي
       الفورمة، الثقة هي ثقة الجماهير، والمهارات هي S.a نفسها. */
    bindField(s, 'energy', getS, 'energy', withWin(P100, win));
    bindField(s, 'sharp', getS, 'form', withWin(P100, win));
    bindField(s, 'trust', getS, 'fanTrust', withWin(P100, win));
    if (s.skills) {
      var getA = function () {
        var S = null;
        try { S = getS(); } catch (e) {}
        return (S && S.a && typeof S.a === 'object') ? S.a : null;
      };
      var P99 = { min: 20, max: 99 };
      bindField(s.skills, 'pace', getA, 'pace', withWin(P99, win));
      bindField(s.skills, 'shoot', getA, 'shoot', withWin(P99, win));
      bindField(s.skills, 'pass', getA, 'pass', withWin(P99, win));
      bindField(s.skills, 'dribble', getA, 'drib', withWin(P99, win));
      bindField(s.skills, 'defend', getA, 'def', withWin(P99, win));
      bindField(s.skills, 'physical', getA, 'phys', withWin(P99, win));
    }
    return true;
  }
  function bindLifeMode(state, getS, win) {
    if (!state) return false;
    bindField(state, 'cash', getS, 'money', withWin(P0, win));
    bindField(state, 'xp', getS, 'xp', withWin(P0, win));
    bindField(state, 'popularity', getS, 'fame', withWin(P0, win));
    bindField(state, 'fitness', getS, 'energy', withWin(P100, win));
    bindField(state, 'morale', getS, 'morale', withWin(P100, win));
    /* v16: متابعو وفورمة وثقة جماهير عالم 3D من المسيرة نفسها */
    bindField(state, 'followers', getS, 'followers', withWin(P0, win));
    bindField(state, 'form', getS, 'form', withWin(P100, win));
    bindField(state, 'fanTrust', getS, 'fanTrust', withWin(P100, win));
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
    /* v17: الخفيف هو الافتراضي، والثقيل استثناء يحتاج إثبات قوة.
       الجذر: بيئة مجهولة (لا deviceMemory في متصفحات كثيرة، وpointer
       قد لا يكون coarse على تابلت بوضع سطح مكتب) كانت تُحسب «قوية»
       فيبدأ فك ضغط 12MB+ تلقائيًا ويجمد التفاوض/المؤتمر، ومهلة
       Promise.race لا توقف فك الضغط الجاري أصلًا. الآن: لا تحميل إلا
       سطح مكتب غير لمسي بذاكرة وأنوية معروفة وقوية. */
    if (env.saveData) return false;
    if (env.coarse !== false) return false;
    if (env.maxTouchPoints > 0) return false;
    if (!(env.deviceMemory >= 4)) return false;
    if (!(env.hardwareConcurrency >= 4)) return false;
    return true;
  }
  function envFromWindow(win) {
    var nav = (win && win.navigator) || {};
    var coarse = false;
    try { coarse = !!(win.matchMedia && win.matchMedia('(pointer:coarse)').matches); } catch (e) {}
    return {
      coarse: coarse,
      maxTouchPoints: nav.maxTouchPoints || 0,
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
  /* v17: مؤتمر واحد = تأثير واحد. مفتاح المباراة/الأسبوع يُحجز في
     الحفظ نفسه، فإعادة فتح المؤتمر أو تكرار الزر لا تزرع XP/شهرة. */
  function pressKey(S, extra) {
    var season = S ? Math.round(num(S.season, 1)) : 1;
    var week = S ? Math.round(num(S.week, 0)) : 0;
    return 's' + season + ':w' + week + ':' + String(extra || 'press');
  }
  function claimPress(S, key) {
    if (!S || typeof S !== 'object' || !key) return true; /* بلا حفظ/مفتاح: لا حجز */
    if (!S.__pressDone || typeof S.__pressDone !== 'object') S.__pressDone = {};
    if (S.__pressDone[key]) return false;
    S.__pressDone[key] = 1;
    var keys = Object.keys(S.__pressDone);
    if (keys.length > 80) keys.slice(0, keys.length - 80).forEach(function (k) { delete S.__pressDone[k]; });
    return true;
  }
  function pressClaimed(S, key) {
    return !!(S && key && S.__pressDone && S.__pressDone[key]);
  }
  function applyPressTotals(S, tot, key) {
    if (!S || typeof S !== 'object' || !tot) return null;
    if (key && !claimPress(S, key)) return null; /* مكرر: لا تأثير ثانٍ */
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

  /* ===== غرفة الملابس: معاينة كبيرة ومحتوى حقيقي =====
     الجذر: بانل العلّاقة (ui7، خارج ملفات هذا الإصلاح) معاينته 148px
     وبلا أي معلومة رصيد/ملكية، فيبدو فارغًا على التابلت. هنا نكبّر
     المعاينة ونضيف شريط حالة حي (رصيد بالجنيه/مملوك/لابس) ونضمن
     معاينة مرسومة حتى لو فرغت الحاوية، دون لمس ui7. */
  function installWardrobeEnhancer(win) {
    try {
      var doc = win.document;
      if (!doc || doc.getElementById('ward16css')) return;
      var st = doc.createElement('style'); st.id = 'ward16css';
      st.textContent =
        '.ward13 .wardtop{align-items:flex-start;gap:16px}' +
        '.ward13 .preview{flex:0 0 min(300px,52vw)!important;max-width:52vw!important}' +
        /* v16-cosmetic: 300px-wide svg is 480px tall (200x320) — head sat
           above the card on landscape. Cap height, keep full player. */
        '.ward13 .preview svg{width:auto!important;height:min(260px,34vh)!important;max-width:100%;margin:0 auto;display:block}' +
        '.ward13 .garment svg{width:128px!important;height:128px!important}' +
        '.ward13 .piece{width:128px!important}' +
        '.ward16info{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 2px}' +
        '.ward16info span{background:#0b1a28;border:1px solid #2c4478;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:800;color:#ffe08a}' +
        '@media(max-width:560px){.ward13 .preview{flex-basis:min(220px,58vw)!important;max-width:58vw!important}}';
      doc.head.appendChild(st);
      var enhance = function () {
        /* v17: مسح عملة على body كله مع كل mutation كان ينافس حوار
           التفاوض/المؤتمر على الخيط الرئيسي. العملة تُصلح فقط داخل
           البانلات المعروفة، ولا عمل أصلًا أثناء غرفة تفاوض/مؤتمر. */
        try {
          if (!doc.getElementById('ng7') && !doc.getElementById('pc11')) {
            doc.querySelectorAll('.ward13,#proLayer,#el6lp').forEach(function (el) { fixCurrencyText(el); });
          }
        } catch (e) {}
        try {
          var cards = doc.querySelectorAll('.ward13');
          cards.forEach(function (card) {
            var S = null;
            try { S = (win.EL6Career && win.EL6Career.get) ? win.EL6Career.get() : null; } catch (e) {}
            if (S) repairIdentity(S);
            var items = (win.WARD13 && win.WARD13.items) || [];
            applyKitPrices(items);
            var clubKitNow = applyClubKit(items, S, win);
            /* العلّاقة قد تكون رُسمت قبل معرفة النادي (أخضر): حدّث
               قطعة الطقم الأساسي في مكانها اسمًا ولونًا */
            if (clubKitNow) {
              var piece = card.querySelector('.piece[data-id="home-green"]');
              if (piece) {
                var label = piece.querySelector('b');
                if (label && label.textContent !== clubKitNow.n) label.textContent = clubKitNow.n;
                var garment = piece.querySelector('.garment');
                if (garment && garment.getAttribute('data-clubkit') !== clubKitNow.c) {
                  garment.setAttribute('data-clubkit', clubKitNow.c);
                  garment.querySelectorAll('path').forEach(function (pathEl, pi) {
                    if (pi === 0) pathEl.setAttribute('fill', clubKitNow.c);
                    else pathEl.setAttribute('stroke', clubKitNow.c2);
                  });
                }
              }
            }
            var w = (S && S.wardrobe) || { owned: [], eq: null };
            var eq = items.filter(function (i) { return i.id === w.eq; })[0] ||
              items.filter(function (i) { return i.id === 'home-green'; })[0];
            var html = '<span>💰 رصيدك ' + formatEGP(S ? S.money : 0) + '</span>' +
              '<span>👕 عندك ' + (w.owned ? w.owned.length : 0) + '/' + items.length + ' أطقم</span>' +
              '<span>' + (eq ? 'لابس دلوقتي: ' + esc(eq.n) : 'لسه ما لبستش طقم') + '</span>' +
              '<span>اسحب العلّاقة واضغط أي طقم للمعاينة الكبيرة</span>';
            var info = card.querySelector('.ward16info');
            if (!info) {
              info = doc.createElement('div'); info.className = 'ward16info';
              var top = card.querySelector('.wardtop');
              if (top && top.parentNode) top.parentNode.insertBefore(info, top);
              else card.appendChild(info);
            }
            if (info.innerHTML !== html) info.innerHTML = html;
            var pv = card.querySelector('.preview');
            if (pv && !pv.querySelector('svg') && items.length) {
              var it = eq || clubKitNow || items[0];
              pv.innerHTML = kitPreviewSVG(it, win.AVATAR || {}, (S && S.name) || '') +
                '<div class="cap">' + esc(it.n) + ' • معاينة</div>';
            }
          });
        } catch (e) {}
      };
      enhance();
      if (win.MutationObserver && doc.body) {
        var pending = false;
        new win.MutationObserver(function (muts) {
          /* حوار التفاوض/المؤتمر يغيّر DOM باستمرار؛ لا نوقظ المحسّن له */
          var relevant = muts.some(function (m) {
            var n = m.target;
            return !(n && n.closest && n.closest('#ng7,#pc11'));
          });
          if (!relevant || pending) return; pending = true;
          setTimeout(function () { pending = false; enhance(); }, 250);
        }).observe(doc.body, { childList: true, subtree: true });
      }
      setInterval(function () {
        if (doc.querySelector('.ward13,#proLayer,#el6lp')) enhance();
      }, 3000);
    } catch (e) {}
  }

  /* ===== حارس زر الـ3D الثقيل (تفاوض ui7) =====
     الجذر: زر «تشغيل الغرفة ثلاثية الأبعاد» في التفاوض يبدأ فك ضغط
     غرفة+بدلة 12MB+ على الخيط الرئيسي فيجمد التابلت، ومهلة السباق
     لا توقف فك الضغط الجاري. على اللمس/الضعيف نمنع البدء أصلًا
     ونبقي الحوار الخفيف الكامل؛ سطح مكتب قوي يمر كما هو. */
  function installHeavy3DGuard(win) {
    try {
      var doc = win.document;
      if (!doc || win.__heavy3DGuard) return;
      win.__heavy3DGuard = true;
      doc.addEventListener('click', function (ev) {
        var t = ev.target;
        var btn = t && t.closest ? t.closest('#ld73d') : null;
        if (!btn) return;
        if (shouldLoad3D(envFromWindow(win))) return;
        ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
        btn.textContent = 'الغرفة الخفيفة شغالة على جهازك — كمّل التفاوض 🎙️';
        btn.disabled = true;
        var txt = doc.getElementById('ld7txt');
        if (txt) txt.textContent = 'التفاوض شغال بالنسخة الخفيفة حتى لا يتجمد الجهاز — جاوب على المدير ووكيلك 🎙️';
      }, true);
    } catch (e) {}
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
      try {
        var S0 = getS();
        if (S0) {
          repairIdentity(S0);
          if (win.WARD13 && win.WARD13.items) applyClubKit(win.WARD13.items, S0, win);
        }
      } catch (e) {}
      try { if (win.LIFE && typeof win.LIFE.state === 'function') bindLife(win.LIFE.state(), getS, win); } catch (e) {}
      try {
        if (win.EL6CareerLifePlus && typeof win.EL6CareerLifePlus._state === 'function') {
          bindLifePlus(win.EL6CareerLifePlus._state(), getS, win);
        }
      } catch (e) {}
      try { if (win.__EL6_LIFE_STATE) bindLifeMode(win.__EL6_LIFE_STATE, getS, win); } catch (e) {}
      try { if (win.AVATAR) bindName(win.AVATAR, getS, win); } catch (e) {}
      try { if (win.WARD13 && win.WARD13.items) applyKitPrices(win.WARD13.items); } catch (e) {}
    };
    bindAll();
    try { if (win.WARD13 && win.WARD13.items) applyKitPrices(win.WARD13.items); } catch (e) {}
    installWardrobeEnhancer(win);
    installHeavy3DGuard(win);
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
    resolveClub: resolveClub, repairIdentity: repairIdentity,
    clubKit: clubKit, applyClubKit: applyClubKit,
    pressKey: pressKey, claimPress: claimPress, pressClaimed: pressClaimed,
    kitPreviewSVG: kitPreviewSVG, install: install, esc: esc,
    formatEGP: formatEGP, KIT_PRICES: KIT_PRICES, applyKitPrices: applyKitPrices,
    pressPackFill: pressPackFill, bindInverse100: bindInverse100,
    replaceCurrencyText: replaceCurrencyText, fixCurrencyText: fixCurrencyText
  };
});
