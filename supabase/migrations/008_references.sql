-- مراجع الجهة: كتب وأبحاث ومحاضرات مصنّفة، ونصوص صفحاتها التي يجيب منها المساعد.
create function private.is_approved() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and approved) $$;
revoke all on function private.is_approved from public;
grant execute on function private.is_approved to authenticated;

create table public.refs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null default private.my_org() references public.orgs on delete cascade,
  owner uuid default auth.uid() references public.profiles on delete set null,
  kind text not null check (kind in ('book', 'paper', 'video', 'audio')),
  title text not null check (char_length(btrim(title)) between 2 and 160),
  author text not null check (char_length(btrim(author)) between 2 and 120),
  topic text not null default '' check (char_length(topic) <= 60),
  url text check (char_length(url) <= 600 and url ~ '^https://[^\s<>"'']+$'),
  shift int not null default 0 check (shift between -500 and 2000),
  pages int not null default 0, total int not null default 0, scanned boolean not null default false,
  created_at timestamptz not null default now());
create index on public.refs (org_id, created_at);
create index on public.refs (owner);

-- نص الصفحات لا يقرؤه المتدرّب: يبحث فيه الخادم، ويستكمله من أضافه
create table public.ref_pages (
  ref_id uuid not null references public.refs on delete cascade,
  n int not null check (n between 1 and 2000),
  body text not null check (char_length(body) <= 8000),
  words text[] not null default '{}',
  primary key (ref_id, n));
create index on public.ref_pages using gin (words);

create function private.owns_ref(r uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.refs where id = r and ((owner = (select auth.uid()) and private.can_train()) or private.runs(org_id))) $$;
revoke all on function private.owns_ref from public;
grant execute on function private.owns_ref to authenticated;

alter table public.refs enable row level security;
alter table public.ref_pages enable row level security;
revoke all on public.refs, public.ref_pages from anon, authenticated;
grant all on public.refs, public.ref_pages to service_role;
grant select, delete, insert (kind, title, author, topic, url, shift), update (kind, title, author, topic, url, shift) on public.refs to authenticated;
grant select on public.ref_pages to authenticated;
create policy f_read on public.refs for select to authenticated using ((org_id = (select private.my_org()) and (select private.is_approved())) or private.runs(org_id));
create policy f_ins on public.refs for insert to authenticated with check (owner = (select auth.uid()) and org_id = (select private.my_org()) and (select private.can_train()));
create policy f_upd on public.refs for update to authenticated using (private.owns_ref(id)) with check (private.owns_ref(id));
create policy f_del on public.refs for delete to authenticated using (private.owns_ref(id));
create policy g_read on public.ref_pages for select to authenticated using (private.owns_ref(ref_id));

create function private.ref_cap() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.refs where org_id = new.org_id) >= 100 then raise exception 'too_many_refs'; end if;
  return new;
end $$;
revoke all on function private.ref_cap from public;
create trigger cap before insert on public.refs for each row execute function private.ref_cap();

-- أقرب الصفحات لكلمات السؤال، مع عدد مرات ورود كل كلمة في مراجع الجهة. للخادم وحده.
create function public.search_refs(p_org uuid, p_words text[]) returns jsonb language sql stable set search_path = '' as $$
  with pg as (select g.ref_id, g.n, g.words from public.ref_pages g join public.refs r on r.id = g.ref_id where r.org_id = p_org and g.words && p_words),
  tot as (select count(*)::float8 c from public.ref_pages g join public.refs r on r.id = g.ref_id where r.org_id = p_org and g.words <> '{}'),
  df as (select w, count(*)::float8 c from unnest(p_words) w join pg on pg.words @> array[w] group by w),
  top as (select pg.ref_id, pg.n, sum(ln(1 + tot.c / df.c)) s from pg join df on pg.words @> array[df.w] cross join tot group by pg.ref_id, pg.n order by s desc, pg.ref_id, pg.n limit 40)
  select jsonb_build_object('n', (select c from tot), 'df', coalesce((select jsonb_object_agg(w, c) from df), '{}'),
    'pages', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'n', top.n, 'title', r.title, 'author', r.author, 'kind', r.kind, 'shift', r.shift, 'scan', r.scanned, 'x', g.body))
      from top join public.refs r on r.id = top.ref_id join public.ref_pages g on g.ref_id = top.ref_id and g.n = top.n), '[]')) $$;
revoke all on function public.search_refs from public, anon, authenticated;
grant execute on function public.search_refs to service_role;

-- أداء النماذج المجانية، ليُختار الأسرع والأثبت
create table public.ai_models (id text primary key, rate real not null default 0.8, ms int not null default 6000, at timestamptz not null default now());
alter table public.ai_models enable row level security;
revoke all on public.ai_models from anon, authenticated;
grant all on public.ai_models to service_role;
