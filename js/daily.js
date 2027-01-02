/* بطاقة اليوم: 365 بطاقة في مجلد Drive، لكل يوم رقمه وتاريخه. البطاقة 1 هي السبت 2 يناير 2027 */
(() => {
const { $, $$, esc, P, ACT, page, toast, store, save, dkey, dl } = APP;
const FOLDER = 'https://drive.google.com/drive/folders/1rv0jjd9j20WP_znoKugCshdZoq9cxmrh', KEYC = 'tazkiya-daily', N = 365, W = 52;
const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], WD = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
// لون كل يوم هو لون محوره على البطاقة
const AX = ['أعرف نفسي', 'أزكّي نفسي', 'أخالف هواي', 'أحرس قلبي', 'أعود إلى ربي', 'أصلح بيتي', 'أصبر وأرضى'];
const day = n => new Date(2027, 0, 1 + n, 12), num = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2027, 0, 1)) / 864e5);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), now = () => clamp(num(new Date()), 1, N), week = n => clamp(Math.ceil(n / 7), 1, W);
const full = d => `${WD[(d.getDay() + 1) % 7]} ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`, short = d => `${d.getDate()} ${MON[d.getMonth()]}`;
const cal = () => APP.S.cal || (APP.S.cal = {}), isOn = n => !!cal()[n], can = () => !!APP.isStaff?.();
// كل بطاقة تُفتح في يومها، ويراها المدرّب ومن فوقه قبل ذلك
const open_ = (k, n) => can() || (k === 'd' ? n <= now() : k === 'w' ? n <= week(now()) : k === 'm' ? n <= day(now()).getMonth() + 1 || now() === N : true);

/* الفهرس: من الخادم كل ست ساعات، ثم المحفوظ في الجهاز، ثم نسخة الموقع */
let map = null, at = 0, loading = null;
try { const c = JSON.parse(localStorage.getItem(KEYC)); if (c?.map?.d) { map = c.map; at = c.at; } } catch { /* يُجلب من جديد */ }
const keep = m => { if (!m?.d) throw 0; map = m; at = Date.now(); try { localStorage.setItem(KEYC, JSON.stringify({ map, at })); } catch { /* لا بأس */ } };
const load = () => loading ||= (async () => {
  try { if (APP.signedIn?.()) { keep((await APP.call({}, 'cards')).map); return; } } catch { /* نكمل بما لدينا */ }
  if (!map) map = await (await fetch('data/cards.json')).json();
})().finally(() => { loading = null; });
const idOf = k => { const n = k.slice(1); return !map ? null : k === 'y' ? map.y : map[k[0]]?.[n]; };
// الصورة من Drive أولًا ليصل كل تعديل، ونسخة المنصة إن رفض Google الطلب
const src = (id, w) => `https://lh3.googleusercontent.com/d/${id}=w${w}`, spare = k => `cards/${k}.webp`;
const pic = (k, alt, w, eager) => `<span class="dc" data-card="${k}" data-w="${w}"><img alt="${esc(alt)}" width="${w}" height="${w * 1.25}" crossorigin="anonymous" decoding="async"${eager ? ' fetchpriority="high"' : ''} hidden></span>`;
const fail = b => { b.classList.add('bad'); b.innerHTML = `<span class="stack"><b>تعذّر عرض البطاقة الآن</b><span>تحقق من الاتصال، ثم حاول ثانية.</span><button class="btn line" data-act="dagain">حاول ثانية</button></span>`; };
const paint = () => $$('[data-card]').forEach(b => {
  const id = idOf(b.dataset.card), im = $('img', b); if (!im || b.dataset.id === (id || '-')) return;
  if (!id && !map) return;
  b.dataset.id = id || '-'; let second = !id;
  im.onload = () => { im.hidden = false; b.classList.add('in'); };
  im.onerror = () => { if (second) return fail(b); second = true; clearTimeout(slow); im.src = spare(b.dataset.card); };
  const slow = setTimeout(() => { if (im.hidden && !second) { second = true; im.src = spare(b.dataset.card); } }, 3500);
  im.src = id ? src(id, b.dataset.w) : spare(b.dataset.card);
});
const fill = async () => { paint(); if (!map || Date.now() - at > 216e5) { try { await load(); } catch { /* تظهر رسالة التعذّر */ } map ||= { d: {} }; paint(); } };

