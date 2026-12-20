-- ProofMatch Phase 7: private DSA practice progress and saved JavaScript drafts.
create table if not exists public.dsa_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  problem_id text not null,
  problem_title text not null,
  topic text not null,
  difficulty text not null,
  solved boolean not null default false,
  attempts integer not null default 0,
  passed_tests smallint not null default 0,
  total_tests smallint not null default 0,
  hints_used smallint not null default 0,
  time_spent_seconds integer not null default 0,
  solution_code text not null default '',
  last_run_status text not null default 'not_run',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dsa_attempts_problem_id_length check (char_length(problem_id) between 1 and 80),
  constraint dsa_attempts_title_length check (char_length(problem_title) between 1 and 180),
  constraint dsa_attempts_topic check (topic in ('Arrays', 'Strings', 'Hash Map', 'Two Pointers', 'Stack', 'Binary Search', 'Linked List', 'Trees')),
  constraint dsa_attempts_difficulty check (difficulty in ('Easy', 'Medium')),
  constraint dsa_attempts_attempts check (attempts between 0 and 20000),
  constraint dsa_attempts_test_counts check (passed_tests >= 0 and total_tests between 0 and 50 and passed_tests <= total_tests),
  constraint dsa_attempts_hints check (hints_used between 0 and 10),
  constraint dsa_attempts_time check (time_spent_seconds between 0 and 604800),
  constraint dsa_attempts_code_size check (char_length(solution_code) <= 50000),
  constraint dsa_attempts_run_status check (last_run_status in ('not_run', 'failed', 'passed'))
);

create unique index if not exists dsa_attempts_user_problem_unique
  on public.dsa_attempts (user_id, problem_id);
create index if not exists dsa_attempts_user_topic_updated_idx
  on public.dsa_attempts (user_id, topic, updated_at desc);

alter table public.dsa_attempts enable row level security;
revoke all on table public.dsa_attempts from anon, authenticated;
grant select, insert, update, delete on table public.dsa_attempts to authenticated;

drop policy if exists "Users can view their own DSA attempts" on public.dsa_attempts;
create policy "Users can view their own DSA attempts"
  on public.dsa_attempts for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own DSA attempts" on public.dsa_attempts;
create policy "Users can create their own DSA attempts"
  on public.dsa_attempts for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own DSA attempts" on public.dsa_attempts;
create policy "Users can update their own DSA attempts"
  on public.dsa_attempts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own DSA attempts" on public.dsa_attempts;
create policy "Users can delete their own DSA attempts"
  on public.dsa_attempts for delete to authenticated
  using ((select auth.uid()) = user_id);
