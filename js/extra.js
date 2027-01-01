/* مكتبة الدورة، والمساعد، وحركات الواجهة. يُحمَّل بعد app.js وقبل class.js. */
(() => {
'use strict';
const { $, $$, esc, P, ACT, page, toast, modal, sure, render, C, FORM } = APP;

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
const bubble = m => m.q ? `<li class="me"><p>${esc(m.q)}</p></li>` : m.wait ? '<li class="bot" role="status"><div class="dots"><span class="vh">يبحث في المراجع</span><i></i><i></i><i></i></div></li>'
  : m.a ? `<li class="bot"><div class="pre">${cite(m)}</div><div class="srcs">${m.refs.map(r => `<a href="#${esc(r.h)}"><b>${r.n}</b>${esc(r.t)}</a>`).join('')}</div></li>` : `<li class="bot"><p>${esc(m.e)}</p>${near(m.near)}</li>`;
const IDEAS = ['ما الفرق بين النفس والروح؟', 'كيف أتعامل مع الغضب؟', 'ما هي النفس اللوّامة؟', 'كيف أعود بعد الذنب؟'];
const log = () => chat.length ? `<ol class="chat">${chat.map(bubble).join('')}</ol>` : `<div class="empty"><p>اسأل عن أي شيء في الدروس، مثل:</p><div class="chips">${IDEAS.map(t => `<button data-act="askq">${t}</button>`).join('')}</div></div>`;
P.ask = () => {
  const s = APP.api?.ai?.(), t = 'اسأل المراجع', lead = 'مساعد يجيب من دروس المنصة والنصوص التي أضافها مدرّبك فقط، ويذكر لك المرجع.';
  if (!s) return [t, page(t, lead, '<p class="mut wait">جارٍ التحميل…</p>')];
  if (s.guest) return [t, page(t, lead, '<div class="panel stack" style="max-width:720px"><p>المساعد متاح لأصحاب الحسابات المقبولة.</p><div class="row"><a class="btn" href="#account">ادخل بحسابك</a><a class="btn line" href="#search">ابحث في الدروس</a></div></div>')];
  if (!s.ready) return [t, page(t, lead, `<div class="panel stack" style="max-width:720px"><h2>لم يُفعَّل المساعد بعد</h2><p>${s.dev ? 'أضف مفتاح OpenRouter في أسرار الخادم، ثم حدّث هذه الصفحة.' : 'يجهّزه مطوّر المنصة. ابحث في الدروس حتى ذلك الحين.'}</p><div class="row">${s.dev ? APP.aiKey : '<a class="btn" href="#search">ابحث في الدروس</a>'}</div></div>`)];
  return [t, page(t, lead, `<div class="askbox"><div id="chat" aria-live="polite">${log()}</div><form class="askf" data-form="ask"><label class="vh" for="askq">سؤالك</label><textarea id="askq" name="q" rows="1" maxlength="500" required placeholder="اكتب سؤالك"></textarea><button class="btn">اسأل</button></form><p class="mut small"><span id="askleft">${left(s.left)}</span> قد يخطئ المساعد، فارجع إلى الدرس. وليس للفتوى. يُرسل سؤالك دون اسمك إلى خدمة OpenRouter ونماذج مجانية قد تحتفظ به، فلا تكتب فيه ما يخصّك.</p></div>`), end];
};
const left = n => n === 0 ? 'انتهت أسئلتك لليوم.' : n === 1 ? 'بقي لك سؤال واحد اليوم.' : n === 2 ? 'بقي لك سؤالان اليوم.' : `بقي لك ${n} أسئلة اليوم.`;
const end = () => { if (chat.length) $('#chat li:last-child')?.scrollIntoView({ block: 'nearest' }); };
const draw = () => { const c = $('#chat'); if (c) { c.innerHTML = log(); end(); } };
async function ask(q) {
  q = q.trim(); if (busy || q.length < 3) return; busy = true; const prev = [...chat].reverse().find(m => m.q)?.q || ''; chat.push({ q }, { wait: 1 }); draw(); let m;
  try { const r = await APP.api.ask(q, prev); m = r.none ? { e: 'لا أجد هذا في مراجع المنصة. أعد صياغة السؤال، أو اسأل مدرّبك.', near: r.near } : { a: r.answer, refs: r.refs }; const l = $('#askleft'); if (l && r.left != null) l.textContent = left(r.left); }
  catch (e) { m = { e: APP.api.say(e), near: e.near }; }
  chat[chat.length - 1] = m; busy = false; draw();
}
FORM.ask = (d, f) => { if (busy) return; const q = String(d.get('q')); f.reset(); ask(q); };
ACT.askq = b => ask(b.textContent);
document.addEventListener('keydown', e => { if (e.target.id === 'askq' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } });
APP.clearChat = () => { chat = []; };
APP.aiKey = '<a class="btn" href="https://supabase.com/dashboard/project/pmlrkawjoyyxtibcxprx/functions/secrets" target="_blank" rel="noopener">افتح أسرار الخادم</a>';

/* ---------- الحركات: تظهر مرة عند فتح الصفحة، وتتوقف لمن يطلب تقليل الحركة ---------- */
const calm = matchMedia('(prefers-reduced-motion:reduce)'), EASE = 'cubic-bezier(.2,.8,.25,1)';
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
