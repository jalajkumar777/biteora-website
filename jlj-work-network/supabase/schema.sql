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
-- Application status changes are intentionally disabled in this first schema.
-- Add a narrowly scoped server-side transition function after workflow review.

-- Do not expose service-role keys in browser code. Add server-side validation,
-- abuse controls, audit logging and adult/guardian legal review before launch.


-- Booking / Deal workflow. These records are created only after an employer
-- accepts a worker's application through the RPC below.
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  deal_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  job_id uuid not null references public.jobs(id) on delete restrict,
  application_id uuid not null unique references public.applications(id) on delete restrict,
  employer_id uuid not null references public.profiles(id) on delete restrict,
  worker_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'confirmed'
    check (status in ('confirmed','in_progress','awaiting_employer_confirmation','completed','cancelled','disputed')),
  agreed_pay numeric(12,2) not null check (agreed_pay > 0),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists bookings_employer_idx on public.bookings(employer_id, created_at desc);
create index if not exists bookings_worker_idx on public.bookings(worker_id, created_at desc);

alter table public.bookings enable row level security;

drop policy if exists "bookings_read_participants" on public.bookings;
create policy "bookings_read_participants" on public.bookings
  for select to authenticated using (employer_id = auth.uid() or worker_id = auth.uid());
-- No direct INSERT/UPDATE/DELETE policies: booking state changes go through
-- narrowly scoped SECURITY DEFINER functions below.

create or replace function public.accept_application_and_create_booking(p_application_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_app public.applications;
  v_job public.jobs;
  v_booking public.bookings;
begin
  select * into v_app from public.applications where id = p_application_id for update;
  if not found then raise exception 'Application not found'; end if;
  select * into v_job from public.jobs where id = v_app.job_id for update;
  if not found or v_job.employer_id <> auth.uid() then
    raise exception 'Only the job owner can accept this application';
  end if;
  if v_job.status <> 'open' or v_app.status <> 'pending' then
    raise exception 'This application is no longer available';
  end if;
  if not exists (select 1 from public.profiles p where p.id = v_app.worker_id and p.adult_eligible = true) then
    raise exception 'Worker eligibility must be reviewed before booking';
  end if;

  update public.applications set status = 'accepted' where id = v_app.id;
  update public.jobs set status = 'filled', updated_at = now() where id = v_job.id;

  insert into public.bookings(job_id, application_id, employer_id, worker_id, agreed_pay)
  values (v_job.id, v_app.id, v_job.employer_id, v_app.worker_id, v_job.pay_amount)
  returning * into v_booking;

  return v_booking;
end;
$$;

create or replace function public.worker_start_booking(p_booking_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_booking public.bookings;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found or v_booking.worker_id <> auth.uid() then
    raise exception 'Only the assigned worker can start this booking';
  end if;
  if v_booking.status <> 'confirmed' then
    raise exception 'Booking is not ready to start';
  end if;
  update public.bookings set status = 'in_progress', started_at = now(), updated_at = now()
    where id = p_booking_id returning * into v_booking;
  return v_booking;
end;
$$;

create or replace function public.worker_mark_work_finished(p_booking_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_booking public.bookings;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found or v_booking.worker_id <> auth.uid() then
    raise exception 'Only the assigned worker can mark work finished';
  end if;
  if v_booking.status <> 'in_progress' then
    raise exception 'Booking is not in progress';
  end if;
  update public.bookings set status = 'awaiting_employer_confirmation', updated_at = now()
    where id = p_booking_id returning * into v_booking;
  return v_booking;
end;
$$;

create or replace function public.employer_confirm_booking_complete(p_booking_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_booking public.bookings;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found or v_booking.employer_id <> auth.uid() then
    raise exception 'Only the hiring employer can confirm completion';
  end if;
  if v_booking.status <> 'awaiting_employer_confirmation' then
    raise exception 'Work is not awaiting completion confirmation';
  end if;
  update public.bookings set status = 'completed', completed_at = now(), updated_at = now()
    where id = p_booking_id returning * into v_booking;
  return v_booking;
end;
$$;

revoke all on function public.accept_application_and_create_booking(uuid) from public;
revoke all on function public.worker_start_booking(uuid) from public;
revoke all on function public.worker_mark_work_finished(uuid) from public;
revoke all on function public.employer_confirm_booking_complete(uuid) from public;
grant execute on function public.accept_application_and_create_booking(uuid) to authenticated;
grant execute on function public.worker_start_booking(uuid) to authenticated;
grant execute on function public.worker_mark_work_finished(uuid) to authenticated;
grant execute on function public.employer_confirm_booking_complete(uuid) to authenticated;

-- Booking rows can only be read by the two named participants. No money is
-- transferred or held by these functions; payment handling remains separate.
