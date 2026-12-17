-- Finwise database schema (PostgreSQL). Run once on your DATABASE_URL, e.g.:
--   psql "$DATABASE_URL" -f db/schema.sql
-- Safe to re-run (IF NOT EXISTS everywhere).
--
-- IMPORTANT: ai_quota and applovin_reward_events are used by raw SQL in
-- lib/server.ts and app/api/[...route]/route.ts but are NOT declared in the
-- drizzle schema. Without them every AI request fails with
-- "Quota service unavailable" (HTTP 503).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS ai_quota (
  user_id               text PRIMARY KEY,
  user_tokens           integer NOT NULL DEFAULT 5000,   -- INITIAL_QUOTA in lib/shared.ts
  total_questions_asked integer NOT NULL DEFAULT 0,
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS applovin_reward_events (
  event_id   text PRIMARY KEY,                           -- idempotency key for the S2S callback
  user_id    text NOT NULL,
  tokens     integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transactions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          text NOT NULL,
  type             text NOT NULL,
  amount           numeric(12,2) NOT NULL,
  category         text NOT NULL,
  transaction_date date NOT NULL,
  recurring        boolean NOT NULL DEFAULT false,
  notes            text,
  currency         text NOT NULL DEFAULT 'USD',
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS transactions_user_date_idx ON transactions (user_id, transaction_date);

CREATE TABLE IF NOT EXISTS budgets (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       text NOT NULL,
  category      text NOT NULL,
  monthly_limit numeric(12,2) NOT NULL,
  currency      text NOT NULL DEFAULT 'USD',
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT budgets_user_category_unique UNIQUE (user_id, category)
);

CREATE TABLE IF NOT EXISTS ai_advice (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     text NOT NULL,
  personality text NOT NULL,
  prompt_type text NOT NULL,
  content     text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notification_subscriptions (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    text NOT NULL,
  endpoint   text NOT NULL,
  p256dh     text NOT NULL,
  auth       text NOT NULL,
  platform   text NOT NULL DEFAULT 'web',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT notification_subscriptions_user_endpoint_unique UNIQUE (user_id, endpoint)
);

CREATE TABLE IF NOT EXISTS notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    text NOT NULL,
  kind       text NOT NULL,
  title      text NOT NULL,
  body       text NOT NULL,
  read_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user_created_idx ON notifications (user_id, created_at);
