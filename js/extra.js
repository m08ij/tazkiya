/* مكتبة الدورة، والمساعد، وحركات الواجهة. يُحمَّل بعد app.js وقبل class.js. */
(() => {
'use strict';
const { $, $$, esc, P, ACT, page, toast, modal, sure, render, C, FORM } = APP, ICON = window.ICON, calm = matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- المكتبة ---------- */
const KIND = { video: 'فيديو', drive: 'ملف من Drive', audio: 'صوت', link: 'رابط', text: 'نص للقراءة' };
/* يحدد نوع الرابط ويستخرج عنوان التشغيل. لا يُقبل إلا https */
const parse = s => {
  let u; try { u = new URL(s); } catch { return null; } if (u.protocol !== 'https:' || u.username) return null;
  const h = u.hostname.replace(/^(www|m|music)\./, ''), id = /^[\w-]{6,80}$/;
  if (h === 'youtu.be' || h === 'youtube.com' || h === 'youtube-nocookie.com') {
    const v = h === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)/) || [])[1], l = u.searchParams.get('list');
    if (v && id.test(v)) return { kind: 'video', src: `https://www.youtube-nocookie.com/embed/${v}?autoplay=1&rel=0` };
    if (l && id.test(l)) return { kind: 'video', src: `https://www.youtube-nocookie.com/embed/videoseries?list=${l}` };
    return { kind: 'link' };
  }
  if (h === 'drive.google.com') { const f = (u.pathname.match(/\/file\/(?:u\/\d+\/)?d\/([\w-]+)/) || [])[1] || (/^\/(open|uc)$/.test(u.pathname) && u.searchParams.get('id')); return f && id.test(f) ? { kind: 'drive', src: `https://drive.google.com/file/d/${f}/preview` } : { kind: 'link' }; }
  if (/\.(mp3|m4a|aac|ogg|oga|opus|wav)$/i.test(u.pathname)) return { kind: 'audio', src: u.href };
  return { kind: 'link' };
};
const SIGN = { video: '<path d="M17 12l17 12-17 12z"/>', drive: '<path d="M13 6h15l9 9v27H13zM28 6v10h9"/>', audio: '<path d="M18 35V12l18-4v23"/><circle cx="13" cy="35" r="5"/><circle cx="31" cy="31" r="5"/>', link: '<path d="M20 28l8-8M17 23l-5 5a6 6 0 0 0 8 8l5-5M31 25l5-5a6 6 0 0 0-8-8l-5 5"/>', text: '<path d="M10 12h28M10 21h28M10 30h28M10 39h16"/>' };
const item = (r, own) => `<li class="k-${esc(r.kind)}"><div class="lb"><svg viewBox="0 0 48 48" aria-hidden="true">${SIGN[r.kind] || SIGN.link}</svg><div><b>${esc(r.title)}</b><small class="mut">${KIND[r.kind] || ''}${r.unit ? `، ${C[r.unit - 1].name}` : ''}</small></div>${r.kind === 'link' ? `<a class="btn line" href="${esc(parse(r.url) ? r.url : '#')}" target="_blank" rel="noopener noreferrer">افتح</a>` : `<button class="btn line" data-act="${r.kind === 'text' ? 'rread' : 'rplay'}" data-id="${esc(r.id)}" data-url="${esc(r.url || '')}" data-t="${esc(r.title)}">${r.kind === 'text' ? 'اقرأ' : 'شغّل'}</button>`}${own ? `<button class="btn danger" data-act="rdel" data-id="${esc(r.id)}" data-t="${esc(r.title)}">احذف</button>` : ''}</div></li>`;
APP.library = (L, own) => `<ul class="lib">${L.map(r => item(r, own)).join('')}</ul>`;
/* المشغّل يُحمَّل عند الضغط فقط، فلا تصل زيارة الصفحة إلى يوتيوب أو جوجل */
ACT.rplay = b => {
  const li = b.closest('li'), on = $('.play', li); $$('.lib .play').forEach(x => { x.parentElement.querySelector('[data-act=rplay]').textContent = 'شغّل'; x.remove(); }); if (on) return;
  const p = parse(b.dataset.url); if (!p?.src) return; const d = document.createElement('div'); d.className = 'play ' + p.kind;
  const e = document.createElement(p.kind === 'audio' ? 'audio' : 'iframe');
  if (p.kind === 'audio') { e.controls = true; e.autoplay = true; e.onerror = () => { d.innerHTML = '<p class="mut">تعذّر تشغيل الملف. تأكد أن الرابط يفتح للجميع.</p>'; }; } else { e.title = b.dataset.t; e.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; e.allowFullscreen = true; e.referrerPolicy = 'strict-origin-when-cross-origin'; }
  e.src = p.src; d.append(e);
  if (p.kind !== 'audio') { const a = document.createElement('a'); a.href = b.dataset.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'لم يعمل؟ افتحه في صفحته'; d.append(a); }
  li.append(d); b.textContent = 'أغلق'; d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
};
ACT.rread = async b => { b.disabled = true; try { const x = await APP.api.text(b.dataset.id); modal(`<h2>${esc(b.dataset.t)}</h2><div class="pre rtext" tabindex="0">${esc(x)}</div><div class="row"><button class="btn">أغلق</button></div>`, 'wide'); } catch (e) { toast(APP.api.say(e)); } b.disabled = false; };
ACT.rdel = async b => { if (!(await sure(`يُحذف «${b.dataset.t}» من مكتبة الدورة. هل تتابع؟`))) return; try { await APP.api.delRes(b.dataset.id); toast('حُذف من المكتبة'); render(true); } catch (e) { toast(APP.api.say(e)); } };
const units = `<label class="f">الوحدة<select name="unit"><option value="">للدورة كلها</option>${C.map(u => `<option value="${u.id}">${u.id}. ${u.name}</option>`).join('')}</select></label>`, err = '<p class="err" role="alert" hidden></p>';
APP.libraryEdit = L => `<section class="panel stack" id="lib"><h2>مكتبة الدورة</h2><p class="mut">يراها متدرّبو الدورة هنا وفي دروس الوحدة التي تختارها.</p>${L.length ? APP.library(L, true) : ''}
  <details${L.length ? '' : ' open'}><summary><b>أضف فيديو أو صوتًا أو رابطًا</b></summary><form class="stack" data-form="reslink"><label class="f">الرابط<input name="url" type="url" dir="ltr" required maxlength="600" placeholder="https://youtu.be/…" autocomplete="off"></label><p class="mut">يعمل مع يوتيوب، وملفات Google Drive، وروابط الصوت المباشرة مثل mp3. اجعل ملف Drive متاحًا لكل من عنده الرابط.</p><div class="two"><label class="f">العنوان<input name="title" type="text" required minlength="2" maxlength="120"></label>${units}</div>${err}<div class="row"><button class="btn">أضفه إلى المكتبة</button></div></form></details>
  <details><summary><b>أضف نصًا مرجعيًا للمساعد</b></summary><form class="stack" data-form="restext"><p class="mut">ألصق نصًا من ملزمتك أو من تفريغ محاضرتك. يجيب منه المساعد مع دروس المنصة، ويستطيع المتدرّبون قراءته. لا يقرأ المساعد الفيديو ولا الصوت ولا ملفات Drive.</p><div class="two"><label class="f">العنوان<input name="title" type="text" required minlength="2" maxlength="120"></label>${units}</div><label class="f">النص<textarea name="body" required minlength="40" maxlength="20000"></textarea></label>${err}<div class="row"><button class="btn">أضف النص</button></div></form></details></section>`;