const tick = (n, cls = 'btn big') => `<button class="${cls} did" data-act="did" data-n="${n}" aria-pressed="${isOn(n)}">${isOn(n) ? 'أنجزتها بحمد الله' : 'ضع علامة الإنجاز'}</button>`;
const KIND = [['', 'اليوم'], ['w', 'الأسبوع'], ['m', 'الشهر'], ['y', 'السنة']];
let shown = null; // الشهر المعروض في التقويم
const grid = (sel, mo) => {
  const y = mo > 11 ? 2028 : 2027, m = mo % 12, skip = mo ? 0 : 1, first = new Date(y, m, 1 + skip, 12), pad = (first.getDay() + 1) % 7, len = new Date(y, m + 1, 0).getDate(), t = num(new Date());
  const L = Array.from({ length: len }, (_, i) => num(new Date(y, m, i + 1, 12))).filter(n => n >= 1 && n <= N), past = L.filter(n => n <= t), did = past.filter(isOn).length;
  return `<section class="panel stack" id="dcal"><div class="calh"><button class="ar" data-act="dmon" data-d="-1" aria-label="الشهر السابق"${mo <= 0 ? ' disabled' : ''}></button><h2>${MON[m]} ${y}</h2><button class="ar nx" data-act="dmon" data-d="1" aria-label="الشهر التالي"${mo >= 12 ? ' disabled' : ''}></button></div>
  <p class="mut">${L.length === 1 ? `البطاقة ${L[0]}` : `البطاقات من ${L[0]} إلى ${L[L.length - 1]}`}${past.length ? `، أنجزت ${did} من ${past.length}` : ''}</p>
  <div class="cal" role="group" aria-label="أيام ${MON[m]}">${WD.map(d => `<span class="wd" aria-hidden="true">${d.slice(2)}</span>`).join('')}${'<span></span>'.repeat(pad)}${Array.from({ length: len - skip }, (_, j) => { const i = j + skip, n = num(new Date(y, m, i + 1, 12)), a = (n + 6) % 7;
    if (n < 1 || n > N) return `<span class="no">${i + 1}</span>`;
    const c = `a${n === N ? 7 : a}${isOn(n) ? ' on' : ''}${n === t ? ' td' : ''}`, l = `${full(day(n))}، البطاقة ${n}${isOn(n) ? '، منجزة' : ''}${n === t ? '، اليوم' : ''}`;
    return open_('d', n) ? `<a class="${c}" href="#daily/${n}" aria-label="${l}"${n === sel ? ' aria-current="true"' : ''}>${i + 1}</a>` : `<span class="lk ${c}" title="تُفتح في يومها">${i + 1}</span>`; }).join('')}</div>
  <p class="row"><a class="btn text" href="#daily">عد إلى اليوم</a>${m < 12 && y === 2027 && map?.p?.[m + 1] && can() ? `<a class="btn text" href="https://drive.google.com/file/d/${map.p[m + 1]}/view" target="_blank" rel="noopener">نسخة الطباعة</a>` : ''}</p></section>`;
};
const chips = k => `<div class="chips four" role="group" aria-label="نوع البطاقة">${KIND.map(([v, t]) => `<button data-act="dkind" data-v="${v}" aria-pressed="${k === (v || 'd')}">${t}</button>`).join('')}</div>`;
const steps = (k, n, max) => { const p = n > 1, x = n < max && open_(k, n + 1), h = i => `#daily/${k === 'd' ? '' : k}${i}`, w = { d: ['اليوم السابق', 'اليوم التالي'], w: ['الأسبوع السابق', 'الأسبوع التالي'], m: ['الشهر السابق', 'الشهر التالي'] }[k];
  return `<nav class="dnav" aria-label="تنقّل بين البطاقات">${p ? `<a class="btn line" href="${h(n - 1)}">${w[0]}</a>` : `<span class="btn line off">${w[0]}</span>`}${x ? `<a class="btn line" href="${h(n + 1)}">${w[1]}</a>` : `<span class="btn line off">${w[1]}</span>`}</nav>`; };
