-- ProofMatch Phase 5: private role-specific interview preparation and answer practice.
create table if not exists public.interview_preps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source_job_match_id uuid references public.job_matches (id) on delete set null,
  job_title text not null,
  company_name text,
  prep_plan jsonb not null default '{}'::jsonb,
  progress smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint interview_preps_title_length check (char_length(job_title) between 1 and 140),
  constraint interview_preps_company_length check (company_name is null or char_length(company_name) <= 140),
  constraint interview_preps_progress_range check (progress between 0 and 100),
  constraint interview_preps_plan_object check (jsonb_typeof(prep_plan) = 'object'),
  constraint interview_preps_plan_size check (pg_column_size(prep_plan) <= 524288)
);

create index if not exists interview_preps_user_updated_idx on public.interview_preps (user_id, updated_at desc);
create index if not exists interview_preps_source_match_idx on public.interview_preps (source_job_match_id);

alter table public.interview_preps enable row level security;
revoke all on table public.interview_preps from anon, authenticated;
grant select, insert, update, delete on table public.interview_preps to authenticated;

drop policy if exists "Users can view their own interview preps" on public.interview_preps;
create policy "Users can view their own interview preps" on public.interview_preps for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own interview preps" on public.interview_preps;
create policy "Users can create their own interview preps" on public.interview_preps for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own interview preps" on public.interview_preps;
create policy "Users can update their own interview preps" on public.interview_preps for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own interview preps" on public.interview_preps;
create policy "Users can delete their own interview preps" on public.interview_preps for delete to authenticated using ((select auth.uid()) = user_id);
