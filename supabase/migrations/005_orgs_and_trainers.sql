-- جهات مستقلة على المنصة نفسها. لكل جهة مسؤول ومدرّبون ومتدرّبون، ولا ترى جهة بيانات أخرى.
-- المشرف العام (super) والمطوّر يديران كل الجهات.
create table public.orgs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,29}$'),
  name text not null check (char_length(btrim(name)) between 2 and 60),
  open boolean not null default true,
  created_at timestamptz not null default now());
insert into public.orgs (slug, name) values ('main', 'منصة تزكية');
alter table public.orgs enable row level security;
revoke all on public.orgs from anon, authenticated;
grant all on public.orgs to service_role;
grant select on public.orgs to authenticated;

create function private.main_org() returns uuid language sql stable security definer set search_path = '' as $$ select id from public.orgs where slug = 'main' $$;
revoke all on function private.main_org from public;

alter table public.profiles add column org_id uuid references public.orgs, add column super boolean not null default false;
update public.profiles set org_id = private.main_org();
alter table public.profiles alter column org_id set not null;
create index on public.profiles (org_id);
drop index public.one_trainer;
alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('trainee', 'trainer', 'manager', 'developer'));
-- المدرّب الحالي هو مسؤول الجهة الأولى والمشرف العام
update public.profiles set role = 'manager', super = true where role = 'trainer';

alter table public.cohorts add column org_id uuid references public.orgs, add column listed boolean not null default false, add column about text not null default '' check (char_length(about) <= 300);
update public.cohorts c set org_id = p.org_id from public.profiles p where p.id = c.owner;
alter table public.cohorts alter column org_id set not null;
create index on public.cohorts (org_id);
alter table public.admin_log add column org_id uuid references public.orgs;
update public.admin_log set org_id = private.main_org();
create index on public.admin_log (org_id, id desc);
grant insert (name, listed, about), update (listed, about) on public.cohorts to authenticated;

create function private.cohort_org() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select org_id into new.org_id from public.profiles where id = new.owner;
  return new;
end $$;
revoke all on function private.cohort_org from public;
create trigger org before insert on public.cohorts for each row execute function private.cohort_org();

-- من يدير ماذا
create function private.my_org() returns uuid language sql stable security definer set search_path = '' as $$ select org_id from public.profiles where id = (select auth.uid()) $$;
create function private.is_super() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and (role = 'developer' or super)) $$;
create function private.runs(o uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and (role = 'developer' or super or (role = 'manager' and org_id = o))) $$;
revoke all on function private.my_org, private.is_super, private.runs from public;
grant execute on function private.my_org, private.is_super, private.runs to authenticated;
-- للمطوّر صلاحيات المدرّب نفسها في دوراته
create or replace function private.can_train() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('trainer', 'manager', 'developer') and approved) $$;

create policy o_read on public.orgs for select to authenticated using (id = (select private.my_org()) or (select private.is_super()));
alter policy l_read on public.admin_log using (private.runs(org_id));

create or replace function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare j text := nullif(left(upper(regexp_replace(coalesce(new.raw_user_meta_data ->> 'join', ''), '[^A-Za-z0-9]', '', 'g')), 20), '');
begin
  insert into public.profiles (id, name, join_code, org_id)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'name'), 60), ''), 'متدرّب'), j,
    coalesce((select org_id from public.cohorts where code = j), (select id from public.orgs where slug = new.raw_user_meta_data ->> 'org'), private.main_org()));
  return new;
end $$;

create or replace function private.put_in(p_user uuid, p_cohort uuid) returns void language plpgsql security definer set search_path = '' as $$
declare o uuid;
begin
  select org_id into o from public.cohorts where id = p_cohort for update;
  if not found then raise exception 'no_cohort'; end if;
  if o is distinct from (select org_id from public.profiles where id = p_user) then raise exception 'other_org'; end if;
  if exists (select 1 from public.members where cohort_id = p_cohort and user_id = p_user) then return; end if;
  if (select count(*) from public.members where cohort_id = p_cohort) >= 500 then raise exception 'full'; end if;
  insert into public.members (cohort_id, user_id) values (p_cohort, p_user);
end $$;

