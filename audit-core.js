/* audit-core.js — طبقة أمان للحفظ والأخطاء.
   يُحمَّل كسكربت عادي بعد سكربتات index.html الداخلية وقبل إغلاق body.
   المهام: ترحيل مخطط الحفظ (schema) مع نسخة احتياطية، استعادة الحفظ التالف،
   حفظ تلقائي، سجل أخطاء صامت، حارس لشاشة العروض، إحصائيات من سجل أحداث.
   قاعدة صارمة: لا نمسح أي بيانات أبدًا عند الفشل. */
(function () {
  'use strict';

  var SCHEMA = 2;
  var KEY = 'legend_career_v1';
  var BAK = 'legend_career_bak_pre2';
  var ERRK = 'legend_errlog';
  var SLOTK = 'legend_slot_';
  var SLOTACT = 'legend_slot_act';

  /* ---------- أدوات صغيرة آمنة ---------- */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  // S متغير let في index.html: يُقرأ بالاسم المجرد، لا عبر window.S
  function curS() { try { return (typeof S !== 'undefined') ? S : null; } catch (e) { return null; } }
  function hasCareer() {
    var s = curS();
    return !!(s && typeof s === 'object' && Array.isArray(s.clubs) && s.clubs.length);
  }
  function say(msg) { try { if (typeof toast === 'function') toast(msg); } catch (e) {} }

  // حفظ صالح = كائن فيه clubs غير فارغة (نفس شرط load() في index.html)
  function parseSave(raw) {
    if (typeof raw !== 'string' || !raw) return null;
    var o;
    try { o = JSON.parse(raw); } catch (e) { return null; }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    if (!Array.isArray(o.clubs) || !o.clubs.length) return null;
    return o;
  }

  /* ---------- 6) ترحيل نقي قابل للاختبار ---------- */
  // لا يعدّل المدخل ولا يلمس localStorage. يرجع {obj, changed}.
  function migrateSaveObject(obj, now) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj) ||
        !Array.isArray(obj.clubs) || !obj.clubs.length) {
      return { obj: obj, changed: false };
    }
    if (typeof obj.schema === 'number' && obj.schema >= SCHEMA) {
      return { obj: obj, changed: false };
    }
    var copy = {};
    for (var k in obj) copy[k] = obj[k];
    copy.schema = SCHEMA;
    copy.__migratedAt = (typeof now === 'number') ? now : Date.now();
    return { obj: copy, changed: true };
  }

  /* ---------- 5) إحصائيات من سجل أحداث (دالة نقية) ---------- */
  // events: [{type:'shot'|'goal'|'pass'|'foul'|'card'|'save', team:'h'|'a', onTarget?}]
  // اتفاق: الهدف حدث مستقل ولا يُحتسب تسديدة تلقائيًا؛ من يُصدر الأحداث
  // يُصدر shot (مع onTarget) ثم goal إن دخلت، حتى لا تتضاعف التسديدات.
  // ملحوظة: اللعبة حاليًا لا تحتفظ بسجل أحداث مباراة (عدادات M.stats فقط)،
  // لذا الدالة جاهزة للربط متى وُجد سجل، دون ربط قسري الآن.
  function statsFromEvents(events) {
    function blank() {
      return { shots: 0, onTarget: 0, goals: 0, passes: 0, fouls: 0, cards: 0, saves: 0 };
    }
    var out = { h: blank(), a: blank() };
    if (!Array.isArray(events)) return out;
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (!ev || typeof ev !== 'object') continue;
      var t = out[ev.team];
      if (!t) continue;
      switch (ev.type) {
        case 'shot': t.shots++; if (ev.onTarget) t.onTarget++; break;
        case 'goal': t.goals++; break;
        case 'pass': t.passes++; break;
        case 'foul': t.fouls++; break;
        case 'card': t.cards++; break;
        case 'save': t.saves++; break;
      }
    }
    return out;
  }

  /* ---------- 3) سجل أخطاء صامت (بلا toast: بانر الوضع الآمن موجود أصلًا) ---------- */
  function logError(msg) {
    try {
      var arr = [];
      try { arr = JSON.parse(lsGet(ERRK) || '[]'); } catch (e) { arr = []; }
      if (!Array.isArray(arr)) arr = [];
      arr.push({ t: Date.now(), m: String(msg == null ? '' : msg).slice(0, 200) });
      if (arr.length > 20) arr = arr.slice(-20);
      lsSet(ERRK, JSON.stringify(arr));
    } catch (e) { /* السجل نفسه لا يجب أن يُسقط اللعبة */ }
  }
  function installErrorLog() {
    // لا preventDefault: الخطأ يظهر في الكونسول وبانر index.html كما هو.
    window.addEventListener('error', function (e) {
      if (e && e.target && e.target !== window) return; // أخطاء تحميل موارد
      var m = (e && e.message) || '';
      if (/ResizeObserver|Script error/.test(m)) return; // نفس استثناءات البانر
      logError(m || 'error');
    });
    window.addEventListener('unhandledrejection', function (e) {
      var r = e && e.reason;
      var m = (r && r.message) || r || '';
      if (/ResizeObserver/.test(String(m))) return;
      logError(m || 'unhandledrejection');
    });
  }

  /* ---------- 1) ترحيل / استعادة عند التحميل ---------- */
  function stampInMemory(migratedAt) {
    // load() يعمل قبلنا، وsave() يكتب S كما هو: بدون الختم في الذاكرة
    // أول حفظ لاحق يمحو schema من الملف.
    var s = curS();
    if (s && typeof s === 'object' && Array.isArray(s.clubs) && s.clubs.length) {
      if (!(typeof s.schema === 'number' && s.schema >= SCHEMA)) {
        s.schema = SCHEMA;
        if (migratedAt && !s.__migratedAt) s.__migratedAt = migratedAt;
      }
    }
  }

  function writeMigrated(rawOriginal, obj) {
    var mig = migrateSaveObject(obj);
    if (mig.changed) {
      // نسخة احتياطية قبل الترحيل، مرة واحدة فقط ولا تُدهس أبدًا
      if (lsGet(BAK) == null) lsSet(BAK, rawOriginal);
      lsSet(KEY, JSON.stringify(mig.obj));
    } else {
      lsSet(KEY, rawOriginal);
    }
    return mig;
  }

  function recover() {
    var act = parseInt(lsGet(SLOTACT) || '1', 10);
    if (!(act >= 1 && act <= 3)) act = 1;
    var candidates = [lsGet(SLOTK + act), lsGet(BAK)];
    for (var i = 0; i < candidates.length; i++) {
      var raw = candidates[i];
      var obj = parseSave(raw);
      if (!obj) continue;
      var mig = writeMigrated(raw, obj);
      say('تمت استعادة مسيرتك من نسخة احتياطية ✔');
      // أعد تحميل الحالة في الذاكرة وحدّث الشاشة إن أمكن
      try { if (typeof load === 'function') load(); } catch (e) {}
      stampInMemory(mig.obj && mig.obj.__migratedAt);
      try { if (hasCareer() && typeof render === 'function') render(); } catch (e) {}
      return true;
    }
    // لا مصدر صالح: اترك الحفظ التالف كما هو تمامًا (لا مسح أبدًا)
    logError('corrupt save: recovery failed, data left untouched');
    return false;
  }

  function bootSave() {
    var raw = lsGet(KEY);
    if (raw == null) return; // لا حفظ أصلًا: لاعب جديد، لا نبعث مسيرة من خانة
    var obj = parseSave(raw);
    if (obj) {
      var mig = migrateSaveObject(obj);
      if (mig.changed) {
        if (lsGet(BAK) == null) lsSet(BAK, raw);
        lsSet(KEY, JSON.stringify(mig.obj));
      }
      stampInMemory(mig.obj && mig.obj.__migratedAt);
      return;
    }
    recover(); // JSON تالف أو بلا clubs
  }

  /* ---------- 2) حفظ تلقائي ---------- */
  var lastAuto = 0;
  function autosave(minGapMs) {
    var now = Date.now();
    if (now - lastAuto < minGapMs) return; // throttle
    if (!hasCareer()) return;
    try {
      var s = curS();
      if (!(typeof s.schema === 'number' && s.schema >= SCHEMA)) s.schema = SCHEMA;
      if (typeof save === 'function') save();
      lastAuto = now;
    } catch (e) { /* الحفظ التلقائي لا يُسقط اللعبة */ }
  }
  function installAutosave() {
    // مسيرة تُنشأ بعد الترحيل لا تحمل schema؛ اختم S قبل أي save() عادي
    try {
      if (typeof window.save === 'function' && !window.save.__auditStamp) {
        var origSave = window.save;
        var wrappedSave = function () {
          try { var s = curS(); if (s && typeof s === 'object' && !(typeof s.schema === 'number' && s.schema >= SCHEMA)) s.schema = SCHEMA; } catch (e) {}
          return origSave.apply(this, arguments);
        };
        wrappedSave.__auditStamp = 1;
        window.save = wrappedSave;
      }
    } catch (e) {}
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', function () {
        if (document.hidden || document.visibilityState === 'hidden') autosave(1000);
      });
    }
    window.addEventListener('pagehide', function () { autosave(1000); });
    setInterval(function () { autosave(20000); }, 30000);
  }

  /* ---------- 4) حارس offersScreen ---------- */
  function installOffersGuard() {
    var orig = (typeof window.offersScreen === 'function') ? window.offersScreen : null;
    if (orig && orig.__auditGuard) return;
    // offersScreen معرّفة بـ function في index.html فتعيش على window:
    // استبدالها هنا يجعل onclick inline والنداءات الداخلية تمر بالحارس.
    var guarded = function (mand) {
      if (!hasCareer()) {
        say('ابدأ مسيرة أولًا لعرض العروض');
        return undefined;
      }
      if (orig) return orig.apply(this, arguments);
      return undefined;
    };
    guarded.__auditGuard = true;
    window.offersScreen = guarded;
  }

  /* ---------- كشف للاختبار + تشغيل معزول الأخطاء ---------- */
  window.statsFromEvents = statsFromEvents;
  window.AUDIT = {
    SCHEMA: SCHEMA,
    migrateSaveObject: migrateSaveObject,
    statsFromEvents: statsFromEvents
  };

  // كل خطوة معزولة: فشل واحدة لا يمنع الباقي ولا يُسقط اللعبة
  [installErrorLog, installOffersGuard, installAutosave, bootSave].forEach(function (fn) {
    try { fn(); } catch (e) { logError('audit init: ' + ((e && e.message) || e)); }
  });
})();
