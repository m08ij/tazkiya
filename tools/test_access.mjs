// فحص الخادم الحي بحسابات مؤقتة داخل جهتين مؤقتتين، فلا يلمس أي حساب حقيقي.
// 1) من قاعدة البيانات: insert into orgs (slug, name) values ('zz-test', 'zz-test'), ('zz-test2', 'zz-test2');
// 2) node tools/test_access.mjs prep state.json
// 3) من قاعدة البيانات: update profiles set role = 'manager', approved = true where name = 'zz-mgr' and org_id = (select id from orgs where slug = 'zz-test');
// 4) node tools/test_access.mjs run state.json
// 5) احذف حسابات الجهتين ثم الجهتين.
import { readFileSync, writeFileSync } from 'node:fs';
const U = 'https://pmlrkawjoyyxtibcxprx.supabase.co', K = 'sb_publishable_Le7DvBD-t7yeDpn5ahaFEA_vJKrDxCa';
const call = async (path, { t, m = 'POST', b, h = {} } = {}) => { const r = await fetch(U + path, { method: m, headers: { apikey: K, 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}), ...h }, body: b ? JSON.stringify(b) : undefined }); const x = await r.text(); let j; try { j = JSON.parse(x); } catch { j = x; } return { s: r.status, j }; };
const acct = (b, t) => call('/functions/v1/account', { b, t }), rpc = (n, u, b) => call('/rest/v1/rpc/' + n, { t: u?.t, b: b || {} }), read = (q, u) => call('/rest/v1/' + q, { t: u.t, m: 'GET' });
const login = (email, password) => call('/auth/v1/token?grant_type=password', { b: { email, password } });
let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); }, no = (n, r, m) => ok(n, r.s >= 400 && (!m || r.j.message === m || r.j.error === m), r), yes = (n, r) => ok(n, r.s < 300, r);
const [, , stage, file] = process.argv, run = Date.now().toString(36);
if (stage === 'prep') {
  const L = []; for (const [n, org] of [['zz-mgr', 'zz-test'], ['zz-tr', 'zz-test'], ['zz-a', 'zz-test'], ['zz-out', 'zz-test2']]) { const email = `${n}-${run}@example.com`, password = crypto.randomUUID(), r = await acct({ action: 'signup', email, password, name: n, org }); L.push({ n, email, password, code: r.j.code }); if (!r.j.code) console.log('FAIL', n, r); }
  writeFileSync(file, JSON.stringify(L)); console.log('ready'); process.exit();
}
const L = JSON.parse(readFileSync(file)); for (const u of L) { const r = await login(u.email, u.password); u.t = r.j.access_token; u.id = r.j.user?.id; }
const [M, T, a, x] = L;
ok('accounts', L.every(u => u.t)); no('unknown org', await acct({ action: 'signup', email: `q${run}@example.com`, password: crypto.randomUUID(), name: 'q', org: 'zz-none' }), 'org_closed');
let r = await rpc('staff_users', M); ok('manager sees own org only', r.j.length === 3, r.j.length); no('manager no org list', await rpc('org_overview', M), 'not_staff');
no('pending cannot report', await call('/rest/v1/reports', { t: a.t, b: { user_id: a.id } }));
for (const u of [T, a]) yes('approve', await rpc('approve_to', M, { p_user: u.id, p_cohort: null })); no('no approve elsewhere', await rpc('approve_to', M, { p_user: x.id, p_cohort: null }), 'not_staff');
yes('set trainer', await rpc('set_role', M, { p_user: T.id, p_role: 'trainer' })); no('no manager by manager', await rpc('set_role', M, { p_user: T.id, p_role: 'manager' }), 'not_allowed'); no('trainee no role', await rpc('set_role', a, { p_user: a.id, p_role: 'trainer' }), 'not_staff');
r = await call('/rest/v1/cohorts?select=id,code', { t: T.t, b: { name: 'zz cohort', listed: true, about: 'x' }, h: { Prefer: 'return=representation' } }); yes('trainer cohort', r); const c = r.j[0];
r = await rpc('open_cohorts', a); ok('listed', r.j.length === 1, r); yes('joins', await rpc('join_open', a, { p_cohort: c.id })); no('outsider', await rpc('join_open', x, { p_cohort: c.id }), 'pending');
r = await read('profiles?select=name,role,approved,super,org:orgs(id,slug,name)&id=eq.' + a.id, a); ok('profile with org', r.j[0]?.org?.slug === 'zz-test', r);
r = await read('cohorts?select=id,listed,about,trainer:profiles!cohorts_owner_fkey(name),members(count)', a); ok('cohort embed', r.j[0]?.trainer?.name === 'zz-tr', r);
r = await read('members?select=user_id,profiles(name,reports(lessons))&cohort_id=eq.' + c.id, T); ok('trainer sees member', r.j[0]?.profiles?.name === 'zz-a', r); r = await read('cohorts?select=id', M); ok('manager not inside cohort', r.j.length === 0, r);
const res = (u, b) => call('/rest/v1/resources', { t: u.t, b: { cohort_id: c.id, ...b } }), ai = (b, t) => call('/functions/v1/assistant', { b, t });
yes('trainer adds video', await res(T, { kind: 'video', title: 'zz video', url: 'https://youtu.be/abcdefghijk', unit: 1 })); yes('trainer adds text', await res(T, { kind: 'text', title: 'zz text', body: 'نص مرجعي تجريبي '.repeat(5) })); no('trainee cannot add', await res(a, { kind: 'link', title: 'zz', url: 'https://a.b/c' })); no('no js link', await res(T, { kind: 'link', title: 'zz', url: 'javascript:alert(1)' }));
for (const [n, u, k] of [['member', a, 2], ['outsider', x, 0], ['manager', M, 0]]) { r = await read('resources?select=id,cohort_id,unit,kind,title,url', u); ok('library: ' + n, r.j.length === k, r); }
r = await call('/rest/v1/refs?select=id', { t: T.t, b: { kind: 'book', title: process.argv[5] || 'zz book', author: process.argv[6] || 'zz author', topic: 'التزكية', shift: -1 }, h: { Prefer: 'return=representation' } }); yes('trainer adds ref', r); const rf = r.j[0]?.id;
no('trainee cannot add ref', await call('/rest/v1/refs', { t: a.t, b: { kind: 'book', title: 'zz', author: 'zz' } })); no('trainee cannot send pages', await ai({ action: 'pages', ref: rf, total: 1, pages: [{ n: 1, t: 'x' }] }, a.t), 'not_allowed');
const book = process.argv[4] ? readFileSync(process.argv[4], 'utf8').split('\f') : ['', 'الزيتونة شجرة مباركة في نص تجريبي للفحص']; for (let i = 0; i < book.length; i += 20) { r = await ai({ action: 'pages', ref: rf, total: book.length, scanned: true, pages: book.slice(i, i + 20).map((t, j) => ({ n: i + j + 1, t })) }, T.t); if (r.s > 299) break; } ok('pages stored', r.j.pages === book.length, r);
r = await read('refs?select=id,pages', a); ok('trainee sees ref', r.j[0]?.pages === book.length, r); r = await read('ref_pages?select=n&limit=3', a); ok('trainee cannot read pages', r.j.length === 0, r); r = await read('refs?select=id', x); ok('outsider sees no ref', r.j.length === 0, r);
r = await ai({ action: 'find', q: process.argv[4] ? 'ما الفرق بين الشهوة والهوى؟' : 'الزيتونة' }, a.t); console.log('find', r.s, JSON.stringify(r.j)); if (r.j.near) ok('assistant finds ref', r.j.near.some(y => y.h === 'refs/' + rf), r);
no('assistant needs login', await ai({ action: 'status' }), 'auth'); no('assistant needs approval', await ai({ action: 'status' }, x.t), 'pending'); r = await ai({ action: 'status' }, a.t); ok('assistant status', typeof r.j.ready === 'boolean' && r.j.quota === null, r); console.log('assistant ready:', r.j.ready);
if (r.j.ready) for (const q of ['ما الفرق بين النفس والروح؟', 'كم سعر البيتكوين؟']) console.log(q, JSON.stringify((await ai({ q }, a.t)).j)); else no('assistant without key', await ai({ q: 'ما القلب؟' }, a.t), 'not_ready');
no('trainer no codes', await acct({ action: 'staff_code', user: a.id }, T.t), 'not_staff'); no('no code elsewhere', await acct({ action: 'staff_code', user: x.id }, M.t), 'not_allowed'); no('no delete elsewhere', await acct({ action: 'staff_delete', user: x.id }, M.t), 'not_allowed'); no('no delete trainer', await acct({ action: 'staff_delete', user: T.id }, M.t), 'not_allowed');
r = await acct({ action: 'staff_code', user: a.id }, M.t); ok('code', !!r.j.code, r); no('staff no self delete', await acct({ action: 'delete' }, T.t), 'staff_self');
r = await acct({ action: 'reset', email: a.email, code: r.j.code, password: crypto.randomUUID() }); ok('reset with code', !!r.j.code, r);
r = await acct({ action: 'staff_delete', user: a.id }, M.t); ok('manager deletes trainee', r.j.ok, r);
console.log(bad ? bad + ' failed' : 'all passed');