create function private.need_trainee() returns void language plpgsql stable security definer set search_path = '' as $$
declare me public.profiles;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.id is null then raise exception 'no_auth'; end if;
  if me.role <> 'trainee' then raise exception 'staff_account'; end if;
  if not me.approved then raise exception 'pending'; end if;
end $$;
revoke all on function private.need_trainee from public;

create or replace function public.join_cohort(p_code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.cohorts;
begin
  perform private.need_trainee();
  select * into c from public.cohorts where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'));
  if c.id is null then raise exception 'bad_code'; end if;
  if not c.open and not exists (select 1 from public.members where cohort_id = c.id and user_id = auth.uid()) then raise exception 'closed'; end if;
  perform private.put_in(auth.uid(), c.id);
  return c.id;
end $$;

-- الدورات المعروضة لمشتركي الجهة
create function public.open_cohorts() returns table (id uuid, name text, about text, trainer text, members bigint) language sql stable security definer set search_path = '' as $$
  select c.id, c.name, c.about, t.name, (select count(*) from public.members m where m.cohort_id = c.id)
  from public.profiles me join public.cohorts c on c.org_id = me.org_id join public.profiles t on t.id = c.owner
  where me.id = auth.uid() and me.approved and c.listed and c.open
    and not exists (select 1 from public.members m where m.cohort_id = c.id and m.user_id = me.id) order by c.created_at desc $$;
create function public.join_open(p_cohort uuid) returns uuid language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_trainee();
  if not exists (select 1 from public.cohorts where id = p_cohort and listed and open) then raise exception 'closed'; end if;
  perform private.put_in(auth.uid(), p_cohort);
  return p_cohort;
end $$;

-- إدارة حسابات الجهة
drop function public.staff_users();
create function public.staff_users(p_org uuid default null) returns table (id uuid, name text, email text, role text, super boolean, approved boolean, created_at timestamptz, seen_at timestamptz, cohorts text, wants text, wants_id uuid, active_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare o uuid := coalesce(p_org, private.my_org());
begin
  if not private.runs(o) then raise exception 'not_staff'; end if;
  return query select p.id, p.name, u.email::text, p.role, p.super, p.approved, p.created_at, greatest(u.last_sign_in_at, r.active_at),
    (select string_agg(c.name, '، ' order by c.created_at) from public.cohorts c where (p.role = 'trainee' and exists (select 1 from public.members m where m.cohort_id = c.id and m.user_id = p.id)) or (p.role <> 'trainee' and c.owner = p.id)),
    w.name, w.id, r.active_at
  from public.profiles p join auth.users u on u.id = p.id left join public.reports r on r.user_id = p.id left join public.cohorts w on w.code = p.join_code and w.org_id = p.org_id
  where p.org_id = o order by p.approved, p.created_at desc;
end $$;

drop function public.staff_cohorts();
create function public.staff_cohorts(p_org uuid default null) returns table (id uuid, name text, open boolean, listed boolean, trainer text, members bigint, started bigint, finished bigint)
language plpgsql stable security definer set search_path = '' as $$
declare o uuid := coalesce(p_org, private.my_org());
begin
  if not private.runs(o) then raise exception 'not_staff'; end if;
  return query select c.id, c.name, c.open, c.listed, t.name, count(m.user_id), count(*) filter (where r.lessons > 0), count(*) filter (where r.units = 8)
  from public.cohorts c join public.profiles t on t.id = c.owner left join public.members m on m.cohort_id = c.id left join public.reports r on r.user_id = m.user_id
  where c.org_id = o group by c.id, t.name order by c.created_at desc;
end $$;

create function private.note(p_action text, p_target text, p_org uuid) returns void language sql security definer set search_path = '' as $$
  insert into public.admin_log (admin_name, action, target, org_id) select name, p_action, p_target, p_org from public.profiles where id = auth.uid() $$;
revoke all on function private.note from public;

create or replace function public.add_to_cohort(p_user uuid, p_cohort uuid) returns void language plpgsql security definer set search_path = '' as $$
declare t public.profiles;
begin
  select * into t from public.profiles where id = p_user;
  if t.id is null or not private.runs(t.org_id) then raise exception 'not_staff'; end if;
  if t.role <> 'trainee' or not t.approved then raise exception 'not_allowed'; end if;
  perform private.put_in(p_user, p_cohort);
  perform private.note('add', t.name || ' إلى ' || (select name from public.cohorts where id = p_cohort), t.org_id);
end $$;
create or replace function public.approve_to(p_user uuid, p_cohort uuid) returns void language plpgsql security definer set search_path = '' as $$
declare t public.profiles;
begin
  select * into t from public.profiles where id = p_user for update;
  if t.id is null or not private.runs(t.org_id) then raise exception 'not_staff'; end if;
  if t.approved or t.role <> 'trainee' then return; end if;
  update public.profiles set approved = true where id = p_user;
  if p_cohort is not null then perform private.put_in(p_user, p_cohort); end if;
  perform private.note('approve', t.name, t.org_id);
end $$;
drop function public.approve_user(uuid);
drop function public.set_trainer(uuid, boolean);
drop function private.is_staff();

-- المسؤول يعيّن مدرّبي جهته، والمشرف العام يعيّن المسؤولين أيضًا
create function public.set_role(p_user uuid, p_role text) returns void language plpgsql security definer set search_path = '' as $$
declare t public.profiles;
begin
  select * into t from public.profiles where id = p_user for update;
  if t.id is null or not private.runs(t.org_id) then raise exception 'not_staff'; end if;
  if t.id = auth.uid() or t.role = 'developer' or t.super or not t.approved or p_role not in ('trainee', 'trainer', 'manager')
    or ((p_role = 'manager' or t.role = 'manager') and not private.is_super()) then raise exception 'not_allowed'; end if;
  if p_role = t.role then return; end if;
  if p_role = 'trainee' and exists (select 1 from public.cohorts where owner = t.id) then raise exception 'has_cohorts'; end if;
  if t.role = 'trainee' then delete from public.members where user_id = t.id; end if;
  update public.profiles set role = p_role where id = t.id;
  perform private.note('role_' || p_role, t.name, t.org_id);
end $$;

-- الجهات
create function public.peek_org(p_slug text) returns table (slug text, name text, open boolean) language sql stable security definer set search_path = '' as $$
  select slug, name, open from public.orgs where slug = lower(p_slug) $$;
create function public.org_overview() returns table (id uuid, slug text, name text, open boolean, created_at timestamptz, managers text, trainers bigint, trainees bigint, pending bigint, cohorts bigint, started bigint, finished bigint, week bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_super() then raise exception 'not_staff'; end if;
  return query select o.id, o.slug, o.name, o.open, o.created_at,
    string_agg(p.name, '، ') filter (where p.role = 'manager'), count(*) filter (where p.role in ('trainer', 'manager')),
    count(*) filter (where p.role = 'trainee' and p.approved), count(*) filter (where p.role = 'trainee' and not p.approved),
    (select count(*) from public.cohorts c where c.org_id = o.id),
    count(*) filter (where p.role = 'trainee' and r.lessons > 0), count(*) filter (where p.role = 'trainee' and r.units = 8), count(*) filter (where p.role = 'trainee' and r.active_at > now() - interval '7 days')
  from public.orgs o left join public.profiles p on p.org_id = o.id left join public.reports r on r.user_id = p.id group by o.id order by o.created_at;
end $$;
create function public.save_org(p_id uuid, p_name text, p_slug text, p_open boolean) returns uuid language plpgsql security definer set search_path = '' as $$
declare r uuid;
begin
  if not private.is_super() then raise exception 'not_staff'; end if;
  if p_id is null then
    if exists (select 1 from public.orgs where slug = lower(btrim(p_slug))) then raise exception 'slug_taken'; end if;
    insert into public.orgs (name, slug) values (btrim(p_name), lower(btrim(p_slug))) returning id into r;
    perform private.note('org', btrim(p_name), r);
  else
    update public.orgs set name = btrim(p_name), open = p_open or slug = 'main' where id = p_id returning id into r;
    perform private.note('org_edit', btrim(p_name), r);
  end if;
  return r;
end $$;

revoke all on function public.open_cohorts, public.join_open, public.staff_users, public.staff_cohorts, public.set_role, public.peek_org, public.org_overview, public.save_org from public, anon, authenticated;
grant execute on function public.open_cohorts, public.join_open, public.staff_users, public.staff_cohorts, public.set_role, public.peek_org, public.org_overview, public.save_org to authenticated;
grant execute on function public.peek_org to anon;
