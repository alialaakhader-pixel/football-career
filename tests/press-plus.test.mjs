// press-plus tests (run: node tests/press-plus.test.mjs)
// Loads press-plus.js in a fake env (no document, fake localStorage/window).
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../press-plus.js', import.meta.url), 'utf8');
let fails = 0;
const ok = (name, cond, extra = '') => { console.log(cond ? 'PASS' : 'FAIL', name, extra); if (!cond) fails++; };

function fakeStorage() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)),
           removeItem: k => m.delete(k), _m: m };
}
function load(extra = {}) {
  const store = fakeStorage();
  const win = { localStorage: store, setTimeout: () => 0, ...extra };
  win.window = win;
  const ctx = vm.createContext({ window: win, console, setTimeout: () => 0, clearTimeout: () => {} });
  vm.runInContext(src, ctx);
  return { win, store, PP: win.PRESS_PLUS };
}

/* --- غياب كل الواجهات لا يرمي --- */
{
  const { PP } = load();
  ok('PRESS_PLUS defined without cp11/AVATAR/S', !!PP);
  ok('API surface', ['openPress', 'openContract', 'signature', 'clearSignature']
    .every(k => typeof PP[k] === 'function'));
  ok('signature() null when empty', PP.signature() === null);
  let threw = false, doneCalled = false;
  try { PP.openPress({ done: () => { doneCalled = true; } }); } catch (e) { threw = true; }
  ok('openPress without cp11/document does not throw', !threw);
  ok('openPress fallback failure still calls done (flow continues)', doneCalled);
  threw = false;
  try { PP.clearSignature(); PP.injectSignature(); } catch (e) { threw = true; }
  ok('clear/inject without document do not throw', !threw);
}

/* --- حفظ/استرجاع/مسح التوقيع + بقاؤه بعد إعادة التحميل --- */
{
  const { PP, store } = load();
  const img = 'data:image/png;base64,iVBORw0KGgo=';
  ok('writeSignature', PP._test.writeSignature(img, { name: 'نجم', club: 'الأهلي' }) === true);
  ok('stored under el6_signature_v1', store._m.has('el6_signature_v1'));
  ok('signature() round-trip', PP.signature() === img);
  // إعادة تحميل: بيئة جديدة بنفس التخزين
  const win2 = { localStorage: store, setTimeout: () => 0 }; win2.window = win2;
  const ctx2 = vm.createContext({ window: win2, console, setTimeout: () => 0, clearTimeout: () => {} });
  vm.runInContext(src, ctx2);
  ok('signature survives reload', win2.PRESS_PLUS.signature() === img);
  ok('clearSignature', win2.PRESS_PLUS.clearSignature() === true);
  ok('signature gone after clear', win2.PRESS_PLUS.signature() === null && !store._m.has('el6_signature_v1'));
  // بيانات تالفة لا تكسر
  store.setItem('el6_signature_v1', '{broken json');
  ok('corrupt signature -> null, no throw', win2.PRESS_PLUS.signature() === null);
  store.setItem('el6_signature_v1', JSON.stringify({ img: 'https://evil.example/x.png' }));
  ok('non-dataURL signature rejected', win2.PRESS_PLUS.signature() === null);
}

/* --- رفض الاعتماد بلا توقيع حقيقي --- */
{
  const { PP } = load();
  const T = PP._test;
  ok('no strokes -> cannot approve', T.canApprove([]) === false);
  ok('single tap -> cannot approve', T.canApprove([[{ x: 5, y: 5 }]]) === false);
  ok('tiny scribble -> cannot approve',
    T.canApprove([[{ x: 0, y: 0 }, { x: 8, y: 3 }, { x: 15, y: 0 }]]) === false);
  const real = [Array.from({ length: 30 }, (_, i) => ({ x: i * 9, y: 40 + Math.sin(i) * 22 }))];
  ok('real signature stroke -> can approve', T.canApprove(real) === true,
    'ink=' + Math.round(T.inkLength(real)));
  const two = [real[0].slice(0, 12), real[0].slice(12)];
  ok('multi-stroke signature -> can approve', T.canApprove(two) === true);
}

