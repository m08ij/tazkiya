(() => {
'use strict';
const APP = window.APP = { V: new URL(document.currentScript.src).searchParams.get('v') };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const main = $('#main'), C = window.COURSE, KEY = 'tazkiya', PASS = 3;

/* ---------- الحفظ ---------- */
const blank = () => ({ id: Math.random().toString(36).slice(2, 10), name: '', done: {}, quiz: {}, task: {}, weeks: {}, trips: {}, cards: {}, cal: {}, people: [] });
const blankFill = raw => { const b = blank(), o = { ...b, ...raw }; for (const k of ['done', 'quiz', 'task', 'weeks', 'trips', 'cards', 'cal']) if (!o[k] || typeof o[k] !== 'object') o[k] = {}; if (!Array.isArray(o.people)) o.people = []; return o; };
let S = blank(), canSave = true;
try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && typeof raw === 'object') S = blankFill(raw); } catch { /* بيانات تالفة أو تخزين محجوب: نبدأ من جديد */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { if (canSave) toast('المتصفح يمنع الحفظ، فلن يبقى تقدّمك بعد إغلاق الصفحة'); canSave = false; } };
const save = () => { S.at = Date.now(); store(); APP.onSave?.(); };
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3600); }

/* نوافذ المنصة بدل نوافذ المتصفح */
const modal = (html, cls = '') => new Promise(done => {
  const d = document.createElement('dialog'); d.className = 'dlg ' + cls; d.innerHTML = `<form method="dialog" class="stack">${html}</form>`; document.body.append(d);
  const end = v => { d.remove(); done(v); }; d.addEventListener('close', () => end(d.returnValue)); d.addEventListener('submit', e => { const v = e.submitter?.value || ''; e.preventDefault(); d.close(v); end(v); }); d.addEventListener('click', e => { if (e.target === d) d.close(''); }); d.showModal();
});
const sure = async (t, yes = 'نعم، تابع') => (await modal(`<p class="dq">${esc(t)}</p><div class="row"><button class="btn" value="ok">${yes}</button><button class="btn line" value="" autofocus>إلغاء</button></div>`)) === 'ok';

/* ---------- التقدّم ---------- */
const lid = (u, i) => `${u.id}-${i + 1}`;
const passed = u => (S.quiz[u.id]?.s || 0) >= PASS;
const parts = u => [...u.lessons.map((l, i) => ({ h: 'l/' + lid(u, i), t: l.t, on: !!S.done[lid(u, i)] })), { h: 'q/' + u.id, t: 'اختبار الوحدة', on: passed(u) }, { h: 't/' + u.id, t: 'الواجب التطبيقي', on: !!(S.task[u.id] || '').trim() }];
const full = u => parts(u).slice(0, -1).every(x => x.on);
const all = () => C.flatMap(parts);
const started = () => all().some(x => x.on);
const nextPart = () => all().find(x => !x.on);
const nowUnit = () => C.find(u => !full(u));
const goUnit = u => (parts(u).find(x => !x.on) || parts(u)[0]).h;

/* ---------- الرسوم ---------- */
let ln = 0;
const lamp = (v = 1) => { const i = 'g' + (++ln); return `<svg class="lamp" style="--v:${v}" viewBox="0 0 120 200" aria-hidden="true"><defs><radialGradient id="${i}"><stop offset="0" stop-color="#FFF6D8"/><stop offset=".4" stop-color="#FFDD8A" stop-opacity=".75"/><stop offset="1" stop-color="#F6C453" stop-opacity="0"/></radialGradient></defs><g class="sw"><path d="M60 0V34" stroke="#C68E22" stroke-width="3"/><circle cx="60" cy="38" r="6" fill="none" stroke="#E0A93A" stroke-width="3"/><path d="M60 44C61 56 88 58 90 78H30C32 58 59 56 60 44Z" fill="#D79D2E"/><path d="M26 78H94V86H26Z" fill="#F0BE50"/><path d="M30 86H90L100 118 86 160H34L20 118Z" fill="#1B4552"/><path class="pane" d="M30 86H90L100 118 86 160H34L20 118Z" fill="#E9B44C" fill-opacity=".62"/><circle class="halo" cx="60" cy="122" r="58" fill="url(#${i})"/><path class="fl" d="M60 96C64 110 74 116 74 130A14 14 0 0 1 46 130C46 118 58 112 60 96Z" fill="#FFF9E6"/><path d="M30 86L20 118 34 160M90 86L100 118 86 160M60 86V94M20 118H36M84 118H100M46 160V146M74 160V146" fill="none" stroke="#D79D2E" stroke-width="3.5" stroke-linejoin="round"/><path d="M32 160H88V168H32ZM42 168H78L70 180H50Z" fill="#D79D2E"/><path d="M60 180V192" stroke="#D79D2E" stroke-width="4" stroke-linecap="round"/></g></svg>`; };

