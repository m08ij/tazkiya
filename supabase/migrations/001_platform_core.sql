create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create function private.gen_code(n int) returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', get_byte(b, i) % 31 + 1, 1), '')
  from (select extensions.gen_random_bytes(n) b) x, generate_series(0, n - 1) i $$;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now());

create table public.progress (
  user_id uuid primary key default auth.uid() references public.profiles on delete cascade,
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 400000),
  rev int not null default 1,
  updated_at timestamptz not null default now());

create table public.reports (
  user_id uuid primary key default auth.uid() references public.profiles on delete cascade,
  lessons int not null default 0 check (lessons between 0 and 99),
  units int not null default 0 check (units between 0 and 8),
  tasks int not null default 0 check (tasks between 0 and 8),
  quiz jsonb not null default '{}' check (jsonb_typeof(quiz) = 'object' and octet_length(quiz::text) < 500),
  pre int check (pre between 10 and 50),
  post int check (post between 10 and 50),
  active_at timestamptz not null default now());

create table public.cohorts (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  code text not null unique default private.gen_code(8),
  notice text not null default '' check (char_length(notice) <= 1000),
  goal_unit int check (goal_unit between 1 and 8),
  goal_date date,
  open boolean not null default true,
  created_at timestamptz not null default now());
create index on public.cohorts (owner);

create table public.members (
  cohort_id uuid not null references public.cohorts on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (cohort_id, user_id));
create index on public.members (user_id);

create table public.submissions (
  cohort_id uuid not null,
  user_id uuid not null,
  unit int not null check (unit between 1 and 8),
  answer text not null check (char_length(answer) between 1 and 3000),
  status text not null default 'sent' check (status in ('sent', 'redo', 'ok')),
  feedback text not null default '' check (char_length(feedback) <= 2000),
  sent_at timestamptz not null default now(),
  reviewed_at timestamptz,
  primary key (cohort_id, user_id, unit),
  foreign key (cohort_id, user_id) references public.members on delete cascade);

create table public.certs (
  code text primary key default private.gen_code(10),
  user_id uuid not null references public.profiles on delete cascade,
  cohort_id uuid references public.cohorts on delete set null,
  name text not null, cohort_name text not null, trainer_name text not null,
  issued_at timestamptz not null default now(),
  unique (cohort_id, user_id));
create index on public.certs (user_id);

create table public.recovery (user_id uuid primary key references auth.users on delete cascade, hash text not null);
create table public.hits (key text not null, at timestamptz not null default now());
create index on public.hits (key, at);

-- من يرى ماذا
create function private.is_trainer(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cohorts where id = c and owner = (select auth.uid())) $$;
create function private.is_member(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where cohort_id = c and user_id = (select auth.uid())) $$;
create function private.trains(u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m join public.cohorts c on c.id = m.cohort_id where m.user_id = u and c.owner = (select auth.uid())) $$;
create function private.trained_by(u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m join public.cohorts c on c.id = m.cohort_id where c.owner = u and m.user_id = (select auth.uid())) $$;
revoke all on all functions in schema private from public;
grant execute on function private.is_trainer, private.is_member, private.trains, private.trained_by, private.gen_code to authenticated;

alter table public.profiles enable row level security;
alter table public.progress enable row level security;
alter table public.reports enable row level security;
alter table public.cohorts enable row level security;
alter table public.members enable row level security;
alter table public.submissions enable row level security;
alter table public.certs enable row level security;
alter table public.recovery enable row level security;
alter table public.hits enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;
grant select, update (name) on public.profiles to authenticated;
grant select, insert (user_id, data, rev), update (data, rev) on public.progress to authenticated;
grant select, insert (user_id, lessons, units, tasks, quiz, pre, post), update (user_id, lessons, units, tasks, quiz, pre, post) on public.reports to authenticated;
grant select, delete, insert (name), update (name, notice, goal_unit, goal_date, open) on public.cohorts to authenticated;
grant select, delete on public.members to authenticated;
grant select on public.submissions to authenticated;
grant select, delete on public.certs to authenticated;

create policy p_read on public.profiles for select to authenticated using (id = (select auth.uid()) or private.trains(id) or private.trained_by(id));
create policy p_name on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy g_own on public.progress for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy r_read on public.reports for select to authenticated using (user_id = (select auth.uid()) or private.trains(user_id));
create policy r_ins on public.reports for insert to authenticated with check (user_id = (select auth.uid()));
create policy r_upd on public.reports for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy c_read on public.cohorts for select to authenticated using (owner = (select auth.uid()) or private.is_member(id));
create policy c_ins on public.cohorts for insert to authenticated with check (owner = (select auth.uid()));
create policy c_upd on public.cohorts for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create policy c_del on public.cohorts for delete to authenticated using (owner = (select auth.uid()));
create policy m_read on public.members for select to authenticated using (user_id = (select auth.uid()) or private.is_trainer(cohort_id));
create policy m_del on public.members for delete to authenticated using (user_id = (select auth.uid()) or private.is_trainer(cohort_id));
create policy s_read on public.submissions for select to authenticated using (user_id = (select auth.uid()) or private.is_trainer(cohort_id));
create policy t_read on public.certs for select to authenticated using (user_id = (select auth.uid()) or private.is_trainer(cohort_id));
create policy t_del on public.certs for delete to authenticated using (private.is_trainer(cohort_id));

