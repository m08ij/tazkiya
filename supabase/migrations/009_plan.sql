-- خطة الدورة: تاريخ البداية وأيام كل وحدة. تُحسب المواعيد الثمانية منهما.
alter table public.cohorts add plan_start date check (plan_start between date '2020-01-01' and date '2100-01-01'),
  add plan_days int not null default 7 check (plan_days between 2 and 31);
grant update (plan_start, plan_days) on public.cohorts to authenticated;