/* ---------- كتل المحتوى ---------- */
const PAL = { up: ['#7A4A3C', '#7D5B2C', '#5F662F', '#3C6A46', '#1F6B57', '#175A66', '#0F3F50'], down: ['#F6D58B', '#F0B56B', '#DE8C55', '#B5532F', '#9A3A22', '#5E1F12'] };
const block = b => {
  const [k, x, y, z, w] = b;
  switch (k) {
    case 'art': return ART[x] ? ART[x]() : '';
    case 'p': return `<p>${esc(x)}</p>`;
    case 'a': { const v = window.AYAT[`${x}|${y}`]; return v ? `<blockquote class="aya">﴿${esc(v[0])}﴾<footer><a href="https://quran.com/${v[2]}" target="_blank" rel="noopener">${esc(v[1])}</a></footer></blockquote>` : ''; }
    case 'h': return `<blockquote class="had">«${esc(x)}»<footer>${esc(y)}</footer></blockquote>`;
    case 'q': return `<blockquote class="say-q">${esc(x)}<footer>${esc(y)}</footer></blockquote>`;
    case 'note': return `<section class="note"><h3>${esc(x)}</h3><p>${esc(y)}</p></section>`;
    case 'list': return `<section class="lst"><h3>${esc(x)}</h3><ul>${y.map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>`;
    case 'cards': return `<div class="quad">${x.map(c => `<div class="t-${c[2]}"><h3>${esc(c[0])}</h3><p>${esc(c[1])}</p></div>`).join('')}</div>`;
    case 'duo': { const u = i => i.map(t => `<li>${esc(t)}</li>`).join(''); return `<div class="duo"><div class="up"><h3>${esc(x)}</h3><ul>${u(y)}</ul></div><div class="dn"><h3>${esc(z)}</h3><ul>${u(w)}</ul></div></div>`; }
    case 'steps': return `<ol class="steps">${x.map(s => `<li><b>${esc(s[0])}</b>${s[1] ? `<p>${esc(s[1])}</p>` : ''}</li>`).join('')}</ol>`;
    case 'tbl': return `<div class="tbl st"><table><thead><tr>${x.map(t => `<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${y.map(r => `<tr>${r.map((c, i) => i ? `<td data-l="${esc(x[i])}">${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    case 'stair': { const n = y.length, pal = PAL[x]; return `<div class="stair ${x}" style="--n:${n}"><div class="cols">${y.map((s, i) => { const up = x === 'up', c = pal[Math.round(i * (pal.length - 1) / Math.max(1, n - 1))], hgt = 34 + 66 * (up ? i : n - 1 - i) / Math.max(1, n - 1); return `<button type="button" data-stair="${esc(s[1])}" aria-pressed="${!i}" style="--k:${i};height:${hgt}%;background:${c};color:${!up && i < 3 && c !== '#B5532F' ? '#14272E' : '#fff'}">${esc(s[0])}</button>`; }).join('')}</div><div class="out" aria-live="polite"><b>${esc(y[0][0])}</b><p>${esc(y[0][1])}</p></div></div>`; }
  }
  return '';
};

/* ---------- الصفحات ---------- */
const NAV = [['home', 'الرئيسية'], ['wird', 'وردي'], ['daily', 'بطاقة اليوم'], ['path', 'المسار'], ['tools', 'أدواتي'], ['class', 'دورتي'], ['journey', 'الرحلة التفاعلية'], ['refs', 'المراجع'], ['cert', 'الشهادة'], ['search', 'بحث'], ['about', 'عن المنصة']];
let route = 'home', first = true;
const page = (title, lead, body) => `<section class="lead at-${route}"><div class="wrap"><div><h1>${title}</h1>${lead ? `<p>${lead}</p>` : ''}</div>${ICON[TICON[route] || route] || ICON.path}</div></section><div class="wrap page">${body}</div>`;
const TICON = { class: 'coach', staff: 'cert', org: 'orgs', ask: 'ask', refs: 'sources', data: 'sources', join: 'coach', account: '1', privacy: 'sources', verify: 'cert' }, FORM = {}, P = {};

/* قائمة «ماذا بعد؟» المشتركة بين المتدرّب والمدرّب */
const todo = L => { const k = L.findIndex(x => !x.done); return `<ul class="todo">${L.map((x, i) => `<li class="${x.done ? 'ok' : i === k ? 'hot' : ''}"><span class="mk" aria-hidden="true">${x.done ? '✓' : x.n ?? ''}</span><div><b>${x.t}</b>${x.d ? `<small>${x.d}</small>` : ''}</div>${x.done ? '' : x.act ? `<button class="btn${i === k ? '' : ' line'}" data-act="${x.act}"${x.v ? ` data-v="${x.v}"` : ''}>${x.b}</button>` : `<a class="btn${i === k ? '' : ' line'}" href="#${x.h}">${x.b}</a>`}</li>`).join('')}</ul>`; };
const climb = () => { const nu = nowUnit(); return `<ol class="climb" aria-label="وحدات البرنامج">${C.map((u, i) => { const now = nu ? nu === u : i === 7; return `<li style="--i:${i + 1}" class="${full(u) ? 'done' : now ? 'now' : ''}">${i === 7 ? GATE(C.filter(full).length / 8) : ''}${now ? lamp(1) : ''}<a href="#${goUnit(u)}" aria-label="الوحدة ${u.id}: ${u.name}${full(u) ? '، مكتملة' : ''}"><b>${u.id}</b><span>${u.name}</span></a></li>`; }).join('')}</ol>`; };
const glow = () => { const h = $('.hero'), l = $('.climb .lamp'); if (!l) return; const p = h.getBoundingClientRect(), b = l.getBoundingClientRect(); h.style.setProperty('--mx', b.left + b.width / 2 - p.left + 'px'); h.style.setProperty('--my', b.top + b.height / 2 - p.top + 'px'); };
const star = (u, cls = '') => `<span class="star ${cls}">${ICON[u.id]}</span>`;
const cnt = u => parts(u).filter(x => x.on).length;
P.home = () => {
  const np = nextPart(), a = all(), n = a.filter(x => x.on).length, on = started(), cu = np && C.find(u => parts(u).some(x => x.h === np.h));
  const me = APP.today?.(), w = APP.staffHome?.();
  if (me) return ['الرئيسية', `<section class="hero me${first ? ' enter' : ''}"><div class="wrap"><div class="say"><h1>${me.h}</h1><p>${me.p}</p><div class="prog"><p><b>${n}</b> من ${a.length} محطة</p><div class="bar"><i style="width:${n / a.length * 100}%"></i></div></div>${np ? `<a class="btn lit big" href="#${np.h}">${on ? 'أكمل' : 'ابدأ'}: ${np.t}</a>` : '<a class="btn lit big" href="#cert">افتح شهادتك</a>'}</div>${climb()}</div></section>${APP.dailyBand?.() || ''}
  <section class="sec"><div class="wrap split wide"><div class="stack"><h2>${me.title}</h2>${todo(me.list)}</div><div class="stack">${me.side}${installCard()}</div></div></section>
  <section class="sec"><div class="wrap"><div class="head"><h2>أدوات ترافقك كل يوم</h2></div>${toolTiles()}</div></section>`, () => { glow(); APP.dailyFill?.(); }];
  return ['الرئيسية', `<section class="hero${first ? ' enter' : ''}"><div class="wrap"><div class="say">${w ? w : `<h1>من خاطرة عابرة إلى نفس مطمئنة</h1><p>برنامج تدريبي من ثماني وحدات عن النفس والروح والعقل، في ضوء القرآن والسنة وكلام العلماء.</p><div class="row"><a class="btn lit big" href="#${np ? np.h : 'cert'}">${!np ? 'افتح شهادتك' : on ? 'أكمل من حيث توقفت' : 'ابدأ الدرس الأول'}</a><button class="btn line big" data-act="tour">جولة في المنصة</button></div>`}</div>
  ${climb()}</div></section>${APP.dailyBand?.() || ''}
  <div class="wrap"><div class="here">${cu ? star(cu, 'gold') + `<div><p class="mut">${on ? 'محطتك التالية' : 'محطتك الأولى'}</p><p class="big">${np.t}</p><p class="mut">الوحدة ${cu.id}: ${cu.name}</p></div>` : `<div><p class="big">أتممت كل المحطات</p></div>`}<div class="prog"><p><b>${n}</b> من ${a.length} محطة</p><div class="bar"><i style="width:${n / a.length * 100}%"></i></div></div></div></div>
  <section class="sec"><div class="wrap"><div class="head"><h2>ثماني وحدات، تبدأ بك وتنتهي بالطمأنينة</h2></div><ul class="tiles">${C.map(u => `<li><a href="#${goUnit(u)}" class="c${u.id}">${star(u)}<h3>${u.id}. ${u.name}</h3><p>${u.sum}</p><span class="st">${full(u) ? 'مكتملة' : cnt(u) ? `أنجزت ${cnt(u)} من ${parts(u).length}` : `${u.lessons.length} دروس واختبار`}</span></a></li>`).join('')}</ul></div></section>
  <section class="sec"><div class="wrap"><div class="band"><div class="stack"><h2>ماذا ستفعل لو لم يرك أحد؟</h2><p>أربعة مواقف من الحياة. كل اختيار سبب، والمشهد التالي هو النتيجة. راقب ضوء القلب كيف يخفت أو يعود.</p><div class="row"><a class="btn lit big" href="#journey">ادخل الرحلة</a></div></div><div class="dim">${lamp(1)}${lamp(.5)}${lamp(.08)}</div></div></div></section>
  <section class="sec"><div class="wrap"><div class="head"><h2>أدوات ترافقك كل يوم</h2></div>${toolTiles()}</div></section>
  <section class="sec"><div class="wrap split"><div class="stack"><h2>كيف يسير البرنامج؟</h2><ol class="how"><li><div><b>قِس نفسك أولًا</b>عشر عبارات تعرف بها أين تقف الآن. <a href="#measure">ابدأ القياس</a></div></li><li><div><b>ادرس وحدة</b>دروس قصيرة، ثم أربعة أسئلة، ثم واجب من حياتك.</div></li><li><div><b>حاسب نفسك كل ليلة</b>عشر علامات في <a href="#journal">دفتر أسبوعي</a> لا يراه غيرك.</div></li><li><div><b>قِس مرة ثانية</b>قارن النتيجتين واستلم شهادة الإتمام.</div></li></ol></div>
  <form class="panel stack" data-form="name"><h2>${S.name ? 'أهلًا ' + esc(S.name) : 'عرّفنا باسمك'}</h2><p class="mut">يظهر اسمك في الشهادة ولمدرّبك إن انضممت إلى دورة. يمكنك البدء بدونه.</p><label class="f">الاسم<input type="text" name="name" maxlength="60" autocomplete="name" value="${esc(S.name)}"></label><button class="btn">احفظ الاسم</button></form></div></section>${installCard('wrap')}`, () => { glow(); APP.dailyFill?.(); }];
};

const links = (u, cur) => `<ul class="links">${parts(u).map(x => `<li><a href="#${x.h}"${x.h === cur ? ' aria-current="page"' : ''}><span class="dot${x.on ? ' on' : ''}" aria-hidden="true">${x.on ? '✓' : ''}</span>${x.t}${x.on ? '<span class="vh">، مكتمل</span>' : ''}</a></li>`).join('')}</ul>`;
P.path = () => {
  const a = all(), n = a.filter(x => x.on).length, nu = nowUnit() || C[0];
  return ['المسار', page('المسار', 'رُتّبت الوحدات ليبني بعضها على بعض، وكلها مفتوحة لك. اضغط الوحدة لترى دروسها.', `<div class="total"><p><b>أنجزت ${n} من ${a.length}</b></p><div class="bar"><i style="width:${n / a.length * 100}%"></i></div></div><ol class="road">${C.map(u => `<li class="${full(u) ? 'full' : u === nu ? 'cur' : ''}">${star(u, full(u) ? 'gold' : '')}<details${u === nu ? ' open' : ''}><summary><span class="ttl"><h2>${u.id}. ${u.name}</h2><span class="mut">${u.sum}</span></span><span class="st">${full(u) ? 'مكتملة' : cnt(u) ? `${cnt(u)} من ${parts(u).length}` : 'لم تبدأ'}</span></summary>${links(u)}<a class="btn" href="#${goUnit(u)}">${full(u) ? 'راجع الوحدة' : cnt(u) ? 'أكمل الوحدة' : 'ابدأ الوحدة'}</a></details></li>`).join('')}</ol>`)];
};
const around = cur => { const a = all(), i = a.findIndex(x => x.h === cur); return [a[i - 1], a[i + 1]]; };
const shell = (u, cur, title, meta, body) => { const ps = parts(u); return `<section class="lead c${u.id}"><div class="wrap"><div><p class="crumb"><a href="#path">المسار</a>، الوحدة ${u.id}: ${u.name}</p><h1>${title}</h1><p>${meta}</p><div class="segs" aria-hidden="true">${ps.map(x => `<i class="${x.h === cur ? 'at' : x.on ? 'on' : ''}"></i>`).join('')}</div></div>${ICON[u.id]}</div></section><div class="readbar" aria-hidden="true"></div><div class="wrap page lesson"><article>${body}</article><aside aria-label="محتوى الوحدة"><h3>في هذه الوحدة</h3>${links(u, cur)}</aside></div>`; };

P.l = id => {
  const [a, b] = (id || '').split('-').map(Number), u = C[a - 1], l = u?.lessons[b - 1]; if (!l) return;
  const cur = 'l/' + id, [pv, nx] = around(cur), min = Math.max(2, Math.round(JSON.stringify(l.b).split(/\s+/).length / 130));
  return [l.t, shell(u, cur, l.t, `الدرس ${b} من ${u.lessons.length}، قراءته نحو ${min} دقائق`.replace('2 دقائق', 'دقيقتين'), `<div class="fsz" role="group" aria-label="حجم الخط"><button data-act="fs" data-d="-1" aria-label="صغّر الخط">أ</button><button data-act="fs" data-d="1" aria-label="كبّر الخط">أ</button>${APP.canRead?.() ? '<button class="say-b" data-act="read" aria-pressed="false">استمع</button>' : ''}</div>${l.b.map(block).join('')}${APP.unitExtra?.(a) || ''}<div class="flow">${pv ? `<a class="btn line" href="#${pv.h}">السابق</a>` : '<span></span>'}<button class="btn big" data-act="done" data-id="${id}" data-next="${nx.h}">${S.done[id] ? 'التالي: ' + nx.t : 'أتممت الدرس'}</button></div>`)];
};

/* الاختبار: سؤال بعد سؤال مع شرح فوري */
let qz = null;
const newQuiz = (id, u) => ({ id, i: 0, ans: [], ord: u.quiz.map(x => x[1].map((_, k) => [Math.random(), k]).sort((m, n) => m[0] - n[0]).map(m => m[1])) });
P.q = id => {
  const u = C[id - 1]; if (!u) return; if (!qz || qz.id !== id) qz = newQuiz(id, u);
  const old = S.quiz[id], N = u.quiz.length, cur = 'q/' + id, title = 'اختبار الوحدة', meta = 'أربعة أسئلة، وتجتازها بثلاث إجابات صحيحة. يمكنك الإعادة متى شئت.';
  if (qz.i >= N) {
    const s = qz.ans.filter(k => k === 0).length, ok = s >= PASS;
    return ['نتيجة ' + u.name, shell(u, cur, title, meta, `${ok && full(u) ? `<div class="cheer">${lamp(1)}<div><h2>أضأت مشكاة الوحدة ${u.id}</h2><p>أتممت «${u.name}». ${C.filter(full).length < 8 ? `بقي ${8 - C.filter(full).length} من ثماني مشكاوات.` : 'اكتملت المشكاوات الثماني، وشهادتك جاهزة.'}</p></div></div>` : ''}<div class="res stack${ok ? '' : ' bad'}"><h2 id="qh" tabindex="-1">${s} من ${N}</h2><p>${ok ? 'اجتزت الاختبار. بقي أن تطبّق ما تعلمته.' : 'لم تجتز بعد. راجع ما فاتك ثم أعد المحاولة.'}</p><div class="row">${ok ? `<a class="btn big" href="#t/${id}">افتح الواجب</a>` : ''}<button class="btn ${ok ? 'line' : 'big'}" data-act="again">أعد الاختبار</button></div></div>${s < N ? `<section class="lst"><h3>راجع هذه</h3><ul>${u.quiz.map((x, i) => qz.ans[i] ? `<li><b>${x[0]}</b><br>${x[1][0]}. ${x[2]}</li>` : '').join('')}</ul></section>` : ''}`)];
  }
  const x = u.quiz[qz.i], got = qz.ans[qz.i], done = got !== undefined;
  return ['اختبار ' + u.name, shell(u, cur, title, meta + (old ? ` أفضل نتيجة لك: ${old.s} من ${N}.` : ''), `<div class="qcard"><p class="mut">السؤال ${qz.i + 1} من ${N}</p><h2 id="qh" tabindex="-1">${x[0]}</h2><div class="opts" role="group" aria-labelledby="qh">${qz.ord[qz.i].map(k => `<button class="ans${done && k === 0 ? ' ok' : done && k === got ? ' no' : ''}" data-act="ans" data-k="${k}"${done ? ' disabled' : ''}><span>${x[1][k]}</span>${done && k === 0 ? '<b>الصحيح</b>' : done && k === got ? '<b>إجابتك</b>' : ''}</button>`).join('')}</div>${done ? `<div class="fb ${got ? 'no' : 'ok'}"><p id="fb" tabindex="-1"><b>${got ? 'ليست هذه.' : 'أحسنت، صحيح.'}</b> ${x[2]}</p><button class="btn big" data-act="nextq">${qz.i + 1 < N ? 'السؤال التالي' : 'اعرض النتيجة'}</button></div>` : ''}</div>`)];
};
P.t = id => {
  const u = C[id - 1]; if (!u) return; const nx = C[id];
  return ['واجب ' + u.name, shell(u, 't/' + id, 'الواجب التطبيقي', 'خطوة صغيرة تنقل ما تعلمته إلى حياتك.', `<p class="ask">${u.task}</p><form class="stack" data-form="task" data-id="${id}"><label class="f">إجابتك<textarea name="a" maxlength="3000">${esc(S.task[id])}</textarea></label><p class="mut">${APP.canHand?.() ? 'عند التسليم يقرؤها مدرّبك ويكتب لك ملاحظته. ويمكنك حفظها الآن وتسليمها لاحقًا.' : 'تُحفظ لك وحدك.'}</p><div class="row">${APP.canHand?.() ? '<button class="btn big" name="to" value="send">سلّم إلى مدرّبك</button><button class="btn line">احفظ دون تسليم</button>' : '<button class="btn big">احفظ الواجب</button>'}<a class="btn text" href="#${nx ? 'l/' + nx.id + '-1' : 'measure'}">${nx ? 'الوحدة التالية: ' + nx.name : 'القياس البعدي'}</a></div></form>${APP.taskExtra?.(id) || ''}`)];
};

/* الرحلة */
P.journey = () => ['الرحلة التفاعلية', page('الرحلة التفاعلية', 'اختر أولًا ما تظن أنك ستفعله حقًّا، لا ما ينبغي أن تفعله. ثم أعد الرحلة واختر الأفضل، ولاحظ الفرق.', `<div class="trips">${Object.entries(JOURNEYS).map(([k, j]) => { const ends = Object.keys(j.nodes).filter(n => j.nodes[n].end), seen = S.trips[k] || []; return `<section class="tripcard"><div class="tt">${ICON[k]}<h2>${j.name}</h2></div><p>${j.intro}</p><div class="ends">${ends.map(n => `<span class="${seen.includes(n) ? 'on' : ''}">${lamp(seen.includes(n) ? j.nodes[n].v : 0)}<small>${seen.includes(n) ? j.nodes[n].t : 'لم تُكتشف'}</small></span>`).join('')}</div><a class="btn lit big" href="#j/${k}">${seen.length ? 'جرّب طريقًا آخر' : 'ابدأ الموقف'}</a></section>`; }).join('')}</div>`)];
let trip = null;
P.j = k => {
  const j = JOURNEYS[k]; if (!j) return; if (!trip || trip.k !== k) trip = { k, path: [j.start] };
  const n = j.nodes[trip.path.at(-1)];
  if (n.end) { const s = S.trips[k] = S.trips[k] || [], id = trip.path.at(-1); if (!s.includes(id)) { s.push(id); save(); } }
  return [j.name, `<section class="trip" style="--v:${n.v}"><div class="wrap"><div class="stack"><p class="crumb"><a href="#journey">الرحلة التفاعلية</a>، ${j.name}</p>${trip.path.length < 2 ? '' : `<ol class="trail" aria-label="خطواتك">${trip.path.map(p => `<li>${j.nodes[p].t}</li>`).join('')}</ol>`}<h1 tabindex="-1">${n.t}</h1><p class="story">${n.x}</p>
  ${n.w ? `<p class="whisper"><small>الصوت الذي يهمس</small>«${n.w}»</p>` : ''}
  ${n.r ? `<dl class="state" style="width:100%"><dt>السبب</dt><dd>${n.r[0]}</dd><dt>النتيجة</dt><dd>${n.r[1]}</dd></dl>` : ''}
  ${n.c ? `<div class="choice" role="group" aria-label="ماذا تفعل؟"><h2>ماذا تفعل؟</h2>${n.c.map(c => `<button data-act="choose" data-to="${c[1]}">${c[0]}</button>`).join('')}</div>` : ''}
  ${block(n.e)}
  <div class="row">${n.end ? `<button class="btn lit" data-act="restart">أعد التجربة</button><a class="btn line" href="#${n.go[1]}">اقرأ: ${n.go[0]}</a>` : trip.path.length > 1 ? '<button class="btn line" data-act="undo">ارجع خطوة</button>' : ''}</div></div>
  <div class="side">${lamp(n.v)}<dl class="state"><dt>النفس</dt><dd>${n.s[0]}</dd><dt>الروح</dt><dd>${n.s[1]}</dd><dt>العقل</dt><dd>${n.s[2]}</dd></dl></div></div></section>`];
};

/* المحاسبة: الأسبوع يبدأ السبت */
const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const dkey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const satOf = off => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 1) % 7 + off * 7); return d; };
let wk = 0;
const dayCount = d => { const s = new Date(d), i = (s.getDay() + 1) % 7; s.setDate(s.getDate() - i); const w = S.weeks[dkey(s)] || {}; return HABITS.filter((_, h) => w[`${h}-${i}`]).length; };
const daysAgo = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const streak = () => { let n = 0, i = dayCount(daysAgo(0)) ? 0 : 1; while (n < 999 && dayCount(daysAgo(i++))) n++; return n; };
const heat = () => { const k = streak(); return `<h2>آخر ثلاثين يومًا</h2><p>${k > 1 ? `حاسبت نفسك <b>${k}</b> ${k === 2 ? 'يومين' : k < 11 ? 'أيام' : 'يومًا'} متتابعة. لا تكسر السلسلة الليلة.`.replace('<b>2</b> يومين', '<b>يومين</b>') : 'كل مربع يوم. يزداد نوره بعدد العلامات التي وضعتها فيه.'}</p><div class="heat" role="img" aria-label="عدد العلامات في آخر ثلاثين يومًا">${Array.from({ length: 30 }, (_, i) => { const d = daysAgo(29 - i), c = dayCount(d); return `<i style="--c:${c / 10}" title="${d.getDate()}/${d.getMonth() + 1}: ${c} من 10"><span>${d.getDate()}</span></i>`; }).join('')}</div>`; };
const weak = w => { const c = HABITS.map((_, i) => DAYS.filter((_, d) => w[`${i}-${d}`]).length), m = Math.min(...c); return Object.keys(w).length ? `الصف الأضعف حتى الآن: «${HABITS[c.indexOf(m)]}» (${m} من 7). اجعله شرطك للأسبوع القادم.` : 'اضغط المربع لتضع العلامة. لا تجمع درجة، بل ابحث عن الصف الأضعف.'; };
P.journal = () => {
  const st = satOf(wk), w = S.weeks[dkey(st)] || {}, today = dkey(new Date());
  const ds = DAYS.map((n, i) => { const d = new Date(st); d.setDate(d.getDate() + i); return { n, t: `${d.getDate()}/${d.getMonth() + 1}`, now: dkey(d) === today }; });
  return ['دفتر المحاسبة', page('دفتر المحاسبة', 'خمس دقائق قبل النوم. هذا بينك وبين ربك، ولا يدخل في تقرير المدرّب.', `<div class="stack"><div class="wkbar noprint"><button class="btn line" data-act="week" data-d="-1">الأسبوع السابق</button><b>${wk === 0 ? 'هذا الأسبوع' : `أسبوع ${ds[0].t}`}</b><button class="btn line" data-act="week" data-d="1"${wk >= 0 ? ' disabled' : ''}>الأسبوع التالي</button><button class="btn text" data-act="print">اطبع الورقة</button></div>
  <div class="tbl jr"><table><thead><tr><th scope="col">هل فعلت اليوم؟</th>${ds.map(d => `<th scope="col" class="${d.now ? 'td' : ''}"><span class="al">ال</span>${d.n.slice(2)}<small>${d.t}</small></th>`).join('')}</tr></thead><tbody>${HABITS.map((x, i) => `<tr><th scope="row">${x}</th>${ds.map((d, k) => `<td class="${d.now ? 'td' : ''}"><button class="tickb" data-act="tick" data-k="${i}-${k}" aria-pressed="${!!w[`${i}-${k}`]}" aria-label="${x}، ${d.n}">✓</button></td>`).join('')}</tr>`).join('')}</tbody></table></div><p id="weak" class="note" aria-live="polite">${weak(w)}</p><section class="panel stack noprint" id="heat">${heat()}</section>${block(['a', '75:14', ''])}</div>`)];
};