-- مشغّلات
create function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name) values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'name'), 60), ''), 'متدرّب'));
  return new;
end $$;
create trigger on_new_user after insert on auth.users for each row execute function private.new_user();

create function private.touch() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'progress' then new.updated_at := now(); else new.active_at := now(); end if;
  return new;
end $$;
create trigger touch before insert or update on public.progress for each row execute function private.touch();
create trigger touch before insert or update on public.reports for each row execute function private.touch();

create function private.cohort_cap() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.cohorts where owner = new.owner) >= 30 then raise exception 'too_many_cohorts'; end if;
  return new;
end $$;
create trigger cap before insert on public.cohorts for each row execute function private.cohort_cap();
revoke all on function private.new_user, private.touch, private.cohort_cap from public;

-- عمليات محروسة
create function public.join_cohort(p_code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.cohorts; me uuid := auth.uid();
begin
  if me is null then raise exception 'no_auth'; end if;
  select * into c from public.cohorts where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'));
  if c.id is null then raise exception 'bad_code'; end if;
  if c.owner = me then raise exception 'own_cohort'; end if;
  if exists (select 1 from public.members where cohort_id = c.id and user_id = me) then return c.id; end if;
  if not c.open then raise exception 'closed'; end if;
  if (select count(*) from public.members where cohort_id = c.id) >= 500 then raise exception 'full'; end if;
  insert into public.members (cohort_id, user_id) values (c.id, me) on conflict do nothing;
  return c.id;
end $$;

create function public.peek_cohort(p_code text) returns table (name text, trainer text, open boolean) language sql stable security definer set search_path = '' as $$
  select c.name, p.name, c.open from public.cohorts c join public.profiles p on p.id = c.owner
  where c.code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) $$;

create function public.submit_task(p_cohort uuid, p_unit int, p_answer text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_member(p_cohort) then raise exception 'not_member'; end if;
  insert into public.submissions (cohort_id, user_id, unit, answer) values (p_cohort, auth.uid(), p_unit, btrim(p_answer))
  on conflict (cohort_id, user_id, unit) do update set answer = excluded.answer, status = 'sent', sent_at = now();
end $$;

create function public.review_task(p_cohort uuid, p_user uuid, p_unit int, p_status text, p_feedback text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_trainer(p_cohort) then raise exception 'not_trainer'; end if;
  if p_status not in ('ok', 'redo') then raise exception 'bad_status'; end if;
  update public.submissions set status = p_status, feedback = btrim(coalesce(p_feedback, '')), reviewed_at = now()
  where cohort_id = p_cohort and user_id = p_user and unit = p_unit;
  if not found then raise exception 'not_found'; end if;
end $$;

create function public.issue_cert(p_cohort uuid, p_user uuid) returns text language plpgsql security definer set search_path = '' as $$
declare r text;
begin
  if not private.is_trainer(p_cohort) then raise exception 'not_trainer'; end if;
  if not exists (select 1 from public.members m join public.reports q on q.user_id = m.user_id where m.cohort_id = p_cohort and m.user_id = p_user and q.units = 8) then raise exception 'not_finished'; end if;
  insert into public.certs (user_id, cohort_id, name, cohort_name, trainer_name)
  select p_user, c.id, u.name, c.name, t.name from public.cohorts c join public.profiles t on t.id = c.owner join public.profiles u on u.id = p_user where c.id = p_cohort
  on conflict (cohort_id, user_id) do update set name = excluded.name, trainer_name = excluded.trainer_name, cohort_name = excluded.cohort_name
  returning code into r;
  return r;
end $$;

create function public.verify_cert(p_code text) returns table (name text, cohort text, trainer text, issued_at timestamptz) language sql stable security definer set search_path = '' as $$
  select name, cohort_name, trainer_name, issued_at from public.certs where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) $$;

revoke all on function public.join_cohort, public.peek_cohort, public.submit_task, public.review_task, public.issue_cert, public.verify_cert from public, anon, authenticated;
grant execute on function public.join_cohort, public.submit_task, public.review_task, public.issue_cert to authenticated;
grant execute on function public.verify_cert, public.peek_cohort to anon, authenticated;
