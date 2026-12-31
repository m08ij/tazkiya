/* الحسابات والمزامنة والدورات. تعمل المنصة كاملة بدون هذا الملف إذا انقطع الاتصال. */
(() => {
'use strict';
const { $, $$, esc, P, ACT, page, toast, save, store, render, go, C, PASS, LN, lid, full, passed, sum, dkey, dl, lamp, FORM } = APP;
// مفتاح عام مخصص للمتصفح. الحماية في صلاحيات قاعدة البيانات.
const URL_ = 'https://pmlrkawjoyyxtibcxprx.supabase.co', PUB = 'sb_publishable_Le7DvBD-t7yeDpn5ahaFEA_vJKrDxCa';
const db = window.supabase?.createClient(URL_, PUB, { auth: { storageKey: 'tazkiya-auth', detectSessionInUrl: false } });
let user = null, ready = false, rev = null, seen = '', state = 'idle', lastSync = 0, leaving = false, shownCode = null;
let mine = { cohorts: [], subs: [], certs: [] };
const SITE = location.origin + location.pathname;

const MSG = {
  invalid_credentials: 'البريد أو كلمة المرور غير صحيحة.', exists: 'هذا البريد مسجّل. ادخل بكلمة مرورك، أو استرجعها برمز الاسترجاع.', email: 'اكتب بريدًا صحيحًا، مثل name@example.com.', name: 'اكتب اسمك.',
  password: 'اختر كلمة مرور من 8 أحرف على الأقل، لا يسهل تخمينها.', weak_password: 'اختر كلمة مرور من 8 أحرف على الأقل، لا يسهل تخمينها.', same_password: 'اختر كلمة مرور غير الحالية.', code: 'البريد أو رمز الاسترجاع غير صحيح.',
  slow: 'محاولات كثيرة. انتظر ساعة ثم حاول مجددًا.', over_request_rate_limit: 'محاولات كثيرة. انتظر دقائق ثم حاول مجددًا.', bad_code: 'لا توجد دورة بهذا الرمز. تأكد منه مع مدرّبك.', own_cohort: 'هذه دورتك أنت، ولا يمكنك الانضمام إليها متدرّبًا.',
  closed: 'أغلق المدرّب التسجيل في هذه الدورة.', full: 'اكتمل عدد هذه الدورة.', too_many_cohorts: 'وصلت إلى الحد الأعلى، وهو 30 دورة. احذف دورة قديمة أولًا.', not_finished: 'لم يكمل المتدرّب الوحدات الثماني بعد.', not_member: 'لم تعد عضوًا في هذه الدورة.', auth: 'انتهت جلستك. ادخل من جديد.'
};
const say = e => MSG[e?.code] || MSG[e?.message] || MSG[e?.error] || (!navigator.onLine || /fetch|network/i.test(e?.message || '') ? 'لا يوجد اتصال بالإنترنت. حاول بعد قليل.' : 'تعذّر إتمام الطلب. حاول مرة أخرى.');
const ask = async q => { const { data, error } = await q; if (error) throw error; return data; };
const account = async body => {
  const t = (await db.auth.getSession()).data.session?.access_token;
  const r = await fetch(URL_ + '/functions/v1/account', { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok || j.error) throw j; return j;
};
const when = t => { const d = Math.floor((Date.now() - new Date(t)) / 864e5); return d <= 0 ? 'اليوم' : d === 1 ? 'أمس' : d === 2 ? 'قبل يومين' : d < 11 ? `قبل ${d} أيام` : d < 60 ? `قبل ${d} يومًا` : new Date(t).toLocaleDateString('ar-u-nu-latn-ca-gregory'); };
const date = t => new Date(t).toLocaleDateString('ar-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' });
const people = n => n === 0 ? 'لا متدرّبين بعد' : n === 1 ? 'متدرّب واحد' : n === 2 ? 'متدرّبان' : n < 11 ? `${n} متدرّبين` : `${n} متدرّبًا`;
const setUp = async (t, msg) => { try { await navigator.clipboard.writeText(t); toast(msg); } catch { prompt('انسخ من هنا:', t); } };

/* ---------- المزامنة ---------- */
const LOCAL = ['theme', 'people', 'uid', 'cert'];
const payload = () => { const o = { ...APP.S }; for (const k of LOCAL) delete o[k]; if (!o.jsync) delete o.weeks; return o; };
const merge = (a, b) => {
  const nw = (a.at || 0) >= (b.at || 0) ? a : b, od = nw === a ? b : a, m = { ...od, ...nw, at: Math.max(a.at || 0, b.at || 0) };
  for (const k of LOCAL) if (a[k] === undefined) delete m[k]; else m[k] = a[k];
  m.id = a.id; m.name = nw.name || od.name || ''; m.done = { ...b.done, ...a.done };
  m.quiz = { ...b.quiz }; for (const [k, v] of Object.entries(a.quiz || {})) if (!((m.quiz[k]?.s ?? -1) >= v.s)) m.quiz[k] = v;
  m.task = { ...od.task }; for (const [k, v] of Object.entries(nw.task || {})) if (v || !m.task[k]) m.task[k] = v;
  for (const k of ['cards', 'weeks']) m[k] = { ...od[k], ...nw[k] };
  m.trips = { ...b.trips }; for (const [k, v] of Object.entries(a.trips || {})) m.trips[k] = [...new Set([...(m.trips[k] || []), ...v])];
  for (const k of ['pre', 'post', 'finished']) m[k] = nw[k] || od[k];
  return m;
};
const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
const summary = () => { const S = APP.S; return { user_id: user.id, lessons: C.reduce((n, u) => n + u.lessons.filter((_, i) => S.done[lid(u, i)]).length, 0), units: C.filter(full).length, tasks: C.filter(u => (S.task[u.id] || '').trim()).length, quiz: Object.fromEntries(C.filter(u => S.quiz[u.id]).map(u => [u.id, S.quiz[u.id].s])), pre: S.pre ? sum(S.pre) : null, post: S.post ? sum(S.post) : null }; };
let busy = null, again = false, timer = 0;
const badge = () => { const a = $('#acct'); if (!a) return; a.textContent = user ? (APP.S.name || 'حسابي').split(' ')[0] : 'دخول'; a.dataset.s = user ? state : ''; const l = $('#syncline'); if (l) l.textContent = syncText(); };
const syncText = () => state === 'sync' ? 'جارٍ الحفظ في حسابك…' : state === 'off' ? 'تعذّر الحفظ في حسابك الآن. تقدّمك محفوظ في هذا الجهاز، وسنعيد المحاولة.' : 'تقدّمك محفوظ في حسابك.';
async function run(replace) {
  const uid = user.id;
  for (let i = 0; i < 4; i++) {
    if (rev === null || replace) {
      const row = await ask(db.from('progress').select('data,rev').eq('user_id', uid).maybeSingle());
      if (user?.id !== uid) return;
      rev = row ? row.rev : 0;
      if (row && !replace) {
        const before = canon(APP.S), m = merge(APP.S, APP.blankFill(row.data)); seen = canon(row.data);
        if (canon(m) !== before) { APP.S = m; store(); if (/^(|#home|#path|#cert|#tools|#journal|#measure|#account)$/.test(location.hash) && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) render(true); }
      }
    }
    const data = payload(), text = canon(data);
    if (text === seen && rev) return;
    if (!rev) { const { error } = await db.from('progress').insert({ user_id: uid, data, rev: 1 }); if (error?.code === '23505') { rev = null; continue; } if (error) throw error; rev = 1; }
    else { const r = await ask(db.from('progress').update({ data, rev: rev + 1 }).eq('user_id', uid).eq('rev', rev).select('rev')); if (!r.length) { rev = null; continue; } rev = r[0].rev; }
    seen = text; if (user?.id !== uid) return; await ask(db.from('reports').upsert(summary()));
    if (user?.id === uid && data.name && data.name !== user.pname) { await ask(db.from('profiles').update({ name: data.name }).eq('id', uid)); if (user) user.pname = data.name; }
    return;
  }
}
function sync(replace) {
  if (!user) return Promise.resolve();
  if (busy) { again = true; return busy; }
  state = 'sync'; badge();
  return busy = run(replace).then(() => { state = 'ok'; lastSync = Date.now(); }, e => { state = 'off'; console.warn('sync', e?.message || e); clearTimeout(timer); timer = setTimeout(sync, 30000); }).finally(() => { busy = null; badge(); if (again) { again = false; sync(); } });
}
APP.onSave = () => { if (user) { clearTimeout(timer); timer = setTimeout(sync, 1200); } };
addEventListener('online', () => sync());
document.addEventListener('visibilitychange', () => { if (!user) return; if (document.hidden) { clearTimeout(timer); sync(); } else if (Date.now() - lastSync > 60000) { rev = null; sync(); loadMine(); } });

async function loadMine() {
  if (!user) return; const id = user.id;
  const [cohorts, subs, certs] = await Promise.all([
    ask(db.from('cohorts').select('id,owner,name,code,notice,goal_unit,goal_date,open,created_at,trainer:profiles!cohorts_owner_fkey(name),members(count)').order('created_at', { ascending: false })),
    ask(db.from('submissions').select('cohort_id,unit,answer,status,feedback').eq('user_id', id)), ask(db.from('certs').select('code,name,cohort_name,trainer_name,issued_at').eq('user_id', id).order('issued_at', { ascending: false }))]);
  if (user?.id !== id) return; mine = { cohorts, subs, certs };
  const c = certs[0] && { code: certs[0].code, name: certs[0].name, cohort: certs[0].cohort_name, trainer: certs[0].trainer_name }; if (JSON.stringify(c) !== JSON.stringify(APP.S.cert)) { if (c) APP.S.cert = c; else delete APP.S.cert; store(); }
}

/* تبديل الحساب: لكل مستخدم مخزنه في هذا المتصفح */
const slot = id => APP.KEY + ':' + id;
async function enter(u) {
  user = { id: u.id, email: u.email, pname: null }; rev = null; seen = '';
  const S = APP.S; let old = null; try { old = JSON.parse(localStorage.getItem(slot(u.id)) || 'null'); } catch { /* مخزن تالف */ }
  if (S.uid !== u.id) {
    if (S.uid) { try { localStorage.setItem(slot(S.uid), JSON.stringify(S)); } catch { /* الحساب يحفظه */ } APP.S = { ...(old ? APP.blankFill(old) : APP.blank()), theme: S.theme }; }
    else if (old) APP.S = merge(S, APP.blankFill(old));
    APP.S.uid = u.id; store();
  }
  try { const p = await ask(db.from('profiles').select('name').eq('id', u.id).single()); user.pname = p.name; if (!APP.S.name) { APP.S.name = p.name; store(); } } catch { /* نكمل دون اتصال */ }
  await Promise.all([sync(), loadMine().catch(() => {})]);
}
async function leave(forget) {
  leaving = true; clearTimeout(timer); const id = user.id, theme = APP.S.theme;
  if (forget) localStorage.removeItem(slot(id)); else { await sync(); while (busy) await busy; try { localStorage.setItem(slot(id), JSON.stringify(APP.S)); } catch { /* محفوظ في الحساب */ } }
  await db.auth.signOut({ scope: 'local' }).catch(() => {});
  user = null; mine = { cohorts: [], subs: [], certs: [] }; state = 'idle'; APP.S = { ...APP.blank(), theme }; store(); leaving = false; badge();
}

/* ---------- عرض يُحمَّل من الخادم ---------- */
const live = (tab, title, lead, load) => [tab, page(title, lead, '<div id="live" class="stack"><p class="mut wait">جارٍ التحميل…</p></div>'), async () => {
  const h = location.hash, box = $('#live');
  try { const r = await load(box); if (location.hash === h && box.isConnected) box.innerHTML = r; } catch (e) { if (box.isConnected) box.innerHTML = `<div class="res bad stack"><p>${say(e)}</p><div class="row"><button class="btn" data-act="reload">أعد المحاولة</button></div></div>`; }
}];
ACT.reload = () => render(true);
const args = () => location.hash.slice(1).split('/').map(decodeURIComponent);
const offline = () => ['غير متاح', page('الحسابات غير متاحة الآن', 'لم يُحمَّل جزء الحسابات. حدّث الصفحة، وتبقى الدروس وتقدّمك المحفوظ هنا متاحين.', '<button class="btn" onclick="location.reload()">حدّث الصفحة</button>')];
const loading = t => [t, page(t, '', '<p class="mut wait">جارٍ التحميل…</p>')];
const F = (label, name, type, extra = '') => `<label class="f">${label}<input name="${name}" type="${type}" ${extra}></label>`;
const err = '<p class="err" role="alert" hidden></p>';

/* ---------- الحساب ---------- */
const codeBox = () => `<div class="codecard stack"><h2>احفظ رمز الاسترجاع الآن</h2><p>هذا هو الطريق الوحيد لاستعادة حسابك إذا نسيت كلمة المرور. لن يظهر مرة أخرى.</p><output class="bigcode" dir="ltr">${shownCode}</output><div class="row"><button class="btn lit" data-act="copyrec">انسخ الرمز</button><button class="btn line" data-act="saverec">نزّله في ملف</button><button class="btn line" data-act="recdone">حفظته، أكمل</button></div></div>`;
P.account = mode => {
  if (!db) return offline(); if (!ready) return loading('حسابي');
  if (shownCode) return ['رمز الاسترجاع', page('حسابك جاهز', 'بقيت خطوة واحدة.', codeBox())];
  const inv = sessionStorage.getItem('tz-join'), lead = inv ? 'ادخل أو أنشئ حسابًا لتنضم إلى الدورة.' : 'يحفظ الحساب تقدّمك على كل أجهزتك، ويصلك بمدرّبك. مجاني.';
  if (!user) {
    const tabs = `<div class="segtabs" role="navigation" aria-label="الحساب"><a href="#account"${!mode ? ' aria-current="page"' : ''}>دخول</a><a href="#account/new"${mode === 'new' ? ' aria-current="page"' : ''}>حساب جديد</a></div>`;
    const em = F('البريد الإلكتروني', 'email', 'email', 'dir="ltr" autocomplete="email" required maxlength="200"');
    if (mode === 'new') return ['حساب جديد', page('أنشئ حسابك', lead, `<div class="auth">${tabs}<form class="panel stack" data-form="signup">${F('الاسم كما يظهر لمدرّبك وفي الشهادة', 'name', 'text', `maxlength="60" autocomplete="name" required value="${esc(APP.S.name)}"`)}${em}${F('كلمة المرور، 8 أحرف على الأقل', 'password', 'password', 'dir="ltr" autocomplete="new-password" minlength="8" maxlength="72" required')}${err}<button class="btn big">أنشئ الحساب</button><p class="mut">الحساب نفسه للمتدرّب والمدرّب. سيُضاف إليه تقدّمك الموجود في هذا المتصفح. <a href="#privacy">ماذا نحفظ ومن يراه؟</a></p></form></div>`)];
    if (mode === 'reset') return ['استرجاع الحساب', page('استرجع حسابك', 'استخدم رمز الاسترجاع الذي حفظته عند إنشاء الحساب.', `<div class="auth"><form class="panel stack" data-form="reset">${em}${F('رمز الاسترجاع', 'code', 'text', 'dir="ltr" autocomplete="off" required maxlength="40"')}${F('كلمة المرور الجديدة', 'password', 'password', 'dir="ltr" autocomplete="new-password" minlength="8" maxlength="72" required')}${err}<button class="btn big">غيّر كلمة المرور</button><p><a href="#account">عد إلى الدخول</a></p></form></div>`)];
    return ['دخول', page('ادخل إلى حسابك', lead, `<div class="auth">${tabs}<form class="panel stack" data-form="login">${em}${F('كلمة المرور', 'password', 'password', 'dir="ltr" autocomplete="current-password" required maxlength="72"')}${err}<button class="btn big">ادخل</button><p><a href="#account/reset">نسيت كلمة المرور؟</a></p></form></div>`)];
  }
  return ['حسابي', page(esc(APP.S.name || 'حسابي'), `<bdi>${esc(user.email)}</bdi>`, `<div class="split"><div class="stack"><section class="panel stack"><h2>الحفظ</h2><p id="syncline" role="status">${syncText()}</p><label class="opt"><input type="checkbox" id="jsync"${APP.S.jsync ? ' checked' : ''}><span>احفظ دفتر المحاسبة في حسابي أيضًا<br><small class="mut">مغلق: يبقى الدفتر في هذا الجهاز وحده. في الحالتين لا يراه مدرّبك.</small></span></label><button class="btn" data-act="out">سجّل الخروج</button></section>
  <form class="panel stack" data-form="name"><h2>الاسم</h2>${F('يظهر لمدرّبك وفي الشهادة', 'name', 'text', `maxlength="60" required value="${esc(APP.S.name)}"`)}<button class="btn line">احفظ الاسم</button></form></div>
  <div class="stack"><form class="panel stack" data-form="newpass"><h2>كلمة المرور</h2>${F('الحالية', 'old', 'password', 'dir="ltr" autocomplete="current-password" required')}${F('الجديدة، 8 أحرف على الأقل', 'password', 'password', 'dir="ltr" autocomplete="new-password" minlength="8" maxlength="72" required')}${err}<button class="btn line">غيّر كلمة المرور</button></form>
  <section class="panel stack"><h2>رمز الاسترجاع</h2><p class="mut">إذا ضاع رمزك فأصدر رمزًا جديدًا، ويبطل القديم.</p><button class="btn line" data-act="newrec">أصدر رمزًا جديدًا</button></section>
  <details class="panel"><summary><b>حذف الحساب</b></summary><form class="stack" data-form="delacct"><p>يُحذف حسابك وتقدّمك وواجباتك المسلَّمة وشهاداتك المعتمدة نهائيًا، ومعها كل دورة أنشأتها. لا يمكن التراجع.</p>${F('اكتب كلمة المرور للتأكيد', 'password', 'password', 'dir="ltr" autocomplete="current-password" required')}${err}<button class="btn danger">احذف حسابي نهائيًا</button></form></details></div></div>`)];
};
ACT.copyrec = () => setUp(shownCode, 'نُسخ الرمز. احفظه في مكان آمن');
ACT.saverec = () => { const u = URL.createObjectURL(new Blob([`منصة تزكية\nرمز استرجاع الحساب: ${shownCode}\nالبريد: ${user?.email || ''}\n`], { type: 'text/plain;charset=utf-8' })); dl(u, 'tazkiya-recovery.txt'); setTimeout(() => URL.revokeObjectURL(u), 5000); };
const after = () => { const j = sessionStorage.getItem('tz-join'); go(j ? 'join/' + j : 'class'); };
ACT.recdone = () => { shownCode = null; after(); };
ACT.newrec = async () => { if (!confirm('سيبطل رمزك القديم. هل تتابع؟')) return; try { shownCode = (await account({ action: 'newcode' })).code; render(); } catch (e) { toast(say(e)); } };
ACT.out = async () => { await leave(); toast('سجّلت الخروج'); go('home'); };
document.addEventListener('change', e => { if (e.target.id === 'jsync') { APP.S.jsync = e.target.checked; save(); } });

/* نماذج تتصل بالخادم: زر معطّل أثناء العمل وخطأ ظاهر في مكانه */
const remote = fn => async (d, f) => {
  const b = $('button:not([type=button])', f), er = $('.err', f), t = b.textContent; b.disabled = true; b.textContent = 'لحظة…'; if (er) er.hidden = true;
  try { await fn(d, f); } catch (e) { if (er?.isConnected) { er.textContent = say(e); er.hidden = false; } else toast(say(e)); }
  finally { if (b.isConnected) { b.disabled = false; b.textContent = t; } }
};
const val = (d, k) => String(d.get(k) || '').trim();
const login = async (email, password) => { const r = await ask(db.auth.signInWithPassword({ email, password })); await enter(r.user); };
FORM.login = remote(async d => { await login(val(d, 'email'), String(d.get('password'))); toast('أهلًا ' + (APP.S.name || '')); after(); });
FORM.signup = remote(async d => { const email = val(d, 'email'), password = String(d.get('password')), name = val(d, 'name'), r = await account({ action: 'signup', email, password, name }); APP.S.uid || (APP.S.name = name); shownCode = r.code; await login(email, password); render(); });
FORM.reset = remote(async d => { const email = val(d, 'email'), password = String(d.get('password')), r = await account({ action: 'reset', email, password, code: val(d, 'code') }); shownCode = r.code; await login(email, password); render(); });
FORM.newpass = remote(async (d, f) => { await ask(db.auth.signInWithPassword({ email: user.email, password: String(d.get('old')) })); await ask(db.auth.updateUser({ password: String(d.get('password')) })); f.reset(); toast('تغيّرت كلمة المرور'); });
FORM.delacct = remote(async d => { await ask(db.auth.signInWithPassword({ email: user.email, password: String(d.get('password')) })); await account({ action: 'delete' }); await leave(true); toast('حُذف حسابك'); go('home'); });

/* ---------- الدورات ---------- */
const joinForm = () => `<form class="panel stack" data-form="joincode"><h2>انضم إلى دورة</h2><p class="mut">اطلب رمز الدورة من مدرّبك، وهو ثمانية أحرف وأرقام.</p>${F('رمز الدورة', 'code', 'text', 'dir="ltr" autocomplete="off" required maxlength="20" class="ltrcode"')}<button class="btn">تابع</button></form>`;
FORM.joincode = d => go('join/' + val(d, 'code').toUpperCase().replace(/[^A-Z0-9]/g, ''));
const goal = c => c.goal_unit ? `هدف الدورة: ${esc(C[c.goal_unit - 1].name)}${c.goal_date ? ` حتى ${date(c.goal_date + 'T12:00')}` : ''}` : '';
P.class = () => {
  if (!db) return offline(); if (!ready) return loading('دوراتي');
  const [, id, who] = args();
  if (!user) return ['دوراتي', page('دوراتي', 'مكان المدرّب ومتدرّبيه: دعوة بالرمز، ومتابعة، وواجبات عليها ملاحظات، وشهادة معتمدة.', `<div class="split"><section class="panel stack"><h2>أنا متدرّب</h2><ul class="ticks"><li>تقدّمك محفوظ على كل أجهزتك</li><li>تسلّم الواجب ويصلك تعليق مدرّبك</li><li>شهادة برقم يمكن التحقق منه</li></ul><div class="row"><a class="btn big" href="#account/new">أنشئ حسابًا</a><a class="btn line big" href="#account">ادخل</a></div></section><section class="panel stack"><h2>أنا مدرّب</h2><ul class="ticks"><li>أنشئ دورة وأرسل رابطها</li><li>اعرف من تقدّم ومن توقّف</li><li>راجع الواجبات واعتمد الشهادات</li></ul><div class="row"><a class="btn big" href="#account/new">أنشئ حسابًا</a><a class="btn line big" href="#account">ادخل</a></div></section></div><p class="mut" style="margin-top:28px">تفضّل العمل بلا حساب؟ يمكنك <a href="#coach">تبادل التقدّم برمز منسوخ</a>.</p>`)];
  if (id && who) return traineeView(id, who); if (id) return cohortView(id);
  return live('دوراتي', 'دوراتي', 'الدورات التي تتعلّم فيها، والدورات التي تدرّبها.', async () => {
    await loadMine(); const tr = mine.cohorts.filter(c => c.owner === user.id), le = mine.cohorts.filter(c => c.owner !== user.id);
    return `${le.length ? `<h2>أتعلّم فيها</h2><ul class="tiles">${le.map(c => `<li><a href="#class/${c.id}" class="c2"><h3>${esc(c.name)}</h3><p>المدرّب: ${esc(c.trainer?.name)}</p>${goal(c) ? `<p>${goal(c)}</p>` : ''}<span class="st">افتح الدورة</span></a></li>`).join('')}</ul>` : ''}
    ${tr.length ? `<h2>أدرّبها</h2><ul class="tiles">${tr.map(c => `<li><a href="#class/${c.id}" class="c1"><h3>${esc(c.name)}</h3><p>${people(c.members[0]?.count || 0)}</p><span class="st">افتح لوحة المدرّب</span></a></li>`).join('')}</ul>` : ''}
    <div class="split">${joinForm()}<form class="panel stack" data-form="newcohort"><h2>أنشئ دورة</h2><p class="mut">تصبح مدرّبها، وتحصل على رابط ترسله إلى متدرّبيك.</p>${F('اسم الدورة', 'name', 'text', 'maxlength="80" minlength="2" required placeholder="مثال: دورة رمضان"')}${err}<button class="btn">أنشئ الدورة</button></form></div>`;
  });
};
FORM.newcohort = remote(async d => { const r = await ask(db.from('cohorts').insert({ name: val(d, 'name') }).select('id').single()); await loadMine(); toast('أُنشئت الدورة'); go('class/' + r.id); });

P.join = code => {
  if (!db) return offline(); if (!ready) return loading('انضمام'); if (!code) return P.class();
  return live('انضمام إلى دورة', 'انضمام إلى دورة', '', async () => {
    const c = (await ask(db.rpc('peek_cohort', { p_code: code })))[0]; if (!c) { sessionStorage.removeItem('tz-join'); return `<div class="res bad"><p>${MSG.bad_code}</p></div>${joinForm()}`; }
    if (!user) sessionStorage.setItem('tz-join', code);
    return `<div class="panel stack" style="max-width:720px"><h2>${esc(c.name)}</h2><p>المدرّب: <b>${esc(c.trainer)}</b></p>${!c.open ? `<p>${MSG.closed}</p>` : `<div class="note"><h3>سيرى مدرّبك</h3><p>اسمك، وعدد دروسك، ونتائج اختباراتك، ومجموع قياسك قبل البرنامج وبعده، وآخر يوم نشطت فيه، والواجب الذي تسلّمه بنفسك.</p><h3>لن يرى</h3><p>دفتر المحاسبة، وإجاباتك التي لم تسلّمها، واختياراتك في المواقف، وتفاصيل القياس.</p></div><div class="row">${user ? `<button class="btn big" data-act="dojoin" data-c="${esc(code)}">انضم إلى الدورة</button>` : '<a class="btn big" href="#account/new">أنشئ حسابًا وانضم</a><a class="btn line big" href="#account">عندي حساب</a>'}</div>`}</div>`;
  });
};
ACT.dojoin = async b => { b.disabled = true; try { const id = await ask(db.rpc('join_cohort', { p_code: b.dataset.c })); sessionStorage.removeItem('tz-join'); await loadMine(); toast('انضممت إلى الدورة'); go('class/' + id); } catch (e) { if (['own_cohort', 'closed', 'full'].includes(e.message)) sessionStorage.removeItem('tz-join'); toast(say(e)); b.disabled = false; } };

const ST = { sent: 'بانتظار المراجعة', redo: 'أعد المحاولة', ok: 'مقبول' };
const pill = s => `<span class="pill ${s}">${ST[s]}</span>`;
const link = c => `${SITE}#join/${c.code}`;
let filter = 'all', board = null;
const TRAIN = 'user_id,joined_at,profiles(name,reports(lessons,units,tasks,quiz,pre,post,active_at))';
const num = v => Math.max(0, Math.round(Number(v) || 0));
const row = m => { const r = m.profiles?.reports || {}, idle = r.active_at ? Math.floor((Date.now() - new Date(r.active_at)) / 864e5) : null, q = Object.values(r.quiz || {}).map(num); return { id: m.user_id, name: m.profiles?.name || '', les: num(r.lessons), units: num(r.units), tasks: num(r.tasks), quiz: r.quiz || {}, qn: q.filter(v => v >= PASS).length, pre: r.pre, post: r.post, at: r.active_at, joined: m.joined_at, idle, pct: Math.min(100, Math.round((num(r.lessons) + q.filter(v => v >= PASS).length) / (LN + C.length) * 100)) }; };
const quiet = r => r.units < 8 && (r.idle === null ? (Date.now() - new Date(r.joined)) / 864e5 >= 3 : r.idle >= 7);

function cohortView(id) {
  return live('الدورة', 'الدورة', '', async box => {
    const c = await ask(db.from('cohorts').select('id,owner,name,code,notice,goal_unit,goal_date,open,trainer:profiles!cohorts_owner_fkey(name)').eq('id', id).maybeSingle());
    if (!c) return '<div class="res bad stack"><p>هذه الدورة غير موجودة، أو لم تعد عضوًا فيها.</p><div class="row"><a class="btn" href="#class">افتح دوراتي</a></div></div>';
    const h = $('.lead h1'); if (h && box.isConnected) h.textContent = c.name; document.title = `${c.name} | منصة تزكية`;
    if (c.owner !== user.id) { await loadMine(); return learner(c); }
    const [ms, subs, certs] = await Promise.all([ask(db.from('members').select(TRAIN).eq('cohort_id', id).order('joined_at')), ask(db.from('submissions').select('user_id,unit,answer,status,feedback,sent_at').eq('cohort_id', id).order('sent_at')), ask(db.from('certs').select('user_id,code').eq('cohort_id', id))]);
    board = { c, rows: ms.map(row), subs, certs }; return dash();
  });
}
const learner = c => {
  const subs = mine.subs.filter(s => s.cohort_id === c.id), cert = mine.certs.find(x => x.cohort_name === c.name && x.trainer_name === c.trainer?.name), np = APP.nextPart();
  return `${c.notice ? `<div class="note"><h3>رسالة المدرّب</h3><p class="pre">${esc(c.notice)}</p></div>` : ''}
  <div class="split"><section class="panel stack"><h2>محطتك التالية</h2><p>المدرّب: ${esc(c.trainer?.name)}</p>${goal(c) ? `<p><b>${goal(c)}</b>${full(C[c.goal_unit - 1]) ? '، وقد أتممته' : ''}</p>` : ''}<a class="btn big" href="#${np ? np.h : 'cert'}">${np ? 'أكمل: ' + np.t : 'افتح شهادتك'}</a></section>
  <section class="panel stack"><h2>واجباتي في الدورة</h2><ul class="links">${C.map(u => { const s = subs.find(x => x.unit === u.id); return `<li><a href="#t/${u.id}">${u.id}. ${u.name}${s ? pill(s.status) : '<span class="pill">لم يُسلَّم</span>'}</a>${s?.feedback ? `<p class="fbk"><b>ملاحظة المدرّب:</b> ${esc(s.feedback)}</p>` : ''}</li>`; }).join('')}</ul></section></div>
  ${cert ? `<div class="cheer">${lamp(1)}<div><h2>اعتمد مدرّبك شهادتك</h2><p>رقم التحقق: <bdi>${esc(cert.code)}</bdi></p><p><a href="#cert">افتح الشهادة</a></p></div></div>` : ''}
  <div class="row"><button class="btn danger" data-act="leavec" data-id="${c.id}">غادر الدورة</button></div>`;
};
ACT.leavec = async b => { if (!confirm('تُحذف واجباتك المسلَّمة في هذه الدورة، ولن يرى المدرّب تقدّمك بعدها. تقدّمك في الدروس يبقى لك. هل تغادر؟')) return; try { await ask(db.from('members').delete().eq('cohort_id', b.dataset.id).eq('user_id', user.id)); await loadMine(); toast('غادرت الدورة'); go('class'); } catch (e) { toast(say(e)); } };

const FILTERS = { all: ['الكل', () => true], quiet: ['توقّفوا', quiet], wait: ['بانتظار المراجعة', r => board.subs.some(s => s.user_id === r.id && s.status === 'sent')], fin: ['أتمّوا البرنامج', r => r.units === 8] };
const table = () => {
  const rows = board.rows.filter(FILTERS[filter][1]), cid = board.c.id;
  return rows.length ? `<div class="tbl st people"><table><thead><tr><th scope="col">المتدرّب</th><th scope="col">التقدّم</th><th scope="col">الاختبارات</th><th scope="col">القياس</th><th scope="col">آخر نشاط</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row"><a href="#class/${cid}/${r.id}">${esc(r.name)}</a></th><td data-l="التقدّم"><div class="pg"><div class="bar"><i style="width:${r.pct}%"></i></div><b>${r.pct}%</b></div></td><td data-l="الاختبارات">${r.qn} من 8</td><td data-l="القياس">${r.pre ? num(r.pre) + (r.post ? ' ثم ' + num(r.post) : '') : 'لم يقِس'}</td><td data-l="آخر نشاط">${r.at ? when(r.at) : 'لم يبدأ'}${quiet(r) ? ' <span class="pill redo">توقّف</span>' : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mut">لا يوجد أحد في هذه القائمة.</p>';
};
const dash = () => {
  const { c, rows, subs } = board, wait = subs.filter(s => s.status === 'sent'), n = rows.length, avg = n ? Math.round(rows.reduce((a, r) => a + r.pct, 0) / n) : 0, nm = id => rows.find(r => r.id === id)?.name || '';
  if (filter === 'wait' && !wait.length) filter = 'all';
  const invite = `<section class="panel stack invite"><h2>ادعُ متدرّبيك</h2><p class="mut">أرسل الرابط، أو أعطهم الرمز ليكتبوه في صفحة «دوراتي».</p><output class="bigcode" dir="ltr">${c.code}</output><div class="row"><button class="btn" data-act="invcopy">انسخ رابط الدعوة</button><button class="btn line" data-act="invshare">أرسل دعوة</button></div></section>`;
  const manage = `<form class="panel stack" data-form="cohort"><h2>رسالة الدورة وهدفها</h2><label class="f">رسالة تظهر لكل المتدرّبين<textarea name="notice" maxlength="1000" class="short">${esc(c.notice)}</textarea></label><div class="two"><label class="f">الهدف القادم<select name="unit"><option value="">بلا هدف</option>${C.map(u => `<option value="${u.id}"${u.id === c.goal_unit ? ' selected' : ''}>${u.id}. ${u.name}</option>`).join('')}</select></label>${F('حتى تاريخ', 'date', 'date', `value="${esc(c.goal_date || '')}"`)}</div>${err}<button class="btn">احفظ الرسالة والهدف</button></form>`;
  return `${n ? `<div class="nums"><div><b>${n}</b>المتدرّبون</div><div><b>${rows.filter(r => r.idle !== null && r.idle < 7).length}</b>نشطوا هذا الأسبوع</div><div><b>${avg}%</b>متوسط التقدّم</div><div><b>${wait.length}</b>واجبات تنتظرك</div></div>` : ''}
  ${!n ? invite : ''}
  ${wait.length ? `<h2>واجبات تنتظر مراجعتك</h2>${wait.slice(0, 10).map(s => review(s, nm(s.user_id))).join('')}${wait.length > 10 ? `<p class="mut">تظهر أقدم عشرة. يظهر الباقي بعد مراجعتها.</p>` : ''}` : ''}
  ${n ? `<div class="head2"><h2>المتدرّبون</h2><button class="btn text" data-act="csv">نزّل جدول Excel</button></div><div class="chips" role="group" aria-label="تصفية">${Object.entries(FILTERS).map(([k, f]) => `<button data-act="filt" data-f="${k}" aria-pressed="${filter === k}">${f[0]} (${rows.filter(f[1]).length})</button>`).join('')}</div><div id="tb">${table()}</div>` : ''}
  <div class="split">${n ? invite : ''}${manage}</div>
  <details class="panel"><summary><b>إعدادات الدورة</b></summary><div class="stack"><form class="stack" data-form="rename">${F('اسم الدورة', 'name', 'text', `maxlength="80" minlength="2" required value="${esc(c.name)}"`)}${err}<button class="btn line">احفظ الاسم</button></form><p>${c.open ? 'التسجيل مفتوح لكل من عنده الرمز.' : 'التسجيل مغلق، ولن ينضم أحد جديد.'}</p><div class="row"><button class="btn line" data-act="openc">${c.open ? 'أغلق التسجيل' : 'افتح التسجيل'}</button><button class="btn danger" data-act="delc">احذف الدورة</button></div></div></details>`;
};
const review = (s, name) => `<form class="panel stack rev" data-form="review" data-u="${s.user_id}" data-n="${s.unit}"><p><b>${esc(name)}</b>، ${C[s.unit - 1].name} ${pill(s.status)} <span class="mut">${when(s.sent_at)}</span></p><p class="mut">${C[s.unit - 1].task}</p><blockquote class="ansq pre">${esc(s.answer)}</blockquote><label class="f">ملاحظتك للمتدرّب<textarea name="feedback" maxlength="2000" class="short">${esc(s.feedback)}</textarea></label>${err}<div class="row"><button class="btn" name="st" value="ok">اقبل الواجب</button><button class="btn line" name="st" value="redo">اطلب إعادة المحاولة</button></div></form>`;
FORM.review = async (d, f, e) => {
  const st = e.submitter?.value || 'ok', er = $('.err', f), bs = $$('button', f), show = t => { er.textContent = t; er.hidden = false; };
  if (st === 'redo' && !val(d, 'feedback')) return show('اكتب للمتدرّب ما الذي يعدّله.');
  bs.forEach(b => b.disabled = true);
  try { await ask(db.rpc('review_task', { p_cohort: args()[1], p_user: f.dataset.u, p_unit: +f.dataset.n, p_status: st, p_feedback: val(d, 'feedback') })); toast(st === 'ok' ? 'قُبل الواجب' : 'أُرسلت ملاحظتك'); render(true); }
  catch (x) { show(say(x)); bs.forEach(b => b.disabled = false); }
};
const upd = async (o, msg) => { await ask(db.from('cohorts').update(o).eq('id', board.c.id)); toast(msg); render(true); };
FORM.cohort = remote(d => upd({ notice: val(d, 'notice'), goal_unit: +d.get('unit') || null, goal_date: d.get('unit') && d.get('date') || null }, 'حُفظت الرسالة والهدف'));
FORM.rename = remote(d => upd({ name: val(d, 'name') }, 'حُفظ الاسم'));
ACT.openc = () => upd({ open: !board.c.open }, board.c.open ? 'أُغلق التسجيل' : 'فُتح التسجيل').catch(e => toast(say(e)));
ACT.delc = async () => { if (prompt(`سيُحذف كل ما في الدورة من عضويات وواجبات وملاحظات نهائيًا. اكتب اسم الدورة للتأكيد:\n${board.c.name}`)?.trim() !== board.c.name) return; try { await ask(db.from('cohorts').delete().eq('id', board.c.id)); await loadMine(); toast('حُذفت الدورة'); go('class'); } catch (e) { toast(say(e)); } };
ACT.filt = b => { filter = b.dataset.f; $$('[data-act=filt]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#tb').innerHTML = table(); };
ACT.invcopy = () => setUp(link(board.c), 'نُسخ الرابط');
ACT.invshare = async () => { const text = `أدعوك إلى «${board.c.name}» في منصة تزكية.\nرمز الدورة: ${board.c.code}`; if (navigator.share) { try { await navigator.share({ title: 'منصة تزكية', text, url: link(board.c) }); } catch { /* أُلغيت */ } } else setUp(`${text}\n${link(board.c)}`, 'نُسخت الدعوة، ألصقها في الرسالة'); };
ACT.csv = () => {
  const q = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  const L = [['المتدرّب', 'التقدّم %', 'الدروس', 'الاختبارات المجتازة', ...C.map(u => 'اختبار ' + u.name), 'القياس القبلي', 'القياس البعدي', 'آخر نشاط', 'رقم الشهادة'], ...board.rows.map(r => [r.name, r.pct, r.les, r.qn, ...C.map(u => r.quiz[u.id] == null ? '' : num(r.quiz[u.id])), r.pre, r.post, r.at ? dkey(new Date(r.at)) : '', board.certs.find(x => x.user_id === r.id)?.code])];
  const u = URL.createObjectURL(new Blob(['\ufeff' + L.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); dl(u, `tazkiya-${dkey(new Date())}.csv`); setTimeout(() => URL.revokeObjectURL(u), 5000);
};

function traineeView(id, who) {
  return live('المتدرّب', 'المتدرّب', '', async box => {
    const [ms, subs, certs] = await Promise.all([ask(db.from('members').select(TRAIN).eq('cohort_id', id).eq('user_id', who)), ask(db.from('submissions').select('user_id,unit,answer,status,feedback,sent_at').eq('cohort_id', id).eq('user_id', who).order('unit')), ask(db.from('certs').select('code,issued_at').eq('cohort_id', id).eq('user_id', who))]);
    if (!ms.length || who === user.id) return '<div class="res bad stack"><p>هذا المتدرّب ليس في الدورة.</p><div class="row"><a class="btn" href="#class">افتح دوراتي</a></div></div>';
    const r = row(ms[0]), h = $('.lead h1'); if (h && box.isConnected) h.textContent = r.name; document.title = `${r.name} | منصة تزكية`;
    return `<p><a href="#class/${id}">عد إلى الدورة</a></p><div class="nums"><div><b>${r.pct}%</b>التقدّم</div><div><b>${r.les}</b>دروس من ${LN}</div><div><b>${r.units}</b>وحدات مكتملة من 8</div><div><b>${r.pre ? num(r.pre) + (r.post ? ' ← ' + num(r.post) : '') : 'لا يوجد'}</b>القياس من 50</div></div><p>انضم ${when(r.joined)}، وآخر نشاط: ${r.at ? when(r.at) : 'لم يبدأ'}.</p>
    <h2>الاختبارات</h2><div class="qz">${C.map(u => { const s = r.quiz[u.id]; return `<div class="${s == null ? '' : num(s) >= PASS ? 'ok' : 'redo'}"><b>${s == null ? 'لم يُختبر' : num(s) + ' من 4'}</b>${u.name}</div>`; }).join('')}</div>
    <h2>الواجبات المسلَّمة</h2>${subs.length ? subs.map(s => review(s, r.name)).join('') : '<p class="mut">لم يسلّم واجبًا بعد.</p>'}
    <section class="panel stack"><h2>الشهادة</h2>${certs[0] ? `<p>اعتمدتها ${date(certs[0].issued_at)}. رقم التحقق: <a href="#verify/${certs[0].code}"><bdi>${certs[0].code}</bdi></a></p><button class="btn danger" data-act="uncert" data-c="${certs[0].code}">اسحب الاعتماد</button>` : r.units === 8 ? `<p>أتمّ الوحدات الثماني. باعتمادك تحمل شهادته اسمك واسم الدورة ورقمًا يمكن التحقق منه.</p><button class="btn lit" data-act="certify" data-c="${esc(id)}" data-u="${esc(who)}">اعتمد الشهادة</button>` : `<p class="mut">يمكنك اعتمادها حين يتمّ الوحدات الثماني. أتمّ ${r.units} حتى الآن.</p>`}</section>
    <div class="row"><button class="btn danger" data-act="kick" data-c="${esc(id)}" data-u="${esc(who)}">أزل المتدرّب من الدورة</button></div>`;
  });
}
ACT.certify = async b => { b.disabled = true; try { await ask(db.rpc('issue_cert', { p_cohort: b.dataset.c, p_user: b.dataset.u })); toast('اعتُمدت الشهادة'); render(true); } catch (e) { b.disabled = false; toast(say(e)); } };
ACT.uncert = async b => { if (!confirm('لن يعود رقم التحقق صالحًا. هل تسحب الاعتماد؟')) return; try { await ask(db.from('certs').delete().eq('code', b.dataset.c)); toast('سُحب الاعتماد'); render(true); } catch (e) { toast(say(e)); } };
ACT.kick = async b => { if (!confirm('تُحذف واجباته في هذه الدورة، ويبقى تقدّمه في حسابه. هل تزيله؟')) return; try { await ask(db.from('members').delete().eq('cohort_id', b.dataset.c).eq('user_id', b.dataset.u)); toast('أُزيل المتدرّب'); go('class/' + b.dataset.c); } catch (e) { toast(say(e)); } };

/* تسليم الواجب من صفحة الوحدة */
APP.taskExtra = id => {
  const cs = user ? mine.cohorts.filter(c => c.owner !== user.id) : []; if (!cs.length) return '';
  const a = (APP.S.task[id] || '').trim();
  return `<section class="stack" id="handin">${cs.map(c => { const s = mine.subs.find(x => x.cohort_id === c.id && x.unit === +id), same = s && s.answer === a; return `<div class="panel stack"><h2>${esc(c.name)}</h2>${s ? `<p>${pill(s.status)}</p>` : '<p class="mut">لم تسلّم هذا الواجب بعد.</p>'}${s?.feedback ? `<p class="fbk pre"><b>ملاحظة المدرّب:</b> ${esc(s.feedback)}</p>` : ''}${!a ? '<p class="mut">اكتب إجابتك واحفظها أولًا، ثم سلّمها.</p>' : same && s.status !== 'redo' ? '' : same ? '<p class="mut">عدّل إجابتك واحفظها، ثم سلّمها من جديد.</p>' : `<button class="btn" data-act="handin" data-c="${c.id}" data-n="${id}">${s ? 'سلّم الإجابة المعدّلة' : 'سلّم الواجب إلى مدرّبك'}</button>`}</div>`; }).join('')}</section>`;
};
ACT.handin = async b => {
  const ta = $('[data-form=task] textarea'), id = b.dataset.n; if (ta && ta.value.trim() !== (APP.S.task[id] || '').trim()) return toast('عندك تعديل لم يُحفظ. احفظ الواجب أولًا');
  b.disabled = true; try { await ask(db.rpc('submit_task', { p_cohort: b.dataset.c, p_unit: +id, p_answer: APP.S.task[id] })); await loadMine(); toast('سُلّم الواجب إلى مدرّبك'); render(true); } catch (e) { b.disabled = false; toast(say(e)); }
};

/* ---------- التحقق والخصوصية ---------- */
P.verify = code => {
  const f = `<form class="panel stack" data-form="verify" style="max-width:560px">${F('رقم التحقق المكتوب على الشهادة', 'code', 'text', `dir="ltr" autocomplete="off" required maxlength="20" class="ltrcode" value="${esc(code || '')}"`)}<button class="btn">تحقّق</button></form>`;
  if (!db) return offline(); if (!code) return ['التحقق من شهادة', page('التحقق من شهادة', 'لكل شهادة اعتمدها مدرّب رقم خاص بها.', f)];
  return live('التحقق من شهادة', 'التحقق من شهادة', '', async () => { const c = (await ask(db.rpc('verify_cert', { p_code: code })))[0]; return (c ? `<div class="cheer">${lamp(1)}<div><h2>شهادة صحيحة</h2><p><b>${esc(c.name)}</b> أتمّ البرنامج في «${esc(c.cohort)}».</p><p>اعتمدها المدرّب ${esc(c.trainer)}، ${date(c.issued_at)}.</p></div></div>` : '<div class="res bad"><p>لا توجد شهادة معتمدة بهذا الرقم. تأكد من كتابته كاملًا.</p></div>') + f; });
};
FORM.verify = d => go('verify/' + val(d, 'code').toUpperCase().replace(/[^A-Z0-9]/g, ''));
P.privacy = () => ['الخصوصية', page('ماذا نحفظ ومن يراه؟', '', `<div class="stack"><div class="tbl st"><table><thead><tr><th scope="col">البيانات</th><th scope="col">أين تُحفظ</th><th scope="col">من يراها في المنصة</th></tr></thead><tbody>${[['تقدّمك بلا حساب', 'في متصفحك فقط', 'أنت'], ['تقدّمك مع حساب', 'في متصفحك وفي حسابك', 'أنت'], ['ملخص تقدّمك: الدروس والاختبارات ومجموع القياس وآخر نشاط', 'في حسابك', 'أنت ومدرّب الدورة التي انضممت إليها'], ['الواجب الذي سلّمته', 'في الدورة', 'أنت ومدرّب الدورة'], ['دفتر المحاسبة', 'في متصفحك، وفي حسابك إن اخترت ذلك', 'أنت وحدك'], ['شهادة اعتمدها مدرّبك', 'في الدورة', 'كل من يعرف رقم التحقق يرى الاسم والدورة والمدرّب والتاريخ']].map(r => `<tr><th scope="row">${r[0]}</th><td data-l="أين تُحفظ">${r[1]}</td><td data-l="من يراها">${r[2]}</td></tr>`).join('')}</tbody></table></div><p>تُحفظ بيانات الحسابات لدى خدمة Supabase في خادم بألمانيا. يستطيع المشرف التقني للمنصة الوصول إلى قاعدة البيانات عند الصيانة، فلا تكتب في الواجبات ما لا تريد حفظه خارج جهازك.</p><p>كلمة المرور محفوظة مشفّرة ولا يعرفها أحد. لا نستخدم إعلانات ولا أدوات تتبّع. ويمكنك حذف حسابك وكل بياناته من <a href="#account">صفحة الحساب</a>.</p></div>`)];

APP.wipeRemote = async () => { APP.S.uid = user?.id; if (user) { store(); await sync(true); } };
APP.signedIn = () => !!user;
APP.afterRender = badge;

/* ---------- البداية ---------- */
APP.start();
if (db) (async () => {
  try { const { data } = await db.auth.getSession(); if (data.session) { user = { id: data.session.user.id, email: data.session.user.email }; ready = true; badge(); await enter(data.session.user); } } catch (e) { console.warn(e); }
  ready = true; badge();
  if (/^#(account|class|join|t\/)/.test(location.hash) && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) render(true);
  db.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && user && !leaving) setTimeout(() => location.reload()); });
})();
})();
