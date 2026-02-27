-- ============================================================
-- Digital Harambee — Supabase Database Setup
-- Run this entire script in your Supabase SQL Editor
-- Dashboard → SQL Editor → New query → Paste → Run
-- ============================================================

-- ── 1. Campaigns ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaigns (
  id            UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
  title         TEXT            NOT NULL,
  description   TEXT,
  target_amount NUMERIC(12, 2)  NOT NULL,
  current_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  category      TEXT,
  status        TEXT            NOT NULL DEFAULT 'active'
                                CHECK (status IN ('active', 'closed')),
  created_at    TIMESTAMPTZ     NOT NULL DEFAULT now()
);

-- ── 2. Contributions ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contributions (
  id               UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id      UUID            NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  amount           NUMERIC(12, 2)  NOT NULL,
  contributor_name TEXT,
  phone            TEXT,
  mpesa_code       TEXT            NOT NULL UNIQUE,
  sms_type         TEXT            CHECK (sms_type IN ('received', 'buygoods', 'paybill')),
  is_verified      BOOLEAN         NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ     NOT NULL DEFAULT now()
);

-- ── 3. Expenditures ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS expenditures (
  id           UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id  UUID            NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  amount       NUMERIC(12, 2)  NOT NULL,
  description  TEXT,
  receipt_url  TEXT,
  created_at   TIMESTAMPTZ     NOT NULL DEFAULT now()
);

-- ── Indexes for performance ───────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_contributions_campaign  ON contributions(campaign_id);
CREATE INDEX IF NOT EXISTS idx_contributions_mpesa     ON contributions(mpesa_code);
CREATE INDEX IF NOT EXISTS idx_expenditures_campaign   ON expenditures(campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status        ON campaigns(status);

-- ── Row Level Security (RLS) — public read, no anon write ─────
ALTER TABLE campaigns     ENABLE ROW LEVEL SECURITY;
ALTER TABLE contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenditures  ENABLE ROW LEVEL SECURITY;

-- Anyone can read campaigns and their data (public transparency)
CREATE POLICY "Public read campaigns"
  ON campaigns FOR SELECT USING (true);

CREATE POLICY "Public read contributions"
  ON contributions FOR SELECT USING (true);

CREATE POLICY "Public read expenditures"
  ON expenditures FOR SELECT USING (true);

-- ── Seed: example campaign (optional — delete if not needed) ──
-- INSERT INTO campaigns (title, description, target_amount, category)
-- VALUES (
--   'Help Wanjiku''s Medical Bill',
--   'Raising funds for Wanjiku''s kidney surgery at Kenyatta National Hospital.',
--   150000.00,
--   'medical'
-- );
