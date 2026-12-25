/* match-core.js — pure match logic (v15): club kit identity, team-selection
   resolution, keeper swept-intercept saves, moments watchdog, fall clips.
   UMD so node tests require() the exact code the game runs.
   Loaded right after crests.js, before ui2/ui3/g3d. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MatchCore = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---- kit identity -----------------------------------------------------
     pat: 0 plain, 1 vertical stripes, 2 horizontal stripes, 3 sash,
          4 halves, 5 two chest stripes (Zamalek), 6 single chest band.
     Before v15 ui3 coloured every club by a name hash: Ahly came out pink
     (hsl 311) and Zamalek blue, and the 3D pattern was guessed from the
     shirt colour, so the kit on the pitch never matched the chosen team. */
  var KITS = {
    'الأهلي':        { pri: '#c8102e', sec: '#ffffff', pat: 0, shorts: '#ffffff' },
    'الزمالك':       { pri: '#f7f7f7', sec: '#c8102e', pat: 5, shorts: '#f7f7f7' },
    'بيراميدز':      { pri: '#1b3a8f', sec: '#ffffff', pat: 0, shorts: '#1b3a8f' },
    'سيراميكا كليوباترا': { pri: '#8e1f2f', sec: '#141414', pat: 1, shorts: '#141414' },
    'المصري':        { pri: '#0a7a42', sec: '#ffffff', pat: 0, shorts: '#ffffff' },
    'سموحة':         { pri: '#1c5fb8', sec: '#ffffff', pat: 0, shorts: '#ffffff' },
    'الإسماعيلي':    { pri: '#f6c90e', sec: '#1c5fb8', pat: 0, shorts: '#1c5fb8' },
    'الاتحاد السكندري': { pri: '#0a7a42', sec: '#ffffff', pat: 1, shorts: '#ffffff' },
    'إنبي':          { pri: '#0b3d91', sec: '#f6c90e', pat: 0, shorts: '#0b3d91' },
    'طلائع الجيش':   { pri: '#c8102e', sec: '#141414', pat: 1, shorts: '#141414' },
    'غزل المحلة':    { pri: '#6ec6e8', sec: '#ffffff', pat: 0, shorts: '#ffffff' },
    'المقاولون العرب': { pri: '#f6c90e', sec: '#141414', pat: 1, shorts: '#141414' },
    'البنك الأهلي':  { pri: '#e67e22', sec: '#141414', pat: 0, shorts: '#141414' },
    'فاركو':         { pri: '#e67e22', sec: '#ffffff', pat: 0, shorts: '#ffffff' },
    'زد':            { pri: '#141414', sec: '#c8102e', pat: 6, shorts: '#141414' },
    'حرس الحدود':    { pri: '#c8102e', sec: '#ffffff', pat: 2, shorts: '#c8102e' },
    'أسوان':         { pri: '#1c5fb8', sec: '#f6c90e', pat: 0, shorts: '#ffffff' },
    'الشرقية':       { pri: '#0a7a42', sec: '#f6c90e', pat: 0, shorts: '#ffffff' },
    'الجونة':        { pri: '#f2c200', sec: '#1c5fb8', pat: 0, shorts: '#1c5fb8' },
    'مودرن سبورت':   { pri: '#141414', sec: '#f2c200', pat: 0, shorts: '#141414' },
    'وادي دجلة':     { pri: '#f6c90e', sec: '#141414', pat: 0, shorts: '#141414' },
    'بتروجيت':       { pri: '#1c5fb8', sec: '#e67e22', pat: 0, shorts: '#1c5fb8' },
    'ريال مدريد':    { pri: '#f7f7f7', sec: '#c9a227', pat: 0, shorts: '#f7f7f7' },
    'برشلونة':       { pri: '#a50044', sec: '#004d98', pat: 1, shorts: '#004d98' },
    'مانشستر سيتي':  { pri: '#6cabdd', sec: '#ffffff', pat: 0, shorts: '#ffffff' },
    'ليفربول':       { pri: '#c8102e', sec: '#ffffff', pat: 0, shorts: '#c8102e' },
    'بايرن ميونخ':   { pri: '#dc052d', sec: '#ffffff', pat: 0, shorts: '#dc052d' },
    'باريس سان جيرمان': { pri: '#004170', sec: '#ffffff', pat: 6, shorts: '#004170' },
    'إنتر ميلان':    { pri: '#0068a8', sec: '#141414', pat: 1, shorts: '#141414' },
    'أرسنال':        { pri: '#ef0107', sec: '#ffffff', pat: 6, shorts: '#ffffff' },
    'تشيلسي':        { pri: '#034694', sec: '#ffffff', pat: 0, shorts: '#034694' },
    'مانشستر يونايتد': { pri: '#da291c', sec: '#ffffff', pat: 0, shorts: '#ffffff' },
    'توتنهام':       { pri: '#f7f7f7', sec: '#132257', pat: 0, shorts: '#132257' },
    'يوفنتوس':       { pri: '#f7f7f7', sec: '#141414', pat: 1, shorts: '#141414' },
    'ميلان':         { pri: '#c8102e', sec: '#141414', pat: 1, shorts: '#ffffff' },
    'أتلتيكو مدريد': { pri: '#c8102e', sec: '#ffffff', pat: 1, shorts: '#1b3a8f' },
    'إشبيلية':       { pri: '#f7f7f7', sec: '#c8102e', pat: 0, shorts: '#f7f7f7' },
    'الهلال':        { pri: '#0b5ed7', sec: '#ffffff', pat: 0, shorts: '#ffffff' },
    'النصر':         { pri: '#f6c800', sec: '#0b3d91', pat: 0, shorts: '#0b3d91' },
    'الاتحاد':       { pri: '#f2c200', sec: '#141414', pat: 1, shorts: '#141414' },
    'الأهلي السعودي': { pri: '#0a7a42', sec: '#ffffff', pat: 0, shorts: '#ffffff' },
    'ريال بيتيس':    { pri: '#0a7a42', sec: '#ffffff', pat: 1, shorts: '#ffffff' },
    'نابولي':        { pri: '#12a0d7', sec: '#ffffff', pat: 0, shorts: '#ffffff' },
    'بوروسيا دورتموند': { pri: '#fde100', sec: '#141414', pat: 0, shorts: '#141414' }
  };
  function normName(n) {
    return String(n || '').trim().replace(/\s*(إف سي|اف سي|FC)$/i, '').replace(/\s+/g, ' ');
  }
  function hashHue(n) { var h = 7, t = String(n || ''); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973; return h; }
  function kitInfoFor(name, fallbackKit) {
    var k = KITS[normName(name)];
    if (k) return { pri: k.pri, sec: k.sec, pat: k.pat, shorts: k.shorts, known: true };
    if (fallbackKit && /^#/.test(fallbackKit)) {
      return { pri: fallbackKit, sec: '#ffffff', pat: 0, shorts: '#16203a', known: false };
    }
    /* unknown lower-league club: stable colour from the name (only fallback) */
    var hue = hashHue(name) % 360;
    return { pri: 'hsl(' + hue + ',55%,45%)', sec: '#ffffff', pat: 0, shorts: '#16203a', known: false };
  }
  function withKit(club) {
    if (!club) return club;
    var info = kitInfoFor(club.name, club.kit);
    return Object.assign({}, club, { kit: info.pri, kit2: info.sec, pat: info.pat, shorts: info.shorts });
  }

  /* ---- team selection ---------------------------------------------------
     Root bug: quickSetup indexed cs[+select.value] — the option value is
     the club *id*, but cs is in save order, so after any reorder/migration
     id != index and picking Zamalek fielded whoever sat at that index
     (Ahly vs a reserve-renamed duplicate, e.g. Sharqia). Resolve by id,
     dedupe duplicate names, and never allow the same club on both sides. */
  function clubOptions(clubs) {
    var seen = {}, out = [];
    (clubs || []).forEach(function (c) {
      if (!c || !c.name) return;
      var k = normName(c.name);
      if (seen[k]) return;
      seen[k] = 1;
      out.push(withKit(c));
    });
    return out;
  }
  function resolveMatchTeams(clubs, homeId, awayId) {
    var opts = clubOptions(clubs);
    if (!opts.length) return { home: null, away: null, options: opts, fixed: false };
    var byId = function (id) {
      for (var i = 0; i < opts.length; i++) if (String(opts[i].id) === String(id)) return opts[i];
      return null;
    };
    var home = byId(homeId) || opts[0];
    var away = byId(awayId);
    var fixed = false;
    if (!away || normName(away.name) === normName(home.name)) {
      var ix = opts.indexOf(home);
      away = opts[(ix + 1) % opts.length];
      if (normName(away.name) === normName(home.name)) away = opts.find(function (c) { return normName(c.name) !== normName(home.name); }) || away;
      fixed = true;
    }
    return { home: home, away: away, options: opts, fixed: fixed };
  }

  /* ---- keeper save ------------------------------------------------------
     Swept segment-vs-keeper test: a fast shot steps ~11-28u per frame, so
     the old point-radius check (20u) tunnelled past the keeper, and normal
     shots (<=285 u/s) were either auto-caught inside 20u or never touched
     him — no dive, no save. Reach grows with keeper strength and shrinks
     for high/chipped balls; save probability falls toward the corners. */
  function segPointDist(px, py, x, y, qx, qy) {
    var dx = x - px, dy = y - py, l2 = dx * dx + dy * dy || 1;
    var u = clamp(((qx - px) * dx + (qy - py) * dy) / l2, 0, 1);
    var cx = px + dx * u, cy = py + dy * u;
    return { d: Math.hypot(qx - cx, qy - cy), u: u, x: cx, y: cy };
  }
  function gkIntercept(o) {
    var gk = o.gk, speed = Math.hypot(o.vx || 0, o.vy || 0);
    var str = gk.str == null ? 70 : gk.str;
    var height = o.height || 0;
    /* reach is a dive, not the whole goal: 24+0.14*str gave a 70-str keeper 33.8u
       (~2.6 m) each side, so a shot 2 m wide was still 'savable' without moving.
       14+0.11*str = 21.7u at 70 str, and the corners now beat him. */
    var reach = 14 + str * 0.11 - clamp((height - 8) * 0.55, 0, 13) - (o.chip ? 5 : 0);
    reach = clamp(reach, 12, 28);
    var seg = segPointDist(o.px, o.py, o.x, o.y, gk.x, gk.y);
    /* trajectory must be heading at this goal and cross near the mouth */
    var toward = o.goalY === 0 ? (o.vy < -20) : (o.vy > 20);
    var eta = Math.abs((o.goalY - o.y) / (o.vy || 1));
    var crossX = o.x + (o.vx || 0) * eta;
    var onTarget = Math.abs(crossX - o.PW / 2) < o.GW / 2 + reach * 0.6;
    var corner = clamp(Math.abs(crossX - o.PW / 2) / (o.GW / 2), 0, 1.4);
    var hit = toward && onTarget && seg.d <= reach && speed > 150 && height < 26;
    var saveP = clamp(0.96 - (seg.d / reach) * 0.38 - corner * 0.22
      - clamp((speed - 430) / 2400, 0, 0.22) - clamp((height - 10) / 130, 0, 0.2)
      - (o.fin ? 0.1 : 0) - (o.chip ? 0.14 : 0) + (str - 70) * 0.003, 0.06, 0.96);
    return {
      hit: hit, dist: seg.d, reach: reach, corner: corner, speed: speed,
      saveP: saveP, crossX: crossX, onTarget: onTarget,
      diveDir: (seg.x >= gk.x ? 1 : -1),
      intercept: { x: seg.x, y: seg.y }
    };
  }
  function gkResolve(o, rand) {
    var r = gkIntercept(o);
    if (!r.hit) return Object.assign({ outcome: 'none' }, r);
    var roll = (typeof rand === 'function' ? rand() : Math.random());
    if (roll > r.saveP) return Object.assign({ outcome: 'goal' }, r);
    var catchP = clamp(0.62 - r.speed / 900 - r.corner * 0.25 - (o.height || 0) / 60, 0.05, 0.6);
    var roll2 = (typeof rand === 'function' ? rand() : Math.random());
    return Object.assign({ outcome: (!o.chip && roll2 < catchP) ? 'catch' : 'parry' }, r);
  }

  /* ---- moments mode -----------------------------------------------------
     Every mini-game gets a hard deadline and a once-only callback, so a
     moment can never hang the match (mShoot waited forever for a tap). */
  var MOMENT_MS = { shoot: 12000, dribble: 14000, pass: 9000, defend: 9000 };
  function momentDeadlineMs(kind) { return MOMENT_MS[kind] || 10000; }
  function createOnceDeadline(ms, cb, sched) {
    var setT = (sched && sched.setTimeout) || setTimeout;
    var clearT = (sched && sched.clearTimeout) || clearTimeout;
    var done = false;
    var id = setT(function () { finish(true); }, ms);
    function finish(timedOut, value) {
      if (done) return false;
      done = true;
      try { clearT(id); } catch (e) {}
      cb(value, !!timedOut);
      return true;
    }
    return {
      finish: function (value) { return finish(false, value); },
      get done() { return done; }
    };
  }
  /* moments keeper: sway before the shot, dive interpolation during it */
  function keeperSwayX(t, seed) { return 180 + Math.sin((seed || 0) + t * 1.9) * 58; }
  function keeperDiveX(fromX, toX, p) {
    var e = 1 - Math.pow(1 - clamp(p, 0, 1), 3);
    return fromX + (toX - fromX) * e;
  }

  /* ---- fall / slide / dive clip choice ----------------------------------
     Roll was disabled with `false &&` in g3d qAnim, so slides and falls
     played as standing runs. Priority: hit fall > keeper dive > slide. */
  function fallClipFor(p, has) {
    has = has || {};
    if (!p) return null;
    if (p.hit > 0) return has.RecieveHit ? 'RecieveHit' : (has.Roll ? 'Roll' : null);
    if (p.gk && p.gkDiveT > 0) {
      var dir = (p.sd != null ? p.sd : (p.fx >= 0 ? 1 : -1));
      var dive = dir >= 0 ? 'GkDiveR' : 'GkDiveL';
      if (has[dive]) return dive;
      return has.Roll ? 'Roll' : null;
    }
    if (p.lunge > 0 && p.slide) return has.Roll ? 'Roll' : null;
    if (p.sad > 0 && has.Defeat) return 'Defeat';
    return null;
  }


  /* ---- v16 match/truth fixes -------------------------------------------
     Pure helpers so node tests prove the exact logic the game runs. */

  /* Possession: independent rounding gave 51+50=101%, and the first
     sampled touch gave 100%-0%. Until enough samples exist the honest
     display is 50-50; afterwards the second side is 100-first. */
  function possessionPct(poss, minSamples) {
    var a = Math.max(0, (poss && poss[0]) || 0), b = Math.max(0, (poss && poss[1]) || 0);
    var total = a + b, min = minSamples == null ? 12 : minSamples;
    if (!(total >= min) || total <= 0) return [50, 50];
    /* v17: samples arrive every 260ms, so the old min-20 gate still showed
       100%-0% after ~5s of one team holding the ball. A symmetric prior
       (40 pseudo-samples a side) keeps early reads honest and a 92/8 cap
       means the display can never claim total possession. */
    var first = clamp(Math.round((a + 40) / (total + 80) * 100), 8, 92);
    return [first, 100 - first];
  }

  /* Clock: a leaked drill duration (9999) or NaN froze the display at 0'
     for the whole match. Real matches are 30s..30min; anything else is
     the 180s default. Minute is clamped and never runs backwards. */
  function sanitizeDur(dur, fallback) {
    var d = Number(dur);
    if (!isFinite(d) || d < 30 || d > 1800) return fallback == null ? 180 : fallback;
    return d;
  }
  function matchMinute(t, dur) {
    var d = sanitizeDur(dur);
    var tt = clamp(Number(t) || 0, 0, d);
    return Math.min(90, Math.floor(tt / d * 90));
  }
  function monotonicMinute(prev, t, dur) {
    return Math.max(clamp(Number(prev) || 0, 0, 90), matchMinute(t, dur));
  }

  /* Moments schedule: evenly spread, monotonic, inside 1..89. The HUD
     ticks between entries (index.html) so the clock never jumps 51->73
     in one frame. */
  function momentMinutes(count, starter) {
    var n = Math.max(1, Math.min(12, count | 0 || 1));
    var lo = starter ? 6 : 52, hi = starter ? 86 : 82, out = [];
    for (var i = 0; i < n; i++) {
      var v = n === 1 ? Math.round((lo + hi) / 2) : Math.round(lo + (hi - lo) * i / (n - 1));
      if (out.length && v <= out[out.length - 1]) v = out[out.length - 1] + 1;
      out.push(Math.min(89, v));
    }
    return out;
  }

  /* A through ball stays a through ball however long the button is held:
     hold-through used to become 'hlob' and was announced as a lob, often
     to a man behind the carrier. Only the lob button makes a lob. */
  function passKindFor(action, kind) {
    if (action === 'through') return 'thr';
    if (action === 'lob') return kind === 'hold' ? 'hlob' : 'lob';
    if (action === 'pass') return kind === 'hold' ? 'lob' : kind === 'double' ? 'short' : 'ground';
    return action;
  }
  function passLabel(mode, lob) {
    if (mode === 'thr') return '🎯 تمريرة بينية!';
    if (mode === 'cross') return '🎯 عرضية!';
    if (mode === 'hlob') return '🚀 لوب قوي!';
    if (mode === 'drv') return '🔥 تمريرة قوية!';
    if (mode === 'short') return '➜ تمريرة قصيرة';
    if (lob || mode === 'lob') return '🚀 لوب!';
    return '';
  }

  /* Drill actors parked off-pitch carry t=2; renderers must map any
     non-away team to the home kit instead of indexing teamKit[2]. */
  function teamIndex(t) { return t === 1 ? 1 : 0; }

  /* A save in a shooting drill is a failed attempt: zero points, never
     a reward. Only goals (and corner targets) score. */
  function drillOutcomePoints(outcome) {
    return { goal: 100, cornerGoal: 150, save: 0, intercept: 0, miss: 0, out: 0, timeout: 0 }[outcome] || 0;
  }

  /* EL6 screens live beyond both goals, above the stands — never as a
     centre-hung cube over the pitch that blocks the view and that the
     wide/replay cameras fly through. */
  function screenPlacement(L, Wd) {
    return [
      { x: L / 2, y: 20, z: -16, w: 12, h: 4.6, ry: 0 },
      { x: L / 2, y: 20, z: Wd + 16, w: 12, h: 4.6, ry: Math.PI }
    ];
  }
  function clampOutsideBox(pos, box, pad) {
    var p = pad == null ? 1.2 : pad;
    var inside = Math.abs(pos.x - box.x) < box.w / 2 + p &&
                 Math.abs(pos.y - box.y) < box.h / 2 + p &&
                 Math.abs(pos.z - box.z) < (box.d || 1) / 2 + p;
    if (!inside) return pos;
    /* push out along the shallowest axis (usually down/away) */
    var dx = (box.w / 2 + p) - Math.abs(pos.x - box.x);
    var dy = (box.h / 2 + p) - Math.abs(pos.y - box.y);
    var dz = ((box.d || 1) / 2 + p) - Math.abs(pos.z - box.z);
    if (dy <= dx && dy <= dz) pos.y = box.y - (box.h / 2 + p);
    else if (dz <= dx) pos.z = box.z + (pos.z >= box.z ? 1 : -1) * ((box.d || 1) / 2 + p);
    else pos.x = box.x + (pos.x >= box.x ? 1 : -1) * (box.w / 2 + p);
    return pos;
  }

  /* Stats sanity: completed passes can never exceed attempted passes,
     user goals can never exceed user shots, nothing negative/NaN. */
  function sanitizeStats(st) {
    st = st || {};
    ['g','a','sh','pa','pc','paAll','pcAll','tk','lost','touch','saves','savesOpp','fouls','cl','sk'].forEach(function (k) {
      var v = Number(st[k]); st[k] = isFinite(v) && v > 0 ? Math.floor(v) : 0;
    });
    if (st.pc > st.pa) st.pc = st.pa;
    if (st.pcAll > st.paAll) st.pcAll = st.paAll;
    if (st.sh > 0 && st.g > st.sh) st.g = st.sh;
    return st;
  }

  /* End-of-match gate: the callback fires exactly once; a second press
     while ending flushes immediately instead of being swallowed by an
     over=true guard (the "إنهاء doesn't work" trap). */
  function createEndGate(cb, delayMs, sched) {
    var setT = (sched && sched.setTimeout) || setTimeout;
    var clearT = (sched && sched.clearTimeout) || clearTimeout;
    var state = 'idle', id = null, result;
    function fire() {
      if (state === 'done') return false;
      state = 'done';
      if (id != null) { try { clearT(id); } catch (e) {} id = null; }
      cb(result);
      return true;
    }
    return {
      end: function (res) {
        if (state === 'done') return false;
        if (state === 'ending') return fire();
        state = 'ending'; result = res;
        id = setT(fire, delayMs == null ? 900 : delayMs);
        return true;
      },
      flush: fire,
      get state() { return state; }
    };
  }

  /* ---- v17 broadcast camera ---------------------------------------------
     Root defect: every default camera sat BEHIND the play on the pitch's
     long axis (cam z = focus z + 31, looking -z), so on a landscape screen
     the pitch ran vertically, the touchlines were cropped and the players
     were small; near the own goal the camera ended up behind the keeper.
     The broadcast/game/wide/side cameras are now side-on from the east
     touchline: pitch length runs horizontally, the attacking goal (-z)
     is screen-right, and the look point is clamped inside the pitch so
     the camera can never sit behind either keeper. Input is already
     camera-relative in index.html (camInput reads the camera direction),
     so the stick stays screen-true after the rotation.
     World axes: x = pitch width 0..L, z = pitch length 0..Wd (attack -z).
     mode: 0 TV, 1 behind (kept, clamped), 2 wide, 3 side close, 4 game. */
  function broadcastCam(o) {
    o = o || {};
    var L = o.L || 84.24, Wd = o.Wd || 130;
    var aspect = clamp(Number(o.aspect) || 1.6, 0.4, 2.6);
    var land = aspect >= 1.05;
    var fx = clamp(Number(o.fx) || L / 2, 6, L - 6);
    var fz = clamp(Number(o.fz) || Wd / 2, 4, Wd - 4);
    var mode = o.mode | 0;
    if (mode === 1) { /* behind the player, but never behind the keeper:
                         clamp z inside the pitch and lift near the goal */
      var bz = clamp(fz + (land ? 17 : 21), 10, Wd - 5);
      var lift = fz > Wd - 26 ? 5 : 0;
      return { pos: { x: clamp(fx, 10, L - 10), y: (land ? 10.5 : 13) + lift, z: bz },
               look: { x: fx, y: 1.2, z: clamp(fz - 7, 2, Wd - 2) },
               fov: land ? 48 : 54, side: false };
    }
    var spec = mode === 2 ? { d: 46, h: 27, fov: 44 }        /* wide */
             : mode === 3 ? { d: 21, h: 10.5, fov: 46 }      /* side close */
             : mode === 4 ? { d: 31, h: 18, fov: 44 }        /* game */
             :              { d: 27, h: 15.5, fov: 43 };     /* TV default */
    if (o.drill) { spec = { d: spec.d * 0.82, h: spec.h * 0.85, fov: spec.fov }; }
    if (!land) { /* portrait frame: pull back + widen so the length fits */
      spec = { d: spec.d * 1.45, h: spec.h * 1.35, fov: Math.min(58, spec.fov + 10) };
    }
    /* look point: inside the pitch, biased to centre-x so far-touchline
       play is not tiny, z clamped away from both goal lines */
    var lookX = clamp(L / 2 + (fx - L / 2) * 0.55, 14, L - 14);
    var lookZ = clamp(fz, 15, Wd - 15);
    return { pos: { x: L / 2 + spec.d, y: spec.h, z: lookZ },
             look: { x: lookX, y: 1.1, z: lookZ },
             fov: spec.fov, side: true };
  }
  /* Ball readability: real radius read as a few white pixels at broadcast
     distance. Visual radius + ground ring are presentation-only. */
  function ballVisual() { return { radiusMul: 1.65, ringR: 0.85, ringOpacity: 0.9 }; }
  /* Corner targets for shooting drills: four, tight to the posts/bar.
     The old two targets sat 23u from centre with a 22u bonus radius, so
     EVERY goal counted as a corner goal. Bonus radius is now 10u. */
  function cornerTargets(GX0, GX1) {
    return [
      { id: 't1', k: 'tgt', x: GX0 + 6, y: 2, h: 0.55, r: 7, c: '#ffd23a' },
      { id: 't2', k: 'tgt', x: GX1 - 6, y: 2, h: 0.55, r: 7, c: '#ffd23a' },
      { id: 't3', k: 'tgt', x: GX0 + 6, y: 2, h: 2.75, r: 7, c: '#ffd23a' },
      { id: 't4', k: 'tgt', x: GX1 - 6, y: 2, h: 2.75, r: 7, c: '#ffd23a' }
    ];
  }
  function drillGoalPoints(ballX, ballH, GX0, GX1) {
    var nearPost = Math.min(Math.abs(ballX - (GX0 + 6)), Math.abs(ballX - (GX1 - 6))) < 10;
    var top = (ballH || 0) > 14;
    if (nearPost && top) return { pts: 175, corner: true, label: 'هدف في الزاوية العلوية!' };
    if (nearPost) return { pts: 150, corner: true, label: 'هدف في الزاوية!' };
    return { pts: 100, corner: false, label: 'هدف' };
  }

  return {
    KITS: KITS, normName: normName, kitInfoFor: kitInfoFor, withKit: withKit,
    broadcastCam: broadcastCam, ballVisual: ballVisual,
    cornerTargets: cornerTargets, drillGoalPoints: drillGoalPoints,
    clubOptions: clubOptions, resolveMatchTeams: resolveMatchTeams,
    segPointDist: segPointDist, gkIntercept: gkIntercept, gkResolve: gkResolve,
    MOMENT_MS: MOMENT_MS, momentDeadlineMs: momentDeadlineMs,
    createOnceDeadline: createOnceDeadline,
    keeperSwayX: keeperSwayX, keeperDiveX: keeperDiveX,
    fallClipFor: fallClipFor,
    possessionPct: possessionPct, sanitizeDur: sanitizeDur,
    matchMinute: matchMinute, monotonicMinute: monotonicMinute,
    momentMinutes: momentMinutes, passKindFor: passKindFor, passLabel: passLabel,
    teamIndex: teamIndex, drillOutcomePoints: drillOutcomePoints,
    screenPlacement: screenPlacement, clampOutsideBox: clampOutsideBox,
    sanitizeStats: sanitizeStats, createEndGate: createEndGate
  };
});
