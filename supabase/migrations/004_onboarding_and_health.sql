-- إضافة المتدرّب إلى دورة عند الموافقة أو بعدها، وصحة المنصة وأعطالها للمطوّر.
drop function public.staff_users();
create function public.staff_users() returns table (id uuid, name text, email text, role text, approved boolean, created_at timestamptz, seen_at timestamptz, cohorts text, wants text, wants_id uuid, active_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'not_staff'; end if;
  return query select p.id, p.name, u.email::text, p.role, p.approved, p.created_at, greatest(u.last_sign_in_at, r.active_at),
    (select string_agg(c.name, '، ' order by c.created_at) from public.members m join public.cohorts c on c.id = m.cohort_id where m.user_id = p.id),
    w.name, w.id, r.active_at
  from public.profiles p join auth.users u on u.id = p.id left join public.reports r on r.user_id = p.id left join public.cohorts w on w.code = p.join_code
  order by p.approved, p.created_at desc;
end $$;

create function public.staff_cohorts() returns table (id uuid, name text, open boolean, members bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_staff() then raise exception 'not_staff'; end if;
  return query select c.id, c.name, c.open, (select count(*) from public.members m where m.cohort_id = c.id) from public.cohorts c order by c.created_at desc;
end $$;

create function private.put_in(p_user uuid, p_cohort uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.cohorts where id = p_cohort for update;
  if not found then raise exception 'no_cohort'; end if;
  if exists (select 1 from public.members where cohort_id = p_cohort and user_id = p_user) then return; end if;
  if (select count(*) from public.members where cohort_id = p_cohort) >= 500 then raise exception 'full'; end if;
  insert into public.members (cohort_id, user_id) values (p_cohort, p_user);
end $$;
revoke all on function private.put_in from public;

create function public.add_to_cohort(p_user uuid, p_cohort uuid) returns void language plpgsql security definer set search_path = '' as $$
declare t public.profiles;
begin
  if not private.is_staff() then raise exception 'not_staff'; end if;
  select * into t from public.profiles where id = p_user;
  if t.id is null or t.role <> 'trainee' or not t.approved then raise exception 'not_allowed'; end if;
  perform private.put_in(p_user, p_cohort);
  insert into public.admin_log (admin_name, action, target)
  select a.name, 'add', t.name || ' إلى ' || c.name from public.profiles a, public.cohorts c where a.id = auth.uid() and c.id = p_cohort;
end $$;

-- يوافق ويضيف إلى الدورة التي اختارها المسؤول، أو بلا دورة
create function public.approve_to(p_user uuid, p_cohort uuid) returns void language plpgsql security definer set search_path = '' as $$
declare t public.profiles;
begin
  if not private.is_staff() then raise exception 'not_staff'; end if;
  update public.profiles set approved = true where id = p_user and role = 'trainee' and not approved returning * into t;
  if t.id is null then return; end if;
  if p_cohort is not null then perform private.put_in(p_user, p_cohort); end if;
  insert into public.admin_log (admin_name, action, target) select name, 'approve', t.name from public.profiles where id = auth.uid();
end $$;

-- أعطال المتصفح: نص العطل والصفحة ونوع الجهاز، بلا هوية صاحبه
create table public.client_errors (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  msg text not null, page text not null, agent text not null);
create index on public.client_errors (at);
alter table public.client_errors enable row level security;
revoke all on public.client_errors from anon, authenticated;
grant all on public.client_errors to service_role;

create function public.log_error(p_msg text, p_page text, p_agent text) returns void language plpgsql security definer set search_path = '' as $$
declare k text := 'err:' || auth.uid();
begin
  if auth.uid() is null or coalesce(btrim(p_msg), '') = '' then return; end if;
  if (select count(*) from public.hits where key = k and at > now() - interval '1 day') >= 10 then return; end if;
  insert into public.hits (key) values (k);
  delete from public.client_errors where at < now() - interval '30 days';
  if (select count(*) from public.client_errors) >= 2000 then return; end if;
  insert into public.client_errors (msg, page, agent) values (left(p_msg, 300), left(coalesce(p_page, ''), 40), left(coalesce(p_agent, ''), 60));
end $$;

create function private.is_dev() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'developer') $$;
revoke all on function private.is_dev from public;

create function public.platform_health() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_dev() then raise exception 'not_allowed'; end if;
  return (with t as (select p.id, p.approved, r.lessons, r.units, r.active_at, exists (select 1 from public.members m where m.user_id = p.id) as inc
      from public.profiles p left join public.reports r on r.user_id = p.id where p.role = 'trainee')
    select jsonb_build_object('signed', count(*), 'approved', count(*) filter (where approved), 'joined', count(*) filter (where inc),
      'started', count(*) filter (where lessons > 0), 'unit', count(*) filter (where units > 0), 'finished', count(*) filter (where units = 8),
      'week', count(*) filter (where active_at > now() - interval '7 days'),
      'bytes', pg_database_size(current_database()),
      'errors', coalesce((select jsonb_agg(e) from (select msg, page, agent, count(*) as n, max(at) as at from public.client_errors group by 1, 2, 3 order by 5 desc limit 12) e), '[]'))
    from t);
end $$;

create function public.clear_errors() returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_dev() then raise exception 'not_allowed'; end if;
  delete from public.client_errors where true;
end $$;

revoke all on function public.staff_users, public.staff_cohorts, public.add_to_cohort, public.approve_to, public.log_error, public.platform_health, public.clear_errors from public, anon, authenticated;
grant execute on function public.staff_users, public.staff_cohorts, public.add_to_cohort, public.approve_to, public.log_error, public.platform_health, public.clear_errors to authenticated;
