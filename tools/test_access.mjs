// فحص الصلاحيات بحسابات مؤقتة.  1) node tools/test_access.mjs prep state.json
// 2) من قاعدة البيانات: حوّل حساب Dev المؤقت إلى role=developer, approved=true   3) node tools/test_access.mjs run state.json
// يوجد مدرّب واحد فقط، فلا يعمل القسم 2 إلا في مشروع لا مدرّب فيه.
import { readFileSync, writeFileSync } from 'node:fs';
const U = 'https://pmlrkawjoyyxtibcxprx.supabase.co', K = 'sb_publishable_Le7DvBD-t7yeDpn5ahaFEA_vJKrDxCa';
const call = async (path, { t, m = 'POST', b, h = {} } = {}) => { const r = await fetch(U + path, { method: m, headers: { apikey: K, 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}), ...h }, body: b ? JSON.stringify(b) : undefined }); const x = await r.text(); let j; try { j = JSON.parse(x) } catch { j = x } return { s: r.status, j }; };
const acct = (b, t) => call('/functions/v1/account', { b, t });
const run = Date.now().toString(36), rnd = () => crypto.randomUUID();
let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const login = (email, password) => call('/auth/v1/token?grant_type=password', { b: { email, password } });
const mk = async n => { const email = `t-${n}-${run}@example.com`, password = rnd(), r = await acct({ action: 'signup', email, password, name: n }), l = await login(email, password); return { n, email, password, code: r.j.code, t: l.j.access_token, id: l.j.user?.id, r, l }; };
const [, , stage, file] = process.argv, names = ['TrainerA', 'Dev', 'traineeA', 'traineeB', 'outsider'];
if (stage === 'prep') { writeFileSync(file, JSON.stringify(await Promise.all(names.map(mk)))); console.log('ready'); process.exit(); }
const us = JSON.parse(readFileSync(file)); for (const u of us) u.t = (await login(u.email, u.password)).j.access_token;
const [A, D, a, b, x] = us, rep = { Prefer: 'return=representation' }, rpc = (n, u, b) => call('/rest/v1/rpc/' + n, { t: u?.t, b: b || {} }), read = async (tb, u) => (await call(`/rest/v1/${tb}?select=*`, { t: u.t, m: 'GET' })).j;
const no = (n, r, m) => ok(n, r.s >= 400 && (!m || r.j.message === m || r.j.error === m), r);
let r;
ok('accounts', us.every(u => u.t && u.code?.length === 19));
no('duplicate email', await acct({ action: 'signup', email: A.email, password: rnd(), name: 'z' }), 'exists');
no('short password', await acct({ action: 'signup', email: 'q' + run + '@example.com', password: 'short', name: 'z' }), 'password');
no('trainee cannot set trainer', await rpc('set_trainer', A, { p_user: A.id, p_on: true }), 'not_allowed');
ok('developer sets trainer', (await rpc('set_trainer', D, { p_user: A.id, p_on: true })).s < 300); no('second trainer refused', await rpc('set_trainer', D, { p_user: x.id, p_on: true }), 'trainer_exists'); no('trainer cannot set trainer', await rpc('set_trainer', A, { p_user: x.id, p_on: true }), 'not_allowed');
r = await call('/rest/v1/cohorts', { t: A.t, b: { name: 'Cohort A' }, h: rep }); ok('trainer creates cohort', r.s === 201, r); const CA = r.j[0];
no('trainee cannot create cohort', await call('/rest/v1/cohorts', { t: a.t, b: { name: 'x1' } })); no('developer cannot create cohort', await call('/rest/v1/cohorts', { t: D.t, b: { name: 'x1' } }));
no('pending cannot join', await rpc('join_cohort', a, { p_code: CA.code }), 'pending');
no('pending cannot save progress', await call('/rest/v1/progress', { t: a.t, b: { user_id: a.id, data: {} } })); no('pending cannot report', await call('/rest/v1/reports', { t: a.t, b: { user_id: a.id } }));
no('cannot self-approve', await rpc('approve_user', a, { p_user: a.id }), 'not_staff'); no('cannot edit own approval', await call(`/rest/v1/profiles?id=eq.${a.id}`, { t: a.t, m: 'PATCH', b: { approved: true } })); no('cannot edit own role', await call(`/rest/v1/profiles?id=eq.${a.id}`, { t: a.t, m: 'PATCH', b: { role: 'trainer' } }));
no('trainee cannot list users', await rpc('staff_users', a), 'not_staff'); no('anon cannot list users', await rpc('staff_users'));
ok('trainer lists users', (await rpc('staff_users', A)).j.length >= 5); ok('developer lists users', (await rpc('staff_users', D)).j.length >= 5);
ok('trainer approves', (await rpc('approve_user', A, { p_user: a.id })).s < 300); ok('developer approves', (await rpc('approve_user', D, { p_user: b.id })).s < 300);
for (const u of [a, b]) ok('approved joins', (await rpc('join_cohort', u, { p_code: CA.code.toLowerCase() })).j === CA.id);
no('trainer cannot join', await rpc('join_cohort', A, { p_code: CA.code }), 'staff_account'); no('bad code', await rpc('join_cohort', a, { p_code: 'AAAAAAAA' }), 'bad_code');
for (const [u, n] of [[a, 8], [b, 3]]) { await call('/rest/v1/progress', { t: u.t, b: { user_id: u.id, data: { secret: u.n } } }); ok('report', (await call('/rest/v1/reports', { t: u.t, b: { user_id: u.id, lessons: 5, units: n, quiz: { 1: 4 } } })).s === 201); }
no('cannot forge report', await call('/rest/v1/reports', { t: x.t, b: { user_id: a.id, lessons: 1 } }));
ok('trainer reads reports', (await read('reports', A)).length === 2); ok('developer reads no reports', (await read('reports', D)).length === 0);
for (const u of [A, D]) ok('staff cannot read private progress', (await read('progress', u)).length === 0);
ok('trainee sees own rows only', (await read('progress', a)).length === 1 && (await read('members', a)).length === 1 && (await read('profiles', a)).length === 2);
for (const t of ['reports', 'progress', 'cohorts', 'members', 'submissions', 'certs', 'admin_log']) ok('outsider sees no ' + t, (await read(t, x)).length === 0);
for (const t of ['profiles', 'progress', 'reports', 'cohorts', 'members', 'submissions', 'certs', 'recovery', 'hits', 'admin_log']) no('anon denied ' + t, await call(`/rest/v1/${t}?select=*`, { m: 'GET' }));
const sub = (u, c) => rpc('submit_task', u, { p_cohort: c, p_unit: 1, p_answer: 'answer' }), rv = u => rpc('review_task', u, { p_cohort: CA.id, p_user: a.id, p_unit: 1, p_status: 'ok', p_feedback: 'good' }), cert = (u, w) => rpc('issue_cert', u, { p_cohort: CA.id, p_user: w });
ok('submit', (await sub(a, CA.id)).s < 300); no('outsider cannot submit', await sub(x, CA.id)); ok('classmate sees no submission', (await read('submissions', b)).length === 0); ok('developer sees no submission', (await read('submissions', D)).length === 0);
no('trainee cannot review', await rv(a)); no('developer cannot review', await rv(D)); ok('trainer reviews', (await rv(A)).s < 300);
no('trainee cannot self-certify', await cert(a, a.id)); no('unfinished not certified', await cert(A, b.id), 'not_finished'); r = await cert(A, a.id); ok('trainer certifies', typeof r.j === 'string', r); ok('public verify', (await rpc('verify_cert', null, { p_code: r.j })).j[0]?.name === 'traineeA');
no('trainee cannot issue code', await acct({ action: 'staff_code', user: b.id }, a.t), 'not_staff'); no('trainee cannot delete others', await acct({ action: 'staff_delete', user: b.id }, a.t), 'not_staff');
no('trainer cannot touch developer', await acct({ action: 'staff_code', user: D.id }, A.t), 'not_allowed'); no('developer cannot delete trainer', await acct({ action: 'staff_delete', user: A.id }, D.t), 'not_allowed');
r = await acct({ action: 'staff_code', user: a.id }, A.t); ok('trainer issues code', !!r.j.code, r); no('old code dead', await acct({ action: 'reset', email: a.email, code: a.code, password: rnd() }), 'code');
const np = rnd(); ok('reset with staff code', !!(await acct({ action: 'reset', email: a.email, code: r.j.code, password: np })).j.code); ok('old password fails', (await login(a.email, a.password)).s === 400); ok('new password works', (await login(a.email, np)).s === 200);
no('staff cannot self-delete', await acct({ action: 'delete' }, A.t), 'staff_self');
ok('log is written', (await read('admin_log', D)).length >= 3);
for (const u of [a, b, x]) ok('trainer deletes trainee', (await acct({ action: 'staff_delete', user: u.id }, A.t)).j.ok);
console.log(bad ? bad + ' failed' : 'all passed');
