/* الأيقونات والرسوم التوضيحية. تأخذ ألوانها من متغيرات css/app.css فتعمل في وضعي النهار والليل. */
(() => {
const ic = d => `<svg class="ic" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
window.ICON = {
  1: ic('<circle cx="24" cy="13" r="7"/><path d="M8 42c0-11 7-17 16-17s16 6 16 17"/><path d="M24 40c-4-3-6-5-6-7.500a3.200 3.200 0 0 1 6-1.500 3.200 3.200 0 0 1 6 1.500c0 2.500-2 4.500-6 7.500z" fill="currentColor" stroke="none"/>'),
  2: ic('<path d="M24 42V22"/><path d="M24 26C24 16 16 11 7 11c0 10 7 15 17 15z"/><path d="M24 21c0-8 6-14 16-14 0 9-6 14-16 14z"/><path d="M14 42h20"/>'),
  3: ic('<path d="M24 5c2 8 12 13 12 24a12 12 0 0 1-24 0c0-5 3-8 5-11 1 3 2 5 4 6 1-7 0-12 3-19z"/><path d="M24 41c-3 0-5-2-5-5s3-4 5-8c2 4 5 5 5 8s-2 5-5 5z"/>'),
  4: ic('<path d="M24 5l16 6v12c0 10-7 17-16 20C15 40 8 33 8 23V11z"/><circle cx="24" cy="21" r="4"/><path d="M24 25v7"/>'),
  5: ic('<path d="M27 42V16a10 10 0 0 1 14 0v26z"/><path d="M41 42H27"/><path d="M21 28H7"/><path d="M13 21l-7 7 7 7" transform="matrix(-1 0 0 1 28 0)"/>'),
  6: ic('<path d="M5 22L24 6l19 16"/><path d="M10 19v23h28V19"/><circle cx="19" cy="25" r="3.500"/><path d="M13 42v-4a6 6 0 0 1 12 0v4"/><circle cx="31" cy="30" r="2.500"/><path d="M27 42v-2a4 4 0 0 1 8 0v2"/>'),
  7: ic('<path d="M24 8v3M6 26a18 15 0 0 1 36 0c-3-3-7-3-9 0-2-3-6-3-9 0-2-3-6-3-9 0-2-3-6-3-9 0z"/><path d="M24 26v12a4 4 0 0 0 8 0"/>'),
  8: ic('<path d="M5 42h38V22H33v7H23v7H13v6"/><path d="M15 6l2.500 5 5.500.800-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.500-.800z"/>'),
  tools: ic('<rect x="7" y="7" width="14" height="14" rx="3"/><rect x="27" y="7" width="14" height="14" rx="7"/><rect x="7" y="27" width="14" height="14" rx="7"/><rect x="27" y="27" width="14" height="14" rx="3"/>'),
  now: ic('<circle cx="24" cy="24" r="6"/><circle cx="24" cy="24" r="12" opacity=".7"/><circle cx="24" cy="24" r="19" opacity=".4"/>'),
  cards: ic('<rect x="6" y="14" width="26" height="28" rx="4"/><path d="M14 8h23a5 5 0 0 1 5 5v22M13 24h12M13 31h8"/>'),
orgs: ic('<path d="M6 42V16l13-8v34M19 20h23v22M6 42h37"/><path d="M12 20v0M12 28v0M12 36v0M27 27h7M27 34h7"/>'), coach: ic('<circle cx="16" cy="16" r="6"/><path d="M5 40c0-9 5-13 11-13s11 4 11 13"/><path d="M28 10h15v14H33l-5 5z"/>'),
  cert: ic('<rect x="5" y="8" width="38" height="25" rx="3"/><path d="M12 16h15M12 23h9"/><circle cx="34" cy="28" r="6"/><path d="M30 33v10l4-3 4 3V33"/>'),
  wird: ic('<circle cx="24" cy="19" r="13" stroke-dasharray=".1 5.34" stroke-width="4.4"/><path d="M24 32v5M20 44l4-7 4 7"/>'),
  about: ic('<circle cx="24" cy="24" r="17"/><path d="M24 22v11M24 15v.5"/>'),
  sources: ic('<path d="M24 12c-5-4-11-5-18-4v29c7-1 13 0 18 4 5-4 11-5 18-4V8c-7-1-13 0-18 4zM24 12v29"/>'),
  ask: ic('<path d="M21 9c1.6 9.5 4.500 12.400 14 14-9.500 1.600-12.400 4.500-14 14-1.600-9.500-4.500-12.400-14-14 9.500-1.600 12.400-4.500 14-14z"/><path d="M37 5c.6 3.400 1.600 4.400 5 5-3.400.6-4.400 1.600-5 5-.6-3.400-1.600-4.400-5-5 3.400-.6 4.400-1.600 5-5zM38 33c.5 2.700 1.300 3.500 4 4-2.700.5-3.500 1.300-4 4-.5-2.700-1.300-3.500-4-4 2.700-.5 3.500-1.300 4-4z"/>'),
  search: ic('<circle cx="21" cy="21" r="13"/><path d="M31 31l11 11"/>'),
  offer: ic('<rect x="5" y="12" width="38" height="26" rx="4"/><path d="M6 15l18 13 18-13"/>'),
  job: ic('<rect x="5" y="16" width="38" height="25" rx="4"/><path d="M17 16v-4a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v4M5 26c12 6 26 6 38 0"/>'),
  anger: ic('<path d="M5 22L24 6l19 16M10 19v23h28V19"/><path d="M26 18l-7 11h9l-6 9"/>'),
  envy: ic('<rect x="13" y="4" width="22" height="40" rx="5"/><circle cx="24" cy="18" r="5"/><path d="M16 33c1-5 4-7 8-7s7 2 8 7M21 39h6"/>'),
  home: ic('<path d="M6 23L24 8l18 15M11 20v21h26V20"/>'),
  path: ic('<path d="M5 41h38V11H33v10H23v10H13v10"/>'),
  journey: ic('<circle cx="11" cy="38" r="5"/><circle cx="37" cy="10" r="5"/><path d="M16 38h13a7 7 0 0 0 0-14H19a7 7 0 0 1 0-14h13"/>'),
  daily: ic('<rect x="8" y="10" width="32" height="30" rx="5"/><path d="M16 6v8M32 6v8M8 20h32M24 25l1.800 3.600 4 .6-2.900 2.800.7 4-3.600-1.900-3.600 1.900.7-4-2.900-2.800 4-.6z"/>'),
  journal: ic('<rect x="9" y="6" width="30" height="36" rx="4"/><path d="M16 18l3 3 5-6M16 31l3 3 5-6M30 19h3M30 32h3"/>'),
  measure: ic('<path d="M8 41V27h7v14zM21 41V17h7v24zM34 41V7h7v34z"/>')
};

const T = (x, y, t, s = 19, c = 'var(--ink)') => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}">${t}</text>`;
const fig = (vb, label, d, cap) => `<figure class="art"><svg viewBox="${vb}" role="img" aria-label="${label}" text-anchor="middle" font-weight="700">${d}</svg>${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
const mk = '<defs><marker id="mk" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.500" markerHeight="5.500" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="var(--mut)"/></marker></defs>';

const castle = (x, on) => {
  const w = on ? '#D9B25C' : 'var(--stone)', win = on ? '#FFF3C4' : '#10212A', s = 'stroke="var(--card)" stroke-width="3"';
  const tower = (tx, ty, tw) => `<path d="M${tx} 230V${ty}h${tw / 5}v10h${tw / 5}v-10h${tw / 5}v10h${tw / 5}v-10h${tw / 5}V230Z" fill="${w}" ${s}/><path d="M${tx + tw / 2 - 7} ${ty + 58}v-14a7 7 0 0 1 14 0v14z" fill="${win}"/>`;
  return `<g transform="translate(${x} 0)">${on ? '<circle cx="140" cy="120" r="128" fill="#F6C453" opacity=".16"/>' : ''}<rect x="40" y="136" width="200" height="94" fill="${w}" ${s}/>${tower(20, 100, 50)}${tower(210, 100, 50)}${tower(110, 62, 60)}<path d="M140 62V${on ? 18 : 30}" stroke="var(--ink)" stroke-width="3"/><path d="${on ? 'M140 18l40 12-40 12z' : 'M140 34l22 22-22-4z'}" fill="${on ? 'var(--g)' : 'var(--e)'}"/><path d="M118 230v-40a22 26 0 0 1 44 0v40z" fill="${on ? '#FFF3C4' : '#10212A'}"/>${on ? '' : '<path d="M70 230l14-34-12-18 16-26M206 230l-12-30 12-20" fill="none" stroke="#10212A" stroke-width="3"/>'}</g>`;
};
const heart = (x, n) => {
  const p = 'M0 62C-38 34-58 14-58-14A30 30 0 0 1 0-30 30 30 0 0 1 58-14C58 14 38 34 0 62Z', spots = [[-26, -10, 9], [22, 6, 8], [-4, 24, 10], [30, -20, 7], [-10, -22, 6]];
  return `<g transform="translate(${x} 78)"><path d="${p}" fill="${['#F6C453', '#E3AF48', '#8C6B3C', '#1A2328'][n]}" stroke="var(--line)" stroke-width="2"/>${n === 0 ? '<path d="M-40-14a18 18 0 0 1 16-18" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>' : ''}${spots.slice(0, [0, 2, 5, 0][n]).map(s => `<circle cx="${s[0]}" cy="${s[1]}" r="${s[2] * (n === 2 ? 1.5 : 1)}" fill="#1A2328"/>`).join('')}</g>`;
};
const tree = (x, k, label) => {
  const h = 34 + k * 30, r = 18 + k * 15, d = 16 + k * 24;
  return `<g transform="translate(${x} 170)"><path d="M0 0V${-h}" stroke="#8A5A2B" stroke-width="${6 + k * 6}" stroke-linecap="round"/><circle cx="0" cy="${-h - r * .5}" r="${r}" fill="var(--g)"/><circle cx="${-r * .7}" cy="${-h}" r="${r * .7}" fill="var(--g)"/><circle cx="${r * .7}" cy="${-h}" r="${r * .7}" fill="var(--g)"/><path d="M0 0V${d}M0 4Q${-r} 8 ${-r * 1.1} ${d * .8}M0 4Q${r} 8 ${r * 1.1} ${d * .8}" fill="none" stroke="#A8743D" stroke-width="${3 + k * 1.5}" stroke-linecap="round"/></g>${T(x, 268, label)}`;
};

window.ART = {
  cycle: () => fig('0 0 640 380', 'الروح تمدّ القلب، والنفس تطلب، والعقل يزن، ثم يقرّر القلب وتنفّذ الجوارح، والفعل يعود فيغذّي من أطعته', mk + `<g fill="none" stroke="var(--mut)" stroke-width="3" marker-end="url(#mk)"><path d="M320 98v28"/><path d="M462 190h-70"/><path d="M178 190h70"/><path d="M320 256v34"/><path d="M394 326Q520 318 522 250"/><path d="M246 326Q120 318 118 250"/></g><circle cx="320" cy="190" r="84" fill="#F6C453" opacity=".22"/><circle cx="320" cy="190" r="62" fill="#F6C453"/><circle cx="320" cy="52" r="44" fill="#14684F"/><circle cx="522" cy="190" r="54" fill="#70406B"/><circle cx="118" cy="190" r="54" fill="#26578C"/><rect x="250" y="296" width="140" height="60" rx="30" fill="#A63F25"/>` + T(320, 199, 'القلب', 28, '#14272E') + T(320, 60, 'الروح', 23, '#fff') + T(522, 198, 'النفس', 24, '#fff') + T(118, 198, 'العقل', 24, '#fff') + T(320, 334, 'الجوارح', 23, '#fff') + T(422, 176, 'تطلب', 18) + T(216, 176, 'يزن', 18) + T(272, 118, 'تمدّه', 18) + T(286, 284, 'يقرّر', 18) + T(572, 312, 'يغذّيها', 17) + T(74, 312, 'أو يقوّيه', 17)),
  castles: () => fig('0 -14 640 294', 'حصنان: مملكة منتظمة مضيئة، ومملكة منقلبة مظلمة', castle(350, true) + castle(10, false) + T(490, 266, 'مملكة منتظمة', 21, 'var(--g)') + T(150, 266, 'مملكة منقلبة', 21, 'var(--e)')),
  fort: () => fig('150 -14 340 268', 'القلب حصن له أبواب', castle(180, true)),
  hearts: () => fig('0 0 640 200', 'أربعة قلوب يزداد سوادها من السليم إلى الران', [0, 1, 2, 3].map(n => heart(560 - n * 160, n)).join('') + ['قلب سليم', 'نكت متفرّقة', 'سواد يتراكم', 'الرّان'].map((t, n) => T(560 - n * 160, 182, t)).join('')),
  loop: () => {
    const N = ['نعمة', 'غفلة', 'ذنب', 'قسوة', 'تزيين', 'إمهال'], C = ['#14684F', '#765300', '#A65A25', '#A63F25', '#7C2C1B', '#4A1D12'];
    const at = (i, r) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [320 + r * Math.cos(a), 200 + r * Math.sin(a)].map(v => +v.toFixed(1)); };
    return fig('80 0 480 400', 'دائرة من ست مراحل: نعمة، غفلة، ذنب، قسوة، تزيين، إمهال، وفي وسطها باب التوبة', mk + `<circle cx="320" cy="200" r="142" fill="none" stroke="var(--line)" stroke-width="5"/>` + N.map((_, i) => { const [x, y] = at(i, 92), [u, v] = at(i, 68); return `<path d="M${x} ${y}L${u} ${v}" stroke="var(--g)" stroke-width="3" stroke-dasharray="5 5" fill="none"/>`; }).join('') + '<circle cx="320" cy="200" r="60" fill="#F6C453"/>' + T(320, 194, 'باب', 22, '#14272E') + T(320, 222, 'التوبة', 22, '#14272E') + N.map((t, i) => { const [x, y] = at(i, 142); return `<circle cx="${x}" cy="${y}" r="46" fill="${C[i]}"/>` + T(x, y + 7, t, 20, '#fff'); }).join(''));
  },
  tree: () => fig('0 0 640 285', 'شجرة العادة تكبر وتتعمّق جذورها كلما تأخّر قلعها', '<path d="M20 170H620" stroke="var(--line)" stroke-width="4"/>' + tree(540, 0, 'اليوم') + tree(340, 1, 'بعد سنة') + tree(118, 2, 'بعد سنوات'))
};

/* باب منير في أعلى السلّم: غاية الطريق */
window.GATE = v => `<svg class="gate" viewBox="0 0 120 170" aria-hidden="true" style="--v:${v}"><defs><linearGradient id="gt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6D8"/><stop offset="1" stop-color="#F0B53F"/></linearGradient></defs><path d="M8 170V74C8 42 42 34 60 8c18 26 52 34 52 66v96z" fill="#2B6679"/><path d="M22 170V80c0-24 24-32 38-50 14 18 38 26 38 50v90z" fill="url(#gt)" opacity="${.35 + .65 * v}"/></svg>`;
})();
