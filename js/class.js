/* الحسابات والمزامنة والدورات. تعمل المنصة كاملة بدون هذا الملف إذا انقطع الاتصال. */
(() => {
'use strict';
const { $, $$, esc, P, ACT, page, toast, save, store, render, go, C, PASS, LN, lid, full, passed, sum, dkey, dl, lamp, FORM, modal, sure, todo } = APP;
// مفتاح عام مخصص للمتصفح. الحماية في صلاحيات قاعدة البيانات.
const URL_ = 'https://pmlrkawjoyyxtibcxprx.supabase.co', PUB = 'sb_publishable_Le7DvBD-t7yeDpn5ahaFEA_vJKrDxCa';
let db = null; // تُحمَّل مكتبة الحسابات بعد ظهور الصفحة
let user = null, ready = false, rev = null, seen = '', state = 'idle', lastSync = 0, leaving = false, shownCode = null;
let team = null, groups = [], waiting = 0;
// آخر ما عرفناه عن صاحب الحساب، فتظهر صفحته فورًا قبل وصول الرد
const MEK = 'tazkiya:me'; let hint = null;
try { if (localStorage.getItem('tazkiya-auth')) hint = JSON.parse(localStorage.getItem(MEK) || 'null'); } catch { /* مخزن تالف */ }
let mine = hint?.mine || { cohorts: [], subs: [], certs: [] };
const me = () => user?.role ? user : hint;
const keep = () => { if (user?.role) { hint = { id: user.id, role: user.role, approved: user.approved, super: user.super, org: user.org, mine }; try { localStorage.setItem(MEK, JSON.stringify(hint)); } catch { /* تظهر بعد الرد */ } } };
const seenHtml = new Map();
const SITE = location.origin + location.pathname;

const MSG = {
  mfa: 'أكمل التحقق بخطوتين أولًا. سجّل الخروج ثم ادخل من جديد.', mfa_stop: 'لم يكتمل الدخول، لأن الرمز لم يُدخل.', mfa_verification_failed: 'الرمز غير صحيح أو انتهى وقته. اكتب الرمز الظاهر الآن.', mfa_challenge_expired: 'انتهى وقت الرمز. اكتب الرمز الظاهر الآن.', google: 'لم يكتمل الدخول بجوجل. حاول مرة أخرى.', confirm: 'اكتب كلمة «حذف» للتأكيد.', common: 'كلمة المرور هذه شائعة ومكشوفة في تسريبات معروفة. اختر غيرها.', invalid_credentials: 'البريد أو كلمة المرور غير صحيحة.', exists: 'هذا البريد مسجّل. ادخل بكلمة مرورك، أو استرجعها برمز الاسترجاع.', email: 'اكتب بريدًا صحيحًا، مثل name@example.com.', name: 'اكتب اسمك.',
  password: 'اختر كلمة مرور من 8 أحرف على الأقل، لا يسهل تخمينها.', weak_password: 'اختر كلمة مرور من 8 أحرف على الأقل، لا يسهل تخمينها.', same_password: 'اختر كلمة مرور غير الحالية.', code: 'البريد أو رمز الاسترجاع غير صحيح.',
  slow: 'محاولات كثيرة. انتظر ساعة ثم حاول مجددًا.', over_request_rate_limit: 'محاولات كثيرة. انتظر دقائق ثم حاول مجددًا.', bad_code: 'لا توجد دورة بهذا الرمز. تأكد منه مع مدرّبك.', own_cohort: 'هذه دورتك أنت، ولا يمكنك الانضمام إليها متدرّبًا.',
  has_cohorts: 'عند المدرّب دورات. يحذفها أولًا قبل إلغاء تعيينه.', other_org: 'هذه الدورة تابعة لجهة أخرى. سجّل فيها بحساب من رابطها.', slug_taken: 'هذا الرابط مستخدم لجهة أخرى. اختر غيره.', bad_slug: 'اكتب الرابط بأحرف إنجليزية صغيرة وأرقام، من حرفين إلى ثلاثين.', org_name: 'اكتب اسم الجهة.', org_closed: 'التسجيل مغلق في هذه الجهة الآن.', pending: 'حسابك بانتظار الموافقة.', staff_account: 'حسابك لإدارة المنصة، والانضمام للمتدرّبين فقط.', staff_self: 'لا يُحذف حساب المدرّب أو المسؤول من هنا.', not_allowed: 'لا تسمح صلاحيتك بهذا الإجراء.', not_staff: 'هذه الصفحة للمسؤولين فقط.',
  too_many_refs: 'وصلت مكتبة المراجع إلى الحد الأعلى، وهو 100.', bad_file: 'اختر ملف PDF أو TXT.', big_file: 'الملف أكبر من 150 ميغابايت.', job: 'انتظر حتى يكتمل استخراج المرجع الحالي.', load: 'تعذّر تحميل أداة قراءة الصفحات. تحقق من الاتصال وحاول ثانية.',
  too_many_resources: 'وصلت مكتبة الدورة إلى الحد الأعلى، وهو 200. احذف شيئًا قديمًا أولًا.', bad_url: 'اكتب رابطًا كاملًا يبدأ بـ https.', not_ready: 'لم يُفعَّل المساعد بعد.', ai_limit: 'وصلت إلى حد الأسئلة اليومي، المذكور تحت السؤال. عُد غدًا.', busy: 'المساعد مشغول الآن، أو انتهى حدّه المجاني اليوم. حاول لاحقًا.', unsure: 'لم أصل إلى جواب موثّق من المراجع. أعد صياغة السؤال.', key: 'مفتاح المساعد غير صالح. أخبر مطوّر المنصة.', short: 'اكتب سؤالًا أوضح.',
  closed: 'أغلق المدرّب التسجيل في هذه الدورة.', full: 'اكتمل عدد هذه الدورة.', too_many_cohorts: 'وصلت إلى الحد الأعلى، وهو 30 دورة. احذف دورة قديمة أولًا.', not_finished: 'لم يكمل المتدرّب الوحدات الثماني بعد.', not_member: 'لم تعد عضوًا في هذه الدورة.', auth: 'انتهت جلستك. ادخل من جديد.'
};
const say = e => MSG[e?.code] || MSG[e?.message] || MSG[e?.error] || (!navigator.onLine || /fetch|network/i.test(e?.message || '') ? 'لا يوجد اتصال بالإنترنت. حاول بعد قليل.' : 'تعذّر إتمام الطلب. حاول مرة أخرى.');
const ask = async q => { const { data, error } = await q; if (error) throw error; return data; };
const account = async (body, fn = 'account') => {
  const t = (await db.auth.getSession()).data.session?.access_token;
  const r = await fetch(URL_ + '/functions/v1/' + fn, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok || j.error) throw j; return j;
};
const when = t => { const d = Math.floor((Date.now() - new Date(t)) / 864e5); return d <= 0 ? 'اليوم' : d === 1 ? 'أمس' : d === 2 ? 'قبل يومين' : d < 11 ? `قبل ${d} أيام` : d < 60 ? `قبل ${d} يومًا` : new Date(t).toLocaleDateString('ar-u-nu-latn-ca-gregory'); };
const date = t => new Date(t).toLocaleDateString('ar-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' });
const people = n => n === 0 ? 'لا متدرّبين بعد' : n === 1 ? 'متدرّب واحد' : n === 2 ? 'متدرّبان' : n < 11 ? `${n} متدرّبين` : `${n} متدرّبًا`;
const setUp = async (t, msg) => { try { await navigator.clipboard.writeText(t); toast(msg); } catch { prompt('انسخ من هنا:', t); } };

const av = n => `<span class="av" aria-hidden="true">${esc([...String(n).trim()][0] || '؟')}</span>`;
const firstName = n => String(n).trim().split(/\s+/)[0];
/* المنصة لا ترسل رسائل، فنجهّز النص ويرسله المسؤول بنفسه */
const tell = async (title, text, email) => {
  const r = modal(`<h2>${esc(title)}</h2><p class="mut">لا ترسل المنصة إشعارات. هذا نص جاهز، عدّله كما تريد ثم أرسله.</p><textarea id="tellt" class="short" aria-label="نص الرسالة">${esc(text)}</textarea><div class="row"><button class="btn" value="wa">أرسل بواتساب</button>${email ? '<button class="btn line" value="mail">أرسل بالبريد</button>' : ''}<button class="btn line" value="copy">انسخ النص</button><button class="btn text" value="">أغلق</button></div>`, 'wide');
  const ta = $('#tellt'); let t = text; ta.addEventListener('input', () => { t = ta.value; });
  const v = await r; if (v === 'wa') open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); if (v === 'mail') location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('منصة تزكية')}&body=${encodeURIComponent(t)}`; if (v === 'copy') setUp(t, 'نُسخ النص');
};
const welcome = (n, c) => `السلام عليكم ${firstName(n)}، قُبل طلبك في منصة تزكية${c ? ` وأُضفت إلى «${c}»` : ''}.\nافتح الرابط وابدأ بالدرس الأول، وهو دقائق قليلة:\n${SITE}`;

/* ---------- المزامنة ---------- */
const LOCAL = ['theme', 'people', 'uid', 'cert', 'fs', 'zoom', 'remind'];
const payload = () => { const o = { ...APP.S }; for (const k of LOCAL) delete o[k]; if (!o.jsync) delete o.weeks; if (!o.wsync) delete o.wird; return o; };
const merge = (a, b) => {
  const nw = (a.at || 0) >= (b.at || 0) ? a : b, od = nw === a ? b : a, m = { ...od, ...nw, at: Math.max(a.at || 0, b.at || 0) };
  for (const k of LOCAL) if (a[k] === undefined) delete m[k]; else m[k] = a[k];
  m.id = a.id; m.name = nw.name || od.name || ''; m.done = { ...b.done, ...a.done };
  m.quiz = { ...b.quiz }; for (const [k, v] of Object.entries(a.quiz || {})) if (!((m.quiz[k]?.s ?? -1) >= v.s)) m.quiz[k] = v;
  m.task = { ...od.task }; for (const [k, v] of Object.entries(nw.task || {})) if (v || !m.task[k]) m.task[k] = v;
  for (const k of ['cards', 'weeks', 'cal']) m[k] = { ...od[k], ...nw[k] };
  const wd = APP.wirdMerge(nw, od); if (wd) m.wird = wd;
  m.trips = { ...b.trips }; for (const [k, v] of Object.entries(a.trips || {})) m.trips[k] = [...new Set([...(m.trips[k] || []), ...v])];
  for (const k of ['pre', 'post', 'finished']) m[k] = nw[k] || od[k];
  return m;
};
const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
const summary = () => { const S = APP.S; return { user_id: user.id, lessons: C.reduce((n, u) => n + u.lessons.filter((_, i) => S.done[lid(u, i)]).length, 0), units: C.filter(full).length, tasks: C.filter(u => (S.task[u.id] || '').trim()).length, quiz: Object.fromEntries(C.filter(u => S.quiz[u.id]).map(u => [u.id, S.quiz[u.id].s])), pre: S.pre ? sum(S.pre) : null, post: S.post ? sum(S.post) : null }; };
let busy = null, again = false, timer = 0;
const badge = () => { const a = $('#acct'); if (!a) return; const bn = $('#bname'); if (bn) bn.textContent = orgNow()?.name || 'منصة تزكية'; const nm = (APP.S.name || 'حسابي').trim().split(' ')[0]; a.classList.toggle('in', !!user); a.innerHTML = user ? `<i aria-hidden="true">${esc([...nm][0] || '')}</i><span>${esc(nm)}</span>` : 'دخول'; if (user) a.setAttribute('aria-label', 'حسابي: ' + nm); else a.removeAttribute('aria-label'); a.dataset.s = user ? state : ''; const l = $('#syncline'); if (l) l.textContent = syncText(); };
const syncText = () => user?.approved === false ? 'تقدّمك محفوظ في هذا الجهاز، وسيُحفظ في حسابك بعد الموافقة عليه.' : state === 'sync' ? 'جارٍ الحفظ في حسابك…' : state === 'off' ? 'تعذّر الحفظ في حسابك الآن. تقدّمك محفوظ في هذا الجهاز، وسنعيد المحاولة.' : 'تقدّمك محفوظ في حسابك.';
async function run(replace) {
  const uid = user.id;
  for (let i = 0; i < 4; i++) {
    if (rev === null || replace) {
      const row = await ask(db.from('progress').select('data,rev').eq('user_id', uid).maybeSingle());
      if (user?.id !== uid) return;
      rev = row ? row.rev : 0;
      if (row && !replace) {
        const before = canon(APP.S), m = merge(APP.S, APP.blankFill(row.data)); seen = canon(row.data);
        if (canon(m) !== before) { APP.S = m; store(); if (/^(|#home|#path|#cert|#tools|#journal|#measure|#account|#daily.*)$/.test(location.hash) && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) render(true); }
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
  if (!user || user.approved === false) return Promise.resolve();
  if (busy) { again = true; return busy; }
  state = 'sync'; badge();
  return busy = run(replace).then(() => { state = 'ok'; lastSync = Date.now(); }, e => { state = 'off'; console.warn('sync', e?.message || e); clearTimeout(timer); timer = setTimeout(sync, 30000); }).finally(() => { busy = null; badge(); if (again) { again = false; sync(); } });
}
APP.onSave = () => { if (user) { clearTimeout(timer); timer = setTimeout(sync, 1200); } };
addEventListener('online', () => sync());
document.addEventListener('visibilitychange', () => { if (!user) return; if (document.hidden) { clearTimeout(timer); sync(); } else if (Date.now() - lastSync > 60000) { rev = null; sync(); loadMine(); } });

/* المدرّب يدير دوراته. مسؤول الجهة يدير حسابات جهته أيضًا. المشرف العام والمطوّر يديران كل الجهات. */
const isStaff = () => !!me()?.role && me().role !== 'trainee', teaches = () => /^(trainer|manager|developer)$/.test(me()?.role), boss = () => me()?.role === 'developer' || !!me()?.super, runs = () => boss() || me()?.role === 'manager';
const ORGK = 'tazkiya:org'; let guestOrg = null; try { guestOrg = JSON.parse(localStorage.getItem(ORGK) || 'null'); } catch { /* مخزن تالف */ }
APP.orgName = () => me()?.org?.name;
const orgNow = () => me()?.org || (user ? null : guestOrg);
const learning = () => me()?.role === 'trainee' && me().approved ? mine.cohorts : [];
const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || !!$('dialog[open]');
/* جديد المدرّب: ملاحظة على واجب أو رسالة للدورة لم يفتحها المتدرّب بعد */
const ntKey = c => c.notice.length + ':' + c.notice.slice(0, 40);
const newFb = s => s.reviewed_at && Date.parse(s.reviewed_at) > (APP.S.seenFb || 0), newNt = c => c.notice && APP.S.seenNt?.[c.id] !== ntKey(c);
const unseen = () => learning().length ? mine.subs.filter(newFb).length + learning().filter(newNt).length : 0;
const markSeen = c => { const S = APP.S, fb = Math.max(S.seenFb || 0, ...mine.subs.filter(s => s.reviewed_at).map(s => Date.parse(s.reviewed_at))); if (fb === (S.seenFb || 0) && !newNt(c)) return; S.seenFb = fb; S.seenNt = { ...S.seenNt, [c.id]: ntKey(c) }; save(); APP.drawNav(); };
async function loadMe() {
  const id = user.id, p = await ask(db.from('profiles').select('name,role,approved,super,org:orgs(id,slug,name)').eq('id', id).single()); if (user?.id !== id) return;
  const was = user.approved; user.pname = p.name; user.role = p.role; user.approved = p.approved; user.super = p.super; user.org = p.org;
  keep(); db.rpc('my_recovery').then(r => { if (user?.id === id && r.data?.[0]) { user.rec = r.data[0]; if (/^(|#home|#account)$/.test(location.hash) && !typing()) render(true); } }, () => {}); if (was === false && p.approved) { toast('قُبل طلبك. أهلًا بك'); rev = null; sync(); }
}
const scope = () => { const [p, o] = args(); return p === 'staff' && o && o !== me()?.org?.id ? o : ''; };
const teamReq = {};
const loadTeam = (o = '') => teamReq[o] = teamReq[o] || getTeam(o).finally(() => { delete teamReq[o]; });
async function getTeam(o) {
  if (!runs()) return; const id = user.id, a = o ? { p_org: o } : {}, [t, g] = await Promise.all([ask(db.rpc('staff_users', a)), ask(db.rpc('staff_cohorts', a))]); if (user?.id !== id) return;
  if (!o) { waiting = t.filter(x => !x.approved).length; APP.drawNav(); } if (scope() === o) { team = t; groups = g; }
}
let orgs = [];
/* حالة المساعد تُسأل مرة في الجلسة */
const RES = 'id,cohort_id,unit,kind,title,url'; let ai = null, aiReq = null;
const loadAi = (again) => { if (!user?.approved || (ai && !again) || aiReq) return; const id = user.id; aiReq = account({ action: 'status' }, 'assistant').then(r => { if (user?.id === id) { ai = r; APP.drawNav(); APP.fab(); if (/^#ask$/.test(location.hash) && !typing()) render(true); } }, () => { if (/^#ask$/.test(location.hash)) { ai = { ready: false }; render(true); ai = null; } }).finally(() => { aiReq = null; }); };
APP.api = {
  say: e => say(e), ai: () => !ready || !db ? null : !user?.approved ? { guest: true } : (ai || loadAi(), ai && { ...ai, dev: user.role === 'developer' }),
  ask: async (q, prev) => { const r = await account({ q, prev }, 'assistant'); if (ai && r.left != null) ai.left = r.left; return r; },
  find: q => account({ action: 'find', q }, 'assistant'), in: () => !!user, teach: () => teaches(), live: (...a) => live(...a),
  refs: async () => (await ask(db.from('refs').select('id,org_id,owner,kind,title,author,topic,url,pages,total,core').order('created_at', { ascending: false }))).filter(x => x.core || x.org_id === user.org?.id).map(x => ({ ...x, mine: !x.core && (x.owner === user.id || runs()) })),
  page: async (id, n) => { const [[b], [p]] = await Promise.all([ask(db.from('refs').select('id,title,author,url,total').eq('id', id).not('core', 'is', null)), ask(db.from('ref_pages').select('n,label,body').eq('ref_id', id).eq('n', n))]); return { b, p }; },
  pageOf: async (id, label) => (await ask(db.from('ref_pages').select('n').eq('ref_id', id).eq('label', label)))[0]?.n, findIn: (ref, q) => account({ action: 'find', ref, q }, 'assistant'),
  addRef: async r => ask(db.from('refs').insert(r).select('id,title').single()), delRef: id => ask(db.from('refs').delete().eq('id', id)),
  refPages: async id => { const L = []; for (let i = 0; ; i += 1000) { const r = await ask(db.from('ref_pages').select('n').eq('ref_id', id).order('n').range(i, i + 999)); L.push(...r.map(x => x.n)); if (r.length < 1000) return L; } },
  sendPages: async (ref, pages, total, scanned) => { for (let i = 0; i < pages.length; i += 20) await account({ action: 'pages', ref, pages: pages.slice(i, i + 20), total, scanned }, 'assistant'); },
  text: async id => (await ask(db.from('resources').select('body').eq('id', id).single())).body, delRes: id => ask(db.from('resources').delete().eq('id', id))
};
APP.askBand = () => ai?.ready && user?.approved ? '<a class="askband" href="#ask"><span><b>لم تتضح لك نقطة؟</b>اسأل المساعد الذكي، ويجيبك من الدروس والكتب مع المرجع.</span><span class="btn lit">اسأل</span></a>' : '';
/* ما أضافه المدرّب لهذه الوحدة، ورابط المساعد */
APP.unitExtra = id => { const ids = new Set(learning().map(c => c.id)), L = (mine.res || []).filter(r => r.unit === +id && ids.has(r.cohort_id)); return `${L.length ? `<section class="stack"><h2>من مدرّبك لهذه الوحدة</h2>${APP.library(L)}</section>` : ''}${APP.askBand()}`; };
async function loadOrgs() { if (boss()) { orgs = await ask(db.rpc('org_overview')); APP.drawNav(); } }
APP.navs = () => {
  const role = me()?.role;
  if (role === 'trainee') return { badge: { class: unseen() }, ...(ai?.ready ? { nav: [['home', 'الرئيسية'], ['wird', 'وردي'], ['daily', 'بطاقة اليوم'], ['path', 'المسار'], ['tools', 'أدواتي'], ['class', 'دورتي'], ['journey', 'الرحلة'], ['ask', 'المساعد الذكي'], ['refs', 'المراجع'], ['cert', 'الشهادة'], ['search', 'بحث']] } : {}) };
  if (!role) return;
  const A = [boss() && ['orgs', 'الجهات', 'الجهات'], teaches() && ['class', 'لوحة المدرّب', 'اللوحة'], runs() && ['staff', 'الحسابات والطلبات', 'الحسابات'], ['path', 'المنهج', 'المنهج'], ['home', 'الرئيسية', 'الرئيسية'], ['daily', 'بطاقة اليوم', 'البطاقة'], ['wird', 'وردي', 'وردي'], !boss() && ['journey', 'المواقف', 'المواقف'], ['tools', 'الأدوات', 'الأدوات'], ['refs', 'المراجع', 'المراجع']].filter(Boolean);
  return { badge: { staff: waiting, orgs: orgs.filter(o => o.id !== me().org?.id).reduce((a, o) => a + o.pending, 0) }, nav: [...A.map(x => [x[0], x[1]]), ['search', 'بحث']], tabs: A.slice(0, 5).map(x => [x[0], x[2]]) };
};
async function loadMine() {
  if (!user) return; const id = user.id; await loadMe(); if (user?.id !== id) return; loadTeam().catch(() => {}); loadOrgs().catch(() => {});
  const [cohorts, subs, certs, offers, res] = await Promise.all([
    ask(db.from('cohorts').select('id,owner,name,code,notice,goal_unit,goal_date,plan_start,plan_days,open,listed,created_at,trainer:profiles!cohorts_owner_fkey(name),members(count)').order('created_at', { ascending: false })),
    ask(db.from('submissions').select('cohort_id,unit,answer,status,feedback,reviewed_at').eq('user_id', id)), ask(db.from('certs').select('code,name,cohort_name,trainer_name,issued_at').eq('user_id', id).order('issued_at', { ascending: false })), user.role === 'trainee' && user.approved ? ask(db.rpc('open_cohorts')) : [], user.role === 'trainee' && user.approved ? ask(db.from('resources').select(RES).order('created_at')) : []]);
  if (user?.id !== id) return; const old = JSON.stringify(mine); mine = { cohorts: cohorts.map(planned), subs, certs, offers, res }; loadAi(); keep(); APP.drawNav();
  if (old !== JSON.stringify(mine) && /^(|#home)$/.test(location.hash) && !typing()) render(true);
  const c = certs[0] && { code: certs[0].code, name: certs[0].name, cohort: certs[0].cohort_name, trainer: certs[0].trainer_name }; if (JSON.stringify(c) !== JSON.stringify(APP.S.cert)) { if (c) APP.S.cert = c; else delete APP.S.cert; store(); }
}

/* تبديل الحساب: لكل مستخدم مخزنه في هذا المتصفح */
const slot = id => APP.KEY + ':' + id;
async function enter(u) {
  const how = u.app_metadata?.providers || ['email'];
  user = { id: u.id, email: u.email, pname: null, google: how.includes('google'), pass: how.includes('email'), mfa: !!u.factors?.some(f => f.status === 'verified') }; rev = null; seen = '';
  const S = APP.S; let old = null; try { old = JSON.parse(localStorage.getItem(slot(u.id)) || 'null'); } catch { /* مخزن تالف */ }
  if (S.uid !== u.id) {
    if (S.uid) { try { localStorage.setItem(slot(S.uid), JSON.stringify(S)); } catch { /* الحساب يحفظه */ } APP.S = { ...(old ? APP.blankFill(old) : APP.blank()), theme: S.theme }; }
    else if (old) APP.S = merge(S, APP.blankFill(old));
    APP.S.uid = u.id; store();
  }
  try { await loadMe(); if (!APP.S.name) { APP.S.name = user.pname; store(); } APP.drawNav(); } catch { /* نكمل دون اتصال */ }
  await Promise.all([sync(), loadMine().catch(() => {})]);
}
async function leave(forget) {
  leaving = true; clearTimeout(timer); const id = user.id, theme = APP.S.theme;
  if (forget) localStorage.removeItem(slot(id)); else { await sync(); while (busy) await busy; try { localStorage.setItem(slot(id), JSON.stringify(APP.S)); } catch { /* محفوظ في الحساب */ } }
  await db.auth.signOut({ scope: 'local' }).catch(() => {});
  localStorage.removeItem(MEK); hint = null; seenHtml.clear(); user = null; team = null; groups = []; orgs = []; ai = null; APP.clearChat(); APP.fab(); waiting = 0; board = null; staffCode = null; mine = { cohorts: [], subs: [], certs: [] }; state = 'idle'; APP.S = { ...APP.blank(), theme }; store(); leaving = false; badge();
}

/* ---------- عرض يُحمَّل من الخادم ---------- */
const live = (tab, title, lead, load, after) => { const h = location.hash, old = seenHtml.get(h); return [tab, page(title, lead, `<div id="live" class="stack"${old ? ' inert' : ''}>${old || '<div class="sk" role="status"><span class="vh">جارٍ التحميل</span><i></i><i></i><i></i></div>'}</div>`), async () => {
  const box = $('#live');
  try { const r = await load(box); if (location.hash === h && box.isConnected) { if (r !== old) { box.innerHTML = r; if (!old) APP.motion(box); } box.inert = false; if (user) seenHtml.set(h, r); after?.(); } } catch (e) { if (box.isConnected) { box.inert = false; box.innerHTML = `<div class="res bad stack"><p>${say(e)}</p><div class="row"><button class="btn" data-act="reload">أعد المحاولة</button></div></div>`; } }
}]; };
ACT.reload = () => render(true);
const args = () => location.hash.slice(1).split('/').map(decodeURIComponent);
const offline = () => ['غير متاح', page('الحسابات غير متاحة الآن', 'لم يُحمَّل جزء الحسابات. حدّث الصفحة، وتبقى الدروس وتقدّمك المحفوظ هنا متاحين.', '<button class="btn" onclick="location.reload()">حدّث الصفحة</button>')];
const loading = t => [t, page(t, '', '<p class="mut wait">جارٍ التحميل…</p>')];
const F = (label, name, type, extra = '') => `<label class="f">${label}<input name="${name}" type="${type}" ${extra}></label>`;
const err = '<p class="err" role="alert" hidden></p>';

/* ---------- الدخول بجوجل: يظهر الزر وحده عندما يُفعَّل في إعدادات الخادم ---------- */
const GK = 'tazkiya:g', GLOGO = '<svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.500 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M47 24.600c0-1.600-.2-3.100-.4-4.600H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.800 47 24.600z"/><path fill="#FBBC05" d="M10.500 28.600A14.500 14.500 0 0 1 10.500 19.400l-8-6.200a24 24 0 0 0 0 21.600z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.400-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>';
let gOn = false; try { gOn = localStorage.getItem(GK) === '1'; } catch { /* يُسأل الخادم */ }
const inApp = /FBAN|FBAV|Instagram|; wv\)/i.test(navigator.userAgent); // جوجل يمنع الدخول من متصفحات التطبيقات
const askGoogle = async () => { try { const v = !!(await (await fetch(URL_ + '/auth/v1/settings', { headers: { apikey: PUB } })).json()).external?.google; if (v === gOn) return; gOn = v; localStorage.setItem(GK, v ? '1' : '0'); if (/^#account/.test(location.hash) && !typing() && !shownCode) render(true); } catch { /* يبقى الدخول بالبريد */ } };
const gBtn = () => !gOn || inApp ? '' : `<button type="button" class="gbtn" data-act="google">${GLOGO}<span>المتابعة بحساب Google</span></button><p class="or"><span>أو بالبريد</span></p>`;
ACT.google = async b => { b.disabled = true; const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: SITE, queryParams: { prompt: 'select_account' } } }).catch(error => ({ error })); if (error) { b.disabled = false; toast(say(error)); } };

/* ---------- التحقق بخطوتين لحسابات الإدارة ---------- */
const codeField = '<label class="f">الرمز من تطبيق المصادقة<input id="otp" class="bigotp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr" required></label>';
const askCode = async (html, bad) => {
  const r = modal(`${html}${codeField}${bad ? `<p class="err" role="alert">${bad}</p>` : ''}<div class="row"><button class="btn" value="ok">تحقّق</button><button class="btn text" value="" formnovalidate>إلغاء</button></div>`);
  const i = $('#otp'); let v = ''; i.focus(); i.addEventListener('input', () => { v = i.value = i.value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''); });
  return await r ? v : '';
};
const verify2 = async (id, html) => { for (let bad = ''; ;) { const c = await askCode(html, bad); if (!c) return false; const { error } = await db.auth.mfa.challengeAndVerify({ factorId: id, code: c }); if (!error) return true; bad = say(error); } };
const gate = async () => {
  const a = await ask(db.auth.mfa.getAuthenticatorAssuranceLevel()); if (a.nextLevel !== 'aal2' || a.currentLevel === 'aal2') return true;
  const f = (await ask(db.auth.mfa.listFactors())).totp[0]; if (!f || await verify2(f.id, '<h2>خطوة ثانية للتأكد</h2><p class="mut">افتح تطبيق المصادقة على هاتفك واكتب الرمز الظاهر.</p>')) return true;
  leaving = true; await db.auth.signOut({ scope: 'local' }).catch(() => {}); leaving = false; return false;
};
ACT.mfaon = async b => {
  b.disabled = true;
  try {
    for (const f of (await ask(db.auth.mfa.listFactors())).all) if (f.status !== 'verified') await db.auth.mfa.unenroll({ factorId: f.id });
    const d = await ask(db.auth.mfa.enroll({ factorType: 'totp', issuer: 'Tazkiya', friendlyName: 'tz-' + Date.now() }));
    const done = await verify2(d.id, `<h2>فعّل التحقق بخطوتين</h2><ol class="mfasteps"><li>ثبّت تطبيق مصادقة على هاتفك، مثل Google Authenticator.</li><li>امسح هذه الصورة به، أو <a href="${esc(d.totp.uri)}">افتحها في التطبيق</a> إن كنت على الهاتف نفسه.</li><li>احفظ المفتاح في مكان آمن، فهو طريقك إن ضاع هاتفك.</li></ol><img class="qr" width="190" height="190" alt="رمز المسح لتطبيق المصادقة" src="${esc(d.totp.qr_code)}"><output class="olink" dir="ltr">${esc(d.totp.secret)}</output>`);
    if (!done) { await db.auth.mfa.unenroll({ factorId: d.id }); return; }
    user.mfa = true; toast('فُعّل التحقق بخطوتين'); render(true);
  } catch (e) { toast(say(e)); } finally { if (b.isConnected) b.disabled = false; }
};
ACT.mfaoff = async b => { if (!(await sure('يعود حسابك إلى كلمة المرور وحدها، وهي أضعف. هل تتابع؟', 'أوقفه'))) return; b.disabled = true; try { for (const f of (await ask(db.auth.mfa.listFactors())).totp) await ask(db.auth.mfa.unenroll({ factorId: f.id })); await db.auth.refreshSession(); user.mfa = false; toast('توقّف التحقق بخطوتين'); render(true); } catch (e) { toast(say(e)); b.disabled = false; } };
// التأكد من كلمة المرور بجلسة منفصلة، فلا تتغير جلستك الحالية
const proof = async password => { const c = window.supabase.createClient(URL_, PUB, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'tz-proof' } }); await ask(c.auth.signInWithPassword({ email: user.email, password })); c.auth.signOut({ scope: 'local' }).catch(() => {}); };

/* ---------- الحساب ---------- */
const codeBox = () => `<div class="codecard stack"><h2>احفظ رمز الاسترجاع الآن</h2><p>هذا هو الطريق الوحيد لاستعادة حسابك إذا نسيت كلمة المرور. لن يظهر مرة أخرى.</p><output class="bigcode" dir="ltr">${shownCode}</output><div class="row"><button class="btn lit" data-act="copyrec">انسخ الرمز</button><button class="btn line" data-act="saverec">نزّله في ملف</button><button class="btn line" data-act="recdone">حفظته، أكمل</button></div></div>`;
const perks = (t, L) => `<aside class="perks"><div class="plamp">${lamp(1)}</div><h2>${t}</h2><ol>${L.map(x => `<li>${x}</li>`).join('')}</ol></aside>`;
const PERK = () => perks('ماذا يعطيك الحساب؟', ['تكمل من حيث توقّفت على أي جهاز.', 'يتابعك مدرّب ويراجع واجباتك.', 'تستلم شهادة يمكن التحقق منها.']), STEPS = () => perks('ماذا يحدث بعد الطلب؟', ['يصل طلبك إلى مسؤول الجهة.', 'يوافق عليه ويضيفك إلى دورة.', 'تدخل وتبدأ أول درس.']);
P.account = mode => {
  if (!ready) return loading('حسابي'); if (!db) return offline();
  if (shownCode) return ['رمز الاسترجاع', page('احفظ رمزك', 'خطوة واحدة قبل المتابعة.', codeBox())];
  const inv = sessionStorage.getItem('tz-join'), lead = inv ? 'سجّل لتنضم إلى الدورة.' : 'يحفظ الحساب تقدّمك على كل أجهزتك، ويصلك بمدرّبك. مجاني.';
  if (!user) {
    if (db) askGoogle();
    const tabs = `<div class="segtabs" role="navigation" aria-label="الحساب"><a href="#account"${!mode ? ' aria-current="page"' : ''}>دخول</a><a href="#account/new"${mode === 'new' ? ' aria-current="page"' : ''}>حساب جديد</a></div>`;
    const em = F('البريد الإلكتروني', 'email', 'email', 'dir="ltr" autocomplete="email" required maxlength="200"');
    if (mode === 'new') return ['حساب جديد', page(`اطلب حسابًا${guestOrg && !inv ? ` في «${esc(guestOrg.name)}»` : ''}`, inv ? 'سجّل من هنا، وتُضاف إلى الدورة عند الموافقة على طلبك.' : 'يراجع المسؤول طلبك، ثم يُفعَّل حسابك.', `<div class="authw"><div class="auth">${tabs}<form class="panel stack" data-form="signup">${gBtn()}${F('الاسم كما يظهر لمدرّبك وفي الشهادة', 'name', 'text', `maxlength="60" autocomplete="name" required value="${esc(APP.S.name)}"`)}${em}${F('كلمة المرور، 8 أحرف على الأقل', 'password', 'password', 'dir="ltr" autocomplete="new-password" minlength="8" maxlength="72" required')}${err}<button class="btn big">أرسل الطلب</button><p class="mut">يرى مسؤول الجهة اسمك وبريدك، ويرى مدرّبك ومطوّر المنصة ملخص تقدّمك والواجب الذي تسلّمه، ولا يرى دفتر المحاسبة. <a href="#privacy">ماذا نحفظ ومن يراه؟</a></p></form></div>${STEPS()}</div>`)];
    if (mode === 'reset') return ['استرجاع الحساب', page('استرجع حسابك', 'استخدم رمز الاسترجاع الذي حفظته عند إنشاء الحساب.', `<div class="authw"><div class="auth"><form class="panel stack" data-form="reset">${em}${F('رمز الاسترجاع', 'code', 'text', 'dir="ltr" autocomplete="off" required maxlength="40"')}${F('كلمة المرور الجديدة', 'password', 'password', 'dir="ltr" autocomplete="new-password" minlength="8" maxlength="72" required')}${err}<button class="btn big">غيّر كلمة المرور</button><p><a href="#account">عد إلى الدخول</a></p></form></div>${PERK()}</div>`)];
    return ['دخول', page('ادخل إلى حسابك', lead, `<div class="authw"><div class="auth">${tabs}<form class="panel stack" data-form="login">${gBtn()}${em}${F('كلمة المرور', 'password', 'password', 'dir="ltr" autocomplete="current-password" required maxlength="72"')}${err}<button class="btn big">ادخل</button><p><a href="#account/reset">نسيت كلمة المرور؟</a></p></form></div>${PERK()}</div>`)];
  }
  askGoogle();
  const nm = APP.S.name || 'حسابي', item = (id, t, st, body, open) => `<details class="set" id="${id}"${open ? ' open' : ''}><summary><b>${t}</b><span class="st">${st}</span></summary><div class="stack">${body}</div></details>`;
  const ROWS = [
    isStaff() && item('s-mfa', 'التحقق بخطوتين', user.mfa ? '<span class="pill ok">مفعّل</span>' : '<span class="pill sent">غير مفعّل</span>', user.mfa ? '<p class="mut">لا يدخل أحد إلى حسابك بكلمة المرور وحدها.</p><div class="row"><button class="btn line" data-act="mfaoff">أوقفه</button></div>' : '<p class="mut">حسابك يصل إلى بيانات المتدرّبين. أضف رمزًا من هاتفك إلى كلمة المرور، فلا يكفي أن يعرفها أحد ليدخل.</p><div class="row"><button class="btn" data-act="mfaon">فعّله الآن</button></div>', !user.mfa),
    (gOn || user.google) && item('s-google', 'الدخول بجوجل', user.google ? '<span class="pill ok">مرتبط</span>' : 'غير مرتبط', user.google ? `<p class="mut">تدخل بزر «المتابعة بحساب Google» بلا كلمة مرور.</p>` : `<p class="mut">سجّل الخروج، ثم اضغط «المتابعة بحساب Google» واختر <bdi>${esc(user.email)}</bdi>. يرتبط بحسابك هذا نفسه، ويبقى تقدّمك كما هو.</p>`),
    item('s-pass', 'كلمة المرور', user.google && !user.pass ? 'لم تُضف' : '', `<form class="stack" data-form="newpass">${user.google ? `<p class="mut">حسابك مرتبط بجوجل وتدخل به.${user.pass ? ' وله كلمة مرور أيضًا. إن لم تضعها أنت فغيّرها الآن.' : ' يمكنك إضافة كلمة مرور للدخول بالبريد أيضًا.'}</p>` : F('الحالية', 'old', 'password', 'dir="ltr" autocomplete="current-password" required')}${F('الجديدة، 8 أحرف على الأقل', 'password', 'password', 'dir="ltr" autocomplete="new-password" minlength="8" maxlength="72" required')}${err}<div class="row"><button class="btn">غيّر كلمة المرور</button></div></form>`),
    item('rec', 'رمز الاسترجاع', user.rec ? '<span class="pill sent">راجعه</span>' : '', `${user.rec ? `<p class="note">أصدر ${esc(user.rec.by_name)} رمزًا لحسابك يوم ${date(user.rec.at)}. إن لم تطلبه فغيّر كلمة المرور وأصدر رمزًا جديدًا.</p>` : ''}<p class="mut">تستعيد به حسابك إذا نسيت كلمة المرور. إذا ضاع فأصدر رمزًا جديدًا، ويبطل القديم.</p><div class="row"><button class="btn line" data-act="newrec">أصدر رمزًا جديدًا</button></div>`, !!user.rec),
    item('s-dev', 'الأجهزة الأخرى', '', '<p class="mut">دخلت من جهاز ليس لك ونسيت الخروج؟ أغلق حسابك هناك من هنا.</p><div class="row"><button class="btn line" data-act="outall">اخرج من الأجهزة الأخرى</button></div>'),
    !isStaff() && item('s-del', 'حذف الحساب', '', `<form class="stack" data-form="delacct"><p>يُحذف حسابك وتقدّمك وواجباتك المسلَّمة وشهاداتك المعتمدة نهائيًا. لا يمكن التراجع.</p>${user.google ? F('اكتب كلمة «حذف» للتأكيد', 'word', 'text', 'autocomplete="off" required maxlength="10"') : F('اكتب كلمة المرور للتأكيد', 'password', 'password', 'dir="ltr" autocomplete="current-password" required')}${err}<div class="row"><button class="btn danger">احذف حسابي نهائيًا</button></div></form>`)].filter(Boolean).join('');
  return ['حسابي', page('حسابي', 'معلوماتك، وحماية حسابك.', `<section class="panel idc"><i class="ava" aria-hidden="true">${esc([...nm.trim()][0] || '')}</i><div><h2>${esc(nm)}</h2><p class="mut"><bdi>${esc(user.email)}</bdi></p><p>${me() ? `<span class="pill ok">${roleOf(me())}</span> ` : ''}${esc(user.org?.name || '')}</p></div><button class="btn line" data-act="out">سجّل الخروج</button><p id="syncline" role="status">${syncText()}</p></section>
  <div class="split acc"><section class="stack"><h2>معلوماتك</h2><form class="panel stack" data-form="name">${F('الاسم كما يظهر لمدرّبك وفي الشهادة', 'name', 'text', `maxlength="60" required value="${esc(APP.S.name)}"`)}<div class="row"><button class="btn">احفظ الاسم</button></div></form><label class="opt card"><input type="checkbox" id="jsync"${APP.S.jsync ? ' checked' : ''}><span>احفظ دفتر المحاسبة في حسابي أيضًا<br><small class="mut">مغلق: يبقى الدفتر في هذا الجهاز وحده. في الحالتين لا يراه مدرّبك.</small></span></label></section>
  <section class="stack"><h2>الدخول والحماية</h2><div class="sets">${ROWS}</div></section></div>`)];
};
ACT.copyrec = () => setUp(shownCode, 'نُسخ الرمز. احفظه في مكان آمن');
ACT.saverec = () => { const u = URL.createObjectURL(new Blob([`منصة تزكية\nرمز استرجاع الحساب: ${shownCode}\nالبريد: ${user?.email || ''}\n`], { type: 'text/plain;charset=utf-8' })); dl(u, 'tazkiya-recovery.txt'); setTimeout(() => URL.revokeObjectURL(u), 5000); };
const after = () => { const j = !isStaff() && sessionStorage.getItem('tz-join'); if (!j) sessionStorage.removeItem('tz-join'); go(j && user?.approved ? 'join/' + j : user?.role === 'trainee' && user.approved ? 'home' : 'class'); };
ACT.recdone = () => { shownCode = null; after(); };
ACT.newrec = async () => { if (!(await sure('سيبطل رمزك القديم. هل تتابع؟'))) return; try { shownCode = (await account({ action: 'newcode' })).code; user.rec = null; render(); } catch (e) { toast(say(e)); } };
ACT.out = async () => {
  const wk = !APP.S.jsync && Object.values(APP.S.weeks || {}).some(w => Object.keys(w).length);
  const v = await modal(`<h2>هل هذا جهازك؟</h2><p>إن كان الجهاز مشتركًا فامسح بياناتك منه. تقدّمك يبقى في حسابك.</p>${wk ? '<p class="note">دفتر المحاسبة محفوظ في هذا الجهاز وحده. إن اخترت المسح ذهب الدفتر معه.</p>' : ''}${!APP.S.wsync && APP.wirdAny() ? '<p class="note">وردك محفوظ في هذا الجهاز وحده. إن اخترت المسح ذهب معه.</p>' : ''}<div class="row"><button class="btn" value="keep">جهازي، اخرج فقط</button><button class="btn line" value="wipe">مشترك، اخرج وامسح</button><button class="btn text" value="">إلغاء</button></div>`);
  if (!v) return;
  if (v === 'wipe') { await sync(); while (busy) await busy; if (state === 'off' && !(await sure('تعذّر حفظ آخر تقدّمك في حسابك الآن. إن مسحت الجهاز فقد يضيع ما أنجزته مؤخرًا. هل تتابع؟', 'امسح على أي حال'))) return; }
  await APP.pushOff(); await leave(v === 'wipe'); toast(v === 'wipe' ? 'خرجت، ومُسحت بياناتك من هذا الجهاز' : 'سجّلت الخروج'); go('home');
};
ACT.outall = async b => { if (!(await sure('يُغلق حسابك على كل جهاز آخر خلال ساعة على الأكثر، ويبقى مفتوحًا هنا. هل تتابع؟', 'أغلقه هناك'))) return; b.disabled = true; try { const { error } = await db.auth.signOut({ scope: 'others' }); if (error) throw error; toast('تم. تُغلق الأجهزة الأخرى خلال ساعة على الأكثر'); } catch (e) { toast(say(e)); } b.disabled = false; };
ACT.export = async b => { if (!(await sure('يُنزَّل ملف فيه أسماء المتدرّبين وبريدهم وتقدّمهم وواجباتهم. احفظه في مكان خاص ولا ترسله لأحد. هل تتابع؟', 'نزّل الملف'))) return; b.disabled = true; try { const r = await account({ action: 'export' }), u = URL.createObjectURL(new Blob([JSON.stringify(r)], { type: 'application/json' })); dl(u, `tazkiya-backup-${dkey(new Date())}.json`); setTimeout(() => URL.revokeObjectURL(u), 5000); } catch (e) { toast(say(e)); } b.disabled = false; };
const recNote = () => user?.rec && Date.now() - new Date(user.rec.at) < 7 * 864e5 ? `<div class="note"><h3>صدر رمز دخول لحسابك</h3><p>أصدره ${esc(user.rec.by_name)} يوم ${date(user.rec.at)}. إن لم تطلبه فغيّر كلمة المرور وأصدر رمزًا جديدًا.</p><p><a href="#account">افتح حسابي</a></p></div>` : '';
document.addEventListener('change', e => { if (e.target.id === 'jsync') { APP.S.jsync = e.target.checked; save(); } });

/* نماذج تتصل بالخادم: زر معطّل أثناء العمل وخطأ ظاهر في مكانه */
const remote = fn => async (d, f) => {
  const b = $('button:not([type=button])', f), er = $('.err', f), t = b.textContent; b.disabled = true; b.textContent = 'لحظة…'; if (er) er.hidden = true;
  try { await fn(d, f); } catch (e) { if (er?.isConnected) { er.textContent = say(e); er.hidden = false; } else toast(say(e)); }
  finally { if (b.isConnected) { b.disabled = false; b.textContent = t; } }
};
const ROLE = { trainer: 'مدرّب', manager: 'مسؤول الجهة', developer: 'المطوّر', trainee: 'متدرّب' }, roleOf = x => x.super && x.role !== 'developer' ? 'المشرف العام' : ROLE[x.role];
const val = (d, k) => String(d.get(k) || '').trim();
const login = async (email, password) => { const r = await ask(db.auth.signInWithPassword({ email, password })); if (!(await gate())) throw { code: 'mfa_stop' }; await enter(r.user); };
FORM.login = remote(async d => { await login(val(d, 'email'), String(d.get('password'))); toast('أهلًا ' + (APP.S.name || '')); after(); });
FORM.signup = remote(async d => { const email = val(d, 'email'), password = String(d.get('password')), name = val(d, 'name'), r = await account({ action: 'signup', email, password, name, join: sessionStorage.getItem('tz-join') || '', org: guestOrg?.slug || '' }); sessionStorage.removeItem('tz-join'); APP.S.uid || (APP.S.name = name); shownCode = r.code; await login(email, password); render(); });
FORM.reset = remote(async d => { const email = val(d, 'email'), password = String(d.get('password')), r = await account({ action: 'reset', email, password, code: val(d, 'code') }); shownCode = r.code; await login(email, password); render(); });
FORM.newpass = remote(async (d, f) => { if (!user.google) await proof(String(d.get('old'))); await account({ action: 'checkpass', password: String(d.get('password')) }); await ask(db.auth.updateUser({ password: String(d.get('password')) })); await db.auth.signOut({ scope: 'others' }).catch(() => {}); f.reset(); toast('تغيّرت كلمة المرور، وتُغلق الأجهزة الأخرى خلال ساعة على الأكثر'); });
FORM.delacct = remote(async d => { if (!user.google) await proof(String(d.get('password'))); else if (val(d, 'word') !== 'حذف') throw { code: 'confirm' }; await account({ action: 'delete' }); await leave(true); toast('حُذف حسابك'); go('home'); });

/* ---------- الدورات ---------- */
const joinForm = () => `<form class="panel stack" data-form="joincode"><h2>انضم إلى دورة</h2><p class="mut">اطلب رمز الدورة من مدرّبك، وهو ثمانية أحرف وأرقام.</p>${F('رمز الدورة', 'code', 'text', 'dir="ltr" autocomplete="off" required maxlength="20" class="ltrcode"')}<button class="btn">تابع</button></form>`;
FORM.joincode = d => go('join/' + val(d, 'code').toUpperCase().replace(/[^A-Z0-9]/g, ''));
/* خطة الدورة: تُحسب مواعيد الوحدات من يوم البداية وعدد الأيام */
const plus = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return dkey(x); }, today = () => dkey(new Date());
const dueOf = (c, u) => plus(c.plan_start, u * c.plan_days - 1);
const planned = c => { if (!c?.plan_start) return c; const u = C.find(x => dueOf(c, x.id) >= today())?.id || 8; return { ...c, goal_unit: u, goal_date: dueOf(c, u) }; };
const passedDue = c => c.plan_start ? C.filter(u => dueOf(c, u.id) < today()).length : 0;
const behind = (c, r) => passedDue(c) > r.units;
const day = d => new Date(d + 'T12:00').toLocaleDateString('ar-u-nu-latn-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long' });
const planList = (c, mark) => `<ol class="plan">${C.map(u => { const d = dueOf(c, u.id), now = u.id === c.goal_unit && d >= today(); return `<li class="${now ? 'now' : ''}"${now ? ' aria-current="step"' : ''}><b>${u.id}. ${u.name}</b><span>حتى ${day(d)}</span>${mark(u, d, now)}</li>`; }).join('')}</ol>`;
const goal = c => c.goal_unit ? `هدف الدورة: ${esc(C[c.goal_unit - 1].name)}${c.goal_date ? ` حتى ${date(c.goal_date + 'T12:00')}` : ''}` : '';
P.class = () => {
  if (!ready) return loading('دورتي'); if (!db) return offline();
  const [, id, who] = args();
  if (!user) return ['دورتي', page('دورتي', 'تعلّم مع مدرّبك: يتابع تقدّمك، ويعلّق على واجباتك، ويعتمد شهادتك.', `<div class="split"><section class="panel stack"><h2>كيف تنضم؟</h2><ol class="how"><li><div><b>أرسل طلب حساب</b>من رابط الدورة، أو من هنا.</div></li><li><div><b>انتظر الموافقة</b>يراجع المسؤول طلبك ويفعّله.</div></li><li><div><b>ابدأ التعلّم</b>يُحفظ تقدّمك على كل أجهزتك.</div></li></ol><div class="row"><a class="btn big" href="#account/new">اطلب حسابًا</a><a class="btn line big" href="#account">عندي حساب</a></div></section><section class="stack"><h2>ماذا يضيف الحساب؟</h2><ul class="ticks"><li>تكمل من أي جهاز</li><li>تسلّم الواجب ويصلك تعليق مدرّبك</li><li>شهادة برقم يمكن التحقق منه</li></ul><p class="mut">الدروس والأدوات مفتوحة لك من الآن بلا حساب.</p></section></div>`)];
  if (user.approved === false) return pendingPage();
  if (who === 'late') filter = 'late'; if (id && who && !/^(late|plan)$/.test(who)) return traineeView(id, who); if (id) return cohortView(id, who);
  if (user.role === 'trainee' && learning().length === 1) return cohortView(learning()[0].id);
  if (teaches()) return live('لوحة المدرّب', 'لوحة المدرّب', 'ما ينتظرك اليوم، ثم دوراتك.', async () => {
    const [, subs, ms] = await Promise.all([loadMine(), ask(db.from('submissions').select('cohort_id').eq('status', 'sent')), ask(db.from('members').select('cohort_id,' + TRAIN).limit(1000)), loadTeam()]);
    const A = mine.cohorts.map(c => { const rows = ms.filter(m => m.cohort_id === c.id).map(row); return { c, rows, w: subs.filter(s => s.cohort_id === c.id).length, q: rows.filter(quiet).length, avg: rows.length ? Math.round(rows.reduce((a, r) => a + r.pct, 0) / rows.length) : 0, late: !c.plan_start && (!c.goal_unit || (c.goal_date && c.goal_date < today())), bh: rows.filter(r => behind(c, r)).length }; }), L = A.filter(x => x.c.owner === user.id), O = A.filter(x => x.c.owner !== user.id);
    const mg = runs(), no = mg ? loners() : [], nv = mg ? never() : [], hid = L.find(x => x.c.open && !x.c.listed), q = L.find(x => x.q), g = L.find(x => x.rows.length && x.late), lt = L.find(x => x.bh && !x.q), w = L.find(x => x.w), all = (L.length ? L : O).flatMap(x => x.rows);
    const list = [
      !A.length && { t: 'أنشئ دورتك الأولى', d: 'تحتاجها لتتابع متدرّبيك وتراجع واجباتهم.', act: 'focusnew', b: 'اكتب اسمها' },
      mg && waiting && { n: waiting, t: 'طلبات تسجيل تنتظر موافقتك', h: 'staff', b: 'راجع الطلبات' },
      no.length && L.length && { n: no.length, t: 'متدرّبون بلا دورة', d: 'لا ترى تقدّمهم ولا يسلّمون لك واجبًا حتى تضيفهم.', ...(L.length === 1 ? { act: 'addall', v: L[0].c.id, b: 'أضفهم إلى الدورة' } : { act: 'golist', v: 'nocoh', b: 'اختر دوراتهم' }) },
      w && { n: L.reduce((a, x) => a + x.w, 0), t: 'واجبات تنتظر مراجعتك', h: 'class/' + w.c.id, b: 'راجع الواجبات' },
      nv.length && { n: nv.length, t: 'لم يفتحوا المنصة بعد قبولهم', d: 'لا يصلهم إشعار بالقبول. أرسل لهم رسالة.', act: 'golist', v: 'never', b: 'اعرض الأسماء' },
      q && { n: q.q, t: `توقّفوا في «${esc(q.c.name)}»`, d: 'لا نشاط منذ أسبوع، أو لم يبدؤوا منذ ثلاثة أيام.', h: 'class/' + q.c.id, b: 'اعرضهم' },
      g && { t: `ضع مواعيد «${esc(g.c.name)}»`, d: 'تختار يوم البداية مرة واحدة، فيرى كل متدرّب وحدة الأسبوع وموعدها.', h: 'class/' + g.c.id + '/plan', b: 'ضع الخطة' },
      lt && { n: lt.bh, t: `متأخرون عن الخطة في «${esc(lt.c.name)}»`, d: 'رسالة قصيرة منك تعيدهم.', h: 'class/' + lt.c.id + '/late', b: 'اعرضهم' },
      hid && { t: `«${esc(hid.c.name)}» لا تظهر للمشتركين`, d: 'اعرضها ليجدها كل مشترك داخل المنصة وينضم بضغطة.', act: 'listc', v: hid.c.id, b: 'اعرضها لهم' }
    ].filter(Boolean);
    return `<div class="nums"><div><b>${new Set(all.map(r => r.id)).size}</b>متدرّبون في الدورات</div><div><b>${all.filter(r => r.idle !== null && r.idle < 7).length}</b>نشطوا هذا الأسبوع</div><div><b>${all.filter(r => r.les).length}</b>بدؤوا الدروس</div><div><b>${all.filter(r => r.units === 8).length}</b>أتمّوا البرنامج</div></div>
    <h2>${list.length ? 'ينتظرك اليوم' : 'لا شيء ينتظرك اليوم'}</h2>${list.length ? todo(list) : '<p class="mut">راجعت كل الطلبات والواجبات.</p>'}
    ${L.length ? `<h2>الدورات</h2><ul class="tiles">${L.map(x => `<li><a href="#class/${x.c.id}" class="c${x.w ? 3 : 1}"><h3>${esc(x.c.name)}</h3><p>${people(x.rows.length)}${goal(x.c) ? `<br>${goal(x.c)}` : ''}</p><div class="bar" role="img" aria-label="متوسط التقدّم ${x.avg}%"><i style="width:${x.avg}%"></i></div><span class="st">${x.w ? `واجبات تنتظرك: ${x.w}` : `متوسط التقدّم ${x.avg}%`}</span></a></li>`).join('')}</ul>` : ''}
    ${O.length ? `<h2>دورات المدرّبين</h2><ul class="tiles">${O.map(x => `<li><a href="#class/${x.c.id}" class="c${x.w ? 3 : 1}"><h3>${esc(x.c.name)}</h3><p>${esc(x.c.trainer?.name)}، ${people(x.rows.length)}</p><div class="bar" role="img" aria-label="متوسط التقدّم ${x.avg}%"><i style="width:${x.avg}%"></i></div><span class="st">${x.w ? `واجبات بانتظار المراجعة: ${x.w}` : `متوسط التقدّم ${x.avg}%`}</span></a></li>`).join('')}</ul>` : ''}
    <details class="panel"${L.length || O.length ? '' : ' open'} id="newc"><summary><b>${L.length ? 'أنشئ دورة أخرى' : 'أنشئ دورتك الأولى'}</b></summary><form class="stack" data-form="newcohort" style="max-width:620px">${F('اسم الدورة', 'name', 'text', 'maxlength="80" minlength="2" required placeholder="مثال: دورة رمضان"')}<label class="f">وصف قصير يراه المشتركون<textarea name="about" maxlength="300" class="short"></textarea></label><label class="opt"><input type="checkbox" name="listed" checked><span>اعرضها لمشتركي المنصة<br><small class="mut">ينضم إليها أي مشترك مقبول دون رمز.</small></span></label>${err}<button class="btn">أنشئ الدورة</button></form></details>`;
  });
  return live('دورتي', 'دورتي', 'رسائل مدرّبك وواجباتك وملاحظاته.', async () => {
    await loadMine(); if (user.approved === false) { render(true); return ''; }
    return `${learning().length ? `<ul class="tiles">${learning().map(c => `<li><a href="#class/${c.id}" class="c2"><h3>${esc(c.name)}</h3><p>المدرّب: ${esc(c.trainer?.name)}${goal(c) ? `<br>${goal(c)}` : ''}</p><span class="st">افتح الدورة</span></a></li>`).join('')}</ul>` : offers() ? '' : '<div class="note"><h3>حسابك مفعّل</h3><p>لا توجد دورة معروضة الآن. أخبر مدرّبك ليضيفك، أو اكتب رمز الدورة إن كان عندك. ابدأ الدروس الآن، فتقدّمك محفوظ وسيظهر له حين تنضم.</p><p><a class="btn" href="#home">اذهب إلى دروسك</a></p></div>'}${offers()}<div style="max-width:620px">${joinForm()}</div>`;
  });
};
/* الدورات المعروضة لمشتركي الجهة */
const SEES = '<div class="note"><h3>سيرى مدرّبك ومطوّر المنصة</h3><p>اسمك، وعدد دروسك، ونتائج اختباراتك، ومجموع قياسك قبل البرنامج وبعده، وآخر يوم نشطت فيه، والواجب الذي تسلّمه بنفسك.</p><h3>لن يرى أحد غيرك</h3><p>دفتر المحاسبة، وإجاباتك التي لم تسلّمها، واختياراتك في المواقف، وتفاصيل القياس.</p></div>';
const offers = () => (mine.offers || []).length && me()?.role === 'trainee' ? `<h2>دورات مفتوحة لك</h2><ul class="offers">${mine.offers.map(o => `<li class="panel"><h3>${esc(o.name)}</h3><p class="mut">المدرّب: ${esc(o.trainer)}، ${people(o.members)}</p>${o.about ? `<p class="pre">${esc(o.about)}</p>` : ''}<button class="btn" data-act="joinopen" data-c="${o.id}">انضم إلى الدورة</button></li>`).join('')}</ul>` : '';
ACT.joinopen = async b => { const o = mine.offers.find(x => x.id === b.dataset.c); if (await modal(`<h2>تنضم إلى «${esc(o.name)}»؟</h2>${SEES}<div class="row"><button class="btn" value="ok">انضم</button><button class="btn line" value="">إلغاء</button></div>`, 'wide') !== 'ok') return; b.disabled = true; try { await ask(db.rpc('join_open', { p_cohort: o.id })); await loadMine(); toast('انضممت إلى الدورة'); go('class/' + o.id); } catch (e) { toast(say(e)); if (b.isConnected) b.disabled = false; } };
ACT.listc = async b => { b.disabled = true; try { await ask(db.from('cohorts').update({ listed: true }).eq('id', b.dataset.v)); toast('صارت الدورة ظاهرة للمشتركين'); render(true); } catch (e) { toast(say(e)); b.disabled = false; } };
const pendingPage = () => ['بانتظار الموافقة', page('وصل طلبك', 'يراجعه المسؤول، ثم يُفعَّل حسابك.', `<div class="cheer">${lamp(.45)}<div><h2>بانتظار الموافقة</h2><p>اترك هذه الصفحة مفتوحة، فستتغيّر وحدها حين يُقبل طلبك. وإن أغلقتها فعُد لاحقًا، إذ لا تصلك رسالة بريد.</p></div></div><div class="row" style="margin-top:24px"><button class="btn big" data-act="recheck">تحقّق الآن</button><a class="btn line big" href="#path">ابدأ الدروس أثناء الانتظار</a></div>`)];
setInterval(async () => { if (user?.approved !== false || document.hidden || !/^(|#home|#class|#join.*)$/.test(location.hash)) return; try { await loadMe(); if (user?.approved) { await loadMine(); if (!typing()) { if (/^#(class|join)/.test(location.hash)) go('home'); else render(true); } } } catch { /* نحاول لاحقًا */ } }, 20000);
ACT.recheck = async b => { b.disabled = true; try { await loadMine(); if (user.approved) return go('home'); toast('ما زال طلبك قيد المراجعة'); } catch (e) { toast(say(e)); } b.disabled = false; };
FORM.newcohort = remote(async d => { const r = await ask(db.from('cohorts').insert({ name: val(d, 'name'), about: val(d, 'about'), listed: !!d.get('listed') }).select('id').single()); await loadMine(); toast('أُنشئت الدورة'); go('class/' + r.id); });

P.join = code => {
  if (!ready) return loading('انضمام'); if (!db) return offline(); if (user?.approved === false) return pendingPage();
  if (!code) return user ? live('انضمام', 'انضمام إلى دورة', '', async () => { await loadMine(); return `${offers()}<div style="max-width:620px">${joinForm()}</div>`; }) : ['انضمام', page('انضمام إلى دورة', '', `<div style="max-width:620px">${joinForm()}</div>`)];
  return live('انضمام إلى دورة', 'انضمام إلى دورة', '', async () => {
    const c = (await ask(db.rpc('peek_cohort', { p_code: code })))[0]; if (!c) { sessionStorage.removeItem('tz-join'); return `<div class="res bad"><p>${MSG.bad_code}</p></div>${joinForm()}`; }
    if (!user) sessionStorage.setItem('tz-join', code);
    return `<div class="panel stack" style="max-width:720px"><h2>${esc(c.name)}</h2><p>المدرّب: <b>${esc(c.trainer)}</b></p>${isStaff() ? `<p>${MSG.staff_account}</p>` : !c.open ? `<p>${MSG.closed}</p>` : `${SEES}<div class="row">${user ? `<button class="btn big" data-act="dojoin" data-c="${esc(code)}">انضم إلى الدورة</button>` : '<a class="btn big" href="#account/new">اطلب الانضمام</a><a class="btn line big" href="#account">عندي حساب</a>'}</div>`}</div>`;
  });
};
ACT.dojoin = async b => { b.disabled = true; try { const id = await ask(db.rpc('join_cohort', { p_code: b.dataset.c })); sessionStorage.removeItem('tz-join'); await loadMine(); toast('انضممت إلى الدورة'); go('class/' + id); } catch (e) { if (['staff_account', 'closed', 'full', 'other_org'].includes(e.message)) sessionStorage.removeItem('tz-join'); toast(say(e)); b.disabled = false; } };

const ST = { sent: 'بانتظار المراجعة', redo: 'أعد المحاولة', ok: 'مقبول' };
const pill = s => `<span class="pill ${s}">${ST[s]}</span>`;
const link = c => `${SITE}#join/${c.code}`;
let filter = 'all', board = null;
const TRAIN = 'user_id,joined_at,profiles(name,reports(lessons,units,tasks,quiz,pre,post,active_at))';
const num = v => Math.max(0, Math.round(Number(v) || 0));
const row = m => { const r = m.profiles?.reports || {}, idle = r.active_at ? Math.floor((Date.now() - new Date(r.active_at)) / 864e5) : null, q = Object.values(r.quiz || {}).map(num); return { id: m.user_id, name: m.profiles?.name || '', les: num(r.lessons), units: num(r.units), tasks: num(r.tasks), quiz: r.quiz || {}, qn: q.filter(v => v >= PASS).length, pre: r.pre, post: r.post, at: r.active_at, joined: m.joined_at, idle, pct: Math.min(100, Math.round((num(r.lessons) + q.filter(v => v >= PASS).length) / (LN + C.length) * 100)) }; };
const quiet = r => r.units < 8 && (r.idle === null ? (Date.now() - new Date(r.joined)) / 864e5 >= 3 : r.idle >= 7);

