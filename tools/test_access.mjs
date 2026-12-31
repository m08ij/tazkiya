// يتحقق من صلاحيات قاعدة البيانات بحسابات مؤقتة ثم يحذفها: node tools/test_access.mjs
const U = 'https://pmlrkawjoyyxtibcxprx.supabase.co', K = 'sb_publishable_Le7DvBD-t7yeDpn5ahaFEA_vJKrDxCa';
const call = async (path, { t, m = 'POST', b, h = {} } = {}) => { const r = await fetch(U + path, { method: m, headers: { apikey: K, 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}), ...h }, body: b ? JSON.stringify(b) : undefined }); const x = await r.text(); let j; try { j = JSON.parse(x) } catch { j = x } return { s: r.status, j }; };
const acct = (b, t) => call('/functions/v1/account', { b, t });
const run = Date.now().toString(36), rnd = () => crypto.randomUUID();
let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const login = (email, password) => call('/auth/v1/token?grant_type=password', { b: { email, password } });
const mk = async n => { const email = `t-${n}-${run}@example.com`, password = rnd(), r = await acct({ action: 'signup', email, password, name: n }), l = await login(email, password); return { n, email, password, code: r.j.code, t: l.j.access_token, id: l.j.user?.id, r, l }; };
const [A, B, a, b, x] = await Promise.all(['TrainerA', 'TrainerB', 'traineeA', 'traineeB', 'outsider'].map(mk)), us = [A, B, a, b, x];
try {
  ok('signup+login', us.every(u => u.t && u.code?.length === 19), us.map(u => [u.r, u.l.s]));
  let r = await acct({ action: 'signup', email: A.email, password: rnd(), name: 'z' }); ok('duplicate email refused', r.j.error === 'exists', r);
  r = await acct({ action: 'signup', email: 'q' + run + '@example.com', password: 'short', name: 'z' }); ok('short password refused', r.j.error === 'password', r);
  const rep = { Prefer: 'return=representation' };
  const ca = (await call('/rest/v1/cohorts', { t: A.t, b: { name: 'Cohort A' }, h: rep })), cb = (await call('/rest/v1/cohorts', { t: B.t, b: { name: 'Cohort B' }, h: rep }));
  ok('create cohort', ca.s === 201 && cb.s === 201 && ca.j[0].code.length === 8, [ca, cb]); const CA = ca.j[0], CB = cb.j[0];
  r = await call('/rest/v1/cohorts', { t: x.t, b: { name: 'fake', owner: A.id } }); ok('cannot create as another', r.s >= 400, r);
  r = await call('/rest/v1/rpc/peek_cohort', { b: { p_code: CA.code } }); ok('peek by code', r.j[0]?.trainer === 'TrainerA', r);
  ok('join', (await call('/rest/v1/rpc/join_cohort', { t: a.t, b: { p_code: CA.code.toLowerCase() } })).j === CA.id); await call('/rest/v1/rpc/join_cohort', { t: b.t, b: { p_code: CB.code } });
  r = await call('/rest/v1/rpc/join_cohort', { t: x.t, b: { p_code: 'AAAAAAAA' } }); ok('bad code', r.j.message === 'bad_code', r);
  r = await call('/rest/v1/rpc/join_cohort', { b: { p_code: CA.code } }); ok('anon join refused', r.s >= 400, r);
  r = await call('/rest/v1/members', { t: x.t, b: { cohort_id: CA.id, user_id: x.id } }); ok('direct membership refused', r.s >= 400, r);
  for (const [u, n] of [[a, 8], [b, 3]]) { await call('/rest/v1/progress', { t: u.t, b: { user_id: u.id, data: { secret: u.n } } }); r = await call('/rest/v1/reports', { t: u.t, b: { user_id: u.id, lessons: 5, units: n, quiz: { 1: 4 } } }); ok('report ' + u.n, r.s === 201, r); }
  r = await call('/rest/v1/reports', { t: x.t, b: { user_id: a.id, lessons: 1 } }); ok('cannot forge report', r.s >= 400, r);
  r = await call(`/rest/v1/reports?user_id=eq.${a.id}`, { t: b.t, m: 'PATCH', b: { lessons: 0 }, h: rep }); ok('cannot edit other report', !r.j.length, r);
  const read = async (tb, u) => (await call(`/rest/v1/${tb}?select=*`, { t: u.t, m: 'GET' })).j;
  ok('trainer reads own trainee report only', (z => z.length === 1 && z[0].user_id === a.id)(await read('reports', A)));
  ok('trainer cannot read private progress', (await read('progress', A)).length === 0);
  ok('trainee sees own progress only', (z => z.length === 1 && z[0].user_id === a.id)(await read('progress', a)));
  ok('trainee sees own membership only', (await read('members', a)).length === 1);
  ok('trainee sees self and trainer', (await read('profiles', a)).length === 2);
  for (const t of ['reports', 'progress', 'cohorts', 'members', 'submissions', 'certs']) ok('outsider sees no ' + t, (await read(t, x)).length === 0);
  for (const t of ['profiles', 'progress', 'reports', 'cohorts', 'members', 'submissions', 'certs', 'recovery', 'hits']) { r = await call(`/rest/v1/${t}?select=*`, { m: 'GET' }); ok('anon denied ' + t, r.s >= 400, r); }
  for (const t of ['recovery', 'hits']) { r = await call(`/rest/v1/${t}?select=*`, { t: x.t, m: 'GET' }); ok('user denied ' + t, r.s >= 400, r); }
  const sub = (u, c) => call('/rest/v1/rpc/submit_task', { t: u.t, b: { p_cohort: c, p_unit: 1, p_answer: 'answer' } }), rev = (u, c, w) => call('/rest/v1/rpc/review_task', { t: u.t, b: { p_cohort: c, p_user: w, p_unit: 1, p_status: 'ok', p_feedback: 'good' } });
  ok('submit', (await sub(a, CA.id)).s < 300); ok('submit to foreign cohort refused', (await sub(a, CB.id)).s >= 400);
  ok('foreign trainer cannot review', (await rev(B, CA.id, a.id)).s >= 400); ok('trainee cannot review self', (await rev(a, CA.id, a.id)).s >= 400); ok('trainer reviews', (await rev(A, CA.id, a.id)).s < 300);
  ok('trainee sees feedback', (await read('submissions', a))[0]?.feedback === 'good'); ok('foreign trainer sees no submissions', (await read('submissions', B)).length === 0);
  const cert = (u, c, w) => call('/rest/v1/rpc/issue_cert', { t: u.t, b: { p_cohort: c, p_user: w } });
  ok('trainee cannot self-certify', (await cert(a, CA.id, a.id)).s >= 400); ok('unfinished not certified', (await cert(B, CB.id, b.id)).j.message === 'not_finished');
  r = await cert(A, CA.id, a.id); ok('trainer certifies', typeof r.j === 'string', r); r = await call('/rest/v1/rpc/verify_cert', { b: { p_code: r.j } }); ok('public verify', r.j[0]?.name === 'traineeA', r);
  r = await call(`/rest/v1/cohorts?id=eq.${CA.id}`, { t: a.t, m: 'PATCH', b: { notice: 'x' }, h: rep }); ok('trainee cannot edit cohort', !r.j.length, r);
  r = await call(`/rest/v1/cohorts?id=eq.${CA.id}`, { t: A.t, m: 'PATCH', b: { owner: x.id } }); ok('owner immutable', r.s >= 400, r);
  r = await call(`/rest/v1/members?user_id=eq.${a.id}`, { t: B.t, m: 'DELETE', h: rep }); ok('foreign trainer cannot remove', !r.j.length, r);
  r = await acct({ action: 'reset', email: b.email, code: a.code, password: rnd() }); ok('foreign recovery code refused', r.j.error === 'code', r);
  const np = rnd(); r = await acct({ action: 'reset', email: a.email, code: a.code.toLowerCase(), password: np }); ok('reset', !!r.j.code, r);
  ok('new password works, old fails', (a.t = (await login(a.email, np)).j.access_token) && (await login(a.email, a.password)).s === 400);
  r = await acct({ action: 'reset', email: a.email, code: a.code, password: rnd() }); ok('recovery code is single use', r.j.error === 'code', r);
  r = await call('/auth/v1/signup', { b: { email: 'z' + run + '@example.com', password: rnd() } }); ok('raw signup gives no session', !r.j.access_token, r);
  ok('leave removes submissions', (await call(`/rest/v1/members?user_id=eq.${a.id}`, { t: a.t, m: 'DELETE' })).s < 300 && (await read('submissions', A)).length === 0);
} finally { const d = await Promise.all(us.map(u => acct({ action: 'delete' }, u.t))); ok('delete accounts', d.every(z => z.j.ok), d); }
console.log(bad ? bad + ' failed' : 'all passed');
