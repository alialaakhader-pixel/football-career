// Player-card (.fc) small-text readability checks (run: node tests/card-text.test.mjs)
// Static guard for the audit-theme.js overrides: the 8–9px card texts are
// raised, card dimensions are untouched (no pitch/list layout break), the
// reveal card keeps its larger sizes, match buttons (.gb) are not targeted,
// and everything lives in the single #auditTheme style so AUDIT_THEME.off()
// reverts it.
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../audit-theme.js', import.meta.url), 'utf8');
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL'), name, extra); if (!cond) fails++; };

// Extract the font-size declared for an exact selector in the injected CSS.
function fontOf(selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = src.match(new RegExp("'" + esc + "\\{[^']*?font-size:([0-9.]+)px"));
  return m ? parseFloat(m[1]) : null;
}

ok('sm card name raised 8px -> >=10px', (fontOf('.fc.sm .fn') ?? 0) >= 10, String(fontOf('.fc.sm .fn')));
ok('sm card position raised 9px -> >=11px', (fontOf('.fc.sm .fo span') ?? 0) >= 11, String(fontOf('.fc.sm .fo span')));
ok('big card stats raised 9px -> >=10.5px', (fontOf('.fc .fs') ?? 0) >= 10.5, String(fontOf('.fc .fs')));
ok('big card stat numbers >=12px', (fontOf('.fc .fs b') ?? 0) >= 12, String(fontOf('.fc .fs b')));
ok('big card name >=13px', (fontOf('.fc .fn') ?? 0) >= 13, String(fontOf('.fc .fn')));
ok('reveal card name kept at 17px', fontOf('.reveal .fc .fn') === 17, String(fontOf('.reveal .fc .fn')));
ok('reveal card stats kept >=12px', (fontOf('.reveal .fc .fs') ?? 0) >= 12, String(fontOf('.reveal .fc .fs')));

// Layout safety: audit theme must not resize the cards themselves.
ok('card dimensions not overridden', !/'\.fc(\.sm)?\{[^']*(width|height):/.test(src));
// Name wrapping is capped so bigger text cannot spill over neighbours.
ok('card name clamped to 2 lines', src.includes('-webkit-line-clamp:2'));
// Match identity/buttons untouched by the card rules.
ok('no .gb (match button) font override', !/\.gb[^{']*\{[^']*font-size/.test(src));
// Single injected style + off() switch still wired.
ok('rules live in #auditTheme style', src.includes("el.id = 'auditTheme'") && src.includes('el.textContent = css'));
ok('AUDIT_THEME.off disables the style', /off:\s*function\s*\(\)\s*\{\s*apply\(false\)/.test(src) && src.includes('el.disabled = !on'));

console.log(fails ? `\n${fails} FAILURES` : '\nALL PASS');
process.exit(fails ? 1 : 0);
