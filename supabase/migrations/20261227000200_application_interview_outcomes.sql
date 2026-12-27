alter table public.interviews
  alter column scheduled_at drop not null,
  alter column mode drop not null,
  alter column meeting_details drop not null,
  alter column interviewer_name drop not null;

alter table public.interviews
  drop constraint if exists interviews_result_status_check;

update public.interviews
set result_status = case result_status
  when 'Pass' then 'Hired'
  when 'Fail' then 'Rejected'
  else result_status
end
where result_status in ('Pass', 'Fail');

alter table public.interviews
  add constraint interviews_result_status_check
  check (
    result_status is null
    or result_status in (
      'Pending',
      'Shortlisted',
      'Accepted',
      'Rejected',
      'Hired',
      'On Hold'
    )
  );

alter table public.applications
  drop constraint if exists applications_status_check;

update public.applications
set status = case status
  when 'Hired 🎉' then 'Hired'
  when 'Interview Rejected' then 'Rejected'
  else status
end
where status in ('Hired 🎉', 'Interview Rejected');

update public.applications as application
set status = interview.result_status
from public.interviews as interview
where application.id = interview.application_id
  and interview.result_status is not null;

alter table public.applications
  add constraint applications_status_check
  check (
    status in (
      'Pending',
      'Shortlisted',
      'Accepted',
      'Rejected',
      'Hired',
      'On Hold'
    )
  );
