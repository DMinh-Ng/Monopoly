-- Cờ Tỷ Phú 3D — Supabase Schema (profiles & matches)
-- Paste into Supabase Dashboard -> SQL Editor -> Run

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Tỷ Phú',
  avatar_icon text not null default 'crown',
  avatar_color text not null default '#f59e0b',
  games_played integer not null default 0,
  wins integer not null default 0,
  best_net_worth integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('bot', 'online')),
  map_id text not null check (map_id in ('vn', 'world')),
  won boolean not null,
  win_reason text,
  turns integer not null default 1,
  final_net_worth integer not null default 0,
  player_count integer not null default 2,
  played_at timestamptz not null default now()
);

create index if not exists idx_matches_user_played
  on public.matches (user_id, played_at desc);

alter table public.profiles enable row level security;
alter table public.matches enable row level security;

create policy "Users view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users view own matches"
  on public.matches for select
  using (auth.uid() = user_id);

create policy "Users insert own matches"
  on public.matches for insert
  with check (auth.uid() = user_id);

-- Auto-create profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), 'Tỷ Phú')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