APP.parseLink = parse;

/* ---------- المساعد ---------- */
let chat = [], busy = false;
const near = L => L?.length ? `<p class="mut">قد تجد ما يفيدك هنا:</p><div class="srcs">${L.filter((x, i) => L.findIndex(y => y.h === x.h) === i).map(x => `<a href="#${esc(x.h)}">${esc(x.t)}</a>`).join('')}</div>` : '';
const cite = m => esc(m.a).replace(/\s*\[(\d+)\]/g, (s, n) => { const r = m.refs.find(x => x.n === +n); return r ? ` <a class="cit" href="#${esc(r.h)}" title="${esc(r.t)}" aria-label="المرجع ${n}: ${esc(r.t)}">${n}</a>` : ''; });
const bubble = m => m.q ? `<li class="me"><p>${esc(m.q)}</p></li>` : m.wait ? `<li class="bot" role="status"><div class="dots"><span>${m.near?.length ? 'وجد المواضع، ويكتب الجواب' : 'يبحث في المراجع'}</span><i></i><i></i><i></i></div>${m.near?.length ? `<div class="srcs">${m.near.map(x => `<a href="#${esc(x.h)}">${esc(x.t)}</a>`).join('')}</div>` : ''}</li>`
  : m.a ? `<li class="bot"><div class="pre">${cite(m)}</div><div class="srcs">${m.refs.map(r => `<a href="#${esc(r.h)}"><b>${r.n}</b>${esc(r.t)}</a>`).join('')}</div></li>` : `<li class="bot"><p>${esc(m.e)}</p>${near(m.near)}</li>`;
