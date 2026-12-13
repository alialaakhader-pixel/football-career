/* perf.js — طبقة أداء EL6 (v21): حاكم جودة متدرّج + كشف جهاز + تحميل ذكي + أدوات anti-jank.
   يُحمَّل كسكربت عادي (قبل/بعد g3d لا يهم؛ لا يلمس المحرك إلا عبر PERF.applyToG3D).
   الاستخدام الأساسي (المنسّق):
     PERF.start({ apply:(p,prev)=>PERF.applyToG3D(window.G3D,p,prev), targetFps:60 });
   أو يدويًا داخل حلقة اللعبة الحالية (الأفضل — بلا rAF إضافي):
     const gov = PERF.createGovernor({ apply, targetFps:60 });  // كل فريم: gov.tick(dtMs)
   قياس headless قابل للتكرار: node tests/perf.test.mjs  (محاكاة قبل/بعد + bench)
   وفي المتصفح: PERF.bench(fn) / PERF.simulate({seconds:60, baseMs:26}) / gov.stats() */
(function (root) {
  'use strict';
  var nowMs = (typeof performance !== 'undefined' && performance.now)
    ? function () { return performance.now(); } : function () { return Date.now(); };
  var clearT = (typeof clearTimeout === 'function') ? clearTimeout : function () {};
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lsGet(k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { root.localStorage.setItem(k, v); } catch (e) {} }

  /* ================= سلّم الجودة =================
     6 درجات (0=الأخف … 5=الأعلى). كل درجة ملف كامل يطبّقه المنسّق على المحرك.
     ql يطابق G3D.setQuality(0|1|2) الحالي؛ rs يطابق G.rs/setRes؛
     shadow: حجم خريطة الظل (0=إيقاف — يُفضَّل تطبيقه عند الإقلاع فقط، انظر applyToG3D)؛
     crowd/fx: 0..1 كثافة؛ view: مسافة رؤية/ضباب (متر عالم)؛ bloom/rain/aniso. */
  var LADDER = [
    { level:0, name:'potato',   ql:0, rs:0.55, shadow:0,    shadowSoft:false, crowd:0.30, fx:0,   bloom:false, rain:0,   view:150, aniso:1 },
    { level:1, name:'low',      ql:0, rs:0.75, shadow:512,  shadowSoft:false, crowd:0.45, fx:0.4, bloom:false, rain:150, view:190, aniso:2 },
    { level:2, name:'saver',    ql:1, rs:0.80, shadow:1024, shadowSoft:false, crowd:0.55, fx:0.7, bloom:false, rain:350, view:230, aniso:2 },
    { level:3, name:'balanced', ql:1, rs:1.00, shadow:1024, shadowSoft:false, crowd:0.75, fx:1,   bloom:false, rain:500, view:270, aniso:4 },
    { level:4, name:'high',     ql:2, rs:0.90, shadow:2048, shadowSoft:true,  crowd:1,    fx:1,   bloom:true,  rain:700, view:310, aniso:8 },
    { level:5, name:'ultra',    ql:2, rs:1.00, shadow:2048, shadowSoft:true,  crowd:1,    fx:1,   bloom:true,  rain:900, view:350, aniso:8 }
  ];
  /* تكلفة نسبية تقديرية لكل درجة (للمحاكاة فقط — تُعايَر من قياس فعلي على جهاز) */
  var COST = [0.26, 0.38, 0.50, 0.66, 0.86, 1.00]; /* re-based after QL0 dpr cap, 512 shadow, crowd density, anim LOD */

  /* ================= كشف قدرة الجهاز (نقي، قابل للاختبار) =================
     signals: {ua,cores,memory(GB),dpr,screenW,screenH,touch,saveData,effType,
               gpu(string),maxTexture,webgl2} — كلها اختيارية. */
  var GPU_LOW  = /(mali-[gt][0-9]{2}\b|mali-4|adreno \(tm\) [1-5][0-9]{2}\b|powervr sgx|videocore|llvmpipe|swiftshader)/i;
  var GPU_MID  = /(mali-g7[0-8]|adreno \(tm\) 6[0-4][0-9]|apple a1[0-3]\b|intel.*(uhd|iris xe)|geforce (mx|gt 10))/i;
  var GPU_HIGH = /(adreno \(tm\) [7-9][0-9]{2}|mali-g7[9]|mali-g[89][0-9]|apple a1[4-9]\b|apple m[0-9]|geforce rtx|radeon rx|arc a)/i;
  function detectDevice(s) {
    s = s || {};
    var score = 50, reasons = [];
    var ua = String(s.ua || '');
    var mobile = /Mobi|Android|iPhone|iPad/i.test(ua) || !!s.touch && Math.min(s.screenW || 9999, s.screenH || 9999) < 900;
    if (mobile) { score -= 8; reasons.push('mobile'); } else { score += 10; reasons.push('desktop'); }
    var cores = +s.cores || 0;
    if (cores) { score += clamp((cores - 4) * 4, -16, 20); reasons.push('cores:' + cores); }
    var mem = +s.memory || 0;
    if (mem) { score += mem <= 2 ? -22 : mem <= 4 ? -12 : mem <= 6 ? -2 : mem >= 8 ? 10 : 4; reasons.push('mem:' + mem + 'GB'); }
    var dpr = +s.dpr || 1, px = (+s.screenW || 0) * (+s.screenH || 0) * dpr * dpr;
    if (px > 6e6) { score -= 12; reasons.push('huge-viewport'); }
    else if (px > 3.5e6) { score -= 6; reasons.push('large-viewport'); }
    else if (px && px < 1.2e6) { score += 5; reasons.push('small-viewport'); }
    if (dpr >= 3) { score -= 5; reasons.push('dpr:' + dpr); }
    var gpu = String(s.gpu || '');
    if (gpu) {
      if (GPU_LOW.test(gpu)) { score -= 26; reasons.push('gpu-low'); }
      else if (GPU_HIGH.test(gpu)) { score += 24; reasons.push('gpu-high'); }
      else if (GPU_MID.test(gpu)) { score += 6; reasons.push('gpu-mid'); }
      else reasons.push('gpu-unknown');
    }
    if (s.webgl2 === false) { score -= 15; reasons.push('no-webgl2'); }
    if (s.maxTexture && s.maxTexture < 4096) { score -= 10; reasons.push('maxTex:' + s.maxTexture); }
    if (s.saveData) reasons.push('save-data');
    score = Math.round(clamp(score, 0, 100));
    /* سقف الدرجة ودرجة البدء: نبدأ درجة تحت السقف غالبًا، والحاكم يرفع إن ثبت الأداء */
    var cap = score < 25 ? 1 : score < 40 ? 2 : score < 55 ? 3 : score < 72 ? 4 : 5;
    var start = Math.max(0, cap - (score < 40 ? 0 : 1));
    return { score: score, cap: cap, start: start, mobile: !!mobile, reasons: reasons,
             targetFps: score < 30 ? 30 : 60, saveData: !!s.saveData,
             slowNet: !!s.saveData || /(^|-)2g$/.test(String(s.effType || '')) ||
                      (s.downlink > 0 && s.downlink < 1.5) || (s.rtt > 400) };
  }
  /* جمع إشارات المتصفح الحقيقي؛ probeGL اختياري (ينشئ سياق WebGL مرة واحدة) */
  function probeDevice(opts) {
    opts = opts || {};
    var nav = root.navigator || {}, scr = root.screen || {};
    var s = { ua: nav.userAgent || '', cores: nav.hardwareConcurrency || 0,
      memory: nav.deviceMemory || 0, dpr: root.devicePixelRatio || 1,
      screenW: scr.width || root.innerWidth || 0, screenH: scr.height || root.innerHeight || 0,
      touch: (nav.maxTouchPoints || 0) > 0,
      saveData: !!(nav.connection && nav.connection.saveData),
      effType: nav.connection ? nav.connection.effectiveType : '',
      downlink: nav.connection ? nav.connection.downlink : 0,
      rtt: nav.connection ? nav.connection.rtt : 0 };
    if (opts.probeGL !== false && root.document) {
      try {
        var cv = root.document.createElement('canvas');
        var gl = cv.getContext('webgl2') || cv.getContext('webgl');
        s.webgl2 = !!(gl && gl instanceof (root.WebGL2RenderingContext || Object));
        if (gl) {
          s.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
          var ext = gl.getExtension('WEBGL_debug_renderer_info');
          if (ext) s.gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
          var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
        }
      } catch (e) { /* كشف اختياري */ }
    }
    return detectDevice(s);
  }

  /* ================= حاكم الجودة المتدرّج =================
     قياس FPS فعلي: EMA لزمن الفريم + حلقة آخر 240 فريم (p95 / 1% low) بلا allocations.
     خفض سريع نسبيًا عند ضغط مستمر، رفع بطيء بحذر (hysteresis + cooldown) لمنع التأرجح.
     يتجاهل: الإقلاع (warmup)، فريمات >250ms (تبديل تبويب/توقف)، وحالة الإيقاف pause. */
  function createGovernor(opts) {
    opts = opts || {};
    var dev = opts.device || null;
    var cap = clamp(opts.cap != null ? opts.cap : (dev ? dev.cap : 5), 0, 5);
    var floor = clamp(opts.floor != null ? opts.floor : 0, 0, cap);
    var level = clamp(opts.start != null ? opts.start : (dev ? dev.start : 3), floor, cap);
    var target = opts.targetFps || (dev && dev.targetFps) || 60;
    var apply = typeof opts.apply === 'function' ? opts.apply : null;
    var onChange = typeof opts.onChange === 'function' ? opts.onChange : null;
    var persist = opts.persist !== false;
    if (persist && opts.start == null) {
      var saved = parseInt(lsGet('legend_perf_level'), 10);
      if (isFinite(saved)) level = clamp(saved, floor, cap); /* ابدأ حيث استقرّت آخر مرة */
    }
    var emaMs = 1000 / target, frames = 0, warm = 0, badT = 0, goodT = 0, downBlockT = 0, upBlockT = 0;
    var jank = 0, total = 0, changes = 0, paused = false, locked = false, jankWin = 0;
    var ring = new Float32Array(240), ri = 0, rn = 0;
    var state = { level: level, profile: LADDER[level], fps: target, emaMs: emaMs,
                  p95Ms: emaMs, low1Fps: target, jank: 0, changes: 0, target: target, cap: cap };
    function emit(prevLevel, why) {
      state.level = level; state.profile = LADDER[level]; state.changes = changes;
      if (persist) lsSet('legend_perf_level', String(level));
      if (apply) { try { apply(LADDER[level], LADDER[prevLevel], why); } catch (e) {} }
      if (onChange) { try { onChange(state, why); } catch (e) {} }
    }
    function setLevel(n, why) {
      n = clamp(Math.round(n), floor, cap);
      if (n === level) return false;
      var prev = level; level = n; changes++; badT = 0; goodT = 0;
      /* Directional cooldowns: after a drop, wait 2.5s before dropping again
         but 20s before probing back up (anti ping-pong); after a probe up,
         retreat is allowed after only 1s if it cannot hold, next probe in 10s. */
      if (n < prev) { downBlockT = 2.5; upBlockT = 20; }
      else if (n > prev) { downBlockT = 1; upBlockT = 10; }
      emit(prev, why || 'set');
      return true;
    }
    var gov = {
      state: state,
      profile: function () { return LADDER[level]; },
      level: function () { return level; },
      setLevel: function (n) { return setLevel(n, 'manual'); },
      lock: function (v) { locked = v !== false; },
      pause: function (v) { paused = v !== false; badT = 0; goodT = 0; },
      setTarget: function (fps) { target = fps === 30 ? 30 : 60; state.target = target; },
      setCap: function (n) { cap = clamp(n, floor, 5); state.cap = cap; if (level > cap) setLevel(cap, 'cap'); },
      applyNow: function () { emit(level, 'init'); },
      /* dtMs: زمن الفريم الحقيقي. يُستدعى كل فريم؛ صفر allocations. */
      tick: function (dtMs) {
        if (paused || !(dtMs > 0) || dtMs > 250) return state;
        total++; ring[ri] = dtMs; ri = (ri + 1) % 240; if (rn < 240) rn++;
        if (dtMs > 50) jank++;
        /* EMA بوزن يتكيّف مع الزمن (~0.7s نافذة فعّالة) */
        var a = 1 - Math.exp(-dtMs / 700);
        emaMs += (dtMs - emaMs) * a;
        state.emaMs = emaMs; state.fps = 1000 / emaMs; state.jank = jank;
        if (warm < 90) { warm++; return state; }        /* ~1.5s إقلاع/تحميل أصول */
        if (locked) return state;
        var dtS = dtMs / 1000;
        if (downBlockT > 0) downBlockT -= dtS;
        if (upBlockT > 0) upBlockT -= dtS;
        /* stutter guard: EMA can look fine while periodic >50ms hitches ruin
           play (GC/texture upload). 8 hitches inside ~10s steps down once. */
        jankWin = Math.max(0, jankWin - dtS * 0.8);
        if (dtMs > 50) { jankWin += 1; goodT = 0;
          if (jankWin >= 8 && level > floor && downBlockT <= 0) { jankWin = 0; setLevel(level - 1, 'stutter'); return state; } }
        var budget = 1000 / target;
        if (emaMs > budget * 1.18) {                    /* تحت ~85% من الهدف */
          badT += dtS; goodT = 0;
          /* ضغط شديد (أقل من نصف الهدف) يخفض درجتين دفعة واحدة */
          if (downBlockT <= 0 && badT >= (emaMs > budget * 2 ? 0.6 : 1.4) && level > floor)
            setLevel(level - (emaMs > budget * 2.2 ? 2 : 1), 'down');
        } else if (emaMs <= budget * 1.03 && level < cap && upBlockT <= 0) {
          /* Sustained at-target is the only up signal available: on a 60Hz
             panel rAF dt can never go below 16.7ms, so the old
             ema<0.82*budget test NEVER fired and quality never recovered.
             Probe one rung after 8s at target; retreat is fast (above). */
          goodT += dtS; badT = 0;
          if (goodT >= 8) setLevel(level + 1, 'up');
        } else { badT = Math.max(0, badT - dtS); goodT = 0; }
        return state;
      },
      stats: function () {
        var arr = Array.prototype.slice.call(ring.subarray(0, rn)).sort(function (x, y) { return x - y; });
        var p95 = rn ? arr[Math.min(rn - 1, Math.floor(rn * 0.95))] : emaMs;
        var worst = rn ? arr[rn - 1] : emaMs;
        state.p95Ms = p95; state.low1Fps = worst > 0 ? 1000 / worst : target;
        return { level: level, name: LADDER[level].name, fps: +state.fps.toFixed(1),
          emaMs: +emaMs.toFixed(2), p95Ms: +p95.toFixed(2), low1Fps: +state.low1Fps.toFixed(1),
          frames: total, jankFrames: jank, jankPct: total ? +(100 * jank / total).toFixed(2) : 0,
          changes: changes, target: target, cap: cap };
      }
    };
    if (opts.applyNow !== false) emit(level, 'init');
    return gov;
  }

  /* محوّل المحرك الحالي (G3D) — يستخدم الـAPI الموجود فقط، ويقلّل النداءات الغالية:
     setQuality يعيد بناء composer ويكتب legend_q، لذا يُنادى فقط عند تغيّر ql؛
     setRes ينادي setQuality داخليًا، لذا يُفضَّل ضبط G.rs مباشرة ثم setQuality مرة واحدة.
     G.noAuto=true يعطّل الـauto-drop القديم في g3d حتى لا يتصارع مع الحاكم.
     الظلال: لا نبدّل shadowMap.enabled أثناء اللعب (يكسر خامات مُجمّعة — تعليق g3d نفسه)؛
     إيقاف الظل في درجة potato يُطبَّق فقط لو المحرك لم يبدأ بعد أو opts.allowShadowToggle. */
  function applyToG3D(G, p, prev, opts) {
    opts = opts || {};
    var done = [];
    if (!G || !p) return done;
    G.noAuto = true;
    G.fx = p.fx > 0; done.push('fx:' + G.fx);
    if (G.rs !== p.rs) { G.rs = p.rs; done.push('rs:' + p.rs); }
    /* shadow size first: setQuality below reads G._shadowSize */
    var shadowChanged = !prev || prev.shadow !== p.shadow;
    if (shadowChanged) { G._shadowSize = p.shadow; done.push('shadow:' + p.shadow); }
    var qlChanged = !prev || prev.ql !== p.ql || opts.force;
    var rsChanged = !prev || prev.rs !== p.rs;
    if (G.ready && G.setQuality && (qlChanged || rsChanged || shadowChanged || opts.force)) {
      /* setQuality يقرأ G.rs؛ نحفظ اختيار المستخدم في legend_q من الكتابة المتكررة بإعادته */
      var userQ = lsGet('legend_q');
      try { G.setQuality(p.ql); done.push('quality:' + p.ql); } catch (e) { done.push('quality:err'); }
      if (userQ != null && lsGet('legend_q') !== userQ) lsSet('legend_q', userQ);
    }
    /* Every optional hook is isolated: one failing extra (crowd/fog/…)
       must not abort the rest of the profile or the game. */
    var opt = function (fn, tag) { try { fn(); done.push(tag); } catch (e) { done.push(tag + ':err'); } };
    if (G.setCrowdDensity) opt(function () { G.setCrowdDensity(p.crowd); }, 'crowd:' + p.crowd);
    else if (Array.isArray(G.crowdGroups) && G.crowdGroups[1])
      G.crowdGroups[1].visible = p.crowd > 0.45; /* المدرج العلوي أول ما يُخفى */
    if (G.setStadDetail) opt(function () { G.setStadDetail(p.level >= 2); }, 'detail:' + (p.level >= 2));
    else if (G.stadLod) opt(function () { G.stadLod(p.crowd > 0.4); }, 'stadLod:' + (p.crowd > 0.4));
    if (G.setFxOverdraw) opt(function () { G.setFxOverdraw(p.fx > 0.4); }, 'fxOver:' + (p.fx > 0.4));
    opt(function () {
      var scene = typeof G.scene === 'function' ? G.scene() : G.scene;
      if (scene && scene.fog) scene.fog.far = Math.max(scene.fog.near + 40, p.view);
    }, 'fogFar:' + p.view);
    opt(function () {
      var cam = typeof G.camObj === 'function' ? G.camObj() : G.cam;
      if (cam && cam.far !== p.view + 60) { cam.far = p.view + 60;
        if (cam.updateProjectionMatrix) cam.updateProjectionMatrix(); }
    }, 'camFar:' + (p.view + 60));
    if (opts.allowShadowToggle && G.setShadows) opt(function () { G.setShadows(p.shadow > 0); }, 'shadows:' + (p.shadow > 0));
    return done;
  }

  /* ================= تجنّب allocations: Pool + Scratch ================= */
  function createPool(factory, reset, max) {
    var free = [], made = 0, reused = 0, liveN = 0, capMax = max || 256;
    return {
      acquire: function () {
        var o = free.pop();
        if (o !== undefined) reused++; else { o = factory(); made++; }
        if (o && typeof o === 'object') o.__pl = 1; /* علم حياة: حماية double-release بلا Set */
        liveN++;
        return o;
      },
      release: function (o) {
        if (o == null) return false;
        if (typeof o === 'object') { if (!o.__pl) return false; o.__pl = 0; }
        liveN--;
        if (reset) reset(o);
        if (free.length < capMax) free.push(o);
        return true;
      },
      prewarm: function (n) { for (var i = 0; i < n && free.length < capMax; i++) { free.push(factory()); made++; } },
      stats: function () { return { made: made, reused: reused, free: free.length, live: liveN }; }
    };
  }
  /* كائنات خدش جاهزة لحلقة اللعب: const v=PERF.vec.acquire(); ... PERF.vec.release(v) */
  var vecPool = createPool(function () { return { x: 0, y: 0, z: 0 }; },
                           function (v) { v.x = v.y = v.z = 0; }, 512);
  var arrPool = createPool(function () { return []; }, function (a) { a.length = 0; }, 128);

  /* ================= جدولة مهام بلا jank =================
     مهام مؤجلة تُنفَّذ بميزانية زمنية لكل فريم/خمول؛ الأولوية الأعلى أولًا.
     الاستخدام: PERF.tasks.add(fn, 1); وفي الحلقة: PERF.tasks.run(3) // 3ms كحد أقصى */
  function createTaskQueue() {
    var q = [], seq = 0;
    return {
      add: function (fn, prio) { q.push({ fn: fn, prio: prio || 0, seq: seq++ }); return q.length; },
      size: function () { return q.length; },
      clear: function () { q.length = 0; },
      run: function (budgetMs) {
        if (!q.length) return 0;
        q.sort(function (a, b) { return b.prio - a.prio || a.seq - b.seq; });
        var t0 = nowMs(), n = 0;
        while (q.length) {
          var t = q.shift();
          try { t.fn(); } catch (e) {}
          n++;
          if (nowMs() - t0 >= (budgetMs || 4)) break; /* مهمة واحدة على الأقل دائمًا */
        }
        return n;
      },
      /* تقطيع حلقة كبيرة على فريمات: eachChunked(items, fn, 4, done) */
      eachChunked: function (items, fn, budgetMs, done) {
        var i = 0, errors = 0, self = this;
        (function step() {
          var t0 = nowMs();
          while (i < items.length) {
            try { fn(items[i], i); } catch (e) { errors++; } /* one bad item never kills the chunk/done */
            i++;
            if (nowMs() - t0 >= (budgetMs || 4)) break;
          }
          if (i < items.length) self.add(step, 0);
          else if (done) done(errors);
        })();
      }
    };
  }
  var tasks = createTaskQueue();
  var idle = (typeof root.requestIdleCallback === 'function')
    ? function (fn) { return root.requestIdleCallback(fn, { timeout: 2000 }); }
    : function (fn) { return setTimeout(function () { fn({ timeRemaining: function () { return 8; } }); }, 16); };

  /* ================= تحميل أصول ذكي =================
     أولويات + تزامن محدود حسب الجهاز/الشبكة + dedupe + إعادة محاولة واحدة +
     prefetch في الخمول فقط (ويُمنع مع saveData/2G). fetch قابل للحقن للاختبار. */
  function createLoader(opts) {
    opts = opts || {};
    var dev = opts.device || {};
    var fetchFn = opts.fetch || (typeof root.fetch === 'function' ? root.fetch.bind(root) : null);
    var conc = opts.concurrency || (dev.slowNet ? 2 : dev.score != null && dev.score < 40 ? 3 : 6);
    var timeoutMs = opts.timeoutMs != null ? opts.timeoutMs : 15000;
    var maxRetries = opts.retries != null ? opts.retries : 2;
    var cache = {}, queue = [], active = 0, seq = 0;
    var st = { loaded: 0, failed: 0, deduped: 0, skipped: 0, bytes: 0, retries: 0 };
    function pump() {
      queue.sort(function (a, b) { return b.prio - a.prio || a.seq - b.seq; });
      while (active < conc && queue.length) {
        var job = queue.shift(); active++;
        (function (job) {
          var attempt = function (tries) {
            /* A hung fetch must not hold a concurrency slot forever:
               abort at timeoutMs (when AbortController exists), then retry. */
            var ctl = (typeof root.AbortController === 'function') ? new root.AbortController() : null;
            var timer = setTimeout(function () { if (ctl) { try { ctl.abort(); } catch (e) {} } }, timeoutMs);
            var req;
            try { req = ctl ? fetchFn(job.url, { signal: ctl.signal }) : fetchFn(job.url); }
            catch (e) { req = Promise.reject(e); }
            Promise.resolve(req).then(function (r) {
              if (r && r.ok === false) throw new Error('HTTP ' + r.status);
              return r;
            }).then(function (r) {
              clearT(timer); active--; st.loaded++;
              if (r && r.headers && r.headers.get) st.bytes += +r.headers.get('content-length') || 0;
              job.resolve(r); pump();
            }).catch(function (e) {
              clearT(timer);
              if (tries < maxRetries) { st.retries++;
                setTimeout(function () { attempt(tries + 1); }, 400 * Math.pow(2, tries)); return; }
              active--; st.failed++; delete cache[job.url]; job.reject(e); pump();
            });
          };
          attempt(0);
        })(job);
      }
    }
    /* Deduped callers each get a clone: a Response body reads only once,
       so handing everyone the same Response breaks the second consumer. */
    function cloneOf(p) {
      return p.then(function (r) { return (r && typeof r.clone === 'function') ? r.clone() : r; });
    }
    var loader = {
      load: function (url, o) {
        o = o || {};
        if (cache[url]) { st.deduped++; return cloneOf(cache[url]); }
        if (!fetchFn) return Promise.reject(new Error('no fetch'));
        var p = new Promise(function (resolve, reject) {
          queue.push({ url: url, prio: o.priority || 0, seq: seq++, resolve: resolve, reject: reject });
        });
        cache[url] = p; pump();
        return cloneOf(p);
      },
      /* تحميل مسبق منخفض الأولوية في وقت الخمول؛ يُلغى على شبكة بطيئة/توفير بيانات */
      prefetch: function (urls) {
        if (dev.slowNet) { st.skipped += urls.length; return Promise.resolve(0); }
        return new Promise(function (resolve) {
          idle(function () {
            var ps = urls.map(function (u) {
              return loader.load(u, { priority: -1 }).catch(function () { return null; });
            });
            Promise.all(ps).then(function () { resolve(urls.length); });
          });
        });
      },
      /* تحميل كسول عند الاقتراب من الشاشة (صور/بطاقات) */
      lazy: function (el, url, cb) {
        /* Optional asset failure is reported as cb(null, err), never an
           unhandled rejection / silently dead card. */
        var deliver = function () {
          return loader.load(url).then(function (r) { cb(r); },
                                        function (e) { cb(null, e); });
        };
        if (typeof root.IntersectionObserver !== 'function' || !el) return deliver();
        var io = new root.IntersectionObserver(function (en) {
          if (en[0].isIntersecting) { io.disconnect(); deliver(); }
        }, { rootMargin: '200px' });
        io.observe(el);
        return io;
      },
      stats: function () {
        return { loaded: st.loaded, failed: st.failed, deduped: st.deduped,
                 skipped: st.skipped, bytes: st.bytes, retries: st.retries, active: active, queued: queue.length,
                 concurrency: conc };
      }
    };
    return loader;
  }

  /* ================= قياسات قابلة للتكرار ================= */
  function bench(fn, opts) {
    opts = opts || {};
    var iters = opts.iterations || 200, warm = opts.warmup != null ? opts.warmup : 20;
    var i; for (i = 0; i < warm; i++) fn(i);
    var ts = new Float64Array(iters);
    for (i = 0; i < iters; i++) { var t0 = nowMs(); fn(i); ts[i] = nowMs() - t0; }
    var arr = Array.prototype.slice.call(ts).sort(function (a, b) { return a - b; });
    var sum = 0; for (i = 0; i < iters; i++) sum += arr[i];
    return { medianMs: +arr[iters >> 1].toFixed(4), meanMs: +(sum / iters).toFixed(4),
             p95Ms: +arr[Math.min(iters - 1, Math.floor(iters * 0.95))].toFixed(4), iterations: iters };
  }
  /* محاكاة حتمية قبل/بعد: زمن فريم = baseMs × COST[level] (+ضجيج ببذرة ثابتة).
     تقارن تثبيت أعلى درجة (سلوك اليوم على جهاز ضعيف) ضد الحاكم. */
  function simulate(opts) {
    opts = opts || {};
    var seconds = opts.seconds || 60, baseMs = opts.baseMs || 26, seed = opts.seed || 12345;
    var rnd = function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    function run(useGov) {
      seed = opts.seed || 12345;
      var gov = useGov ? createGovernor({ start: opts.startLevel != null ? opts.startLevel : 5,
        cap: opts.cap != null ? opts.cap : 5, targetFps: opts.targetFps || 60,
        persist: false, applyNow: false }) : null;
      var t = 0, frames = 0, jank = 0, below30 = 0, sumFps = 0;
      while (t < seconds * 1000) {
        var lvl = gov ? gov.level() : 5;
        var dt = Math.max(4, baseMs * COST[lvl] * (0.9 + rnd() * 0.35));
        dt = Math.min(dt, 100);
        if (gov) gov.tick(dt);
        t += dt; frames++; sumFps += 1000 / Math.max(dt, 16.7);
        if (dt > 50) jank++;
        if (dt > 33.4) below30++;
      }
      return { avgFps: +(sumFps / frames).toFixed(1), frames: frames, jankFrames: jank,
               below30Pct: +(100 * below30 / frames).toFixed(1),
               endLevel: gov ? gov.level() : 5, changes: gov ? gov.stats().changes : 0 };
    }
    return { fixedUltra: run(false), governed: run(true), baseMs: baseMs, seconds: seconds };
  }

  /* محاكاة تحميل حتمية: تسلسلي (قبل) ضد متوازي (بعد) ضد كاش دافئ.
     sizes بالبايت، bwBps عرض النطاق، rttMs لكل طلب، concurrency حد التزامن. */
  function simulateLoad(opts) {
    opts = opts || {};
    var sizes = opts.sizes || [86514, 2640920, 211135, 215203];
    var bw = opts.bwBps || 1.5e6, rtt = (opts.rttMs != null ? opts.rttMs : 300) / 1000;
    var conc = Math.max(1, opts.concurrency || sizes.length);
    var seq = sizes.reduce(function (a, f) { return a + f / bw + rtt; }, 0);
    var lanes = new Array(conc).fill(0);
    sizes.slice().sort(function (a, b) { return b - a; }).forEach(function (f) {
      var i = lanes.indexOf(Math.min.apply(null, lanes));
      lanes[i] += f / bw + rtt;
    });
    var par = Math.max.apply(null, lanes);
    return { sequentialS: +seq.toFixed(2), parallelS: +par.toFixed(2),
             cachedS: 0.05, totalMB: +(sizes.reduce(function (a, f) { return a + f; }, 0) / 1048576).toFixed(2),
             speedup: +(seq / par).toFixed(2) };
  }
  /* نموذج كلفة تقريبي لكل درجة على شاشة معيّنة: بكسلات + مثلثات جمهور +
     بكسلات خريطة ظل. للمقارنة قبل/بعد فقط، لا يدّعي FPS جهاز بعينه. */
  function costModel(level, opts) {
    opts = opts || {};
    var p = LADDER[clamp(level | 0, 0, 5)];
    var w = opts.width || 412, h = opts.height || 915, dpr = opts.dpr || 2.6;
    var dprCap = [1.25, 1.5, 2][p.ql], totalCap = [1.15, 1.8, 2.2][p.ql];
    var pr = Math.min(totalCap, p.rs * Math.min(dpr, dprCap) * (p.ql === 0 ? 0.85 : 1));
    var crowdFull = 4760, trisPer = 80; /* body+shoulders+head after head trim */
    return { level: p.level, name: p.name, renderScale: +pr.toFixed(3),
      pixels: Math.round(w * h * pr * pr),
      crowdInstances: Math.round(crowdFull * Math.max(0.12, p.crowd)),
      crowdTris: Math.round(crowdFull * Math.max(0.12, p.crowd) * trisPer),
      shadowPx: p.shadow * p.shadow, bloom: p.bloom, cost: COST[p.level] };
  }

  /* ================= تشغيل جاهز (rAF خاص) ================= */
  var running = null;
  function start(opts) {
    opts = opts || {};
    if (running) return running;
    var dev = opts.device || probeDevice(opts);
    /* A weak device's 30fps target must win over a caller's blanket 60:
       chasing 60 there just pins quality at the floor / oscillates.
       opts.forceTarget:true is the explicit escape hatch. */
    var targetFps = opts.targetFps || dev.targetFps || 60;
    if (!opts.forceTarget && dev.targetFps) targetFps = Math.min(targetFps, dev.targetFps);
    var gov = createGovernor({ device: dev, targetFps: targetFps,
      cap: opts.cap, floor: opts.floor, start: opts.start,
      apply: opts.apply || function (p, prev) { applyToG3D(root.G3D, p, prev, opts); },
      onChange: opts.onChange });
    var loader = createLoader({ device: dev });
    var last = 0, raf = 0, on = true, engineWasReady = false;
    var onVis = function () {
      if (root.document && root.document.hidden) gov.pause(true);
      else { gov.pause(false); last = 0; }
    };
    if (root.document && root.document.addEventListener)
      root.document.addEventListener('visibilitychange', onVis);
    function loop(ts) {
      if (!on) return;
      /* perf.js runs before the lazy g3d module, which may load minutes
         later: watch readiness in-loop (the old 500ms poll gave up after
         60s) and re-apply the profile the moment the engine is ready.
         Governor ticks ONLY while the engine renders — menu frames at
         60fps say nothing about match load and must not probe quality up. */
      var ready = !!(root.G3D && root.G3D.ready);
      if (ready && !engineWasReady) gov.applyNow();
      engineWasReady = ready;
      var measure = opts.alwaysTick || ready ||
        (typeof opts.measureWhen === 'function' && opts.measureWhen());
      if (last && measure) gov.tick(ts - last);
      last = ts;
      tasks.run(3); /* مهام مؤجلة بميزانية 3ms/فريم */
      raf = root.requestAnimationFrame(loop);
    }
    if (root.requestAnimationFrame) raf = root.requestAnimationFrame(loop);
    running = { governor: gov, device: dev, loader: loader, targetFps: targetFps,
      stop: function () { on = false;
        if (root.document && root.document.removeEventListener)
          root.document.removeEventListener('visibilitychange', onVis);
        if (root.cancelAnimationFrame) root.cancelAnimationFrame(raf); running = null; } };
    return running;
  }

  var PERF = { LADDER: LADDER, COST: COST, detectDevice: detectDevice, probeDevice: probeDevice,
    current: function () { return running ? running.governor.profile() : null; },
    simulateLoad: simulateLoad, costModel: costModel,
    createGovernor: createGovernor, applyToG3D: applyToG3D, createPool: createPool,
    vec: vecPool, arr: arrPool, createTaskQueue: createTaskQueue, tasks: tasks, idle: idle,
    createLoader: createLoader, bench: bench, simulate: simulate, start: start, version: 'v21' };
  root.PERF = PERF;
  if (typeof module !== 'undefined' && module.exports) module.exports = PERF;
})(typeof window !== 'undefined' ? window : globalThis);
