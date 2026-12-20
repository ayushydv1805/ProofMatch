# ProofMatch

**AI-powered resume intelligence and career readiness.**

ProofMatch is being built as a career intelligence workspace for students, freshers and professionals. It will grow from a transparent resume/job-fit foundation into an evidence-backed career preparation platform.

## Phase 1 through Phase 7 include

- Responsive application shell and dashboard
- Career profile setup and local persistence
- Supabase Auth integration hooks (email/password)
- Supabase profile persistence when environment variables are configured
- Row-level security migration for private user profiles
- Clear demo mode when no Supabase project is connected
- Installable PWA shell for supported Android and desktop browsers
- Browser-side PDF and DOCX resume text extraction
- Resume section, contact and technical skill detection
- Transparent rule-based resume readiness score and score breakdown
- Actionable resume quality checks and JSON report export
- Private saved analysis history in Supabase or local browser storage
- Job description matching against saved resume analyses
- Required vs preferred skills, detected gaps, evidence checks and prioritized recommendations
- Private job-match history for signed-in users, with local browser history in demo mode
- Four-week skill development roadmaps generated from saved job-match gaps
- Skill-specific learning exercises, portfolio project milestones and explicit deliverables
- Saved roadmap history, task completion tracking, progress calculation and Markdown export
- Role-specific interview practice generated from saved job matches, with DSA, CS fundamentals, project and behavioural questions
- Editable answer drafts, self-review rubrics, confidence markers, review tracking, private history and Markdown export
- Timed mixed SDE, technical and behavioural mock rounds based on saved interview preparation sets
- Shuffled question order, deterministic follow-up prompts, pause/resume, live countdown and question-by-question transcript
- Post-round activity report covering developed answers, follow-ups, self-rated confidence, rubric coverage and topic breakdown
- Topic-wise DSA practice library with 18 curated Easy and Medium problems across eight core topics
- JavaScript solution editor, public sample tests, isolated browser-worker execution with a 1.5-second timeout, and progressively revealed hints
- Saved code drafts, attempts, solved status, latest test results, hint usage and practice time, synced privately for signed-in users or stored locally in demo mode

## Phase 2 through Phase 4 privacy and scoring notes

- Original PDF/DOCX files are parsed in the browser and are not uploaded to the server.
- Saving a report stores the extracted contact summary and analysis JSON, not the original file or full extracted text.
- Demo reports are stored only in local browser storage.
- The readiness score is a transparent text-based checklist estimate, not a universal ATS score or hiring prediction.
- Scanned/image-only PDFs are flagged; OCR is not included in this phase.
- Phase 3 uses an explainable local rules engine; no resume or job-description text is sent to an external AI provider.
- The pasted job description and derived result are saved to the user's private history when signed in; the original resume file and full extracted resume text are not stored.
- Job-fit scores are estimates based on detected skill terms and recognised resume sections, not employer ATS scores or hiring predictions.
- Phase 4 creates a deterministic four-week learning plan from a saved job comparison; no external AI provider receives resume or job-description content.
- Signed-in roadmap content and completion status are stored in the user's private `skill_roadmaps` rows. Demo roadmaps remain in local browser storage.
- Phase 5 question generation is deterministic and uses the saved job-match skill vocabulary; no resume or job description is sent to an external AI provider.
- Interview answers are stored in the user's private `interview_preps` rows when signed in, or in local browser storage in demo mode. The rubric is a self-review checklist, not automatic semantic answer grading.
- Phase 6 completed mock transcripts and activity summaries are stored in the user's private `mock_interview_sessions` rows. An in-progress round is temporarily autosaved in that browser so it can be resumed after a refresh; it is synced to the account when completed.
- DSA practice code runs in a separate browser worker with a short timeout. The Phase 7 runner supports JavaScript function solutions only; it is not a secure multi-language judge or a hidden-test certification service.
- DSA drafts and progress are stored in the user's private `dsa_attempts` rows when signed in, or in local browser storage in demo mode.
- Mock interview reports measure answer activity and self-assessment only. They do not grade technical correctness, imitate a real employer's exact interview, or predict hiring outcomes.
- Completing a roadmap task means the stated deliverable was produced; it does not automatically endorse adding that skill to a resume.

## Tech stack

- React + TypeScript + Vite
- Tailwind CSS
- Supabase Auth + PostgreSQL
- Vercel and Render static hosting

## Local setup

1. Install Node.js 20 or newer.
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env.local`.
4. Add the URL and publishable key from a dedicated ProofMatch Supabase project.
5. Apply `supabase/migrations/202612200001_initial_profiles.sql` to that project.
6. Apply `supabase/migrations/202612200003_job_matches.sql` after the Phase 2 migration.
7. Apply `supabase/migrations/202612200004_skill_roadmaps.sql` after the Phase 3 migration.
8. Apply `supabase/migrations/202612200005_interview_preps.sql` after the Phase 4 migration.
9. Apply `supabase/migrations/202612200006_mock_interview_sessions.sql` after the Phase 5 migration.
10. Apply `supabase/migrations/202612200007_dsa_attempts.sql` after the Phase 6 migration.
11. In Supabase Dashboard → Authentication → URL Configuration, set the Site URL to `https://proofmatch-ayush0018.vercel.app` and add these Redirect URLs:
   - `https://proofmatch-ayush0018.vercel.app/**`
   - `https://proofmatch-e5xs.onrender.com/**`
   - `http://localhost:5173/**`
12. Start the app: `npm run dev`

Without Supabase variables, the app runs in **local demo mode**. Profile edits are stored in this browser only. Demo mode is not an authenticated account and does not sync across devices.

## Cloud authentication setup

The project code is connected to the dedicated Supabase project `orgnqbzyycmmcsowenhu`. The profile table and row-level security policies are already applied. The production environment variables are configured on Vercel and Render.

Before testing email confirmation links, configure the Site URL and Redirect URLs above in Supabase Auth. Supabase requires the `redirectTo` URL to match an allowed redirect URL. See the [Supabase redirect URL guide](https://supabase.com/docs/guides/auth/redirect-urls).

## Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | ProofMatch Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (safe for browser use with RLS) |

Never put a Supabase secret/service-role key in a `VITE_*` variable or browser code.

## Build and checks

- `npm run typecheck`
- `npm run build`

## Deployment

### Vercel
Import this repository, use the Vite preset, and set the two environment variables above when Supabase is ready. Build command: `npm run build`; output directory: `dist`.

### Render
Create a Static Site connected to this repository. Build command: `npm install && npm run build`; publish directory: `dist`. Add the same two environment variables when Supabase is ready.

## Product integrity

ProofMatch will show how indicators are calculated and will never invent skills, achievements, work experience or project outcomes. Scores are estimates, not promises of ATS passage or employment.
