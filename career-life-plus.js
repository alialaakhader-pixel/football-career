/* EL6 Career Life Plus — حياة لاعب 2.0: روتين يومي محفوظ (el6_life_plus_v1).
   طبقة العمق: إصابات من الإجهاد، أهداف أسبوعية قابلة للمطالبة، أحداث صحفية بخيارات،
   عروض انتقال بانتهاء وتفاوض مضاد، التزام راعٍ أسبوعي، وانتظار تفاوض الوكيل.
   كل الحقول إضافية فوق الحفظ القديم؛ كل زر ينفّذ فعلاً حقيقياً محفوظاً.
   خطاف للمنسّق/الاختبار: window.EL6CareerLifePlus.{open,getState,doAct,sleep,
   answerEvent,claimGoal,counterOffer,acceptOffer,rejectOffer,negotiate,findSponsor} */
(() => {
  'use strict';
  const K = 'el6_life_plus_v1';
  const Q = s => document.querySelector(s);
  const C = (v, a, b) => Math.max(a, Math.min(b, v));
  const base = { day: 1, week: 1, energy: 82, sharp: 50, fitness: 85, morale: 70, hours: 16,
    money: 18000, points: 2, skills: { pace: 55, shoot: 55, pass: 55, dribble: 55, defend: 45, physical: 55 },
    done: [], log: [], plan: 'balanced', training: 0, fame: 10, followers: 1200, trust: 55,
    contract: 24, sponsor: null, offers: [], club: null, salary: 0, lastTransferWeek: -99,
    injuryDays: 0, goals: [], pendingEvent: null, lastEventDay: -99, eventDay: -99,
    sponsorMediaWeek: -99, lastNegotiateWeek: -99, goalsDone: 0 };
  let s;
  try {
    s = Object.assign({}, base, JSON.parse(localStorage.getItem(K) || '{}'));
    s.skills = Object.assign({}, base.skills, s.skills || {});
    s.done = Array.isArray(s.done) ? s.done.filter(x => typeof x === 'string') : [];
    s.log = Array.isArray(s.log) ? s.log.filter(x => typeof x === 'string').slice(0, 35) : [];
    /* v11: offers/goals/sponsor/pendingEvent were only shape-checked at the top
       level — a corrupt or shared save (salary:"x", goal without cur/reward,
       pendingEvent without a[]) turned money NaN, made goals claimable for free,
       or crashed render() on open. Normalise every field the code arithmeticises. */
    const num = (v, d) => { v = +v; return Number.isFinite(v) ? v : d; };
    s.offers = (Array.isArray(s.offers) ? s.offers : [])
      .filter(o => o && typeof o === 'object' && typeof o.club === 'string')
      .map(o => ({ club: o.club.slice(0, 60),
        clubId: o.clubId == null || !Number.isFinite(+o.clubId) ? null : +o.clubId,
        salary: Math.max(0, num(o.salary, 0)),
        bonus: Math.max(0, num(o.bonus, 0)),
        expiresWeek: o.expiresWeek == null ? null : Math.max(0, Math.floor(num(o.expiresWeek, 0))),
        countered: !!o.countered })).slice(-4);
    s.goals = (Array.isArray(s.goals) ? s.goals : [])
      .filter(g => g && typeof g === 'object' && g.id && typeof g.t === 'string')
      .map(g => { const target = Math.max(1, Math.floor(num(g.target, 1)));
        return { id: String(g.id), kind: String(g.kind || ''), t: g.t.slice(0, 120), target,
          cur: C(Math.floor(num(g.cur, 0)), 0, target), reward: Math.max(0, num(g.reward, 0)),
          claimed: !!g.claimed }; });
    s.sponsor = (s.sponsor && typeof s.sponsor === 'object' && typeof s.sponsor.name === 'string')
      ? { name: s.sponsor.name.slice(0, 60), pay: Math.max(0, num(s.sponsor.pay, 0)),
          weeks: Math.max(1, Math.floor(num(s.sponsor.weeks, 8))) } : null; /* v13: الراعي كان عقدًا أبديًا لا ينتهي ولا يترقّى */
    s.pendingEvent = (s.pendingEvent && typeof s.pendingEvent.q === 'string' && Array.isArray(s.pendingEvent.a))
      ? { q: s.pendingEvent.q.slice(0, 200),
          a: s.pendingEvent.a.filter(x => Array.isArray(x) && typeof x[0] === 'string' && x[1] && typeof x[1] === 'object')
            .map(x => [x[0].slice(0, 120), { trust: num(x[1].trust, 0), morale: num(x[1].morale, 0),
              fame: num(x[1].fame, 0), followers: num(x[1].followers, 0) }]) } : null;
    if (s.pendingEvent && !s.pendingEvent.a.length) s.pendingEvent = null;
    s.injuryDays = Math.max(0, s.injuryDays | 0);
    ['energy','sharp','fitness','morale','fame','trust'].forEach(k => s[k] = C(num(s[k], base[k]), 0, 100)); /* v13: قيمة فاسدة كانت تصفّر الطاقة بدل الافتراضي */
    s.money = Math.max(0, +s.money || 0); s.hours = C(+s.hours || 0, 0, 24);
    s.day = C(Math.floor(s.day) || 1, 1, 7); s.week = Math.max(1, Math.floor(s.week) || 1);
    s.followers = Math.max(0, +s.followers || 0); s.points = Math.max(0, +s.points || 0);
    s.salary = Math.max(0, +s.salary || 0); s.lastTransferWeek = num(s.lastTransferWeek, -99);
    s.contract = Math.max(0, Math.floor(num(s.contract, 24)));
    s.training = Math.max(0, Math.floor(num(s.training, 0)));
    s.goalsDone = Math.max(0, Math.floor(num(s.goalsDone, 0)));
    s.lastEventDay = num(s.lastEventDay, -99); s.eventDay = num(s.eventDay, -99);
    s.sponsorMediaWeek = num(s.sponsorMediaWeek, -99);
    s.lastNegotiateWeek = num(s.lastNegotiateWeek, -99);
    if (!['balanced','attack','technical','recovery'].includes(s.plan)) s.plan = 'balanced';
    if (typeof s.club !== 'string') s.club = null;
    Object.keys(base.skills).forEach(k => s.skills[k] = C(num(s.skills[k], base.skills[k]), 0, 99));
    Object.keys(s.skills).forEach(k => { if (!(k in base.skills)) delete s.skills[k]; });
  } catch (e) {
    s = { ...base, skills: { ...base.skills }, done: [], log: [], offers: [], goals: [] };
  }
  const save = () => { try { localStorage.setItem(K, JSON.stringify(s)) } catch (e) {} };
  const log = t => { s.log.unshift('أسبوع ' + s.week + ' • يوم ' + s.day + ': ' + t); s.log = s.log.slice(0, 35) };
  const money = n => Math.round(n).toLocaleString('en-US');

  const style = document.createElement('style');
  style.textContent = '#el6lpBtn{position:fixed;right:12px;bottom:214px;z-index:56;background:#14294a;color:#c9f6ff;border:1px solid #3b8db5;border-radius:13px;padding:10px;font-weight:900}#el6lp{display:none;position:fixed;inset:0;z-index:220;overflow:auto;direction:rtl;background:radial-gradient(circle at 80% 0,#243f70,#070c18 65%);color:#f3f7ff;font-family:system-ui,Tahoma}#el6lp.open{display:block}.lpw{max-width:min(1180px,97vw);margin:auto;padding:16px}.lpc{background:linear-gradient(145deg,#192b4b,#0c1528);border:1px solid #30466e;border-radius:15px;padding:13px;margin:9px 0}.lpm{color:#9fb2d5;font-size:12px}.lpg{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.lps{font-size:22px;color:#d8ff5c;font-weight:900;white-space:nowrap}.lpstat{background:#0d1a30;border:1px solid #263c61;border-radius:12px;padding:9px 11px}.lpstat .lprow{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px}@media(min-width:900px){.lpc{padding:16px 18px}}.lpbar{height:6px;background:#091326;border-radius:9px;overflow:hidden}.lpbar i{display:block;height:100%;background:linear-gradient(90deg,#19e3ff,#c6ff3d)}.lpt{display:flex;gap:6px;overflow:auto;margin:10px 0}.lpt button,.lpb{border:1px solid #355078;border-radius:10px;padding:9px 12px;background:#132440;color:#eef5ff;font-weight:800}.lpt .on,.lpb{background:#c6ff3d;color:#07101b;border:0}.lpa{display:flex;align-items:center;gap:9px;width:100%;text-align:right;margin:7px 0;padding:10px;background:#101e37;border:1px solid #30466e;border-radius:12px;color:white}@media(min-width:760px){.lpacts{display:grid;grid-template-columns:1fr 1fr;gap:8px}.lpacts .lpa{margin:0;height:100%}}@media(min-width:1120px){.lpacts{grid-template-columns:repeat(3,1fr)}}.lpa small{display:block;color:#9fb2d5}.lpa:disabled{opacity:.45}.lpOffer{padding:10px;margin:8px 0;border:1px solid #a7c85d;border-radius:12px;background:#202f25}.lpWarn{border-color:#ff8a94!important;background:#2f2027!important}';
  document.head.appendChild(style);
  const root = document.createElement('section'); root.id = 'el6lp'; document.body.appendChild(root);
  let tab = 'day';

  function careerS() { try { return (typeof S !== 'undefined' && S && typeof S === 'object') ? S : null } catch (e) { return null } }
  function careerClubObj() {
    const cs = careerS(); if (!cs) return null;
    try { if (window.CAREER_TRUTH) return CAREER_TRUTH.repairIdentity(cs); } catch (e) {}
    if (Array.isArray(cs.clubs)) {
      return cs.clubs.find(c => c && +c.id === +cs.club) ||
        cs.clubs.find(c => c && cs.identity && c.name === cs.identity.club) || null;
    }
    return null;
  }
  function careerName() { const cs = careerS(); return (cs && (cs.name || cs.playerName)) || 'لاعب EL6' }
  /* v17: النادي من المسيرة وحدها؛ s.club مرآة تُزامن ولا تقود الهوية،
     فلا تعيش في «أبطال العاصمة» هنا وفي الأهلي هناك */
  function careerClub() {
    const c = careerClubObj();
    if (c) { s.club = c.name; return c.name; }
    return s.club || '';
  }
  function isBound(prop) {
    try { const d = Object.getOwnPropertyDescriptor(s, prop); return !!(d && d.get && d.get.__truth); }
    catch (e) { return false; }
  }
  /* v13: جسر المسيرة — حياة 2.0 كانت جزيرة: معنوياتها وشهرتها ومتابعوها لا
     يصلون للمسيرة أبدًا. الآن الفروق تنعكس على S (المال يبقى منفصلًا عمدًا
     حتى لا تُكسر موازنة اللعبة الأساسية). */
  function syncCareer(dMorale, dFame, dFollowers, dFanTrust) {
    try {
      const cs = careerS(); if (!cs) return;
      const n = (v, d) => { v = +v; return Number.isFinite(v) ? v : d; };
      /* v17: الحقل المربوط بـS وصل أصلًا بكتابة s.*، فإعادة إضافته
         مضاعفة (ثقة المؤتمر كانت تُحسب مرتين). الجسر فقط لما لم
         يُربط بعد، وكل حقل على حدة. */
      if (dMorale && !isBound('morale')) cs.morale = C(n(cs.morale, 60) + dMorale, 0, 100);
      if (dFame && !isBound('fame')) cs.fame = Math.max(0, n(cs.fame, 0) + dFame);
      if (dFollowers && !isBound('followers')) cs.followers = Math.max(0, n(cs.followers, 1200) + dFollowers);
      if (dFanTrust && !isBound('trust')) cs.fanTrust = C(n(cs.fanTrust, 50) + dFanTrust, 0, 100);
      if (typeof globalThis.save === 'function') globalThis.save();
    } catch (e) {}
  }
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function toast(t) {
    const x = document.createElement('div'); x.textContent = t;
    x.style.cssText = 'position:fixed;z-index:240;bottom:25px;left:50%;transform:translateX(-50%);background:#d8ff5c;color:#07101b;padding:10px 15px;border-radius:12px;font-weight:900';
    document.body.appendChild(x); setTimeout(() => x.remove(), 2200);
  }

  const acts = [
    ['gym', '🏋️', 'تدريب القوة', 'لياقة وقوة بدنية', 2, 350],
    ['ball', '⚽', 'تدريب بالكرة', 'تمرير ومراوغة وتحكم', 2, 250],
    ['shot', '🎯', 'إنهاء الهجمات', 'تطوير التسديد', 2, 300],
    ['tactic', '🧠', 'جلسة تكتيكية', 'قراءة اللعب والتمركز', 1, 0],
    ['physio', '🩺', 'علاج طبيعي', 'استشفاء ولياقة وتسريع عودة من الإصابة', 2, 500],
    ['media', '🎙️', 'مقابلة إعلامية', 'شهرة ومتابعون والتزام الراعي', 1, 0],
    ['agent', '🤝', 'اجتماع مع الوكيل', 'عروض انتقال وتفاوض', 1, 0],
    ['rest', '🧘', 'استرخاء', 'طاقة ومعنويات', 2, 0]];
  const TRAINING = ['gym', 'ball', 'shot'];

  function genGoals() {
    s.goals = [
      { id: 'g_train', kind: 'train', t: 'أكمل 4 حصص تدريبية هذا الأسبوع', target: 4, cur: 0, reward: 900, claimed: false },
      { id: 'g_media', kind: 'media', t: 'ظهور إعلامي واحد على الأقل', target: 1, cur: 0, reward: 500, claimed: false },
      { id: 'g_recover', kind: 'recover', t: 'حصتا استشفاء أو استرخاء', target: 2, cur: 0, reward: 600, claimed: false }];
  }
  if (!s.goals.length) genGoals();
  function goalProgress(kind) {
    s.goals.forEach(g => { if (g.kind === kind && !g.claimed) g.cur = Math.min(g.target, g.cur + 1) });
  }
  function claimGoal(id) {
    const g = s.goals.find(x => x.id === id);
    if (!g || g.claimed || g.cur < g.target) return { ok: false, reason: 'الهدف غير مكتمل أو مُطالب به' };
    g.claimed = true; s.goalsDone++; s.money += g.reward; s.points += 1;
    log('طالبت بمكافأة هدف أسبوعي: ' + g.t + ' (+' + money(g.reward) + ' جنيه ونقطة تطوير)');
    save(); render();
    return { ok: true, reward: g.reward };
  }

  const EVENTS = [
    { q: 'صحفي يسألك عن شائعات انتقالك. ردك؟', a: [
      ['تركيزي كامل مع ناديّ', { trust: 5, morale: 2, fame: 1 }],
      ['كل لاعب يحلم بالخطوة الأكبر', { trust: -4, fame: 4, followers: 600 }],
      ['وكِيلي يتولى هذه الأمور', { trust: -1, fame: 2, followers: 250 }]] },
    { q: 'الجماهير تطالبك بوعد قبل المباريات الحاسمة:', a: [
      ['هنقاتل على كل نقطة', { morale: 4, followers: 500, fame: 2 }],
      ['أعدكم بأهداف أكثر', { morale: 2, fame: 3, followers: 700 }],
      ['الكلام في الملعب بس', { trust: 3, morale: 2 }]] },
    { q: 'سؤال محرج عن مستواك الأخير:', a: [
      ['أتحمل المسؤولية وأعمل على العودة', { trust: 4, morale: 3 }],
      ['الانتقاد لا يهزني', { fame: 3, followers: 450, morale: -1 }],
      ['الفريق كله يحتاج التحسن', { trust: -3, morale: 1, fame: 2 }]] }];
  function maybeEvent() {
    const absDay = s.week * 7 + s.day;
    if (s.pendingEvent || absDay - s.lastEventDay < 3) return;
    s.lastEventDay = absDay;
    const ev = EVENTS[(s.week + s.day) % EVENTS.length];
    s.pendingEvent = { q: ev.q, a: ev.a }; s.eventDay = absDay;
    log('مؤتمر صحفي بانتظار ردك');
  }
  function answerEvent(i) {
    if (!s.pendingEvent || !s.pendingEvent.a[i]) return { ok: false, reason: 'لا حدث بانتظار الرد' };
    const [text, e] = s.pendingEvent.a[i];
    s.pendingEvent = null;
    if (e.trust) s.trust = C(s.trust + e.trust, 0, 100);
    if (e.morale) s.morale = C(s.morale + e.morale, 0, 100);
    if (e.fame) s.fame = Math.max(0, s.fame + e.fame); /* v15: الشهرة الموحدة بلا سقف 100 */
    if (e.followers) s.followers += e.followers;
    syncCareer(e.morale || 0, e.fame || 0, e.followers || 0, e.trust || 0);
    log('تصريح صحفي: «' + text + '»');
    save(); render();
    return { ok: true, answer: text, effects: e };
  }

  function doAct(k, rng) {
    rng = rng || Math.random;
    const a = acts.find(x => x[0] === k);
    if (!a || !Array.isArray(s.done) || s.done.includes(k) || s.hours < a[4] || s.money < a[5]) return { ok: false, reason: 'نشاط غير متاح' };
    if (s.injuryDays > 0 && TRAINING.includes(k)) return { ok: false, reason: 'مصاب — التدريب ممنوع حتى التعافي' };
    if (TRAINING.includes(k) && s.energy < 15) return { ok: false, reason: 'طاقتك تحت 15% — ارتاح أو اعمل استشفاء قبل التدريب' }; /* v13: كان يتدرب بطاقة صفر */
    if (k === 'gym') { s.skills.physical = C(s.skills.physical + 2, 0, 99); s.fitness = C(s.fitness + 2, 0, 100); s.energy -= 13 }
    else if (k === 'ball') { s.skills.pass = C(s.skills.pass + 1.5, 0, 99); s.skills.dribble = C(s.skills.dribble + 1.5, 0, 99); s.sharp = C(s.sharp + 9, 0, 100); s.energy -= 12 }
    else if (k === 'shot') { s.skills.shoot = C(s.skills.shoot + 2, 0, 99); s.sharp = C(s.sharp + 6, 0, 100); s.energy -= 14 }
    else if (k === 'tactic') { s.skills.pass = C(s.skills.pass + 1, 0, 99); s.morale = C(s.morale + 5, 0, 100); s.sharp = C(s.sharp + 5, 0, 100) }
    else if (k === 'physio') {
      s.energy = C(s.energy + 18, 0, 100); s.fitness = C(s.fitness + 12, 0, 100);
      if (s.injuryDays > 0) { s.injuryDays--; log('العلاج الطبيعي قرّب عودتك (متبقي ' + s.injuryDays + ' يوم)') }
    }
    else if (k === 'media') {
      s.fame = Math.max(0, s.fame + 2); /* v15 */ const _fol = 100 + Math.round(s.fame * 3); s.followers += _fol;
      syncCareer(0, 2, _fol, 1);
      s.sponsorMediaWeek = s.week; goalProgress('media'); maybeEvent();
    }
    else if (k === 'agent') {
      s.trust = C(s.trust + 4, 0, 100);
      if (s.offers.length < 4) { const _o = nextOffer(); if (_o) s.offers.push(_o); }
    }
    else { s.energy = C(s.energy + 22, 0, 100); s.morale = C(s.morale + 8, 0, 100); s.fitness = C(s.fitness + 4, 0, 100); syncCareer(4, 0, 0, 0) }
    s.hours -= a[4]; s.money -= a[5]; s.done.push(k);
    if (TRAINING.includes(k)) { s.training++; goalProgress('train') }
    if (k === 'physio' || k === 'rest') goalProgress('recover');
    let injured = false;
    if (TRAINING.includes(k) && s.energy < 30 && rng() < 0.18) {
      s.injuryDays = 2 + Math.floor(rng() * 3); injured = true;
      s.morale = C(s.morale - 6, 0, 100); s.fitness = C(s.fitness - 8, 0, 100);
      log('🤕 إصابة إجهاد! غياب عن التدريب ' + s.injuryDays + ' أيام — العلاج الطبيعي يسرّع العودة');
    }
    s.energy = C(s.energy, 0, 100);
    log('أكملت ' + a[2]);
    save(); render();
    return { ok: true, act: k, injured };
  }

  function mkOffer(club, clubId) {
    return { club, clubId: clubId == null ? null : +clubId,
      salary: 1800 + s.fame * 100, bonus: 700 + s.fame * 40,
      expiresWeek: s.week + 2, countered: false };
  }
  /* v17: العروض من أندية مسيرتك الحقيقية (نفس الدرجة أولًا ثم الأعلى)،
     لا أندية وهمية تتناقض مع جدولك ومبارياتك */
  function nextOffer() {
    const cs = careerS(), me = careerClubObj();
    if (cs && me && Array.isArray(cs.clubs)) {
      const pool = cs.clubs.filter(c => c && +c.id !== +me.id &&
        !s.offers.some(o => o.club === c.name))
        .sort((a, b) => Math.abs(a.tier - me.tier) - Math.abs(b.tier - me.tier) ||
          (b.str || 0) - (a.str || 0));
      if (pool.length) {
        const pick = pool[Math.floor(Math.random() * Math.min(4, pool.length))];
        return mkOffer(pick.name, pick.id);
      }
      return null;
    }
    const fake = ['نادي العاصمة', 'اتحاد الساحل', 'نجوم المدينة', 'أبطال العاصمة', 'النسور']
      .find(x => x !== s.club && !s.offers.some(o => o.club === x));
    return fake ? mkOffer(fake, null) : null;
  }
  function negotiate() {
    if (s.lastNegotiateWeek === s.week) return { ok: false, reason: 'وكيلك طلب عروضاً هذا الأسبوع بالفعل' };
    s.lastNegotiateWeek = s.week;
    const _o = nextOffer(); if (_o) s.offers.push(_o);
    s.offers = s.offers.slice(-4);
    save(); render();
    return { ok: true, offers: s.offers.length };
  }
  function counterOffer(i, rng) {
    rng = rng || Math.random;
    const o = s.offers[i];
    if (!o) return { ok: false, reason: 'عرض غير موجود' };
    /* v11: expiry was only swept in sleep(); an expired offer stayed acceptable
       (and counterable) until the next week rollover. */
    if (o.expiresWeek != null && o.expiresWeek < s.week) { s.offers.splice(i, 1); save(); render(); return { ok: false, reason: 'انتهت صلاحية هذا العرض' }; }
    if (o.countered) return { ok: false, reason: 'تفاوضت على هذا العرض من قبل' };
    o.countered = true;
    if (rng() < 0.55) {
      o.salary = Math.round(o.salary * 1.15); o.bonus = Math.round(o.bonus * 1.1);
      s.trust = C(s.trust + 2, 0, 100);
      log('وكيلك حسّن عرض ' + o.club + ' إلى ' + money(o.salary) + ' جنيه أسبوعياً');
      save(); render();
      return { ok: true, accepted: true, salary: o.salary };
    }
    s.offers.splice(i, 1); s.trust = C(s.trust - 3, 0, 100);
    log(o.club + ' انسحب بعد طلبك زيادة — خسرت العرض');
    save(); render();
    return { ok: true, accepted: false };
  }
  function acceptOffer(i) {
    const o = s.offers[i]; if (!o) return { ok: false, reason: 'عرض غير موجود' };
    if (o.expiresWeek != null && o.expiresWeek < s.week) { s.offers.splice(i, 1); save(); render(); return { ok: false, reason: 'انتهت صلاحية هذا العرض' }; }
    if (s.week - s.lastTransferWeek < 4) return { ok: false, reason: 'لسه منتقل قريب — استنى ' + (4 - (s.week - s.lastTransferWeek)) + ' أسابيع' };
    s.lastTransferWeek = s.week; s.club = o.club; s.salary = o.salary;
    s.money += o.bonus; s.contract = 36; s.trust = C(s.trust + 8, 0, 100);
    /* v17: القبول انتقال حقيقي في مصدر الحقيقة نفسه: نادٍ وراتب وعقد
       وهوية، والمباريات المتبقية تُبنى ضد أندية درجة ناديك الجديد
       (الملعوبة بنتائجها لا تُمس) فلا يتناقض الجدول مع المباريات */
    const cs = careerS();
    if (cs && Array.isArray(cs.clubs)) {
      const target = cs.clubs.find(c => c && (o.clubId != null ? +c.id === +o.clubId : c.name === o.club));
      if (target) {
        cs.club = +target.id; cs.wage = Math.round(o.salary); cs.contract = 1; cs.bench = 0;
        if (!cs.identity || typeof cs.identity !== 'object') cs.identity = {};
        cs.identity.club = target.name;
        if (Array.isArray(cs.fixtures)) {
          const group = cs.clubs.filter(c => c && c.tier === target.tier && +c.id !== +target.id);
          let gi = 0;
          cs.fixtures = cs.fixtures.map(f => {
            if (f && Array.isArray(f.score)) return f;
            if (!group.length) return f;
            const opp = group[gi % group.length]; gi++;
            return { opp: +opp.id, home: gi % 2 === 1 };
          });
        }
        if (typeof globalThis.save === 'function') globalThis.save();
      }
    }
    log('قبلت عرض ' + o.club + ' — راتب أسبوعي ' + money(o.salary) + ' جنيه');
    s.offers.splice(i, 1); save(); render();
    return { ok: true, club: o.club, bonus: o.bonus };
  }
  function rejectOffer(i) {
    if (!s.offers[i]) return { ok: false, reason: 'عرض غير موجود' };
    s.offers.splice(i, 1); save(); render();
    return { ok: true };
  }
  function findSponsor() {
    const tier = [{ name: 'أكاديمية القمة', pay: 450 }, { name: 'سبورت لاين', pay: 700 },
      { name: 'نجوم الملاعب', pay: 950 }][Math.min(2, Math.floor(s.fame / 35))];
    if (s.sponsor && s.sponsor.pay >= tier.pay) return { ok: false, reason: 'راعيك الحالي أفضل أو مساوٍ لما هو متاح لشهرتك الآن' };
    const upgraded = !!s.sponsor;
    s.sponsor = { name: tier.name, pay: tier.pay, weeks: 8 };
    log((upgraded ? 'رقّيت عقد رعايتك إلى ' : 'وقعت عقد رعاية مع ') + s.sponsor.name + ' (8 أسابيع) — التزامك: ظهور إعلامي كل أسبوع وإلا يُخفَّض الدفع للنصف');
    save(); render();
    return { ok: true, sponsor: s.sponsor };
  }

  function sleep() {
    /* v13: النوم كان +22 ثابتة فمن يتدرب يوميًا ينهار للأبد. الساعات غير
       المستعملة تتحول لاستشفاء إضافي. */
    s.energy = C(s.energy + 26 + Math.min(14, s.hours), 0, 100); s.fitness = C(s.fitness + 5, 0, 100);
    if (s.pendingEvent && (s.week * 7 + s.day) - s.eventDay > 3) {
      s.pendingEvent = null; s.trust = C(s.trust - 2, 0, 100);
      log('تجاهلت المؤتمر الصحفي 3 أيام — الصحافة زعلت (-2 ثقة)');
    }
    s.sharp = C(s.sharp + 3, 0, 100); s.morale = C(s.morale + 2, 0, 100);
    if (s.injuryDays > 0) {
      s.injuryDays--;
      if (s.injuryDays === 0) log('✅ تعافيت من الإصابة وعاد التدريب متاحاً');
    }
    s.day++; s.hours = 16; s.done = [];
    if (s.day > 7) {
      s.day = 1; s.week++;
      /* v11: contract was decremented before the pay check, so the final week
         of every contract was never paid (36-week deal paid 35 salaries). */
      if (s.salary > 0 && s.contract > 0) {
        /* v17: راتب المسيرة يُصرف أسبوعيًا من النادي نفسه؛ صرفه هنا
           أيضًا كان راتبًا مزدوجًا لنفس الأسبوع */
        if (careerS()) log('راتب ' + careerClub() + ' الأسبوعي يُصرف من النادي مع جولات الموسم');
        else { s.money += s.salary; log('راتب ' + (s.club || 'النادي') + ' الأسبوعي: +' + money(s.salary) + ' جنيه') }
      }
      s.contract = Math.max(0, s.contract - 1);
      if (s.contract === 0 && s.salary > 0) { /* v13: العقد كان ينتهي صامتًا والراتب يقف بلا تفسير */
        log('انتهى عقدك مع ' + (s.club || 'النادي') + ' — أنت حر الآن، اطلب عروضًا من وكيلك');
        s.salary = 0; s.club = null; s.lastTransferWeek = -99;
      }
      if (s.sponsor) {
        const full = s.sponsorMediaWeek === s.week - 1;
        const pay = Math.round(s.sponsor.pay * (full ? 1 : 0.5));
        s.money += pay;
        log(full ? 'راعيك دفع ' + money(pay) + ' جنيه كاملة'
                 : 'راعيك خفّض الدفع إلى ' + money(pay) + ' جنيه: لم تظهر إعلامياً هذا الأسبوع');
        if (--s.sponsor.weeks <= 0) { log('انتهى عقد رعاية ' + s.sponsor.name + ' — ابحث عن راعٍ جديد'); s.sponsor = null; }
      }
      const before = s.offers.length;
      s.offers = s.offers.filter(o => !o.expiresWeek || o.expiresWeek >= s.week);
      if (s.offers.length < before) log('انتهت صلاحية عرض انتقال لم ترد عليه');
      if (s.goals.some(g => g.cur >= g.target && !g.claimed)) log('ضاعت مكافأة هدف أسبوعي لم تطالب بها');
      genGoals();
      s.points += s.training >= 4 ? 2 : s.training >= 2 ? 1 : 0;
      if (s.plan === 'recovery') { s.energy = C(s.energy + 10, 0, 100); s.fitness = C(s.fitness + 6, 0, 100) }
      if (s.plan === 'attack') s.skills.shoot = C(s.skills.shoot + .5, 0, 99);
      if (s.plan === 'technical') { s.skills.pass = C(s.skills.pass + .5, 0, 99); s.skills.dribble = C(s.skills.dribble + .5, 0, 99) }
      s.training = 0;
      log('انتهى الأسبوع واحتُسبت مكافآت التدريب');
    }
    save(); render();
    return { ok: true, day: s.day, week: s.week, injuryDays: s.injuryDays };
  }


  /* v12: مشهد مؤتمر مرسوم بالكامل (SVG أصلي، بلا أصول خارجية): وشوش صحفيين
     وميكروفونات بعلب قنوات وكاميرا وفلاش — الكارت كان نصًا فقط. */
  function pressScene() {
    const face = (x, skin, hair, shirt, mic) =>
      '<g transform="translate(' + x + ',118)">' +
      '<path d="M-34 62 Q0 26 34 62 L38 92 L-38 92 Z" fill="' + shirt + '"/>' +
      '<circle cx="0" cy="0" r="27" fill="' + skin + '"/>' +
      '<path d="M-27 -6 A27 27 0 0 1 27 -6 L27 -14 A27 20 0 0 0 -27 -14 Z" fill="' + hair + '"/>' +
      '<circle cx="-9" cy="2" r="3" fill="#1c1410"/><circle cx="9" cy="2" r="3" fill="#1c1410"/>' +
      '<path d="M-7 14 Q0 19 7 14" stroke="#7a4a30" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<g transform="rotate(' + (x < 300 ? -18 : 18) + ' 30 40)">' +
      '<rect x="26" y="34" width="7" height="52" rx="3" fill="#20242c"/>' +
      '<circle cx="29.5" cy="26" r="13" fill="#2c313a"/><circle cx="29.5" cy="26" r="13" fill="none" stroke="#454c59" stroke-width="2"/>' +
      '<rect x="15" y="44" width="29" height="24" rx="4" fill="' + mic + '"/>' +
      '<text x="29.5" y="61" text-anchor="middle" font-size="12" font-weight="900" fill="#fff">EL6</text></g></g>';
    return '<svg viewBox="0 0 600 230" role="img" aria-label="صحفيون وميكروفونات في مؤتمر صحفي" ' +
      'style="display:block;width:100%;height:auto;border-radius:12px;margin:8px 0;background:linear-gradient(180deg,#12325e,#081426)">' +
      '<rect x="0" y="0" width="600" height="86" fill="#0d2a52"/>' +
      [70, 190, 310, 430, 540].map(x => '<text x="' + x + '" y="40" text-anchor="middle" font-size="21" font-weight="900" fill="#ffd23f" opacity=".85">EL6</text>' +
        '<text x="' + x + '" y="64" text-anchor="middle" font-size="11" fill="#bcd6f5">BE A LEGEND</text>').join('') +
      '<g transform="translate(548,104)"><rect x="-26" y="-14" width="52" height="34" rx="6" fill="#171c24"/>' +
      '<circle cx="0" cy="3" r="11" fill="#31465e"/><circle cx="0" cy="3" r="5" fill="#9fd4ff"/>' +
      '<path d="M-14 20 L-22 74 M14 20 L22 74 M0 20 L0 74" stroke="#171c24" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M30 -34 L38 -16 L52 -20 L40 -6 L48 8 L32 2 L24 16 L22 -2 L6 -4 L20 -14 Z" fill="#fff3b0"/></g>' +
      face(105, '#c98a63', '#24170f', '#274b73', '#c0392b') +
      face(245, '#a9714b', '#100c08', '#3d5a3a', '#2471a3') +
      face(385, '#e0b08a', '#4a2f18', '#5b3a5e', '#b7950b') +
      face(505, '#8a5636', '#1a120a', '#6e2f2f', '#1e8449') +
      '<rect x="0" y="206" width="600" height="24" fill="#0a1424"/>' +
      '<rect x="0" y="206" width="600" height="4" fill="#ffd23f"/></svg>';
  }
  function day() {
    let h = '<div class="lpc"><div class="lpm">اليوم ' + s.day + ' • الأسبوع ' + s.week + ' • الموسم ' + (Math.floor((s.week - 1) / 52) + 1) + '</div><h2>' +
      esc(careerName()) + (careerClub() ? ' • ' + esc(careerClub()) : '') + '</h2><div class="lpm">حياة اللاعب خارج الملعب — أرقامك هنا هي أرقام مسيرتك نفسها • ' + s.hours + ' ساعة متاحة • ' +
      money(s.money) + ' جنيه • ⭐ ' + Math.round(s.fame) + ' • 👥 ' + money(s.followers) + '</div><div class="lpg">';
    [['energy', 'الطاقة'], ['sharp', 'الحِدّة'], ['fitness', 'اللياقة'], ['morale', 'المعنويات']]
      .forEach(x => h += '<div class="lpstat"><div class="lprow"><span class="lpm">' + x[1] + '</span><b class="lps">' + Math.round(s[x[0]]) +
        '%</b></div><div class="lpbar"><i style="width:' + C(s[x[0]], 0, 100) + '%"></i></div></div>');
    h += '</div></div>';
    if (s.injuryDays > 0)
      h += '<div class="lpc lpWarn"><h3>🤕 مصاب — متبقي ' + s.injuryDays + ' يوم</h3><p class="lpm">التدريب البدني ممنوع. العلاج الطبيعي والنوم يسرّعان العودة.</p></div>';
    if (s.pendingEvent)
      h += '<div class="lpc" style="border-color:#ffd23f"><h3>🎙️ مؤتمر صحفي</h3>' + pressScene() + '<p>' + esc(s.pendingEvent.q) + '</p>' +
        s.pendingEvent.a.map((a, i) => '<button class="lpa" data-event="' + i + '">' + esc(a[0]) + '</button>').join('') +
        '<p class="lpm">كل رد يغيّر ثقة الوكيل/المعنويات/الشهرة فعلياً.</p></div>';
    h += '<div class="lpc"><h3>🏅 أهداف الأسبوع</h3>' + s.goals.map(g =>
      '<div class="lpa" style="cursor:default"><span style="flex:1"><b>' + (g.claimed ? '✅ ' : '') + esc(g.t) + '</b>' +
      '<small>التقدم ' + g.cur + '/' + g.target + ' • المكافأة ' + money(g.reward) + ' جنيه + نقطة تطوير</small></span>' +
      (g.claimed ? '✔' : '<button class="lpb" data-claim="' + g.id + '" ' + (g.cur >= g.target ? '' : 'disabled') + '>مطالبة</button>') +
      '</div>').join('') + '</div>';
    h += '<div class="lpc"><h3>📅 برنامج يومك</h3><p class="lpm">الأنشطة تستهلك وقتاً ومالاً، ولا تتكرر في اليوم نفسه. التدريب وطاقتك تحت 30% قد يصيبك.</p>';
    h += '<div class="lpacts">';
    acts.forEach(a => {
      const blocked = s.injuryDays > 0 && TRAINING.includes(a[0]);
      const off = s.done.includes(a[0]) || s.hours < a[4] || s.money < a[5] || blocked;
      h += '<button class="lpa" data-act="' + a[0] + '" ' + (off ? 'disabled' : '') +
        '><span style="font-size:22px">' + a[1] + '</span><span style="flex:1"><b>' + a[2] + '</b><small>' +
        a[3] + ' • ' + a[4] + ' ساعات • ' + a[5] + ' جنيه' + (blocked ? ' • ممنوع أثناء الإصابة' : '') +
        '</small></span>' + (s.done.includes(a[0]) ? '✔' : '›') + '</button>';
    });
    return h + '</div><button class="lpb" id="sleep" style="width:100%;margin-top:10px">🌙 إنهاء اليوم والنوم</button></div>';
  }
  function dev() {
    const n = { pace: 'السرعة', shoot: 'التسديد', pass: 'التمرير', dribble: 'المراوغة', defend: 'الدفاع', physical: 'القوة' };
    let h = '<div class="lpc"><h3>📈 تطوير اللاعب</h3><p class="lpm">نقاط التطوير: ' + s.points + '</p>';
    Object.keys(n).forEach(k => h += '<div style="display:grid;grid-template-columns:76px minmax(60px,1fr) 46px 40px;gap:7px;align-items:center;margin:12px 0"><b>' +
      n[k] + '</b><div class="lpbar"><i style="width:' + C(s.skills[k], 0, 100) + '%"></i></div>' +
      Math.round(s.skills[k]) + '<button class="lpb" data-up="' + k + '" ' + (!s.points || s.skills[k] >= 99 ? 'disabled' : '') + '>+</button></div>');
    h += '</div><div class="lpc"><h3>خطة الأسبوع</h3>';
    [['balanced', 'متوازنة'], ['attack', 'هجومية'], ['technical', 'فنية'], ['recovery', 'استشفاء']]
      .forEach(p => h += '<button class="lpa" data-plan="' + p[0] + '">' + p[1] + ' ' + (s.plan === p[0] ? '✔' : '') + '</button>');
    return h + '</div>';
  }
  function business() {
    let h = '<div class="lpc"><h3>🤝 الوكيل • الثقة ' + Math.round(s.trust) + '%</h3><div class="lpbar"><i style="width:' +
      C(s.trust, 0, 100) + '%"></i></div><button class="lpb" id="negotiate" ' +
      (s.lastNegotiateWeek === s.week ? 'disabled' : '') + '>طلب عروض انتقال</button>' +
      (s.lastNegotiateWeek === s.week ? '<p class="lpm">طلبت عروضاً هذا الأسبوع — التالي الأسبوع القادم.</p>' : '') + '</div>' +
      '<div class="lpc"><h3>💼 العقد والحساب</h3><p>' +
      (careerS() ? 'ناديك: ' + esc(careerClub()) + ' • راتبك ' + money(careerS().wage || 0) + ' جنيه أسبوعياً • متبقي ' + (careerS().contract || 0) + ' موسم'
                 : 'المدة المتبقية: ' + s.contract + ' أسبوع') +
      '</p><b class="lps">' +
      money(s.money) + ' جنيه</b><p><button class="lpb" id="sponsor">البحث عن راعٍ</button></p>' +
      (s.sponsor ? '<div class="lpOffer">الراعي: ' + esc(s.sponsor.name) + ' • ' + s.sponsor.pay +
        ' جنيه أسبوعياً • متبقي ' + (s.sponsor.weeks || 8) + ' أسابيع<br><small>التزامك: ظهور إعلامي كل أسبوع' +
        (s.sponsorMediaWeek === s.week ? ' ✔ تم هذا الأسبوع' : ' — لم يتم بعد هذا الأسبوع') + '</small></div>' : '') +
      '</div><div class="lpc"><h3>📨 عروض الأندية</h3>';
    if (!s.offers.length) h += '<p class="lpm">لا توجد عروض بعد. اجتمع مع وكيلك لطلبها.</p>';
    s.offers.forEach((o, i) => h += '<div class="lpOffer"><b>' + esc(o.club) + '</b><p class="lpm">راتب مقترح ' +
      money(o.salary) + ' • مكافأة ' + money(o.bonus) + ' جنيه' +
      (o.expiresWeek ? ' • ينتهي في الأسبوع ' + o.expiresWeek : '') + '</p>' +
      '<button class="lpb" data-accept="' + i + '">قبول</button> ' +
      '<button class="lpb" data-counter="' + i + '" ' + (o.countered ? 'disabled' : '') + '>تفاوض +15%</button> ' +
      '<button data-reject="' + i + '" class="lpt">رفض</button></div>');
    return h + '</div>';
  }
  function history() {
    return '<div class="lpc"><h3>📓 يوميات المسيرة</h3>' +
      (s.log.length ? s.log.map(x => '<p class="lpm">' + esc(x) + '</p>').join('')
                    : '<p class="lpm">قراراتك وأنشطتك هتظهر هنا.</p>') + '</div>';
  }
  function render() {
    /* v11: every action rebuilt the whole hidden panel (innerHTML + rebind)
       even when closed; open() renders fresh anyway. */
    if (!root.classList.contains('open')) return;
    root.innerHTML = '<div class="lpw"><div class="lpc" style="display:flex;justify-content:space-between;align-items:center"><b>EL6 • حياة اللاعب 2.0</b><button id="close" class="lpt">✕ خروج</button></div><div class="lpt">' +
      [['day', 'اليوم'], ['dev', 'التطوير'], ['biz', 'العقود والوكيل'], ['hist', 'اليوميات']]
        .map(x => '<button data-tab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') +
      '</div>' + (tab === 'day' ? day() : tab === 'dev' ? dev() : tab === 'biz' ? business() : history()) + '</div>';
    Q('#close').onclick = () => root.classList.remove('open');
    root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render() });
    root.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const r = doAct(b.dataset.act);
      toast(r.ok ? (r.injured ? '🤕 إصابة إجهاد!' : 'تم تسجيل النشاط') : r.reason);
    });
    root.querySelectorAll('[data-event]').forEach(b => b.onclick = () => {
      const r = answerEvent(+b.dataset.event);
      if (!r.ok) return toast(r.reason);
      const e = r.effects || {};
      const eff = [['ثقة الوكيل', e.trust], ['معنويات', e.morale], ['شهرة', e.fame], ['متابعين', e.followers]]
        .filter(x => x[1]).map(x => x[0] + ' ' + (x[1] >= 0 ? '+' : '') + x[1]).join(' • ');
      toast('🎙️ نُشر تصريحك' + (eff ? ' — ' + eff : ''));
    });
    root.querySelectorAll('[data-claim]').forEach(b => b.onclick = () => {
      const r = claimGoal(b.dataset.claim); toast(r.ok ? 'مكافأة الهدف +' + money(r.reward) + ' جنيه 🏅' : r.reason);
    });
    const sl = Q('#sleep'); if (sl) sl.onclick = () => sleep();
    root.querySelectorAll('[data-up]').forEach(b => b.onclick = () => {
      const k = b.dataset.up; if (!s.points || s.skills[k] >= 99) return;
      s.points--; s.skills[k] = C(s.skills[k] + 1.5, 0, 99); log('طورت ' + k); save(); render();
    });
    root.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => { s.plan = b.dataset.plan; save(); render(); toast('تم حفظ خطة الأسبوع') });
    const ng = Q('#negotiate'); if (ng) ng.onclick = () => { const r = negotiate(); toast(r.ok ? 'وصل عرض جديد 📨' : r.reason) };
    const sp = Q('#sponsor'); if (sp) sp.onclick = () => { const r = findSponsor(); toast(r.ok ? 'وقعت مع ' + r.sponsor.name : r.reason) };
    root.querySelectorAll('[data-accept]').forEach(b => b.onclick = () => acceptOffer(+b.dataset.accept));
    root.querySelectorAll('[data-counter]').forEach(b => b.onclick = () => {
      const r = counterOffer(+b.dataset.counter);
      toast(r.ok ? (r.accepted ? 'تحسّن العرض إلى ' + money(r.salary) : 'انسحب النادي بعد التفاوض') : r.reason);
    });
    root.querySelectorAll('[data-reject]').forEach(b => b.onclick = () => rejectOffer(+b.dataset.reject));
  }

  const open = () => { root.classList.add('open'); render() };
  const btn = document.createElement('button');
  btn.id = 'el6lpBtn'; btn.textContent = '📅 حياة اللاعب 2.0'; btn.onclick = open;
  document.body.appendChild(btn);
  const mo = Q('#mo');
  if (mo && mo.classList.contains('show')) btn.style.display = 'none'; /* v11: observer only fires on change; a match already running left the button over it */
  if (mo && typeof MutationObserver !== 'undefined')
    new MutationObserver(() => btn.style.display = mo.classList.contains('show') ? 'none' : '')
      .observe(mo, { attributes: true, attributeFilter: ['class'] });
  window.EL6CareerLifePlus = { open, getState: () => JSON.parse(JSON.stringify(s)), _state: () => s, /* v15: حالة حية لربط مصدر الحقيقة */
    doAct, sleep, answerEvent, claimGoal, counterOffer, acceptOffer, rejectOffer, negotiate, findSponsor };
  save();
})();
