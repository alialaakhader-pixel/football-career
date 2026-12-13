/* EL6 Wardrobe — سكنات وملابس (خزانة ملابس اللاعب). وحدة مستقلة بلا أصول خارجية:
   كل الألوان والنقوش مولّدة SVG/CSS (لا شعارات محمية).
   التحميل: <script src="wardrobe.js"></script> بعد سكربت index.html الرئيسي
   (ليقرأ U.coins / S.fame الحية إن وُجدت؛ وبدونها يعمل دفاعيًا من localStorage).
   الحفظ: el6_wardrobe_v1 {v, equipped:{slot:itemId|null}, owned:[itemId]} — ترحيل آمن.
   الفتح: قطع مجانية + قطع بعملات U.coins (legend_ut_v1، خصم عبر saveU إن وُجدت)
          + قطع prestige بشهرة المسيرة S.fame أو شعبية الحياة el6_life_v1.popularity.
   API: window.WARDROBE { open(), close(), getOutfit(), equip(id), buy(id),
        isUnlocked(id), unlockInfo(id), catalog(), previewSVG(), thumbSVG(id),
        onChange(fn), sanitize(raw) } + حدث window 'wardrobe:change' (detail=getOutfit()).
   تجهيز قميص مباراة يحدّث AVATAR.kit في legend_av_v1 (لون طقم المباراة/المعاينة). */