const staff = () => can() ? `<section class="panel stack"><h2>مجلد البطاقات</h2><p class="mut">المنصة تقرأ المجلد كل ست ساعات. إن استبدلت بطاقة فأبقِ اسم الملف كما هو. المتدرّب يرى بطاقة اليوم وما قبلها، وأنت ترى العام كله.</p><div class="row"><button class="btn line" data-act="dsync">حدّث من المجلد الآن</button><a class="btn text" href="${FOLDER}" target="_blank" rel="noopener">افتح المجلد</a></div></section>` : '';

P.daily = id => {
  const t = now(), k = /^[wmy]/.test(id || '') ? id[0] : 'd', max = { d: N, w: W, m: 12, y: 1 }[k], def = { d: t, w: week(t), m: t === N ? 12 : day(t).getMonth() + 1, y: 1 }[k];
  let n = k === 'y' ? 1 : parseInt(k === 'd' ? id : id.slice(1), 10) || def; n = clamp(n, 1, max);
  const ok = open_(k, n), real = num(new Date()), d = day(n);
  const head = k === 'd' ? [n === real ? 'بطاقة اليوم' : `بطاقة ${short(d)}`, `${full(d)}، البطاقة ${n} من ${N}`] : k === 'w' ? [`بطاقة الأسبوع ${n}`, `من ${short(day(n * 7 - 6))} إلى ${short(day(n * 7))}`] : k === 'm' ? [`بطاقة ${MON[n - 1]}`, 'معنى الشهر وعهده وحصاده.'] : ['بطاقة العام 2027', 'مراحل العام ومحاوره.'];
  const alt = k === 'd' ? `البطاقة ${n}، ${full(d)}${n < N ? `، محور اليوم: ${AX[(n + 6) % 7]}` : ''}` : head[0];
  const mo = k === 'd' ? d.getMonth() + (d.getFullYear() > 2027 ? 12 : 0) : day(t).getMonth() + (t === N ? 12 : 0); shown = { mo, sel: k === 'd' ? n : 0 };
  const side = k === 'w' ? `<section class="panel stack"><h2>كل الأسابيع</h2><div class="wks">${Array.from({ length: W }, (_, i) => open_('w', i + 1) ? `<a href="#daily/w${i + 1}" aria-label="الأسبوع ${i + 1}"${i + 1 === n ? ' aria-current="true"' : ''}>${i + 1}</a>` : `<span>${i + 1}</span>`).join('')}</div></section>`
    : k === 'm' ? `<section class="panel stack"><h2>كل الشهور</h2><div class="mos">${MON.map((x, i) => open_('m', i + 1) ? `<a href="#daily/m${i + 1}"${i + 1 === n ? ' aria-current="true"' : ''}>${x}</a>` : `<span>${x}</span>`).join('')}</div></section>` : grid(k === 'd' ? n : 0, mo);
  return [head[0], page(head[0], head[1], `<div class="stack">${real < 1 ? '<p class="note">تبدأ البطاقات يوم السبت 2 يناير 2027.</p>' : ''}${chips(k)}<div class="daily"><div class="stack">${ok ? pic(k === 'y' ? 'y' : k + n, alt, 1000, true) : `<div class="dc lock"><span class="stack"><b>لم يحن وقتها بعد</b><span>تُفتح هذه البطاقة ${k === 'd' ? `يوم ${full(d)}` : k === 'w' ? `يوم ${full(day(n * 7 - 6))}` : `في ${MON[n - 1]}`}.</span><a class="btn" href="#daily">افتح بطاقة اليوم</a></span></div>`}
  ${ok && k === 'd' && n <= real ? tick(n) : ''}${k !== 'y' ? steps(k, n, max) : ''}${ok ? `<div class="row ctr"><button class="btn text" data-act="dshare" data-k="${k === 'y' ? 'y' : k + n}" data-t="${esc(head[0])}">${navigator.canShare ? 'شارك البطاقة' : 'نزّل البطاقة'}</button></div>` : ''}</div><div class="stack">${side}${staff()}</div></div></div>`), fill];
};

