-- ProofMatch Phase 4: private skill development roadmaps and progress.
create table if not exists public.skill_roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source_job_match_id uuid,
  job_title text not null,
  company_name text,
  roadmap jsonb not null default '{}'::jsonb,
  progress smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint skill_roadmaps_title_length check (char_length(job_title) between 1 and 140),
  constraint skill_roadmaps_company_length check (company_name is null or char_length(company_name) <= 140),
  constraint skill_roadmaps_progress_range check (progress between 0 and 100),
  constraint skill_roadmaps_roadmap_object check (jsonb_typeof(roadmap) = 'object')
);

create index if not exists skill_roadmaps_user_updated_idx
  on public.skill_roadmaps (user_id, updated_at desc);

alter table public.skill_roadmaps enable row level security;
revoke all on table public.skill_roadmaps from anon, authenticated;
grant select, insert, update, delete on table public.skill_roadmaps to authenticated;

drop policy if exists "Users can view their own skill roadmaps" on public.skill_roadmaps;
create policy "Users can view their own skill roadmaps"
  on public.skill_roadmaps for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own skill roadmaps" on public.skill_roadmaps;
create policy "Users can create their own skill roadmaps"
  on public.skill_roadmaps for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own skill roadmaps" on public.skill_roadmaps;
create policy "Users can update their own skill roadmaps"
  on public.skill_roadmaps for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own skill roadmaps" on public.skill_roadmaps;
create policy "Users can delete their own skill roadmaps"
  on public.skill_roadmaps for delete to authenticated
  using ((select auth.uid()) = user_id);
