-- Pet grooming rebook reminders (app/lib/rebookReminders.ts).
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> Run.
-- Safe to run again.

create table if not exists public.booking_rebook_reminders (
  event_uid       text primary key,
  site_id         text not null,
  customer_email  text not null,
  customer_name   text,
  pet_name        text,
  service         text not null default '',
  appointment_at  timestamptz not null,
  send_at         timestamptz not null,
  due_at          timestamptz not null,
  resend_id       text,
  quota_counted   boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Daily cron: reminders not yet handed to Resend.
create index if not exists booking_rebook_reminders_pending_idx
  on public.booking_rebook_reminders (send_at)
  where resend_id is null;

-- Cancelling older reminders when the same owner books again.
create index if not exists booking_rebook_reminders_customer_idx
  on public.booking_rebook_reminders (site_id, customer_email);

-- Only the server (service role key) reads or writes this table.
alter table public.booking_rebook_reminders enable row level security;
