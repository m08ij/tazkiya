// يستخرج نصوص الدروس إلى data/refs.json، وهي المراجع التي يجيب منها المساعد. شغّله بعد أي تعديل على الدروس: node tools/build_refs.mjs
import { readFileSync, writeFileSync } from 'node:fs';
global.window = {}; for (const f of ['js/course.js', 'js/ayat.js']) (0, eval)(readFileSync(f, 'utf8'));
const { COURSE, AYAT, NOW, SOURCES } = window;
const text = ([k, x, y, z, w]) => ({
  p: () => x, h: () => `حديث: «${x}» (${y})`, q: () => `قول: «${x}» (${y})`, note: () => `${x} ${y}`, list: () => `${x}: ${y.join('، ')}`,
  a: () => { const v = AYAT[`${x}|${y}`]; return v ? `آية: ﴿${v[0]}﴾ (${v[1]})` : ''; }, cards: () => x.map(c => `${c[0]}: ${c[1]}`).join('\n'), steps: () => x.map(s => s.filter(Boolean).join(': ')).join('\n'),
  stair: () => y.map(s => s.join(': ')).join('\n'), duo: () => `${x}: ${y.join('، ')}\n${z}: ${w.join('، ')}`, tbl: () => y.map(r => r.map((c, i) => `${x[i]}: ${c}`).join('، ')).join('\n') }[k]?.() || '');
const out = [], push = (t, h, x) => out.push({ t, h, x });
for (const u of COURSE) u.lessons.forEach((l, i) => { let b = ''; for (const s of l.b.map(text).filter(Boolean)) { if (b && b.length + s.length > 900) { push(`${u.name}: ${l.t}`, `l/${u.id}-${i + 1}`, b); b = ''; } b += (b ? '\n' : '') + s; } if (b) push(`${u.name}: ${l.t}`, `l/${u.id}-${i + 1}`, b); });
for (const n of NOW) push('لحظة الآن: ' + n.t, 'now/' + n.id, [n.n, n.s.join(' ثم '), text(n.e)].filter(Boolean).join('\n'));
push('المراجع', 'sources', 'كتب العلماء المعتمدة في المنهج:\n' + SOURCES.map(s => `${s[1]}، ${s[0]}`).join('\n'));
writeFileSync('data/refs.json', JSON.stringify(out)); console.log(out.length, 'chunks');
