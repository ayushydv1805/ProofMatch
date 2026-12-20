-- ProofMatch Phase 1: private career profiles.
-- Apply this migration only to the dedicated ProofMatch Supabase project.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  college text not null default '',
  degree text not null default 'B.Tech',
  branch text not null default '',
  graduation_year integer,
  experience_level text not null default 'Student / Fresher',
  target_roles text[] not null default array['Software Development Engineer']::text[],
  preferred_location text not null default 'India',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_graduation_year_range check (
    graduation_year is null or graduation_year between 1990 and 2100
  )
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.profiles to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();