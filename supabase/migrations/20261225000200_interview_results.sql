alter table public.interviews
  add column if not exists result_status text,
  add column if not exists score integer,
  add column if not exists feedback text not null default '',
  add column if not exists next_step text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'interviews_result_status_check'
      and conrelid = 'public.interviews'::regclass
  ) then
    alter table public.interviews
      add constraint interviews_result_status_check
      check (result_status is null or result_status in ('Pass', 'Fail', 'On Hold'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'interviews_score_check'
      and conrelid = 'public.interviews'::regclass
  ) then
    alter table public.interviews
      add constraint interviews_score_check
      check (score is null or score between 0 and 100);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'interviews_next_step_check'
      and conrelid = 'public.interviews'::regclass
  ) then
    alter table public.interviews
      add constraint interviews_next_step_check
      check (next_step is null or next_step in ('Offer Letter', 'Final Round', 'Rejected'));
  end if;
end;
$$;

alter table public.applications
  drop constraint if exists applications_status_check;

alter table public.applications
  add constraint applications_status_check
  check (status in (
    'Pending',
    'Shortlisted',
    'Accepted',
    'Rejected',
    'Hired 🎉',
    'Interview Rejected',
    'On Hold'
  ));
