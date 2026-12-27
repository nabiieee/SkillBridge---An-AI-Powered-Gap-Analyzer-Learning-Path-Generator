alter table public.profiles
  add column if not exists application_status text not null default 'Pending'
    check (application_status in ('Pending', 'Accepted', 'Rejected'));
