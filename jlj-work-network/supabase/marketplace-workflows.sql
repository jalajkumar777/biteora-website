-- JLJ Work Network workflow tables (mirrors the Floot Postgres migration).
-- This migration creates workflow records only. It does NOT transfer or hold money.
-- Apply only once to the intended JLJ database; all statements are idempotent.

CREATE TABLE IF NOT EXISTS jlj_bookings (
  id BIGSERIAL PRIMARY KEY,
  deal_code TEXT NOT NULL UNIQUE,
  job_id BIGINT NOT NULL REFERENCES jlj_jobs(id),
  application_id BIGINT NOT NULL UNIQUE REFERENCES jlj_applications(id),
  employer_user_id BIGINT NOT NULL,
  worker_user_id BIGINT NOT NULL,
  worker_profile_id BIGINT NOT NULL REFERENCES jlj_worker_profiles(id),
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','in_progress','awaiting_employer_confirmation','completed','cancelled','disputed')),
  agreed_pay NUMERIC(12,2) NOT NULL CHECK (agreed_pay > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at TIMESTAMPTZ,
  worker_finished_at TIMESTAMPTZ,
  employer_confirmed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT NOT NULL DEFAULT '',
  dispute_reason TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS jlj_bookings_employer_status_idx ON jlj_bookings(employer_user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS jlj_bookings_worker_status_idx ON jlj_bookings(worker_user_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS jlj_messages (
  id BIGSERIAL PRIMARY KEY,
  booking_id BIGINT NOT NULL REFERENCES jlj_bookings(id) ON DELETE CASCADE,
  sender_user_id BIGINT NOT NULL,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS jlj_messages_booking_created_idx ON jlj_messages(booking_id, created_at);

CREATE TABLE IF NOT EXISTS jlj_support_tickets (
  id BIGSERIAL PRIMARY KEY,
  ticket_code TEXT NOT NULL UNIQUE,
  user_id BIGINT NOT NULL,
  booking_id BIGINT REFERENCES jlj_bookings(id),
  category TEXT NOT NULL CHECK (category IN ('account','job','booking','payment','safety','fraud','technical','other')),
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 3 AND 120),
  description TEXT NOT NULL CHECK (char_length(description) BETWEEN 10 AND 3000),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','waiting_for_user','resolved','closed')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS jlj_support_user_status_idx ON jlj_support_tickets(user_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS jlj_reviews (
  id BIGSERIAL PRIMARY KEY,
  booking_id BIGINT NOT NULL REFERENCES jlj_bookings(id) ON DELETE CASCADE,
  reviewer_user_id BIGINT NOT NULL,
  reviewee_user_id BIGINT NOT NULL,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '' CHECK (char_length(comment) <= 1000),
  moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending','visible','hidden','appealed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (booking_id, reviewer_user_id),
  CHECK (reviewer_user_id <> reviewee_user_id)
);
CREATE INDEX IF NOT EXISTS jlj_reviews_reviewee_idx ON jlj_reviews(reviewee_user_id, moderation_status, created_at DESC);

CREATE TABLE IF NOT EXISTS jlj_saved_jobs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  job_id BIGINT NOT NULL REFERENCES jlj_jobs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, job_id)
);

CREATE TABLE IF NOT EXISTS jlj_notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  body TEXT NOT NULL CHECK (char_length(body) <= 1000),
  target_path TEXT NOT NULL DEFAULT '/',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS jlj_notifications_user_created_idx ON jlj_notifications(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS jlj_notification_preferences (
  user_id BIGINT PRIMARY KEY,
  push_enabled BOOLEAN NOT NULL DEFAULT false,
  email_enabled BOOLEAN NOT NULL DEFAULT false,
  quiet_start TEXT NOT NULL DEFAULT '22:00',
  quiet_end TEXT NOT NULL DEFAULT '07:00',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Device push subscriptions; each endpoint/token is stored as a JSON object.
CREATE TABLE IF NOT EXISTS jlj_push_subscriptions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  identity TEXT NOT NULL UNIQUE,
  subscription JSONB NOT NULL,
  platform TEXT NOT NULL DEFAULT 'web',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS jlj_push_subscriptions_user_idx ON jlj_push_subscriptions(user_id);

-- Approximate location pins; the app rounds browser coordinates before saving.
ALTER TABLE jlj_jobs ADD COLUMN IF NOT EXISTS location_lat DOUBLE PRECISION;
ALTER TABLE jlj_jobs ADD COLUMN IF NOT EXISTS location_lng DOUBLE PRECISION;
ALTER TABLE jlj_worker_profiles ADD COLUMN IF NOT EXISTS location_lat DOUBLE PRECISION;
ALTER TABLE jlj_worker_profiles ADD COLUMN IF NOT EXISTS location_lng DOUBLE PRECISION;
CREATE INDEX IF NOT EXISTS jlj_jobs_location_idx ON jlj_jobs(location_lat, location_lng) WHERE location_lat IS NOT NULL AND location_lng IS NOT NULL;