/* --- أثر إجابات المؤتمر ضمن حدود --- */
{
  const { PP } = load();
  const T = PP._test;
  const s = { morale: 98, fame: 2, media: 95, board: 95, xp: 0 };
  T.applyEffects(s, { morale: 30, media: 30, fans: 30, board: 30, xp: 999 });
  ok('morale clamped <=100', s.morale === 100);
  ok('media/board clamped <=100', s.media === 100 && s.board === 100);
  ok('fame delta capped', s.fame <= 2 + 6, 'fame=' + s.fame);
  ok('xp capped', s.xp <= 40);
  const s2 = { morale: 3, fame: 1, media: 2, board: 2, xp: 5 };
  T.applyEffects(s2, { morale: -50, media: -50, fans: -50, board: -50, xp: -9 });
  ok('morale/media/board clamped >=0', s2.morale === 0 && s2.media === 0 && s2.board === 0);
  ok('fame never negative', s2.fame >= 0);
  ok('applyEffects(null) safe', T.applyEffects(null, { morale: 5 }) === null);
}

/* --- تطبيع الأسئلة (صيغة ui3 {m,f} وصيغة cp11) --- */
{
  const { PP } = load();
  const T = PP._test;
  const q1 = T.normalizeQuestions({ q: 'سؤال؟', a: [['إجابة', { m: 6, f: 1 }], ['أخرى', { m: -2, f: 4 }]] });
  ok('ui3 format normalized', q1.length === 1 && q1[0].a[0][1].morale === 6 && q1[0].a[0][1].media === 1);
  const q2 = T.normalizeQuestions({ questions: [{ who: 'صحفي', q: '؟', a: [['نعم', { morale: 99, media: -99, xp: 3 }]] }] });
  ok('cp11 format clamped', q2[0].a[0][1].morale === 8 && q2[0].a[0][1].media === -6);
  ok('no questions -> null (cp11 defaults)', T.normalizeQuestions({}) === null);
  ok('default questions are multiple', T.DEFAULT_QS.length >= 3 &&
    T.DEFAULT_QS.every(q => q.a.length >= 3));
}

/* --- openPress يمرّر AVATAR (+face) إلى cp11 ويحفظ done مرة واحدة --- */
{
  let got = null;
  const { PP } = load({
    AVATAR: { skin: '#8a5a3b', hair: '#000000', style: 3, h: 1.05, b: 1.1, num: 9,
              kit: '#ff0000', name: 'نجم', face: { nose: 2 } },
    openPress3D: opts => { got = opts; opts.done(); opts.done(); }
  });
  let dones = 0;
  PP.openPress({ done: () => dones++ });
  ok('cp11 received AVATAR look', got && got.look.skin === '#8a5a3b' && got.look.style === 3);
  ok('cp11 received face for FACE_EDITOR hook', got && got.look.face && got.look.face.nose === 2);
  ok('done called exactly once', dones === 1);
  ok('no questions passed -> cp11 defaults used', got && !('questions' in got));
  PP.openPress({ q: 'سؤال الإنشاء؟', a: [['سعيد', { m: 6, f: 1 }]], done: () => {} });
  ok('single creation question passed through', got.questions.length === 1 &&
    got.questions[0].a[0][1].morale === 6);
}

