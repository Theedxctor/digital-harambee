-- ============================================================
-- Phase 5: M-Pesa Daraja Integration
-- Run this in Supabase SQL Editor to track STK Push requests
-- ============================================================

CREATE TABLE IF NOT EXISTS pending_stk (
  checkout_request_id TEXT PRIMARY KEY,
  merchant_request_id TEXT NOT NULL,
  phone               TEXT NOT NULL,
  amount              NUMERIC(12, 2) NOT NULL,
  campaign_id         UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  status              TEXT NOT NULL DEFAULT 'pending', -- pending, completed, failed
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Anyone can read (so frontend can poll status if needed)
ALTER TABLE pending_stk ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read pending_stk" ON pending_stk FOR SELECT USING (true);
