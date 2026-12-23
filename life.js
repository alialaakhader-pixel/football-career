/* ============ «حياتي» — LIFE SYSTEM (Phase A skeleton) ============
   كن أسطورة / Be a Legend.
   This is the structure only: the activity list, the weekly missions, the social feed
   and the stat effects. No UI is attached to it yet, and nothing loads it from the game,
   so it cannot change what he sees until Phase D puts the «حياتي» section in front of it.
   Everything is additive and guarded: an old career save without these keys gets the
   defaults and never throws. */
(function () {
  'use strict';
  var KEY = 'legend_life_v1';

  /* the seven life stats, 0..100 */
  var STATS = {
    fitness: { name: 'اللياقة', up: 'خضراء' },
    sharpness: { name: 'الحدة', up: 'خضراء' },
    fatigue: { name: 'الإرهاق', up: 'حمراء' },
    morale: { name: 'المعنويات', up: 'خضراء' },
    popularity: { name: 'الشعبية', up: 'خضراء' },
    fanRel: { name: 'علاقة الجماهير', up: 'خضراء' },
    mediaRel: { name: 'السمعة الإعلامية', up: 'خضراء' }
  };

  /* categories: public / personal / pro */
  var ACTIVITIES = [
    /* --- جماهيري وإعلامي --- */
    { id: 'photoFans', name: 'صور مع الجمهور', cat: 'public', icon: '📸', hours: 1, money: 0, xp: 20,
      eff: { fanRel: 6, popularity: 3, morale: 2, fatigue: 4 } },
    { id: 'fanEvent', name: 'فعالية جماهيرية', cat: 'public', icon: '🎪', hours: 3, money: 0, xp: 45,
      eff: { fanRel: 10, popularity: 6, mediaRel: 2, morale: 3, fatigue: 10 } },
    { id: 'livestream', name: 'بث مباشر', cat: 'public', icon: '🎥', hours: 2, money: 0, xp: 35,
      eff: { popularity: 7, mediaRel: 4, fatigue: 6, sharpness: -2 }, risk: 'trolls' },
    { id: 'replyFans', name: 'الرد على التعليقات', cat: 'public', icon: '💬', hours: 1, money: 0, xp: 15,
      eff: { fanRel: 4, popularity: 2, mediaRel: 2 } },
    { id: 'charity', name: 'عمل خيري', cat: 'public', icon: '🤝', hours: 4, money: 1500, xp: 70,
      eff: { mediaRel: 8, fanRel: 7, popularity: 5, fatigue: 8 } },
    /* --- شخصي --- */
    { id: 'restHome', name: 'راحة في البيت', cat: 'personal', icon: '🛋️', hours: 4, money: 0, xp: 10,
      eff: { fatigue: -18, fitness: 4, morale: 3 } },
    { id: 'sleepEarly', name: 'نوم مبكر', cat: 'personal', icon: '🌙', hours: 8, money: 0, xp: 15,
      eff: { fatigue: -28, sharpness: 4, fitness: 2 } },
    { id: 'friendsOut', name: 'خروج مع الأصدقاء', cat: 'personal', icon: '🍽️', hours: 4, money: 400, xp: 25,
      eff: { morale: 10, fatigue: 6, sharpness: -4 }, risk: 'latenight' },
    { id: 'shopping', name: 'تسوق', cat: 'personal', icon: '🛍️', hours: 3, money: 1200, xp: 20,
      eff: { morale: 6, popularity: 3, fatigue: 3 } },
    { id: 'restaurant', name: 'مطعم أو مقهى', cat: 'personal', icon: '☕', hours: 2, money: 300, xp: 10,
      eff: { morale: 5, fitness: -3, fatigue: 2 } },
    { id: 'family', name: 'وقت مع العائلة', cat: 'personal', icon: '🏠', hours: 3, money: 0, xp: 25,
      eff: { morale: 8, mediaRel: 2, fatigue: -4 } },
    { id: 'physio', name: 'علاج طبيعي / مساج', cat: 'personal', icon: '💆', hours: 2, money: 800, xp: 15,
      eff: { fatigue: -14, fitness: 6, sharpness: 2 } },
    /* --- احترافي --- */
    { id: 'extraPress', name: 'مؤتمر صحفي إضافي', cat: 'pro', icon: '🎙️', hours: 2, money: 0, xp: 40,
      eff: { mediaRel: 6, popularity: 4, sharpness: -3, fatigue: 5 }, risk: 'trickyQuestion' },
    { id: 'agentTalk', name: 'جلسة مع الوكيل', cat: 'pro', icon: '💼', hours: 2, money: 0, xp: 30,
      eff: { mediaRel: 3, popularity: 2, fatigue: 2 }, special: 'market' },
    { id: 'watchMatches', name: 'مشاهدة مباريات', cat: 'pro', icon: '📺', hours: 2, money: 0, xp: 25,
      eff: { sharpness: 5, fatigue: 2 }, special: 'tactics' },
    { id: 'studyOpponents', name: 'دراسة المنافس', cat: 'pro', icon: '📋', hours: 2, money: 0, xp: 30,
      eff: { sharpness: 8, fatigue: 3 }, special: 'nextMatchAwareness' },
    { id: 'extraTraining', name: 'تدريب إضافي', cat: 'pro', icon: '⚽', hours: 2, money: 0, xp: 35,
      eff: { fitness: 6, sharpness: 6, fatigue: 12 }, risk: 'overload' }
  ];

  /* one set of weekly missions, drawn from a pool so the week feels different */
  var MISSION_POOL = [
    { id: 'photos5', text: 'التقط صور مع 5 جماهير هذا الأسبوع', need: { act: 'photoFans', times: 5 }, reward: { xp: 120, fanRel: 6, popularity: 4 } },
    { id: 'posts3', text: 'انشر 3 منشورات إيجابية', need: { post: 'positive', times: 3 }, reward: { xp: 100, popularity: 5, mediaRel: 3 } },
    { id: 'rest2', text: 'اقضِ يومين راحة كاملين', need: { act: 'sleepEarly', times: 2 }, reward: { xp: 90, fatigue: -12, sharpness: 4 } },
    { id: 'fanEvent1', text: 'احضر فعالية جماهيرية', need: { act: 'fanEvent', times: 1 }, reward: { xp: 110, fanRel: 8, morale: 4 } },
    { id: 'coachTalk', text: 'حسّن علاقتك بالمدرب بحديث خاص', need: { act: 'agentTalk', times: 1 }, reward: { xp: 80, morale: 5 } },
    { id: 'physio2', text: 'جلسة علاج طبيعي مرتين', need: { act: 'physio', times: 2 }, reward: { xp: 70, fitness: 5, fatigue: -8 } },
    { id: 'mediaWeek', text: 'ظهور إعلامي واحد على الأقل', need: { act: 'extraPress', times: 1 }, reward: { xp: 95, mediaRel: 6 } }
  ];

  /* the social feed: what a post can be, and how the world answers it */
  var POST_TYPES = [
    { id: 'positive', name: 'منشور إيجابي', icon: '🙌', tone: 'positive', eff: { popularity: 4, fanRel: 3, mediaRel: 2 } },
    { id: 'training', name: 'صورة من التدريب', icon: '⚽', tone: 'positive', eff: { popularity: 3, fanRel: 2, sharpness: 1 } },
    { id: 'humble', name: 'رسالة تواضع', icon: '🤍', tone: 'positive', eff: { fanRel: 5, mediaRel: 3, morale: 2 } },
    { id: 'hype', name: 'كلام واثق', icon: '🔥', tone: 'bold', eff: { popularity: 6, mediaRel: -2 }, risk: 'backlash' },
    { id: 'rant', name: 'انتقاد الحكم أو النادي', icon: '😤', tone: 'negative', eff: { popularity: 2, mediaRel: -7, fanRel: -3 }, risk: 'crisis' },
    { id: 'ad', name: 'إعلان رعاية', icon: '💰', tone: 'commercial', eff: { money: 5000, mediaRel: -2, fanRel: -1 } }
  ];

  var REACTIONS = {
    positive: ['❤️', '🔥', '👏', '💙', '🐐'],
    bold: ['🔥', '😮', '💪', '👀'],
    negative: ['😡', '👎', '🤨'],
    commercial: ['💰', '😐', '👀']
  };

  function clamp(n, lo, hi) { n = +n; if (!isFinite(n)) n = 0; return Math.max(lo, Math.min(hi, n)); }

  var state = {
    v: 1,
    day: 1, week: 1, hoursLeft: 10, postsToday: 0, lastAdWeek: -1, missionsWeek: 0, doneToday: {},
    money: 25000,
    xp: 0,
    stats: { fitness: 78, sharpness: 70, fatigue: 20, morale: 68, popularity: 12, fanRel: 45, mediaRel: 50 },
    log: [],
    missions: [],
    posts: [],
    followers: 1200
  };
  (function load() {
    var raw = null; try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (!raw) return;
    var s = null; try { s = JSON.parse(raw); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') return;
    Object.keys(state.stats).forEach(function (k) {
      if (s.stats && s.stats[k] != null) state.stats[k] = clamp(s.stats[k], 0, 100);
    });
    state.day = clamp(s.day || 1, 1, 9999);
    state.week = clamp(s.week || 1, 1, 999);
    state.hoursLeft = clamp(s.hoursLeft != null ? s.hoursLeft : 10, 0, 24);
    state.postsToday = clamp(s.postsToday || 0, 0, 99);
    state.lastAdWeek = clamp(s.lastAdWeek != null ? s.lastAdWeek : -1, -1, 999);
    state.missionsWeek = clamp(s.missionsWeek || 0, 0, 999);
    /* v11: a corrupt/imported save ("money":"abc") made money/xp/followers NaN,
       which then poisoned every check (a.money > NaN is false = free activities)
       and every later save. Finite-or-default, like the stats above. */
    var num = function (v, d) { v = +v; return isFinite(v) ? Math.max(0, v) : d; };
    state.money = num(s.money, 25000);
    state.xp = num(s.xp, 0);
    state.followers = num(s.followers, 1200);
    state.doneToday = (s.doneToday && typeof s.doneToday === 'object' && !Array.isArray(s.doneToday))
      ? Object.fromEntries(Object.entries(s.doneToday).filter(function (e) { return findAct(e[0]); })
          .map(function (e) { return [e[0], Math.max(0, Math.min(9, Math.floor(+e[1]) || 0))]; })) : {};
    state.log = Array.isArray(s.log) ? s.log.filter(function (x) { return x && typeof x === 'object'; }).slice(-40) : [];
    state.posts = Array.isArray(s.posts) ? s.posts.filter(function (x) { return x && typeof x === 'object'; }).slice(-30) : [];
    /* v11: missions were trusted blindly — one entry without need/reward crashed
       missionTick/claim and the missions tab. Keep only well-formed entries and
       normalise done/ready so progress can never be NaN. */
    state.missions = (Array.isArray(s.missions) ? s.missions : []).filter(function (m) {
      return m && typeof m === 'object' && m.need && typeof m.need === 'object' &&
        m.reward && typeof m.reward === 'object' && typeof m.text === 'string';
    }).map(function (m) {
      var times = Math.max(1, Math.floor(+m.need.times) || 1);
      m.need.times = times;
      m.done = Math.max(0, Math.min(times, Math.floor(+m.done) || 0));
      m.claimed = !!m.claimed;
      m.ready = !m.claimed && m.done >= times;
      return m;
    });
  })();

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  /* v13: جسر المسيرة — معنويات/علاقة جماهير «حياتي» تنعكس على S بدل جزيرة منفصلة */
  function syncCareer(eff) {
    try {
      if (typeof S === 'undefined' || !S || typeof S !== 'object') return;
      var n = function (v, d) { v = +v; return isFinite(v) ? v : d; };
      if (eff.morale) S.morale = clamp(n(S.morale, 50) + eff.morale, 0, 100);
      if (eff.fanRel) S.fanTrust = clamp(n(S.fanTrust, 50) + eff.fanRel, 0, 100);
      if (eff.popularity) S.fame = Math.max(0, n(S.fame, 0) + Math.round(eff.popularity / 2));
      if (typeof globalThis.save === 'function') globalThis.save(); /* v13: save المحلية كانت تحجب حفظ المسيرة */
    } catch (e) {}
  }
  function apply(eff) {
    if (!eff) return;
    syncCareer(eff);
    Object.keys(eff).forEach(function (k) {
      if (k === 'money') { state.money = Math.max(0, state.money + eff[k]); return; }
      if (state.stats[k] == null) return;
      state.stats[k] = clamp(state.stats[k] + eff[k], 0, 100);
    });
  }

  function findAct(id) { for (var i = 0; i < ACTIVITIES.length; i++) if (ACTIVITIES[i].id === id) return ACTIVITIES[i]; return null; }

  /* do an activity: spends hours and money, applies the effects, counts toward missions */
  function act(id) {
    var a = findAct(id);
    if (!a) return { ok: false, why: 'unknown' };
    if (a.hours > state.hoursLeft) return { ok: false, why: 'noHours' };
    if (state.stats.fatigue >= 90 && a.eff.fatigue > 0) return { ok: false, why: 'exhausted' };
    if (a.money > state.money) return { ok: false, why: 'noMoney' };
    /* v13: نفس النشاط كان يتكرر 10 مرات في اليوم (صور مع الجمهور ×10) */
    if ((state.doneToday[id] || 0) >= 2) return { ok: false, why: 'repeat' };
    state.doneToday[id] = (state.doneToday[id] || 0) + 1;
    state.hoursLeft -= a.hours;
    state.money -= a.money;
    apply(a.eff);
    state.xp += a.xp || 0;
    state.log.push({ d: state.day, id: id });
    if (state.log.length > 40) state.log = state.log.slice(-40); /* v11: was trimmed only on load — a long session bloated the save */
    missionTick('act', id);
    save();
    return { ok: true, activity: a, stats: state.stats };
  }

  /* a post to the in-game feed: the tone decides how the world answers */
  function post(typeId, text) {
    var t = null;
    for (var i = 0; i < POST_TYPES.length; i++) if (POST_TYPES[i].id === typeId) t = POST_TYPES[i];
    if (!t) return { ok: false, why: 'unknown' };
    if (state.postsToday >= 2) return { ok: false, why: 'postLimit' };
    if (t.id === 'ad' && state.lastAdWeek === state.week) return { ok: false, why: 'adLimit' };
    state.postsToday++;
    if (t.id === 'ad') state.lastAdWeek = state.week;
    var reach = Math.round(state.followers * (0.15 + state.stats.popularity / 200));
    var pool = REACTIONS[t.tone] || REACTIONS.positive;
    var replies = [];
    for (var k = 0; k < 3; k++) replies.push({ who: k === 0 ? 'صحفي' : k === 1 ? 'جمهور' : 'متابع', emoji: pool[k % pool.length] });
    apply(t.eff);
    state.followers += Math.round(reach * 0.05);
    state.posts.push({ type: t.id, text: String(text || '').slice(0, 140), reach: reach, replies: replies, week: state.week });
    if (state.posts.length > 30) state.posts = state.posts.slice(-30); /* v11: same unbounded growth as log */
    missionTick('post', t.tone);
    save();
    return { ok: true, reach: reach, replies: replies, stats: state.stats };
  }

  function rollMissions() {
    if (state.missions.length && state.missionsWeek === state.week) return state.missions;
    state.missionsWeek = state.week;
    var pool = MISSION_POOL.slice();
    var picked = [];
    for (var i = 0; i < 4 && pool.length; i++) {
      var idx = Math.floor(Math.random() * pool.length);
      var m = pool.splice(idx, 1)[0];
      picked.push({ id: m.id, text: m.text, need: m.need, reward: m.reward, done: 0, claimed: false });
    }
    state.missions = picked; save(); return picked;
  }

  function missionTick(kind, value) {
    (state.missions || []).forEach(function (m) {
      if (!m || !m.need || m.claimed) return; /* v11: state() hands out the live object; never trust its shape here */
      if (m.need.act && kind === 'act' && m.need.act === value) m.done = Math.min(m.need.times, m.done + 1);
      if (m.need.post && kind === 'post' && m.need.post === value) m.done = Math.min(m.need.times, m.done + 1);
      if (m.done >= (m.need.times || 1)) m.ready = true;
    });
  }

  function claim(mid) {
    var m = (state.missions || []).filter(function (x) { return x.id === mid; })[0];
    if (!m || m.claimed || !m.ready) return { ok: false };
    m.claimed = true; apply(m.reward); state.xp += m.reward.xp || 0; save();
    return { ok: true, reward: m.reward };
  }

  /* next day: hours reset, fatigue drifts with what the week looked like */
  function nextDay() {
    var w0 = state.week;
    state.day++; if (state.day % 7 === 1) state.week++;
    /* v13: ساعات اليوم الفاضية استشفاء — النوم المبكر لم يكن يكافأ */
    state.stats.fatigue = clamp(state.stats.fatigue - 6 - Math.min(10, state.hoursLeft), 0, 100);
    state.hoursLeft = 10; state.postsToday = 0; state.doneToday = {};
    if (state.week !== w0) rollMissions();
    save(); return state;
  }

  window.LIFE = {
    STATS: STATS, ACTIVITIES: ACTIVITIES, MISSION_POOL: MISSION_POOL, POST_TYPES: POST_TYPES,
    state: function () { return state; },
    act: act, post: post, claim: claim, rollMissions: rollMissions, nextDay: nextDay,
    /* v11: reset only deleted the key — the in-memory state survived and the
       next act/post/save() wrote the "reset" career straight back. */
    reset: function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      state.day = 1; state.week = 1; state.hoursLeft = 10; state.postsToday = 0;
      state.lastAdWeek = -1; state.missionsWeek = 0; state.doneToday = {}; state.money = 25000; state.xp = 0;
      state.followers = 1200; state.log = []; state.missions = []; state.posts = [];
      state.stats = { fitness: 78, sharpness: 70, fatigue: 20, morale: 68, popularity: 12, fanRel: 45, mediaRel: 50 };
    }
  };
})();