function cohortView(id, part) {
  return live('الدورة', 'الدورة', '', async box => {
    const c = planned(await ask(db.from('cohorts').select('id,owner,name,code,notice,goal_unit,goal_date,plan_start,plan_days,open,listed,about,trainer:profiles!cohorts_owner_fkey(name)').eq('id', id).maybeSingle()));
    if (!c) return '<div class="res bad stack"><p>هذه الدورة غير موجودة، أو لم تعد عضوًا فيها.</p><div class="row"><a class="btn" href="#class">عد إلى الدورات</a></div></div>';
    const h = $('.lead h1'); if (h && box.isConnected) h.textContent = c.name; document.title = `${c.name} | منصة تزكية`;
    const own = c.owner === user.id; if (!own && user.role !== 'developer') { await loadMine(); return learner(c); }
    const [ms, subs, certs, res] = await Promise.all([ask(db.from('members').select(TRAIN).eq('cohort_id', id).order('joined_at')), ask(db.from('submissions').select('user_id,unit,answer,status,feedback,sent_at').eq('cohort_id', id).order('sent_at')), ask(db.from('certs').select('user_id,code').eq('cohort_id', id)), ask(db.from('resources').select(RES).eq('cohort_id', id).order('created_at'))]);
    board = { c, own, rows: ms.map(row), subs, certs, res }; return dash();
  }, () => { if (part) $(part === 'plan' ? '#plan' : '#tb')?.scrollIntoView({ block: part === 'plan' ? 'start' : 'center' }); });
}
const learner = c => {
  const subs = mine.subs.filter(s => s.cohort_id === c.id), cert = mine.certs.find(x => x.cohort_name === c.name && x.trainer_name === c.trainer?.name), np = APP.nextPart();
  const fresh = new Set(subs.filter(newFb).map(x => x.unit)), nt = newNt(c); setTimeout(() => markSeen(c), 1500);
  return `${c.notice ? `<div class="note"><h3>رسالة المدرّب${nt ? ' <span class="pill sent">جديدة</span>' : ''}</h3><p class="pre">${esc(c.notice)}</p></div>` : ''}
  <div class="split"><section class="panel stack"><h2>محطتك التالية</h2><p>المدرّب: ${esc(c.trainer?.name)}</p>${goal(c) ? `<p><b>${goal(c)}</b>${full(C[c.goal_unit - 1]) ? '، وقد أتممته' : ''}</p>` : ''}<a class="btn big" href="#${np ? np.h : 'cert'}">${np ? 'أكمل: ' + np.t : 'افتح شهادتك'}</a></section>
  ${c.plan_start ? `<section class="panel stack"><h2>خطة الدورة</h2>${planList(c, (u, d, now) => full(u) ? '<span class="pill ok">أتممتها</span>' : now ? `<span class="pill sent">${left(d)}</span>` : d < today() ? '<span class="pill redo">لم تكتمل</span>' : '')}</section>` : ''}
  <section class="panel stack"><h2>واجباتي في الدورة</h2><ul class="links">${C.map(u => { const s = subs.find(x => x.unit === u.id); return `<li><a href="#t/${u.id}">${u.id}. ${u.name}${s ? pill(s.status) : '<span class="pill">لم يُسلَّم</span>'}</a>${s?.feedback ? `<p class="fbk"><b>ملاحظة المدرّب:</b> ${esc(s.feedback)}${fresh.has(u.id) ? ' <span class="pill sent">جديدة</span>' : ''}</p>` : ''}</li>`; }).join('')}</ul></section></div>
  ${(L => L.length ? `<h2>مكتبة الدورة</h2>${APP.library(L)}` : '')((mine.res || []).filter(r => r.cohort_id === c.id))}
  ${cert ? `<div class="cheer">${lamp(1)}<div><h2>اعتمد مدرّبك شهادتك</h2><p>رقم التحقق: <bdi>${esc(cert.code)}</bdi></p><p><a href="#cert">افتح الشهادة</a></p></div></div>` : ''}
  <details class="panel"><summary><b>خيارات أخرى</b></summary><div class="row"><a class="btn line" href="#join">انضم إلى دورة أخرى</a><button class="btn danger" data-act="leavec" data-id="${c.id}">غادر الدورة</button></div></details>`;
};
ACT.leavec = async b => { if (!(await sure('تُحذف واجباتك المسلَّمة في هذه الدورة، ولن يرى المدرّب تقدّمك بعدها. تقدّمك في الدروس يبقى لك. هل تغادر؟'))) return; try { await ask(db.from('members').delete().eq('cohort_id', b.dataset.id).eq('user_id', user.id)); await loadMine(); toast('غادرت الدورة'); go('class'); } catch (e) { toast(say(e)); } };

