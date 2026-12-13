/* match-events.js — سجل أحداث المباراة الحية + إحصائيات فريقين من السجل نفسه.
   ترتيب التحميل المطلوب: بعد audit-core.js مباشرة (آخر سكربت قبل </body> يكفي):
     <script src="audit-core.js?v=..."></script>
     <script src="match-events.js?v=..."></script>
   لا يحتاج أي خطاف إضافي من المنسّق: يلفّ دوال اللعبة العالمية دفاعيًا
   (doShoot/doPass/take/goal/awardFoul/doClear/offsideCheck/setupSetPiece/
   openLive0/endLive/openSettings/liveStep/window.__ref) دون تغيير سلوك اللعب،
   ويحقن بطاقة الإحصائيات في شاشة نهاية المباراة وشاشة الإيقاف (الإعدادات).
   API: window.MATCH_EVENTS = {log, reset, events, stats, renderInto, install}
   أحداث: shot(onTarget) goal pass(success,through) tackle slide clearance
          foul card(kind:yellow|red) corner offside save block.
   ملحوظة: تمريرة تنفيذ ركنية/ركلة حرة تُسجَّل بعلامة setPiece ولا تُحتسب
   في عدّاد التمريرات. مباريات التدريب (cfg.drill) لا تُحقن فيها البطاقة. */
