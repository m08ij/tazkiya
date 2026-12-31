-- المطوّر وحده يعيّن المدرّب، ولا يوجد إلا مدرّب واحد
create function public.set_trainer(p_user uuid, p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
declare t public.profiles; me public.profiles;
begin
  select * into me from public.profiles where id = auth.uid();
  if me.role is distinct from 'developer' then raise exception 'not_allowed'; end if;
  select * into t from public.profiles where id = p_user for update;
  if t.id is null or t.role = 'developer' then raise exception 'not_allowed'; end if;
  if p_on then
    if exists (select 1 from public.profiles where role = 'trainer') then raise exception 'trainer_exists'; end if;
    delete from public.members where user_id = t.id;
    update public.profiles set role = 'trainer', approved = true where id = t.id;
  else
    if exists (select 1 from public.cohorts where owner = t.id) then raise exception 'has_cohorts'; end if;
    update public.profiles set role = 'trainee' where id = t.id;
  end if;
  insert into public.admin_log (admin_name, action, target) values (me.name, case when p_on then 'trainer' else 'untrainer' end, t.name);
end $$;
revoke all on function public.set_trainer from public, anon, authenticated;
grant execute on function public.set_trainer to authenticated;
