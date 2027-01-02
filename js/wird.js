/* وردي: بنود تُفتح على مراحل، وعدّاد يومي وسنوي، وتذكير، وخطة تقويم أسبوعية. لا يراها المدرّب */
(() => {
const { $, $$, esc, P, ACT, FORM, page, toast, sure, save, render, dkey, dl, lamp, block } = APP;
const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const FARD = ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'];
// البنود: bin = تم أو لم يتم، وغيرها يُعدّ. min أقل هدف، وmax أعلى ما يُسجَّل في اليوم
const I = {
  f: { t: 'الفرائض', d: 'اضغط كل صلاة صلّيتها في وقتها.', u: 'sl', goal: 5, max: 5, tip: 'أقوم عند الأذان، وأترك ما في يدي.' },
  sb: { t: 'أذكار الصباح', d: 'بعد الفجر، قبل أن يبدأ يومك.', u: 'dy', bin: 1, tip: 'أقرؤها في مكان صلاتي بعد الفجر.' },
  ms: { t: 'أذكار المساء', d: 'بعد العصر أو قبل أن يزدحم المساء.', u: 'dy', bin: 1, tip: 'أقرؤها قبل المغرب وهاتفي بعيد.' },
  q: { t: 'ورد القرآن', d: 'القليل الدائم خير من كثير ينقطع.', u: 'pg', goal: 2, min: 1, step: 1, max: 100, tip: 'أقرأ وردي بعد صلاة ثابتة كل يوم.' },
  sn: { t: 'السنن الرواتب', d: 'ابدأ بركعتي الفجر، ثم زد حتى تبلغ اثنتي عشرة ركعة.', u: 'rk', goal: 2, min: 2, step: 2, max: 12, tip: 'أثبّت ركعتي الفجر أولًا، ثم أزيد غيرهما.' },
  qm: { t: 'قيام الليل', d: 'ركعتان بعد العشاء أو قبل الفجر، ثم الوتر.', u: 'rk', goal: 2, min: 1, step: 1, max: 30, tip: 'أصلي ركعتين قبل أن أنام، وأختم بالوتر.' },
  td: { t: 'التدبر', d: 'قف عند آية واحدة: ماذا تطلب منك اليوم؟', u: 'dy', bin: 1, tip: 'أقف عند آية واحدة من وردي وأكتب ما فهمته.' }
}, KS = Object.keys(I), PRAY = ['f', 'sn', 'qm'];
const ST = [['الأساس', ['f', 'sb', 'ms'], 'الفرائض في وقتها، وأذكار الصباح والمساء.'], ['ورد القرآن', ['q'], 'تضيف صفحات قليلة ثابتة كل يوم.'], ['السنن', ['sn'], 'تضيف السنن الرواتب، ركعتين ثم تزيد.'], ['القيام والتدبر', ['qm', 'td'], 'تضيف قيام الليل، ووقفة مع آية كل يوم.']];
const STAY = 14, PASS = 75, WHY = {
  forget: ['نسيت', 'اربطه بشيء ثابت في يومك، وشغّل تذكيره من «المراحل والتذكير».'], busy: ['انشغلت', 'قدّمه إلى أول وقته، قبل أن يبدأ الزحام.'],
  heavy: ['ثقل عليّ', 'ابدأ بقدر تداوم عليه. إن كان للبند عدد خفّفنا هدفه إلى النصف، ثم تزيده.'], sleep: ['غلبني النوم', 'نم أبكر بنصف ساعة، وضع المنبّه بعيدًا عن السرير.'], heart: ['لم أحضر قلبي', 'تمهّل في جزء صغير منه، وافهم معنى ما تقول.'] };
const U = { pg: ['صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة'], rk: ['ركعة واحدة', 'ركعتان', 'ركعات', 'ركعة'], sl: ['صلاة واحدة', 'صلاتان', 'صلوات', 'صلاة'], dy: ['يوم واحد', 'يومان', 'أيام', 'يومًا'] };
const un = (n, u) => { const [a, b, c, d] = U[u], r = n % 100; return n === 1 ? a : n === 2 ? b : `${n} ${r >= 3 && r <= 10 ? c : r > 10 ? d : d.replace('يومًا', 'يوم')}`; };

/* ---------- الأيام والحساب ---------- */
const at = s => new Date(s + 'T12:00:00'), add = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return dkey(d); }, now = () => dkey(new Date()), diff = (a, b) => Math.round((at(b) - at(a)) / 864e5), DAY = /^\d{4}-\d\d-\d\d$/;
const W = () => { const w = APP.S.wird; if (!w || typeof w !== 'object' || !DAY.test(w.at)) return null; for (const k of ['on', 'g', 'd', 't']) if (!w[k] || typeof w[k] !== 'object') w[k] = {}; if (!Array.isArray(w.old)) w.old = []; w.st = Math.min(4, Math.max(1, +w.st || 1)); return w; };
const rec = s => W().d[s] || {}, put = s => W().d[s] ||= {};
const on = () => KS.filter(k => DAY.test(W().on[k]));
const bits = m => { let n = 0; for (let i = 0; i < 5; i++) n += (+m >> i) & 1; return n; };
const num = (k, r) => r[k] === undefined ? 0 : k === 'f' ? bits(r.f) : Math.max(0, Math.min(I[k].max || 1, +r[k] || 0));
const goal = (k, s) => { if (I[k].bin) return 1; if (k === 'f') return 5; let g = I[k].goal; for (const [d, n] of Array.isArray(W().g[k]) ? W().g[k] : []) if (d <= s) g = +n || g; return Math.min(I[k].max, Math.max(I[k].min, g)); };
// في يوم العذر لا تُحسب الصلوات، ولا يُحسب القرآن إلا إن سُجّل
const due = (k, s) => { const r = rec(s), a = W().on[k]; return DAY.test(a) && a <= s && !(r.x && (PRAY.includes(k) || (k === 'q' && !num('q', r)))); };
const part = (k, s) => due(k, s) ? Math.min(1, num(k, rec(s)) / goal(k, s)) : null;
const mean = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : null;
const score = s => mean(on().map(k => part(k, s)).filter(x => x !== null));
// اليوم الحالي لا يُنقص المعدل قبل أن يُسجَّل
const rate = (n, k, end = now()) => { const L = []; for (let i = n - 1; i >= 0; i--) { const s = add(end, -i); if (s < W().at) continue; if (s === now() && (k ? rec(s)[k] === undefined : !W().d[s])) continue; const v = k ? part(k, s) : score(s); if (v !== null) L.push(v); } return L.length ? Math.round(mean(L) * 100) : null; };
const streaks = () => { let c = 0, best = 0; const t = now(); for (let s = W().at; s <= t; s = add(s, 1)) { const v = score(s); if (v === null) continue; if (v >= .7) best = Math.max(best, ++c); else if (s !== t) c = 0; } return [c, best]; };
const stat = (k, s) => { const r = rec(s); if (!due(k, s)) return ['', 'معفوّ اليوم']; if (r[k] === undefined) return ['', 'لم يُسجَّل']; const v = part(k, s); return v >= 1 ? ['ok', 'تم'] : v > 0 ? ['sent', 'تم بعضه'] : ['redo', 'لم يتم']; };
const long = s => `${WD[at(s).getDay()]} ${at(s).getDate()} ${MON[at(s).getMonth()]}`;
const left = () => STAY - diff(W().up || W().at, now()), ready = () => W().st < 4 && left() <= 0 && (rate(STAY) ?? 0) >= PASS;

/* ---------- صفحة اليوم ---------- */
let off = 0, tab = '';
const sel = () => add(now(), off);
const TABS = [['', 'اليوم'], ['year', 'عدّادي'], ['plan', 'خطة التقويم'], ['set', 'المراحل والتذكير']];
const tabs = k => `<nav class="wtabs" aria-label="أقسام وردي">${TABS.map(([v, t]) => `<a href="#wird${v ? '/' + v : ''}"${v === k ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
const item = k => {
  const s = sel(), x = I[k], r = rec(s), [c, t] = stat(k, s), v = num(k, r), g = goal(k, s), B = (a, l, p, z = '') => `<button type="button" class="tg${z}" data-act="${a}" data-k="${k}" aria-pressed="${p}">${l}</button>`, no = r[k] !== undefined && v === 0;
  return `<section class="wi" id="w-${k}"><div class="head2"><h3>${x.t}</h3><span class="pill ${c}">${t}</span></div><p class="mut">${x.d}</p>${!due(k, s) ? '' : `<div class="wc${k === 'f' ? ' five' : ''}">${k === 'f' ? FARD.map((n, i) => `<button type="button" class="tg" data-act="wfard" data-i="${i}" aria-pressed="${!!((+r.f || 0) >> i & 1)}">${n}</button>`).join('')
    : x.bin ? B('wyes', 'تم', v === 1)
      : `<span class="stp"><button type="button" data-act="wnum" data-k="${k}" data-d="-${x.step}" aria-label="أنقص من ${x.t}"${v ? '' : ' disabled'}>−</button><output>${v}</output><button type="button" data-act="wnum" data-k="${k}" data-d="${x.step}" aria-label="زد في ${x.t}"${v >= x.max ? ' disabled' : ''}>+</button></span>${B('wyes', `تم الهدف: ${un(g, x.u)}`, v >= g)}`}${B('wno', 'لم يتم', no, ' no')}</div>`}${k === 'td' && v ? `<label class="f">ما الذي فهمته؟ <small class="mut">اختياري، ولا يراه غيرك</small><textarea class="short" id="wnote" maxlength="200" data-s="${s}">${esc(r.nt || '')}</textarea></label>` : ''}</section>`;
};
const week = () => { const L = Array.from({ length: 7 }, (_, i) => add(now(), i - 6)); return `<div class="wk7" role="img" aria-label="${L.filter(s => s >= W().at).map(s => `${WD[at(s).getDay()]}: ${W().d[s] ? Math.round((score(s) || 0) * 100) + '%' : 'لم يُسجَّل'}`).join('، ')}">${L.map(s => { const v = s < W().at || !W().d[s] ? 0 : score(s) || 0; return `<span class="${s === sel() ? 'at' : ''}"><i><b style="height:${Math.round(v * 100)}%"></b></i>${'حنثرخجس'[at(s).getDay()]}</span>`; }).join('')}</div>`; };
const light = () => { const s = sel(), v = score(s), n = on().filter(k => part(k, s) !== null), d = n.filter(k => part(k, s) >= 1).length; return `<div class="wlamp" id="wlamp">${lamp(v === null ? .05 : Math.max(.05, v))}<div><b>${Math.round((v || 0) * 100)}%</b><p>${!n.length ? 'يوم عذر. لا شيء يُحسب عليك.' : d === n.length ? 'أتممت ورد هذا اليوم. تقبّل الله منك.' : `أتممت ${d} من ${n.length}. كل بند يزيد ضوء مشكاتك.`}</p></div></div>`; };
const side = () => {
  const [c, b] = streaks(), p = W().plan, r = rate(7);
  return `<div class="stack" id="wside">${ready() ? `<section class="panel stack wup"><h2>حان وقت المرحلة التالية</h2><p>ثبتّ على «${ST[W().st - 1][0]}» أسبوعين بالتزام ${rate(STAY)}%. ${ST[W().st][2]}</p><div class="row"><button class="btn lit" data-act="wstage">افتح «${ST[W().st][0]}»</button></div></section>` : ''}
  ${p ? `<section class="panel stack"><h2>خطوتك هذا الأسبوع</h2><p class="pre">${esc(p.step)}</p>${planDay(p)}<a href="#wird/plan">افتح الخطة</a></section>` : ''}
  <section class="panel stack"><h2>آخر سبعة أيام</h2>${week()}<p>${r === null ? 'سجّل يومك الأول، ويظهر التزامك هنا.' : `التزامك <b>${r}%</b>${c > 1 ? `، وسلسلتك الآن ${un(c, 'dy')}` : ''}.`}${b > c && b > 2 ? ` أطول سلسلة لك ${un(b, 'dy')}.` : ''}</p>${!p && r !== null && r < 70 && diff(W().at, now()) > 5 ? '<a class="btn line" href="#wird/plan">ضع خطة تقويم</a>' : ''}</section></div>`;
};
const today = () => {
  const s = sel(), r = rec(s);
  return `<div class="split wide wday"><div class="stack"><div class="wkbar"><button class="btn line" data-act="wday" data-d="-1"${off <= -7 || s <= W().at ? ' disabled' : ''}>اليوم السابق</button><b>${off === 0 ? 'اليوم' : off === -1 ? 'أمس' : long(s)}</b><button class="btn line" data-act="wday" data-d="1"${off >= 0 ? ' disabled' : ''}>اليوم التالي</button></div>
  ${light()}<div class="wis" id="wis">${on().filter(k => W().on[k] <= s).map(item).join('')}</div>
  <label class="opt"><input type="checkbox" id="wexc"${r.x ? ' checked' : ''}><span>عندي عذر شرعي هذا اليوم<br><small class="mut">لا تُحسب عليك الصلاة ولا القيام ولا السنن، ولا ينقص معدلك.</small></span></label></div>${side()}</div>`;
};
const START = () => `<div class="split wide"><form class="stack" data-form="wstart"><h2>من أين تبدأ؟</h2><p>ابدأ بالقليل واثبت عليه أسبوعين، ثم تُفتح لك المرحلة التالية. اختر ما أنت ثابت عليه فعلًا.</p><div class="sts">${ST.map(([t, , d], i) => `<label class="opt"><input type="radio" name="st" value="${i + 1}"${i ? '' : ' checked'}><span><b>${i + 1}. ${t}</b><br><small class="mut">${d}</small></span></label>`).join('')}</div>${APP.signedIn?.() ? `<label class="opt"><input type="checkbox" name="sync" checked><span>احفظ وردي في حسابي<br><small class="mut">ليبقى عدّادك إلى نهاية العام ولو غيّرت جهازك. لا يراه مدرّبك.</small></span></label>` : '<p class="note">يُحفظ وردك في هذا الجهاز وحده. <a href="#account">ادخل إلى حسابك</a> ليبقى معك إلى نهاية العام.</p>'}<div class="row"><button class="btn big">ابدأ وردي</button></div></form>
  <div class="stack">${block(['h', 'أحب الأعمال إلى الله أدومها وإن قل', 'متفق عليه'])}<section class="panel stack"><h2>كيف يعمل؟</h2><ul class="vows"><li>تسجّل كل بند: تم أو لم يتم.</li><li>ترى عدّادك اليومي، ومجموعك حتى نهاية العام.</li><li>يصلك تذكير في الوقت الذي تختاره.</li><li>إن تعثّرت في بند وضعت له خطة أسبوع.</li></ul></section></div></div>`;

/* ---------- العدّاد السنوي ---------- */
const sumOf = k => {
  const t = now(), y = t.slice(0, 4), end = y + '-12-31', s0 = [W().on[k], y + '-01-01'].sort()[1], r = { n: 0, aim: 0, by: 0, days: 0, end };
  for (const [s, v] of Object.entries(W().d)) if (s.startsWith(y) && DAY.test(s) && s <= t) { const n = num(k, v); r.n += n; if (n) r.days++; }
  for (let s = s0; s <= end; s = add(s, 1)) { const r0 = rec(s); if (s <= t && r0.x && PRAY.concat('q').includes(k)) continue; const g = goal(k, s); r.aim += g; if (s < t) r.by += g; }
  r.len = Math.max(1, diff(s0, t) + 1); r.left = diff(t, end); r.proj = Math.round(r.n + r.n / r.len * r.left); return r;
};
const year = () => {
  const y = now().slice(0, 4), [c, b] = streaks(), n = Object.keys(W().d).filter(s => s.startsWith(y)).length, m = rate(30);
  return `<div class="stack"><div class="nums"><div><b>${n}</b>أيام سجّلتها</div><div><b>${m === null ? 0 : m}%</b>التزام آخر 30 يومًا</div><div><b>${c}</b>أيام متتابعة الآن</div><div><b>${b}</b>أطول سلسلة</div></div>
  <h2>مجموعك حتى نهاية ${y}</h2><ul class="wsum">${on().map(k => { const r = sumOf(k), p = r.aim ? Math.min(100, r.n / r.aim * 100) : 0, q = r.aim ? Math.min(100, r.by / r.aim * 100) : 0, wk = rate(7, k);
    return `<li class="panel"><div class="head2"><h3>${I[k].t}</h3><span class="mut">${wk === null ? 'لم يُسجَّل بعد' : `هذا الأسبوع ${wk}%`}</span></div><p class="wn"><b>${r.n}</b> من ${un(r.aim, I[k].u)}</p><div class="bar need" style="--q:${q.toFixed(1)}%"><i style="width:${p.toFixed(1)}%"></i></div><p class="mut">${k === 'q' ? `${r.n >= 604 ? `ختمت ${Math.floor(r.n / 604) === 1 ? 'ختمة' : Math.floor(r.n / 604) === 2 ? 'ختمتين' : Math.floor(r.n / 604) + ' ختمات'}، و` : ''}بقي ${un(604 - r.n % 604, 'pg')} على ${r.n >= 604 ? 'الختمة التالية' : 'أول ختمة'}. ` : ''}${r.len >= 7 && r.n ? `المتوقّع بنهاية العام على هذا المعدل: ${un(r.proj, I[k].u)}.` : 'يظهر توقّع نهاية العام بعد أسبوع من التسجيل.'}</p></li>`; }).join('')}</ul><p class="mut">العلامة على كل شريط هي الموضع المطلوب حتى اليوم.</p>
  <section class="panel stack"><h2>عامك يومًا بيوم</h2><p class="mut">كلما أتممت من وردك زاد ضوء المربع.</p><div class="wyr" role="img" aria-label="سجّلت ${n} من أيام ${y}">${MON.map((x, i) => { const len = new Date(+y, i + 1, 0).getDate(), pad = (new Date(+y, i, 1).getDay() + 1) % 7; return `<div><b>${x}</b><span>${'<i class="e"></i>'.repeat(pad)}${Array.from({ length: len }, (_, d) => { const s = `${y}-${String(i + 1).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`, v = W().d[s]; return `<i class="${s === now() ? 'td' : ''}${v?.x ? ' x' : ''}" style="--c:${v ? Math.max(.12, score(s) ?? .12).toFixed(2) : 0}"></i>`; }).join('')}</span></div>`; }).join('')}</div></section></div>`;
};

/* ---------- خطة التقويم ---------- */
const planDay = p => { const v = p.ok?.[now()]; return `<div class="wc"><button type="button" class="tg" data-act="wpl" data-v="1" aria-pressed="${v === 1}">طبّقتها اليوم</button><button type="button" class="tg no" data-act="wpl" data-v="0" aria-pressed="${v === 0}">لم أطبّقها</button></div>`; };
const plan = () => {
  const p = W().plan, L = on().map(k => [k, rate(7, k)]), known = L.filter(x => x[1] !== null), low = [...known].sort((a, b) => a[1] - b[1])[0];
  const old = W().old.length ? `<section class="panel stack"><h2>ما عملت عليه من قبل</h2><ul class="plan">${W().old.slice(-8).reverse().map(x => `<li><b>${esc(I[x.k]?.t || '')}</b><span>${esc(x.step)}</span><span class="pill ${x.b >= x.a ? 'ok' : ''}">${+x.a}% ثم ${+x.b}%</span></li>`).join('')}</ul></section>` : '';
  const ev = `<section class="panel stack"><h2>تقييم أسبوعك</h2>${known.length ? `<ul class="wev">${L.map(([k, v]) => `<li><span>${I[k].t}</span><div class="bar"><i style="width:${v ?? 0}%"></i></div><b>${v === null ? 'بلا تسجيل' : v + '%'}</b></li>`).join('')}</ul><p>${low[1] >= 90 ? 'أسبوع ثابت بحمد الله. حافظ على هذا القدر، أو زد هدفًا واحدًا قليلًا.' : `أكثر ما يحتاج عنايتك الآن: <b>${I[low[0]].t}</b>.`}</p>` : '<p>سجّل وردك أيامًا قليلة، ثم يظهر التقييم هنا.</p>'}</section>`;
  if (p && I[p.k]) {
    const n = diff(p.from, now()), did = Object.values(p.ok || {}).filter(x => x === 1).length, r = rate(7, p.k);
    return `<div class="split wide"><div class="stack"><section class="panel stack"><h2>خطتك: ${I[p.k].t}</h2><p class="pre wstep">${esc(p.step)}</p><p class="mut">${WHY[p.why] ? `السبب: ${WHY[p.why][0]}. ${WHY[p.why][1]}` : ''}</p>${n < 7 ? `<p>اليوم ${n + 1} من 7، وأيام التطبيق: ${did}.</p>${planDay(p)}` : `<div class="nums two2"><div><b>${+p.a}%</b>قبل الخطة</div><div><b>${r ?? 0}%</b>هذا الأسبوع</div></div><p>${(r ?? 0) > p.a ? 'تحسّنت. ثبّت هذه الخطوة في يومك، ثم انتقل إلى بند آخر.' : 'لم يتغيّر الحال كثيرًا، وهذا يحدث. صغّر الخطوة أو غيّر وقتها، وأعد أسبوعًا.'}</p><div class="row"><button class="btn" data-act="wpend">ثبّتها وضع خطة جديدة</button><button class="btn line" data-act="wpagain">أعد أسبوعًا آخر</button></div>`}${n < 7 ? '<div class="row"><button class="btn text" data-act="wpdrop">ألغِ الخطة</button></div>' : ''}</section></div><div class="stack">${ev}${old}</div></div>`;
  }
  const k0 = low?.[0] || on()[0];
  return `<div class="split wide"><form class="panel stack" data-form="wplan"><h2>خطة أسبوع لبند واحد</h2><p class="mut">لا تُصلح كل شيء مرة واحدة. اختر بندًا، واعرف سببه، والتزم بخطوة صغيرة سبعة أيام.</p><label class="f">البند<select name="k" id="wpk">${on().map(k => `<option value="${k}"${k === k0 ? ' selected' : ''}>${I[k].t}</option>`).join('')}</select></label>
  <fieldset class="roles"><legend><b>ما الذي يمنعك غالبًا؟</b></legend>${Object.entries(WHY).map(([v, [t, d]], i) => `<label class="opt"><input type="radio" name="why" value="${v}"${i ? '' : ' checked'}><span>${t}<br><small class="mut">${d}</small></span></label>`).join('')}</fieldset>
  <label class="f">خطوتي الصغيرة<textarea class="short" name="step" id="wpstep" maxlength="160" required>${esc(I[k0].tip)}</textarea></label><div class="row"><button class="btn">ابدأ الأسبوع</button></div></form><div class="stack">${ev}${old}</div></div>`;
};

/* ---------- المراحل والتذكير ---------- */
const SLOT = [['m', 'أذكار الصباح', '06:30', 'sb'], ['q', 'ورد القرآن', '16:30', 'q'], ['e', 'أذكار المساء', '17:30', 'ms'], ['r', 'سجّل وردك قبل النوم', '21:30', ''], ['n', 'قيام الليل', '04:30', 'qm']];
const TXT = { m: 'حان وقت أذكار الصباح.', q: 'وردك من القرآن ينتظرك.', e: 'حان وقت أذكار المساء.', r: 'سجّل وردك اليوم قبل أن تنام.', n: 'حان وقت قيام الليل.' };
const slots = () => SLOT.filter(x => !x[3] || W().on[x[3]]), timeOf = x => W().t[x[0]] === undefined ? x[2] : W().t[x[0]], live = () => slots().map(x => ({ k: x[0], t: timeOf(x) })).filter(x => /^\d\d:\d\d$/.test(x.t));
const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, PK = 'tazkiya:push', isOn = () => localStorage.getItem(PK) === '1' && can() && Notification.permission === 'granted';
const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const pushBox = () => `<div id="wpush" class="stack">${isOn() ? '<p><span class="pill ok">الإشعارات مفعّلة على هذا الجهاز</span></p><div class="row"><button class="btn line" data-act="wpoff">أوقفها هنا</button></div>'
  : !can() ? `<p class="mut">${isIos ? 'على الآيفون: أضف المنصة إلى الشاشة الرئيسية وافتحها منها، ثم عد إلى هنا لتفعيل الإشعارات. أو استعمل التقويم.' : 'هذا المتصفح لا يدعم الإشعارات. استعمل التقويم.'}</p>`
    : !APP.signedIn?.() ? '<p class="mut">الإشعارات تحتاج إلى حساب. <a href="#account">ادخل إلى حسابك</a>، أو استعمل التقويم.</p>'
      : Notification.permission === 'denied' ? '<p class="mut">الإشعارات ممنوعة من إعدادات المتصفح. اسمح بها لهذا الموقع ثم عد، أو استعمل التقويم.</p>' : '<p class="mut">يصلك الإشعار في وقته ولو كانت المنصة مغلقة.</p><div class="row"><button class="btn" data-act="wpon">فعّل الإشعارات</button></div>'}</div>`;
const set = () => `<div class="split"><div class="stack"><h2>المراحل</h2><ol class="wst">${ST.map(([t, ks, d], i) => { const n = i + 1, s = W().st; return `<li class="${n < s ? 'ok' : n === s ? 'now' : ''}"><span class="wn0" aria-hidden="true">${n < s ? '✓' : n}</span><div><b>${t}</b><p class="mut">${d}</p>${n === s && s < 4 ? `<p>${ready() ? 'أنت مستعد للمرحلة التالية.' : left() > 0 ? `الباقي على المرحلة التالية: ${un(left(), 'dy')}، بالتزام ${PASS}% على الأقل.` : `التزامك في آخر أسبوعين ${rate(STAY) ?? 0}%. تُفتح التالية عند ${PASS}%.`}</p>` : ''}${n === s + 1 ? `<button class="btn ${ready() ? '' : 'line'}" data-act="wstage">${ready() ? 'افتحها الآن' : 'افتحها مبكرًا'}</button>` : ''}</div></li>`; }).join('')}</ol>
  ${on().some(k => I[k].step) ? `<section class="panel stack"><h2>هدف كل يوم</h2>${on().filter(k => I[k].step).map(k => `<div class="wg"><span>${I[k].t}</span><span class="stp"><button type="button" data-act="wgoal" data-k="${k}" data-d="-${I[k].step}" aria-label="أنقص هدف ${I[k].t}"${goal(k, now()) <= I[k].min ? ' disabled' : ''}>−</button><output>${un(goal(k, now()), I[k].u)}</output><button type="button" data-act="wgoal" data-k="${k}" data-d="${I[k].step}" aria-label="زد هدف ${I[k].t}"${goal(k, now()) >= I[k].max ? ' disabled' : ''}>+</button></span></div>`).join('')}<p class="mut">الهدف الجديد يبدأ من اليوم، ولا يغيّر ما مضى.</p></section>` : ''}</div>
  <div class="stack"><h2>التذكير</h2><section class="panel stack"><div class="wts">${slots().map(x => { const t = timeOf(x); return `<div><label class="opt"><input type="checkbox" data-slot="${x[0]}"${t ? ' checked' : ''}><span>${x[1]}</span></label><input type="time" aria-label="وقت ${x[1]}" data-time="${x[0]}" value="${esc(t || x[2])}"${t ? '' : ' disabled'}></div>`; }).join('')}</div>${pushBox()}<div class="row"><button class="btn line" data-act="wics">أضفها إلى تقويم هاتفي</button></div><p class="mut">لمواعيد الصلوات الخمس استعمل تطبيق الأذان في هاتفك، فمواقيتها تختلف كل يوم.</p></section>
  <section class="panel stack"><h2>الحفظ</h2>${APP.signedIn?.() ? `<label class="opt"><input type="checkbox" id="wsync"${APP.S.wsync ? ' checked' : ''}><span>احفظ وردي في حسابي<br><small class="mut">مغلق: يبقى في هذا الجهاز وحده. في الحالتين لا يراه مدرّبك.</small></span></label>` : '<p>يُحفظ في هذا الجهاز وحده. <a href="#account">ادخل إلى حسابك</a> ليبقى معك.</p>'}<div class="row"><button class="btn danger" data-act="wreset">ابدأ من جديد</button></div></section></div></div>`;

P.wird = id => {
  tab = ['year', 'plan', 'set'].includes(id) ? id : ''; if (!W()) return ['وردي', page('وردي اليومي', 'الفرائض والأذكار والقرآن والسنن والقيام والتدبر، خطوة بعد خطوة.', START())];
  const s = sel(); if (s < W().at) off = Math.min(0, diff(now(), W().at));
  return ['وردي', page('وردي اليومي', tab ? `المرحلة ${W().st}: ${ST[W().st - 1][0]}.` : `${long(sel())}. المرحلة ${W().st}: ${ST[W().st - 1][0]}.`, `<div class="wird">${tabs(tab)}${tab === 'year' ? year() : tab === 'plan' ? plan() : tab === 'set' ? set() : today()}</div>`)];
};

/* ---------- الأفعال ---------- */
const again = b => { const q = Object.entries(b.dataset).map(([k, v]) => `[data-${k}="${v}"]`).join(''); return () => { const x = $(q); (x && !x.disabled ? x : $('#main button:not(:disabled)'))?.focus({ preventScroll: true }); }; };
const paint = (k, b) => { const f = again(b); $('#w-' + k).outerHTML = item(k); $('#wlamp').outerHTML = light(); $('#wside').outerHTML = side(); f(); };
const mark = (k, v, b) => { const s = sel(), before = score(s), r = put(s); if (v === undefined) delete r[k]; else r[k] = v; if (!Object.keys(r).length) delete W().d[s]; save(); paint(k, b); if (score(s) === 1 && before !== 1) toast('أتممت ورد هذا اليوم. تقبّل الله منك'); };
const setGoal = (k, n) => { const L = (Array.isArray(W().g[k]) ? W().g[k] : []).filter(x => x[0] !== now()); if (!L.length && now() > W().on[k]) L.push([W().on[k], I[k].goal]); L.push([now(), Math.min(I[k].max, Math.max(I[k].min, n))]); W().g[k] = L; };
const redraw = b => { const f = b && again(b); save(); render(true); f?.(); };
Object.assign(ACT, {
  wday(b) { off = Math.max(-7, Math.min(0, off + +b.dataset.d)); const f = again(b); render(true); f(); },
  wfard(b) { mark('f', (+rec(sel()).f || 0) ^ (1 << +b.dataset.i), b); },
  wyes(b) { const k = b.dataset.k, g = goal(k, sel()); mark(k, b.getAttribute('aria-pressed') === 'true' ? undefined : Math.max(g, num(k, rec(sel()))), b); },
  wno(b) { const k = b.dataset.k; mark(k, b.getAttribute('aria-pressed') === 'true' ? undefined : 0, b); },
  wnum(b) { const k = b.dataset.k; mark(k, Math.max(0, Math.min(I[k].max, num(k, rec(sel())) + +b.dataset.d)), b); },
  async wstage(b) {
    const w = W(), n = w.st + 1; if (n > 4) return; if (!ready() && !(await sure(`الأفضل أن تثبت أسبوعين على «${ST[w.st - 1][0]}» أولًا. هل تفتح «${ST[n - 1][0]}» الآن؟`, 'افتحها'))) return;
    w.st = n; w.up = now(); for (const k of ST[n - 1][1]) w.on[k] ||= now(); save(); pushSave(); render(true); toast(`فُتحت مرحلة «${ST[n - 1][0]}»`);
  },
  wgoal(b) { const k = b.dataset.k; setGoal(k, goal(k, now()) + +b.dataset.d); redraw(b); },
  wpl(b) { const p = W().plan; if (!p) return; p.ok = { ...p.ok, [now()]: +b.dataset.v }; redraw(b); },
  wpend() { const w = W(), p = w.plan; w.old = [...w.old, { k: p.k, step: p.step, a: p.a, b: rate(7, p.k) ?? 0, to: now() }].slice(-30); w.plan = null; redraw(); toast('حُفظت في سجل خططك'); },
  wpagain() { const p = W().plan; p.a = rate(7, p.k) ?? 0; p.from = now(); p.ok = {}; redraw(); },
  async wpdrop() { if (await sure('هل تلغي خطة هذا الأسبوع؟', 'ألغِها')) { W().plan = null; redraw(); } },
  async wreset() { if (!(await sure('يُمسح كل ما سجّلته في وردك من هذا الجهاز ومن حسابك، ولا يمكن التراجع. هل تتابع؟', 'امسح وابدأ'))) return; await APP.pushOff(); APP.S.wird = { gone: Date.now() }; off = 0; save(); APP.go('wird'); },
  wics() {
    const L = live(); if (!L.length) return toast('اختر وقتًا واحدًا على الأقل'); const d = new Date(), p = x => String(x).padStart(2, '0'), ymd = now().replace(/-/g, ''), end = now().slice(0, 4) + '1231T235959', z = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const ev = L.map(x => { const [h, m] = x.t.split(':'), day = +h * 60 + +m <= d.getHours() * 60 + d.getMinutes() ? add(now(), 1).replace(/-/g, '') : ymd; return ['BEGIN:VEVENT', `UID:${APP.S.id}-wird-${x.k}@tazkiya`, `DTSTAMP:${z}`, `DTSTART:${day}T${h}${m}00`, 'DURATION:PT10M', `RRULE:FREQ=DAILY;UNTIL=${end}`, `SUMMARY:${TXT[x.k]}`, 'URL:https://m08ij.github.io/tazkiya/#wird', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${TXT[x.k]}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']; }).flat();
    const u = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//tazkiya//AR', ...ev, 'END:VCALENDAR', ''].join('\r\n')], { type: 'text/calendar;charset=utf-8' })); dl(u, 'tazkiya-wird.ics'); setTimeout(() => URL.revokeObjectURL(u), 5000); toast('افتح الملف وأكمل الإضافة من التقويم');
  },
  async wpon(b) { b.disabled = true; try { if (await Notification.requestPermission() !== 'granted') toast('لم تسمح بالإشعارات. يمكنك استعمال التقويم'); else { await pushSave(true); toast('فُعّلت الإشعارات على هذا الجهاز'); } } catch (e) { console.warn(e); localStorage.removeItem(PK); toast('تعذّر تفعيل الإشعارات هنا. استعمل التقويم'); } const x = $('#wpush'); if (x) x.outerHTML = pushBox(); },
  async wpoff() { await APP.pushOff(); const x = $('#wpush'); if (x) x.outerHTML = pushBox(); toast('توقّفت الإشعارات على هذا الجهاز'); }
});
FORM.wstart = d => { const n = +d.get('st') || 1, t = now(); APP.S.wird = { at: t, up: t, st: n, on: Object.fromEntries(ST.slice(0, n).flatMap(x => x[1]).map(k => [k, t])), g: {}, d: {}, t: {}, old: [], plan: null }; if (APP.signedIn?.()) APP.S.wsync = !!d.get('sync'); off = 0; save(); render(); toast('بدأت. سجّل ما أتممته اليوم'); };
FORM.wplan = d => { const k = d.get('k'), why = d.get('why'), step = String(d.get('step') || '').trim().slice(0, 160); if (!I[k] || !step) return; W().plan = { k, why, step, a: rate(7, k) ?? 0, from: now(), ok: {} }; if (why === 'heavy' && I[k].step) setGoal(k, Math.ceil(goal(k, now()) / 2 / I[k].step) * I[k].step); save(); render(); toast('بدأ أسبوعك. خطوة واحدة كل يوم'); };
document.addEventListener('change', e => {
  const x = e.target, w = W(); if (!w) return;
  if (x.id === 'wexc') { const r = put(sel()); if (x.checked) r.x = 1; else delete r.x; if (!Object.keys(r).length) delete w.d[sel()]; save(); render(true); $('#wexc')?.focus({ preventScroll: true }); }
  if (x.id === 'wnote') { const r = w.d[x.dataset.s]; if (r) { const v = x.value.trim().slice(0, 200); if (v) r.nt = v; else delete r.nt; save(); } }
  if (x.id === 'wsync') { APP.S.wsync = x.checked; save(); }
  if (x.id === 'wpk') $('#wpstep').value = I[x.value].tip;
  if (x.dataset.slot) { const i = $(`[data-time="${x.dataset.slot}"]`); i.disabled = !x.checked; w.t[x.dataset.slot] = x.checked ? i.value || SLOT.find(s => s[0] === x.dataset.slot)[2] : ''; save(); pushSave(); }
  if (x.dataset.time && x.value) { w.t[x.dataset.time] = x.value; save(); pushSave(); }
});
addEventListener('hashchange', () => { if (!/^#wird/.test(location.hash)) off = 0; });

/* ---------- الإشعارات ---------- */
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function pushSave(fresh) {
  if (!fresh && !isOn()) return;
  const go = async () => {
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(Error('sw')), 9000))]); let s = await reg.pushManager.getSubscription();
    if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes((await APP.call({ action: 'key' }, 'remind')).key) });
    const L = live(); await (await caches.open('push-conf')).put('conf', new Response(JSON.stringify(L))); await APP.rpc('save_push', { p_endpoint: s.endpoint, p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Hebron', p_slots: L });
    localStorage.setItem(PK, '1'); localStorage.setItem(PK + ':at', Date.now());
  };
  if (fresh) return go(); try { await go(); } catch (e) { console.warn(e); toast('لم يُحفظ وقت الإشعار. تحقق من الاتصال وأعد المحاولة'); }
}
APP.pushOff = async () => { if (localStorage.getItem(PK) !== '1') return; localStorage.removeItem(PK); try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) { await APP.rpc('drop_push', { p_endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); } } catch { /* لا اشتراك هنا */ } };
// يُجدَّد عنوان الجهاز مرة كل أسبوع، فقد يغيّره المتصفح
APP.pushTouch = () => { if (W() && isOn() && Date.now() - +localStorage.getItem(PK + ':at') > 6048e5) pushSave(true).catch(() => {}); };

/* ---------- في بقية المنصة ---------- */
APP.wirdToday = () => { if (!W()) return { t: 'ابدأ وردك اليومي', d: 'الفرائض والأذكار أولًا، ثم تزيد خطوة خطوة.', h: 'wird', b: 'ابدأ وردي' }; const s = now(), L = on().filter(k => part(k, s) !== null), n = L.filter(k => part(k, s) >= 1).length; return { t: ready() ? 'مرحلة جديدة في وردك' : 'سجّل وردك اليوم', d: `أتممت ${n} من ${L.length}`, done: L.length > 0 && n === L.length && !ready(), h: 'wird', b: 'افتح وردي' }; };
APP.wirdTile = () => { const x = APP.wirdToday(); return ['wird', 'c2', 'وردي اليومي', 'الفرائض والأذكار والقرآن والسنن والقيام، بعدّاد حتى نهاية العام.', W() ? x.d + ' اليوم' : 'لم تبدأ بعد']; };
APP.wirdMerge = (nw, od) => { const a = nw.wird, b = od.wird; if (!b?.at || (a?.gone && a.gone > Date.parse(b.at))) return a || b; if (!a?.at) return b; return { ...b, ...a, at: a.at < b.at ? a.at : b.at, d: { ...b.d, ...a.d } }; };
APP.wirdAny = () => { const w = W(); return !!w && Object.keys(w.d).length > 0; };
})();