const IDEAS = ['ما الفرق بين النفس والروح؟', 'كيف أتعامل مع الغضب؟', 'ما هي النفس اللوّامة؟', 'كيف أعود بعد الذنب؟'];
/* في صفحة الدرس تبدأ الاقتراحات من الدرس نفسه */
const ideas = () => { const m = location.hash.match(/^#l\/(\d)-(\d+)/), l = m && C[m[1] - 1]?.lessons[m[2] - 1]; return l ? [`لخّص لي درس «${l.t}»`, `كيف أطبّق «${l.t}» في يومي؟`, ...IDEAS.slice(0, 2)] : IDEAS; };
const more = () => { const a = chat.at(-1), q = chat.at(-2)?.q; return a?.a && q ? `<div class="chips">${['بسّط لي الجواب أكثر', 'أعطني خطوات عملية', 'اسألني سؤالًا لأختبر فهمي'].map(t => `<button data-act="askmore" data-q="${esc(q.replace(/^.*?، عن سؤالي: /, ''))}">${t}</button>`).join('')}</div>` : ''; };
const log = () => chat.length ? `<ol class="chat">${chat.map(bubble).join('')}</ol>${more()}` : `<div class="empty"><span class="orb" aria-hidden="true">${ICON.ask}</span><p>اسأل عن أي شيء في الدروس والمراجع، مثل:</p><div class="chips">${ideas().map(t => `<button data-act="askq">${esc(t)}</button>`).join('')}</div></div>`;
const box = s => `<div class="askbox"><div id="chat" aria-live="polite">${log()}</div><form class="askf" data-form="ask"><label class="vh" for="askq">سؤالك</label><textarea id="askq" name="q" rows="1" maxlength="500" required placeholder="اكتب سؤالك"></textarea><button class="btn">اسأل</button></form><p class="mut small"><span id="askleft">${left(s.left)}</span> قد يخطئ المساعد، فارجع إلى المرجع. وليس للفتوى. يُرسل سؤالك دون اسمك إلى خدمة OpenRouter ونماذج مجانية قد تحتفظ به، فلا تكتب فيه ما يخصّك.</p></div>`;
P.ask = () => {
  const s = APP.api?.ai?.(), t = 'المساعد الذكي', lead = 'يجيب من دروس المنصة وكتب المراجع ونصوص مدرّبك فقط، ويذكر لك المرجع.';
  if (!s) return [t, page(t, lead, '<p class="mut wait">جارٍ التحميل…</p>')];
  if (s.guest) return [t, page(t, lead, '<div class="panel stack" style="max-width:720px"><p>المساعد متاح لأصحاب الحسابات المقبولة.</p><div class="row"><a class="btn" href="#account">ادخل بحسابك</a><a class="btn line" href="#search">ابحث في الدروس</a></div></div>')];
  if (!s.ready) return [t, page(t, lead, `<div class="panel stack" style="max-width:720px"><h2>لم يُفعَّل المساعد بعد</h2><p>${s.dev ? 'أضف مفتاح OpenRouter في أسرار الخادم، ثم حدّث هذه الصفحة.' : 'يجهّزه مطوّر المنصة. ابحث في الدروس حتى ذلك الحين.'}</p><div class="row">${s.dev ? APP.aiKey : '<a class="btn" href="#search">ابحث في الدروس</a>'}</div></div>`)];
  return [t, page(t, lead, box(s) + '<p><a href="#refs">المراجع التي يجيب منها المساعد</a></p>'), end];
};
const left = n => n === 0 ? 'انتهت أسئلتك لليوم.' : n === 1 ? 'بقي لك سؤال واحد اليوم.' : n === 2 ? 'بقي لك سؤالان اليوم.' : `بقي لك ${n} أسئلة اليوم.`;
const end = () => { if (chat.length) $('#chat li:last-child')?.scrollIntoView({ block: 'nearest' }); };
const draw = () => { const c = $('#chat'); if (c) { c.innerHTML = log(); end(); } };
/* نافذة المساعد فوق أي صفحة */
const fab = document.createElement('button'); fab.id = 'fab'; fab.type = 'button'; fab.hidden = true; fab.setAttribute('aria-label', 'المساعد الذكي'); fab.setAttribute('aria-expanded', 'false'); fab.innerHTML = ICON.ask;
const pan = document.createElement('section'); pan.id = 'aipan'; pan.hidden = true; pan.setAttribute('aria-label', 'المساعد الذكي'); document.body.append(pan, fab);
const shut = focus => { if (pan.hidden) return; pan.hidden = true; pan.innerHTML = ''; fab.setAttribute('aria-expanded', 'false'); if (focus) fab.focus(); };
APP.fab = () => { const s = APP.api?.ai?.(), on = /^#(now|j\/|q\/)/.test(location.hash) || /^#ask/.test(location.hash) && innerWidth > 900; fab.hidden = on || !(s?.ready || s?.dev); if (fab.hidden) shut(); const has = !!(s?.ready || s?.dev); if (APP.hasAi !== has) { APP.hasAi = has; document.body.classList.toggle('hasai', has); APP.drawNav(); } };
fab.onclick = () => {
  if (/^#ask/.test(location.hash)) return $('#askq')?.focus(); if (!pan.hidden) return shut(true); const s = APP.api.ai(); if (!s?.ready) { location.hash = 'ask'; return; }
  pan.innerHTML = `<header><span class="orb" aria-hidden="true">${ICON.ask}</span><b>المساعد الذكي</b><a href="#ask">صفحة كاملة</a><button type="button" aria-label="أغلق المساعد">✕</button></header>${box(s)}`; pan.hidden = false; fab.setAttribute('aria-expanded', 'true');
  $('header button', pan).onclick = () => shut(true); $('#askq', pan).focus({ preventScroll: true }); end();
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dialog[open]')) shut(true); });
addEventListener('hashchange', () => { if (/^#ask/.test(location.hash) || innerWidth < 700) shut(); APP.fab(); });
async function ask(q) {
  q = q.trim(); if (busy || q.length < 3) return; busy = true; const prev = [...chat].reverse().find(m => m.q)?.q || ''; const w = { wait: 1 }; chat.push({ q }, w); draw(); let m;
  APP.api.find(q).then(r => { if (chat.at(-1) === w && r.near?.length) { w.near = r.near; draw(); } }, () => {});
  try { const r = await APP.api.ask(q, prev); m = r.none ? { e: 'لا أجد هذا في مراجع المنصة. أعد صياغة السؤال، أو اسأل مدرّبك.', near: r.near } : { a: r.answer, refs: r.refs }; const l = $('#askleft'); if (l && r.left != null) l.textContent = left(r.left); }
  catch (e) { m = { e: APP.api.say(e), near: e.near }; }
  chat[chat.length - 1] = m; busy = false; draw();
}
FORM.ask = (d, f) => { if (busy) return; const q = String(d.get('q')); f.reset(); ask(q); };
ACT.askmore = b => ask(`${b.textContent}، عن سؤالي: ${b.dataset.q}`.slice(0, 500));
ACT.askq = b => ask(b.textContent);
document.addEventListener('keydown', e => { if (e.target.id === 'askq' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } });
APP.clearChat = () => { chat = []; };
APP.aiKey = '<a class="btn" href="https://supabase.com/dashboard/project/pmlrkawjoyyxtibcxprx/functions/secrets" target="_blank" rel="noopener">افتح أسرار الخادم</a>';

/* ---------- الاستماع للدرس بصوت الجهاز. لا تُقرأ الآيات آليًا، بل يُذكر موضعها ---------- */
const synth = window.speechSynthesis, voice = () => synth?.getVoices().find(v => /^ar/i.test(v.lang)); let reading = null;
if (synth) synth.addEventListener?.('voiceschanged', () => { if (/^#l\//.test(location.hash) && voice() && !$('.say-b')) { const g = $('.fsz'); g?.insertAdjacentHTML('beforeend', '<button class="say-b" data-act="read" aria-pressed="false">استمع</button>'); } });
APP.canRead = () => !!voice();
APP.hush = () => { if (reading) { reading = null; synth.cancel(); } $$('.now-read').forEach(x => x.classList.remove('now-read')); const b = $('.say-b'); if (b) { b.textContent = 'استمع'; b.setAttribute('aria-pressed', 'false'); } };
ACT.read = b => {
  if (reading) return APP.hush(); const me = reading = {}, L = $$('article > *').filter(x => !x.matches('.fsz,.flow,.askband,section,svg,figure') && x.innerText?.trim()); let i = 0; b.textContent = 'أوقف'; b.setAttribute('aria-pressed', 'true');
  const next = () => {
    if (reading !== me) return; $$('.now-read').forEach(x => x.classList.remove('now-read')); const x = L[i++]; if (!x || !x.isConnected) return APP.hush(); x.classList.add('now-read'); x.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
    const t = x.matches('.aya') || x.querySelector('.aya') ? 'اقرأ الآية: ' + (x.querySelector('footer')?.innerText || '') : x.innerText, P = t.match(/[^.؟!\n]{1,180}([.؟!\n]|\s|$)/g) || [t]; let k = 0;
    const part = () => { if (reading !== me) return; if (k >= P.length) return next(); const u = new SpeechSynthesisUtterance(P[k++]); u.voice = voice(); u.lang = u.voice?.lang || 'ar'; u.rate = .95; u.onend = part; u.onerror = () => { if (reading === me) APP.hush(); }; synth.speak(u); }; part();
  }; synth.cancel(); next();
};

/* ---------- المراجع: كتب وأبحاث ومحاضرات، مصنّفة بالنوع والمؤلف والموضوع ---------- */
const RK = { book: 'كتاب', paper: 'بحث أو ملزمة', video: 'فيديو', audio: 'صوت' }, RI = { book: '<path d="M24 12C19 8 12 8 7 9v28c5-1 12-1 17 3 5-4 12-4 17-3V9c-5-1-12-1-17 3zM24 12v28"/>', paper: '<path d="M13 6h15l9 9v27H13zM28 6v10h9M19 25h12M19 33h12"/>', video: SIGN.video, audio: SIGN.audio };
let rf = { k: '', a: '', t: '', q: '' }, job = null, halt = false;
const fold = x => x.replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
const inBook = () => window.SOURCES.map(x => ({ kind: 'book', title: x[1], author: x[0].replace(/ \(.*\)$/, ''), topic: 'التزكية', url: 'https://shamela.ws/book/' + x[3], core: x[2], at: x[2].split('، ') }));
// كتب المنهج من القاعدة، ومعها مواضع النقل في الدروس
const withAt = x => { const s = x.core && window.SOURCES.find(s => x.url.endsWith('/' + s[3])); return s ? { ...x, at: s[2].split('، ') } : x; };
const pick = (x, skip) => (skip === 'k' || !rf.k || x.kind === rf.k) && (!rf.a || x.author === rf.a) && (!rf.t || x.topic === rf.t) && (!rf.q || fold(x.title + ' ' + x.author + ' ' + x.topic).includes(fold(rf.q)));
const refState = x => x.core ? (x.pages ? `<span class="pill ok">كامل، ${x.pages} صفحة، ويجيب منه المساعد</span>` : '') : job?.id === x.id ? '<span class="pill sent">يُستخرج نصّه الآن</span>' : x.pages && x.pages >= x.total ? '<span class="pill ok">يجيب منه المساعد</span>' : x.pages ? `<span class="pill">استُخرج ${x.pages} من ${x.total} صفحة</span>` : x.mine ? '<span class="pill">بلا نص بعد</span>' : '';
const refRow = x => `<li${x.id ? ` id="ref-${esc(x.id)}"` : ''}><svg viewBox="0 0 48 48" aria-hidden="true">${RI[x.kind]}</svg><div><h3>${esc(x.title)}</h3><p>${x.kind === 'book' || x.kind === 'paper' ? 'المؤلف' : 'المتحدث'}: ${esc(x.author)}</p><p class="mut">${RK[x.kind]}${x.topic ? `، ${esc(x.topic)}` : ''}${x.core ? '، من مراجع المنهج' : ''}</p>${x.at ? `<p class="mut ats">نقلنا منه في الدروس: ${x.at.map(a => x.id ? `<a href="#refs/${esc(x.id)}/p${esc(a.replace('/', '-'))}" aria-label="صفحة ${esc(a)}">${esc(a)}</a>` : esc(a)).join(x.id ? '' : '، ')}</p>` : ''}${refState(x)}</div>${x.url || x.mine ? `<div class="row">${x.core && x.id ? `<a class="btn" href="#refs/${esc(x.id)}/1">اقرأ هنا</a>` : ''}${x.url && x.core ? `<a class="btn line" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">المكتبة الشاملة</a>` : x.url ? ((p => p?.src)(parse(x.url)) ? `<button class="btn line" data-act="rplay" data-url="${esc(x.url)}" data-t="${esc(x.title)}">شغّل</button>` : `<a class="btn line" href="${esc(parse(x.url) ? x.url : '#')}" target="_blank" rel="noopener noreferrer">افتح</a>`) : ''}${x.mine && !job && !(x.pages && x.pages >= x.total) ? `<button class="btn" data-act="reftext" data-id="${esc(x.id)}" data-t="${esc(x.title)}">${x.pages ? 'أكمل الاستخراج' : 'أضف النص'}</button>` : ''}${x.mine && job?.id !== x.id ? `<button class="btn danger" data-act="refdel" data-id="${esc(x.id)}" data-t="${esc(x.title)}">احذف</button>` : ''}</div>` : ''}</li>`;
let RL = [];
const refList = () => { const L = RL.filter(x => pick(x)); return `<div class="chips" role="group" aria-label="النوع"><button data-act="refk" data-k="" aria-pressed="${!rf.k}">الكل (${RL.filter(x => pick(x, 'k')).length})</button>${Object.entries(RK).filter(([k]) => RL.some(x => x.kind === k)).map(([k, t]) => `<button data-act="refk" data-k="${k}" aria-pressed="${rf.k === k}">${t} (${RL.filter(x => x.kind === k && pick(x, 'k')).length})</button>`).join('')}</div>${L.length ? `<ul class="refs lib">${L.map(refRow).join('')}</ul>` : '<p class="mut">لا مرجع بهذا التصنيف. غيّر النوع أو المؤلف أو الموضوع.</p>'}`; };
const opts = (k, all) => `<option value="">${all}</option>${[...new Set(RL.map(x => x[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar')).map(v => `<option${rf[k[0]] === v ? ' selected' : ''}>${esc(v)}</option>`).join('')}`;
const jobBox = () => job ? `<div class="stack"><h2>يُستخرج نص «${esc(job.title)}»</h2><div class="bar"><i style="width:${job.total ? Math.round(job.done / job.total * 100) : 2}%"></i></div><p>${job.total ? `${job.done} من ${job.total} صفحة.` : 'يفتح الملف…'} ${job.scan ? 'الصفحات صور، فتُقرأ حرفًا حرفًا وقد تأخذ دقائق.' : ''} أبقِ المنصة مفتوحة، وتنقّل فيها كما تشاء.</p><div class="row"><button class="btn line" data-act="refstop">أوقف مؤقتًا</button></div></div>` : '';
const jobDraw = () => { const b = $('#job'); if (b) { b.innerHTML = jobBox(); b.hidden = !job; } };
const TOP = ['التزكية', 'التفسير', 'الحديث', 'العقيدة', 'الفقه', 'السيرة', 'التربية', 'علم النفس'];
const srcField = '<label class="f">ملف PDF أو TXT<input name="file" type="file" accept=".pdf,.txt,application/pdf,text/plain"></label><label class="f">أو ألصق النص (تفريغ المحاضرة مثلًا)<textarea name="body" maxlength="400000"></textarea></label>';
const addForm = () => `<details class="panel"><summary><b>أضف مرجعًا جديدًا</b></summary><form class="stack" data-form="ref"><div class="two"><label class="f">النوع<select name="kind">${Object.entries(RK).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label><label class="f">الموضوع<input name="topic" list="tops" maxlength="60" autocomplete="off"><datalist id="tops">${[...new Set([...TOP, ...RL.map(x => x.topic).filter(Boolean)])].map(t => `<option value="${esc(t)}">`).join('')}</datalist></label><label class="f">العنوان<input name="title" type="text" required minlength="2" maxlength="160"></label><label class="f">المؤلف أو المتحدث<input name="author" type="text" required minlength="2" maxlength="120"></label></div><label class="f">رابط الفيديو أو الصوت أو الكتاب، إن وُجد<input name="url" type="url" dir="ltr" maxlength="600" placeholder="https://…" autocomplete="off"></label>${srcField}<label class="f">الرقم المطبوع على أول صفحة في الملف، إن اختلف الترقيم<input name="first" type="number" min="-400" max="2000" placeholder="1"></label><p class="mut">يُستخرج النص في متصفحك، ولا يُرفع الملف نفسه. يجيب المساعد من النص، ولا يقرؤه المتدرّبون كاملًا. لا يسمع المساعد الفيديو ولا الصوت، فألصق تفريغه ليجيب منه. أضف ما يحق لك استعماله.</p>${err}<div class="row"><button class="btn">أضف المرجع</button></div></form></details>`;
P.refs = id => {
  const [bk, pn] = (id || '').split('/'); if (pn) return reader(bk, pn);
  const t = 'مكتبة المراجع', lead = 'الكتب والمحاضرات التي يقوم عليها البرنامج، ويجيب منها المساعد.', s = APP.api?.ai?.();
  const core = () => { RL = inBook(); return `<div id="rl">${refList()}</div>`; }, foot = '<p><a href="#sources">منهج التوثيق في المنصة</a></p>';
  if (!APP.api?.refs || s?.guest || !s && !APP.api.in()) return [t, page(t, lead, core() + foot)];
  return APP.api.live(t, t, lead, async () => {
    const L = (await APP.api.refs()).map(withAt); RL = [...L.filter(x => !x.core), ...(L.some(x => x.core) ? L.filter(x => x.core) : inBook())];
    return `<div id="job" class="panel" ${job ? '' : 'hidden'}>${jobBox()}</div>${APP.api.teach() ? addForm() : ''}<div class="two reff"><label class="f">ابحث<input type="text" id="refq" value="${esc(rf.q)}" autocomplete="off"></label><label class="f">المؤلف أو المتحدث<select id="refa">${opts('author', 'الكل')}</select></label><label class="f">الموضوع<select id="reft">${opts('topic', 'الكل')}</select></label></div><div id="rl">${refList()}</div>${foot}`;
  }, () => { const e = id && document.getElementById('ref-' + id); if (e) { e.classList.add('hit'); e.scrollIntoView({ block: 'center' }); } });
};
/* ---------- قراءة كتاب من كتب المنهج ---------- */
let bq = { id: '', q: '', hits: null };
const pageName = l => l.includes('/') ? `الجزء ${l.split('/')[0]}، صفحة ${l.split('/')[1]}` : `صفحة ${l}`;
const hitList = () => !bq.hits ? '' : bq.hits.length ? `<ul class="bhits">${bq.hits.map(h => `<li><a href="#refs/${esc(bq.id)}/${+h.n}"><b>${esc(pageName(h.label))}</b><span>${esc(h.x)}</span></a></li>`).join('')}</ul>` : '<p class="mut">لم نجد هذه الكلمات في الكتاب. جرّب كلمة أخرى.</p>';
function reader(id, n) {
  const t = 'مكتبة المراجع'; if (!/^[0-9a-f-]{36}$/.test(id) || !/^(p?\d+(-\d+)?)$/.test(n)) return [t, page(t, '', '<p>هذا الرابط غير صحيح. <a href="#refs">افتح المكتبة</a></p>')];
  if (bq.id !== id) bq = { id, q: '', hits: null };
  return APP.api.live(t, t, 'كتب المنهج كاملةً، بأرقام صفحات المطبوع.', async () => {
    const k = n[0] === 'p' ? await APP.api.pageOf(id, n.slice(1).replace('-', '/')) : +n, { b, p } = k ? await APP.api.page(id, k) : {}; if (!b || !p) return '<p>هذه الصفحة غير موجودة. <a href="#refs">افتح المكتبة</a></p>';
    const two = p.label.includes('/'), nav = `<div class="wkbar">${k > 1 ? `<a class="btn line" href="#refs/${id}/${k - 1}">السابقة</a>` : ''}<b>${esc(pageName(p.label))}</b>${k < b.total ? `<a class="btn line" href="#refs/${id}/${k + 1}">التالية</a>` : ''}</div>`;
    return `<div class="split wide"><article class="panel book"><h2>${esc(b.title)}</h2><p class="mut">${esc(b.author)}</p>${nav}<div class="btext">${p.body.split('\n').map(x => x.startsWith('## ') ? `<h3>${esc(x.slice(3))}</h3>` : `<p>${esc(x)}</p>`).join('')}</div>${nav}<p class="mut">قد يرد في كتب التراث حديث ضعيف، فارجع في صحته إلى أهل العلم.</p></article>
    <div class="stack"><form class="panel stack" data-form="bfind"><label class="f">ابحث في هذا الكتاب<input type="text" name="q" value="${esc(bq.q)}" required minlength="3" maxlength="100" autocomplete="off"></label><div class="row"><button class="btn">ابحث</button></div><div id="bh">${hitList()}</div></form>
    <form class="panel stack" data-form="bgo"><div class="two">${two ? `<label class="f">الجزء<input name="v" type="number" min="1" max="9" value="${esc(p.label.split('/')[0])}" required></label>` : ''}<label class="f">الصفحة<input name="p" type="number" min="1" max="999" value="${esc(p.label.split('/').pop())}" required></label></div><div class="row"><button class="btn line">انتقل</button></div></form>
    <div class="row"><a class="btn text" href="#refs">كل المراجع</a><a class="btn text" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">المكتبة الشاملة</a></div></div></div>`;
  });
}
APP.FORM.bfind = async d => { const q = String(d.get('q') || '').trim(), id = bq.id; if (q.length < 3) return; $('#bh').innerHTML = '<p class="mut">يبحث…</p>'; try { const r = await APP.api.findIn(id, q); bq = { id, q, hits: r.hits || [] }; if ($('#bh')) $('#bh').innerHTML = hitList(); } catch (e) { if ($('#bh')) $('#bh').innerHTML = `<p class="mut">${esc(APP.api.say(e))}</p>`; } };
APP.FORM.bgo = d => { const v = d.get('v'); location.hash = `refs/${bq.id}/p${v ? v + '-' : ''}${d.get('p')}`; };
const relist = () => { const b = $('#rl'); if (b) b.innerHTML = refList(); };
ACT.refk = b => { rf.k = b.dataset.k; relist(); $(`#rl [data-k="${rf.k}"]`)?.focus(); };
document.addEventListener('input', e => { const k = { refq: 'q', refa: 'a', reft: 't' }[e.target.id]; if (k) { rf[k] = e.target.value; relist(); } });
ACT.refstop = () => { halt = true; toast('يتوقف بعد الصفحة الحالية، وما استُخرج محفوظ'); };
ACT.refdel = async b => { if (!(await sure(`يُحذف «${b.dataset.t}» ونصّه من المراجع. هل تتابع؟`))) return; try { await APP.api.delRef(b.dataset.id); toast('حُذف المرجع'); render(true); } catch (e) { toast(APP.api.say(e)); } };
addEventListener('beforeunload', e => { if (job) e.preventDefault(); });
/* يستمر مع التنقل بين الصفحات، ويُكمل من حيث توقف */
async function run(ref, file) {
  job = { id: ref.id, title: ref.title, done: 0, total: 0 }; halt = false; jobDraw(); let msg;
  try {
    const have = new Set(await APP.api.refPages(ref.id)), { extract } = await import(new URL('js/extract.js?v=' + APP.V, document.baseURI).href);
    await extract(file, have, (pages, total, scanned) => APP.api.sendPages(ref.id, pages, total, scanned), (done, total, scan) => { Object.assign(job, { done, total, scan }); jobDraw(); }, () => halt);
    msg = halt ? 'توقف الاستخراج. أكمله متى شئت بالملف نفسه.' : 'اكتمل النص، ويجيب منه المساعد الآن';
  } catch (e) { msg = e?.name === 'PasswordException' ? 'الملف محمي بكلمة مرور.' : e?.name === 'InvalidPDFException' ? 'هذا الملف ليس PDF سليمًا.' : e?.code || e?.error ? APP.api.say(e) : 'توقف الاستخراج. أضف الملف نفسه ليكمل من حيث وقف.'; }
  job = null; toast(msg); if (/^#refs/.test(location.hash)) render(true);
}
const fileOf = d => { const f = d.get('file'), b = String(d.get('body') || '').trim(); if (f?.size) { if (!/\.(pdf|txt)$/i.test(f.name)) throw { code: 'bad_file' }; if (f.size > 150e6) throw { code: 'big_file' }; return f; } return b ? new File([b], 'text.txt') : null; };
APP.formRef = async d => {
  const g = k => String(d.get(k) || '').trim(), f = fileOf(d), url = g('url'); if (job && f) throw { code: 'job' }; if (url && !parse(url)) throw { code: 'bad_url' };
  const ref = await APP.api.addRef({ kind: g('kind'), title: g('title'), author: g('author'), topic: g('topic'), url: url ? new URL(url).href.replace(/'/g, '%27') : null, shift: g('first') ? +g('first') - 1 : 0 });
  toast('أُضيف المرجع'); if (f) run(ref, f); render(true);
};
ACT.reftext = async b => { const p = modal(`<h2>${esc(b.dataset.t)}</h2>${srcField}<div class="row"><button class="btn" value="ok">ابدأ</button><button class="btn line" value="" formnovalidate>إلغاء</button></div>`, 'wide'), form = $('dialog[open] form'); if (await p !== 'ok') return; try { const f = fileOf(new FormData(form)); if (f) run({ id: b.dataset.id, title: b.dataset.t }, f).then(() => {}); } catch (e) { toast(APP.api.say(e)); } };

/* ---------- الحركات: تظهر مرة عند فتح الصفحة، وتتوقف لمن يطلب تقليل الحركة ---------- */
const EASE = 'cubic-bezier(.2,.8,.25,1)';
const RISE = '.tiles>li,.todo>li,.orgs>li,.offers>li,.lib>li,.reqs>li,.steps>li,.quad>div,.nums,.page>.panel,.page .split>*,.unit,.tripcard,.feel>li';
const count = b => { const t = b.textContent, m = t.match(/^(\d+)(%?)$/); if (!m || +m[1] < 2) return; const n = +m[1], t0 = performance.now(), f = now => { if (!b.isConnected) return; const k = Math.min(1, (now - t0) / 800); b.textContent = k < 1 ? Math.round(n * (1 - (1 - k) ** 3)) + m[2] : t; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
const io = 'IntersectionObserver' in window && new IntersectionObserver(es => { let i = 0; for (const e of es) if (e.isIntersecting) {
  const x = e.target; io.unobserve(x);
  if (x.matches('.bar>i')) { x.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 900, delay: 120, easing: EASE, fill: 'backwards' }); continue; }
  x.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: Math.min(i++, 7) * 55, easing: EASE, fill: 'backwards' }); if (x.matches('.nums')) $$('b', x).forEach(count);
} }, { rootMargin: '0px 0px -4% 0px' });
const sparks = box => { for (let i = 0; i < 22; i++) { const s = document.createElement('i'); s.className = 'spark'; s.style.insetInlineStart = 4 + Math.random() * 92 + '%'; box.append(s); const a = s.animate([{ transform: 'translateY(0) scale(.4)', opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `translate(${Math.random() * 50 - 25}px,${-90 - Math.random() * 110}px) scale(1)`, opacity: 0 }], { duration: 1500 + Math.random() * 1300, delay: Math.random() * 800, easing: 'ease-out', fill: 'backwards' }); a.onfinish = () => s.remove(); } };
APP.motion = root => { if (calm.matches || !io || document.hidden) return; io.disconnect(); $$(RISE, root).forEach(x => io.observe(x)); $$('.bar>i', root).forEach(x => io.observe(x)); const c = $('.cheer', root); if (c) sparks(c); };
})();