/* على الرئيسية: بطاقة اليوم أول ما يراه الداخل */
APP.dailyBand = () => { const t = num(new Date()), n = now(); if (t < 1 || t > N) return '';
  return `<section class="dband"><div class="wrap"><a class="dthumb" href="#daily" tabindex="-1" aria-hidden="true">${pic('d' + n, '', 500)}</a><div class="stack"><h2>بطاقة اليوم</h2><p class="mut">${full(day(n))}، البطاقة ${n} من ${N}</p><div class="row"><a class="btn" href="#daily">افتح البطاقة</a>${tick(n, 'btn line')}</div></div></div></section>`; };
APP.dailyFill = fill;
APP.dailyTile = () => { const n = now(); return ['daily', 'c5', 'بطاقة اليوم', 'خطوة صغيرة وسؤال لكل يوم من أيام العام، مرتّبة بالتاريخ.', isOn(n) ? 'أنجزت بطاقة اليوم' : `البطاقة ${n} من ${N}`]; };

Object.assign(ACT, {
  did(b) { const n = +b.dataset.n; cal()[n] = isOn(n) ? 0 : 1; save(); const o = isOn(n); b.setAttribute('aria-pressed', o); b.textContent = o ? 'أنجزتها بحمد الله' : 'ضع علامة الإنجاز'; if (o) toast('تقبّل الله منك'); const g = $('#dcal'); if (g) g.outerHTML = grid(shown.sel, shown.mo); },
  dmon(b) { const d = +b.dataset.d; shown.mo = clamp(shown.mo + d, 0, 12); $('#dcal').outerHTML = grid(shown.sel, shown.mo); const f = $(`#dcal [data-act=dmon][data-d="${d}"]`); (f.disabled ? $(`#dcal [data-act=dmon][data-d="${-d}"]`) : f).focus(); },
  dkind(b) { APP.go('daily' + (b.dataset.v ? '/' + b.dataset.v : '')); },
  dagain() { map = null; APP.render(true); },
  async dsync(b) { b.disabled = true; b.textContent = 'أقرأ المجلد…'; try { const r = await APP.call({ action: 'refresh' }, 'cards'); keep(r.map); toast(r.wait ? 'حُدّثت قبل أقل من دقيقة' : `حُدّثت: ${Object.keys(r.map.d).length} بطاقة يومية`); paint(); } catch { toast('تعذّرت قراءة المجلد. تأكد أنه مشترك لكل من معه الرابط.'); } b.disabled = false; b.textContent = 'حدّث من المجلد الآن'; },
  async dshare(b) {
    const id = idOf(b.dataset.k), get = async u => { const r = await fetch(u); if (!r.ok) throw 0; return r.blob(); }; b.disabled = true;
    try {
      const o = await (id ? get(src(id, 1600)) : Promise.reject(0)).catch(() => get(spare(b.dataset.k))), f = new File([o], `tazkiya-${b.dataset.k}.${o.type === 'image/webp' ? 'webp' : 'jpg'}`, { type: o.type });
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: b.dataset.t }); else { const u = URL.createObjectURL(f); dl(u, f.name); setTimeout(() => URL.revokeObjectURL(u), 5000); }
    } catch (e) { if (e?.name !== 'AbortError') toast('تعذّر تجهيز الصورة. حاول ثانية.'); }
    b.disabled = false;
  }
});
// من ترك المنصة مفتوحة يجد بطاقة اليوم الجديد
let last = dkey(new Date()); document.addEventListener('visibilitychange', () => { const d = dkey(new Date()); if (!document.hidden && d !== last) { last = d; if (/^#?(home|daily)?$/.test(location.hash)) APP.render(true); } });
})();