const FILTERS = { all: ['الكل', () => true], none: ['لم يبدؤوا', r => !r.les], quiet: ['توقّفوا', quiet], late: ['متأخرون عن الخطة', r => behind(board.c, r)], wait: ['بانتظار المراجعة', r => board.subs.some(s => s.user_id === r.id && s.status === 'sent')], fin: ['أتمّوا البرنامج', r => r.units === 8] };
const table = () => {
  const rows = board.rows.filter(FILTERS[filter][1]), cid = board.c.id;
  return rows.length ? `<div class="tbl st people"><table><thead><tr><th scope="col">المتدرّب</th><th scope="col">التقدّم</th><th scope="col">الاختبارات</th><th scope="col">القياس</th><th scope="col">آخر نشاط</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row"><a class="who" href="#class/${cid}/${r.id}">${av(r.name)}${esc(r.name)}</a></th><td data-l="التقدّم"><div class="pg"><div class="bar"><i style="width:${r.pct}%"></i></div><b>${r.pct}%</b></div></td><td data-l="الاختبارات">${r.qn} من 8</td><td data-l="القياس">${r.pre ? num(r.pre) + (r.post ? ' ثم ' + num(r.post) : '') : 'لم يقِس'}</td><td data-l="آخر نشاط">${r.at ? when(r.at) : 'لم يبدأ'}${quiet(r) ? ' <span class="pill redo">توقّف</span>' : behind(board.c, r) ? ' <span class="pill sent">متأخر</span>' : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mut">لا يوجد أحد في هذه القائمة.</p>';
};
const insight = rows => {
  const D = C.map(u => { const q = rows.map(r => r.quiz[u.id]).filter(v => v != null).map(num); return { u, n: q.length, ok: q.filter(v => v >= PASS).length, avg: q.length ? q.reduce((a, v) => a + v, 0) / q.length : 0 }; }), hard = D.filter(d => d.n).sort((a, b) => a.avg - b.avg)[0];
  return `<section class="panel stack"><h2>أداء الوحدات</h2><p class="mut">نسبة من اجتاز اختبار كل وحدة من متدرّبي الدورة.</p><div class="uchart">${D.map(d => `<div><span>${d.u.id}. ${d.u.name}</span><div class="bar"><i style="width:${Math.round(d.ok / rows.length * 100)}%"></i></div><b>${d.ok} من ${rows.length}</b><small>${d.n ? `متوسط ${d.avg.toFixed(1).replace('.0', '')} من 4` : 'لم يُختبر أحد'}</small></div>`).join('')}</div>${hard && hard.avg < 4 ? `<p class="note">أقل متوسط في «${hard.u.name}». قد تحتاج هذه الوحدة إلى شرح إضافي منك.</p>` : ''}</section>`;
};
const dash = () => {
  const { c, own, rows, subs } = board, wait = subs.filter(s => s.status === 'sent'), n = rows.length, avg = n ? Math.round(rows.reduce((a, r) => a + r.pct, 0) / n) : 0, nm = id => rows.find(r => r.id === id)?.name || '';
  if ((filter === 'wait' && !wait.length) || (filter === 'late' && !c.plan_start)) filter = 'all';
  const invite = `<section class="panel stack invite"><h2>ادعُ متدرّبيك</h2><p class="mut">أرسل الرابط. من يسجّل منه يصلك طلبه، وبعد موافقتك يُضاف إلى هذه الدورة مباشرة.</p><output class="bigcode" dir="ltr">${c.code}</output><div class="row"><button class="btn" data-act="invcopy">انسخ رابط الدعوة</button><button class="btn line" data-act="invshare">أرسل دعوة</button></div></section>`;
  const manage = `<form class="panel stack" data-form="cohort"><h2>${c.plan_start ? 'رسالة الدورة' : 'رسالة الدورة وهدفها'}</h2><label class="f">رسالة تظهر لكل المتدرّبين<textarea name="notice" maxlength="1000" class="short">${esc(c.notice)}</textarea></label>${c.plan_start ? '' : `<div class="two"><label class="f">الهدف القادم<select name="unit"><option value="">بلا هدف</option>${C.map(u => `<option value="${u.id}"${u.id === c.goal_unit ? ' selected' : ''}>${u.id}. ${u.name}</option>`).join('')}</select></label>${F('حتى تاريخ', 'date', 'date', `value="${esc(c.goal_date || '')}"`)}</div>`}${err}<div class="row"><button class="btn">${c.plan_start ? 'احفظ الرسالة' : 'احفظ الرسالة والهدف'}</button>${!c.plan_start && (c.goal_unit || 0) < 8 ? `<button type="button" class="btn line" data-act="nextgoal">${c.goal_unit ? 'الوحدة التالية' : 'الوحدة الأولى'} خلال أسبوع</button>` : ''}</div></form>`;
  const plan = `<section class="panel stack" id="plan"><h2>خطة الدورة</h2>${c.plan_start ? `<p class="mut">يرى كل متدرّب وحدته الحالية وموعدها في صفحته الأولى.</p>${planList(c, u => `<span class="pill">أتمّها ${rows.filter(r => r.units >= u.id).length} من ${n}</span>`)}` : '<p class="mut">اختر يوم البداية، وتوزّع المنصة الوحدات الثماني على المواعيد.</p>'}<form class="stack" data-form="plan"><div class="two">${F('يوم البداية', 'start', 'date', `required value="${esc(c.plan_start || today())}"`)}<label class="f">مدة كل وحدة<select name="days">${[[4, '4 أيام'], [7, 'أسبوع'], [10, '10 أيام'], [14, 'أسبوعان']].map(([v, t]) => `<option value="${v}"${v === (c.plan_start ? c.plan_days : 7) ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>${err}<div class="row"><button class="btn">${c.plan_start ? 'عدّل الخطة' : 'ابدأ الخطة'}</button>${c.plan_start ? '<button type="button" class="btn text" data-act="noplan">أوقف الخطة</button>' : ''}</div></form></section>`;
  const show = `<form class="panel stack" data-form="show"><h2>عرضها داخل المنصة</h2><label class="opt"><input type="checkbox" name="listed"${c.listed ? ' checked' : ''}><span>اعرضها لمشتركي المنصة<br><small class="mut">ينضم إليها أي مشترك مقبول دون رمز.</small></span></label><label class="f">وصف قصير يراه المشتركون<textarea name="about" maxlength="300" class="short">${esc(c.about)}</textarea></label>${c.open ? '' : '<p class="mut">التسجيل مغلق، فلا تظهر الدورة حتى تفتحه من إعدادات الدورة.</p>'}${err}<button class="btn">احفظ العرض</button></form>`;
  return `${own ? '' : `<p>المدرّب: <b>${esc(c.trainer?.name)}</b>. ترى التقدّم وتراجع الواجبات، وتبقى إعدادات الدورة وشهاداتها لمدرّبها.</p>`}${n ? `<div class="nums"><div><b>${n}</b>المتدرّبون</div><div><b>${rows.filter(r => r.idle !== null && r.idle < 7).length}</b>نشطوا هذا الأسبوع</div><div><b>${avg}%</b>متوسط التقدّم</div><div><b>${wait.length}</b>واجبات تنتظرك</div></div>` : ''}
  ${n ? '' : own ? invite : '<p class="mut">لا متدرّبين في هذه الدورة بعد.</p>'}
  ${wait.length ? `<h2>واجبات تنتظر مراجعتك</h2>${wait.slice(0, 10).map(s => review(s, nm(s.user_id))).join('')}${wait.length > 10 ? `<p class="mut">تظهر أقدم عشرة. يظهر الباقي بعد مراجعتها.</p>` : ''}` : ''}
  ${n ? `<div class="head2"><h2>المتدرّبون</h2><div class="row"><button class="btn line" data-act="groupmsg">جهّز رسالة للمجموعة</button><button class="btn text" data-act="csv">نزّل جدول Excel</button></div></div><div class="chips" role="group" aria-label="تصفية">${Object.entries(FILTERS).filter(([k]) => k !== 'late' || c.plan_start).map(([k, f]) => `<button data-act="filt" data-f="${k}" aria-pressed="${filter === k}">${f[0]} (${rows.filter(f[1]).length})</button>`).join('')}</div><div id="tb">${table()}</div>${insight(rows)}` : ''}
  ${own ? APP.libraryEdit(board.res) : board.res.length ? `<h2>مكتبة الدورة</h2>${APP.library(board.res)}` : ''}
  ${own ? `<div class="split"><div class="stack">${show}${n ? invite : ''}</div><div class="stack">${plan}${manage}</div></div>
  <details class="panel"><summary><b>إعدادات الدورة</b></summary><div class="stack"><form class="stack" data-form="rename">${F('اسم الدورة', 'name', 'text', `maxlength="80" minlength="2" required value="${esc(c.name)}"`)}${err}<button class="btn line">احفظ الاسم</button></form><p>${c.open ? 'التسجيل مفتوح لكل من عنده الرمز.' : 'التسجيل مغلق، ولن ينضم أحد جديد.'}</p><div class="row"><button class="btn line" data-act="openc">${c.open ? 'أغلق التسجيل' : 'افتح التسجيل'}</button><button class="btn danger" data-act="delc">احذف الدورة</button></div></div></details>` : ''}`;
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
FORM.plan = remote(d => upd({ plan_start: val(d, 'start'), plan_days: +d.get('days') }, 'وُضعت المواعيد، وتظهر الآن لكل المتدرّبين'));
ACT.noplan = async () => { if (await sure('تختفي المواعيد من صفحات المتدرّبين، ويبقى تقدّمهم كما هو. هل توقف الخطة؟')) upd({ plan_start: null, goal_unit: null, goal_date: null }, 'أُوقفت الخطة').catch(e => toast(say(e))); };
FORM.cohort = remote(d => board.c.plan_start ? upd({ notice: val(d, 'notice') }, 'حُفظت الرسالة') : upd({ notice: val(d, 'notice'), goal_unit: +d.get('unit') || null, goal_date: d.get('unit') && d.get('date') || null }, 'حُفظت الرسالة والهدف'));
const addRes = async (d, o) => { await ask(db.from('resources').insert({ cohort_id: board.c.id, unit: +d.get('unit') || null, title: val(d, 'title'), ...o })); toast('أُضيف إلى مكتبة الدورة'); render(true); };
FORM.reslink = remote(async d => { const url = val(d, 'url'), p = APP.parseLink(url); if (!p) throw { code: 'bad_url' }; await addRes(d, { kind: p.kind, url: new URL(url).href.replace(/'/g, '%27') }); });
FORM.ref = remote(d => APP.formRef(d));
FORM.restext = remote(d => addRes(d, { kind: 'text', body: val(d, 'body') }));
FORM.show = remote(d => upd({ listed: !!d.get('listed'), about: val(d, 'about') }, d.get('listed') ? 'الدورة ظاهرة للمشتركين' : 'حُفظ. الدورة غير ظاهرة للمشتركين'));
FORM.rename = remote(d => upd({ name: val(d, 'name') }, 'حُفظ الاسم'));
ACT.nextgoal = () => { const d = new Date(); d.setDate(d.getDate() + 7); upd({ goal_unit: (board.c.goal_unit || 0) + 1, goal_date: dkey(d) }, 'حُدّد هدف الأسبوع').catch(e => toast(say(e))); };
ACT.groupmsg = () => { const c = board.c, u = c.goal_unit && C[c.goal_unit - 1]; tell('رسالة للمجموعة', `السلام عليكم،\n${u ? `هدفنا في «${c.name}» إتمام وحدة «${u.name}»${c.goal_date ? ` حتى ${date(c.goal_date + 'T12:00')}` : ''}.` : `نذكّركم بدروس «${c.name}».`}\nيكفي درس واحد في اليوم، وهو دقائق قليلة:\n${SITE}`); };
ACT.nudge = b => tell('ذكّر ' + b.dataset.n, `السلام عليكم ${firstName(b.dataset.n)}، افتقدناك في منصة تزكية.\nمحطتك التالية بانتظارك، وهي دقائق قليلة:\n${SITE}`);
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
    const [ms, co, subs, certs] = await Promise.all([ask(db.from('members').select(TRAIN).eq('cohort_id', id).eq('user_id', who)), ask(db.from('cohorts').select('owner').eq('id', id).maybeSingle()), ask(db.from('submissions').select('user_id,unit,answer,status,feedback,sent_at').eq('cohort_id', id).eq('user_id', who).order('unit')), ask(db.from('certs').select('code,issued_at').eq('cohort_id', id).eq('user_id', who))]);
    if (!ms.length || who === user.id) return '<div class="res bad stack"><p>هذا المتدرّب ليس في الدورة.</p><div class="row"><a class="btn" href="#class">عد إلى الدورات</a></div></div>';
    const own = co?.owner === user.id, r = row(ms[0]), h = $('.lead h1'); if (h && box.isConnected) h.textContent = r.name; document.title = `${r.name} | منصة تزكية`;
    return `<p><a href="#class/${id}">عد إلى الدورة</a></p><div class="nums"><div><b>${r.pct}%</b>التقدّم</div><div><b>${r.les}</b>دروس من ${LN}</div><div><b>${r.units}</b>وحدات مكتملة من 8</div><div><b>${r.pre ? num(r.pre) + (r.post ? ' ← ' + num(r.post) : '') : 'لا يوجد'}</b>القياس من 50</div></div><p>انضم ${when(r.joined)}، وآخر نشاط: ${r.at ? when(r.at) : 'لم يبدأ'}.</p>
    <h2>الاختبارات</h2><div class="qz">${C.map(u => { const s = r.quiz[u.id]; return `<div class="${s == null ? '' : num(s) >= PASS ? 'ok' : 'redo'}"><b>${s == null ? 'لم يُختبر' : num(s) + ' من 4'}</b>${u.name}</div>`; }).join('')}</div>
    <h2>الواجبات المسلَّمة</h2>${subs.length ? subs.map(s => review(s, r.name)).join('') : '<p class="mut">لم يسلّم واجبًا بعد.</p>'}
    <section class="panel stack"><h2>الشهادة</h2>${certs[0] ? `<p>اعتُمدت ${date(certs[0].issued_at)}. رقم التحقق: <a href="#verify/${certs[0].code}"><bdi>${certs[0].code}</bdi></a></p>${own ? `<button class="btn danger" data-act="uncert" data-c="${certs[0].code}">اسحب الاعتماد</button>` : ''}` : r.units === 8 && !own ? '<p class="mut">أتمّ الوحدات الثماني، وبقي أن يعتمدها مدرّبه.</p>' : r.units === 8 ? `<p>أتمّ الوحدات الثماني. باعتمادك تحمل شهادته اسمك واسم الدورة ورقمًا يمكن التحقق منه.</p><button class="btn lit" data-act="certify" data-c="${esc(id)}" data-u="${esc(who)}">اعتمد الشهادة</button>` : `<p class="mut">تُعتمد حين يتمّ الوحدات الثماني. أتمّ ${r.units} حتى الآن.</p>`}</section>
    <div class="row"><button class="btn line" data-act="nudge" data-n="${esc(r.name)}">جهّز رسالة تذكير</button>${own ? `<button class="btn danger" data-act="kick" data-c="${esc(id)}" data-u="${esc(who)}">أزل المتدرّب من الدورة</button>` : ''}</div>`;
  });
}
ACT.certify = async b => { b.disabled = true; try { await ask(db.rpc('issue_cert', { p_cohort: b.dataset.c, p_user: b.dataset.u })); toast('اعتُمدت الشهادة'); render(true); } catch (e) { b.disabled = false; toast(say(e)); } };
ACT.uncert = async b => { if (!(await sure('لن يعود رقم التحقق صالحًا. هل تسحب الاعتماد؟'))) return; try { await ask(db.from('certs').delete().eq('code', b.dataset.c)); toast('سُحب الاعتماد'); render(true); } catch (e) { toast(say(e)); } };
ACT.kick = async b => { if (!(await sure('تُحذف واجباته في هذه الدورة، ويبقى تقدّمه في حسابه. هل تزيله؟'))) return; try { await ask(db.from('members').delete().eq('cohort_id', b.dataset.c).eq('user_id', b.dataset.u)); toast('أُزيل المتدرّب'); go('class/' + b.dataset.c); } catch (e) { toast(say(e)); } };

/* ---------- إدارة حسابات الجهة ---------- */
let staffCode = null, uq = '', uf = 'all';
const trainees = () => (team || []).filter(x => x.approved && x.role === 'trainee');
const loners = () => trainees().filter(x => !x.cohorts), never = () => trainees().filter(x => !x.active_at);
const UF = { all: ['الكل', () => true], nocoh: ['بلا دورة', x => x.role === 'trainee' && !x.cohorts], never: ['لم يعودوا بعد القبول', x => x.role === 'trainee' && !x.active_at], staff: ['المدرّبون', x => x.role !== 'trainee'] };
const pick = (id, v) => `<label class="pick"><span class="vh">الدورة</span><select id="${id}">${groups.map(g => `<option value="${g.id}"${g.id === v ? ' selected' : ''}>${esc(g.name)}</option>`).join('')}<option value=""${v ? '' : ' selected'}>بلا دورة الآن</option></select></label>`;
const defGroup = x => x?.wants_id || (groups.length === 1 ? groups[0].id : '');
const LOGT = { mfa_off: 'أوقف التحقق بخطوتين لـ', approve: 'وافق على حساب', reject: 'رفض طلب', delete: 'حذف حساب', add: 'أضاف', code: 'أصدر رمز دخول جديدًا لـ', trainer: 'عيّن مدرّبًا:', untrainer: 'ألغى تعيين المدرّب', role_trainer: 'عيّن مدرّبًا:', role_manager: 'عيّن مسؤولًا للجهة:', role_trainee: 'أعاد إلى متدرّب:', review: 'راجع واجب', org: 'أنشأ جهة', org_edit: 'عدّل جهة', export: 'نزّل نسخة احتياطية من' };
// من أستطيع تغيير دوره أو إصدار رمز له
const mayRole = x => x.id !== user.id && x.role !== 'developer' && !x.super && (x.role !== 'manager' || boss());
const mayCode = x => x.id !== user.id && x.role !== 'developer' && (x.super ? user.role === 'developer' : x.role !== 'manager' || boss());
const nrm = t => String(t).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const userRows = () => {
  const L = team.filter(x => x.approved && UF[uf][1](x) && (!uq || nrm(x.name + ' ' + x.email).includes(nrm(uq))));
  return L.length ? `<div class="tbl st people"><table><thead><tr><th scope="col">الاسم</th><th scope="col">الدور</th><th scope="col">الدورات</th><th scope="col">آخر دخول</th><th scope="col">إجراء</th></tr></thead><tbody>${L.map(x => { const code = mayCode(x); return `<tr><th scope="row"><span class="who">${av(x.name)}<span>${esc(x.name)}<small class="em"><bdi>${esc(x.email)}</bdi></small></span></span></th><td data-l="الدور"><span class="pill${x.role === 'trainee' ? '' : ' ok'}">${roleOf(x)}</span></td><td data-l="الدورات">${esc(x.cohorts || (x.role === 'trainee' ? 'لم ينضم بعد' : 'بلا دورات'))}</td><td data-l="آخر دخول">${x.role === 'trainee' && !x.active_at ? 'لم يعد بعد القبول' : x.seen_at ? when(x.seen_at) : 'لم يدخل'}</td><td data-l="إجراء">${x.role === 'trainee' && !x.cohorts && groups.length ? `<button class="btn text" data-act="uadd" data-u="${x.id}">أضفه إلى دورة</button>` : ''}${x.role === 'trainee' && !x.active_at ? `<button class="btn text" data-act="utell" data-u="${x.id}">أخبره بالقبول</button>` : ''}${code ? `<button class="btn text" data-act="ucode" data-u="${x.id}">نسي كلمة المرور</button>` : ''}${mayRole(x) ? `<button class="btn text" data-act="urole" data-u="${x.id}">غيّر دوره</button>` : ''}${x.role === 'trainee' ? `<button class="btn danger" data-act="udel" data-u="${x.id}">احذف</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : `<p class="mut">${uq ? 'لا نتائج. جرّب جزءًا من الاسم أو البريد.' : 'لا أحد في هذه القائمة.'}</p>`;
};
const PG = { path: 'المسار', l: 'الدرس', q: 'الاختبار', t: 'الواجب', journey: 'الرحلة', j: 'الموقف', tools: 'الأدوات', now: 'لحظة الآن', cards: 'البطاقات', daily: 'بطاقة اليوم', journal: 'الدفتر', measure: 'القياس', class: 'الدورة', staff: 'الحسابات', orgs: 'الجهات', org: 'التسجيل', ask: 'المساعد', account: 'الحساب', cert: 'الشهادة', search: 'البحث', join: 'الانضمام', verify: 'التحقق' };
const health = h => {
  const mb = h.bytes / 1048576, R = [['سجّلوا', h.signed], ['قُبلوا', h.approved], ['في دورة', h.joined], ['أتمّوا درسًا', h.started], ['أتمّوا وحدة', h.unit], ['أتمّوا البرنامج', h.finished]];
  return `<div class="split"><section class="panel stack"><h2>أين يتوقف المتدرّبون؟</h2><div class="uchart fun">${R.map(([t, n]) => `<div><span>${t}</span><div class="bar"><i style="width:${h.signed ? n / h.signed * 100 : 0}%"></i></div><b>${n}</b></div>`).join('')}</div></section>
  <section class="panel stack"><h2>حالة المنصة</h2><p>المساحة: <b>${mb.toFixed(0)}</b> من 500 ميغابايت</p><div class="bar"><i style="width:${Math.max(1, mb / 5)}%"></i></div><h3>أعطال عند المستخدمين</h3>${h.errors.length ? `<ul class="log">${h.errors.map(e => `<li><bdi dir="ltr">${esc(e.msg)}</bdi><small class="mut">صفحة ${PG[e.page] || 'الرئيسية'}، <bdi>${esc(e.agent)}</bdi>، ${e.n === 1 ? 'مرة واحدة' : e.n === 2 ? 'مرتان' : e.n < 11 ? `${num(e.n)} مرات` : `${num(e.n)} مرة`}، ${when(e.at)}</small></li>`).join('')}</ul><button class="btn line" data-act="clrerr">امسح القائمة</button>` : '<p class="mut">لا أعطال مسجّلة في آخر ثلاثين يومًا.</p>'}</section></div>`;
};
P.staff = () => {
  if (!ready) return loading('الحسابات'); if (!db) return offline(); if (!runs()) return guard();
  const so = scope(); if (so && !boss()) return guard();
  return live('الحسابات', 'الحسابات والطلبات', 'لا يُفعَّل أي حساب إلا بموافقة من هنا.', async () => {
    const [, log] = await Promise.all([loadTeam(so), ask(db.from('admin_log').select('admin_name,action,target,at').eq('org_id', so || user.org.id).order('id', { ascending: false }).limit(15)), boss() && !orgs.length ? loadOrgs() : null]), o = boss() ? orgs.find(x => x.id === (so || user.org.id)) : user.org;
    if (!o) return '<div class="res bad stack"><p>هذه الجهة غير موجودة.</p><div class="row"><a class="btn" href="#orgs">عد إلى الجهات</a></div></div>';
    if (location.hash.split('/')[1] && $('.lead h1')) $('.lead h1').textContent = o.name;
    const P0 = team.filter(x => !x.approved), tr = trainees(), no = loners();
    return `${staffCode ? `<div class="codecard stack"><h2>رمز دخول جديد لـ ${esc(staffCode.name)}</h2><p>أرسله إليه وحده. يفتح «دخول» ثم «نسيت كلمة المرور؟»، ويكتب بريده وهذا الرمز، ويختار كلمة مرور جديدة. لن يظهر الرمز مرة أخرى.</p><output class="bigcode" dir="ltr">${staffCode.code}</output><div class="row"><button class="btn lit" data-act="ucopy">انسخ رسالة جاهزة</button><button class="btn line" data-act="uhide">أخفِ الرمز</button>${staffCode.mfa ? '<button class="btn line" data-act="umfa">ضاع هاتفه؟ أوقف التحقق بخطوتين</button>' : ''}</div></div>` : ''}
    <div class="nums"><div><b>${P0.length}</b>طلبات جديدة</div><div><b>${tr.length}</b>متدرّبون مفعّلون</div><div><b>${tr.filter(x => x.active_at && Date.now() - new Date(x.active_at) < 6048e5).length}</b>نشطوا هذا الأسبوع</div><div><b>${no.length}</b>بلا دورة</div></div>
    ${boss() && !team.some(x => x.role === 'manager') ? '<div class="note"><h3>لا مسؤول لهذه الجهة بعد</h3><p>يسجّل المسؤول من رابط الجهة، فتوافق على طلبه هنا «بلا دورة»، ثم تضغط «غيّر دوره» بجانب اسمه.</p></div>' : ''}
    <div class="head2"><h2>طلبات التسجيل</h2>${P0.length > 1 ? `<button class="btn line" data-act="uall">وافق على الكل (${P0.length})</button>` : ''}</div>
    ${P0.length ? `<ul class="reqs">${P0.map(x => `<li><div><b>${esc(x.name)}</b><small class="em"><bdi>${esc(x.email)}</bdi></small><small class="mut">${when(x.created_at)}${x.wants ? `، يطلب دورة «${esc(x.wants)}»` : '، سجّل دون رابط دورة'}</small></div><div class="row">${groups.length ? pick('rc-' + x.id, defGroup(x)) : ''}<button class="btn" data-act="uok" data-u="${x.id}">وافق</button><button class="btn danger" data-act="udel" data-u="${x.id}">ارفض</button></div></li>`).join('')}</ul>` : '<p class="mut">لا طلبات جديدة.</p>'}
    ${no.length && groups.length ? `<div class="note act"><div><h3>${people(no.length)} بلا دورة</h3><p>سجّلوا دون رابط الدورة، فلا يرى المدرّب تقدّمهم.</p></div><div class="row">${pick('toc', groups[0].id)}<button class="btn" data-act="addall">أضفهم كلهم</button></div></div>` : ''}
    <h2>الحسابات المفعّلة</h2><div class="chips" role="group" aria-label="تصفية">${Object.entries(UF).map(([k, f]) => `<button data-act="ufilt" data-f="${k}" aria-pressed="${uf === k}">${f[0]} (${team.filter(x => x.approved && f[1](x)).length})</button>`).join('')}</div><label class="f" style="max-width:480px">ابحث بالاسم أو البريد<input type="text" id="uq" value="${esc(uq)}" autocomplete="off"></label><div id="ut">${userRows()}</div>
    ${groups.length ? `<h2>الدورات</h2><div class="tbl st people"><table><thead><tr><th scope="col">الدورة</th><th scope="col">المدرّب</th><th scope="col">المتدرّبون</th><th scope="col">بدؤوا</th><th scope="col">أتمّوا</th><th scope="col">الحالة</th></tr></thead><tbody>${groups.map(g => `<tr><th scope="row">${esc(g.name)}</th><td data-l="المدرّب">${esc(g.trainer)}</td><td data-l="المتدرّبون">${g.members}</td><td data-l="بدؤوا">${g.started}</td><td data-l="أتمّوا">${g.finished}</td><td data-l="الحالة">${!g.open ? 'التسجيل مغلق' : g.listed ? 'معروضة للمشتركين' : 'بالدعوة فقط'}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <section class="panel stack"><h2>رابط التسجيل</h2><p class="mut">من يسجّل من هذا الرابط يصل طلبه إلى هذه الصفحة.</p><output class="olink" dir="ltr">${esc(orgLink(o))}</output><div class="row"><button class="btn line" data-act="ocopy" data-s="${esc(o.slug)}">انسخ الرابط</button></div></section>
    ${log.length ? `<details class="panel"><summary><b>سجل الإجراءات</b></summary><ul class="log">${log.map(l => `<li>${esc(l.admin_name)} ${LOGT[l.action] || esc(l.action)} <b>${esc(l.target)}</b><small class="mut">${new Date(l.at).toLocaleString('ar-u-nu-latn-ca-gregory', { dateStyle: 'medium', timeStyle: 'short' })}</small></li>`).join('')}</ul></details>` : ''}`;
  });
};
const guard = () => ['للمسؤولين', page('هذه الصفحة للمسؤولين', 'لا يدخلها حسابك.', `<a class="btn" href="#${user ? 'home' : 'account'}">${user ? 'عد إلى الرئيسية' : 'ادخل بحسابك'}</a>`)];

/* ---------- الجهات: المشرف العام والمطوّر ---------- */
const orgLink = o => `${SITE}#org/${o.slug}`;
P.orgs = () => {
  if (!ready) return loading('الجهات'); if (!db) return offline(); if (!boss()) return guard();
  return live('الجهات', 'كل الجهات', 'لكل جهة مسؤول ومدرّبون ومتدرّبون، ولا ترى جهة بيانات غيرها.', async () => {
    const dev = user.role === 'developer', [, hp, st] = await Promise.all([loadOrgs(), dev ? ask(db.rpc('platform_health')) : null, dev ? account({ action: 'status' }, 'assistant').catch(() => null) : null]), T = k => orgs.reduce((a, o) => a + o[k], 0);
    return `<div class="nums"><div><b>${orgs.length}</b>الجهات</div><div><b>${T('trainers')}</b>المدرّبون</div><div><b>${T('trainees')}</b>المتدرّبون</div><div><b>${T('week')}</b>نشطوا هذا الأسبوع</div></div>
    <ul class="orgs">${orgs.map(o => `<li class="panel stack"><div class="head2"><h2>${esc(o.name)}</h2><span>${o.open ? '' : '<span class="pill">التسجيل مغلق</span>'}${o.pending ? `<span class="pill sent">طلبات جديدة: ${o.pending}</span>` : ''}</span></div><p class="mut">${o.managers ? `المسؤول: ${esc(o.managers)}` : 'لا مسؤول بعد'}</p><dl><div><dt>المدرّبون</dt><dd>${o.trainers}</dd></div><div><dt>المتدرّبون</dt><dd>${o.trainees}</dd></div><div><dt>الدورات</dt><dd>${o.cohorts}</dd></div><div><dt>بدؤوا</dt><dd>${o.started}</dd></div><div><dt>أتمّوا</dt><dd>${o.finished}</dd></div></dl><div class="row"><a class="btn" href="#staff${o.id === user.org.id ? '' : '/' + o.id}">افتح لوحة الجهة</a><button class="btn line" data-act="ocopy" data-s="${esc(o.slug)}">انسخ رابط التسجيل</button><button class="btn text" data-act="oedit" data-o="${o.id}">عدّل</button></div></li>`).join('')}</ul>
    <form class="panel stack" data-form="org"><h2>أضف جهة جديدة</h2><p class="mut">تأخذ الجهة المنصة كاملة بكل دروسها، وتبدأ بلا أي حسابات أو دورات.</p><div class="two">${F('اسم الجهة', 'name', 'text', 'maxlength="60" minlength="2" required placeholder="مثال: مركز النور للتدريب"')}${F('رابطها بالإنجليزية', 'slug', 'text', 'dir="ltr" maxlength="30" minlength="2" required autocomplete="off" placeholder="alnour"')}</div>${err}<div class="row"><button class="btn">أنشئ الجهة</button></div></form>
    ${hp ? health(hp) : ''}
    ${dev ? aiPanel(st) : ''}
    ${dev ? '<section class="panel stack"><h2>نسخة احتياطية</h2><p class="mut">الخطة المجانية لا تحفظ نسخًا احتياطية. نزّل نسخة كل أسبوع واحفظها في مكان خاص. دفاتر المحاسبة لا تدخل فيها.</p><div class="row"><button class="btn line" data-act="export">نزّل نسخة الآن</button></div></section><section class="panel stack"><h2>روابط المطوّر</h2><div class="row"><a class="btn line" href="https://supabase.com/dashboard/project/pmlrkawjoyyxtibcxprx" target="_blank" rel="noopener">قاعدة البيانات</a><a class="btn line" href="https://github.com/m08ij/tazkiya" target="_blank" rel="noopener">الكود</a><a class="btn line" href="https://github.com/m08ij/tazkiya/actions" target="_blank" rel="noopener">الفحص اليومي</a></div></section>' : ''}`;
  });
};
const aiPanel = s => { const q = s?.quota; return `<section class="panel stack"><h2>المساعد الذكي</h2>${!s ? '<p>تعذّر الوصول إلى المساعد الآن.</p>' : !s.ready ? '<p>بانتظار المفتاح. أنشئ مفتاحًا في OpenRouter، ثم أضفه في أسرار الخادم باسم <bdi dir="ltr"><b>OPENROUTER_API_KEY</b></bdi>.</p>' : q?.bad ? '<p>المفتاح المحفوظ غير صالح. استبدله في أسرار الخادم.</p>' : `<p>يعمل بنماذج مجانية فقط.${q?.limit ? ` النموذج الأفضل الآن: <bdi dir="ltr">${esc(s.model || '')}</bdi>. طلبات اليوم: <b>${num(q.used)}</b> من ${num(q.limit)}.` : ''}</p><p>${s.backup ? 'Groq مفعّل احتياطًا عند الازدحام.' : 'لتقليل الازدحام أضف مفتاح Groq المجاني في أسرار الخادم باسم <bdi dir="ltr"><b>GROQ_API_KEY</b></bdi>.'}</p>`}<div class="row">${APP.aiKey}<a class="btn line" href="https://openrouter.ai/settings/keys" target="_blank" rel="noopener">مفاتيح OpenRouter</a><a class="btn line" href="https://console.groq.com/keys" target="_blank" rel="noopener">مفاتيح Groq</a></div></section>`; };
FORM.org = remote(async d => {
  const name = val(d, 'name'), slug = val(d, 'slug').toLowerCase(); if (!/^[a-z0-9][a-z0-9-]{1,29}$/.test(slug)) throw { code: 'bad_slug' };
  await ask(db.rpc('save_org', { p_id: null, p_name: name, p_slug: slug, p_open: true })); render(true);
  tell('الجهة جاهزة. أخبر مسؤولها', `السلام عليكم، منصة التدريب الخاصة بـ«${name}» جاهزة.\nسجّل حسابك من هذا الرابط، وسنفعّله مسؤولًا عن الجهة:\n${orgLink({ slug })}`);
});
ACT.ocopy = b => setUp(orgLink({ slug: b.dataset.s }), 'نُسخ رابط التسجيل');
ACT.oedit = async b => {
  const o = orgs.find(x => x.id === b.dataset.o); let name = o.name, on = o.open;
  const r = modal(`<h2>عدّل الجهة</h2><label class="f">الاسم<input type="text" id="oname" maxlength="60" value="${esc(name)}"></label>${o.slug === 'main' ? '' : `<label class="opt"><input type="checkbox" id="oopen"${on ? ' checked' : ''}><span>التسجيل مفتوح<br><small class="mut">إغلاقه يمنع الحسابات الجديدة، ولا يمس الحسابات الحالية.</small></span></label>`}<div class="row"><button class="btn" value="ok">احفظ</button><button class="btn line" value="">إلغاء</button></div>`);
  $('#oname').oninput = e => { name = e.target.value.trim(); }; if ($('#oopen')) $('#oopen').onchange = e => { on = e.target.checked; };
  if (await r !== 'ok') return; if (name.length < 2) return toast(MSG.org_name);
  try { await ask(db.rpc('save_org', { p_id: o.id, p_name: name, p_slug: null, p_open: on })); await loadMe(); toast('حُفظت الجهة'); render(true); } catch (e) { toast(say(e)); }
};
P.org = slug => {
  if (!ready) return loading('التسجيل'); if (!db) return offline();
  return live('التسجيل', 'أهلًا بك', '', async box => {
    const o = (await ask(db.rpc('peek_org', { p_slug: slug || '' })))[0]; if (!o) return '<div class="res bad stack"><p>لا توجد جهة بهذا الرابط. تأكد منه ممن أرسله.</p><div class="row"><a class="btn" href="#home">الرئيسية</a></div></div>';
    const h = $('.lead h1'); if (h && box.isConnected) h.textContent = o.name;
    if (user) return `<div class="panel stack" style="max-width:720px"><p>${user.org?.slug === o.slug ? 'حسابك مسجّل في هذه الجهة.' : `حسابك مسجّل في «${esc(user.org?.name || '')}». لتسجّل هنا اخرج منه أولًا، واستخدم بريدًا آخر.`}</p><div class="row"><a class="btn" href="#${isStaff() ? 'class' : 'home'}">تابع بحسابك</a></div></div>`;
    guestOrg = { slug: o.slug, name: o.name }; try { localStorage.setItem(ORGK, JSON.stringify(guestOrg)); } catch { /* تكفي هذه الجلسة */ } sessionStorage.removeItem('tz-join'); badge();
    return `<div class="panel stack" style="max-width:720px"><h2>${o.open ? 'سجّل لتبدأ' : 'التسجيل مغلق الآن'}</h2><p>برنامج من ثماني وحدات في تزكية النفس، بدروس قصيرة وتطبيق يومي ومتابعة من مدرّب.</p><div class="row">${o.open ? '<a class="btn big" href="#account/new">اطلب حسابًا</a>' : ''}<a class="btn line big" href="#account">عندي حساب</a></div></div>`;
  });
};
const who = b => team.find(x => x.id === b.dataset.u);
const work = fn => async b => { b.disabled = true; try { await fn(b); } catch (e) { toast(say(e)); if (b.isConnected) b.disabled = false; } };
const gname = id => groups.find(g => g.id === id)?.name || '';
const approve = async x => { const c = $('#rc-' + x.id)?.value || null; await ask(db.rpc('approve_to', { p_user: x.id, p_cohort: c })); return c; };
ACT.uok = work(async b => { const x = who(b), c = await approve(x), g = gname(c); render(true); tell(`قُبل طلب ${x.name}`, welcome(x.name, g), x.email); });
ACT.uall = work(async b => { const L = team.filter(x => !x.approved); if (!(await sure(`توافق على ${L.length} من الطلبات دفعة واحدة؟`))) { b.disabled = false; return; } for (const x of L) await approve(x); toast('فُعّلت كل الحسابات'); uf = 'never'; render(true); });
ACT.utell = b => { const x = who(b); tell(`أخبر ${x.name}`, welcome(x.name, x.cohorts), x.email); };
ACT.uadd = work(async b => { const x = who(b); let c = groups[0].id; if (groups.length > 1) { let v = c; const r = modal(`<h2>أضف ${esc(x.name)} إلى دورة</h2>${pick('addto', c)}<div class="row"><button class="btn" value="ok">أضفه</button><button class="btn line" value="">إلغاء</button></div>`); $('#addto').onchange = e => { v = e.target.value; }; if (await r !== 'ok' || !v) { b.disabled = false; return; } c = v; } await ask(db.rpc('add_to_cohort', { p_user: x.id, p_cohort: c })); toast(`أُضيف ${x.name} إلى «${gname(c)}»`); render(true); });
ACT.addall = work(async b => { const c = b.dataset.v || $('#toc')?.value, L = loners(); if (!c) { toast('اختر الدورة أولًا'); b.disabled = false; return; } if (!(await sure(`يُضاف إلى «${gname(c)}»: ${L.map(x => x.name).join('، ')}.`, 'أضفهم'))) { b.disabled = false; return; } for (const x of L) await ask(db.rpc('add_to_cohort', { p_user: x.id, p_cohort: c })); toast('أُضيفوا إلى الدورة'); render(true); });
ACT.ufilt = b => { uf = b.dataset.f; $$('[data-act=ufilt]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#ut').innerHTML = userRows(); };
ACT.golist = b => { uf = b.dataset.v; uq = ''; seenHtml.delete('#staff'); go('staff'); };
ACT.focusnew = () => { $('#newc').open = true; $('#newc input').focus(); };
ACT.clrerr = work(async () => { await ask(db.rpc('clear_errors')); render(true); });
ACT.udel = work(async b => { const x = who(b); if (!(await sure(x.approved ? `يُحذف حساب ${x.name} وتقدّمه وواجباته نهائيًا. هل تتابع؟` : `يُرفض طلب ${x.name} ويُحذف. هل تتابع؟`))) { b.disabled = false; return; } await account({ action: 'staff_delete', user: x.id }); toast(x.approved ? 'حُذف الحساب' : 'رُفض الطلب'); render(true); });
ACT.ucode = work(async b => { const x = who(b); if (!(await sure(`يُصدر رمز جديد لـ ${x.name} ويبطل رمزه القديم. هل تتابع؟`))) { b.disabled = false; return; } const r = await account({ action: 'staff_code', user: x.id }); staffCode = { id: x.id, name: x.name, email: x.email, code: r.code, mfa: r.mfa }; render(); });
ACT.umfa = async b => { if (!(await sure(`أوقف التحقق بخطوتين لحساب ${staffCode.name} فقط إن تأكدت أنه هو من طلب، كأن تتصل به. هل تتابع؟`, 'أوقفه'))) return; b.disabled = true; try { await account({ action: 'staff_mfa', user: staffCode.id }); staffCode.mfa = false; toast('توقّف التحقق بخطوتين لهذا الحساب'); render(true); } catch (e) { toast(say(e)); b.disabled = false; } };
const ROLED = { trainee: ['متدرّب', 'يتعلّم وينضم إلى الدورات.'], trainer: ['مدرّب', 'يدير دوراته ومتدرّبيها، ولا يرى دورات غيره.'], manager: ['مسؤول الجهة', 'يدرّب، ويوافق على الحسابات، ويعيّن المدرّبين في جهته.'] };
ACT.urole = work(async b => {
  const x = who(b); let v = x.role;
  const r = modal(`<h2>دور ${esc(x.name)}</h2><fieldset class="roles"><legend class="vh">الدور</legend>${Object.entries(ROLED).filter(([k]) => k !== 'manager' || boss()).map(([k, t]) => `<label class="opt"><input type="radio" name="role" value="${k}"${k === v ? ' checked' : ''}><span>${t[0]}<br><small class="mut">${t[1]}</small></span></label>`).join('')}</fieldset>${x.role === 'trainee' && x.cohorts ? '<p class="mut">إذا غيّرت دوره يخرج من دوراته متدرّبًا، وتُحذف واجباته المسلَّمة فيها.</p>' : ''}<div class="row"><button class="btn" value="ok">احفظ الدور</button><button class="btn line" value="">إلغاء</button></div>`);
  $$('.roles input').forEach(i => { i.onchange = () => { v = i.value; }; });
  if (await r !== 'ok' || v === x.role) { b.disabled = false; return; }
  await ask(db.rpc('set_role', { p_user: x.id, p_role: v })); toast(`صار ${x.name}: ${ROLED[v][0]}`); render(true);
});
ACT.ucopy = () => setUp(`مرحبًا ${staffCode.name}، هذا رمز لتختار كلمة مرور جديدة في منصة تزكية:\n${staffCode.code}\nافتح الرابط، واكتب بريدك والرمز وكلمة المرور الجديدة:\n${SITE}#account/reset`, 'نُسخت الرسالة');
ACT.uhide = () => { staffCode = null; render(true); };
document.addEventListener('input', e => { if (e.target.id === 'uq') { uq = e.target.value; $('#ut').innerHTML = userRows(); } });

/* ---------- يوم المتدرّب ---------- */
const left = d => { const n = Math.round((new Date(d + 'T12:00') - new Date(dkey(new Date()) + 'T12:00')) / 864e5); return n < 0 ? 'انتهى موعده' : n === 0 ? 'موعده اليوم' : n === 1 ? 'بقي يوم واحد' : n === 2 ? 'بقي يومان' : n < 11 ? `بقي ${n} أيام` : `بقي ${n} يومًا`; };
APP.today = () => {
  const m = me(); if (m?.role !== 'trainee') return null;
  const S = APP.S, st = APP.stat(), np = APP.nextPart(), c = learning()[0], my = c ? mine.subs.filter(s => s.cohort_id === c.id) : [], u = np && C[+np.h.split('/')[1].split('-')[0] - 1];
  const redo = my.find(s => s.status === 'redo'), hw = c && C.find(x => full(x) && !my.some(s => s.unit === x.id)), nm = esc(firstName(S.name || ''));
  const list = [
    redo && { t: `عدّل واجب «${C[redo.unit - 1].name}»`, d: esc(redo.feedback.length > 90 ? redo.feedback.slice(0, 90) + '…' : redo.feedback), h: 't/' + redo.unit, b: 'عدّل الواجب' },
    np && { t: np.t, d: `الوحدة ${u.id}: ${u.name}${!st.on ? '، دقائق قليلة' : ''}`, h: np.h, b: st.on ? 'أكمل' : 'ابدأ الدرس' },
    APP.wirdToday(),
    !S.pre && { t: 'قِس نفسك', d: 'عشر عبارات قصيرة، وتقارن النتيجة في نهاية البرنامج.', h: 'measure', b: 'ابدأ القياس' },
    hw && np?.h !== 't/' + hw.id && { t: `سلّم واجب «${hw.name}»`, d: 'أتممت الوحدة، وبقي أن يقرأ مدرّبك واجبك.', h: 't/' + hw.id, b: 'افتح الواجب' },
    st.due && { n: st.due, t: 'بطاقات حان موعد مراجعتها', h: 'cards', b: 'راجعها' },
    !np && !S.post && { t: 'قِس نفسك مرة ثانية', d: 'لترى ما تغيّر منذ البداية.', h: 'measure', b: 'ابدأ القياس' },
    st.on && { t: 'حاسب نفسك الليلة', d: st.day ? `وضعت ${st.day} من 10 علامات` : 'عشر علامات قبل النوم.', done: st.day > 0, h: 'journal', b: 'افتح الدفتر' }
  ].filter(Boolean);
  const gu = c?.goal_unit && C[c.goal_unit - 1];
  return { h: nm ? `أهلًا ${nm}` : 'أهلًا بك', p: m.approved === false ? 'طلبك قيد المراجعة، والدروس مفتوحة لك من الآن.' : c ? `أنت في «${esc(c.name)}» مع ${esc(c.trainer?.name || 'مدرّبك')}.` : 'حسابك مفعّل، والدروس مفتوحة لك.', title: st.on ? 'خطواتك اليوم' : 'ابدأ من هنا', list,
    side: recNote() + (m.approved === false ? '<div class="note"><h3>بانتظار الموافقة</h3><p>يراجع المسؤول طلبك. ما تنجزه الآن محفوظ في هذا الجهاز، ويُحفظ في حسابك بعد القبول.</p></div>'
      : !c && offers() ? offers()
      : !c ? '<div class="note"><h3>لست في دورة بعد</h3><p>أخبر مدرّبك ليضيفك، أو اكتب رمز الدورة.</p><p><a href="#join">اكتب رمز الدورة</a></p></div>'
      : `${c.notice ? `<div class="note"><h3>رسالة المدرّب${newNt(c) ? ' <span class="pill sent">جديدة</span>' : ''}</h3><p class="pre">${esc(c.notice)}</p></div>` : ''}<section class="panel stack"><h2>${c.plan_start ? 'وحدة الدورة الآن' : gu ? 'هدف الدورة' : esc(c.name)}</h2>${gu ? `<p><b>${gu.name}</b>${full(gu) ? '. أتممته' : c.goal_date ? `، ${left(c.goal_date)}` : ''}</p>${c.plan_start && !full(gu) && u && u.id < gu.id ? `<p class="mut">أنت الآن في «${u.name}». لا بأس، درس في اليوم يكفي لتلحق بالدورة.</p>` : ''}` : '<p class="mut">تجد هنا رسائل مدرّبك وهدف الأسبوع.</p>'}<a class="btn line" href="#class">افتح دورتي${unseen() ? ` (${unseen()} جديد)` : ''}</a></section>`) + remindBox() };
};

/* تذكير يومي من تقويم الهاتف: لا خادم ولا أذونات */
const remindBox = () => APP.S.remind ? '' : '<section class="panel stack" id="remind"><h2>تذكير كل يوم</h2><p class="mut">اختر الوقت الذي يناسبك، ويذكّرك تقويم هاتفك ببطاقة اليوم ودرسك.</p><div class="row"><button class="btn line" data-act="remind">أضف التذكير</button><button class="btn text" data-act="noremind">لا أحتاجه</button></div></section>';
ACT.noremind = () => { APP.S.remind = 1; store(); $('#remind')?.remove(); };
ACT.remind = async () => {
  let t = '20:00'; const r = modal(`<h2>متى نذكّرك؟</h2><label class="f">الوقت<input type="time" id="rtime" value="${t}" required></label><p class="mut">يُضاف موعد يومي لمدة شهرين. تغيّره أو تحذفه من التقويم متى شئت.</p><div class="row"><button class="btn" value="ics">تقويم الآيفون</button><button class="btn" value="g">تقويم Google</button><button class="btn text" value="">أغلق</button></div>`);
  $('#rtime').addEventListener('input', e => { if (e.target.value) t = e.target.value; });
  const v = await r; if (!v) return;
  const d = new Date(), [h, m] = t.split(':').map(Number); d.setHours(h, m, 0, 0); if (d < new Date()) d.setDate(d.getDate() + 1);
  const f = x => dkey(x).replace(/-/g, '') + 'T' + String(x.getHours()).padStart(2, '0') + String(x.getMinutes()).padStart(2, '0') + '00', a = f(d), b = f(new Date(+d + 6e5)), title = 'بطاقة اليوم ودرسك في منصة تزكية', rule = 'RRULE:FREQ=DAILY;COUNT=60';
  if (v === 'g') open('https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${a}/${b}`, recur: rule, details: SITE }), '_blank', 'noopener');
  else { const u = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//tazkiya//AR', 'BEGIN:VEVENT', `UID:${APP.S.id}-daily@tazkiya`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${a}`, `DTEND:${b}`, rule, `SUMMARY:${title}`, `URL:${SITE}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')], { type: 'text/calendar;charset=utf-8' })); dl(u, 'tazkiya.ics'); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  APP.S.remind = 1; store(); $('#remind')?.remove(); toast('أكمل الإضافة من التقويم');
};

/* تسليم الواجب من صفحة الوحدة */
APP.canHand = () => learning().length === 1;
APP.hand = async (id, b) => {
  const a = (APP.S.task[id] || '').trim(), c = learning()[0]; if (!a) return toast('اكتب إجابتك أولًا'); if (!c) return render(true);
  const s = mine.subs.find(x => x.cohort_id === c.id && x.unit === +id); if (s && s.answer === a) return toast(s.status === 'redo' ? 'عدّل إجابتك أولًا، ثم سلّمها' : 'هذه الإجابة مسلَّمة بالفعل');
  b.disabled = true; try { await ask(db.rpc('submit_task', { p_cohort: c.id, p_unit: +id, p_answer: a })); await loadMine(); toast('سُلّم الواجب إلى مدرّبك'); render(true); } catch (e) { b.disabled = false; toast('إجابتك محفوظة. ' + say(e)); }
};
APP.taskExtra = id => {
  const cs = learning(); if (!cs.length) return '';
  const a = (APP.S.task[id] || '').trim();
  return `<section class="stack" id="handin">${cs.map(c => { const s = mine.subs.find(x => x.cohort_id === c.id && x.unit === +id), same = s && s.answer === a; return `<div class="panel stack"><h2>${esc(c.name)}</h2>${s ? `<p>${pill(s.status)}</p>` : '<p class="mut">لم تسلّم هذا الواجب بعد.</p>'}${s?.feedback ? `<p class="fbk pre"><b>ملاحظة المدرّب:</b> ${esc(s.feedback)}</p>` : ''}${cs.length === 1 ? '' : !a ? '<p class="mut">اكتب إجابتك واحفظها أولًا، ثم سلّمها.</p>' : same && s.status !== 'redo' ? '' : same ? '<p class="mut">عدّل إجابتك واحفظها، ثم سلّمها من جديد.</p>' : `<button class="btn" data-act="handin" data-c="${c.id}" data-n="${id}">${s ? 'سلّم الإجابة المعدّلة' : 'سلّم الواجب إلى مدرّبك'}</button>`}</div>`; }).join('')}</section>`;
};
ACT.handin = async b => {
  const ta = $('[data-form=task] textarea'), id = b.dataset.n; if (ta && ta.value.trim() !== (APP.S.task[id] || '').trim()) return toast('عندك تعديل لم يُحفظ. احفظ الواجب أولًا');
  b.disabled = true; try { await ask(db.rpc('submit_task', { p_cohort: b.dataset.c, p_unit: +id, p_answer: APP.S.task[id] })); await loadMine(); toast('سُلّم الواجب إلى مدرّبك'); render(true); } catch (e) { b.disabled = false; toast(say(e)); }
};

/* ---------- التحقق والخصوصية ---------- */
P.verify = code => {
  const f = `<form class="panel stack" data-form="verify" style="max-width:560px">${F('رقم التحقق المكتوب على الشهادة', 'code', 'text', `dir="ltr" autocomplete="off" required maxlength="20" class="ltrcode" value="${esc(code || '')}"`)}<button class="btn">تحقّق</button></form>`;
  if (!code) return ['التحقق من شهادة', page('التحقق من شهادة', 'لكل شهادة اعتمدها مدرّب رقم خاص بها.', f)];
  if (!ready) return loading('التحقق من شهادة'); if (!db) return offline();
  return live('التحقق من شهادة', 'التحقق من شهادة', '', async () => { const c = (await ask(db.rpc('verify_cert', { p_code: code })))[0]; return (c ? `<div class="cheer">${lamp(1)}<div><h2>شهادة صحيحة</h2><p><b>${esc(c.name)}</b> أتمّ البرنامج في «${esc(c.cohort)}».</p><p>اعتمدها المدرّب ${esc(c.trainer)}، ${date(c.issued_at)}.</p></div></div>` : '<div class="res bad"><p>لا توجد شهادة معتمدة بهذا الرقم. تأكد من كتابته كاملًا.</p></div>') + f; });
};
FORM.verify = d => go('verify/' + val(d, 'code').toUpperCase().replace(/[^A-Z0-9]/g, ''));
P.privacy = () => ['الخصوصية', page('ماذا نحفظ ومن يراه؟', '', `<div class="stack"><div class="tbl st"><table><thead><tr><th scope="col">البيانات</th><th scope="col">أين تُحفظ</th><th scope="col">من يراها في المنصة</th></tr></thead><tbody>${[['تقدّمك بلا حساب', 'في متصفحك فقط', 'أنت'], ['تقدّمك مع حساب', 'في متصفحك وفي حسابك', 'أنت'], ['اسمك وبريدك وآخر دخول واسم دورتك', 'في حسابك', 'أنت ومسؤول جهتك والمشرف العام والمطوّر'], ['إحصاء الجهة: عدد المتدرّبين ومن بدأ وأتمّ، بلا أسماء', 'لدى المنصة', 'مسؤول جهتك والمشرف العام والمطوّر'], ['ملخص تقدّمك: الدروس والاختبارات ومجموع القياس وآخر نشاط', 'في حسابك', 'أنت ومدرّب الدورة التي انضممت إليها والمطوّر'], ['أعطال الصفحات: نص العطل ونوع الجهاز، بلا اسمك', 'لدى المنصة 30 يومًا', 'المطوّر'], ['الواجب الذي سلّمته', 'في الدورة', 'أنت ومدرّب الدورة والمطوّر'], ['روابط المكتبة ونصوصها', 'في الدورة', 'متدرّبو الدورة ومدرّبها والمطوّر'], ['مراجع الجهة', 'العنوان والمؤلف لكل أعضاء الجهة. أما نص الصفحات فيبحث فيه المساعد', 'من أضافه والمسؤول'], ['سؤالك للمساعد', 'لا تحفظه المنصة. يُرسل دون اسمك إلى OpenRouter ومزوّد النموذج المجاني، أو إلى Groq عند الازدحام، وقد يحتفظون به', 'لا أحد في المنصة'], ['دفتر المحاسبة', 'في متصفحك، وفي حسابك إن اخترت ذلك', 'أنت وحدك'], ['وردي اليومي: ما سجّلته وخططك', 'في متصفحك، وفي حسابك إن اخترت ذلك', 'أنت وحدك'], ['تذكيرات الورد: عنوان الإشعار وأوقاته', 'في حسابك حتى توقفها. الإشعار يمرّ فارغًا عبر خدمة متصفحك، ونصه يُكتب على جهازك', 'لا أحد في المنصة'], ['شهادة اعتمدها مدرّبك', 'في الدورة', 'كل من يعرف رقم التحقق يرى الاسم والدورة والمدرّب والتاريخ']].map(r => `<tr><th scope="row">${r[0]}</th><td data-l="أين تُحفظ">${r[1]}</td><td data-l="من يراها">${r[2]}</td></tr>`).join('')}</tbody></table></div><p>تُحفظ بيانات الحسابات لدى خدمة Supabase في خادم بألمانيا. مطوّر المنصة يرى تقدّم المتدرّبين وواجباتهم المسلَّمة وقد يراجعها، ويستطيع الوصول إلى قاعدة البيانات عند الصيانة، فلا تكتب في الواجبات ما لا تريد حفظه خارج جهازك.</p><p>كلمة المرور محفوظة مشفّرة ولا يراها أحد. إذا نسيتها يستطيع مسؤول جهتك أو المشرف العام أو المطوّر إصدار رمز لتختار غيرها، ويُسجَّل ذلك ويظهر لك في حسابك. إذا دخلت بحساب جوجل أخذت المنصة اسمك وبريدك وصورتك منه فقط، ولا تصل إلى كلمة مروره ولا رسائلك. لا نستخدم إعلانات ولا أدوات تتبّع، والخطوط من المنصة نفسها. كلمة المرور الجديدة تُقارن بقوائم التسريبات المعروفة بجزء من بصمتها، لا بها هي. يحفظ المطوّر نسخة احتياطية عند الحاجة، بلا دفاتر المحاسبة ولا الأوراد. ويُمسح سجل الإدارة بعد ستة أشهر، وسجل الأعطال بعد شهر. وإذا شغّلت فيديو أو ملفًا من المكتبة اتصل متصفحك بيوتيوب أو Google أو بموقع الملف. وصور بطاقة اليوم تُعرض من Google Drive أيضًا، وعلامات إنجازها تُحفظ مع تقدّمك. ويمكنك حذف حسابك وكل بياناته من <a href="#account">صفحة الحساب</a>.</p></div>`)];

APP.wipeRemote = async () => { APP.S.uid = user?.id; if (user) { store(); await sync(true); } };
APP.staffHome = () => { if (!isStaff()) return; const k = waiting; return `<h1>أهلًا ${esc((APP.S.name || '').trim().split(' ')[0])}</h1><p>${k ? `طلبات تسجيل بانتظار موافقتك: <b>${k}</b>` : 'لا طلبات تسجيل جديدة الآن.'}</p><div class="row">${teaches() ? '<a class="btn lit big" href="#class">افتح لوحة المدرّب</a>' : ''}${runs() ? `<a class="btn ${teaches() ? 'line' : 'lit'} big" href="#staff">الحسابات والطلبات</a>` : ''}</div>`; };
APP.rpc = (n, a) => ask(db.rpc(n, a)); APP.signedIn = () => !!user; APP.isStaff = isStaff; APP.call = account;
APP.afterRender = badge;
/* أعطال المتصفح تصل إلى لوحة المطوّر بلا هوية صاحبها */
let sent = 0;
const report = m => { if (!user || sent >= 3 || !m || /fetch|network|load failed|ResizeObserver/i.test(m)) return; sent++; const a = navigator.userAgent; db?.rpc('log_error', { p_msg: String(m), p_page: location.hash.slice(1).split('/')[0], p_agent: [/iPhone|iPad/.test(a) ? 'iOS' : /Android/.test(a) ? 'Android' : /Windows/.test(a) ? 'Windows' : /Mac/.test(a) ? 'Mac' : 'آخر', (a.match(/(Edg|SamsungBrowser|Firefox|CriOS|Chrome|Version)\/\d+/) || [''])[0]].join(' ').trim() }).then(() => {}, () => {}); };
addEventListener('error', e => { if (e.filename?.startsWith(location.origin)) report(`${e.message} (${e.filename.split('/').pop().split('?')[0]}:${e.lineno})`); });
addEventListener('unhandledrejection', e => report(e.reason?.message));

/* ---------- البداية ---------- */
APP.start();
const lib = () => new Promise((ok, no) => { if (window.supabase) return ok(); const t = document.createElement('script'); t.src = 'js/vendor/supabase.js?v=' + APP.V; t.onload = ok; t.onerror = no; document.head.append(t); });
let fromG = false;
(async () => {
  try {
    await lib(); db = window.supabase.createClient(URL_, PUB, { auth: { storageKey: 'tazkiya-auth', detectSessionInUrl: false, flowType: 'pkce' } });
    // العودة من جوجل: الرمز في العنوان يُستبدل بجلسة ثم يُحذف من العنوان
    const q = new URLSearchParams(location.search), gc = q.get('code'), ge = /[?#&]error(_code)?=/.test(location.search + location.hash); let back = false;
    if (gc || ge) { history.replaceState(null, '', SITE + '#account'); render(true); const { error } = gc ? await db.auth.exchangeCodeForSession(gc) : { error: {} }; if (error) toast(MSG.google); else back = true; }
    const { data } = await db.auth.getSession();
    if (data.session && !(await gate())) { data.session = null; back = false; toast(MSG.mfa_stop); }
    if (back) { const { error } = await db.rpc('claim_signup', { p_join: sessionStorage.getItem('tz-join') || '', p_org: guestOrg?.slug || '' }); if (error) toast(say(error)); fromG = true; }
    if (data.session) { user = { id: data.session.user.id, email: data.session.user.email }; if (hint && hint.id !== user.id) hint = null; badge(); await Promise.race([enter(data.session.user), new Promise(r => setTimeout(r, 12000))]); if (fromG) { ready = true; toast('أهلًا ' + (APP.S.name || '')); after(); } }
    else if (hint) { hint = null; mine = { cohorts: [], subs: [], certs: [] }; localStorage.removeItem(MEK); }
    // أُغلقت الجلسة من جهاز آخر أو بتغيير كلمة المرور: لا تبقى بيانات صاحبها ظاهرة، وتعود إليه عند دخوله
    if (!data.session && APP.S.uid && !localStorage.getItem('tazkiya-auth')) { localStorage.setItem(slot(APP.S.uid), JSON.stringify(APP.S)); APP.S = { ...APP.blank(), theme: APP.S.theme }; store(); render(true); }
  } catch (e) { console.warn(e); }
  ready = true; badge(); APP.drawNav(); if (user) APP.pushTouch(); APP.tourOnce(isStaff());
  if (/^(|#home|#(account|class|join|staff|org|ask|refs|daily|wird|l\/|t\/|verify\/).*)$/.test(location.hash) && !typing()) render(true);
  db?.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && user && !leaving) setTimeout(() => location.reload()); });
})();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /[?&]sw/.test(location.search))) addEventListener('load', () => navigator.serviceWorker.register('sw.js?v=' + APP.V).catch(() => {}));
})();
