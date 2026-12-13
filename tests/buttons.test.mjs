// FC-Mobile context buttons (run: node tests/buttons.test.mjs)
// Static checks on ui4.js: every button has an attack face and a defence face,
// the defensive IN flags exist (incl. IN.clearBall), and faces flip on possession.
import fs from 'node:fs';
const ui = fs.readFileSync(new URL('../ui4.js', import.meta.url), 'utf8');
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL'), name, extra); if (!cond) fails++; };

// each action line in CTX carries [attackLabel, ..., defenceLabel, ...]
const face = (action, atk, def) => {
  const m = ui.match(new RegExp(`^${action}:\\[\\['${atk}',[^\\]]*\\],\\['${def}',`, 'm'));
  ok(`${action}: ${atk} / ${def}`, !!m);
};
face('shoot', 'شوت', 'افتكاك');
face('pass', 'تمرير', 'ضغط');
face('through', 'بينية', 'انزلاق');
face('skill', 'مهارة', 'احتواء');
face('sprint', 'سرعة', 'تشتيت');
face('switch', 'تبديل', 'تبديل');
face('lob', 'لوب', 'تشتيت');

// defensive + attacking input flags, exact names the gameplay code reads
for (const flag of ['IN.clearBall=true', 'IN.tackle=true', 'IN.slideTackle=true',
                    'IN.press=true', 'IN.jockey=true', 'IN.switch=true',
                    'IN.shoot=true', 'IN.pass=true', 'IN.pthr=true', 'IN.sk1=true'])
  ok(`sets ${flag}`, ui.includes(flag));

// clear fires on press (pointerdown path), not only on release
ok('clear on press via sprint button handler',
   /fire\('sprint',true\); \/\* attacking: sprint now\. defending: تشتيت sets IN\.clearBall on press/.test(ui)
   && ui.includes("if(!own&&clearPlausible()){IN.clearBall=true;return}"));
ok('clear button sprints at once when a clearance is impossible (not dead 380ms)',
   ui.includes('function clearPlausible()') && ui.includes('d<=28&&depth<=PH*.40'));
ok('charge bar reads lexical IN, not window.IN (was permanently hidden)',
   ui.includes("typeof IN!=='undefined')&&IN.chargeAt") && !ui.includes('window.IN&&IN.chargeAt'));

// possession test is the same one index.html uses, re-read on the 60ms tick
ok('possession = LM.ball.own===LM.P[LM.ctrl]', ui.includes('LM.ball.own===LM.P[LM.ctrl]'));
ok('faces re-applied on 60ms tick (flip is immediate, not match-start only)',
   ui.includes('setInterval(tickCtx,60)') && /function tickCtx\(\)\{[\s\S]*?apply\(\)/.test(ui));
ok('flip animation on possession change',
   ui.includes('lastOwn') && ui.includes('ctxflip') && ui.includes('@keyframes ctxFlip'));

// icons are hand-drawn SVG, no emoji faces left
ok('SVG icons for tackle/slide/clear/jockey/press',
   ['ICO.tackle', 'ICO.slide', 'ICO.clear', 'ICO.jockey', 'ICO.press'].every(k => ui.includes(k))
   && (ui.match(/<svg /g) || []).length >= 12);
ok('no emoji button faces', !/['\[]\s*['"][⚽🦵🔥🛡🎯🔄⏱⤴➜✦]/.test(ui));

// multi-use preserved: tap / hold / double / flick handlers still wired
for (const fn of ['function fire(a,down)', 'function fireHold(a)', 'function fireDouble(a)', 'function endFlick(b,e,ok)'])
  ok(`handler ${fn}`, ui.includes(fn));
ok('defensive flick through = clear', ui.includes("else if(f.act==='through')IN.clearBall=true"));

console.log(fails ? `\n${fails} FAILURES (buttons)` : '\nALL PASS (buttons)');
process.exit(fails ? 1 : 0);
