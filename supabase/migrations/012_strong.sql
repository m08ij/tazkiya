-- التحقق بخطوتين: من فعّله لا تعمل صلاحياته الإدارية إلا بعد إدخال الرمز، ولو عُرفت كلمة مروره
create function private.strong() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2' or not exists (select 1 from auth.mfa_factors where user_id = (select auth.uid()) and status = 'verified') $$;
create or replace function private.can_train() returns boolean language sql stable security definer set search_path = '' as $$
  select private.strong() and exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('trainer', 'manager', 'developer') and approved) $$;
create or replace function private.is_dev() returns boolean language sql stable security definer set search_path = '' as $$
  select private.strong() and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'developer') $$;
create or replace function private.is_super() returns boolean language sql stable security definer set search_path = '' as $$
  select private.strong() and exists (select 1 from public.profiles where id = (select auth.uid()) and (role = 'developer' or super)) $$;
create or replace function private.runs(o uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.strong() and exists (select 1 from public.profiles where id = (select auth.uid()) and (role = 'developer' or super or (role = 'manager' and org_id = o))) $$;
-- من سجّل بحساب جوجل لا يمر من نموذج التسجيل، فتُربط جهته ودورته المطلوبة هنا، قبل الموافقة فقط
create function public.claim_signup(p_join text, p_org text) returns void language plpgsql security definer set search_path = '' as $$
declare t public.profiles; o public.orgs; j text := nullif(left(upper(regexp_replace(coalesce(p_join, ''), '[^A-Za-z0-9]', '', 'g')), 20), '');
begin
  select * into t from public.profiles where id = auth.uid() for update;
  if t.id is null or t.approved or t.role <> 'trainee' or t.join_code is not null then return; end if;
  select g.* into o from public.orgs g join public.cohorts c on c.org_id = g.id where c.code = j;
  if o.id is null then j := null; select * into o from public.orgs where slug = lower(p_org); end if;
  if o.id is null then return; end if;
  if not o.open then raise exception 'org_closed'; end if;
  update public.profiles set org_id = o.id, join_code = j where id = t.id;
end $$;
revoke all on function public.claim_signup, private.strong from public, anon, authenticated;
grant execute on function public.claim_signup, private.strong to authenticated;
