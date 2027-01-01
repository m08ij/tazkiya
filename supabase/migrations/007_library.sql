-- مكتبة الدورة: روابط يضيفها المدرّب، ونصوص مرجعية يجيب منها المساعد.
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts on delete cascade,
  unit int check (unit between 1 and 8),
  kind text not null check (kind in ('video', 'drive', 'audio', 'link', 'text')),
  title text not null check (char_length(btrim(title)) between 2 and 120),
  url text, body text,
  created_at timestamptz not null default now(),
  check ((kind = 'text' and url is null and body is not null and char_length(body) between 40 and 20000)
      or (kind <> 'text' and body is null and url is not null and char_length(url) <= 600 and url ~ '^https://[^\s<>"'']+$')));
create index on public.resources (cohort_id, created_at);
alter table public.resources enable row level security;
revoke all on public.resources from anon, authenticated;
grant all on public.resources to service_role;
grant select, delete, insert (cohort_id, unit, kind, title, url, body) on public.resources to authenticated;
create policy x_read on public.resources for select to authenticated using (private.is_member(cohort_id) or private.sees(cohort_id));
create policy x_ins on public.resources for insert to authenticated with check (private.is_trainer(cohort_id));
create policy x_del on public.resources for delete to authenticated using (private.is_trainer(cohort_id));

create function private.resource_cap() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.resources where cohort_id = new.cohort_id) >= 200 then raise exception 'too_many_resources'; end if;
  return new;
end $$;
revoke all on function private.resource_cap from public;
create trigger cap before insert on public.resources for each row execute function private.resource_cap();
