/* match-events.js — سجل أحداث المباراة الحية + إحصائيات فريقين من السجل نفسه.
   ترتيب التحميل المطلوب: بعد audit-core.js مباشرة (آخر سكربت قبل </body> يكفي):
     <script src="audit-core.js?v=..."></script>
     <script src="match-events.js?v=..."></script>
   لا يحتاج أي خطاف إضافي من المنسّق: يلفّ دوال اللعبة العالمية دفاعيًا
   (doShoot/doPass/take/goal/awardFoul/doClear/offsideCheck/setupSetPiece/
   openLive0/endLive/openSettings/liveStep/window.__ref) دون تغيير سلوك اللعب،
   ويحقن بطاقة الإحصائيات في شاشة نهاية المباراة وشاشة الإيقاف (الإعدادات).
   API: window.MATCH_EVENTS = {log, reset, events, stats, statsFrom,
        playerRatings, renderInto, install}
   أحداث: shot(onTarget,xg) goal pass(success,through) tackle slide clearance
          foul card(kind:yellow|red) corner offside save block
          skill(skill,quality,beat — تُستقطب من PSK _psk.lastResult)
          possession(third — عيّنة كل ثانيتين من صاحب الكرة).
   إحصائيات مشتقة من السجل نفسه: استحواذ٪، ثلث أخير٪، xG وفرص كبيرة،
   تمريرات مفتاحية وصناعة، مراوغات ناجحة/محاولات ومثالية، زخم آخر ١٥ دقيقة،
   ونجم المباراة (playerRatings) + شريط أبرز اللحظات في البطاقة.
   عمق إضافي (v17): دقة تسديد وxG/تسديدة ودقة بينيات ومراوغات٪، أطول
   سلسلة مراوغات (chain من PSK)، الالتحامات الناجحة٪ (افتكاك+مراوغة ضد
   خطأ+مراوغة ضائعة)، تقسيم الشوطين (أهداف/تسديدات/xG)، أنجح مهارة لكل
   فريق، وتقييم لاعب ٠-١٠ (rating) بجانب النقاط في playerRatings.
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
  var lastSampleT = -99;      // آخر عيّنة استحواذ (زمن مباراة)
  var skillSeen = {};         // team:i -> آخر seq نتيجة مهارة سُجّلت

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
  // أبعاد الملعب: PW/PH/GW ثوابت معجمية في index.html تُقرأ بالاسم المجرد
  function pitch() {
    var pw = 648, ph = 1000, gw = 70;
    try { if (typeof PW === 'number' && PW > 0) pw = PW; } catch (e) {}
    try { if (typeof PH === 'number' && PH > 0) ph = PH; } catch (e) {}
    try { if (typeof GW === 'number' && GW > 0) gw = GW; } catch (e) {}
    return { pw: pw, ph: ph, gw: gw };
  }
  // xG تقريبي بأسلوب اللعبة: مسافة + زاوية رؤية المرمى من موقع المسدد
  function shotXg(p, mode) {
    if (!p || typeof p.x !== 'number' || typeof p.y !== 'number') return 0;
    var d = pitch(), goalY = p.t === 1 ? d.ph : 0;
    var gx0 = (d.pw - d.gw) / 2, gx1 = (d.pw + d.gw) / 2;
    var distC = Math.hypot(p.x - d.pw / 2, p.y - goalY);
    var a1 = Math.atan2(goalY - p.y, gx0 - p.x), a2 = Math.atan2(goalY - p.y, gx1 - p.x);
    var ang = Math.abs(a2 - a1); if (ang > Math.PI) ang = 2 * Math.PI - ang;
    var xg = 1.25 * Math.exp(-distC / (d.ph * 0.135)) * Math.max(0.12, Math.min(1.15, ang / 0.62));
    if (mode === 'chip') xg *= 0.85;
    if (mode === 'pow') xg *= 0.92;
    return Math.round(Math.max(0.01, Math.min(0.92, xg)) * 1000) / 1000;
  }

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
  // عيّنة استحواذ كل ثانيتين + استقطاب نتائج مهارات PSK دون أي خطاف جديد
  function sampleAndSkills(M, now) {
    if (isDrill(M) || M.over) return;
    var B = M.ball;
    if (B && B.own && now - lastSampleT >= 2) {
      lastSampleT = now;
      var ph = pitch().ph;
      var prog = B.own.t === 1 ? B.y / ph : (ph - B.y) / ph; // تقدّم صاحب الكرة نحو مرمى الخصم
      push('possession', B.own.t, { third: prog > 0.66 ? 'final' : prog > 0.33 ? 'mid' : 'own' });
    }
    if (M.P) for (var i = 0; i < M.P.length; i++) {
      var p = M.P[i], lr = p && p._psk && p._psk.lastResult;
      if (!lr || typeof lr.seq !== 'number') continue;
      var key = p.t + ':' + p.i;
      if (skillSeen[key] === lr.seq) continue;
      skillSeen[key] = lr.seq;
      if (lr.quality === 'whiff') continue; // استعراض بلا مدافع: ليست مراوغة
      var ex = playerExtra(p);
      ex.skill = lr.skill; ex.quality = lr.quality; ex.beat = lr.beat || 0;
      ex.won = lr.quality === 'success' || lr.quality === 'perfect';
      ex.perfect = lr.quality === 'perfect';
      ex.chain = lr.chain || 0; ex.timing = lr.timing;
      push('skill', p.t, ex);
    }
  }
  // فحص دوري خفيف (يُستدعى بعد كل liveStep): إبعاد الحارس + انتهاء المهلة
  function poll() {
    var M = curM();
    if (!M) return;
    var now = M.t || 0;
    try { sampleAndSkills(M, now); } catch (e) {}
    if (pendingShot) {
      if (gkTouchedSince(M, pendingShot.t, 1 - teamIdx(pendingShot.team)) &&
          !(M.ball && M.ball.own && M.ball.own.gk)) {
        resolveShot('save'); // إبعاد (parry): الكرة ما زالت حية
      } else if (now - pendingShot.t > 4) resolveShot('timeout');
    }
    if (pendingPass && now - pendingPass.t > 6) resolvePass(false);
  }

  var SKILL_AR = {
    dragSpin: 'سحب ولف', heelOverHead: 'كعب فوق الرأس', bodyDribble: 'مراوغة بالجسم',
    sharpCut: 'تغيير اتجاه حاد', doubleTouch: 'لمسة مزدوجة', doubleRoulette: 'روليت مزدوج',
    reverseElastico: 'إلاستيكو عكسي', nutmeg: 'بين القدمين', laCroqueta: 'لا كروكيتا',
    scoopTurn: 'سكوب تيرن', stepOver: 'ستيب أوفر', elastico: 'إلاستيكو', ballRoll: 'دحرجة بالباطن'
  };

  /* ---------- الإحصائيات: statsFromEvents موسّعة ---------- */
  function blankExt() {
    return {
      shots: 0, onTarget: 0, goals: 0, passes: 0, passesOk: 0, passAcc: 0,
      through: 0, throughOk: 0, tackles: 0, slides: 0, clearances: 0,
      fouls: 0, cards: 0, yellow: 0, red: 0, corners: 0, offsides: 0,
      saves: 0, blocked: 0,
      xg: 0, bigChances: 0, keyPasses: 0, assists: 0,
      skills: 0, skillsWon: 0, skillPerfect: 0, beats: 0,
      possSamples: 0, poss: 0, finalThird: 0, momentum: 0,
      onTargetAcc: 0, xgPerShot: 0, throughAcc: 0, skillAcc: 0,
      longestChain: 0, duelsWon: 0, duels: 0, duelAcc: 0,
      halves: { h1: { goals: 0, shots: 0, xg: 0 }, h2: { goals: 0, shots: 0, xg: 0 } },
      topSkill: null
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
        case 'shot': {
          var half = ev.half === 2 ? s.halves.h2 : s.halves.h1;
          half.shots++;
          if (typeof ev.xg === 'number') {
            s.xg += ev.xg; half.xg += ev.xg;
            if (ev.xg >= 0.35) s.bigChances++;
          }
          break;
        }
        case 'goal':
          (ev.half === 2 ? s.halves.h2 : s.halves.h1).goals++;
          break;
        case 'skill':
          s.skills++; if (ev.won) s.skillsWon++;
          if (ev.perfect) s.skillPerfect++;
          s.beats += ev.beat || 0;
          if ((ev.chain || 0) > s.longestChain) s.longestChain = ev.chain;
          if (ev.skill) {
            var tally = s._skillTally || (s._skillTally = {});
            var rec2 = tally[ev.skill] || (tally[ev.skill] = { id: ev.skill, tries: 0, won: 0 });
            rec2.tries++; if (ev.won) rec2.won++;
          }
          break;
        case 'possession':
          s.possSamples++;
          if (ev.third === 'final') s._final = (s._final || 0) + 1;
          break;
      }
    }
    // تمريرة مفتاحية/صناعة: تمريرة ناجحة يعقبها تسديد/هدف لزميل آخر خلال ٩ ثوانٍ
    for (var j = 0; j < list.length; j++) {
      var pv = list[j];
      if (!pv || pv.type !== 'pass' || !pv.success || pv.setPiece) continue;
      var kpCounted = false;
      for (var m2 = j + 1; m2 < list.length; m2++) {
        var nv = list[m2];
        if (!nv || (nv.t || 0) - (pv.t || 0) > 9) break;
        if (nv.team !== pv.team) continue;
        if (nv.type === 'shot' && nv.pi !== pv.pi && !kpCounted) {
          kpCounted = true; out[pv.team].keyPasses++; // أكمل البحث: قد يتحول لهدف = صناعة
        }
        if (nv.type === 'goal' && nv.pi !== pv.pi) {
          if (!kpCounted) out[pv.team].keyPasses++;
          out[pv.team].assists++;
          break;
        }
      }
    }
    // الزخم: أحداث آخر ١٥ دقيقة لعب بأوزان، كنسبة من مجموع الفريقين
    var maxMin = 0;
    for (var q = 0; q < list.length; q++) if (list[q] && list[q].min > maxMin) maxMin = list[q].min;
    var momRaw = { h: 0, a: 0 };
    for (var w = 0; w < list.length; w++) {
      var mv = list[w];
      if (!mv || !momRaw.hasOwnProperty(mv.team) || mv.min < maxMin - 15) continue;
      var wt = mv.type === 'goal' ? 5 : mv.type === 'save' ? 1.5
        : mv.type === 'shot' ? (mv.onTarget ? 2 : 1)
        : mv.type === 'skill' ? (mv.won ? 1.2 : -0.4)
        : mv.type === 'tackle' || mv.type === 'corner' ? 1
        : mv.type === 'foul' ? -0.5 : mv.type === 'card' ? -1.5 : 0;
      momRaw[mv.team] += wt;
    }
    var possTot = out.h.possSamples + out.a.possSamples;
    var momTot = Math.max(0, momRaw.h) + Math.max(0, momRaw.a);
    ['h', 'a'].forEach(function (k) {
      var s = out[k];
      s.passAcc = s.passes ? Math.round(s.passesOk / s.passes * 100) : 0;
      s.xg = Math.round(s.xg * 100) / 100;
      s.poss = possTot ? Math.round(s.possSamples / possTot * 100) : 0;
      s.finalThird = s.possSamples ? Math.round((s._final || 0) / s.possSamples * 100) : 0;
      delete s._final;
      s.momentum = momTot ? Math.round(Math.max(0, momRaw[k]) / momTot * 100) : 0;
      s.onTargetAcc = s.shots ? Math.round(s.onTarget / s.shots * 100) : 0;
      s.xgPerShot = s.shots ? Math.round(s.xg / s.shots * 100) / 100 : 0;
      s.throughAcc = s.through ? Math.round(s.throughOk / s.through * 100) : 0;
      s.skillAcc = s.skills ? Math.round(s.skillsWon / s.skills * 100) : 0;
      // الالتحامات: فاز بها (افتكاك + مراوغة ناجحة) من مجموعها مع الأخطاء والمراوغات الضائعة
      s.duelsWon = s.tackles + s.skillsWon;
      s.duels = s.duelsWon + s.fouls + (s.skills - s.skillsWon);
      s.duelAcc = s.duels ? Math.round(s.duelsWon / s.duels * 100) : 0;
      ['h1', 'h2'].forEach(function (hk) {
        s.halves[hk].xg = Math.round(s.halves[hk].xg * 100) / 100;
      });
      if (s._skillTally) {
        var best = null;
        for (var sid in s._skillTally) {
          var t2 = s._skillTally[sid];
          if (!best || t2.won > best.won || (t2.won === best.won && t2.tries > best.tries)) best = t2;
        }
        if (best && best.won > 0) {
          s.topSkill = { id: best.id, name: SKILL_AR[best.id] || best.id, won: best.won, tries: best.tries };
        }
        delete s._skillTally;
      }
    });
    return out;
  }

  // تقييم لاعبين من السجل: هدف وصناعة وتصدٍّ ومراوغة وافتكاك، وخصم للأخطاء
  function playerRatings(evts) {
    var list = Array.isArray(evts) ? evts : logArr;
    var map = {};
    function rec(ev) {
      if (!ev || ev.pi == null) return null;
      var key = ev.team + ':' + ev.pi;
      if (!map[key]) map[key] = { player: ev.player || ('لاعب ' + (ev.pi + 1)), team: ev.team,
        user: !!ev.user, pts: 0, goals: 0, assists: 0, saves: 0, skillsWon: 0, tackles: 0,
        shots: 0, skills: 0, keyPasses: 0, fouls: 0 };
      return map[key];
    }
    for (var i = 0; i < list.length; i++) {
      var ev = list[i], r = rec(ev);
      if (!r) continue;
      switch (ev.type) {
        case 'goal': if (!ev.ownGoal) { r.pts += 3; r.goals++; } break;
        case 'shot': r.pts += ev.onTarget ? 0.5 : 0.15; r.shots++; break;
        case 'save': r.pts += 1.2; r.saves++; break;
        case 'tackle': r.pts += 0.5; r.tackles++; break;
        case 'clearance': r.pts += 0.25; break;
        case 'skill':
          r.pts += ev.perfect ? 1 : ev.won ? 0.6 : -0.3;
          if (ev.won) r.skillsWon++;
          r.skills++;
          if ((ev.chain || 0) >= 2 && ev.won) r.pts += 0.25; // سلسلة مراوغات متصلة
          break;
        case 'pass': if (ev.success && ev.through) r.pts += 0.35; break;
        case 'foul': r.pts -= 0.4; r.fouls++; break;
        case 'card': r.pts -= ev.kind === 'red' ? 2.5 : 1; break;
      }
    }
    // الصناعة تُنسب للممرّر (نفس قاعدة التمريرة المفتاحية)
    for (var j = 0; j < list.length; j++) {
      var pv = list[j];
      if (!pv || pv.type !== 'pass' || !pv.success || pv.setPiece) continue;
      var kpCredited = false;
      for (var m2 = j + 1; m2 < list.length; m2++) {
        var nv = list[m2];
        if (!nv || (nv.t || 0) - (pv.t || 0) > 9) break;
        if (nv.team !== pv.team || nv.pi === pv.pi) continue;
        if (nv.type === 'shot' && !kpCredited) {
          kpCredited = true;
          var kr = rec(pv); if (kr) { kr.pts += 0.4; kr.keyPasses++; }
        }
        if (nv.type === 'goal') {
          var pr = rec(pv); if (pr) { pr.pts += 2; pr.assists++; }
          break;
        }
      }
    }
    return Object.keys(map).map(function (k) {
      var r = map[k];
      r.pts = Math.round(r.pts * 10) / 10;
      r.rating = Math.round(Math.max(3, Math.min(10, 6 + r.pts * 0.45)) * 10) / 10;
      return r;
    }).sort(function (x, y) { return y.pts - x.pts; });
  }

  /* ---------- العرض (هوية كحلي/أزرق كهربائي) ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var ROWS = [
    ['الاستحواذ', function (s) { return s.poss + '%'; }, function (s) { return s.poss; }],
    ['في الثلث الأخير', function (s) { return s.finalThird + '%'; }, function (s) { return s.finalThird; }],
    ['الزخم (آخر ١٥ د)', function (s) { return s.momentum + '%'; }, function (s) { return s.momentum; }],
    ['التسديدات', function (s) { return s.shots; }],
    ['على المرمى', function (s) { return s.onTarget; }],
    ['الأهداف', function (s) { return s.goals; }],
    ['الأهداف المتوقعة xG', function (s) { return s.xg.toFixed(2); }, function (s) { return s.xg; }],
    ['فرص كبيرة', function (s) { return s.bigChances; }],
    ['التمريرات', function (s) { return s.passesOk + '/' + s.passes; },
     function (s) { return s.passAcc; }, function (s) { return s.passAcc + '%'; }],
    ['البينيات', function (s) { return s.throughOk + '/' + s.through; }],
    ['تمريرات مفتاحية', function (s) { return s.keyPasses; }],
    ['الصناعة', function (s) { return s.assists; }],
    ['المراوغات الناجحة', function (s) { return s.skillsWon + '/' + s.skills; },
     function (s) { return s.skillAcc; },
     function (s) { return (s.skills ? s.skillAcc + '%' : '') + (s.skillPerfect ? ' 🌟' + s.skillPerfect : ''); }],
    ['أطول سلسلة مراوغات', function (s) { return s.longestChain; }],
    ['الالتحامات الناجحة', function (s) { return s.duelsWon + '/' + s.duels; },
     function (s) { return s.duelAcc; },
     function (s) { return s.duels ? s.duelAcc + '%' : ''; }],
    ['دقة التسديد', function (s) { return s.onTargetAcc + '%'; }, function (s) { return s.onTargetAcc; }],
    ['xG لكل تسديدة', function (s) { return s.xgPerShot.toFixed(2); }, function (s) { return s.xgPerShot; }],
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
    // نجم المباراة + أبرز اللحظات من السجل نفسه
    var star = playerRatings(logArr)[0];
    var starHTML = star && star.pts > 0
      ? '<div style="text-align:center;margin-top:8px;padding-top:8px;border-top:1px solid #1f63e033">' +
        '⭐ نجم المباراة: <b>' + esc(star.player) + '</b> <small style="color:#7db4ff">(' +
        (star.team === 'h' ? esc(names.h) : esc(names.a)) + ')</small>' +
        (star.rating ? ' <b style="color:#ffd24a">' + star.rating.toFixed(1) + '</b>' : '') + '</div>' : '';
    // تقسيم الشوطين + أنجح مهارة (تظهر فقط إن وُجدت بياناتها)
    var halfLine = function (label, hk) {
      var hh = st.h.halves[hk], aa = st.a.halves[hk];
      return label + ': أهداف ' + hh.goals + '-' + aa.goals +
        ' · تسديدات ' + hh.shots + '-' + aa.shots +
        ' · xG ' + hh.xg.toFixed(2) + '-' + aa.xg.toFixed(2);
    };
    var halvesHTML = (st.h.halves.h2.shots + st.a.halves.h2.shots + st.h.halves.h2.goals + st.a.halves.h2.goals) > 0
      ? '<div style="margin-top:6px;text-align:center;color:#aebdd8;font-size:12px;line-height:1.9">' +
        halfLine('الشوط الأول', 'h1') + '<br>' + halfLine('الشوط الثاني', 'h2') + '</div>' : '';
    var topSkillHTML = (st.h.topSkill || st.a.topSkill)
      ? '<div style="margin-top:4px;text-align:center;color:#aebdd8;font-size:12px">🎩 أنجح مهارة: ' +
        (st.h.topSkill ? esc(names.h) + ' — ' + esc(st.h.topSkill.name) + ' (' + st.h.topSkill.won + '/' + st.h.topSkill.tries + ')' : '') +
        (st.h.topSkill && st.a.topSkill ? ' · ' : '') +
        (st.a.topSkill ? esc(names.a) + ' — ' + esc(st.a.topSkill.name) + ' (' + st.a.topSkill.won + '/' + st.a.topSkill.tries + ')' : '') +
        '</div>' : '';
    var ICON = { goal: '⚽', save: '🧤', card: '🟨', corner: '🚩' };
    var moments = logArr.filter(function (e) {
      return e && (ICON[e.type] || (e.type === 'skill' && e.perfect));
    }).slice(-8).map(function (e) {
      var ic = e.type === 'card' && e.kind === 'red' ? '🟥' : e.type === 'skill' ? '🌟' : ICON[e.type];
      return '<span style="white-space:nowrap">' + ic + ' ' + e.min + '\' ' + esc(e.player || '') + '</span>';
    }).join(' · ');
    var momentsHTML = moments
      ? '<div style="margin-top:6px;text-align:center;color:#aebdd8;font-size:12px;line-height:1.9">' + moments + '</div>' : '';
    return '<div dir="rtl" style="background:linear-gradient(160deg,#0a1834,#071630);border:1px solid #1f63e055;' +
      'border-radius:14px;padding:12px 14px;margin:10px 0;color:#eaf2ff;font-family:inherit">' +
      '<div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin-bottom:6px">' +
      '<b style="text-align:center;color:#5b9bff">' + esc(names.h) + '</b>' +
      '<span style="color:#aebdd8;font-size:12px;letter-spacing:1px">إحصائيات المباراة</span>' +
      '<b style="text-align:center;color:#dbe7ff">' + esc(names.a) + '</b></div>' + rows + starHTML + halvesHTML + topSkillHTML + momentsHTML + '</div>';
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
    lastSampleT = -99; skillSeen = {};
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
        var xg = shotXg(p, mode);
        var r = orig.apply(this, arguments);
        try {
          if (r === true && p) {
            resolveShot('superseded'); resolvePass(false);
            var ex = playerExtra(p); ex.mode = mode || 'normal'; ex.onTarget = false; ex.xg = xg;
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
    playerRatings: playerRatings,
    shotXg: shotXg,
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
