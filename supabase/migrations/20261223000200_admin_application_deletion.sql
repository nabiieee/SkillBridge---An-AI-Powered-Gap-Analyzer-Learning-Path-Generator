drop policy if exists "Admins delete applications" on public.applications;
create policy "Admins delete applications"
  on public.applications for delete to authenticated
  using (public.is_skillbridge_admin());

grant delete on public.applications to authenticated;
