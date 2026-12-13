/* EL6 Life Areas — مناطق حياة 3D إضافية (منزل أعمق + ملحق النادي). بلا أصول خارجية.
   التحميل: <script type="module" src="life-areas.js"> مباشرة بعد life-mode.js — يعمل وحده دفاعيًا
   (يلتقط مشهد #el6World وموضع اللاعب من __lifeDebug وزر #el6Action) حتى بلا أي تعديل آخر.
   خطافات دمج اختيارية للمنسّق (سطر واحد في life-mode يكفي لأيٍّ منها):
     LIFE_AREAS.attach({scene:()=>scene,obstacles,toast:showToast})  // تصادم + Toast أصلي
     في loop(): LIFE_AREAS.tick()   •   أول interact(): if(LIFE_AREAS.tryInteract())return;
     لزر التفاعل: LIFE_AREAS.actionLabel()  (نص الزر عند الاقتراب أو null)
   المؤتمر/العقد: إن وُجد window.PRESS_PLUS.openPress()/openContract() يُطلَق دفاعيًا؛
   خزانة الملابس home_wardrobe: إن وُجد window.WARDROBE.open() تُفتح فورًا بلا cooldown؛
   أثر هذه المناطق المحفوظ يُطبَّق كاحتياط دائمًا إلا إن أعاد المُطلِق true (أي منح مكافآته بنفسه).
   ربط المسيرة العميقة: fan_zone/media_studio/home_study/medical تنادي
   CAREER_DEPTH.applyLife(S,'fan'|'media'|'study'|'medical') دفاعيًا (سقف أسبوعي هناك).
   أنظمة محفوظة في el6_life_v1 بحقول إضافية: areaStreak/areaCombos/areaWeekly
   (سلسلة روتين يومي، كومبوهات يومية، هدف أسبوعي) — مكافآتها تُمنح مرة واحدة. */
