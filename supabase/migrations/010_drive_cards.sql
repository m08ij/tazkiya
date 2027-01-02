-- فهرس بطاقات العام في مجلد Drive: رقم البطاقة ومعرّف ملفها. لا يصله المتصفح إلا عبر الدالة cards.
create table public.drive_cards (id int primary key default 1 check (id = 1), map jsonb not null, at timestamptz not null default now(), tried timestamptz not null default now());
alter table public.drive_cards enable row level security;
revoke all on public.drive_cards from public, anon, authenticated;
