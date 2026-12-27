drop policy if exists "Admins delete analyses" on public.resume_analysis;
create policy "Admins delete analyses"
  on public.resume_analysis for delete to authenticated
  using (public.is_skillbridge_admin());

drop policy if exists "Admins delete activities" on public.activities;
create policy "Admins delete activities"
  on public.activities for delete to authenticated
  using (public.is_skillbridge_admin());

grant delete on public.resume_analysis, public.activities to authenticated;
