-- المطوّر يرى دورات كل المدرّبين: التقدّم والواجبات، ويراجعها.
-- تعديل الدورة وحذفها وإزالة المتدرّبين واعتماد الشهادات تبقى لمدرّبها.
create function private.sees(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_dev() or private.is_trainer(c) $$;
revoke all on function private.sees from public;
grant execute on function private.sees, private.is_dev to authenticated;

alter policy c_read on public.cohorts using (owner = (select auth.uid()) or private.is_member(id) or (select private.is_dev()));
alter policy m_read on public.members using (user_id = (select auth.uid()) or private.sees(cohort_id));
alter policy s_read on public.submissions using (user_id = (select auth.uid()) or private.sees(cohort_id));
alter policy t_read on public.certs using (user_id = (select auth.uid()) or private.sees(cohort_id));
alter policy r_read on public.reports using (user_id = (select auth.uid()) or private.trains(user_id) or (select private.is_dev()));
alter policy p_read on public.profiles using (id = (select auth.uid()) or private.trains(id) or private.trained_by(id) or (select private.is_dev()));

create or replace function public.review_task(p_cohort uuid, p_user uuid, p_unit int, p_status text, p_feedback text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.sees(p_cohort) then raise exception 'not_trainer'; end if;
  if p_status not in ('ok', 'redo') then raise exception 'bad_status'; end if;
  update public.submissions set status = p_status, feedback = btrim(coalesce(p_feedback, '')), reviewed_at = now()
  where cohort_id = p_cohort and user_id = p_user and unit = p_unit;
  if not found then raise exception 'not_found'; end if;
  -- مراجعة المطوّر في دورة غيره تظهر في سجل الجهة
  if not private.is_trainer(p_cohort) then
    perform private.note('review', p.name || ' في ' || c.name, c.org_id) from public.profiles p, public.cohorts c where p.id = p_user and c.id = p_cohort;
  end if;
end $$;
