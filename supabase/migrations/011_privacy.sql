-- من أصدر رمز دخول لحسابي ومتى: يراه صاحب الحساب نفسه
alter table public.recovery add column by_name text, add column at timestamptz not null default now();
create function public.my_recovery() returns table (by_name text, at timestamptz) language sql stable security definer set search_path = '' as $$
  select r.by_name, r.at from public.recovery r where r.user_id = (select auth.uid()) and r.by_name is not null $$;
-- تغيير كلمة المرور برمز يُنهي كل الجلسات المفتوحة. للخادم وحده
create function public.end_sessions(p_user uuid) returns void language sql security definer set search_path = '' as $$
  delete from auth.sessions where user_id = p_user $$;
-- تنظيف: طلبات لم تمر من باب المنصة، وآثار مؤقتة، وسجل الإدارة بعد ستة أشهر. للخادم وحده
create function public.tidy(p_email text) returns void language sql security definer set search_path = '' as $$
  delete from auth.users where email_confirmed_at is null and (email = lower(p_email) or created_at < now() - interval '1 day');
  delete from public.hits where at < now() - interval '1 day';
  delete from public.client_errors where at < now() - interval '30 days';
  delete from public.admin_log where at < now() - interval '180 days'; $$;
revoke all on function public.my_recovery, public.end_sessions, public.tidy from public, anon, authenticated;
grant execute on function public.my_recovery to authenticated;
grant execute on function public.end_sessions, public.tidy to service_role;
-- قائمة المسؤول لا تعرض إلا من سجّل من المنصة
create or replace function public.staff_users(p_org uuid default null) returns table (id uuid, name text, email text, role text, super boolean, approved boolean, created_at timestamptz, seen_at timestamptz, cohorts text, wants text, wants_id uuid, active_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare o uuid := coalesce(p_org, private.my_org());
begin
  if not private.runs(o) then raise exception 'not_staff'; end if;
  return query select p.id, p.name, u.email::text, p.role, p.super, p.approved, p.created_at, greatest(u.last_sign_in_at, r.active_at),
    (select string_agg(c.name, '، ' order by c.created_at) from public.cohorts c where (p.role = 'trainee' and exists (select 1 from public.members m where m.cohort_id = c.id and m.user_id = p.id)) or (p.role <> 'trainee' and c.owner = p.id)),
    w.name, w.id, r.active_at
  from public.profiles p join auth.users u on u.id = p.id left join public.reports r on r.user_id = p.id left join public.cohorts w on w.code = p.join_code and w.org_id = p.org_id
  where p.org_id = o and u.email_confirmed_at is not null order by p.approved, p.created_at desc;
end $$;
