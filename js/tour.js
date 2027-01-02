/* الجولة التعريفية: لوحة واحدة تطير فوقها الكاميرا من محطة إلى محطة، على طريقة العروض المكبّرة. تُحمَّل عند الحاجة فقط */
const { $, $$, esc, lamp, save, go } = window.APP, calm = matchMedia('(prefers-reduced-motion: reduce)');
const IC = k => `<span class="ti" aria-hidden="true">${window.ICON[k] || ''}</span>`;
const N = (p, t, s) => `<div class="tm ${p}" aria-hidden="true">${t}</div>${s || ''}`;
export const STOPS = [
  ['المسار', 'ثماني وحدات قصيرة', 'كل درس دقائق قليلة، وبعده اختبار قصير وواجب تطبّقه في يومك.', 'ابدأ بدرس واحد كل يوم، ولا تستعجل.', () => N('m-path', `${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<i style="--i:${i}"><b>${i}</b></i>`).join('')}<span class="lm">${lamp(1)}</span>`)],
  ['وردي', 'وردك اليومي', 'الفرائض والأذكار أولًا، ثم القرآن والسنن وقيام الليل، مرحلة بعد مرحلة.', 'سجّل يومك قبل النوم، وتابع مجموعك حتى نهاية العام.', () => N('m-wird', `<svg viewBox="0 0 300 300">${Array.from({ length: 33 }, (_, i) => { const a = i / 33 * Math.PI * 2 - Math.PI / 2; return `<circle style="--i:${i}" cx="${(150 + 122 * Math.cos(a)).toFixed(1)}" cy="${(150 + 122 * Math.sin(a)).toFixed(1)}" r="9"/>`; }).join('')}</svg><p>${['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'].map((x, i) => `<b style="--i:${i}">${x}</b>`).join('')}</p>`)],
  ['بطاقة اليوم', 'بطاقة لكل يوم', '365 بطاقة، لكل يوم من العام بطاقته.', 'اقرأها صباحًا، وضع علامة الإنجاز حين تعمل بها.', () => N('m-card', `<i></i><i></i><div><small>1 يناير</small><b>1</b><small>من 365</small></div>`)],
  ['المساعد والمراجع', 'اسأل، واقرأ من الكتاب نفسه', 'المساعد الذكي يجيبك من الدروس ومن كتب المنهج كاملةً، ويذكر لك الكتاب والصفحة.', 'اكتب ما أشكل عليك، ثم افتح المرجع وتحقق بنفسك.', () => N('m-ask', `${window.SOURCES.map((s, i) => `<i style="--i:${i}"><b>${esc(s[1].replace(/ \(.*| بأحكام.*/, ''))}</b></i>`).join('')}<span>${window.ICON.ask || ''}</span>`)],
  ['لحظة الآن', 'حين تشتد عليك اللحظة', 'غضب أو حزن أو خاطرة تلحّ؟ أربع خطوات قصيرة مع ضوء تتنفّس معه.', 'احفظ مكانها الآن، لتفتحها وقت الحاجة.', () => N('m-now', `<i></i><i></i><i></i>${lamp(1)}`)],
  ['دورتي', 'مدرّبك معك', 'تسلّم الواجب من صفحته، فيقرؤه مدرّبك ويكتب لك ملاحظته.', 'لا تكتب جوابًا مثاليًا. اكتب ما حدث معك.', () => N('m-class', `<p class="me">سلّمت واجب الوحدة الأولى</p><p>وصلني. أضف مثالًا من يومك</p><p class="me">أضفته</p><p class="ok">قُبل الواجب ✓</p>`)],
  ['الشهادة', 'شهادة باسمك', 'حين تتم البرنامج تظهر شهادتك.', 'قِس نفسك قبل أن تبدأ، لترى الفرق في النهاية.', () => N('m-cert', `<div><small>شهادة إتمام</small><b>منصة تزكية</b><hr>${IC('cert')}</div>`)]
];
const END = `<h2>ثلاث عادات تكفيك</h2><ol><li>درس قصير كل يوم</li><li>وردك قبل النوم</li><li>واجبك في موعده</li></ol><button class="btn big" data-t="go">ابدأ الآن</button>`;

/* ---------- المشهد ---------- */
let box, world, cam, raf = 0, at = 0, play = false, timer = 0, sound = false, F = [], tall = false, last;
const ANG = [-38, 12, 58, 104, 152, 196, 236], ROT = [7, -9, 12, -6, 9, -12, 8], SC = [1, 1.12, .88, 1.1, .9, 1.05, .92];
const layout = () => {
  tall = innerHeight > innerWidth * 1.05; const w = tall ? 560 : 1100, h = tall ? 900 : 600, rx = tall ? 1000 : 1900, ry = tall ? 2050 : 1230;
  F = ANG.map((a, i) => { const t = a * Math.PI / 180; return { x: rx * Math.cos(t), y: ry * Math.sin(t), r: ROT[i], s: SC[i], w, h }; });
  box.classList.toggle('tall', tall); $$('.tf', world).forEach((e, i) => { const f = F[i]; e.style.cssText = `width:${w}px;height:${h}px;transform:translate(${f.x - w / 2}px,${f.y - h / 2}px) rotate(${f.r}deg) scale(${f.s})`; });
  const P = [{ x: 0, y: 0 }, ...F, { x: 0, y: 0 }]; $('.tpath', world).setAttribute('d', P.slice(1, -1).map((p, i, L) => { if (!i) return `M${p.x},${p.y}`; const q = L[i - 1]; return `Q${(p.x + q.x) * .62},${(p.y + q.y) * .62} ${p.x},${p.y}`; }).join(' '));
};
// موضع الكاميرا لكل محطة: 0 المشهد كله، ثم المحطات، ثم قلب المشكاة
const view = k => {
  const vw = innerWidth, vh = innerHeight - 76, a = vw / vh, fit = (w, h) => Math.max(w, h * a);
  if (k === 0) return tall ? { x: 0, y: 620, w: fit(2750, 6500), r: 0 } : { x: 0, y: 560, w: fit(5150, 4350), r: 0 };
  if (k > F.length) return { x: 0, y: 30, w: fit(tall ? 330 : 430, tall ? 430 : 330), r: 0 };
  const f = F[k - 1]; return { x: f.x, y: f.y, w: fit(f.w * f.s * 1.07, f.h * f.s * 1.07), r: f.r };
};
const put = c => { cam = c; const k = innerWidth / c.w; world.style.transform = `translate(${innerWidth / 2}px,${(innerHeight - 76) / 2}px) scale(${k}) rotate(${-c.r}deg) translate(${-c.x}px,${-c.y}px)`; };
// أنعم مسار بين موضعين مع التكبير: van Wijk & Nuij 2003
const path = (a, b) => {
  const R = 1.25, dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, d = Math.sqrt(d2); let S, f;
  if (d < 1) { S = Math.abs(Math.log(b.w / a.w)) / R; f = s => [0, a.w * Math.exp((b.w > a.w ? 1 : -1) * R * s)]; }
  else { const b0 = (b.w ** 2 - a.w ** 2 + R ** 4 * d2) / (2 * a.w * R * R * d), b1 = (b.w ** 2 - a.w ** 2 - R ** 4 * d2) / (2 * b.w * R * R * d), r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1); S = (r1 - r0) / R; const c0 = Math.cosh(r0); f = s => [a.w / (R * R * d) * (c0 * Math.tanh(R * s + r0) - Math.sinh(r0)), a.w * c0 / Math.cosh(R * s + r0)]; }
  return { S, f: t => { const [u, w] = f(t * S); return { x: a.x + u * dx, y: a.y + u * dy, w, r: a.r + (b.r - a.r) * t }; } };
};
const fly = (to, done) => {
  cancelAnimationFrame(raf); if (calm.matches || !cam) { put(to); return done(); } const p = path(cam, to), ms = Math.min(3000, Math.max(1100, p.S * 620)), t0 = performance.now(); world.classList.add('mv');
  const f = now => { const t = Math.min(1, Math.max(0, (now - t0) / ms)), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; put(t < 1 ? p.f(e) : to); if (t < 1) raf = requestAnimationFrame(f); else { world.classList.remove('mv'); done(); } }; raf = requestAnimationFrame(f);
};

/* ---------- العرض ---------- */
const synth = window.speechSynthesis, voice = () => synth?.getVoices().find(v => v.lang.startsWith('ar'));
const text = k => k > STOPS.length ? 'ثلاث عادات تكفيك: درس قصير كل يوم، ووردك قبل النوم، وواجبك في موعده.' : k ? STOPS[k - 1].slice(1, 4).join('. ') : '';
const hush = () => { clearTimeout(timer); synth?.cancel(); };
const wait = k => {
  hush(); if (!play) return; const nx = () => { if (play && at === k) k > STOPS.length ? pause() : show(k + 1); }, ms = k ? 2600 + text(k).length * 62 : 600;
  if (sound && k && voice()) { const u = new SpeechSynthesisUtterance(text(k)); u.voice = voice(); u.lang = u.voice.lang; u.rate = .95; let over = false; u.onend = () => { if (!over) { over = true; timer = setTimeout(nx, 900); } }; u.onerror = () => { if (!over) { over = true; timer = setTimeout(nx, ms); } }; synth.speak(u); } else timer = setTimeout(nx, ms);
};
const bar = () => {
  $$('.tdots button', box).forEach((b, i) => { b.setAttribute('aria-current', i === at ? 'step' : 'false'); b.classList.toggle('dn', i < at); }); $('[data-t=play]', box).textContent = play ? 'أوقف' : at > STOPS.length ? 'أعد' : 'شغّل';
  $('[data-t=prev]', box).disabled = at === 0; $('[data-t=next]', box).disabled = at > STOPS.length; $('[data-t=close]', box).textContent = at > STOPS.length ? 'أغلق' : 'تخطَّ الجولة'; box.classList.toggle('intro', at === 0 && !play);
};
const show = k => { hush(); at = Math.max(0, Math.min(STOPS.length + 1, k)); const me = at; $$('.tf', world).forEach((e, i) => { e.classList.toggle('on', i === me - 1); if (i < me - 1) e.classList.add('lit'); }); $('.tend', world).classList.toggle('on', me > STOPS.length); bar(); fly(view(me), () => { if (at !== me) return; $$('.tf', world)[me - 1]?.classList.add('lit'); $('#tsay').textContent = text(me); wait(me); }); };
const pause = () => { play = false; hush(); bar(); };
const close = to => { play = false; hush(); cancelAnimationFrame(raf); removeEventListener('resize', fix); document.removeEventListener('visibilitychange', away); box.close(); box.remove(); box = null; cam = null; document.documentElement.classList.remove('touring'); if (!window.APP.S.tour) { window.APP.S.tour = 1; save(); } if (to) go(to); else if (/^#tour/.test(location.hash)) history.length > 1 ? go('home') : go('home'); last?.focus?.(); };
const fix = () => { if (!box) return; layout(); cancelAnimationFrame(raf); world.classList.remove('mv'); put(view(at)); if (play) wait(at); }, away = () => { if (document.hidden && play) pause(); };

export function open(auto) {
  if (box) return; last = document.activeElement; at = 0; play = false; sound = false; const A = window.APP, me = A.signedIn?.();
  box = document.createElement('dialog'); box.className = 'tour intro'; box.setAttribute('aria-label', 'جولة في منصة تزكية');
  box.innerHTML = `<div class="tstage"><div class="tworld"><svg class="tbg" viewBox="-3000 -3000 6000 6000" aria-hidden="true"><defs><radialGradient id="tg"><stop offset="0" stop-color="#FFDD8A" stop-opacity=".6"/><stop offset=".35" stop-color="#F6C453" stop-opacity=".16"/><stop offset="1" stop-color="#F6C453" stop-opacity="0"/></radialGradient></defs><circle r="1500" fill="url(#tg)"/><g class="trays">${Array.from({ length: 16 }, (_, i) => `<path d="M0 0H2900" transform="rotate(${i * 22.5})"/>`).join('')}</g><g class="tstar">${[420, 760, 1150, 1600, 2150].map(r => `<path d="${[0, 45].map(o => Array.from({ length: 4 }, (_, i) => { const a = (o + i * 90) * Math.PI / 180; return (i ? 'L' : 'M') + (r * Math.cos(a)).toFixed(0) + ' ' + (r * Math.sin(a)).toFixed(0); }).join('') + 'Z').join('')}"/>`).join('')}</g><path class="tpath"/></svg>
  <div class="tlamp">${lamp(1)}</div><div class="thead"><h1>منصة تزكية</h1><p>من خاطرة عابرة إلى نفس مطمئنة</p></div>
  ${STOPS.map((s, i) => `<section class="tf" data-k="${i + 1}"><div class="tart">${s[4]()}</div><div class="ttx"><h2>${s[1]}</h2><p>${s[2]}</p><p class="tip"><b>كيف تستفيد؟</b> ${s[3]}</p></div></section>`).join('')}<div class="tend">${END}</div></div></div>
  <div class="tintro"><h2>${auto && me ? `أهلًا ${esc((A.S.name || '').split(' ')[0])}، هذه جولة قصيرة` : 'جولة قصيرة في المنصة'}</h2><p>سبع محطات في دقيقة ونصف، تعرف بعدها من أين تبدأ وكيف تستفيد.</p><div class="row"><button class="btn lit big" data-t="start">شاهد الجولة</button>${voice() ? '<button class="btn line big" data-t="startv">شاهدها مع الصوت</button>' : ''}</div></div>
  <div class="tbar"><button class="btn text" data-t="close">تخطَّ الجولة</button><div class="tdots" role="group" aria-label="محطات الجولة">${['البداية', ...STOPS.map(s => s[0]), 'الختام'].map((t, i) => `<button data-t="dot" data-k="${i}" aria-label="${t}" title="${t}"></button>`).join('')}</div><div class="tctl"><button class="btn line" data-t="prev">السابق</button><button class="btn line" data-t="play">شغّل</button><button class="btn lit" data-t="next">التالي</button></div></div><p id="tsay" class="vh" aria-live="polite"></p>`;
  document.body.append(box); world = $('.tworld', box); document.documentElement.classList.add('touring'); box.showModal(); layout(); put(view(0)); bar();
  const act = { start() { play = true; show(1); }, startv() { sound = true; play = true; show(1); }, close: () => close(), prev() { play = false; show(at - 1); }, next() { play = false; show(at + 1); }, dot(b) { play = false; show(+b.dataset.k); }, play() { if (play) return pause(); play = true; at > STOPS.length ? show(1) : at ? (bar(), wait(at)) : show(1); }, go: () => close(A.S.wird?.at || !me ? A.nextPart()?.h || 'path' : 'wird') };
  box.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) return act[b.dataset.t](b); const f = at === 0 && e.target.closest('.tf'); if (f) { play = false; show(+f.dataset.k); } });
  box.addEventListener('cancel', e => { e.preventDefault(); close(); });
  box.addEventListener('keydown', e => { const k = { ArrowLeft: 'next', ArrowRight: 'prev' }[e.key]; if (k) { e.preventDefault(); act[k](); } if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); act.play(); } });
  let sx = null; box.addEventListener('pointerdown', e => { sx = e.target.closest('.tbar,.tintro,button') ? null : e.clientX; }); box.addEventListener('pointerup', e => { if (sx === null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 60) act[d > 0 ? 'next' : 'prev'](); });
  addEventListener('resize', fix); document.addEventListener('visibilitychange', away); $('[data-t=start]', box).focus({ preventScroll: true });
}