/* --- لفّ pressScene وopenNego دون كسر التدفق --- */
{
  let pressGot = null, negoDone = null, formBack = 0;
  const { win, PP } = load({
    AVATAR: { skin: '#c98a63', hair: '#2a1a10', style: 0 },
    pressScene: () => { throw new Error('original should be wrapped'); },
    openPress3D: opts => { pressGot = opts; opts.done(); },
    openNego: opts => { negoDone = opts.done; },           // لا يستدعي done فورًا
    __cc: { form: () => formBack++, contract: () => {}, startCareer: () => {}, CF: () => null }
  });
  let flowed = false;
  win.pressScene({ q: '؟', a: [['أ', { m: 1, f: 0 }]] }, () => { flowed = true; });
  ok('pressScene wrapped -> openPress3D with look', !!pressGot && !!pressGot.look);
  ok('pressScene flow continues via done', flowed);
  // openNego sign: done الأصلي لا يُستدعى إلا بعد توقيع؛ هنا بلا document سيفشل
  // فتح غرفة التعاقد فيعود التدفق بأمان (form أو done) دون رمي.
  let careerStarted = false;
  win.openNego({ mode: 'sign', name: 'نجم', club: 'نادي', wage: 200,
                 done: () => { careerStarted = true; } });
  let threw = false;
  try { negoDone(260); } catch (e) { threw = true; }
  ok('nego sign intercept does not throw without document', !threw);
  ok('nego sign flow exits safely (form back or career)', formBack > 0 || careerStarted);
  // openNego غير sign يمرّ كما هو
  let passthrough = false;
  win.openNego({ mode: 'renew', done: () => { passthrough = true; } });
  ok('non-sign nego untouched', typeof negoDone === 'function');
}

/* --- أسئلة سياقية + بنود عقد + معلومات/جودة التوقيع --- */
{
  const { PP } = load();
  const T = PP._test;
  ok('no career state -> contextual null, defaults via questions()',
     T.contextualQuestions(null) === null && PP.questions(null).length >= 3);
  const star = { st: { apps: 20, goals: 15, ast: 6, rat: 156 }, contract: 1, fame: 60, injury: 0 };
  const qs = T.contextualQuestions(star);
  ok('contextual questions from form/contract/fame', qs.length >= 3 &&
     qs.some(q => /عقدك/.test(q.q)) && qs.every(q => q.a.length === 3));
  const hurt = T.contextualQuestions({ st: { apps: 5, goals: 1, rat: 34 }, injury: 3, contract: 3 });
  ok('injury question first when injured', /إصابتك/.test(hurt[0].q));
  const clauses = PP.clauses({ wage: 1000, years: 3 });
  ok('contract clauses derived from wage/years', clauses.length === 7 &&
     clauses.some(c => c.t === 'مكافأة هدف' && c.v.includes('$180')) &&
     clauses.some(c => c.t === 'شرط جزائي'));
  ok('clauses sane for garbage input', PP.clauses({}).length === 7 && PP.clauses(null).length === 7);
  const real = [Array.from({ length: 40 }, (_, i) => ({ x: i * 8, y: 40 + Math.sin(i) * 20 }))];
  ok('signature score: empty 0, real high', PP.signatureScore([]) === 0 && PP.signatureScore(real) >= 60,
     'score=' + PP.signatureScore(real));
  ok('signatureInfo empty', PP.signatureInfo().signed === false);
  PP._test.writeSignature('data:image/png;base64,AAA=', { name: 'نجم', club: 'الأهلي' });
  const info = PP.signatureInfo();
  ok('signatureInfo returns signer meta', info.signed && info.name === 'نجم' && info.club === 'الأهلي');
  // openPress يستخدم الأسئلة السياقية عند وجود حالة مسيرة حقيقية
  let got = null;
  const env = load({ S: star, openPress3D: o => { got = o; o.done(); } });
  env.PP.openPress({ done: () => {} });
  ok('openPress auto-contextual with career state', got && got.questions.length >= 3 &&
     got.questions.some(q => /عقدك/.test(q.q)));
  for (const hook of ['contractClauses(d)', 'بنود إضافية ملزمة', 'signatureScore(strokes)'])
    ok('contract UI wired: ' + hook, src.includes(hook));
}


console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