/* القياس */
const SC = ['أبدًا', 'نادرًا', 'أحيانًا', 'غالبًا', 'دائمًا'];
let measuring = null;
const sum = a => a.reduce((x, y) => x + y, 0);
P.measure = () => {
  const mode = measuring || (!S.pre ? 'pre' : null);
  if (mode) return ['قياسي', page(mode === 'pre' ? 'القياس القبلي' : 'القياس البعدي', 'أجب عمّا حدث فعلًا في آخر أسبوعين. هذا المقياس للتأمل الشخصي، وليس تشخيصًا.', `<form class="stack" data-form="measure" data-mode="${mode}" style="max-width:780px">${MEASURE.map((m, i) => `<fieldset><legend>${m}</legend><div class="scale">${SC.map((s, k) => `<label><input type="radio" name="m${i}" value="${k + 1}" required>${s}</label>`).join('')}</div></fieldset>`).join('')}<div class="row"><button class="btn">احفظ القياس</button>${measuring && S.pre ? '<button type="button" class="btn text" data-act="measure" data-mode="">إلغاء</button>' : ''}</div></form>`)];
  const o = S.post, low = S.pre.indexOf(Math.min(...(o || S.pre))), lowI = (o || S.pre).indexOf(Math.min(...(o || S.pre)));
  return ['قياسي', page('قياسي', o ? `القبلي ${sum(S.pre)} من 50، والبعدي ${sum(o)} من 50.` : `نتيجتك القبلية ${sum(S.pre)} من 50. أعد القياس بعد أن تنهي الوحدات.`, `<div class="stack"><div class="note"><h3>ابدأ من هنا</h3><p>أقل عبارة عندك الآن: «${MEASURE[lowI < 0 ? low : lowI]}».</p></div><div class="panel cmp">${MEASURE.map((m, i) => `<div><span>${m}</span><div class="bars"><span>قبل</span><div class="bar pre"><i style="width:${S.pre[i] * 20}%"></i></div><b>${S.pre[i]}</b>${o ? `<span>بعد</span><div class="bar"><i style="width:${o[i] * 20}%"></i></div><b>${o[i]}</b>` : ''}</div></div>`).join('')}</div><div class="row"><button class="btn" data-act="measure" data-mode="post">${o ? 'أعد القياس البعدي' : 'ابدأ القياس البعدي'}</button><button class="btn text" data-act="measure" data-mode="pre">أعد القياس القبلي</button>${o && C.every(full) ? '<a class="btn lit" href="#cert">افتح شهادتك</a>' : ''}</div></div>`)];
};