(() => {
  'use strict';
  const W = globalThis, STORE = 'el6_life_v1';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => Number.isFinite(v) ? v : d;

  /* ===== تعريف المناطق =====
     x/z: نقطة التفاعل (حلقة نابضة). cool: ثواني الانتظار (تُحفظ في state.areas).
     life: أثر على حالة الحياة (fitness/morale 0..100، popularity 0..1000، cash عملات).
     career: أثر محروس على مسيرة S (energy/morale 0..100). radius: مدى التفاعل. */
  const AREAS = [
    // --- المنزل الأعمق (داخل بيت اللاعب الحالي x -41..-31, z 50..60) ---
    { id: 'home_sleep',    kind: 'sleep',    name: 'غرفة النوم',       icon: '🛏️', action: '🛏️ نوم عميق واستشفاء',      x: -38.2, z: 54.9, radius: 2.2, color: 0x8f7bff, cool: 600, xp: 15, life: { morale: 6 },                 career: { energy: 18, morale: 4 }, msg: 'نمت نومًا عميقًا واستشفيت جسمك' },
    { id: 'home_phone',    kind: 'phone',    name: 'المعيشة والهاتف',  icon: '📱', action: '📱 هاتف وتقويم ورسائل',     x: -34.6, z: 54.0, radius: 2.0, color: 0x35c4ff, cool: 240, xp: 10, life: { morale: 4, popularity: 8 },  career: { morale: 3 },            msg: 'راجعت تقويمك ورسائل الجمهور' },
    { id: 'home_study',    kind: 'study',    name: 'مكتب التحليل',     icon: '📊', action: '📊 دراسة وتحليل الخصم',     x: -38.7, z: 57.8, radius: 2.0, color: 0x63e68c, cool: 300, xp: 35, life: { morale: 2 },                 career: { energy: -4, morale: 2 }, msg: 'حلّلت الخصم القادم على الشاشة' },
    { id: 'home_wardrobe', kind: 'wardrobe', name: 'خزانة الملابس',    icon: '👔', action: '👔 ملابس ومظهر جديد',       x: -32.4, z: 53.9, radius: 2.0, color: 0xff9b58, cool: 240, xp: 12, life: { morale: 5, popularity: 10 }, career: { morale: 4 },            msg: 'اخترت إطلالة جديدة تليق بنجم' },
    { id: 'home_kitchen',  kind: 'kitchen',  name: 'مطبخ التغذية',    icon: '🥗', action: '🥗 وجبة رياضية متوازنة',   x: -34.9, z: 58.3, radius: 2.0, color: 0x7be495, cool: 480, xp: 14, life: { fitness: 5, morale: 3 },  career: { energy: 10 },           msg: 'تناولت وجبة رياضية محسوبة مع أخصائي التغذية' },
    { id: 'home_recovery', kind: 'recovery', name: 'ركن الاستشفاء',    icon: '🧊', action: '🧊 حمّام ثلج وتمدد',        x: -32.3, z: 58.2, radius: 2.0, color: 0x6ee7ff, cool: 540, xp: 16, life: { fitness: 7, morale: 2 },  career: { energy: 8, morale: 2 }, msg: 'حمّام ثلج وتمدد عميق — عضلاتك جاهزة' },
    // --- ملحق نادي EL6 جنوب مرافق النادي (واجهة غربية x=27، نقاط x=25.2) ---
    { id: 'medical',  kind: 'medical',  name: 'غرفة العلاج والتأهيل', icon: '🩺', action: '🩺 جلسة علاج وتأهيل',   x: 25.2, z: 53.0, radius: 2.6, color: 0x2ee6a8, cool: 420, xp: 20, life: { fitness: 8, morale: 3 },    career: { energy: 12, morale: 3 }, msg: 'أنهيت جلسة علاج وتأهيل مع الطاقم الطبي' },
    { id: 'press',    kind: 'press',    name: 'قاعة المؤتمرات الصحفية', icon: '🎙️', action: '🎙️ مؤتمر صحفي',      x: 25.2, z: 56.8, radius: 2.6, color: 0x35c4ff, cool: 360, xp: 25, life: { morale: 4, popularity: 30 }, career: { energy: -3, morale: 5 }, msg: 'أجبت على أسئلة الصحفيين بثقة' },
    { id: 'trophies', kind: 'trophies', name: 'غرفة الجوائز والكؤوس', icon: '🏆', action: '🏆 تأمل الكؤوس والجوائز', x: 25.2, z: 60.6, radius: 2.6, color: 0xffd35b, cool: 300, xp: 18, life: { morale: 7, popularity: 12 }, career: { morale: 6 },             msg: 'تأملت كؤوس النادي واستعدت الحافز' },
    { id: 'contract', kind: 'contract', name: 'مكتب توقيع العقد',     icon: '✍️', action: '✍️ اجتماع توقيع العقد',  x: 25.2, z: 64.2, radius: 2.6, color: 0xd7ad55, cool: 900, xp: 40, life: { morale: 6, popularity: 20, cash: 150 }, career: { energy: 5, morale: 8 }, msg: 'وقّعت على بنود عقدك مع إدارة النادي' },
    // --- ساحة الملحق: أكشاك خارجية بين المداخل (نصف قطر أصغر حتى لا تتداخل مع نقاط المداخل) ---
    { id: 'fan_zone',    kind: 'fan',    name: 'منطقة الجماهير',       icon: '🧣', action: '🧣 توقيعات وصور مع الجماهير', x: 23.4, z: 54.9, radius: 1.9, color: 0xff7ab8, cool: 600, xp: 20, life: { morale: 5, popularity: 25, cash: 60 }, career: { energy: -2, morale: 5 }, msg: 'وقّعت للجماهير والتقطت صوراً معهم' },
    { id: 'media_studio',kind: 'media',  name: 'استوديو المحتوى والرعاة', icon: '🎬', action: '🎬 تصوير محتوى للرعاة',   x: 23.4, z: 62.4, radius: 1.9, color: 0xb78bff, cool: 900, xp: 25, life: { morale: 3, popularity: 18, cash: 90 }, career: { energy: -3, morale: 3 }, msg: 'صوّرت محتوى للرعاة ومتابعيك' }
  ];
  const byId = id => AREAS.find(a => a.id === id) || null;
  /* مستطيلات تصادم الملحق (للمنسّق إن مرّر obstacles عبر attach) */
  const OBSTACLES = [{ minX: 27, maxX: 35, minZ: 50.5, maxZ: 65.5 }];

  /* ===== الحالة: توافق رجعي كامل مع el6_life_v1 (حقول جديدة فقط: areas/areaVisits) =====
     life-mode يحفظ JSON.stringify(state) لحالته الحية، لذا نعلّق حقولنا على نفس الكائن
     (عبر __lifeDebug.state) حتى لا يمحوها حفظه التالي؛ وبدونه نعمل على نسخة محلية محروسة. */
  const readStore = () => { try { return JSON.parse(W.localStorage.getItem(STORE)) || {} } catch (_) { return {} } };
  let state = null, liveState = false;
  function adoptState() {
    const dbg = W.__lifeDebug, live = dbg && dbg.state && typeof dbg.state === 'object' ? dbg.state : null;
    if (live && state === live) return state;
    const stored = readStore(), base = live || state || {
      xp: Math.max(0, stored.xp || 0), level: Math.max(1, stored.level || 1),
      cash: num(stored.cash, 250), popularity: clamp(num(stored.popularity, 0), 0, 1000),
      fitness: clamp(num(stored.fitness, 50), 0, 100), morale: clamp(num(stored.morale, 60), 0, 100),
      done: Array.isArray(stored.done) ? stored.done : []
    };
    // دمج cooldowns المحفوظة (الأحدث يفوز) — تنجو من إعادة التحميل حتى لو أسقطها life-mode
    const areas = (base.areas && typeof base.areas === 'object') ? base.areas : {};
    if (stored.areas && typeof stored.areas === 'object')
      for (const k in stored.areas) areas[k] = Math.max(num(areas[k], 0), num(stored.areas[k], 0));
    base.areas = areas;
    base.areaVisits = (base.areaVisits && typeof base.areaVisits === 'object') ? base.areaVisits
      : (stored.areaVisits && typeof stored.areaVisits === 'object' ? stored.areaVisits : {});
    // حقول إضافية فقط: سلسلة الروتين/الكومبوهات/الهدف الأسبوعي (حفظ قديم يبدأ من الصفر)
    const pick = k => (base[k] && typeof base[k] === 'object') ? base[k]
      : (stored[k] && typeof stored[k] === 'object' ? stored[k] : null);
    base.areaStreak = pick('areaStreak') || { lastDay: '', count: 0, rewardedDay: '' };
    base.areaCombos = pick('areaCombos') || {};
    base.areaWeekly = pick('areaWeekly') || { key: '', visits: 0, distinct: [], rewarded: false };
    state = base; liveState = !!live;
    return state;
  }
  function persist() {
    try {
      // قراءة-دمج-كتابة: لا نمحو أي حقل لا نعرفه (توافق رجعي/أمامي)
      W.localStorage.setItem(STORE, JSON.stringify({ ...readStore(), ...state }));
    } catch (_) { /* تخزين غائب/ممتلئ: اللعبة تكمل */ }
    syncHud();
  }
  function syncHud() { // تحديث سطر الإحصاءات بنفس صيغة life-mode إن وُجد
    try {
      const el = W.document && W.document.getElementById('el6Stats');
      if (el) el.textContent = 'المستوى ' + state.level + ' • XP ' + state.xp + ' • ⭐ شهرة ' + state.popularity +
        ' • 💪 لياقة ' + state.fitness + ' • 😊 معنويات ' + state.morale + ' • ' + (state.done ? state.done.length : 0) + '/4 مهمات';
      const cash = W.document && W.document.getElementById('el6Cash');
      if (cash) cash.textContent = '💰 ' + state.cash;
    } catch (_) {}
  }

  /* ===== Toast: خطاف المنسّق، وإلا عنصر life-mode نفسه، وإلا بديل بسيط ===== */
  let hooks = {}, toastTimer = 0;
  function toast(msg) {
    try {
      if (typeof hooks.toast === 'function') { hooks.toast(msg); return }
      const doc = W.document; if (!doc) return;
      let t = doc.getElementById && doc.getElementById('el6Toast');
      if (!t && doc.body && doc.createElement) {
        t = doc.createElement('div'); t.id = 'el6AreasToast';
        t.style.cssText = 'position:fixed;left:50%;top:43%;transform:translate(-50%,-50%);z-index:9999;background:#071321ed;border:1px solid #35c4ff;border-radius:15px;padding:16px 20px;text-align:center;display:none;max-width:85%;font-weight:800;color:#eaf7ff;font-family:system-ui,Tahoma,sans-serif;direction:rtl';
        doc.body.appendChild(t);
      }
      if (!t) return;
      t.textContent = msg; t.classList && t.classList.add('show'); t.style.display = 'block';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { try { t.classList && t.classList.remove('show'); t.style.display = 'none' } catch (_) {} }, 2600);
    } catch (_) {}
  }

  /* ===== تكامل محروس مع المسيرة S (نفس أسلوب careerApply في life-mode) ===== */
  function careerApply(dEnergy, dMorale) {
    try {
      const cs = (typeof S !== 'undefined') ? S : null; // S العالمية من index.html (قد تكون null)
      if (!cs || typeof cs !== 'object') return null;
      const out = { energy: 0, morale: 0 };
      if (typeof cs.energy === 'number' && dEnergy) { const b = cs.energy; cs.energy = clamp(b + dEnergy, 0, 100); out.energy = Math.round(cs.energy - b) }
      if (typeof cs.morale === 'number' && dMorale) { const b = cs.morale; cs.morale = clamp(b + dMorale, 0, 100); out.morale = Math.round(cs.morale - b) }
      try { if (typeof save === 'function') save() } catch (_) {}
      return out;
    } catch (_) { return null }
  }

  /* ===== التفاعل ===== */
  function cooldownLeft(a, now = Date.now()) {
    const last = num(state.areas[a.id], 0);
    return last ? Math.max(0, a.cool - Math.floor((now - last) / 1000)) : 0;
  }
  const FP_GESTURES = { contract: 'sign', press: 'gesture', home_phone: 'phone', home_study: 'reach',
    home_sleep: 'reach', home_wardrobe: 'reach', home_kitchen: 'reach', home_recovery: 'reach',
    medical: 'reach', trophies: 'gesture', fan_zone: 'gesture', media_studio: 'phone' };
  const fpGesture = id => FP_GESTURES[id] || 'reach';
  /* روتين اليوم: حالة كل منطقة + اقتراح تالٍ مبني على احتياج اللاعب الفعلي */
  function routine(now = Date.now()) {
    adoptState();
    const dayStart = new Date(now); dayStart.setHours(0, 0, 0, 0);
    const list = AREAS.map(a => {
      const last = num(state.areas[a.id], 0), left = cooldownLeft(a, now);
      return { id: a.id, name: a.name, icon: a.icon, action: a.action,
        ready: left === 0, cooldownLeft: left, doneToday: last >= dayStart.getTime(),
        visits: num(state.areaVisits[a.id], 0) };
    });
    const done = list.filter(x => x.doneToday).length;
    let suggest = null;
    const need = [];
    if (num(state.fitness, 70) < 55) need.push('medical', 'home_recovery', 'home_kitchen', 'home_sleep');
    if (num(state.morale, 60) < 45) need.push('trophies', 'home_sleep', 'home_phone');
    if (num(state.popularity, 0) < 120) need.push('press', 'home_phone');
    need.push('home_study', 'home_kitchen', 'press', 'trophies', 'medical');
    // إكمال كومبو اليوم يتقدم على الاقتراح العام
    const todayIds = doneTodayIds(now);
    for (const c of COMBOS) {
      if (state.areaCombos[c.id] === dayKey(now)) continue;
      const missing = c.need.filter(n => !todayIds.includes(n));
      if (missing.length === 1) {
        const it = list.find(x => x.id === missing[0] && x.ready);
        if (it) { suggest = it; break }
      }
    }
    if (!suggest) for (const id of need) { const it = list.find(x => x.id === id && x.ready && !x.doneToday); if (it) { suggest = it; break } }
    if (!suggest) suggest = list.find(x => x.ready) || null;
    return { areas: list, doneToday: done, total: list.length,
      percent: Math.round(done / list.length * 100), suggest,
      streak: { count: num(state.areaStreak.count, 0),
        activeToday: state.areaStreak.rewardedDay === dayKey(now) },
      combos: COMBOS.map(c => ({ id: c.id, name: c.name, icon: c.icon,
        need: c.need.slice(), doneToday: state.areaCombos[c.id] === dayKey(now),
        progress: c.need.filter(n => todayIds.includes(n)).length, of: c.need.length })),
      weekly: weeklyGoal(now) };
  }
  /* إرشاد عربي للمنطقة المقترحة/الأقرب الجاهزة: اتجاه ومسافة من موضع اللاعب */
  function guide(pos) {
    const p = pos || playerPos(); if (!p) return null;
    adoptState();
    const r = routine();
    const targetId = (r.suggest && r.suggest.id) || null;
    const a = byId(targetId) || AREAS[0];
    const dx = a.x - p[0], dz = a.z - p[1], dist = Math.hypot(dx, dz);
    const ns = dz < -1.5 ? 'شمالًا' : dz > 1.5 ? 'جنوبًا' : '';
    const ew = dx < -1.5 ? 'غربًا' : dx > 1.5 ? 'شرقًا' : '';
    const dir = [ns, ew].filter(Boolean).join(' ') || 'هنا تمامًا';
    return { id: a.id, name: a.name, icon: a.icon, distance: Math.round(dist * 10) / 10,
      direction: dir, text: dist <= a.radius ? 'أنت عند ' + a.name + ' — اضغط «تفاعل»'
        : a.icon + ' ' + a.name + ': ' + Math.round(dist) + 'م ' + dir };
  }
  /* ===== روتين أعمق: سلسلة يومية + كومبوهات + هدف أسبوعي (مكافأة مرة واحدة لكلٍّ) ===== */
  const dayKey = (now = Date.now()) => { const d = new Date(now);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() };
  const COMBOS = [
    { id: 'recovery_day', name: 'يوم استشفاء كامل', icon: '🧊', need: ['home_sleep', 'home_kitchen', 'home_recovery'],
      xp: 40, cash: 0, career: { energy: 6, morale: 2 } },
    { id: 'match_ready', name: 'جاهزية مباراة', icon: '⚽', need: ['home_study', 'home_kitchen', 'medical'],
      xp: 45, cash: 0, career: { energy: 3, morale: 4 } },
    { id: 'star_day', name: 'يوم النجم', icon: '⭐', need: ['press', 'fan_zone', 'media_studio'],
      xp: 50, cash: 120, career: { morale: 5 } }
  ];
  function doneTodayIds(now = Date.now()) {
    const start = new Date(now); start.setHours(0, 0, 0, 0);
    return AREAS.filter(a => num(state.areas[a.id], 0) >= start.getTime()).map(a => a.id);
  }
  function weeklyGoal(now = Date.now()) {
    const d = new Date(now), jan1 = new Date(d.getFullYear(), 0, 1);
    const wk = Math.floor((d - jan1) / 6048e5);
    const key = d.getFullYear() + 'w' + wk;
    if (state.areaWeekly.key !== key)
      state.areaWeekly = { key, visits: 0, distinct: [], rewarded: false };
    const target = 14, distinctTarget = 6;
    return { key, visits: state.areaWeekly.visits, target,
      distinct: state.areaWeekly.distinct.length, distinctTarget,
      rewarded: !!state.areaWeekly.rewarded,
      done: state.areaWeekly.visits >= target && state.areaWeekly.distinct.length >= distinctTarget };
  }
  /* يُنادى بعد كل تفاعل ناجح: يمنح مكافآت الكومبو/السلسلة/الأسبوع مرة واحدة ويعيد وصفها */
  function progressSystems(id) {
    const notes = [], today = dayKey(), done = doneTodayIds();
    for (const c of COMBOS) {
      if (state.areaCombos[c.id] === today) continue;
      if (c.need.every(n => done.includes(n))) {
        state.areaCombos[c.id] = today;
        state.xp = num(state.xp, 0) + c.xp;
        if (c.cash) state.cash = num(state.cash, 0) + c.cash;
        const car = careerApply(c.career.energy || 0, c.career.morale || 0);
        notes.push(c.icon + ' كومبو «' + c.name + '» +' + c.xp + ' XP' +
          (c.cash ? ' +' + c.cash + ' 💰' : '') +
          (car && car.energy ? ' طاقة مسيرة +' + car.energy : ''));
      }
    }
    const st = state.areaStreak;
    if (done.length >= 4 && st.rewardedDay !== today) {
      const y = new Date(Date.now() - 864e5);
      const yKey = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
      st.count = st.lastDay === yKey ? num(st.count, 0) + 1 : 1;
      st.lastDay = today; st.rewardedDay = today;
      const bonus = Math.min(120, 30 + st.count * 15); // متناقص السقف: لا زراعة لا نهائية
      state.xp = num(state.xp, 0) + bonus;
      state.cash = num(state.cash, 0) + Math.min(200, st.count * 25);
      notes.push('🔥 سلسلة روتين ' + st.count + ' يوم +' + bonus + ' XP');
    }
    const wg = weeklyGoal();
    state.areaWeekly.visits++;
    if (!state.areaWeekly.distinct.includes(id)) state.areaWeekly.distinct.push(id);
    const wg2 = weeklyGoal();
    if (wg2.done && !state.areaWeekly.rewarded) {
      state.areaWeekly.rewarded = true;
      state.xp = num(state.xp, 0) + 150;
      state.cash = num(state.cash, 0) + 300;
      state.popularity = clamp(num(state.popularity, 0) + 40, 0, 1000);
      notes.push('🏆 هدف الأسبوع اكتمل +150 XP +300 💰');
    }
    return notes;
  }
  function interact(id) {
    try {
      adoptState();
      const a = byId(id);
      if (!a) return { ok: false, reason: 'unknown-area', id };
      // خزانة الملابس: تُفتح واجهة WARDROBE فورًا بلا cooldown ولا مكافآت (تبديل ملابس حر)
      if (a.id === 'home_wardrobe') {
        try {
          const wd = W.WARDROBE;
          if (wd && typeof wd.open === 'function' && wd.open() === true)
            return { ok: true, id, delegated: true, changes: {} };
        } catch (_) { /* واجهة غائبة/معطوبة: الأثر المحفوظ أدناه هو الاحتياط */ }
      }
      const left = cooldownLeft(a);
      if (left > 0) {
        toast('⏳ ' + a.name + ': انتظر ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') + ' قبل تكرار النشاط');
        return { ok: false, reason: 'cooldown', id, cooldownLeft: left };
      }
      state.areas[a.id] = Date.now();
      try{const fp=W.LIFE_FP;if(fp&&fp.showHands)fp.showHands(fpGesture(a.id),{dur:2600})}catch(_){}
      state.areaVisits[a.id] = num(state.areaVisits[a.id], 0) + 1;
      // تفويض اختياري لمشاهد PRESS_PLUS التفصيلية (مؤتمر/عقد) — دفاعي بالكامل
      const opener = a.id === 'press' ? 'openPress' : a.id === 'contract' ? 'openContract' : null;
      if (opener) {
        let handled = false;
        try {
          const pp = W.PRESS_PLUS;
          if (pp && typeof pp[opener] === 'function') {
            const cs = (typeof S !== 'undefined' && S && typeof S === 'object') ? S : null;
            let arg = {};
            if (opener === 'openPress' && cs && W.CAREER_DEPTH && W.CAREER_DEPTH.pressPack) {
              try { arg = { questions: W.CAREER_DEPTH.pressPack(cs) } } catch (_) { arg = {} }
            }
            if (opener === 'openContract' && cs)
              arg = { name: cs.name, wage: cs.wage, years: cs.contract, pos: cs.pos, nat: cs.nat };
            handled = pp[opener](arg) === true;
          }
        } catch (_) { handled = false }
        if (handled) { persist(); return { ok: true, id, delegated: true, changes: {} } }
        // وإلا: الأثر المحفوظ أدناه هو الاحتياط (حتى لو فُتح المشهد دون مكافآت)
      }
      const parts = [], changes = {};
      const bump = (key, delta, label, max) => {
        if (!delta) return;
        const b = num(state[key], 0); state[key] = clamp(b + delta, 0, max);
        const d = Math.round(state[key] - b); changes[key] = d;
        if (d) parts.push(label + ' ' + (d > 0 ? '+' : '') + d);
      };
      bump('fitness', a.life.fitness || 0, '💪 لياقة', 100);
      bump('morale', a.life.morale || 0, '😊 معنويات', 100);
      bump('popularity', a.life.popularity || 0, '⭐ شهرة', 1000);
      if (a.life.cash) { state.cash = num(state.cash, 0) + a.life.cash; changes.cash = a.life.cash; parts.push('💰 +' + a.life.cash) }
      state.xp = num(state.xp, 0) + a.xp; changes.xp = a.xp; parts.push('+' + a.xp + ' XP');
      // ربط عمق المسيرة (سقف أسبوعي هناك): جماهير/إعلام/دراسة/علاج
      const lifeKind = { fan_zone: 'fan', media_studio: 'media', home_study: 'study', medical: 'medical' }[a.id];
      if (lifeKind) {
        try {
          const cs = (typeof S !== 'undefined' && S && typeof S === 'object') ? S : null;
          if (cs && W.CAREER_DEPTH && typeof W.CAREER_DEPTH.applyLife === 'function') {
            const applied = W.CAREER_DEPTH.applyLife(cs, lifeKind);
            if (applied && applied.ok) { changes.depth = applied; parts.push('🎯 أثر مسيرة') }
          }
        } catch (_) { /* غياب العمق لا يكسر المنطقة */ }
      }
      const sysNotes = progressSystems(a.id);
      if (sysNotes.length) { changes.systems = sysNotes; parts.push(...sysNotes) }
      const next = Math.floor(state.xp / 250) + 1, leveled = next > state.level;
      if (leveled) state.level = next;
      persist();
      const car = careerApply(a.career.energy || 0, a.career.morale || 0);
      if (car) changes.career = car;
      let msg = a.icon + ' ' + a.msg + ' • ' + parts.join(' • ');
      if (car && (car.energy || car.morale))
        msg += ' • مسيرة:' + (car.energy ? ' طاقة ' + (car.energy > 0 ? '+' : '') + car.energy : '') +
               (car.morale ? ' معنويات ' + (car.morale > 0 ? '+' : '') + car.morale : '');
      if (leveled) msg += ' • 🎉 مستوى ' + next;
      toast(msg);
      return { ok: true, id, changes, msg, leveled };
    } catch (e) { return { ok: false, reason: 'error', id, error: String(e && e.message || e) } }
  }

  /* ===== الموضع والقرب ===== */
  function playerPos() {
    try {
      if (typeof hooks.pos === 'function') { const p = hooks.pos(); if (p) return p }
      const dbg = W.__lifeDebug;
      if (dbg && typeof dbg.pos === 'function') return dbg.pos();
    } catch (_) {}
    return null;
  }
  function nearest(pos) {
    const p = pos || playerPos(); if (!p) return null;
    let best = null, bd = 1e9;
    for (const a of AREAS) { const d = Math.hypot(p[0] - a.x, p[1] - a.z); if (d < bd) { bd = d; best = a } }
    return best && bd <= best.radius ? { area: best, distance: bd } : null;
  }
  const lifeOpen = () => { try { const r = W.document.getElementById('el6Life'); return !!(r && r.classList.contains('open')) } catch (_) { return false } };

  /* ===== بناء 3D كسول لكل منطقة عند أول اقتراب (لا بناء عند البداية) ===== */
  let THREE = null, scene = null, mats = null, annexBuilt = false;
  const builtMap = {}, rings = {}, beacons = {};
  const mat = (c, r = .8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  function box(parent, x, y, z, w, h, d, material) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
  }
  function cyl(parent, x, y, z, r1, r2, h, material, seg = 14) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), material);
    o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o;
  }
  function textSprite(text, scale = 4.2) { // لافتة عربية بالكانفس — بلا textures خارجية
    const c = W.document.createElement('canvas'); c.width = 640; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(4,18,38,.9)'; g.strokeStyle = '#35c4ff'; g.lineWidth = 5; g.beginPath();
    if (g.roundRect) g.roundRect(8, 18, 624, 92, 26); else g.rect(8, 18, 624, 92);
    g.fill(); g.stroke();
    g.fillStyle = '#eaf7ff'; g.font = '900 42px system-ui,Tahoma,sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 320, 66);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(scale, scale / 5, 1); return sp;
  }
  function signPlane(w, h, draw) {
    const c = W.document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
    draw(c.getContext('2d'), c.width, c.height);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  }
  function makeMats() {
    mats = {
      wall: mat(0x10233f, .72, .08), panel: mat(0x1a3f6e, .6, .12), dark: mat(0x050d1a, .9),
      glass: new THREE.MeshStandardMaterial({ color: 0x2e7fd9, roughness: .25, metalness: .2, emissive: 0x0b3d91, emissiveIntensity: .7 }),
      electric: new THREE.MeshBasicMaterial({ color: 0x35c4ff }),
      gold: mat(0xd7ad55, .35, .55), concrete: mat(0x8d99a6, .95), wood: mat(0x65452f),
      white: mat(0xeef2f5, .6), teal: mat(0x1e9e8a, .6), red: mat(0xc0392b, .6),
      screen: new THREE.MeshStandardMaterial({ color: 0x0a2a4a, emissive: 0x1a6fd4, emissiveIntensity: .9, roughness: .3 })
    };
  }
  function addRing(a, parent) { // حلقة تفاعل نابضة + شعاع + لافتة
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, .1, 8, 28), new THREE.MeshBasicMaterial({ color: a.color }));
    ring.rotation.x = Math.PI / 2; ring.position.set(a.x, .2, a.z); parent.add(ring); rings[a.id] = ring;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.05, .15, 2.5, 10),
      new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: .38 }));
    beam.position.set(a.x, 1.4, a.z); parent.add(beam);
  }
  function ensureAnnexShell(g) { // هيكل ملحق النادي — يُبنى مع أول منطقة ملحق تُقترب
    if (annexBuilt) return; annexBuilt = true;
    box(g, 25.6, .09, 58, 3.4, .18, 16.5, mats.concrete);              // ساحة أمامية
    box(g, 31, 4, 58, 8, 8, 15, mats.wall);                            // جسم المبنى
    box(g, 31, 8.16, 58, 8.6, .32, 15.6, mats.panel);                  // سقف
    box(g, 26.94, 5.7, 58, .14, 1.0, 14.4, mats.glass);                // شريط زجاجي مضيء
    box(g, 26.9, 5.2, 58, .16, .16, 15.2, mats.electric);              // خط الإضاءة الأزرق
    box(g, 26.9, 8.02, 58, .18, .18, 15.4, mats.electric);
    for (const z of [50.6, 65.4]) box(g, 26.92, 4, z, .16, 8, .22, mats.electric);
    const sign = signPlane(13.5, 1.7, (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#041a38'); grad.addColorStop(.5, '#0a3d7d'); grad.addColorStop(1, '#041a38');
      c.fillStyle = grad; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#35c4ff'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#eaf7ff'; c.textAlign = 'center'; c.font = '1000 74px system-ui,Arial,sans-serif';
      c.shadowColor = '#35c4ff'; c.shadowBlur = 26; c.fillText('EL6 • Be a Legend', w / 2, h * .46);
      c.shadowBlur = 0; c.fillStyle = '#9fdcff'; c.font = '800 40px system-ui,Tahoma,sans-serif';
      c.fillText('علاج وتأهيل • مؤتمرات • جوائز • عقود', w / 2, h * .8);
    });
    sign.position.set(26.88, 7.18, 58); sign.rotation.y = -Math.PI / 2; g.add(sign);
    const glow = new THREE.PointLight(0x2f9bff, 18, 26); glow.position.set(24.6, 5, 58); g.add(glow);
    if (Array.isArray(hooks.obstacles)) for (const o of OBSTACLES) hooks.obstacles.push(o);
  }
  function annexBay(g, a) { // مدخل غائر + إطار مضيء لكل مرفق (نفس أسلوب مرافق النادي)
    box(g, 26.93, 1.7, a.z, .16, 3.4, 3.1, mats.dark);
    box(g, 26.88, 3.52, a.z, .18, .18, 3.5, mats.electric);
    for (const dz of [-1.62, 1.62]) box(g, 26.9, 1.7, a.z + dz, .26, 3.4, .3, mats.panel);
    box(g, 26.2, .13, a.z, 1.6, .26, 3.6, mats.concrete);
    const label = textSprite(a.icon + ' ' + a.name); label.position.set(25.6, 4.3, a.z); g.add(label);
  }
  const BUILDERS = {
    sleep(g) { // مصباح سرير + منبه + سجادة + لافتة فوق السرير الحالي
      box(g, -40.1, .45, 54.6, .7, .9, .7, mats.wood);
      cyl(g, -40.1, 1.15, 54.6, .07, .09, .5, mats.dark);
      const shade = cyl(g, -40.1, 1.55, 54.6, .2, .3, .38, new THREE.MeshBasicMaterial({ color: 0xffe6a8 }));
      shade.castShadow = false;
      const lamp = new THREE.PointLight(0xffdca0, 5, 8); lamp.position.set(-40.1, 1.7, 54.6); g.add(lamp);
      box(g, -39.9, 1.02, 53.9, .42, .26, .14, mats.dark);                       // منبه
      box(g, -39.9, 1.02, 53.82, .34, .18, .03, mats.screen);
      box(g, -38.2, .3, 55.1, 3.4, .05, 1.7, mat(0x2a3f6e, .95));               // سجادة زرقاء
      const label = textSprite('🛏️ غرفة النوم', 3.2); label.position.set(-38.2, 2.9, 52.4); g.add(label);
    },
    phone(g) { // طاولة جانبية + هاتف مضيء + تقويم حائط + لوحة رسائل
      cyl(g, -35.6, .4, 52.7, .34, .4, .8, mats.wood);
      box(g, -35.6, .86, 52.7, .24, .05, .42, mats.dark);
      box(g, -35.6, .9, 52.7, .2, .02, .37, mats.screen);                        // شاشة الهاتف
      const cal = signPlane(1.5, 1.9, (c, w, h) => {
        c.fillStyle = '#eaf7ff'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#0a3d7d'; c.fillRect(0, 0, w, h * .2);
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 64px system-ui,Tahoma,sans-serif';
        c.fillText('تقويم المباريات', w / 2, h * .14);
        c.fillStyle = '#35c4ff';
        for (let r = 0; r < 4; r++) for (let col = 0; col < 5; col++)
          if ((r * 5 + col) % 3) c.fillRect(w * .08 + col * w * .17, h * .27 + r * h * .17, w * .13, h * .12);
      });
      cal.position.set(-33.3, 2.5, 50.24); g.add(cal);
      const label = textSprite('📱 المعيشة والهاتف', 3.2); label.position.set(-33.4, 3.1, 52.6); g.add(label);
    },
    study(g) { // مكتب + شاشة تحليل (رسم بياني كانفس) + كرسي + كتب
      box(g, -40.15, .78, 57.8, 1.1, .1, 2.6, mats.wood);
      for (const dz of [-1.15, 1.15]) box(g, -40.15, .38, 57.8 + dz, .95, .76, .12, mats.dark);
      const mon = signPlane(1.9, 1.15, (c, w, h) => {
        c.fillStyle = '#041a38'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#35c4ff'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = '#eaf7ff'; c.textAlign = 'center'; c.font = '900 54px system-ui,Tahoma,sans-serif';
        c.fillText('تحليل الخصم', w / 2, 72);
        const bars = [.45, .7, .55, .9, .65];
        bars.forEach((v, i) => { c.fillStyle = i === 3 ? '#ffd35b' : '#35c4ff'; c.fillRect(w * .14 + i * w * .15, h * .92 - v * h * .55, w * .09, v * h * .55) });
      });
      mon.position.set(-40.45, 1.55, 57.8); mon.rotation.y = Math.PI / 2; g.add(mon);
      box(g, -40.55, 1.55, 57.8, .08, 1.3, 2.05, mats.dark);
      box(g, -39.95, .86, 57.8, .55, .05, 1.1, mats.dark);                       // لوحة مفاتيح
      box(g, -39.3, .5, 57.8, .62, .12, .62, mats.panel);                        // كرسي
      box(g, -39.02, 1.05, 57.8, .12, 1.1, .62, mats.panel);
      cyl(g, -39.3, .25, 57.8, .06, .06, .5, mats.dark);
      [0xc0392b, 0x1a3f6e, 0xd7ad55].forEach((col, i) =>
        box(g, -40.2, .9 + i * .13, 56.85, .5, .12, .38, mat(col, .7)));         // كتب
      const label = textSprite('📊 مكتب التحليل', 3.2); label.position.set(-39.6, 2.9, 57.8); g.add(label);
    },
    wardrobe(g) { // خزانة على الحائط الشرقي + قمصان معلّقة + مرآة
      box(g, -31.45, 1.5, 53.9, .65, 3, 2.6, mats.wood);
      box(g, -31.1, 1.5, 53.9, .06, 2.7, 2.3, mats.dark);                        // تجويف مفتوح
      [0x24558a, 0xe7e9ec, 0xc0392b, 0x17243a].forEach((col, i) =>
        box(g, -31.0, 1.95, 53.15 + i * .5, .1, 1.15, .42, mat(col, .85)));     // قمصان
      box(g, -31.08, 2.62, 53.9, .06, .06, 2.2, mats.gold);                      // علّاقة
      for (let i = 0; i < 3; i++) box(g, -31.08, .55, 53.25 + i * .65, .12, .3, .5, mat([0x10151c, 0xe7e9ec, 0x35c4ff][i], .6)); // أحذية
      box(g, -31.16, 1.7, 55.6, .06, 2.2, .8, mats.glass);                       // مرآة
      const label = textSprite('👔 خزانة الملابس', 3.2); label.position.set(-32.2, 3.3, 53.9); g.add(label);
    },
    kitchen(g) { // كاونتر + ثلاجة + أطباق صحية + لوحة تغذية
      box(g, -34.9, .55, 59.35, 2.6, 1.1, .8, mats.white);
      box(g, -34.9, 1.14, 59.35, 2.7, .08, .9, mats.wood);
      box(g, -36.35, 1.05, 59.3, .75, 2.1, .75, mats.concrete);               // ثلاجة
      box(g, -36.35, 1.5, 58.9, .6, .05, .05, mats.electric);
      [0x7be495, 0xff9b58, 0xffd35b].forEach((col, i) => {
        cyl(g, -35.6 + i * .7, 1.22, 59.3, .22, .16, .1, mats.white);
        const food = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), mat(col, .7));
        food.position.set(-35.6 + i * .7, 1.3, 59.3); food.scale.y = .55; g.add(food);
      });
      const board = signPlane(1.7, 1.1, (c, w, h) => {
        c.fillStyle = '#eaf7ff'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#14532d'; c.textAlign = 'center'; c.font = '900 58px system-ui,Tahoma,sans-serif';
        c.fillText('تغذية البطل 🥗', w / 2, h * .3);
        c.font = '800 44px system-ui,Tahoma,sans-serif'; c.fillStyle = '#1e9e57';
        c.fillText('بروتين • ماء • نوم', w / 2, h * .62);
        c.fillStyle = '#0a3d7d'; c.fillText('قبل المباراة: كربوهيدرات', w / 2, h * .86);
      });
      board.position.set(-34.9, 2.35, 59.72); board.rotation.y = Math.PI; g.add(board);
      const label = textSprite('🥗 مطبخ التغذية', 3.2); label.position.set(-34.9, 3.25, 58.3); g.add(label);
    },
    recovery(g) { // حوض ثلج + بساط تمدد + مناشف
      cyl(g, -32.3, .45, 59.15, .85, .7, .9, mats.white, 20);
      const ice = cyl(g, -32.3, .92, 59.15, .76, .76, .07,
        new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: .85, roughness: .2 }), 20);
      ice.castShadow = false;
      for (let i = 0; i < 7; i++) {
        const cube = box(g, -32.3 + Math.cos(i * 2.4) * .45, .99, 59.15 + Math.sin(i * 2.4) * .45,
          .16, .1, .16, mat(0xeaf7ff, .3));
        cube.rotation.y = i * .7;
      }
      box(g, -32.3, .06, 57.55, 1.7, .07, .75, mat(0x24558a, .95));            // بساط تمدد
      box(g, -31.25, .8, 58.6, .45, 1.6, .35, mats.wood);                      // رف مناشف
      [0xe7e9ec, 0x35c4ff, 0x7be495].forEach((col, i) =>
        box(g, -31.25, .45 + i * .42, 58.6, .4, .3, .3, mat(col, .9)));
      const label = textSprite('🧊 ركن الاستشفاء', 3.2); label.position.set(-32.3, 2.9, 58.2); g.add(label);
    },
    medical(g, a) { // سرير علاج + صليب طبي + حامل محاليل + خزانة أدوية
      annexBay(g, a);
      box(g, 26.45, .62, a.z - .7, .95, .22, 2.1, mats.white);
      box(g, 26.45, .45, a.z - .7, .8, .35, 1.9, mats.teal);
      box(g, 26.45, .82, a.z - 1.45, .7, .18, .45, mats.white);                  // وسادة
      cyl(g, 26.55, 1.05, a.z + .75, .035, .035, 2.1, mats.concrete);            // حامل محاليل
      box(g, 26.55, 1.95, a.z + .75, .16, .34, .08, mats.glass);
      box(g, 26.7, 1.15, a.z + 1.25, .5, 2.3, .6, mats.white);                   // خزانة
      const cross = signPlane(.95, .95, (c, w, h) => {
        c.fillStyle = '#eaf7ff'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#1e9e57'; c.fillRect(w * .4, h * .14, w * .2, h * .72); c.fillRect(w * .14, h * .4, w * .72, h * .2);
      });
      cross.position.set(26.82, 2.75, a.z - .7); cross.rotation.y = -Math.PI / 2; g.add(cross);
    },
    press(g, a) { // خلفية مؤتمرات EL6 + مكتب + ميكروفونات + كاميرا
      annexBay(g, a);
      const backdrop = signPlane(3, 2.5, (c, w, h) => {
        c.fillStyle = '#0a3d7d'; c.fillRect(0, 0, w, h);
        c.textAlign = 'center';
        for (let r = 0; r < 4; r++) for (let col = 0; col < 3; col++) {
          c.fillStyle = (r + col) % 2 ? '#35c4ff' : '#eaf7ff';
          c.font = '1000 62px system-ui,Arial,sans-serif';
          c.fillText('EL6', w * (.2 + col * .3), h * (.2 + r * .24));
        }
      });
      backdrop.position.set(26.8, 1.75, a.z); backdrop.rotation.y = -Math.PI / 2; g.add(backdrop);
      box(g, 26.35, .78, a.z, .7, .12, 2.6, mats.panel);                         // مكتب المؤتمر
      for (const dz of [-1.1, 1.1]) box(g, 26.35, .38, a.z + dz, .6, .76, .12, mats.dark);
      for (const dz of [-.8, 0, .8]) {                                           // ميكروفونات
        const mic = cyl(g, 26.2, 1.12, a.z + dz, .025, .025, .55, mats.dark);
        mic.rotation.z = .5;
        const head = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), mats.red);
        head.position.set(26.05, 1.38, a.z + dz); g.add(head);
      }
      box(g, 24.7, 1.25, a.z + 1.5, .42, .3, .55, mats.dark);                    // كاميرا تلفزيونية
      cyl(g, 24.7, .6, a.z + 1.5, .04, .04, 1.1, mats.dark);
      box(g, 24.45, 1.25, a.z + 1.5, .12, .18, .3, mats.glass);
    },
    trophies(g, a) { // رفوف كؤوس ذهبية + واجهة زجاجية
      annexBay(g, a);
      box(g, 26.65, 1.5, a.z, .55, 3, 2.9, mats.wood);
      for (const y of [.75, 1.6, 2.45]) box(g, 26.35, y, a.z, .5, .08, 2.7, mats.gold);
      const cup = (z, y, s) => {
        cyl(g, 26.35, y + .16 * s, z, .05 * s, .09 * s, .3 * s, mats.gold);
        cyl(g, 26.35, y + .52 * s, z, .17 * s, .08 * s, .42 * s, mats.gold, 16);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(.09 * s, 12, 10), mats.gold);
        ball.position.set(26.35, y + .82 * s, z); g.add(ball);
      };
      cup(a.z - .9, .79, 1); cup(a.z, .79, 1.25); cup(a.z + .9, .79, .9);
      cup(a.z - .55, 1.64, .85); cup(a.z + .55, 1.64, 1.05); cup(a.z, 2.49, 1.35);
      const caseGlass = box(g, 26.05, 1.5, a.z, .05, 2.9, 2.85,
        new THREE.MeshStandardMaterial({ color: 0x9fdcff, transparent: true, opacity: .22, roughness: .15, metalness: .1 }));
      caseGlass.castShadow = false; // زجاج عرض شفاف يُظهر الكؤوس
    },
    contract(g, a) { // مكتب توقيع + عقد وقلم + قميص مؤطّر + نبتة
      annexBay(g, a);
      box(g, 26.3, .8, a.z, .95, .12, 2.2, mats.wood);
      for (const dz of [-.95, .95]) box(g, 26.3, .4, a.z + dz, .85, .8, .12, mats.dark);
      const paper = box(g, 26.25, .88, a.z, .55, .02, .8, mats.white);           // ورقة العقد
      paper.rotation.y = .18;
      box(g, 26.25, .9, a.z, .4, .012, .06, mats.panel);
      const pen = cyl(g, 26.05, .92, a.z + .55, .025, .025, .42, mats.gold);
      pen.rotation.x = Math.PI / 2; pen.rotation.z = .4;
      box(g, 26.85, .55, a.z - .6, .55, .12, .55, mats.panel);                   // كرسي الإدارة
      box(g, 27.05, 1.15, a.z - .6, .12, 1.25, .55, mats.panel);
      const jersey = signPlane(1.05, 1.3, (c, w, h) => {
        c.fillStyle = '#041a38'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#d7ad55'; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24);
        c.fillStyle = '#24558a'; c.beginPath();
        c.moveTo(w * .32, h * .2); c.lineTo(w * .68, h * .2); c.lineTo(w * .86, h * .38);
        c.lineTo(w * .72, h * .48); c.lineTo(w * .72, h * .82); c.lineTo(w * .28, h * .82);
        c.lineTo(w * .28, h * .48); c.lineTo(w * .14, h * .38); c.closePath(); c.fill();
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '1000 120px system-ui,Arial,sans-serif';
        c.fillText('6', w / 2, h * .68);
      });
      jersey.position.set(26.84, 2.35, a.z + .85); jersey.rotation.y = -Math.PI / 2; g.add(jersey);
      cyl(g, 26.5, .3, a.z - 1.35, .24, .3, .6, mat(0x9b593b));                  // نبتة
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 1), mat(0x327b50));
      leaf.position.set(26.5, .95, a.z - 1.35); leaf.castShadow = true; g.add(leaf);
    },
    fan(g, a) { // كشك توقيعات على الساحة: طاولة + حاجز جماهير + لافتة + أعلام
      box(g, a.x + .9, .55, a.z, .8, 1.1, 2.6, mats.panel);
      box(g, a.x + .9, 1.14, a.z, .95, .08, 2.8, mats.white);
      for (const dz of [-1.3, 1.3]) cyl(g, a.x - .7, .5, a.z + dz, .05, .05, 1, mats.concrete);
      box(g, a.x - .7, .92, a.z, .05, .08, 2.6, mat(0xff7ab8, .6));
      const sign = signPlane(2.6, .8, (c, w, h) => {
        c.fillStyle = '#2a0a2e'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ff7ab8'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = '#ffe6f4'; c.textAlign = 'center'; c.font = '900 64px system-ui,Tahoma,sans-serif';
        c.fillText('🧣 منطقة الجماهير', w / 2, h * .62);
      });
      sign.position.set(a.x + 1.35, 2.2, a.z); sign.rotation.y = -Math.PI / 2; g.add(sign);
      for (const dz of [-1, 0, 1]) { // أعلام صغيرة
        cyl(g, a.x + 1.2, 1.6, a.z + dz, .03, .03, 2.2, mats.concrete);
        box(g, a.x + 1.2, 2.5, a.z + dz + .28, .04, .45, .55, mat([0x35c4ff, 0xffd35b, 0xff7ab8][dz + 1], .7));
      }
    },
    media(g, a) { // استوديو محتوى: خلفية بنفسجية + إضاءة حلقية + كاميرا على حامل
      box(g, a.x + 1.25, 1.5, a.z, .25, 3, 3, mat(0x2a1650, .7));
      const sign = signPlane(2.7, .85, (c, w, h) => {
        const grad = c.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, '#2a1650'); grad.addColorStop(1, '#5b2ea6');
        c.fillStyle = grad; c.fillRect(0, 0, w, h);
        c.fillStyle = '#f1e8ff'; c.textAlign = 'center'; c.font = '900 60px system-ui,Tahoma,sans-serif';
        c.fillText('🎬 استوديو EL6', w / 2, h * .62);
      });
      sign.position.set(a.x + 1.1, 2.45, a.z); sign.rotation.y = -Math.PI / 2; g.add(sign);
      const ringLight = new THREE.Mesh(new THREE.TorusGeometry(.42, .05, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xffffff }));
      ringLight.position.set(a.x + .35, 1.65, a.z); ringLight.rotation.y = Math.PI / 2; g.add(ringLight);
      cyl(g, a.x + .35, .7, a.z, .04, .04, 1.4, mats.dark);
      box(g, a.x - .55, 1.3, a.z + .9, .4, .28, .5, mats.dark);          // كاميرا
      cyl(g, a.x - .55, .6, a.z + .9, .04, .04, 1.1, mats.dark);
      box(g, a.x - .82, 1.3, a.z + .9, .12, .16, .28, mats.glass);
      box(g, a.x + .7, .45, a.z - 1.15, .7, .9, .7, mats.wood);          // صندوق معدات
    }
  };
  const ANNEX = new Set(['medical', 'press', 'trophies', 'contract', 'fan_zone', 'media_studio']);
  function buildArea(a) {
    if (!scene || !THREE || builtMap[a.id]) return false;
    builtMap[a.id] = true; // العلم قبل البناء: لا تكرار أبدًا
    try {
      if (!mats) makeMats();
      const g = new THREE.Group(); scene.add(g);
      if (ANNEX.has(a.id)) ensureAnnexShell(g);
      BUILDERS[a.kind](g, a);
      addRing(a, g);
      if (beacons[a.id]) { scene.remove(beacons[a.id]); delete beacons[a.id] }
      return true;
    } catch (e) { try { console.warn('life-areas build', a.id, e) } catch (_) {} return false }
  }
  function placeBeacons() { // علامات إرشادية رخيصة للملحق فقط (كـ clubBeacon) حتى أول اقتراب
    if (!scene || !THREE) return;
    for (const a of AREAS) {
      if (!ANNEX.has(a.id) || builtMap[a.id] || beacons[a.id]) continue;
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, .12, 8, 28), new THREE.MeshBasicMaterial({ color: a.color }));
      ring.rotation.x = Math.PI / 2; ring.position.y = .18; g.add(ring);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.06, .18, 3, 10),
        new THREE.MeshBasicMaterial({ color: a.color, transparent: true, opacity: .4 }));
      beam.position.y = 1.6; g.add(beam);
      g.position.set(a.x, 0, a.z); scene.add(g); beacons[a.id] = g;
    }
  }
  function onScene(s) { // مشهد جديد (كل فتح لوضع الحياة يبني عالمًا جديدًا): إعادة ضبط البناء
    if (!s || s === scene) return;
    scene = s; annexBuilt = false; mats = null;
    for (const k in builtMap) delete builtMap[k];
    for (const k in rings) delete rings[k];
    for (const k in beacons) delete beacons[k];
    placeBeacons();
  }

  /* ===== حلقة خفيفة: بناء كسول عند الاقتراب + نبض الحلقات + تلميح عند الدخول ===== */
  const inside = new Set();
  let rafOn = false;
  function tick() {
    try {
      adoptState();
      if (typeof hooks.scene === 'function') onScene(hooks.scene());
      const p = playerPos(); if (!p) return;
      for (const a of AREAS) {
        const d = Math.hypot(p[0] - a.x, p[1] - a.z);
        if (!builtMap[a.id] && d < 17) buildArea(a); // أول اقتراب فقط
        if (d <= a.radius && !inside.has(a.id)) {
          inside.add(a.id);
          const left = cooldownLeft(a);
          toast(left > 0 ? '⏳ ' + a.name + ': متاح بعد ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
                         : '📍 ' + a.action + ' — اضغط زر «تفاعل»');
        } else if (d > a.radius + .6) inside.delete(a.id);
      }
      const t = performance.now();
      for (const id in rings) { rings[id].rotation.z += .012; rings[id].scale.setScalar(1 + Math.sin(t * .0035) * .07) }
      for (const id in beacons) { beacons[id].rotation.y += .01; beacons[id].scale.setScalar(1 + Math.sin(t * .003) * .05) }
    } catch (_) {}
  }
  function loop() {
    if (!lifeOpen()) { rafOn = false; return }
    tick();
    if (typeof W.requestAnimationFrame === 'function') W.requestAnimationFrame(loop); else rafOn = false;
  }
  try { // مراقبة فتح وضع الحياة دون لمس life-mode
    const timer = setInterval(() => { if (!rafOn && lifeOpen()) { rafOn = true; loop() } }, 400);
    if (timer && typeof timer.unref === 'function') timer.unref();
  } catch (_) {}
  try { // اعتراض زر التفاعل عند الوقوف على نقطة منطقة (قبل معالج life-mode)
    if (W.document && W.document.addEventListener) W.document.addEventListener('click', e => {
      try {
        if (!lifeOpen()) return;
        const btn = e.target && e.target.closest ? e.target.closest('#el6Action') : null;
        if (!btn) return;
        const n = nearest(); if (!n) return;
        e.stopPropagation(); e.preventDefault();
        interact(n.area.id);
      } catch (_) {}
    }, true);
  } catch (_) {}

  /* ===== تحميل three كسولًا والتقاط مشهد الحياة دون تعديل life-mode ===== */
  (async () => {
    try {
      THREE = await import('three');
      const proto = THREE.WebGLRenderer && THREE.WebGLRenderer.prototype;
      if (proto && !proto.__el6AreasPatched) {
        const orig = proto.render;
        proto.render = function (s, c) {
          try { if (this.domElement && this.domElement.id === 'el6World') onScene(s) } catch (_) {}
          return orig.call(this, s, c);
        };
        proto.__el6AreasPatched = true;
      }
    } catch (_) { THREE = null; /* بلا three: المنطق والحفظ يعملان، البناء البصري فقط يتوقف */ }
  })();

  adoptState();
  W.LIFE_AREAS = {
    version: 'el6-life-areas-3',
    areas: () => AREAS.map(a => ({ ...a, life: { ...a.life }, career: { ...a.career }, built: !!builtMap[a.id], cooldownLeft: cooldownLeft(a) })),
    built: () => AREAS.filter(a => builtMap[a.id]).map(a => a.id),
    interact,
    state: () => state,
    nearest: () => { const n = nearest(); return n ? { id: n.area.id, name: n.area.name, distance: n.distance } : null },
    tryInteract: () => { const n = nearest(); if (!n) return false; interact(n.area.id); return true },
    actionLabel: () => { const n = nearest(); return n ? n.area.action : null },
    obstacles: () => OBSTACLES.map(o => ({ ...o })),
    attach: h => { if (h && typeof h === 'object') hooks = { ...hooks, ...h }; return W.LIFE_AREAS },
    tick, routine, guide, fpGesture,
    build: id => { const a = byId(id); return a ? buildArea(a) : false } // بناء فوري (اختبار/تشخيص)
  };
})();
