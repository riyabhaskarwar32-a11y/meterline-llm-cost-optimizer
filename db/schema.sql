-- Schema for BurnCut (Meterline LLM Cost Optimizer)
-- Compatible with Neon, Supabase, Netlify DB, or standard PostgreSQL 15+

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  input_json JSONB NOT NULL,
  result_json JSONB NOT NULL,
  current_monthly_usd NUMERIC(12, 2) NOT NULL,
  optimized_monthly_usd NUMERIC(12, 2) NOT NULL,
  annual_savings_usd NUMERIC(12, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  report_id TEXT REFERENCES reports(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  company_name TEXT,
  role TEXT,
  monthly_spend_band TEXT,
  wants_price_alerts BOOLEAN NOT NULL DEFAULT FALSE,
  wants_meterline_call BOOLEAN NOT NULL DEFAULT FALSE,
  email_sent BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_reset_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_llm_spend (
  spend_date DATE PRIMARY KEY,
  usd_spent NUMERIC(10, 6) NOT NULL DEFAULT 0,
  request_count INTEGER NOT NULL DEFAULT 0
);
