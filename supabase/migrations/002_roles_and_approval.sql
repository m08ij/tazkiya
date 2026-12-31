-- الأدوار: مدرّب واحد مسؤول عن المنصة، ومطوّر يدير الحسابات، ومتدرّبون يُفعَّلون بالموافقة.
-- الدور لا يتغيّر إلا من قاعدة البيانات.
alter table public.profiles
  add column role text not null default 'trainee' check (role in ('trainee', 'trainer', 'developer')),
  add column approved boolean not null default false,
  add column join_code text check (char_length(join_code) <= 20);
create unique index one_trainer on public.profiles (role) where role = 'trainer';

create table public.admin_log (
  id bigint generated always as identity primary key,
  admin_name text not null, action text not null, target text not null,
  at timestamptz not null default now());
alter table public.admin_log enable row level security;
revoke all on public.admin_log from anon, authenticated;
grant all on public.admin_log to service_role;
grant select on public.admin_log to authenticated;

create function private.is_staff() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('trainer', 'developer')) $$;
create function private.is_active() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and approved) $$;
create function private.can_train() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'trainer') $$;
revoke all on function private.is_staff, private.is_active, private.can_train from public;
grant execute on function private.is_staff, private.is_active, private.can_train to authenticated;

create or replace function private.is_trainer(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.can_train() and exists (select 1 from public.cohorts where id = c and owner = (select auth.uid())) $$;
create or replace function private.trains(u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.can_train() and exists (select 1 from public.members m join public.cohorts c on c.id = m.cohort_id where m.user_id = u and c.owner = (select auth.uid())) $$;

create policy l_read on public.admin_log for select to authenticated using (private.is_staff());
alter policy g_own on public.progress using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and private.is_active());
alter policy r_ins on public.reports with check (user_id = (select auth.uid()) and private.is_active());
alter policy r_upd on public.reports with check (user_id = (select auth.uid()) and private.is_active());
alter policy c_ins on public.cohorts with check (owner = (select auth.uid()) and private.can_train());
alter policy c_upd on public.cohorts using (private.is_trainer(id)) with check (private.is_trainer(id));
alter policy c_del on public.cohorts using (private.is_trainer(id));

create or replace function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, join_code)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'name'), 60), ''), 'متدرّب'),
    nullif(left(upper(regexp_replace(coalesce(new.raw_user_meta_data ->> 'join', ''), '[^A-Za-z0-9]', '', 'g')), 20), ''));
  return new;
end $$;

create or replace function public.join_cohort(p_code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.cohorts; me uuid := auth.uid();
begin
  if me is null then raise exception 'no_auth'; end if;
  if private.is_staff() then raise exception 'staff_account'; end if;
  if not private.is_active() then raise exception 'pending'; end if;
  select * into c from public.cohorts where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'));
  if c.id is null then raise exception 'bad_code'; end if;
  if exists (select 1 from public.members where cohort_id = c.id and user_id = me) then return c.id; end if;
  if not c.open then raise exception 'closed'; end if;
  if (select count(*) from public.members where cohort_id = c.id) >= 500 then raise exception 'full'; end if;
  insert into public.members (cohort_id, user_id) values (c.id, me) on conflict do nothing;
  return c.id;
end $$;

create function public.staff_users() returns table (id uuid, name text, email text, role text, approved boolean, created_at timestamptz, seen_at timestamptz, cohorts text, wants text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'not_staff'; end if;
  return query select p.id, p.name, u.email::text, p.role, p.approved, p.created_at, u.last_sign_in_at,
    (select string_agg(c.name, '، ' order by c.created_at) from public.members m join public.cohorts c on c.id = m.cohort_id where m.user_id = p.id),
    (select c.name from public.cohorts c where c.code = p.join_code)
  from public.profiles p join auth.users u on u.id = p.id order by p.approved, p.created_at desc;
end $$;

-- الموافقة تضيف المتدرّب إلى الدورة التي سجّل من رابطها
create function public.approve_user(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare t public.profiles;
begin
  if not private.is_staff() then raise exception 'not_staff'; end if;
  update public.profiles set approved = true where id = p_user and role = 'trainee' and not approved returning * into t;
  if t.id is null then return; end if;
  insert into public.members (cohort_id, user_id) select c.id, t.id from public.cohorts c
    where c.code = t.join_code and (select count(*) from public.members m where m.cohort_id = c.id) < 500 on conflict do nothing;
  insert into public.admin_log (admin_name, action, target) select name, 'approve', t.name from public.profiles where id = auth.uid();
end $$;

revoke all on function public.staff_users, public.approve_user from public, anon, authenticated;
grant execute on function public.staff_users, public.approve_user to authenticated;
