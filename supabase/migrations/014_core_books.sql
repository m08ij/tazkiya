-- مراجع المنهج نفسها كاملةً: سبعة كتب من التراث، مشتركة بين كل الجهات، يقرؤها كل من قُبل طلبه ويبحث فيها المساعد
alter table public.refs alter column org_id drop not null, add column core text unique, add constraint core_or_org check ((core is null) = (org_id is not null));
alter table public.ref_pages add column label text not null default '' check (char_length(label) <= 12);
create unique index on public.ref_pages (ref_id, label) where label <> '';

create or replace function private.owns_ref(r uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.refs where id = r and core is null and ((owner = (select auth.uid()) and private.can_train()) or private.runs(org_id))) $$;
create function private.is_core(r uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.refs where id = r and core is not null) $$;
revoke all on function private.is_core from public;
grant execute on function private.is_core to authenticated;
create policy f_core on public.refs for select to authenticated using (core is not null and (select private.is_approved()));
create policy g_core on public.ref_pages for select to authenticated using ((select private.is_approved()) and private.is_core(ref_id));

-- عدد صفحات كل كلمة محسوب مسبقًا، فلا تُعدّ آلاف الصفحات مع كل سؤال
create table private.core_words (w text primary key, c int not null);
create function public.core_done() returns void language sql security definer set search_path = '' as $$
  delete from private.core_words where true;
  insert into private.core_words select w, count(*) from public.ref_pages g join public.refs r on r.id = g.ref_id cross join unnest(g.words) w where r.core is not null group by w $$;
revoke all on function public.core_done from public, anon, authenticated;
grant execute on function public.core_done to service_role;

drop function public.search_refs(uuid, text[]);
create function public.search_refs(p_org uuid, p_words text[], p_ref uuid default null) returns jsonb language sql stable security definer set search_path = '' as $$
  with org as (select g.ref_id, g.n, g.words from public.ref_pages g join public.refs r on r.id = g.ref_id where r.org_id = p_org and g.words && p_words),
  tot as (select (select count(*) from public.ref_pages g join public.refs r on r.id = g.ref_id where r.org_id = p_org or r.core is not null)::float8 c),
  df as (select w, (coalesce((select k.c from private.core_words k where k.w = x.w), 0) + (select count(*) from org where org.words @> array[x.w]))::float8 c from unnest(p_words) x(w)),
  -- الكلمات النادرة هي التي تدل على الموضع، فيُجلب بها ثم تُحسب البقية
  rare as (select array_agg(w) a from (select w from df where c > 0 order by c limit 6) q),
  pg as materialized (select g.ref_id, g.n, g.words from public.ref_pages g join public.refs r on r.id = g.ref_id
    where g.words && (select a from rare) and case when p_ref is null then r.org_id = p_org or r.core is not null else r.id = p_ref end),
  hit as (select pg.ref_id, pg.n, sum(ln(1 + tot.c / df.c)) / (.6 + .4 * least(3, cardinality(pg.words) / 130.0)) s from pg join df on df.c > 0 and pg.words @> array[df.w] cross join tot group by pg.ref_id, pg.n, cardinality(pg.words)),
  -- عشر صفحات من الكتاب الواحد على الأكثر، فلا يطغى الكبير على غيره
  top as (select ref_id, n, s from (select *, row_number() over (partition by ref_id order by s desc, n) k from hit) q where p_ref is not null or k <= 10 order by s desc, ref_id, n limit 40)
  select jsonb_build_object('n', (select c from tot), 'df', coalesce((select jsonb_object_agg(w, c) from df where c > 0), '{}'),
    'pages', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'n', top.n, 'label', g.label, 'core', r.core is not null, 'title', r.title, 'author', r.author, 'kind', r.kind, 'shift', r.shift, 'scan', r.scanned, 'x', g.body) order by top.s desc)
      from top join public.refs r on r.id = top.ref_id join public.ref_pages g on g.ref_id = top.ref_id and g.n = top.n), '[]')) $$;
revoke all on function public.search_refs from public, anon, authenticated;
grant execute on function public.search_refs to service_role;

insert into public.refs (core, org_id, owner, kind, title, author, topic, url, total) values
  ('ihya', null, null, 'book', 'إحياء علوم الدين', 'أبو حامد الغزالي', 'التزكية', 'https://shamela.ws/book/9472', 0),
  ('daa', null, null, 'book', 'الداء والدواء (الجواب الكافي)', 'ابن القيم', 'التزكية', 'https://shamela.ws/book/158', 0),
  ('madarij', null, null, 'book', 'مدارج السالكين', 'ابن القيم', 'التزكية', 'https://shamela.ws/book/8370', 0),
  ('ruh', null, null, 'book', 'الروح', 'ابن القيم', 'التزكية', 'https://shamela.ws/book/6462', 0),
  ('fawaid', null, null, 'book', 'الفوائد', 'ابن القيم', 'التزكية', 'https://shamela.ws/book/6832', 0),
  ('ighatha', null, null, 'book', 'إغاثة اللهفان', 'ابن القيم', 'التزكية', 'https://shamela.ws/book/11688', 0),
  ('tuhfa', null, null, 'book', 'تحفة المودود بأحكام المولود', 'ابن القيم', 'التربية', 'https://shamela.ws/book/6266', 0);
