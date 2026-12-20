-- ProofMatch Phase 3: private saved job description comparisons.
create table if not exists public.job_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  resume_analysis_id uuid references public.resume_analyses (id) on delete set null,
  resume_file_name text not null,
  job_title text not null default 'Untitled role',
  company_name text,
  job_description text not null,
  matching_score smallint,
  match_result jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint job_matches_title_length check (char_length(job_title) between 1 and 140),
  constraint job_matches_company_length check (company_name is null or char_length(company_name) <= 140),
  constraint job_matches_description_length check (char_length(job_description) between 80 and 30000),
  constraint job_matches_score_range check (matching_score is null or matching_score between 0 and 100),
  constraint job_matches_result_object check (jsonb_typeof(match_result) = 'object')
);
create index if not exists job_matches_user_created_idx on public.job_matches (user_id,created_at desc);
alter table public.job_matches enable row level security;
revoke all on table public.job_matches from anon,authenticated;
grant select,insert,delete on table public.job_matches to authenticated;
drop policy if exists "Users can view their own job matches" on public.job_matches;
create policy "Users can view their own job matches" on public.job_matches for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists "Users can save their own job matches" on public.job_matches;
create policy "Users can save their own job matches" on public.job_matches for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists "Users can delete their own job matches" on public.job_matches;
create policy "Users can delete their own job matches" on public.job_matches for delete to authenticated using ((select auth.uid())=user_id);
