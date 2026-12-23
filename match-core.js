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
    var reach = 24 + str * 0.14 - clamp((height - 8) * 0.55, 0, 13) - (o.chip ? 5 : 0);
    reach = clamp(reach, 15, 40);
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

  return {
    KITS: KITS, normName: normName, kitInfoFor: kitInfoFor, withKit: withKit,
    clubOptions: clubOptions, resolveMatchTeams: resolveMatchTeams,
    segPointDist: segPointDist, gkIntercept: gkIntercept, gkResolve: gkResolve,
    MOMENT_MS: MOMENT_MS, momentDeadlineMs: momentDeadlineMs,
    createOnceDeadline: createOnceDeadline,
    keeperSwayX: keeperSwayX, keeperDiveX: keeperDiveX,
    fallClipFor: fallClipFor
  };
});
