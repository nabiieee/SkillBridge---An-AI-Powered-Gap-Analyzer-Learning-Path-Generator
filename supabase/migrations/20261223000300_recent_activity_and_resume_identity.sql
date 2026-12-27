alter table public.resume_analysis
  add column if not exists user_email text;

alter table public.activities
  add column if not exists activity_type text not null default 'general';

update public.resume_analysis as analysis
set user_name = case
      when analysis.user_name is null or trim(analysis.user_name) = '' or lower(trim(analysis.user_name)) in ('guest', 'learner', 'user')
        then profile.name
      else analysis.user_name
    end,
    user_email = coalesce(nullif(trim(analysis.user_email), ''), profile.email)
from public.profiles as profile
where analysis.user_id = profile.id;

update public.activities as activity
set user_name = profile.name
from public.profiles as profile
where activity.user_id = profile.id
  and (activity.user_name is null or lower(trim(activity.user_name)) in ('guest', 'learner', 'user'));

update public.applications as application
set user_name = profile.name
from public.profiles as profile
where application.user_id = profile.id
  and lower(trim(application.user_name)) in ('guest', 'learner', 'user');

update public.activities
set activity_type = case
  when lower(action) like '%accepted%' then 'accepted'
  when lower(action) like '%rejected%' then 'rejected'
  when lower(action) like '%resume%' then 'resume'
  when lower(action) like '%applied%' or lower(action) like '%application%' then 'application'
  when lower(action) like '%job%' then 'job'
  when lower(action) like '%roadmap%' then 'roadmap'
  when lower(action) like '%challenge%' then 'challenge'
  when lower(action) like '%joined%' or lower(action) like '%registered%' then 'registration'
  else activity_type
end;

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

  insert into public.activities (user_id, user_name, action, activity_type)
  values (new.id, profile_name, profile_name || ' registered', 'registration');

  if jsonb_typeof(new.raw_user_meta_data -> 'skills') = 'array' then
    insert into public.user_data (user_id, key, value)
    values (new.id, 'skills', new.raw_user_meta_data -> 'skills')
    on conflict (user_id, key) do update set value = excluded.value;
  end if;
  return new;
end;
$$;

create or replace function public.log_resume_analysis_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  analysis_user_name text;
begin
  select coalesce(nullif(trim(new.user_name), ''), profile.name, 'User')
  into analysis_user_name
  from public.profiles as profile
  where profile.id = new.user_id;

  analysis_user_name := coalesce(analysis_user_name, nullif(trim(new.user_name), ''), 'User');
  insert into public.activities (user_id, user_name, action, activity_type)
  values (
    new.user_id,
    analysis_user_name,
    analysis_user_name || ' analyzed resume for ' || new.target_role || ' - ' || new.match_score || '% match',
    'resume'
  );
  return new;
end;
$$;

create or replace function public.log_application_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  applicant_name text;
  activity_action text;
  activity_kind text;
begin
  select case
      when new.user_name is null or trim(new.user_name) = ''
        or lower(trim(new.user_name)) in ('guest', 'learner', 'user')
        then profile.name
      else new.user_name
    end
  into applicant_name
  from public.profiles as profile
  where profile.id = new.user_id;
  applicant_name := coalesce(applicant_name, nullif(trim(new.user_name), ''), 'User');
  if tg_op = 'INSERT' then
    activity_action := applicant_name || ' applied for ' || new.job_title;
    activity_kind := 'application';
  elsif new.status is distinct from old.status then
    if new.status = 'Accepted' then
      activity_action := 'Admin accepted ' || applicant_name || ' for ' || new.job_title;
      activity_kind := 'accepted';
    elsif new.status = 'Rejected' then
      activity_action := 'Admin rejected ' || applicant_name || ' for ' || new.job_title;
      activity_kind := 'rejected';
    else
      activity_action := applicant_name || '''s application status changed to ' || new.status || ' for ' || new.job_title;
      activity_kind := 'application';
    end if;
  else
    return new;
  end if;

  insert into public.activities (user_id, user_name, action, activity_type)
  values (new.user_id, applicant_name, activity_action, activity_kind);
  return new;
end;
$$;

create or replace function public.log_job_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  administrator_name text;
  activity_action text;
begin
  select coalesce(profile.name, 'Admin')
  into administrator_name
  from public.profiles as profile
  where profile.id = auth.uid();
  administrator_name := coalesce(administrator_name, 'Admin');

  if tg_op = 'INSERT' then
    activity_action := 'Admin created Job Vacancy Card "' || new.title || '"';
  elsif tg_op = 'UPDATE' then
    activity_action := 'Admin edited Job Vacancy Card "' || new.title || '"';
  else
    activity_action := 'Admin deleted Job Vacancy Card "' || old.title || '"';
  end if;

  insert into public.activities (user_id, user_name, action, activity_type)
  values (auth.uid(), administrator_name, activity_action, 'job');

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists skillbridge_job_activity on public.jobs;
create trigger skillbridge_job_activity
after insert or update or delete on public.jobs
for each row execute function public.log_job_activity();

drop policy if exists "Users and admins log activities" on public.activities;
create policy "Users and admins log activities"
  on public.activities for insert to authenticated
  with check (user_id = (select auth.uid()) or public.is_skillbridge_admin());

grant insert on public.activities to authenticated;

insert into public.activities (user_id, user_name, action, activity_type, created_at)
select
  analysis.user_id,
  coalesce(nullif(trim(analysis.user_name), ''), profile.name, 'User'),
  coalesce(nullif(trim(analysis.user_name), ''), profile.name, 'User') || ' analyzed resume for '
    || analysis.target_role || ' - ' || analysis.match_score || '% match',
  'resume',
  analysis.created_at
from public.resume_analysis as analysis
left join public.profiles as profile on profile.id = analysis.user_id
where not exists (select 1 from public.activities where activity_type = 'resume')
order by analysis.created_at desc
limit 1;

insert into public.activities (user_id, user_name, action, activity_type, created_at)
select
  application.user_id,
  coalesce(nullif(trim(application.user_name), ''), profile.name, 'User'),
  'Admin accepted ' || coalesce(nullif(trim(application.user_name), ''), profile.name, 'User')
    || ' for ' || application.job_title,
  'accepted',
  application.created_at
from public.applications as application
left join public.profiles as profile on profile.id = application.user_id
where application.status = 'Accepted'
  and not exists (select 1 from public.activities where activity_type = 'accepted')
order by application.created_at desc
limit 1;

insert into public.activities (user_id, user_name, action, activity_type, created_at)
select
  null,
  'Admin',
  'Admin created Job Vacancy Card "' || job.title || '"',
  'job',
  job.created_at
from public.jobs as job
where not exists (select 1 from public.activities where activity_type = 'job')
order by job.created_at desc
limit 1;
