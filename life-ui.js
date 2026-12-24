/* ============ «حياتي» — LIFE SECTION UI (Phase A wiring) ============
   Renders the life system from life.js. The section is reachable from the career hub:
   a «حياتي» card sits under the player identity card, and tapping it opens the full
   screen. life.js owns its own storage key (legend_life_v1) and never touches the
   career save; ?hy=0 is a kill switch that hides the entry and the section entirely. */
(function () {
  'use strict';
  /* on in the game. ?hy=0 hides the entry and the section (kill switch, not a gate) */
  var LIFE_UI_ON = !/[?&]hy=0/.test(location.search);
  var CAREER_KEY = 'legend_career_v1';

  function boot() {
    if (!window.LIFE) return;
    var L = window.LIFE, st = L.state();

    var css = document.createElement('style');
    css.textContent = `
#hyEntry{cursor:pointer;display:flex;gap:11px;align-items:center;border:1px solid #d7b65a55;
  background:linear-gradient(135deg,#152a42,#0a1725);direction:rtl}
#hyEntry .hic{width:42px;height:42px;border-radius:13px;flex:0 0 auto;display:grid;place-items:center;font-size:20px;
  background:linear-gradient(140deg,#ffd873,#8a5f13)}
#hyEntry .hb{flex:1 1 auto;min-width:0}
#hyEntry h3{margin:0 0 3px;font-size:14px;color:#ffe08a}
#hyEntry .hm{font-size:10.5px;color:#9fb4c8;line-height:1.5}
#hyEntry .hgo{flex:0 0 auto;font:800 11px Tahoma;color:#1a1204;border-radius:11px;padding:8px 12px;
  background:linear-gradient(140deg,#ffd873,#c9922f)}
#hy{position:fixed;inset:0;z-index:190;display:none;background:radial-gradient(120% 60% at 50% 0%,#12253a 0%,#07111c 55%);
  color:#eef4fb;direction:rtl;font-family:Tahoma,system-ui,sans-serif;overflow-y:auto;-webkit-overflow-scrolling:touch}
#hy.open{display:block}
#hy .wrap{padding:52px 16px 26px;max-width:min(1180px,97vw);margin:0 auto} /* v14-career: عمود ضيق في نص شاشة التابلت */
#hy .top{display:flex;justify-content:space-between;font-size:11.5px;color:#8fa6bd}
#hy .top b{color:#ffd873}
#hy .pcard{display:flex;gap:12px;align-items:center;margin-top:10px;padding:12px;border-radius:18px;
  background:linear-gradient(135deg,#152a42,#0a1725);border:1px solid #1d3145}
#hy .ava{width:54px;height:54px;border-radius:50%;background:linear-gradient(140deg,#ffd873,#8a5f13);display:grid;place-items:center;
  font-weight:900;color:#1a1204;font-size:18px}
#hy .who{flex:1 1 auto;min-width:0}#hy .who h2{margin:0;font-size:15.5px}#hy .who span{font-size:11px;color:#8fa6bd}
#hy .money{flex:0 0 auto;text-align:left;font-size:13px;color:#ffd873;font-weight:900;line-height:1.5;white-space:nowrap}
#hy .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:12px}
#hy .stat{background:#0b1a28;border:1px solid #1d3145;border-radius:12px;padding:7px 9px}
#hy .stat .row{display:flex;justify-content:space-between;font-size:10.5px;color:#8fa6bd}
#hy .stat b{color:#eef4fb;font-size:11px}
#hy .bar{height:5px;border-radius:4px;background:#18293b;margin-top:5px;overflow:hidden}
#hy .bar i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#3ddc84,#1f9e5f)}
#hy .stat.bad .bar i{background:linear-gradient(90deg,#ff8a7a,#c0392b)}
#hy .tabs{display:flex;gap:8px;margin:14px 0 10px}
#hy .tab{flex:1;text-align:center;padding:9px 0;border-radius:12px;font-size:12px;font-weight:800;color:#8fa6bd;background:#0b1a28;border:1px solid #1d3145}
#hy .tab.on{color:#1a1204;background:linear-gradient(140deg,#ffd873,#c9922f);border-color:transparent}
#hy .acts{display:grid;grid-template-columns:1fr;gap:8px}
@media(min-width:700px){#hy .acts{grid-template-columns:1fr 1fr}}
@media(min-width:1120px){#hy .acts{grid-template-columns:repeat(3,1fr)}}
#hy .act{display:block;box-sizing:border-box;width:100%;height:100%;padding:13px;cursor:pointer;border-radius:15px;background:#0e1c2b;border:1px solid #1d3145;margin:0}
#hy .act .hd{display:flex;gap:9px;align-items:center;overflow:hidden}
#hy .chev{color:#ffd873;font-size:20px;font-weight:900;line-height:1;opacity:.8}
#hy .act.off{opacity:.45}
#hy .act .ic{width:46px;height:46px;border-radius:13px;background:linear-gradient(140deg,#1b3350,#0d1c2b);border:1px solid #26466a;
  display:grid;place-items:center;font-size:21px;font-weight:900;color:#ffd873;flex:0 0 auto}
#hy .act .body{flex:1 1 auto;min-width:0;overflow:hidden}
#hy .act h3{margin:0 0 3px;font-size:14.5px}
#hy .act .meta{font-size:11.5px;color:#8fa6bd}
#hy .chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
#hy .chip{font-size:9.5px;padding:3px 7px;border-radius:8px;background:#132639;color:#bcd3e8;border:1px solid #1e3346}
#hy .chip.g{color:#3ddc84;border-color:#1d5b3a;background:#0e2a1c}
#hy .chip.b{color:#ff6b5e;border-color:#5c2a24;background:#2a1410}
#hy .chip.m{color:#ffd873;border-color:#5b4620;background:#241c0c}
#hy .go{flex:0 0 auto;white-space:nowrap;min-width:58px;text-align:center;align-self:center;border:0;border-radius:12px;padding:8px 12px;font:800 11px Tahoma;color:#1a1204;
  background:linear-gradient(140deg,#ffd873,#c9922f)}
#hy .go[disabled]{opacity:.45}
#hy .miss{padding:11px;border-radius:14px;background:#0e1c2b;border:1px solid #1d3145;margin-bottom:8px;font-size:12px}
#hy .miss .r{font-size:10px;color:#8fa6bd;margin-top:4px}
#hy .miss.done{border-color:#1d5b3a}
#hy .post{display:flex;gap:9px;padding:10px;border-radius:14px;background:#0e1c2b;border:1px solid #1d3145;margin-bottom:8px}
#hy .post .t{flex:1;font-size:11.5px;line-height:1.6}
#hy .post .r{font-size:10px;color:#8fa6bd;margin-top:4px}
#hy .post .e{font-size:16px;letter-spacing:3px}
#hy .row2{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px}
#hy .pbtn{border:1px solid #26466a;background:#0f2033;color:#cfe2f5;border-radius:11px;padding:8px 10px;font:700 11px Tahoma}
#hy .pbtn.pri{background:linear-gradient(140deg,#ffd873,#c9922f);color:#1a1204;border-color:transparent}
/* v18: كلاس خاص لا يشارك .toast العامة — تنظيفات التوست العامة في
   index (toast()/endLive/قائمة الحياة) كانت تحذف #hyToast نفسه، فأول
   نشاط (مؤتمر إضافي مثلًا) يخصم الوقت/الفلوس ويحفظ ثم يرمي TypeError
   في toast() هنا ولا يصل render() أبدًا. */
#hy .hyToast{position:fixed;pointer-events:none;top:auto;bottom:26px;height:auto;left:50%;transform:translateX(-50%);white-space:normal;background:#0b1a28ee;border:1px solid #ffd873;
  color:#ffe9b0;border-radius:12px;padding:10px 14px;font:800 12px Tahoma;z-index:200;display:none;max-width:86vw;text-align:center}
#hy .hyToast.on{display:block}
#hy .x{position:fixed;top:10px;left:12px;z-index:2;border:1px solid #ffffff55;background:#17263b;color:#fff;border-radius:11px;padding:8px 12px;font-weight:800}
`;
    document.head.appendChild(css);

    var root = document.createElement('section');
    root.id = 'hy';
    root.innerHTML = '<button class="x" id="hyX">✕ رجوع</button><div class="wrap" id="hyWrap"></div><div class="hyToast" id="hyToast"></div>';
    document.body.appendChild(root);

    /* the career save is the identity source: name, club and level come from the player
       he is actually managing, so the section never shows a placeholder next to his save */
    function career() {
      try {
        if (typeof S !== 'undefined' && S) return S;
        var raw = localStorage.getItem(CAREER_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    }
    function clubName() {
      try { if (typeof myClub === 'function') { var c = myClub(); if (c && c.name) return c.name; } } catch (e) {}
      return st.club || '';
    }

    var tab = 'acts', cat = 'all';
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var $ = function (id) { return document.getElementById(id); };

    function toast(msg) {
      /* v18: لا ترمِ أبدًا بعد خصم النشاط — لو العنصر اختفى لأي سبب
         أعد إنشاءه، حتى يصل render() دائمًا بعد act(). */
      var t = $('hyToast');
      if (!t) {
        t = document.createElement('div');
        t.className = 'hyToast'; t.id = 'hyToast';
        root.appendChild(t);
      }
      t.textContent = msg; t.classList.add('on');
      clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 2200);
    }

    function statBars() {
      var order = ['fitness', 'sharpness', 'fatigue', 'morale', 'popularity', 'fanRel', 'mediaRel'];
      return order.map(function (k) {
        var v = Math.round(st.stats[k]), bad = (k === 'fatigue');
        return '<div class="stat' + (bad ? ' bad' : '') + '"><div class="row"><span>' + L.STATS[k].name + '</span><b>' + v +
          '</b></div><div class="bar"><i style="width:' + Math.max(0, Math.min(100, v)) + '%"></i></div></div>';
      }).join('');
    }

    function chips(a) {
      var out = [];
      Object.keys(a.eff).forEach(function (k) {
        var v = a.eff[k]; if (!v) return;
        if (k === 'money') { out.push('<span class="chip m">' + (v > 0 ? '+' : '') + v + ' جنيه</span>'); return; }
        var nm = L.STATS[k] ? L.STATS[k].name : k;
        var cls = v > 0 ? (k === 'fatigue' ? 'b' : 'g') : (k === 'fatigue' ? 'g' : 'b');
        out.push('<span class="chip ' + cls + '">' + nm + ' ' + (v > 0 ? '+' : '') + v + '</span>');
      });
      return out.join('');
    }

    function actsHtml() {
      var cats = [['all', 'الكل'], ['public', 'جماهيري'], ['personal', 'شخصي'], ['pro', 'احترافي']];
      var list = L.ACTIVITIES.filter(function (a) { return cat === 'all' || a.cat === cat; });
      var head = '<div class="row2">' + cats.map(function (c) {
        return '<button class="pbtn' + (cat === c[0] ? ' pri' : '') + '" data-cat="' + c[0] + '">' + c[1] + '</button>';
      }).join('') + '</div>';
      return head + '<div class="acts">' + list.map(function (a) {
        var can = a.hours <= st.hoursLeft && a.money <= st.money && !(st.stats.fatigue >= 90 && a.eff.fatigue > 0) && ((st.doneToday || {})[a.id] || 0) < 2; /* v13 */
        return '<div class="act' + (can ? '' : ' off') + '" data-act="' + a.id + '"><div class="hd"><div class="ic">' + (a.icon || a.name.trim().slice(0, 1)) + /* v13: أيقونة حقيقية */
          '</div><div class="body"><h3>' + a.name + '</h3><div class="meta">' + a.hours + ' ساعات' +
          (a.money ? ' • ' + a.money + ' جنيه' : '') + ' • +' + a.xp + ' XP</div></div><div class="chev">›</div></div>' +
          '<div class="chips">' + chips(a) + '</div></div>';
      }).join('') + '</div>';
    }

    function missionsHtml() {
      if (!st.missions || !st.missions.length) return '<div class="row2"><button class="pbtn pri" id="hyRoll">اسحب مهام الأسبوع</button></div>';
      return st.missions.map(function (m) {
        var need = m.need.times || 1, ready = m.done >= need;
        return '<div class="miss' + (m.claimed ? ' done' : '') + '">' + esc(m.text) +
          '<div class="r">' + m.done + '/' + need + ' • مكافأة ' + m.reward.xp + ' XP</div>' +
          (ready && !m.claimed ? '<div class="row2" style="margin-top:7px"><button class="pbtn pri" data-claim="' + m.id + '">استلم المكافأة</button></div>' : '') + '</div>';
      }).join('');
    }

    function feedHtml() {
      var types = L.POST_TYPES.map(function (t) {
        return '<button class="pbtn" data-post="' + t.id + '">' + t.name + '</button>';
      }).join('');
      var posts = (st.posts || []).slice(-6).reverse().map(function (p) {
        var em = (p.replies || []).map(function (r) { return esc(r.emoji); }).join(' ');
        return '<div class="post"><div class="t">' + esc(p.text || '') +
          '<div class="r">وصل ' + esc(p.reach) + ' متابع</div>' +
          (em ? '<div class="e">' + em + '</div>' : '') + '</div></div>';
      }).join('');
      return '<div class="row2">' + types + '</div>' + (posts || '<div class="miss">لا منشورات بعد</div>');
    }

    function render() {
      var cs = career() || {};
      var tabs = [['acts', 'الأنشطة'], ['miss', 'مهام الأسبوع'], ['feed', 'السوشيال']];
      $('hyWrap').innerHTML =
        '<div class="top"><span>الموسم ' + (cs.season || (Math.floor((st.week - 1) / 52) + 1)) + ' • جولة المسيرة <b>' + ((cs.week != null ? cs.week : st.week - 1) + 1) + '</b> • يوم حياتك <b>' + st.day + '</b></span><span>الوقت المتاح اليوم <b>' + st.hoursLeft + '</b> ساعات <button class="pbtn pri" id="hyNextDay">🌙 يوم جديد</button></span></div>' +
        '<div class="pcard"><div class="ava">' + esc(String(cs.name || st.name || 'ك').trim().slice(0, 1)) + '</div><div class="who"><h2>' +
        esc(cs.name || st.name || 'لاعب') + '</h2><span>' + esc(clubName() || '—') + ' • المستوى ' + Math.floor(st.xp / 250 + 1) + '</span></div>' +
        '<div class="money">💰 ' + st.money.toLocaleString('en-US') + '<br><span style="color:#8fa6bd">👥 ' +
        (st.followers >= 1000 ? (st.followers / 1000).toFixed(1) + 'K' : st.followers) + ' متابع</span></div></div>' +
        '<div class="stats">' + statBars() + '</div>' +
        '<div class="tabs">' + tabs.map(function (t) { return '<div class="tab' + (tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</div>'; }).join('') + '</div>' +
        (tab === 'acts' ? actsHtml() : tab === 'miss' ? missionsHtml() : feedHtml());

      var nd = $('hyNextDay'); if (nd) nd.onclick = function () { L.nextDay(); toast('يوم جديد 🌅'); render(); };
      root.querySelectorAll('[data-tab]').forEach(function (e) { e.onclick = function () { tab = e.dataset.tab; render(); }; });
      root.querySelectorAll('[data-cat]').forEach(function (e) { e.onclick = function () { cat = e.dataset.cat; render(); }; });
      root.querySelectorAll('[data-act]').forEach(function (e) {
        e.onclick = function () {
          var r = L.act(e.dataset.act);
          if (r.ok) {
            var eff = Object.keys(r.activity.eff || {}).filter(function (k) { return r.activity.eff[k]; })
              .map(function (k) { var v = r.activity.eff[k];
                return (L.STATS[k] ? L.STATS[k].name : k) + ' ' + (v > 0 ? '+' : '') + v; }).join(' • ');
            toast((r.activity.icon || '✅') + ' ' + r.activity.name + ' — ' + eff + ' • +' + r.activity.xp + ' XP');
          } else toast(r.why === 'noHours' ? 'لا وقت كافٍ اليوم — اضغط يوم جديد' : r.why === 'exhausted' ? 'مرهق جدًا — ارتاح الأول' : r.why === 'repeat' ? 'عملت النشاط ده مرتين النهاردة — جرّب حاجة تانية' : 'لا مال كافٍ');
          render();
        };
      });
      root.querySelectorAll('[data-claim]').forEach(function (e) {
        e.onclick = function () { var r = L.claim(e.dataset.claim); toast(r.ok ? 'استلمت المكافأة' : 'لم تكتمل بعد'); render(); };
      });
      root.querySelectorAll('[data-post]').forEach(function (e) {
        e.onclick = function () {
          var cs2 = career() || {}; var r = L.post(e.dataset.post, 'منشور من ' + (cs2.name || st.name || 'اللاعب'));
          toast(r.ok ? 'نُشر • وصل ' + r.reach + ' متابع' : (r.why === 'postLimit' ? 'منشورين في اليوم كفاية — بكرة تاني' : r.why === 'adLimit' ? 'إعلان واحد في الأسبوع' : 'تعذّر النشر')); render();
        };
      });
      var roll = $('hyRoll'); if (roll) roll.onclick = function () { L.rollMissions(); render(); };
    }

    function open() { document.querySelectorAll('.toast').forEach(function (t) { if (t.id !== 'hyToast') t.remove(); });
      clearTimeout(toast._t); var t0 = $('hyToast'); if (t0) t0.classList.remove('on');
      root.classList.add('open'); render(); }
    function close() { root.classList.remove('open');
      clearTimeout(toast._t); var t = $('hyToast'); if (t) t.classList.remove('on'); } /* v17: توست ما يفضلش عالق بعد القفل */
    $('hyX').onclick = close;

    /* the menu entry: a card under the player identity card in the career hub. It is
       re-inserted whenever the hub re-renders, so it survives every screen change. */
    function entryCard() {
      var e = document.createElement('div');
      e.className = 'card'; e.id = 'hyEntry';
      var hrs = st.hoursLeft, fat = Math.round(st.stats.fatigue);
      e.innerHTML = '<div class="hic">🌆</div><div class="hb"><h3>حياتي</h3><div class="hm">يومك خارج الملعب • الوقت المتاح اليوم ' +
        hrs + ' ساعات' + (fat >= 60 ? ' • إرهاق مرتفع ' + fat : '') + '</div></div><div class="hgo">افتح ›</div>';
      e.onclick = function () { open(); };
      return e;
    }
    function hubPanel() {
      var p = document.createElement('div');
      p.className = 'pn nb'; p.id = 'hyPanel'; p.style.cursor = 'pointer';
      p.innerHTML = '<h4>🌆 حياتي</h4><div class="ob"><span>يومك خارج الملعب • الوقت المتاح ' + st.hoursLeft +
        ' ساعات</span><b>افتح ›</b></div><div class="pr"><i style="width:' + Math.round(st.stats.fatigue) + '%"></i></div>';
      p.onclick = function () { open(); };
      return p;
    }
    /* in the career hub: a panel under the identity card, or in the panel grid when the
       hub uses the newer layout. Either way it is a tap, never a flag. */
    function placeEntry() {
      if (!LIFE_UI_ON) return;
      var app = document.getElementById('app');
      if (!app) return;
      /* v11: the entry card was created once and never refreshed — after a life
         session it kept showing the old hours/fatigue until the hub re-rendered. */
      var ex = document.getElementById('hyEntry') || document.getElementById('hyPanel');
      if (ex) {
        var hrs2 = st.hoursLeft, fat2 = Math.round(st.stats.fatigue);
        var hm = ex.querySelector('.hm') || ex.querySelector('.ob span');
        if (hm) hm.textContent = 'يومك خارج الملعب • الوقت المتاح اليوم ' + hrs2 + ' ساعات' + (fat2 >= 60 ? ' • إرهاق مرتفع ' + fat2 : '');
        var pr = ex.querySelector('.pr i'); if (pr) pr.style.width = fat2 + '%';
        return;
      }
      if (!(document.getElementById('slots2') || app.querySelector('.fxs'))) return;   /* hub only */
      var hero = app.querySelector('.card.hero');
      if (hero && hero.parentNode === app) { app.insertBefore(entryCard(), hero.nextSibling); return; }
      var dg = app.querySelector('.dg');
      if (dg) dg.insertBefore(hubPanel(), dg.firstChild);
    }
    /* the main menu row: a «حياتي» line in the كن أسطورة menu, right under مهنة لاعب */
    function menuRow() {
      var list = document.querySelector('.mn .gr > div:nth-child(2)');
      if (!list || document.getElementById('hayatiRow')) return;
      var r = document.createElement('div');
      r.className = 'li'; r.id = 'hayatiRow';
      r.innerHTML = '<i>🌆</i><div><b>حياتي</b><small>أنشطة اليوم • مهام الأسبوع • السوشيال</small></div>';
      r.onclick = function () { open(); };
      var career = document.getElementById('mn1');
      if (career && career.parentNode === list) list.insertBefore(r, career.nextSibling);
      else list.appendChild(r);
    }
    window.HAYATI = { open: open, close: close, render: render, place: placeEntry, menu: menuRow };

    if (LIFE_UI_ON) {
      /* the main menu tile: same wrapping pattern the phone tile uses, so it survives
         every home re-render without touching the game's own render code */
      if (window.homeScreen && !window.homeScreen.__hayatiWrapped) {
        var oldHome = window.homeScreen;
        var home = function () { oldHome.apply(this, arguments); menuRow(); };
        home.__hayatiWrapped = true;
        window.homeScreen = home;
      }
      if (window.rHub && !window.rHub.__hayatiWrapped) {
        var oldHub = window.rHub;
        var hub = function () { oldHub.apply(this, arguments); placeEntry(); };
        hub.__hayatiWrapped = true;
        window.rHub = hub;
      }
      var app0 = document.getElementById('app');
      if (app0 && window.MutationObserver) new MutationObserver(function () { placeEntry(); menuRow(); }).observe(app0, { childList: true });
      placeEntry(); menuRow();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