(() => {
  'use strict';
  const W = globalThis;
  const STORE = 'el6_wardrobe_v1', AVK = 'legend_av_v1', UK = 'legend_ut_v1', LIFEK = 'el6_life_v1';
  const num = (v, d) => Number.isFinite(v) ? v : d;
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) ? v : d;

  /* ===== التصنيفات والخانات ===== */
  const CATEGORIES = [
    { id: 'match', name: 'قمصان مباراة', icon: '⚽' },
    { id: 'tee', name: 'تيشيرتات', icon: '👕' },
    { id: 'hoodie', name: 'هودي', icon: '🧥' },
    { id: 'suit', name: 'بدلات مؤتمر', icon: '🤵' },
    { id: 'training', name: 'ملابس تدريب', icon: '🏃' },
    { id: 'bottom', name: 'بناطيل وشورتات', icon: '👖' },
    { id: 'shoes', name: 'أحذية', icon: '👟' },
    { id: 'accessories', name: 'إكسسوارات', icon: '🧢' }
  ];
  const SLOTS = ['top', 'bottom', 'shoes', 'head', 'face', 'wrist', 'bag'];
  const OPTIONAL = { head: 1, face: 1, wrist: 1, bag: 1 }; // خانات يمكن تركها فارغة
  const TOP_CATS = { match: 1, tee: 1, hoodie: 1, suit: 1, training: 1 };

  /* ===== الكتالوج =====
     colors: primary أساسي، secondary للنقشة، accent لمسات (ياقة/ربطة/خطوط).
     pattern: solid|stripes|hoops|halves|gradient|dots|check|camo|bolt
     unlock: {} مجاني | {coins:n} شراء | {fame:n} شهرة مسيرة | {pop:n} شعبية حياة */
  const it = (id, cat, slot, name, primary, secondary, accent, pattern, unlock, kind) =>
    ({ id, cat, slot, name, colors: { primary, secondary, accent }, pattern: pattern || 'solid', unlock: unlock || {}, kind: kind || cat });
  const CATALOG = [
    // --- قمصان مباراة ---
    it('match_home', 'match', 'top', 'قميص الأساسي الكحلي', '#123a8f', '#35c4ff', '#ffd23f', 'stripes'),
    it('match_away', 'match', 'top', 'قميص الاحتياطي الأبيض', '#f2f5f9', '#123a8f', '#35c4ff', 'hoops'),
    it('match_red', 'match', 'top', 'قميص اللهب الأحمر', '#c81e2b', '#7d0f1a', '#ffffff', 'gradient', { coins: 600 }),
    it('match_green', 'match', 'top', 'قميص النسر الأخضر', '#0d7a3e', '#ffffff', '#ffd23f', 'halves', { coins: 600 }),
    it('match_gold', 'match', 'top', 'قميص الأسطورة الذهبي', '#c9962a', '#5a3c00', '#fff3c4', 'bolt', { fame: 25 }),
    it('match_neon', 'match', 'top', 'قميص النيون الليلي', '#0a0f2e', '#ff4fd8', '#5cf2ff', 'bolt', { coins: 1800 }),
    // --- تيشيرتات ---
    it('tee_white', 'tee', 'top', 'تيشيرت أبيض كلاسيك', '#f5f7fa', '#d7dee8', '#123a8f', 'solid'),
    it('tee_black', 'tee', 'top', 'تيشيرت أسود', '#15181f', '#2a2f3a', '#35c4ff', 'solid'),
    it('tee_sunset', 'tee', 'top', 'تيشيرت الغروب', '#ff7a3c', '#c81e5b', '#ffe9a8', 'gradient', { coins: 350 }),
    it('tee_dots', 'tee', 'top', 'تيشيرت النقط', '#1d6fd1', '#ffffff', '#ffd23f', 'dots', { coins: 350 }),
    it('tee_camo', 'tee', 'top', 'تيشيرت تمويه', '#4a5d3a', '#2e3d24', '#8fa876', 'camo', { pop: 120 }),
    // --- هودي ---
    it('hoodie_navy', 'hoodie', 'top', 'هودي كحلي', '#16294d', '#0d1830', '#35c4ff', 'solid'),
    it('hoodie_grey', 'hoodie', 'top', 'هودي رمادي', '#8b97a6', '#6b7684', '#ffffff', 'solid', { coins: 450 }),
    it('hoodie_purple', 'hoodie', 'top', 'هودي بنفسجي', '#5b2ea6', '#3c1c73', '#c9a8ff', 'gradient', { coins: 800 }),
    it('hoodie_star', 'hoodie', 'top', 'هودي النجم', '#101828', '#ffd23f', '#35c4ff', 'dots', { fame: 12 }),
    // --- بدلات مؤتمر (accent = لون الربطة) ---
    it('suit_navy', 'suit', 'top', 'بدلة كحلية وربطة سماوية', '#14264a', '#f5f7fa', '#35c4ff', 'solid'),
    it('suit_black', 'suit', 'top', 'بدلة سوداء وربطة حمراء', '#14161c', '#f5f7fa', '#c81e2b', 'solid', { coins: 900 }),
    it('suit_grey', 'suit', 'top', 'بدلة رمادية وربطة كحلية', '#5d6875', '#f5f7fa', '#123a8f', 'solid', { coins: 900 }),
    it('suit_burgundy', 'suit', 'top', 'بدلة عنابية وربطة ذهبية', '#5e1224', '#f7ead9', '#d7ad55', 'solid', { coins: 1600 }),
    it('suit_white', 'suit', 'top', 'بدلة بيضاء وربطة سوداء', '#eef1f5', '#ffffff', '#14161c', 'solid', { fame: 40 }),
    // --- ملابس تدريب ---
    it('train_blue', 'training', 'top', 'طقم تدريب أزرق', '#1d6fd1', '#0d3a73', '#ffffff', 'stripes'),
    it('train_orange', 'training', 'top', 'طقم تدريب برتقالي', '#ff7a1a', '#8f3d00', '#ffffff', 'hoops', { coins: 400 }),
    it('train_mint', 'training', 'top', 'طقم تدريب نعناعي', '#1e9e8a', '#0b4f44', '#d8fff4', 'gradient', { coins: 700 }),
    it('train_elite', 'training', 'top', 'طقم النخبة الأسود', '#101318', '#35c4ff', '#ffd23f', 'bolt', { pop: 300 }),
    // --- بناطيل وشورتات ---
    it('bottom_jeans', 'bottom', 'bottom', 'جينز أزرق', '#2a4a7f', '#1c3358', '#d7dee8', 'solid', {}, 'pants'),
    it('bottom_black', 'bottom', 'bottom', 'بنطلون أسود', '#191c22', '#0e1013', '#35c4ff', 'solid', {}, 'pants'),
    it('bottom_shorts_white', 'bottom', 'bottom', 'شورت مباراة أبيض', '#f2f5f9', '#d7dee8', '#123a8f', 'solid', {}, 'shorts'),
    it('bottom_shorts_navy', 'bottom', 'bottom', 'شورت كحلي', '#123a8f', '#0a2358', '#ffd23f', 'stripes', { coins: 300 }, 'shorts'),
    it('bottom_chino', 'bottom', 'bottom', 'تشينو بيج', '#c9b18c', '#a98f66', '#5a4632', 'solid', { coins: 500 }, 'pants'),
    it('bottom_track', 'bottom', 'bottom', 'بنطلون تريننج بخط', '#16294d', '#35c4ff', '#ffffff', 'stripes', { coins: 650 }, 'pants'),
    // --- أحذية ---
    it('shoes_white', 'shoes', 'shoes', 'سنيكر أبيض', '#f5f7fa', '#d7dee8', '#35c4ff', 'solid'),
    it('shoes_boots_blue', 'shoes', 'shoes', 'حذاء مباراة أزرق', '#1d6fd1', '#0d3a73', '#ffd23f', 'bolt'),
    it('shoes_red', 'shoes', 'shoes', 'سنيكر أحمر', '#c81e2b', '#7d0f1a', '#ffffff', 'solid', { coins: 550 }),
    it('shoes_gold', 'shoes', 'shoes', 'حذاء ذهبي', '#d7ad55', '#8a6a1f', '#fff3c4', 'gradient', { coins: 1500 }),
    it('shoes_black_formal', 'shoes', 'shoes', 'حذاء كلاسيك أسود', '#14161c', '#2a2f3a', '#8b97a6', 'solid', { coins: 700 }),
    it('shoes_neon', 'shoes', 'shoes', 'حذاء نيون', '#39ff88', '#0a7a44', '#0a0f2e', 'bolt', { fame: 18 }),
    // --- إكسسوارات ---
    it('cap_navy', 'accessories', 'head', 'كاب كحلي', '#14264a', '#0d1830', '#35c4ff', 'solid', {}, 'cap'),
    it('cap_red', 'accessories', 'head', 'كاب أحمر', '#c81e2b', '#7d0f1a', '#ffffff', 'solid', { coins: 300 }, 'cap'),
    it('cap_gold', 'accessories', 'head', 'كاب البطل الذهبي', '#c9962a', '#5a3c00', '#fff3c4', 'solid', { pop: 200 }, 'cap'),
    it('glasses_black', 'accessories', 'face', 'نظارة شمسية سوداء', '#14161c', '#2a2f3a', '#35c4ff', 'solid', { coins: 450 }, 'glasses'),
    it('glasses_mirror', 'accessories', 'face', 'نظارة مرآة سماوية', '#35c4ff', '#1d6fd1', '#ffffff', 'gradient', { coins: 950 }, 'glasses'),
    it('watch_sport', 'accessories', 'wrist', 'ساعة رياضية', '#16294d', '#35c4ff', '#ffffff', 'solid', { coins: 600 }, 'watch'),
    it('watch_luxury', 'accessories', 'wrist', 'ساعة فاخرة ذهبية', '#d7ad55', '#5a3c00', '#fff3c4', 'solid', { coins: 2200 }, 'watch'),
    it('bag_backpack', 'accessories', 'bag', 'حقيبة ظهر رياضية', '#1d6fd1', '#0d3a73', '#ffd23f', 'stripes', { coins: 500 }, 'bag'),
    it('bag_duffel', 'accessories', 'bag', 'حقيبة نادي سوداء', '#191c22', '#35c4ff', '#ffffff', 'stripes', { coins: 1100 }, 'bag')
  ];
  const byId = {};
  CATALOG.forEach(i => { byId[i.id] = i });
  const DEFAULTS = { top: 'match_home', bottom: 'bottom_jeans', shoes: 'shoes_white', head: null, face: null, wrist: null, bag: null };

  /* ===== التخزين والترحيل الآمن ===== */
  const store = () => { try { return W.localStorage || null } catch (_) { return null } };
  const readJSON = k => { try { const s = store(); return s ? JSON.parse(s.getItem(k)) : null } catch (_) { return null } };
  function sanitize(raw) {
    const out = { v: 1, equipped: { ...DEFAULTS }, owned: [] };
    if (!isObj(raw)) return out;
    const eq = isObj(raw.equipped) ? raw.equipped : isObj(raw.outfit) ? raw.outfit : isObj(raw.slots) ? raw.slots : raw;
    for (const slot of SLOTS) {
      const v = eq[slot];
      if (v == null) { if (OPTIONAL[slot]) out.equipped[slot] = null; continue }
      const item = typeof v === 'string' ? byId[v] : null;
      if (item && item.slot === slot) out.equipped[slot] = item.id;
      // معرف مجهول/خانة خاطئة: يبقى الافتراضي (لا انهيار)
    }
    const ownedRaw = Array.isArray(raw.owned) ? raw.owned : Array.isArray(raw.purchased) ? raw.purchased : [];
    out.owned = [...new Set(ownedRaw.filter(id => typeof id === 'string' && byId[id]))];
    // المُجهَّز حاليًا يُعدّ مملوكًا دائمًا (ترحيل/جدّية: لا يُنزع عن اللاعب ما يلبسه)
    for (const slot of SLOTS) { const id = out.equipped[slot]; if (id && !out.owned.includes(id)) out.owned.push(id) }
    return out;
  }
  let state = null;
  function load() {
    if (state) return state;
    const raw = readJSON(STORE);
    state = sanitize(raw);
    if (!isObj(raw)) { // أول مرة: طابق لون طقم AVATAR الحالي مع أقرب قميص مباراة مجاني/مملوك
      const av = readJSON(AVK), kit = av && hex(av.kit, null);
      if (kit) {
        const m = CATALOG.find(i => i.cat === 'match' && i.colors.primary.toLowerCase() === kit.toLowerCase());
        if (m) { state.equipped.top = m.id; if (!state.owned.includes(m.id)) state.owned.push(m.id) }
      }
    }
    return state;
  }
  function persist() {
    try { const s = store(); if (s) s.setItem(STORE, JSON.stringify(state)) } catch (_) { /* ممتلئ/غائب: اللعبة تكمل */ }
  }

  /* ===== الاقتصاد والتقدم (قراءة حية دفاعية) ===== */
  function liveU() { try { return (typeof U !== 'undefined' && isObj(U)) ? U : null } catch (_) { return null } }
  function coins() {
    const u = liveU(); if (u && Number.isFinite(u.coins)) return Math.max(0, Math.floor(u.coins));
    const saved = readJSON(UK); return saved && Number.isFinite(saved.coins) ? Math.max(0, Math.floor(saved.coins)) : null;
  }
  function spendCoins(price) { // true عند نجاح الخصم مرة واحدة فقط
    const u = liveU();
    if (u && Number.isFinite(u.coins)) {
      if (u.coins < price) return false;
      u.coins -= price;
      try { if (typeof saveU === 'function') saveU(); else { const s = store(); if (s) s.setItem(UK, JSON.stringify(u)) } } catch (_) {}
      return true;
    }
    const saved = readJSON(UK);
    if (isObj(saved) && Number.isFinite(saved.coins) && saved.coins >= price) {
      saved.coins -= price; // دمج: بقية حقول legend_ut_v1 كما هي
      try { const s = store(); if (s) s.setItem(UK, JSON.stringify(saved)) } catch (_) {}
      return true;
    }
    return false;
  }
  function fame() {
    try { const s = (typeof S !== 'undefined') ? S : null; if (isObj(s) && Number.isFinite(s.fame)) return Math.max(0, s.fame) } catch (_) {}
    return 0;
  }
  function popularity() {
    try { const d = W.__lifeDebug; if (d && isObj(d.state) && Number.isFinite(d.state.popularity)) return Math.max(0, d.state.popularity) } catch (_) {}
    const life = readJSON(LIFEK);
    return life && Number.isFinite(life.popularity) ? Math.max(0, life.popularity) : 0;
  }

  function unlockInfo(id) {
    const item = byId[id];
    if (!item) return { ok: false, reason: 'unknown-item', id };
    load();
    const u = item.unlock || {};
    const base = { id, owned: state.owned.includes(id), price: u.coins || 0 };
    if (base.owned || (!u.coins && !u.fame && !u.pop))
      return { ...base, unlocked: true, kind: 'free', msg: base.owned && u.coins ? 'مملوكة ✔' : 'متاحة' };
    if (u.coins) {
      const c = coins();
      return { ...base, unlocked: false, kind: 'coins', coins: c, affordable: c != null && c >= u.coins,
        msg: c == null ? 'تحتاج 🪙 ' + u.coins + ' (ابدأ اللعب لجمع العملات)'
          : c >= u.coins ? 'اشترِ بـ 🪙 ' + u.coins : 'تحتاج 🪙 ' + u.coins + ' — معك ' + c };
    }
    if (u.fame) {
      const f = fame();
      return { ...base, unlocked: f >= u.fame, kind: 'fame', need: u.fame, have: f,
        msg: f >= u.fame ? 'فُتحت بشهرتك ⭐' : 'تُفتح عند شهرة مسيرة ⭐ ' + u.fame + ' — شهرتك الآن ' + f };
    }
    const p = popularity();
    return { ...base, unlocked: p >= u.pop, kind: 'pop', need: u.pop, have: p,
      msg: p >= u.pop ? 'فُتحت بشعبيتك 🌟' : 'تُفتح عند شعبية حياة 🌟 ' + u.pop + ' — شعبيتك الآن ' + p };
  }
  const isUnlocked = id => { const i = unlockInfo(id); return !!(i && i.unlocked) };

  /* ===== أحداث التغيير ===== */
  const listeners = [];
  function emit() {
    const outfit = getOutfit();
    listeners.slice().forEach(fn => { try { fn(outfit) } catch (_) {} });
    try {
      if (typeof W.dispatchEvent === 'function' && typeof W.CustomEvent === 'function')
        W.dispatchEvent(new W.CustomEvent('wardrobe:change', { detail: outfit }));
    } catch (_) {}
  }

  /* ===== API الأساسي ===== */
  const itemCopy = i => i ? { id: i.id, name: i.name, cat: i.cat, slot: i.slot, kind: i.kind, pattern: i.pattern, colors: { ...i.colors } } : null;
  function getOutfit() {
    load();
    const slots = {};
    for (const slot of SLOTS) slots[slot] = itemCopy(byId[state.equipped[slot]]);
    const top = slots.top;
    return {
      version: 1, slots,
      topCat: top ? top.cat : null, isSuit: !!(top && top.cat === 'suit'),
      colors: {
        top: top ? top.colors.primary : null, topSecondary: top ? top.colors.secondary : null,
        accent: top ? top.colors.accent : null, tie: top && top.cat === 'suit' ? top.colors.accent : null,
        bottom: slots.bottom ? slots.bottom.colors.primary : null,
        shoes: slots.shoes ? slots.shoes.colors.primary : null
      }
    };
  }
  function syncAvatarKit(item) { // قميص المباراة = لون طقم AVATAR (يظهر في المعاينة/المباراة)
    if (!item || item.cat !== 'match') return;
    try {
      const av = isObj(W.AVATAR) ? W.AVATAR : (readJSON(AVK) || {});
      av.kit = item.colors.primary;
      if (isObj(W.AVATAR)) W.AVATAR.kit = av.kit;
      const s = store(); if (s) s.setItem(AVK, JSON.stringify(av)); // بقية حقول AVATAR محفوظة
    } catch (_) {}
  }
  function equip(id) {
    const item = byId[id];
    if (!item) return { ok: false, reason: 'unknown-item', id };
    load();
    if (state.equipped[item.slot] === id && OPTIONAL[item.slot]) { // نقرة ثانية على إكسسوار = خلعه
      state.equipped[item.slot] = null; persist(); emit(); refreshUI();
      return { ok: true, id, slot: item.slot, unequipped: true, outfit: getOutfit() };
    }
    const info = unlockInfo(id);
    if (!info.unlocked) return { ok: false, reason: 'locked', id, info };
    state.equipped[item.slot] = id;
    if (!state.owned.includes(id)) state.owned.push(id);
    persist(); syncAvatarKit(item); emit(); refreshUI();
    return { ok: true, id, slot: item.slot, outfit: getOutfit() };
  }
  function buy(id) {
    const item = byId[id];
    if (!item) return { ok: false, reason: 'unknown-item', id };
    load();
    if (state.owned.includes(id)) return { ok: true, id, alreadyOwned: true, coins: coins() };
    const info = unlockInfo(id);
    if (info.kind !== 'coins') return { ok: false, reason: info.unlocked ? 'not-for-sale' : 'locked', id, info };
    if (!spendCoins(info.price)) return { ok: false, reason: 'insufficient-coins', id, info: unlockInfo(id) };
    state.owned.push(id); persist(); refreshUI();
    return { ok: true, id, price: info.price, coins: coins() };
  }
  function randomize() { // إطلالة عشوائية من المفتوح فقط
    load();
    for (const slot of SLOTS) {
      const pool = CATALOG.filter(i => i.slot === slot && isUnlocked(i.id));
      if (pool.length) state.equipped[slot] = pool[Math.floor(Math.random() * pool.length)].id;
    }
    persist(); syncAvatarKit(byId[state.equipped.top]); emit(); refreshUI();
    return getOutfit();
  }

  /* ===== رسم SVG مولّد: نقوش + معاينة شخصية + مصغّرات ===== */
  let svgSeq = 0;
  function patternDef(item, uid) {
    const c = item.colors, id = 'wdp' + uid;
    const shapes = {
      stripes: `<rect width="9" height="9" fill="${c.secondary}"/>`,
      hoops: `<rect width="18" height="7" fill="${c.secondary}"/>`,
      dots: `<circle cx="5" cy="5" r="3" fill="${c.secondary}"/><circle cx="15" cy="15" r="3" fill="${c.secondary}"/>`,
      check: `<rect width="10" height="20" fill="${c.secondary}" opacity=".55"/><rect width="20" height="10" fill="${c.secondary}" opacity=".55"/>`,
      camo: `<ellipse cx="6" cy="6" rx="7" ry="4" fill="${c.secondary}"/><ellipse cx="16" cy="15" rx="6" ry="4" fill="${c.accent}" opacity=".7"/>`,
      bolt: `<path d="M11 0 L4 12 h5 L7 22 L16 9 h-5 z" fill="${c.secondary}"/>`
    };
    if (item.pattern === 'gradient')
      return { fill: `url(#${id})`, def: `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.primary}"/><stop offset="1" stop-color="${c.secondary}"/></linearGradient>` };
    if (!shapes[item.pattern]) return { fill: c.primary, def: '' };
    const size = item.pattern === 'stripes' ? '18" height="9' : item.pattern === 'hoops' ? '18" height="14' : '20" height="20';
    return { fill: `url(#${id})`, def: `<pattern id="${id}" width="${size}" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="${c.primary}"/>${shapes[item.pattern]}</pattern>` };
  }
  function avatarLook() {
    const av = isObj(W.AVATAR) ? W.AVATAR : readJSON(AVK) || {};
    return { skin: hex(av.skin, '#d2a679'), hair: hex(av.hair, '#1c120c'), style: num(av.style, 0), num: Math.max(1, Math.min(99, num(av.num, 10))) };
  }
  /* معاينة شخصية كاملة من outfit (افتراضيًا الحالي) — قابلة للاستخدام في بطاقة اللاعب */
  function previewSVG(outfit) {
    const o = outfit && isObj(outfit.slots) ? outfit : getOutfit();
    const top = o.slots.top, bottom = o.slots.bottom, shoes = o.slots.shoes;
    const head = o.slots.head, face = o.slots.face, wrist = o.slots.wrist, bag = o.slots.bag;
    const av = avatarLook(), uid = ++svgSeq;
    const tp = top ? patternDef(top, uid + 't') : { fill: '#888', def: '' };
    const bp = bottom ? patternDef(bottom, uid + 'b') : { fill: '#334', def: '' };
    const shorts = bottom && bottom.kind === 'shorts';
    const longSleeve = top && (top.cat === 'suit' || top.cat === 'hoodie' || top.cat === 'training');
    const tc = top ? top.colors : { primary: '#888', secondary: '#666', accent: '#fff' };
    let s = `<svg viewBox="0 0 200 264" role="img" aria-label="معاينة الإطلالة">`;
    s += `<defs>${tp.def}${bp.def}<radialGradient id="wdbg${uid}" cx=".5" cy=".35" r=".85"><stop offset="0" stop-color="#16386e"/><stop offset="1" stop-color="#071321"/></radialGradient></defs>`;
    s += `<rect width="200" height="264" rx="18" fill="url(#wdbg${uid})"/><ellipse cx="100" cy="248" rx="52" ry="9" fill="#35c4ff" opacity=".25"/>`;
    // حقيبة خلف الجسم (حزام قطري + جسم جانبي)
    if (bag) s += `<rect x="138" y="150" width="34" height="44" rx="9" fill="${bag.colors.primary}"/><rect x="138" y="166" width="34" height="7" fill="${bag.colors.secondary}"/><path d="M66 92 L150 158" stroke="${bag.colors.secondary}" stroke-width="7" stroke-linecap="round"/>`;
    // ساقان + حذاء
    s += `<rect x="82" y="176" width="14" height="58" rx="6" fill="${av.skin}"/><rect x="104" y="176" width="14" height="58" rx="6" fill="${av.skin}"/>`;
    if (shoes) {
      const sc = shoes.colors;
      s += `<path d="M76 234 h24 v8 a4 4 0 0 1-4 4 H72 a4 4 0 0 1-4-4 v-4 a4 4 0 0 1 8-4z" fill="${sc.primary}"/><path d="M100 234 h24 a8 8 0 0 1 8 8 v0 a4 4 0 0 1-4 4 h-28z" fill="${sc.primary}"/>`;
      s += `<rect x="68" y="243" width="32" height="4" rx="2" fill="${sc.accent}"/><rect x="100" y="243" width="32" height="4" rx="2" fill="${sc.accent}"/>`;
    }
    // بنطلون/شورت
    if (bottom) {
      s += shorts
        ? `<path d="M72 138 h56 v34 h-24 l-4-16 -4 16 H72z" fill="${bp.fill}"/><rect x="72" y="138" width="56" height="7" fill="${bottom.colors.accent}"/>`
        : `<path d="M72 138 h56 l3 88 h-24 l-7-62 -7 62 H69z" fill="${bp.fill}"/><rect x="72" y="138" width="56" height="7" fill="${bottom.colors.secondary}"/>`;
    }
    // ذراعان (أكمام + سواعد)
    const sleeve = longSleeve ? tc.primary : tp.fill;
    s += `<path d="M66 92 L46 128 l13 7 L74 104z" fill="${sleeve}"/><path d="M134 92 L154 128 l-13 7 L126 104z" fill="${sleeve}"/>`;
    if (!longSleeve) s += `<path d="M50 130 L42 162 l12 4 L60 138z" fill="${av.skin}"/><path d="M150 130 L158 162 l-12 4 L140 138z" fill="${av.skin}"/>`;
    else s += `<path d="M50 130 L42 162 l12 4 L60 138z" fill="${tc.primary}"/><path d="M150 130 L158 162 l-12 4 L140 138z" fill="${tc.primary}"/>`;
    s += `<circle cx="47" cy="168" r="7" fill="${av.skin}"/><circle cx="153" cy="168" r="7" fill="${av.skin}"/>`;
    if (wrist) s += `<rect x="143" y="152" width="15" height="9" rx="3" fill="${wrist.colors.primary}" transform="rotate(24 150 156)"/><circle cx="150" cy="156" r="4.5" fill="${wrist.colors.secondary}"/>`;
    // جذع
    if (top && top.cat === 'hoodie') s += `<path d="M78 74 a22 16 0 0 1 44 0 l-6 10 h-32z" fill="${tc.secondary}"/>`;
    s += `<path d="M68 84 q32-12 64 0 l4 58 H64z" fill="${tp.fill}"/>`;
    if (top && top.cat === 'suit') { // قميص داخلي + ياقتان + ربطة بلون accent
      s += `<path d="M88 80 h24 l-12 34z" fill="${tc.secondary}"/>`;
      s += `<path d="M84 78 L100 116 L90 142 H64 L66 86z" fill="${tc.primary}"/><path d="M116 78 L100 116 L110 142 h26 L134 86z" fill="${tc.primary}"/>`;
      s += `<path d="M96 80 h8 l-2 8 h-4z" fill="${tc.accent}"/><path d="M98 88 h4 l3 30 -5 8 -5-8z" fill="${tc.accent}"/>`;
      s += `<circle cx="100" cy="132" r="2.4" fill="${tc.accent}"/>`;
    } else if (top) {
      s += `<path d="M86 78 q14 10 28 0 l-3 9 q-11 7-22 0z" fill="${tc.accent}"/>`; // ياقة
      if (top.cat === 'match') s += `<text x="100" y="124" text-anchor="middle" font-size="26" font-weight="900" fill="${tc.accent}" font-family="system-ui,Tahoma,sans-serif">${av.num}</text>`;
      if (top.cat === 'hoodie') s += `<rect x="82" y="118" width="36" height="20" rx="5" fill="${tc.secondary}" opacity=".8"/><path d="M92 88 v14 M108 88 v14" stroke="${tc.accent}" stroke-width="3" stroke-linecap="round"/>`;
      if (top.cat === 'training') s += `<rect x="64" y="128" width="72" height="6" fill="${tc.accent}"/>`;
    }
    // رأس وشعر
    s += `<rect x="92" y="66" width="16" height="14" rx="5" fill="${av.skin}"/><circle cx="100" cy="48" r="24" fill="${av.skin}"/>`;
    if (av.style !== 2) s += `<path d="M76 46 a24 24 0 0 1 48 0 l0-4 a24 20 0 0 0-48 0z" fill="${av.hair}"/><path d="M76 44 q4-20 24-20 q20 0 24 20 q-12-9-24-9 q-12 0-24 9z" fill="${av.hair}"/>`;
    s += `<circle cx="91" cy="50" r="2.6" fill="#1a1a1a"/><circle cx="109" cy="50" r="2.6" fill="#1a1a1a"/><path d="M92 61 q8 6 16 0" stroke="#1a1a1a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    if (face) s += `<rect x="78" y="43" width="19" height="12" rx="5" fill="${face.colors.primary}"/><rect x="103" y="43" width="19" height="12" rx="5" fill="${face.colors.primary}"/><rect x="95" y="47" width="10" height="3" fill="${face.colors.accent}"/><path d="M82 46 l8 6 M107 46 l8 6" stroke="#ffffff" stroke-width="2" opacity=".55"/>`;
    if (head) s += `<path d="M75 40 a25 20 0 0 1 50 0z" fill="${head.colors.primary}"/><path d="M72 40 h56 a4 4 0 0 1-4 7 H76 a4 4 0 0 1-4-7z" fill="${head.colors.secondary}"/><circle cx="100" cy="30" r="4" fill="${head.colors.accent}"/>`;
    return s + '</svg>';
  }
  /* مصغّرة قطعة واحدة لبطاقات الشبكة */
  function thumbSVG(id) {
    const item = byId[id]; if (!item) return '';
    const c = item.colors, uid = ++svgSeq, p = patternDef(item, uid + 'x');
    let body = '';
    if (item.slot === 'top') {
      body = `<path d="M28 14 L14 24 L22 38 L28 34 V62 H52 V34 L58 38 L66 24 L52 14 Q40 22 28 14z" fill="${p.fill}"/>`;
      if (item.cat === 'suit') body += `<path d="M34 16 h12 l-6 16z" fill="${c.secondary}"/><path d="M38 18 h4 l2 20 -4 6 -4-6z" fill="${c.accent}"/>`;
      else if (item.cat === 'hoodie') body += `<path d="M30 12 a10 8 0 0 1 20 0 l-3 5 H33z" fill="${c.secondary}"/><rect x="31" y="46" width="18" height="11" rx="3" fill="${c.secondary}"/>`;
      else body += `<path d="M33 15 q7 6 14 0 l-2 6 q-5 4-10 0z" fill="${c.accent}"/>`;
    } else if (item.slot === 'bottom') {
      body = item.kind === 'shorts'
        ? `<path d="M24 16 h32 v26 H43 l-3-12 -3 12 H24z" fill="${p.fill}"/><rect x="24" y="16" width="32" height="6" fill="${c.accent}"/>`
        : `<path d="M25 14 h30 l3 48 H44 L40 32 L36 62 H22z" fill="${p.fill}"/><rect x="25" y="14" width="30" height="6" fill="${c.secondary}"/>`;
    } else if (item.slot === 'shoes') {
      body = `<path d="M12 48 q14-2 22-12 l8 6 q14 2 24 6 v10 H12z" fill="${p.fill}"/><rect x="12" y="56" width="54" height="6" rx="3" fill="${c.accent}"/><path d="M34 38 l8 5 M40 34 l8 5" stroke="${c.accent}" stroke-width="3" stroke-linecap="round"/>`;
    } else if (item.kind === 'cap') {
      body = `<path d="M18 42 a22 18 0 0 1 44 0z" fill="${c.primary}"/><path d="M12 42 h56 a4 4 0 0 1-4 8 H16 a4 4 0 0 1-4-8z" fill="${c.secondary}"/><circle cx="40" cy="26" r="4" fill="${c.accent}"/>`;
    } else if (item.kind === 'glasses') {
      body = `<rect x="12" y="30" width="24" height="16" rx="7" fill="${c.primary}"/><rect x="44" y="30" width="24" height="16" rx="7" fill="${c.primary}"/><rect x="35" y="35" width="10" height="4" fill="${c.accent}"/><path d="M17 34 l10 8 M49 34 l10 8" stroke="#fff" stroke-width="2.5" opacity=".55"/>`;
    } else if (item.kind === 'watch') {
      body = `<rect x="33" y="10" width="14" height="54" rx="6" fill="${c.primary}"/><circle cx="40" cy="37" r="15" fill="${c.secondary}"/><circle cx="40" cy="37" r="11" fill="#0a1428"/><path d="M40 37 V29 M40 37 l6 3" stroke="${c.accent}" stroke-width="2.5" stroke-linecap="round"/>`;
    } else if (item.kind === 'bag') {
      body = `<rect x="20" y="22" width="40" height="40" rx="10" fill="${p.fill}"/><path d="M32 22 a8 8 0 0 1 16 0" stroke="${c.secondary}" stroke-width="5" fill="none"/><rect x="28" y="38" width="24" height="16" rx="5" fill="${c.secondary}" opacity=".85"/>`;
    }
    return `<svg viewBox="0 0 80 72" aria-hidden="true"><defs>${p.def}</defs>${body}</svg>`;
  }

  /* ===== واجهة الخزانة (RTL، كحلي/أزرق كهربائي، بلا أصول خارجية) ===== */
  let root = null, activeCat = 'match', toastTimer = 0;
  const CSS = `
#wdRoot{position:fixed;inset:0;z-index:10050;background:rgba(3,10,24,.88);display:none;direction:rtl;font-family:system-ui,Tahoma,sans-serif;color:#eaf7ff}
#wdRoot.open{display:block}
#wdBox{position:absolute;inset:3% 2%;max-width:980px;margin:auto;background:linear-gradient(160deg,#0b1e42,#071321 70%);border:1px solid #35c4ff66;border-radius:20px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 18px 60px #000c}
#wdHead{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #35c4ff33;flex-wrap:wrap}
#wdHead h2{margin:0;font-size:20px}
#wdStats{margin-inline-start:auto;font-size:13px;color:#9fd8ff;font-weight:700}
#wdClose{background:#c81e2b;color:#fff;border:0;border-radius:10px;padding:8px 14px;font-weight:900;cursor:pointer}
#wdMain{flex:1;display:flex;min-height:0}
#wdPreview{flex:0 0 240px;padding:14px;display:flex;flex-direction:column;gap:10px;align-items:center}
#wdPreview svg{width:210px;max-width:100%;border-radius:18px}
#wdLook{font-size:13px;text-align:center;color:#cfe9ff;line-height:1.7}
.wdBtn{background:#123a8f;color:#fff;border:1px solid #35c4ff88;border-radius:12px;padding:9px 14px;font-weight:800;cursor:pointer;width:100%}
.wdBtn:active{transform:scale(.98)}
#wdSide{flex:1;display:flex;flex-direction:column;min-width:0}
#wdCats{display:flex;gap:7px;padding:12px 12px 4px;overflow-x:auto;scrollbar-width:none}
.wdCat{flex:none;background:#0d2447;color:#cfe9ff;border:1px solid #35c4ff44;border-radius:999px;padding:8px 14px;font-weight:800;cursor:pointer;font-size:13px}
.wdCat.on{background:#1d6fd1;color:#fff;border-color:#35c4ff;box-shadow:0 0 14px #35c4ff66}
#wdGrid{flex:1;overflow-y:auto;padding:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:10px;align-content:start}
.wdCard{background:#0d2447cc;border:2px solid #35c4ff2b;border-radius:16px;padding:10px 8px;text-align:center;cursor:pointer;color:#eaf7ff;font-family:inherit}
.wdCard svg{width:76px;height:68px}
.wdCard b{display:block;font-size:12.5px;margin:4px 0 6px;line-height:1.4;min-height:34px}
.wdCard .wdTag{display:inline-block;font-size:11.5px;font-weight:800;border-radius:999px;padding:3px 10px;background:#123a8f;color:#9fd8ff}
.wdCard.eq{border-color:#ffd23f;box-shadow:0 0 16px #ffd23f55}
.wdCard.eq .wdTag{background:#ffd23f;color:#3a2a00}
.wdCard.locked{opacity:.78}
.wdCard.locked .wdTag{background:#3a2a4d;color:#d8c2ff}
.wdCard.buyable .wdTag{background:#0d7a3e;color:#d8ffe9}
#wdToast{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);background:#071321f2;border:1px solid #35c4ff;border-radius:14px;padding:11px 18px;font-weight:800;display:none;max-width:88%;text-align:center;z-index:2}
@media(max-width:640px){#wdMain{flex-direction:column}#wdPreview{flex:none;flex-direction:row;padding:10px 14px}#wdPreview svg{width:104px}#wdLook{flex:1;text-align:start}.wdBtn{width:auto}#wdGrid{grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}}`;
  function toast(msg) {
    if (!root) return;
    const t = root.querySelector('#wdToast'); if (!t) return;
    t.textContent = msg; t.style.display = 'block';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.style.display = 'none' }, 2800);
  }
  function lookText() {
    const o = getOutfit(), n = s => o.slots[s] ? o.slots[s].name : '—';
    return `<b>${esc(n('top'))}</b><br>${esc(n('bottom'))} • ${esc(n('shoes'))}` +
      (o.slots.head || o.slots.face || o.slots.wrist || o.slots.bag
        ? '<br>' + ['head', 'face', 'wrist', 'bag'].filter(s => o.slots[s]).map(s => esc(n(s))).join(' • ') : '');
  }
  function renderUI() {
    if (!root) return;
    load();
    const c = coins();
    root.querySelector('#wdStats').textContent =
      (c == null ? '' : '🪙 ' + c.toLocaleString('en-US') + '  ') + '⭐ شهرة ' + fame() + '  🌟 شعبية ' + popularity();
    root.querySelector('#wdPreviewSvg').innerHTML = previewSVG();
    root.querySelector('#wdLook').innerHTML = lookText();
    root.querySelector('#wdCats').innerHTML = CATEGORIES.map(cat =>
      `<button class="wdCat${cat.id === activeCat ? ' on' : ''}" data-cat="${cat.id}">${cat.icon} ${cat.name}</button>`).join('');
    root.querySelector('#wdGrid').innerHTML = CATALOG.filter(i => i.cat === activeCat).map(i => {
      const info = unlockInfo(i.id), eq = state.equipped[i.slot] === i.id;
      const tag = eq ? '✔ مُرتداة' : info.unlocked ? 'ارتدِ' : info.kind === 'coins' ? '🪙 ' + info.price : '🔒 ' + info.msg;
      const cls = eq ? 'eq' : !info.unlocked ? (info.kind === 'coins' && info.affordable ? 'buyable' : 'locked') : '';
      return `<button class="wdCard ${cls}" data-id="${i.id}" title="${esc(info.msg)}">${thumbSVG(i.id)}<b>${esc(i.name)}</b><span class="wdTag">${esc(tag)}</span></button>`;
    }).join('');
  }
  function refreshUI() { if (root && root.classList.contains('open')) renderUI() }
  function buildUI() {
    const doc = W.document;
    if (!doc || !doc.body || !doc.createElement) return false;
    if (root) return true;
    const style = doc.createElement('style'); style.textContent = CSS; doc.head.appendChild(style);
    root = doc.createElement('div'); root.id = 'wdRoot'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'خزانة الملابس');
    root.innerHTML = `<div id="wdBox">
      <div id="wdHead"><h2>👔 خزانة الملابس</h2><span id="wdStats"></span><button id="wdClose">✕ إغلاق</button></div>
      <div id="wdMain">
        <div id="wdPreview"><div id="wdPreviewSvg"></div><div id="wdLook"></div>
          <button class="wdBtn" id="wdRandom">🎲 إطلالة عشوائية</button></div>
        <div id="wdSide"><div id="wdCats"></div><div id="wdGrid"></div></div>
      </div><div id="wdToast"></div></div>`;
    doc.body.appendChild(root);
    root.querySelector('#wdClose').onclick = () => close();
    root.addEventListener('click', e => { if (e.target === root) close() });
    root.querySelector('#wdRandom').onclick = () => { randomize(); toast('🎲 إطلالة جديدة!') };
    root.querySelector('#wdCats').addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-cat]'); if (!b) return;
      activeCat = b.dataset.cat; renderUI();
    });
    root.querySelector('#wdGrid').addEventListener('click', e => {
      const card = e.target.closest && e.target.closest('[data-id]'); if (!card) return;
      const id = card.dataset.id, item = byId[id], info = unlockInfo(id);
      if (!info.unlocked && info.kind === 'coins') {
        const r = buy(id);
        if (!r.ok) { toast('🔒 ' + r.info.msg); renderUI(); return }
        equip(id); toast('🛍️ اشتريت «' + item.name + '» بـ 🪙 ' + r.price + ' وارتديتها ✔');
        return;
      }
      const r = equip(id);
      if (!r.ok) toast('🔒 ' + (r.info ? r.info.msg : 'غير متاحة بعد'));
      else toast(r.unequipped ? 'خلعت «' + item.name + '»' : '👕 ارتديت «' + item.name + '» ✔');
    });
    doc.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('open')) close() });
    return true;
  }
  function open(opts) {
    load();
    if (opts && TOP_CATS[opts.cat]) activeCat = opts.cat;
    else if (opts && CATEGORIES.some(c => c.id === opts.cat)) activeCat = opts.cat;
    if (!buildUI()) return false; // بلا DOM (اختبار): لا انهيار
    root.classList.add('open'); renderUI();
    return true;
  }
  function close() { if (root) root.classList.remove('open'); return true }

  load();
  W.WARDROBE = {
    version: 'el6-wardrobe-1',
    categories: () => CATEGORIES.map(c => ({ ...c })),
    catalog: () => CATALOG.map(i => ({ ...itemCopy(i), unlock: { ...i.unlock } })),
    open, close,
    isOpen: () => !!(root && root.classList.contains('open')),
    getOutfit, equip, buy, randomize,
    isUnlocked, unlockInfo,
    owned: () => load().owned.slice(),
    coins, fame, popularity,
    previewSVG, thumbSVG, sanitize,
    onChange: fn => { if (typeof fn === 'function') listeners.push(fn); return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1) } },
    state: () => JSON.parse(JSON.stringify(load()))
  };
})();
