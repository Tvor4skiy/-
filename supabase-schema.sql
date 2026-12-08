-- Supabase SQL Editor: выполнить целиком один раз.
create table if not exists public.repair_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.repair_data enable row level security;
drop policy if exists "Users can read own repair data" on public.repair_data;
drop policy if exists "Users can insert own repair data" on public.repair_data;
drop policy if exists "Users can update own repair data" on public.repair_data;
create policy "Users can read own repair data" on public.repair_data for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own repair data" on public.repair_data for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own repair data" on public.repair_data for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on public.repair_data to authenticated;
-- Optional: enable Realtime for public.repair_data in Supabase Dashboard -> Database -> Publications.