/* التثبيت على الجوال */
let inst = null;
const standalone = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
const installCard = (cls = '') => standalone() || (!inst && !ios) ? '<div class="inst" hidden></div>' : `<div class="${cls}"><div class="panel inst"><img src="icons/192.png" width="60" height="60" alt=""><div><b>ضع المنصة على شاشة جوالك</b><small>تفتح كتطبيق، وتعمل الدروس بلا إنترنت.</small></div>${inst ? '<button class="btn line" data-act="install">ثبّت</button>' : '<button class="btn line" data-act="iosHow">كيف؟</button>'}</div></div>`;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); inst = e; if (/^(|#home)$/.test(location.hash) && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) render(true); });
addEventListener('appinstalled', () => { inst = null; toast('ثُبّتت المنصة على جهازك'); });

/* الأدوات */
const deck = (() => { const m = new Map(); C.forEach(u => u.lessons.forEach(l => l.b.forEach(b => { if (b[0] !== 'a' && b[0] !== 'h') return; const k = b[0] === 'a' ? `a|${b[1]}|${b[2]}` : `h|${b[2]}|${b[1].slice(0, 24)}`; if (!m.has(k)) m.set(k, { k, b, u }); }))); return [...m.values()]; })();
const due = () => { const t = dkey(new Date()); return deck.filter(c => S.cards[c.k] && S.cards[c.k].d <= t); };
const fresh = () => deck.filter(c => !S.cards[c.k]);
function toolTiles() {
  const d = due().length, today = dayCount(daysAgo(0));
  return `<ul class="tiles four">${[
    ...(APP.wirdTile ? [APP.wirdTile()] : []), ...(APP.dailyTile ? [APP.dailyTile()] : []),
    ['now', 'c3', 'لحظة الآن', 'غضب أو حزن أو خاطرة تلحّ؟ أربع خطوات قصيرة مع ضوء تتنفّس معه.', 'افتحها وقت الشدة'],
    ['cards', 'c2', 'بطاقات الحفظ', 'آيات وأحاديث الدروس، تعود إليك في وقتها حتى تثبت.', d ? `${d} للمراجعة اليوم` : `${Object.keys(S.cards).length} من ${deck.length} بدأت حفظها`],
    ['journal', 'c1', 'دفتر المحاسبة', 'عشر علامات قبل النوم، ونظرة على آخر ثلاثين يومًا.', today ? `وضعت ${today} من 10 اليوم` : 'لم تحاسب نفسك اليوم بعد'],
    ['measure', 'c4', 'قياسي', 'قِس نفسك قبل البرنامج وبعده، وقارن.', S.post ? 'قارن النتيجتين' : S.pre ? 'أتممت القياس القبلي' : 'لم تبدأ القياس بعد']
  ].map(([h, c, t, p, st]) => `<li><a href="#${h}" class="${c}"><span class="star">${ICON[h]}</span><h3>${t}</h3><p>${p}</p><span class="st">${st}</span></a></li>`).join('')}</ul>`;
}
P.tools = () => ['أدواتي', page('أدواتي', 'أشياء تفعلها بنفسك كل يوم. وإن كان عندك سؤال فاسأل المساعد الذكي.', toolTiles())];

let nw = null;
P.now = id => {
  const n = NOW.find(x => x.id === id);
  if (!n) { nw = null; return ['لحظة الآن', page('ماذا يحدث معك الآن؟', 'اختر الأقرب، وسنمشي معك أربع خطوات.', `<ul class="feel">${NOW.map(x => `<li><a href="#now/${x.id}">${x.t}</a></li>`).join('')}</ul>`)]; }
  if (!nw || nw.id !== id) nw = { id, i: 0 };
  const i = nw.i, N = n.s.length, end = i >= N, v = .3 + .7 * i / N;
  return [n.t, `<section class="trip calm" style="--v:${v}"><div class="wrap"><div class="stack"><p class="crumb"><a href="#now">لحظة الآن</a>، ${n.t}</p>${n.n ? `<p class="whisper help">${n.n}</p>` : ''}${end ? `<h1 id="qh" tabindex="-1">أحسنت. مرّت الموجة الأولى.</h1>${block(n.e)}<p class="story">إن عادت، فأعد الخطوات. هذا هو الجهاد الذي يقوّي قلبك.</p><div class="row"><a class="btn lit big" href="#home">عد إلى الرئيسية</a><button class="btn line big" data-act="nowback">أعد الخطوات</button></div>` : `<p class="crumb">الخطوة ${i + 1} من ${N}</p><h1 id="qh" class="huge" tabindex="-1">${n.s[i]}</h1><div class="row"><button class="btn lit big" data-act="nownext">فعلتها</button></div>`}</div><div class="side"><div class="breathe">${lamp(v)}</div><p class="bt"><span>شهيق</span><span>زفير</span></p><p class="mut2">تنفّس ببطء مع الضوء</p></div></div></section>`];
};

/* بطاقات الحفظ: كل نجاح يبعد الموعد القادم */
const GAP = [1, 3, 7, 14, 30, 60];
let cd = null;
P.cards = () => {
  const q = [...due(), ...fresh()], n = Object.keys(S.cards).length, solid = deck.filter(c => (S.cards[c.k]?.b || 0) >= 3).length;
  if (!cd || !deck.includes(cd.c)) cd = { c: q[0], open: false };
  const c = cd.c, stats = `<div class="nums"><div><b>${due().length}</b>للمراجعة اليوم</div><div><b>${n}</b>بدأت حفظها</div><div><b>${solid}</b>ثبتت</div><div><b>${deck.length}</b>مجموع البطاقات</div></div>`;
  if (!c) { const nx = Object.values(S.cards).map(x => x.d).sort()[0]; return ['بطاقات الحفظ', page('بطاقات الحفظ', 'راجع قليلًا كل يوم.', `<div class="stack">${stats}<div class="res"><h3>أتممت مراجعة اليوم</h3><p>موعد البطاقة القادمة ${nx ? nx.split('-').reverse().map(Number).join('/') : 'غدًا'}.</p></div></div>`)]; }
  const aya = c.b[0] === 'a', txt = aya ? AYAT[`${c.b[1]}|${c.b[2]}`][0] : c.b[1], ref = aya ? AYAT[`${c.b[1]}|${c.b[2]}`][1] : c.b[2], w = txt.split(' '), hint = w.slice(0, Math.min(4, Math.max(1, Math.floor(w.length / 3)))).join(' ');
  return ['بطاقات الحفظ', page('بطاقات الحفظ', 'أكمل النص من ذاكرتك، ثم أظهره وتحقّق.', `<div class="stack">${stats}<div class="flash${cd.open ? ' open' : ''}"><p class="mut">${aya ? 'آية' : 'حديث'}، من وحدة «${c.u.name}»</p>${cd.open ? `<div id="qh" tabindex="-1">${block(c.b)}</div><div class="row"><button class="btn big" data-act="know">تذكّرتها</button><button class="btn line big" data-act="again2">أراجعها غدًا</button></div>` : `<p class="hint ${aya ? 'q' : ''}" id="qh" tabindex="-1">${esc(hint)} …</p><p class="mut">${esc(ref)}</p><button class="btn big" data-act="flip">أظهر النص</button>`}</div></div>`)];
};

/* البحث */
const norm = t => String(t).replace(/[\u064b-\u0652\u0670\u06d6-\u06ed\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const flat = b => b[0] === 'art' ? [] : b[0] === 'a' ? [(v => v ? `﴿${v[0]}﴾ ${v[1]}` : '')(AYAT[`${b[1]}|${b[2]}`])] : b[0] === 'h' || b[0] === 'q' ? [`«${b[1]}» ${b[2]}`] : b[0] === 'tbl' ? b[2].map(r => r.join('، ')) : b[0] === 'cards' || b[0] === 'steps' ? b[1].map(x => x.slice(0, 2).filter(Boolean).join(': ')) : b[0] === 'stair' ? b[2].map(x => x.join(': ')) : b.slice(1).flat().filter(x => typeof x === 'string');
let IDX = null, term = '';
const find = t => {
  IDX = IDX || C.flatMap(u => u.lessons.map((l, i) => ({ u, h: 'l/' + lid(u, i), t: l.t, x: l.b.flatMap(flat).map(s => [s, norm(s)]) })));
  const ws = norm(t).trim().split(/\s+/).filter(w => w.length > 1); if (!ws.length) return '<p class="mut">اكتب كلمة من حرفين فأكثر، مثل: التوبة، الغضب، الصبر.</p>';
  const hit = n => ws.every(w => n.includes(w)), rs = IDX.map(l => ({ l, ti: hit(norm(l.t)), m: l.x.filter(x => hit(x[1])) })).filter(r => r.ti || r.m.length).sort((a, b) => b.ti - a.ti || b.m.length - a.m.length);
  if (!rs.length) return `<p>لا نتائج لـ «${esc(t)}». جرّب كلمة أقصر أو مرادفًا.</p>`;
  return `<p class="mut">وجدنا نتائج في ${rs.length} ${rs.length > 2 && rs.length < 11 ? 'دروس' : 'درسًا'}</p>${rs.map(r => `<a class="hit c${r.l.u.id}" href="#${r.l.h}"><b>${r.l.t}</b><small>الوحدة ${r.l.u.id}: ${r.l.u.name}</small>${r.m.slice(0, 2).map(x => `<span>${esc(x[0].length > 170 ? x[0].slice(0, 170) + '…' : x[0])}</span>`).join('')}</a>`).join('')}`;
};
P.search = () => ['بحث', page('ابحث في المنهج', 'في الدروس والآيات والأحاديث وأقوال العلماء. لا يلزم التشكيل.', `<div class="stack" style="max-width:820px"><label class="f">كلمة البحث<input type="text" id="qs" value="${esc(term)}" autocomplete="off" enterkeyhint="search"></label><div class="chips">${['التوبة', 'الغضب', 'الصبر', 'الصاحب', 'الشيطان', 'الرضا'].map(w => `<button data-act="word">${w}</button>`).join('')}</div><div id="hits" class="stack" aria-live="polite">${find(term)}</div></div>`)];

/* بيانات هذا المتصفح */
const LN = C.reduce((n, u) => n + u.lessons.length, 0);
P.data = () => ['بياناتي', page('بياناتي', 'تقدّمك محفوظ في هذا المتصفح. نزّل نسخة احتياطية إن كنت تعمل بلا حساب.', `<section class="panel stack" style="max-width:720px"><div class="row"><button class="btn" data-act="backup">نزّل نسخة احتياطية</button><button class="btn line" data-act="pick">استرجع نسخة</button><input type="file" id="file" accept="application/json,.json" hidden></div><p><button class="btn danger" data-act="wipe">امسح كل بياناتي</button></p></section>`)];

/* عن المنصة */
/* ---------- الجولة التعريفية: تُعرض مرة على كل من يدخل أول مرة، وتبقى متاحة ---------- */
const tour = async auto => { try { if (!$('#tourcss')) await new Promise((ok, no) => { const l = document.createElement('link'); l.id = 'tourcss'; l.rel = 'stylesheet'; l.href = 'css/tour.css?v=' + APP.V; l.onload = ok; l.onerror = no; document.head.append(l); }); const m = await import(new URL('js/tour.js?v=' + APP.V, document.baseURI).href); if (auto && !/^#?(home)?$/.test(location.hash)) return; m.open(auto); } catch (e) { console.warn(e); if (!auto) toast('تعذّر فتح الجولة. تحقق من الاتصال'); } };
APP.tourOnce = staff => { if (S.tour || staff || !/^#?(home)?$/.test(location.hash) || sessionStorage.getItem('tz-tour')) return; setTimeout(() => { if (S.tour || document.hidden || $('dialog[open]') || !/^#?(home)?$/.test(location.hash)) return; sessionStorage.setItem('tz-tour', 1); tour(true); }, 1400); };
P.tour = () => ['جولة في المنصة', page('جولة في المنصة', 'دقيقة ونصف تعرف بعدها من أين تبدأ وكيف تستفيد.', `<div class="stack"><div class="row"><button class="btn big" data-act="tour">شاهد الجولة</button></div><p class="mut">تمرّ الجولة على المسار، ووردك اليومي، وبطاقة اليوم، والمساعد والمراجع، ولحظة الآن، ومدرّبك، والشهادة.</p></div>`), () => tour()];
P.about = () => {
  const les = C.reduce((n, u) => n + u.lessons.length, 0), row = ([i, h, t, x]) => `<li><a href="#${h}">${ICON[i]}<div><b>${t}</b><p>${x}</p></div></a></li>`;
  return ['عن المنصة', page('عن المنصة', 'مكان هادئ تتعرّف فيه إلى نفسك، وتتدرّب على تزكيتها خطوة بعد خطوة.', `<div class="about">
  <section class="split wide"><div class="stack"><h2>ما هي منصة تزكية؟</h2><p>برنامج تدريبي عربي عن النفس والروح والعقل، في ضوء القرآن والسنة وكلام العلماء. ليس كتابًا تقرؤه ثم تغلقه، بل طريق تمشيه: تقيس نفسك، وتدرس درسًا قصيرًا، وتطبّقه في يومك، ثم تحاسب نفسك في المساء.</p><p>يتابع معك مدرّب إن انضممت إلى دورة، ويمكنك أن تبدأ وحدك الآن بلا حساب.</p><div class="row"><a class="btn big" href="#path">تصفّح الوحدات</a>${S.uid ? '' : '<a class="btn line big" href="#account/new">أنشئ حسابًا</a>'}</div></div>
  <figure class="mish">${lamp(1)}<figcaption><b>لماذا المشكاة؟</b>لأن القلب في هذه المنصة ضوء: يخفت مع الهوى ويعود مع التزكية. وكلما أتممت وحدة أضاءت درجة من سلّمك.</figcaption></figure></section>
  <section class="stack"><h2>ماذا تجد فيها؟</h2><ul class="offers">${[['path', 'path', `${C.length} وحدات فيها ${les} درسًا`, 'كل وحدة دروس قصيرة، ثم اختبار وواجب من حياتك.'], ['daily', 'daily', 'بطاقة لكل يوم', '365 بطاقة، في كل واحدة معنى وخطوة صغيرة.'], ['journey', 'journey', 'رحلة تفاعلية', 'مواقف من الحياة تختار فيها، وترى نتيجة اختيارك.'], ['journal', 'journal', 'دفتر محاسبة', 'عشر علامات كل ليلة، لا يراها غيرك.'], ['measure', 'measure', 'قياس قبل البرنامج وبعده', 'تقارن النتيجتين وترى ما تغيّر فيك.'], ['ask', 'ask', 'مساعد ذكي', 'يجيب من دروس المنصة ومراجعها، ويذكر لك المصدر.']].map(row).join('')}</ul></section>
  <section class="stack"><h2>لمن هي؟</h2><dl class="who"><div><dt>للمتدرّب</dt><dd>يتعلّم على مهله، ويعود من أي جهاز إلى حيث توقّف، ويستلم شهادة عند الإتمام.</dd></div><div><dt>للمدرّب</dt><dd>يفتح دورة ويضع لها خطة، ويتابع تقدّم متدرّبيه ويراجع واجباتهم.</dd></div><div><dt>لمركز التدريب</dt><dd>له مساحته المستقلة ورابط تسجيله، ولا ترى جهة بيانات غيرها.</dd></div></dl></section>
  <section class="stack"><h2>بماذا نعدك؟</h2><ul class="vows"><li><b>مجانية.</b> لا اشتراك ولا إعلانات.</li><li><b>بياناتك لك.</b> لا أدوات تتبّع، ويمكنك حذف حسابك متى شئت. <a href="#privacy">ماذا نحفظ ومن يراه؟</a></li><li><b>الكلام بمصدره.</b> مع كل آية موضعها، ومع كل نقل صاحبه. <a href="#refs">افتح المراجع</a></li></ul></section>
  <section class="band made"><div class="stack"><h2>كيف صُنعت؟</h2><p>برمجها <b>مهند</b> بأسلوب «البرمجة بالمحادثة» <bdi>(Vibe Coding)</bdi>: يصف الفكرة بالكلام، فيكتب <b>Claude</b>، مساعد الذكاء الاصطناعي من Anthropic، الشيفرة معه، ثم تُجرَّب وتُحسَّن خطوة بعد خطوة.</p><p class="fine">الشيفرة منشورة لمن يريد الاطلاع عليها. وClaude أداة استُعملت في البناء، وليست Anthropic مالكة للمنصة ولا راعية لها.</p><div class="row"><a class="btn line" href="https://github.com/m08ij/tazkiya" target="_blank" rel="noopener">شاهد الشيفرة على GitHub</a></div></div>${lamp(.9)}</section></div>`)];
};

/* الشهادة */
P.cert = () => {
  const left = C.filter(u => !full(u));
  if (left.length) return ['الشهادة', page('الشهادة', 'أضئ المشكاوات الثماني لتصدر شهادتك. تُضاء كل واحدة بإتمام دروس الوحدة واجتياز اختبارها.', `<div class="shelf">${C.map(u => { const f = full(u), ps = parts(u).slice(0, -1); return `<a href="#${goUnit(u)}">${lamp(f ? 1 : .55 * ps.filter(x => x.on).length / ps.length)}<b>${u.name}</b><span>${f ? 'مضاءة' : `${ps.filter(x => x.on).length} من ${ps.length}`}</span></a>`; }).join('')}</div>`)];
  if (!S.name) return ['الشهادة', page('أتممت البرنامج', 'اكتب اسمك كما تريده أن يظهر في الشهادة.', `<form class="panel stack" data-form="name" style="max-width:520px"><label class="f">الاسم<input type="text" name="name" maxlength="60" required></label><button class="btn">أصدر الشهادة</button></form>`)];
  if (!S.finished) { S.finished = dkey(new Date()); save(); }
  return ['الشهادة', page('أتممت البرنامج', 'يسقط الإنسان حين يترك الرجوع، ويرتقي حين يجعل الرجوع عادة.', `<div class="stack"><canvas id="cv" width="1600" height="1130" role="img" aria-label="شهادة إتمام باسم ${esc(S.name)}"></canvas><div class="row"><button class="btn" data-act="png">نزّل الشهادة</button><a class="btn line" href="#${APP.signedIn?.() ? 'account' : 'home'}">غيّر الاسم</a></div><p class="mut">${S.cert ? `شهادة معتمدة. يتحقق منها أي شخص من <a href="#verify/${esc(S.cert.code)}">صفحة التحقق</a>.` : 'هذه شهادة إتمام ذاتية. تصبح معتمدة برقم تحقق إذا كنت في دورة واعتمدها مدرّبك.'}</p></div>`), drawCert];
};
async function drawCert() {
  const cv = $('#cv'); if (!cv) return; const g = cv.getContext('2d');
  try { await Promise.all(['700 90px "Alexandria"', '500 40px "Alexandria"', '400 36px "IBM Plex Sans Arabic"'].map(f => document.fonts.load(f, 'شهادة'))); } catch { /* نكمل بخط بديل */ }
  g.direction = 'rtl'; g.textAlign = 'center';
  const bg = g.createRadialGradient(800, 250, 40, 800, 420, 1050); bg.addColorStop(0, '#1F6078'); bg.addColorStop(1, '#0B2530'); g.fillStyle = bg; g.fillRect(0, 0, 1600, 1130);
  g.strokeStyle = 'rgba(246,196,83,.16)'; g.lineWidth = 2;
  for (let x = 0; x <= 1600; x += 100) for (let y = 15; y <= 1130; y += 100) for (const r of [0, Math.PI / 4]) { g.save(); g.translate(x, y); g.rotate(r); g.strokeRect(-27, -27, 54, 54); g.restore(); }
  g.fillStyle = 'rgba(11,37,48,.86)'; g.fillRect(100, 100, 1400, 930); g.strokeStyle = '#F6C453'; g.lineWidth = 5; g.strokeRect(70, 70, 1460, 990); g.lineWidth = 1.5; g.strokeRect(86, 86, 1428, 958);
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(lamp(1).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="400" '));
  try { await im.decode(); g.drawImage(im, 720, 70, 160, 267); } catch { /* الشهادة صالحة بلا رسم */ }
  const T = (t, y, f, c, mw = 1240) => { g.font = f; g.fillStyle = c; g.fillText(t, 800, y, mw); };
  T('شهادة إتمام', 445, '700 90px "Alexandria",Tahoma', '#F6C453'); T(!APP.orgName?.() || APP.orgName() === 'منصة تزكية' ? 'تشهد منصة تزكية أن' : `تشهد منصة «${APP.orgName()}» أن`, 545, '400 36px "IBM Plex Sans Arabic",Tahoma', '#DCE9EC');
  T(S.cert?.name || S.name, 660, '700 78px "Alexandria",Tahoma', '#FFF4D4'); T('أتمّ البرنامج التدريبي «النفس والروح والعقل»', 755, '500 42px "Alexandria",Tahoma', '#DCE9EC');
  if (S.cert) { T(`«${S.cert.cohort}»، بإشراف ${S.cert.trainer}`, 893, '500 34px "Alexandria",Tahoma', '#F6C453'); T(`رقم التحقق: ${S.cert.code}`, 1000, '500 30px "Alexandria",Tahoma', '#FFF4D4'); }
  T(`ثماني وحدات، ${LN} درسًا، وثمانية اختبارات`, 825, '400 34px "IBM Plex Sans Arabic",Tahoma', '#A9C3CA'); T(S.finished.split('-').reverse().map(Number).join(' / '), 950, '400 32px "IBM Plex Sans Arabic",Tahoma', '#A9C3CA');
}

P.sources = () => ['المراجع', page('المراجع ومنهج التوثيق', 'الأمانة في النقل جزء من التزكية.', `<div class="split"><section class="stack"><h2>كتب العلماء</h2><ul class="src">${SOURCES.map(s => `<li><b>${s[1]}</b><br>${s[0]}<br><span class="mut">مواضع النقل: ${s[2]}</span><br><a href="https://shamela.ws/book/${s[3]}" target="_blank" rel="noopener">اقرأه في المكتبة الشاملة</a></li>`).join('')}</ul><p class="mut">أرقام الصفحات بحسب ترقيم المكتبة الشاملة.</p><p>الكتب السبعة كاملة في <a href="#refs">مكتبة المراجع</a>، ويبحث المساعد فيها كلها. نصوصها من مدوّنة <a href="https://github.com/OpenITI" target="_blank" rel="noopener">OpenITI</a> المفتوحة، برخصة CC BY-NC-SA 4.0.</p></section><div class="stack"><section class="stack"><h2>كيف وثّقنا؟</h2><p>المحتوى مبني على ملف «النفس والروح والعقل: بين تزكية النفس واتباع الهوى».</p><p>نصوص الآيات من نص مشروع تنزيل عبر واجهة alquran.cloud، وقد يُقتطع من الآية موضع الشاهد. اضغط اسم السورة تحت أي آية لتفتحها كاملة.</p><p>أحاديث البخاري ومسلم صحيحة، وما سواهما مذكور برقمه، ودرجات السنن بحسب الألباني غالبًا.</p><p>الجداول والأمثلة اليومية والمقياس والأسئلة صياغة توضيحية، وليست من كلام العلماء.</p><p>في المسائل الشرعية الخاصة يُسأل أهل العلم، وفي الأعراض النفسية يُراجع المختص.</p></section><section class="stack"><h2>أقوال مشهورة تركناها</h2><ul class="src"><li>«أعدى عدوك نفسك التي بين جنبيك»: ذكر العراقي أن في إسناده أحد الوضّاعين.</li><li>«رجعنا من الجهاد الأصغر إلى الجهاد الأكبر»: قال البيهقي إن في إسناده ضعفًا.</li><li>«الكيّس من دان نفسه»: حسّنه الترمذي وضعّفه الألباني وغيره، فلم يُبنَ عليه حكم.</li></ul></section><section class="stack"><h2>دراسات وإرشادات</h2><ul class="src"><li>لالي وزملاؤها (2010)، كيف تتكوّن العادات، كلية لندن الجامعية.</li><li>تحليل تلوي (2024)، إعادة تفسير الموقف والصلابة النفسية.</li><li>تجربة عشوائية (2023)، التنشيط السلوكي المكيّف للمسلمين.</li><li>منظمة الصحة العالمية (2022/2023)، إرشادات برامج دعم الوالدين.</li></ul></section></div></div>`)];

/* ---------- التوجيه ---------- */
const TAB = { l: 'path', q: 'path', t: 'path', j: 'journey', now: 'tools', cards: 'tools', journal: 'tools', measure: 'tools', join: 'class', data: 'account', privacy: 'account' };
const TABS = [['home', 'الرئيسية'], ['path', 'المسار'], ['wird', 'وردي'], ['tools', 'أدواتي'], ['class', 'دورتي']];
/* شرح قصير لكل باب، يظهر في قائمة الهاتف */
const WHAT = { tour: 'دقيقة ونصف تعرّفك بكل شيء', wird: 'عبادتك اليومية وعدّادك', about: 'ما هي وكيف صُنعت', home: 'خطوتك التالية', path: 'الدروس والاختبارات', journey: 'مواقف تختار فيها', tools: 'محاسبة وحفظ كل يوم', daily: 'خطوة صغيرة كل يوم', class: 'دورتك ومدرّبك', staff: 'الطلبات والأعضاء', orgs: 'كل المراكز', refs: 'الكتب والمحاضرات', ask: 'اسأل وخذ الجواب بمرجعه', cert: 'شهادتك عند الإتمام', search: 'كلمة في كل الدروس' };
const SIZE = [['عادي', 0], ['كبير', 1], ['أكبر', 2]], applyZoom = () => { document.documentElement.dataset.zoom = S.zoom || 0; };
function drawNav(r = route) {
  const own = APP.navs?.() || {}, at = h => (TAB[r] || r) === h ? ' aria-current="page"' : '', n = h => own.badge?.[h] ? `<b class="cnt">${own.badge[h]}<span class="vh"> بانتظارك</span></b>` : '';
  // ستة أبواب ظاهرة، والباقي في «المزيد». على الهاتف تظهر كلها في القائمة
  const N = own.nav || NAV, all = N.some(x => x[0] === 'about') ? N : [...N, ['about', 'عن المنصة']], link = ([h, t]) => `<a href="#${h}"${at(h)}>${ICON[TICON[h] || h] || ''}<span>${t}${n(h)}<small>${WHAT[h] || ''}</small></span></a>`, rest = all.slice(6);
  $('#nav').innerHTML = all.slice(0, 6).map(link).join('') + `<div class="more"><button type="button" data-act="more" aria-expanded="false" aria-controls="drop"${rest.some(([h]) => at(h)) ? ' class="on"' : ''}>المزيد</button><div id="drop">${rest.map(link).join('')}</div></div>` + `<div class="prefs"><span id="szl">حجم الخط</span><div class="sz" role="group" aria-labelledby="szl">${SIZE.map(([t, v]) => `<button data-act="zoom" data-v="${v}" aria-pressed="${(S.zoom || 0) === v}">${t}</button>`).join('')}</div><button data-act="theme">${isDark() ? 'وضع النهار' : 'وضع الليل'}</button></div>`;
  // المساعد في وسط الشريط على الهاتف، مكان الباب الأقل استعمالًا
  let T = own.tabs || TABS; if (APP.hasAi) { T = T.length > 4 ? T.filter(([h]) => h !== (own.tabs ? 'path' : 'tools')).slice(0, 4) : T; T = [...T.slice(0, 2), null, ...T.slice(2)]; }
  $('#tabs').innerHTML = T.map(x => x || ['', '']).map(([h, t]) => !h ? '<span class="gap" aria-hidden="true">المساعد</span>' : `<a href="#${h}"${at(h)}>${ICON[TICON[h] || h]}${t}${n(h)}</a>`).join('');
}
function render(keep) {
  const [r, ...rest] = (location.hash.slice(1) || 'home').split('/'), id = rest.length ? rest.join('/') : undefined;
  if (r === 'main') return;
  if (r !== 'j') trip = null; if (r !== 'q') qz = null; if (r !== 'now') nw = null; if (r !== 'cards') cd = null; route = r; if (r !== 'measure') measuring = null; if (r !== 'journal') wk = 0;
  const own = Object.prototype.hasOwnProperty.call(P, r);
  const out = (own && P[r](id)) || ['غير موجودة', page('هذه الصفحة غير موجودة', 'ربما تغيّر الرابط.', '<a class="btn" href="#path">افتح المسار</a>')];
  const boot = first; document.title = `${out[0]} | منصة تزكية`; const h0 = $('.boot h1'); main.innerHTML = out[1]; const h1 = h0 && $('.hero h1'); if (h1?.textContent === h0?.textContent) h1?.replaceWith(h0); out[2]?.(); first = false;
  if (!keep && !boot && !matchMedia('(prefers-reduced-motion:reduce)').matches) main.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  drawNav(r); APP.afterRender?.(); $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false'); APP.hush?.();
  if (!keep) { scrollTo({ top: 0, behavior: 'instant' }); main.focus({ preventScroll: true }); APP.motion?.(main); }
}
const go = h => location.hash.slice(1) === h ? render() : location.hash = h;
const dl = (url, name) => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); };

const applyFs = () => document.documentElement.style.setProperty('--fs', 1 + (S.fs || 0) * .12);
const shutMore = () => { const b = $('.more.open button'); if (b) { b.parentNode.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); } return b; };
const ACT = {
  more(b) { b.setAttribute('aria-expanded', b.parentNode.classList.toggle('open')); },
  fs(b) { S.fs = Math.max(-1, Math.min(4, (S.fs || 0) + +b.dataset.d)); store(); applyFs(); },
  zoom(b) { S.zoom = +b.dataset.v; store(); applyZoom(); $$('[data-act=zoom]').forEach(x => x.setAttribute('aria-pressed', x === b)); }, theme(b) { $('#theme').click(); b.textContent = isDark() ? 'وضع النهار' : 'وضع الليل'; },
  done(b) { S.done[b.dataset.id] = 1; save(); go(b.dataset.next); },
  choose(b) { trip.path.push(b.dataset.to); render(); $('.trip h1').focus({ preventScroll: true }); },
  undo() { trip.path.pop(); render(); }, restart() { trip = { k: trip.k, path: trip.path.slice(0, 1) }; render(); },
  week(b) { wk = Math.min(0, wk + +b.dataset.d); render(true); }, print() { print(); },
  tick(b) { const k = dkey(satOf(wk)), w = S.weeks[k] = S.weeks[k] || {}; if (w[b.dataset.k]) delete w[b.dataset.k]; else w[b.dataset.k] = 1; b.setAttribute('aria-pressed', !!w[b.dataset.k]); save(); $('#weak').textContent = weak(w); $('#heat').innerHTML = heat(); },
  measure(b) { measuring = b.dataset.mode || null; render(); },
  backup() { const u = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); dl(u, `tazkiya-${dkey(new Date())}.json`); setTimeout(() => URL.revokeObjectURL(u), 5000); },
  pick() { $('#file').click(); },
  async wipe() { const on = APP.signedIn?.(); if (!(await sure(`سيُمسح تقدّمك ودفترك نهائيًا من هذا المتصفح${on ? ' ومن حسابك' : ''}. هل تتابع؟`))) return; S = blank(); store(); applyTheme(); await APP.wipeRemote?.(); toast('مُسحت بياناتك'); go('home'); },
  png() { dl($('#cv').toDataURL('image/png'), 'tazkiya-certificate.png'); }
};
document.addEventListener('keydown', e => { if (e.key === 'Escape') shutMore()?.focus(); });
document.addEventListener('click', e => {
  if (!e.target.closest('.more')) shutMore();
  const st = e.target.closest('[data-stair]');
  if (st) { const w = st.closest('.stair'); $$('button', w).forEach(b => b.setAttribute('aria-pressed', b === st)); $('.out', w).innerHTML = `<b>${esc(st.textContent)}</b><p>${esc(st.dataset.stair)}</p>`; return; }
  const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act]?.(b);
});
document.addEventListener('change', e => {
  if (e.target.id === 'file' && e.target.files[0]) e.target.files[0].text().then(async t => {
    const o = JSON.parse(t); if (!o || typeof o.done !== 'object' || typeof o.quiz !== 'object' || !o.done || !o.quiz || typeof o.id !== 'string') throw 0;
    if (!(await sure('ستحلّ النسخة محلّ بياناتك الحالية. هل تتابع؟'))) return;
    S = { ...blankFill(o), uid: S.uid, at: Date.now() }; store(); location.reload();
  }).catch(() => toast('هذا الملف ليس نسخة احتياطية صالحة'));
});
document.addEventListener('submit', e => {
  const f = e.target; if (f.method === 'dialog') return; const d = new FormData(f), id = f.dataset.id; e.preventDefault();
  if (FORM[f.dataset.form]) return FORM[f.dataset.form](d, f, e);
  switch (f.dataset.form) {
    case 'name': S.name = String(d.get('name')).trim(); save(); render(true); toast(S.name ? 'حُفظ الاسم' : 'حُذف الاسم'); break;
    case 'task': S.task[id] = String(d.get('a')); save(); if (e.submitter?.value === 'send') { APP.hand(id, e.submitter); break; } render(true); toast('حُفظ الواجب'); break;
    case 'measure': S[f.dataset.mode] = MEASURE.map((_, i) => +d.get('m' + i)); measuring = null; save(); render(); toast('حُفظ القياس'); break;
  }
});
ACT.tour = () => tour();
ACT.install = async () => { const p = inst; inst = null; await p?.prompt(); render(true); };
ACT.iosHow = () => modal('<h2>على آيفون</h2><ol class="how"><li><div><b>افتح المنصة في Safari</b></div></li><li><div><b>اضغط زر المشاركة</b>المربع الذي يخرج منه سهم.</div></li><li><div><b>اختر «إضافة إلى الشاشة الرئيسية»</b></div></li></ol><div class="row"><button class="btn">فهمت</button></div>');
ACT.again = () => { qz = null; render(); };
const step = () => { render(true); $('#qh')?.focus({ preventScroll: true }); };
ACT.nownext = () => { nw.i++; step(); }; ACT.nowback = () => { nw.i = 0; step(); };
ACT.flip = () => { cd.open = true; step(); };
const grade = ok => { const o = S.cards[cd.c.k], b = ok ? Math.min(5, (o ? o.b : -1) + 1) : 0, d = daysAgo(-GAP[b]); S.cards[cd.c.k] = { b, d: dkey(d) }; save(); cd = null; step(); };
ACT.know = () => grade(true); ACT.again2 = () => grade(false);
ACT.word = b => { term = b.textContent; $('#qs').value = term; $('#hits').innerHTML = find(term); };
document.addEventListener('input', e => { if (e.target.id === 'qs') { term = e.target.value; $('#hits').innerHTML = find(term); } });
ACT.ans = b => { qz.ans[qz.i] = +b.dataset.k; render(true); $('#fb').focus({ preventScroll: true }); $('.fb').scrollIntoView({ block: 'nearest' }); };
ACT.nextq = () => {
  qz.i++; if (qz.i >= C[qz.id - 1].quiz.length) { const s = qz.ans.filter(k => k === 0).length; if (s > (S.quiz[qz.id]?.s ?? -1)) S.quiz[qz.id] = { s }; save(); }
  render(true); $('#qh').focus({ preventScroll: true }); $('.lesson').scrollIntoView({ block: 'start' });
};

/* الضوء يتبع المؤشر في مشهد البداية */
main.addEventListener('pointermove', e => { const h = e.pointerType === 'mouse' && e.target.closest('.hero'); if (h) { const r = h.getBoundingClientRect(); h.style.setProperty('--mx', e.clientX - r.left + 'px'); h.style.setProperty('--my', e.clientY - r.top + 'px'); } });

const isDark = () => document.documentElement.dataset.theme === 'dark';
function applyTheme() { if (S.theme) document.documentElement.dataset.theme = S.theme; else delete document.documentElement.dataset.theme; $('#theme').textContent = isDark() ? 'وضع النهار' : 'وضع الليل'; }
$('#theme').onclick = () => { S.theme = isDark() ? 'light' : 'dark'; save(); applyTheme(); };
$('#menu').onclick = e => { const o = $('#nav').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); };
$('.skip').onclick = e => { e.preventDefault(); main.focus(); };
$('#mark').innerHTML = lamp(1);
applyTheme(); applyFs(); applyZoom(); APP.start = () => { addEventListener('hashchange', () => render()); render(); };
APP.stat = () => ({ day: dayCount(daysAgo(0)), due: due().length, on: started() });
Object.assign(APP, { block, drawNav, modal, sure, todo, nowUnit, $, $$, esc, P, ACT, FORM, page, toast, save, store, render, go, C, KEY, PASS, LN, lid, full, passed, sum, dkey, dl, lamp, blank, blankFill, nextPart });
Object.defineProperty(APP, 'S', { get: () => S, set: v => { S = v; } });
})();
