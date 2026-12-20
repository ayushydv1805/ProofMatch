-- ProofMatch Phase 6: private timed mock interview sessions and reports.
create table if not exists public.mock_interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source_prep_id uuid references public.interview_preps (id) on delete set null,
  job_title text not null,
  company_name text,
  mode text not null,
  duration_minutes smallint not null,
  elapsed_seconds integer not null default 0,
  session_result jsonb not null default '{}'::jsonb,
  session_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint mock_interview_sessions_title_length check (char_length(job_title) between 1 and 140),
  constraint mock_interview_sessions_company_length check (company_name is null or char_length(company_name) <= 140),
  constraint mock_interview_sessions_mode check (mode in ('Mixed SDE', 'Technical', 'Behavioural')),
  constraint mock_interview_sessions_duration check (duration_minutes in (15, 30, 45)),
  constraint mock_interview_sessions_elapsed check (elapsed_seconds between 0 and duration_minutes * 60),
  constraint mock_interview_sessions_result_object check (jsonb_typeof(session_result) = 'object'),
  constraint mock_interview_sessions_data_object check (jsonb_typeof(session_data) = 'object'),
  constraint mock_interview_sessions_data_size check (pg_column_size(session_data) <= 524288)
);

create index if not exists mock_interview_sessions_user_created_idx
  on public.mock_interview_sessions (user_id, created_at desc);
create index if not exists mock_interview_sessions_source_prep_idx
  on public.mock_interview_sessions (source_prep_id);

alter table public.mock_interview_sessions enable row level security;
revoke all on table public.mock_interview_sessions from anon, authenticated;
grant select, insert, delete on table public.mock_interview_sessions to authenticated;

drop policy if exists "Users can view their own mock interview sessions" on public.mock_interview_sessions;
create policy "Users can view their own mock interview sessions"
  on public.mock_interview_sessions for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own mock interview sessions" on public.mock_interview_sessions;
create policy "Users can create their own mock interview sessions"
  on public.mock_interview_sessions for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own mock interview sessions" on public.mock_interview_sessions;
create policy "Users can delete their own mock interview sessions"
  on public.mock_interview_sessions for delete to authenticated
  using ((select auth.uid()) = user_id);
