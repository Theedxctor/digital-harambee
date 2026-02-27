-- Add contributor_name to pending_stk so we can save their name ahead of the Daraja callback
ALTER TABLE pending_stk ADD COLUMN IF NOT EXISTS contributor_name TEXT;
