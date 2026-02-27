-- ============================================================
-- Phase 8: Multi-user Auth & Private Campaigns
-- Run this in Supabase SQL Editor
-- ============================================================

-- 1. Add new columns to campaigns table
ALTER TABLE campaigns 
ADD COLUMN IF NOT EXISTS creator_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT false;

-- 2. By default, let's assign existing campaigns to a specific user if needed, 
-- or leave them NULL (they will be effectively "orphaned" public campaigns, which is fine for demo).

-- 3. Update RLS on Campaigns
-- First, drop existing policies on campaigns to start fresh
DROP POLICY IF EXISTS "Enable read access for all users" ON campaigns;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON campaigns;
DROP POLICY IF EXISTS "Public read campaigns" ON campaigns;
DROP POLICY IF EXISTS "Service role write campaigns" ON campaigns;
DROP POLICY IF EXISTS "Anon write campaigns" ON campaigns;

ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

-- Policy: Public can read non-private campaigns
CREATE POLICY "Public read public campaigns" 
ON campaigns FOR SELECT 
USING (is_private = false);

-- Policy: Anyone can read a campaign if they have the exact ID (enables sharing private links)
-- In Supabase, SELECT policies are combined with OR. 
-- Since `id` is the primary key, requesting by ID is the only way to get a specific row.
-- We can just allow all reads, because the frontend list endpoint will only fetch `is_private = false` or `creator_id = me`.
-- Wait, if we allow all reads, then someone could theoretically scrape all IDs.
-- Let's make it so you can only read if it's public, or if you are the creator.
-- For shared links (unauthenticated viewing of a private campaign), we'll let the FastAPI backend handle escaping RLS using the service_role key to fetch a specific campaign by ID.
-- So RLS for SELECT directly via anon key:
CREATE POLICY "Users can read their own private campaigns"
ON campaigns FOR SELECT
USING (auth.uid() = creator_id);

-- Policy: Only authenticated users can insert, and creator_id must be their own ID
CREATE POLICY "Users can insert their own campaigns" 
ON campaigns FOR INSERT 
WITH CHECK (auth.uid() = creator_id);

-- Policy: Only creator can update
CREATE POLICY "Users can update their own campaigns" 
ON campaigns FOR UPDATE 
USING (auth.uid() = creator_id);


-- 4. Update RLS on Contributions & Expenditures
-- Since the backend uses the service_role key for writes, it bypasses RLS.
-- However, we will enforce the authorization checks in the FastAPI application code!
-- So we don't strictly need complex RLS on these if the backend is the only one writing.
-- We can just ensure they are readable publicly.

DROP POLICY IF EXISTS "Enable read access for all users" ON contributions;
DROP POLICY IF EXISTS "Public read contributions" ON contributions;
ALTER TABLE contributions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read contributions" ON contributions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Enable read access for all users" ON expenditures;
DROP POLICY IF EXISTS "Public read expenditures" ON expenditures;
ALTER TABLE expenditures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read expenditures" ON expenditures FOR SELECT USING (true);
