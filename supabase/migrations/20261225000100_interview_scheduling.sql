create table if not exists public.interviews (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  job_id uuid references public.jobs(id) on delete set null,
  job_title text not null,
  company text not null,
  scheduled_at timestamptz not null,
  mode text not null check (mode in ('Online', 'Offline')),
  meeting_details text not null,
  interviewer_name text not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists interviews_user_scheduled_idx
  on public.interviews (user_id, scheduled_at);

alter table public.interviews enable row level security;

drop policy if exists "Candidates and admins read interviews" on public.interviews;
create policy "Candidates and admins read interviews"
  on public.interviews for select to authenticated
  using (user_id = (select auth.uid()) or public.is_skillbridge_admin());

drop policy if exists "Admins manage interviews" on public.interviews;
create policy "Admins manage interviews"
  on public.interviews for all to authenticated
  using (public.is_skillbridge_admin())
  with check (public.is_skillbridge_admin());

grant select, insert, update, delete on public.interviews to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.interviews;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
