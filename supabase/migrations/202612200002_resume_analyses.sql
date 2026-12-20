-- ProofMatch Phase 2: private resume analysis history.
-- The original resume file and full extracted text are deliberately not stored.

create table if not exists public.resume_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  file_name text not null,
  file_type text not null check (file_type in ('PDF', 'DOCX')),
  file_size bigint not null check (file_size > 0 and file_size <= 8388608),
  score smallint not null check (score between 0 and 100),
  resume_profile jsonb not null default '{}'::jsonb,
  analysis jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint resume_analyses_profile_object check (jsonb_typeof(resume_profile) = 'object'),
  constraint resume_analyses_analysis_object check (jsonb_typeof(analysis) = 'object')
);

create index if not exists resume_analyses_user_created_idx
  on public.resume_analyses (user_id, created_at desc);

alter table public.resume_analyses enable row level security;

drop policy if exists "Users can view their own resume analyses" on public.resume_analyses;
create policy "Users can view their own resume analyses"
  on public.resume_analyses for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can save their own resume analyses" on public.resume_analyses;
create policy "Users can save their own resume analyses"
  on public.resume_analyses for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own resume analyses" on public.resume_analyses;
create policy "Users can delete their own resume analyses"
  on public.resume_analyses for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.resume_analyses to authenticated;
