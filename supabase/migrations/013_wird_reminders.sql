-- تذكيرات الورد: يُحفظ عنوان إشعار الجهاز وأوقات التذكير فقط، ولا يُحفظ هنا شيء عن العبادة نفسها
create table public.push_subs (
  endpoint text primary key check (length(endpoint) < 900 and endpoint ~ '^https://(fcm\.googleapis\.com|jmt17\.google\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)/'),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tz text not null, slots jsonb not null, sent jsonb not null default '{}', updated_at timestamptz not null default now());
create index on public.push_subs (user_id);
alter table public.push_subs enable row level security;
revoke all on public.push_subs from public, anon, authenticated;
grant select, delete on public.push_subs to service_role;

-- مفتاح الإرسال يولّده الخادم لنفسه أول مرة، ولا يخرج الجزء السري منه
create table private.push_conf (one boolean primary key default true check (one), pub text, priv jsonb, token text not null default encode(extensions.gen_random_bytes(32), 'hex'));
insert into private.push_conf default values;
revoke all on private.push_conf from public, anon, authenticated;

create function public.save_push(p_endpoint text, p_tz text, p_slots jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare s jsonb; z text; lt timestamp;
begin
  if auth.uid() is null or not private.is_approved() then raise exception 'not_allowed'; end if;
  select name into z from pg_catalog.pg_timezone_names where name = p_tz; if z is null then z := 'Asia/Hebron'; end if;
  if jsonb_typeof(p_slots) is distinct from 'array' or jsonb_array_length(p_slots) > 6 then raise exception 'slots'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('k', x ->> 'k', 't', x ->> 't')), '[]') into s from jsonb_array_elements(p_slots) x
    where x ->> 'k' in ('m', 'q', 'e', 'r', 'n') and x ->> 't' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';
  lt := now() at time zone z;
  insert into public.push_subs as p (endpoint, user_id, tz, slots, sent)
  -- ما مضى وقته اليوم لا يُرسل الآن
  values (p_endpoint, auth.uid(), z, s, coalesce((select jsonb_object_agg(x ->> 'k', lt::date::text) from jsonb_array_elements(s) x where (x ->> 't')::time <= lt::time), '{}'))
  on conflict (endpoint) do update set user_id = excluded.user_id, tz = excluded.tz, slots = excluded.slots, sent = excluded.sent, updated_at = now();
  delete from public.push_subs where user_id = auth.uid() and endpoint not in (select endpoint from public.push_subs where user_id = auth.uid() order by updated_at desc limit 5);
end $$;
create function public.drop_push(p_endpoint text) returns void language sql security definer set search_path = '' as $$
  delete from public.push_subs where endpoint = p_endpoint and user_id = auth.uid() $$;

create function private.push_due() returns table (endpoint text, marks jsonb) language sql stable security definer set search_path = '' as $$
  select p.endpoint, jsonb_object_agg(s ->> 'k', l.lt::date::text) from public.push_subs p
    cross join lateral (select now() at time zone p.tz as lt) l cross join lateral jsonb_array_elements(p.slots) s
  where l.lt - (l.lt::date + (s ->> 't')::time) between interval '0' and interval '14 minutes' and coalesce(p.sent ->> (s ->> 'k'), '') <> l.lt::date::text
  group by p.endpoint $$;
create function public.push_claim(p_token text) returns table (endpoint text) language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_conf where token = p_token) then raise exception 'token'; end if;
  return query update public.push_subs p set sent = p.sent || d.marks from private.push_due() d where p.endpoint = d.endpoint returning p.endpoint;
end $$;
create function public.push_keys(p_pub text, p_priv jsonb) returns table (pub text, priv jsonb) language plpgsql security definer set search_path = '' as $$
begin
  if p_pub is not null then update private.push_conf c set pub = p_pub, priv = p_priv where c.pub is null; end if;
  return query select c.pub, c.priv from private.push_conf c;
end $$;
create function private.push_tick() returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from private.push_due()) then
    perform net.http_post(url := 'https://pmlrkawjoyyxtibcxprx.supabase.co/functions/v1/remind', body := '{"action":"run"}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-token', (select token from private.push_conf)));
  end if;
end $$;
revoke all on function public.save_push, public.drop_push, public.push_claim, public.push_keys, private.push_due, private.push_tick from public, anon, authenticated;
grant execute on function public.save_push, public.drop_push to authenticated;
grant execute on function public.push_claim, public.push_keys to service_role;

-- كل دقيقة فحص خفيف داخل القاعدة، ولا تُستدعى الخدمة إلا إذا حان تذكير
do $$ begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron; create extension if not exists pg_net;
    perform cron.schedule('wird-reminders', '* * * * *', 'select private.push_tick()');
    perform cron.schedule('wird-cleanup', '23 3 * * *', $c$delete from cron.job_run_details where end_time < now() - interval '2 days'$c$);
  end if;
end $$;
