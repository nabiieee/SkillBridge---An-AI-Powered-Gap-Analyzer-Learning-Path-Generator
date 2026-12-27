create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.resume_analysis (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  user_name text,
  target_role text not null,
  match_score integer not null check (match_score between 0 and 100),
  missing_skills text[] not null default '{}',
  summary text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  company text not null,
  location text not null,
  job_type text not null check (job_type in ('Full-time', 'Part-time', 'Remote')),
  salary text not null,
  required_skills text[] not null default '{}',
  description text not null,
  last_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  user_name text not null,
  job_id uuid references public.jobs(id) on delete set null,
  job_title text not null,
  status text not null default 'Pending'
    check (status in ('Pending', 'Shortlisted', 'Accepted', 'Rejected')),
  created_at timestamptz not null default now(),
  unique (user_id, job_id)
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  user_name text,
  action text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.user_data (
  user_id uuid not null references public.profiles(id) on delete cascade,
  key text not null,
  value jsonb not null default 'null'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create index if not exists resume_analysis_user_created_idx
  on public.resume_analysis (user_id, created_at desc);
create index if not exists applications_user_created_idx
  on public.applications (user_id, created_at desc);
create index if not exists activities_created_idx
  on public.activities (created_at desc);

create or replace function public.is_skillbridge_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.create_skillbridge_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_name text;
begin
  profile_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1));
  insert into public.profiles (id, name, email, role)
  values (new.id, profile_name, lower(new.email), 'user')
  on conflict (id) do update
    set name = excluded.name, email = excluded.email;

  insert into public.activities (user_id, user_name, action)
  values (new.id, profile_name, 'New user joined');

  if jsonb_typeof(new.raw_user_meta_data -> 'skills') = 'array' then
    insert into public.user_data (user_id, key, value)
    values (new.id, 'skills', new.raw_user_meta_data -> 'skills')
    on conflict (user_id, key) do update set value = excluded.value;
  end if;
  return new;
end;
$$;

drop trigger if exists skillbridge_auth_user_created on auth.users;
create trigger skillbridge_auth_user_created
after insert on auth.users
for each row execute function public.create_skillbridge_profile();

create or replace function public.log_resume_analysis_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.activities (user_id, user_name, action)
  values (new.user_id, new.user_name, 'Resume analyzed for ' || new.target_role);
  return new;
end;
$$;

drop trigger if exists skillbridge_resume_analysis_activity on public.resume_analysis;
create trigger skillbridge_resume_analysis_activity
after insert on public.resume_analysis
for each row execute function public.log_resume_analysis_activity();

create or replace function public.log_application_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.activities (user_id, user_name, action)
    values (new.user_id, new.user_name, 'Applied for ' || new.job_title);
  elsif new.status is distinct from old.status then
    insert into public.activities (user_id, user_name, action)
    values (new.user_id, new.user_name, 'Application ' || lower(new.status) || ' for ' || new.job_title);
  end if;
  return new;
end;
$$;

drop trigger if exists skillbridge_application_activity on public.applications;
create trigger skillbridge_application_activity
after insert or update of status on public.applications
for each row execute function public.log_application_activity();

alter table public.profiles enable row level security;
alter table public.resume_analysis enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.activities enable row level security;
alter table public.user_data enable row level security;

drop policy if exists "Profiles visible to owner and admins" on public.profiles;
create policy "Profiles visible to owner and admins"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_skillbridge_admin());

drop policy if exists "Users read own analyses and admins read all" on public.resume_analysis;
create policy "Users read own analyses and admins read all"
  on public.resume_analysis for select to authenticated
  using (user_id = (select auth.uid()) or public.is_skillbridge_admin());

drop policy if exists "Users save own analysis results" on public.resume_analysis;
create policy "Users save own analysis results"
  on public.resume_analysis for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Jobs visible to everyone" on public.jobs;
create policy "Jobs visible to everyone"
  on public.jobs for select to anon, authenticated using (true);

drop policy if exists "Admins manage jobs" on public.jobs;
create policy "Admins manage jobs"
  on public.jobs for all to authenticated
  using (public.is_skillbridge_admin())
  with check (public.is_skillbridge_admin());

drop policy if exists "Users read own applications and admins read all" on public.applications;
create policy "Users read own applications and admins read all"
  on public.applications for select to authenticated
  using (user_id = (select auth.uid()) or public.is_skillbridge_admin());

drop policy if exists "Users create own applications" on public.applications;
create policy "Users create own applications"
  on public.applications for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Admins update applications" on public.applications;
create policy "Admins update applications"
  on public.applications for update to authenticated
  using (public.is_skillbridge_admin())
  with check (public.is_skillbridge_admin());

drop policy if exists "Admins read activities" on public.activities;
create policy "Admins read activities"
  on public.activities for select to authenticated
  using (public.is_skillbridge_admin());

drop policy if exists "Users read own data and admins read all" on public.user_data;
create policy "Users read own data and admins read all"
  on public.user_data for select to authenticated
  using (user_id = (select auth.uid()) or public.is_skillbridge_admin());

drop policy if exists "Users manage own data" on public.user_data;
create policy "Users manage own data"
  on public.user_data for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select on public.jobs to anon, authenticated;
grant select on public.profiles, public.resume_analysis, public.applications, public.activities to authenticated;
grant insert on public.resume_analysis to authenticated;
grant insert on public.applications to authenticated;
grant update on public.applications to authenticated;
grant insert, update, select on public.user_data to authenticated;
grant insert, update, delete on public.jobs to authenticated;
grant all on public.profiles, public.resume_analysis, public.activities to service_role;

revoke all on function public.is_skillbridge_admin() from public;
grant execute on function public.is_skillbridge_admin() to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.profiles;
  alter publication supabase_realtime add table public.resume_analysis;
  alter publication supabase_realtime add table public.applications;
  alter publication supabase_realtime add table public.activities;
  alter publication supabase_realtime add table public.jobs;
  alter publication supabase_realtime add table public.user_data;
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
