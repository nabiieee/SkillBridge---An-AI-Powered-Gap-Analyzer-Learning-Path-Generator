# Supabase setup

1. Apply every SQL file in [`migrations/`](./migrations/) in timestamp order. Profiles store their first registration time in `created_at`; the migrations add the account and application statuses used by the Admin Dashboard.
2. Create a learner account through `/signup`. The auth trigger creates its `profiles` row.
3. To grant administrator access, run this once for the intended account:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = lower('admin@example.com');
   ```

4. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_RESUME_ANALYZER_URL` (the deployed `server` Edge Function URL).
5. In Supabase Edge Function secrets, set `ANTHROPIC_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. Keep both values server-side; never put them in a `VITE_` variable.
6. Deploy `supabase/functions/server/index.tsx` as the `server` Edge Function. It handles administrator-authorized user and application status changes, status resets, and auth-account deletion. Restart Vite after changing `.env`.

The migrations create the requested tables plus `jobs`, `user_data`, and `interviews` for job listings, per-user settings, candidate interview schedules, and interview results. Row-level security restricts profile, analysis, application, interview, and personal-data access to the owner or an administrator. Resume analysis rows contain only the target role, match score, missing skills, and summary alongside the required identity/timestamp fields. The uploaded file and extracted resume text are not persisted.