(function () {
  'use strict';
  // تحميل مزدوج: النسخة الأولى تملك السجل واللفّات، لا نستبدلها بسجل فارغ
  try { if (typeof window !== 'undefined' && window.MATCH_EVENTS && window.MATCH_EVENTS.__me) return; } catch (e) {}

  /* ---------- حالة السجل ---------- */
  var logArr = [];            // الأحداث بالترتيب
  var names = { h: 'فريقي', a: 'الخصم' };
  var pendingShot = null;     // {ev, team, t} بانتظار الحسم (هدف/تصدي/خارج/حجز)
  var pendingPass = null;     // {ev, team, passer, t} بانتظار الاستلام
  var lastLegacy = null;      // لقطة M.stats القديمة كاحتياط إن فرغ السجل
  var lastDrill = false;
  var seq = 0;

  /* ---------- وصول آمن لحالة اللعبة ---------- */
  // LM متغير let في index.html: يُقرأ بالاسم المجرد لا عبر window.LM،
  // وwindow.__M() خطاف موجود أصلًا في اللعبة كبديل.
  function curM() {
    try { if (typeof LM !== 'undefined' && LM) return LM; } catch (e) {}
    try { if (typeof window !== 'undefined' && typeof window.__M === 'function') return window.__M() || null; } catch (e) {}
    return null;
  }
  function teamKey(t) { return (t === 1 || t === 'a') ? 'a' : 'h'; }
  function teamIdx(t) { return teamKey(t) === 'a' ? 1 : 0; }
  function minuteOf(M) {
    if (!M || !(M.dur > 0)) return 0;
    var m = Math.floor((M.t || 0) / M.dur * 90);
    return m < 0 ? 0 : (m > 90 ? 90 : m);
  }
  function isDrill(M) { return !!(M && M.cfg && M.cfg.drill); }

  /* ---------- التسجيل ---------- */
  function push(type, team, extra) {
    var M = curM();
    var ev = {
      id: ++seq, type: type, team: teamKey(team),
      t: M ? +(M.t || 0).toFixed(2) : 0,
      min: minuteOf(M), half: M ? (M.half || 1) : 1
    };
    if (extra) for (var k in extra) ev[k] = extra[k];
    logArr.push(ev);
    return ev;
  }
  function playerExtra(p) {
    if (!p || typeof p !== 'object') return {};
    return {
      pi: (typeof p.i === 'number') ? p.i : null,
      player: p.nm || ('لاعب ' + ((typeof p.i === 'number' ? p.i : 0) + 1)),
      user: !!p.user
    };
  }

  /* ---------- حسم التسديدة/التمريرة المعلّقة ---------- */
  // لمس الحارس المنافس الكرة بعد التسديدة؟ (إمساك/إبعاد: B.prev يصبح الحارس)
  function gkTouchedSince(M, sinceT, defTeamIdx) {
    var B = M && M.ball;
    return !!(B && B.prev && B.prev.gk && B.prev.t === defTeamIdx &&
              typeof B.pt === 'number' && B.pt >= sinceT - 0.001);
  }
  function resolveShot(how) {
    if (!pendingShot) return;
    var ps = pendingShot; pendingShot = null;
    var M = curM();
    if (how === 'goal') { ps.ev.onTarget = true; return; }
    if (how === 'save' || gkTouchedSince(M, ps.t, 1 - teamIdx(ps.team))) {
      ps.ev.onTarget = true;
      if (!ps.ev._saveLogged) {
        ps.ev._saveLogged = true;
        var gk = M && M.ball && M.ball.prev;
        push('save', 1 - teamIdx(ps.team), playerExtra(gk && gk.gk ? gk : null));
      }
      return;
    }
    if (how === 'block') push('block', 1 - teamIdx(ps.team), {});
    // غير ذلك: خارج المرمى/عارضة/التقطها زميل بعد ارتداد — ليست على المرمى
  }
  function resolvePass(ok) {
    if (!pendingPass) return;
    pendingPass.ev.success = !!ok;
    pendingPass = null;
  }
  // فحص دوري خفيف (يُستدعى بعد كل liveStep): إبعاد الحارس + انتهاء المهلة
  function poll() {
    var M = curM();
    if (!M) return;
    var now = M.t || 0;
    if (pendingShot) {
      if (gkTouchedSince(M, pendingShot.t, 1 - teamIdx(pendingShot.team)) &&
          !(M.ball && M.ball.own && M.ball.own.gk)) {
        resolveShot('save'); // إبعاد (parry): الكرة ما زالت حية
      } else if (now - pendingShot.t > 4) resolveShot('timeout');
    }
    if (pendingPass && now - pendingPass.t > 6) resolvePass(false);
  }

  /* ---------- الإحصائيات: statsFromEvents موسّعة ---------- */
  function blankExt() {
    return {
      shots: 0, onTarget: 0, goals: 0, passes: 0, passesOk: 0, passAcc: 0,
      through: 0, throughOk: 0, tackles: 0, slides: 0, clearances: 0,
      fouls: 0, cards: 0, yellow: 0, red: 0, corners: 0, offsides: 0,
      saves: 0, blocked: 0
    };
  }
  function statsFrom(evts) {
    var list = Array.isArray(evts) ? evts : logArr;
    var out = { h: blankExt(), a: blankExt() };
    // الأساس من audit-core إن وُجدت (نفس اتفاقها: shot+onTarget ثم goal مستقل)،
    // مع استبعاد تمريرات تنفيذ الكرات الثابتة من عدّاد التمريرات.
    var base = null;
    try {
      var sfe = (typeof window !== 'undefined' && window.statsFromEvents) ||
                (typeof statsFromEvents !== 'undefined' ? statsFromEvents : null);
      if (typeof sfe === 'function') {
        base = sfe(list.filter(function (e) { return !(e && e.type === 'pass' && e.setPiece); }));
      }
    } catch (e) { base = null; }
    if (base && base.h && base.a) {
      ['h', 'a'].forEach(function (k) {
        out[k].shots = base[k].shots || 0;
        out[k].onTarget = base[k].onTarget || 0;
        out[k].goals = base[k].goals || 0;
        out[k].passes = base[k].passes || 0;
        out[k].fouls = base[k].fouls || 0;
        out[k].cards = base[k].cards || 0;
        out[k].saves = base[k].saves || 0;
      });
    }
    for (var i = 0; i < list.length; i++) {
      var ev = list[i];
      if (!ev || typeof ev !== 'object') continue;
      var s = out[ev.team];
      if (!s) continue;
      if (!base) { // احتياط مطابق لاتفاق audit-core عند غيابها
        switch (ev.type) {
          case 'shot': s.shots++; if (ev.onTarget) s.onTarget++; break;
          case 'goal': s.goals++; break;
          case 'pass': if (!ev.setPiece) s.passes++; break;
          case 'foul': s.fouls++; break;
          case 'card': s.cards++; break;
          case 'save': s.saves++; break;
        }
      }
      switch (ev.type) {
        case 'pass':
          if (!ev.setPiece) {
            if (ev.success) s.passesOk++;
            if (ev.through) { s.through++; if (ev.success) s.throughOk++; }
          }
          break;
        case 'tackle': s.tackles++; break;
        case 'slide': s.slides++; break;
        case 'clearance': s.clearances++; break;
        case 'card': if (ev.kind === 'red') s.red++; else s.yellow++; break;
        case 'corner': s.corners++; break;
        case 'offside': s.offsides++; break;
        case 'block': s.blocked++; break;
      }
    }
    ['h', 'a'].forEach(function (k) {
      var s = out[k];
      s.passAcc = s.passes ? Math.round(s.passesOk / s.passes * 100) : 0;
    });
    return out;
  }

  /* ---------- العرض (هوية كحلي/أزرق كهربائي) ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var ROWS = [
    ['التسديدات', function (s) { return s.shots; }],
    ['على المرمى', function (s) { return s.onTarget; }],
    ['الأهداف', function (s) { return s.goals; }],
    ['التمريرات', function (s) { return s.passesOk + '/' + s.passes; },
     function (s) { return s.passAcc; }, function (s) { return s.passAcc + '%'; }],
    ['البينيات', function (s) { return s.throughOk + '/' + s.through; }],
    ['الافتكاكات', function (s) { return s.tackles; }],
    ['الانزلاقات', function (s) { return s.slides; }],
    ['التشتيتات', function (s) { return s.clearances; }],
    ['الأخطاء', function (s) { return s.fouls; }],
    ['البطاقات', function (s) { return '🟨' + s.yellow + ' 🟥' + s.red; },
     function (s) { return s.cards; }],
    ['الركنيات', function (s) { return s.corners; }],
    ['التسلل', function (s) { return s.offsides; }],
    ['تصديات الحارس', function (s) { return s.saves; }]
  ];
  function statsHTML() {
    var st = statsFrom(logArr);
    var rows = ROWS.map(function (r) {
      var hv = r[1](st.h), av = r[1](st.a);
      var hn = r[2] ? r[2](st.h) : (+hv || 0), an = r[2] ? r[2](st.a) : (+av || 0);
      var tot = hn + an;
      var hp = tot ? Math.round(hn / tot * 100) : 50;
      var hExtra = r[3] ? ' <small style="color:#7db4ff">' + r[3](st.h) + '</small>' : '';
      var aExtra = r[3] ? ' <small style="color:#7db4ff">' + r[3](st.a) + '</small>' : '';
      return '<div style="display:grid;grid-template-columns:64px 1fr 64px;align-items:center;gap:8px;padding:3px 0">' +
        '<b style="text-align:center;color:#eaf2ff">' + esc(hv) + hExtra + '</b>' +
        '<div><div style="text-align:center;color:#aebdd8;font-size:12px;margin-bottom:2px">' + r[0] + '</div>' +
        '<div dir="ltr" style="display:flex;height:5px;border-radius:3px;overflow:hidden;background:#12305e">' +
        '<i style="display:block;width:' + hp + '%;background:linear-gradient(90deg,#1f63e0,#2f7bff)"></i>' +
        '<i style="display:block;flex:1;background:#3a4a6b"></i></div></div>' +
        '<b style="text-align:center;color:#eaf2ff">' + esc(av) + aExtra + '</b></div>';
    }).join('');
    return '<div dir="rtl" style="background:linear-gradient(160deg,#0a1834,#071630);border:1px solid #1f63e055;' +
      'border-radius:14px;padding:12px 14px;margin:10px 0;color:#eaf2ff;font-family:inherit">' +
      '<div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin-bottom:6px">' +
      '<b style="text-align:center;color:#5b9bff">' + esc(names.h) + '</b>' +
      '<span style="color:#aebdd8;font-size:12px;letter-spacing:1px">إحصائيات المباراة</span>' +
      '<b style="text-align:center;color:#dbe7ff">' + esc(names.a) + '</b></div>' + rows + '</div>';
  }
  function legacyHTML() {
    var L = lastLegacy;
    if (!L) return '';
    return '<div dir="rtl" style="background:linear-gradient(160deg,#0a1834,#071630);border:1px solid #1f63e055;' +
      'border-radius:14px;padding:12px 14px;margin:10px 0;color:#eaf2ff;text-align:center;font-family:inherit">' +
      '<div style="color:#aebdd8;font-size:12px;margin-bottom:4px">إحصائيات المباراة</div>' +
      'تسديدات ' + (L.sh || 0) + ' • تمريرات ' + (L.pa || 0) + ' • تدخلات ' + (L.tk || 0) +
      ' • أخطاء ' + (L.fouls || 0) + '</div>';
  }
  function renderInto(el) {
    if (!el) return false;
    try {
      el.innerHTML = logArr.length ? statsHTML() : legacyHTML();
      return true;
    } catch (e) { return false; }
  }

  /* ---------- حقن شاشة النهاية / الإيقاف ---------- */
  function injectEndCard() {
    try {
      if (typeof document === 'undefined' || !document.getElementById) return false;
      var app = document.getElementById('app');
      if (!app || !/نهاية المباراة/.test(app.textContent || '')) return false;
      if (app.querySelector && app.querySelector('#meStatsCard')) return true;
      var html = logArr.length ? statsHTML() : legacyHTML();
      if (!html) return true; // لا سجل ولا عدّادات: لا بطاقة فارغة
      var wrap = '<div id="meStatsCard">' + html + '</div>';
      var hero = app.querySelector ? app.querySelector('.card.hero') : null;
      if (hero && hero.insertAdjacentHTML) hero.insertAdjacentHTML('afterend', wrap);
      else if (app.insertAdjacentHTML) app.insertAdjacentHTML('beforeend', wrap);
      else return false;
      return true;
    } catch (e) { return false; }
  }
  function armEndInjection() {
    if (lastDrill) return;
    try {
      if (typeof document === 'undefined') return;
      var done = false, obs = null, iv = null, tries = 0;
      var stop = function () {
        done = true;
        if (obs) try { obs.disconnect(); } catch (e) {}
        if (iv) clearInterval(iv);
      };
      var check = function () { if (!done && injectEndCard()) stop(); };
      var app = document.getElementById && document.getElementById('app');
      if (app && typeof MutationObserver !== 'undefined') {
        obs = new MutationObserver(check);
        obs.observe(app, { childList: true, subtree: true });
      }
      iv = setInterval(function () { check(); if (++tries > 60) stop(); }, 300);
      check();
    } catch (e) {}
  }
  function injectPauseCard() {
    try {
      var M = curM();
      if (!M || M.over || isDrill(M) || !logArr.length) return;
      if (typeof document === 'undefined' || !document.getElementById) return;
      var ov = document.getElementById('setov');
      if (!ov || (ov.querySelector && ov.querySelector('#meStatsCard'))) return;
      var card = ov.querySelector ? ov.querySelector('.card') : null;
      var host = card || ov;
      if (host.insertAdjacentHTML) {
        host.insertAdjacentHTML('beforeend', '<div id="meStatsCard">' + statsHTML() + '</div>');
      }
    } catch (e) {}
  }

  /* ---------- إعادة التهيئة ---------- */
  function reset(cfg) {
    logArr = []; pendingShot = null; pendingPass = null; seq = 0;
    var M = curM();
    var c = cfg || (M && M.cfg) || {};
    names = { h: c.homeName || 'فريقي', a: c.awayName || 'الخصم' };
    lastDrill = !!c.drill;
    lastLegacy = null;
  }

  /* ---------- لفّ دوال اللعبة (دفاعي: غياب أي دالة لا يكسر شيئًا) ---------- */
  function wrap(name, make) {
    try {
      if (typeof window === 'undefined') return false;
      var orig = window[name];
      if (typeof orig !== 'function' || orig.__meWrap) return typeof orig === 'function';
      var w = make(orig);
      w.__meWrap = 1;
      window[name] = w;
      return true;
    } catch (e) { return false; }
  }

  function install() {
    var ok = true;
    // بداية مباراة جديدة: تصفير السجل والتقاط الاسمين
    ok = wrap('openLive0', function (orig) {
      return function (cfg, cb) {
        var r = orig.apply(this, arguments);
        try { reset(cfg); } catch (e) {}
        return r;
      };
    }) && ok;
    // تسديدة (feint ترجع undefined فلا تُحتسب)
    ok = wrap('doShoot', function (orig) {
      return function (p, mode) {
        var M = curM();
        var sp = M && M.setPiece && M.setPiece.taker === p ? M.setPiece.kind : null;
        var r = orig.apply(this, arguments);
        try {
          if (r === true && p) {
            resolveShot('superseded'); resolvePass(false);
            var ex = playerExtra(p); ex.mode = mode || 'normal'; ex.onTarget = false;
            if (sp) ex.setPiece = sp;
            var ev = push('shot', p.t, ex);
            pendingShot = { ev: ev, team: ev.team, t: M ? (M.t || 0) : 0 };
          }
        } catch (e) {}
        return r;
      };
    }) && ok;
    // تمريرة (بينية = mode 'thr')؛ ترجع false إن لم يوجد مستقبِل
    ok = wrap('doPass', function (orig) {
      return function (p, ix, iy, auto, lob, mode) {
        var M = curM();
        var sp = M && M.setPiece && M.setPiece.taker === p ? M.setPiece.kind : null;
        var r = orig.apply(this, arguments);
        try {
          if (r === true && p) {
            resolveShot('superseded'); resolvePass(false);
            var ex = playerExtra(p);
            ex.through = mode === 'thr'; ex.lob = !!lob; ex.mode = mode || (lob ? 'lob' : 'ground');
            ex.success = false;
            if (sp) ex.setPiece = sp;
            var ev = push('pass', p.t, ex);
            pendingPass = { ev: ev, team: ev.team, passer: p, t: M ? (M.t || 0) : 0 };
          }
        } catch (e) {}
        return r;
      };
    }) && ok;
    // استلام الكرة: نجاح تمريرة / افتكاك / إمساك حارس بعد تسديدة
    ok = wrap('take', function (orig) {
      return function (p) {
        var M = curM(), B = M && M.ball;
        var prev = B ? B.own : null;
        var r = orig.apply(this, arguments);
        try {
          if (p && B && B.own === p) { // الاستلام تم فعلًا (لا تسلل)
            if (pendingPass && p !== pendingPass.passer) {
              resolvePass(p.t === teamIdx(pendingPass.team));
            }
            if (pendingShot && p.t !== teamIdx(pendingShot.team)) {
              resolveShot(p.gk ? 'save' : 'block');
            } else if (pendingShot && p !== undefined && prev === null &&
                       pendingShot.ev.pi !== p.i) {
              resolveShot('rebound'); // زميل التقط الارتداد: التسديدة حُسمت
            }
            if (prev && prev.t !== p.t) { // افتكاك من حامل الكرة
              var ex = playerExtra(p);
              ex.slide = p._tk === 'slide' || !!p.slide;
              push('tackle', p.t, ex);
              if (ex.slide && !p.user) push('slide', p.t, playerExtra(p));
            }
          }
        } catch (e) {}
        return r;
      };
    }) && ok;
    // هدف (scorer = آخر من لمس الكرة قبل النداء)
    ok = wrap('goal', function (orig) {
      return function (team) {
        var M = curM(), B = M && M.ball;
        var scorer = B ? B.last : null;
        var r = orig.apply(this, arguments);
        try {
          resolvePass(false);
          if (pendingShot && teamIdx(pendingShot.team) === team) resolveShot('goal');
          else resolveShot('superseded');
          var ex = playerExtra(scorer && scorer.t === team ? scorer : null);
          if (scorer && scorer.t !== team) ex.ownGoal = true;
          push('goal', team, ex);
        } catch (e) {}
        return r;
      };
    }) && ok;
    // خطأ + بطاقة (تُستنتج من _yc/park قبل وبعد)
    ok = wrap('awardFoul', function (orig) {
      return function (offender, victim) {
        var yc0 = offender ? (offender._yc || 0) : 0;
        var r = orig.apply(this, arguments);
        try {
          if (r === true && offender) {
            resolveShot('dead'); resolvePass(false);
            push('foul', offender.t, playerExtra(offender));
            if ((offender._yc || 0) > yc0) {
              push('card', offender.t, (function () {
                var ex = playerExtra(offender);
                ex.kind = (offender._yc >= 2 || offender.park) ? 'red' : 'yellow';
                return ex;
              })());
            }
          }
        } catch (e) {}
        return r;
      };
    }) && ok;
    // تشتيت (وافتكاك إن انتزعها من منافس)
    ok = wrap('doClear', function (orig) {
      return function (p) {
        var M = curM(), B = M && M.ball;
        var prev = B ? B.own : null;
        var r = orig.apply(this, arguments);
        try {
          if (r === true && p) {
            resolveShot('dead'); resolvePass(false);
            if (prev && prev.t !== p.t) push('tackle', p.t, playerExtra(p));
            push('clearance', p.t, playerExtra(p));
          }
        } catch (e) {}
        return r;
      };
    }) && ok;
    // تسلل (يرجع true عند الاحتساب)
    ok = wrap('offsideCheck', function (orig) {
      return function (p) {
        var r = orig.apply(this, arguments);
        try {
          if (r === true && p) { resolvePass(false); push('offside', p.t, playerExtra(p)); }
        } catch (e) {}
        return r;
      };
    }) && ok;
    // ركنية (setupSetPiece تُستدعى من out() بالركنية المؤكدة)
    ok = wrap('setupSetPiece', function (orig) {
      return function (kind, team) {
        var r = orig.apply(this, arguments);
        try { if (kind === 'corner') push('corner', team, {}); } catch (e) {}
        return r;
      };
    }) && ok;
    // خروج الكرة: حسم المعلّق (ركنية بعد تصدٍّ تُحسم تصديًا أولًا)
    ok = wrap('out', function (orig) {
      return function () {
        try { resolveShot('out'); resolvePass(false); } catch (e) {}
        return orig.apply(this, arguments);
      };
    }) && ok;
    // محاولات انزلاق اللاعب (خطاف الحكم الموجود أصلًا)
    ok = wrap('__ref', function (orig) {
      return function (c, kind) {
        try { if (c && kind === 'slide') push('slide', c.t, playerExtra(c)); } catch (e) {}
        return orig.apply(this, arguments);
      };
    }) && ok;
    // نبضة الإطار: إبعاد الحارس + مهلات
    ok = wrap('liveStep', function (orig) {
      return function () {
        var r = orig.apply(this, arguments);
        try { poll(); } catch (e) {}
        return r;
      };
    }) && ok;
    // نهاية المباراة: لقطة احتياط + حقن البطاقة في شاشة النهاية
    ok = wrap('endLive', function (orig) {
      return function () {
        var M = curM();
        try {
          resolveShot('dead'); resolvePass(false);
          if (M) {
            lastLegacy = M.stats ? JSON.parse(JSON.stringify(M.stats)) : null;
            lastDrill = isDrill(M);
            if (M.cfg) names = { h: M.cfg.homeName || names.h, a: M.cfg.awayName || names.a };
          }
        } catch (e) {}
        var r = orig.apply(this, arguments);
        try { armEndInjection(); } catch (e) {}
        return r;
      };
    }) && ok;
    // شاشة الإيقاف (الإعدادات أثناء المباراة)
    ok = wrap('openSettings', function (orig) {
      return function () {
        var r = orig.apply(this, arguments);
        try { injectPauseCard(); } catch (e) {}
        return r;
      };
    }) && ok;
    return ok;
  }

  /* ---------- API ---------- */
  var api = {
    __me: 1,
    log: function (type, team, extra) {
      var ev = push(type, team, extra || {});
      return ev;
    },
    reset: reset,
    events: function () {
      return logArr.map(function (e) {
        var c = {}; for (var k in e) c[k] = e[k]; return c;
      });
    },
    stats: function () { return statsFrom(logArr); },
    statsFrom: statsFrom,
    renderInto: renderInto,
    install: install,
    names: function () { return { h: names.h, a: names.a }; },
    _poll: poll
  };
  try { if (typeof window !== 'undefined') window.MATCH_EVENTS = api; } catch (e) {}

  // تركيب فوري + إعادة محاولة قصيرة إن تأخر تعريف بعض الدوال عنا
  try {
    if (!install() && typeof setInterval === 'function') {
      var tries = 0;
      var iv = setInterval(function () {
        if (install() || ++tries >= 20) clearInterval(iv);
      }, 500);
    }
  } catch (e) {}
})();
