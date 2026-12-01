-- CircuitCraft Supabase Schema, Triggers, and Hardened RLS Policies
-- Synced with volumetric bounds in src/engine/cloudSync.ts

create or replace function public.set_current_timestamp_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Hardware Maker' check (char_length(display_name) <= 80),
  photo_url text not null default '' check (char_length(photo_url) <= 500),
  preferred_lang text not null default 'hinglish' check (
    preferred_lang in ('hinglish', 'en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'ur', 'es', 'fr', 'ar')
  ),
  preferred_theme text not null default 'light' check (preferred_theme in ('light', 'dark')),
  completed_mission_ids jsonb not null default '[]'::jsonb check (
    jsonb_typeof(completed_mission_ids) = 'array' and jsonb_array_length(completed_mission_ids) <= 60
  ),
  completed_code_ids jsonb not null default '[]'::jsonb check (
    jsonb_typeof(completed_code_ids) = 'array' and jsonb_array_length(completed_code_ids) <= 80
  ),
  best_arcade_score integer not null default 0 check (best_arcade_score >= 0 and best_arcade_score <= 1000000),
  best_arcade_wave integer not null default 0 check (best_arcade_wave >= 0 and best_arcade_wave <= 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.saved_projects (
  owner_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[a-zA-Z0-9_-]{1,128}$'),
  name text not null default 'Untitled Circuit' check (char_length(name) between 1 and 80),
  board_id text not null default 'arduino-uno' check (char_length(board_id) between 1 and 80),
  board_name text not null default 'Arduino Uno' check (char_length(board_name) between 1 and 80),
  components jsonb not null default '[]'::jsonb check (
    jsonb_typeof(components) = 'array' and jsonb_array_length(components) <= 40
  ),
  wires jsonb not null default '[]'::jsonb check (
    jsonb_typeof(wires) = 'array' and jsonb_array_length(wires) <= 100
  ),
  active_gpio_pins jsonb not null default '[]'::jsonb check (
    jsonb_typeof(active_gpio_pins) = 'array' and jsonb_array_length(active_gpio_pins) <= 40
  ),
  code_language text not null default 'Arduino C++' check (char_length(code_language) between 1 and 40),
  code_snippet text not null default '' check (char_length(code_snippet) <= 8000),
  saved_at bigint not null check (saved_at >= 0 and saved_at <= 9999999999999),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (owner_id, id)
);

create index if not exists idx_saved_projects_owner_saved_at
  on public.saved_projects (owner_id, saved_at desc);

create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.set_current_timestamp_updated_at();

create trigger trg_saved_projects_updated_at
  before update on public.saved_projects
  for each row execute function public.set_current_timestamp_updated_at();

create or replace function public.handle_new_circuitcraft_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  fallback_name text;
begin
  fallback_name := coalesce(
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Hardware Maker'
  );
  insert into public.user_profiles (id, display_name, photo_url)
  values (
    new.id,
    left(fallback_name, 80),
    left(coalesce(new.raw_user_meta_data ->> 'avatar_url', ''), 500)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_circuitcraft
  after insert on auth.users
  for each row execute function public.handle_new_circuitcraft_user();

alter table public.user_profiles enable row level security;
alter table public.saved_projects enable row level security;

revoke execute on function public.handle_new_circuitcraft_user() from public, anon, authenticated;
revoke execute on function public.set_current_timestamp_updated_at() from public, anon, authenticated;
revoke all on table public.user_profiles from anon, public;
revoke all on table public.saved_projects from anon, public;
grant select, insert, update, delete on table public.user_profiles to authenticated;
grant select, insert, update, delete on table public.saved_projects to authenticated;

create policy "user_profiles_select_own"
  on public.user_profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "user_profiles_insert_own"
  on public.user_profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "user_profiles_update_own"
  on public.user_profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "user_profiles_delete_own"
  on public.user_profiles
  for delete
  to authenticated
  using ((select auth.uid()) = id);

create policy "saved_projects_select_own"
  on public.saved_projects
  for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "saved_projects_insert_own"
  on public.saved_projects
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "saved_projects_update_own"
  on public.saved_projects
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "saved_projects_delete_own"
  on public.saved_projects
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_profiles'
  ) then
    alter publication supabase_realtime add table public.user_profiles;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'saved_projects'
  ) then
    alter publication supabase_realtime add table public.saved_projects;
  end if;
end $$;
