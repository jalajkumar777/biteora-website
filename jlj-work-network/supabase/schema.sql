-- JLJ Work Network: initial Supabase schema (review before applying).
-- No Aadhaar/PAN, bank details, precise home address, or identity images are stored here.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  city text not null default '',
  adult_eligible boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(title) between 3 and 100),
  description text not null check (char_length(description) between 10 and 3000),
  category text not null default 'Other',
  work_mode text not null check (work_mode in ('local','remote')),
  work_type text not null check (work_type in ('short_task','hourly','part_time','full_time','daily','temporary','long_term')),
  area text not null default '',
  pay_amount numeric(12,2) not null check (pay_amount > 0),
  pay_unit text not null check (pay_unit in ('per_task','per_hour','per_day','per_month')),
  schedule text not null default '',
  status text not null default 'draft' check (status in ('draft','open','filled','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete restrict,
  message text not null default '' check (char_length(message) <= 1000),
  status text not null default 'pending' check (status in ('pending','accepted','declined','withdrawn')),
  created_at timestamptz not null default now(),
  unique(job_id, worker_id)
);

create index if not exists jobs_open_created_idx on public.jobs(status, created_at desc);
create index if not exists jobs_employer_idx on public.jobs(employer_id, created_at desc);
create index if not exists applications_worker_idx on public.applications(worker_id, created_at desc);
create index if not exists applications_job_idx on public.applications(job_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;

drop policy if exists "profiles_read_self" on public.profiles;
create policy "profiles_read_self" on public.profiles
  for select to authenticated using (id = auth.uid());
drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles
  for insert to authenticated with check (id = auth.uid() and adult_eligible = true);
drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "jobs_read_open_or_own" on public.jobs;
create policy "jobs_read_open_or_own" on public.jobs
  for select to authenticated using (status = 'open' or employer_id = auth.uid());
drop policy if exists "jobs_insert_own" on public.jobs;
create policy "jobs_insert_own" on public.jobs
  for insert to authenticated with check (
    employer_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.adult_eligible = true)
  );
drop policy if exists "jobs_update_own" on public.jobs;
create policy "jobs_update_own" on public.jobs
  for update to authenticated using (employer_id = auth.uid())
  with check (employer_id = auth.uid());

drop policy if exists "applications_read_worker_or_job_employer" on public.applications;
create policy "applications_read_worker_or_job_employer" on public.applications
  for select to authenticated using (
    worker_id = auth.uid()
    or exists (select 1 from public.jobs j where j.id = job_id and j.employer_id = auth.uid())
  );
drop policy if exists "applications_insert_self_to_open_job" on public.applications;
create policy "applications_insert_self_to_open_job" on public.applications
  for insert to authenticated with check (
    worker_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.adult_eligible = true)
    and exists (select 1 from public.jobs j where j.id = job_id and j.status = 'open' and j.employer_id <> auth.uid())
  );
drop policy if exists "applications_update_worker_or_employer" on public.applications;
create policy "applications_update_worker_or_employer" on public.applications
  for update to authenticated using (
    worker_id = auth.uid()
    or exists (select 1 from public.jobs j where j.id = job_id and j.employer_id = auth.uid())
  ) with check (
    worker_id = auth.uid()
    or exists (select 1 from public.jobs j where j.id = job_id and j.employer_id = auth.uid())
  );

-- Do not expose service-role keys in browser code. Add server-side validation,
-- abuse controls, audit logging and adult/guardian legal review before launch.
