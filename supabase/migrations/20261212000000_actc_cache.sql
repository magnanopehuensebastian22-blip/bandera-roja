create table if not exists public.actc_cache (
  category text primary key
    check (category in ('tc', 'tcp', 'tcm', 'tcpm', 'tcpk', 'tcppk')),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.actc_cache enable row level security;

grant select on public.actc_cache to anon, authenticated;
grant select, insert, update on public.actc_cache to service_role;

drop policy if exists "Public can read ACTC cache" on public.actc_cache;
create policy "Public can read ACTC cache"
  on public.actc_cache
  for select
  to anon, authenticated
  using (true);
