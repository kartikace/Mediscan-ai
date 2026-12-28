-- =========================================================================
-- MEDISCAN AI SUPABASE SECURITY MIGRATION
-- Copy and paste this script into the Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- =========================================================================

-- 1. Enable Row Level Security (RLS) on all tables
ALTER TABLE otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE nutrition_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;

-- 2. Clean up any existing policies
DROP POLICY IF EXISTS "Allow authenticated users access to their own records" ON family_members;
DROP POLICY IF EXISTS "Allow authenticated users access to their own logs" ON nutrition_logs;
DROP POLICY IF EXISTS "Allow authenticated users access to their own reminders" ON reminders;

-- 3. Create Policy for family_members (restrict to owning email)
CREATE POLICY "Allow authenticated users access to their own records" 
ON family_members
FOR ALL
TO authenticated
USING (auth.jwt() ->> 'email' = user_id)
WITH CHECK (auth.jwt() ->> 'email' = user_id);

-- 4. Create Policy for nutrition_logs (restrict to owning email)
CREATE POLICY "Allow authenticated users access to their own logs" 
ON nutrition_logs
FOR ALL
TO authenticated
USING (auth.jwt() ->> 'email' = user_id)
WITH CHECK (auth.jwt() ->> 'email' = user_id);

-- 5. Create Policy for reminders (restrict to owning email)
CREATE POLICY "Allow authenticated users access to their own reminders" 
ON reminders
FOR ALL
TO authenticated
USING (auth.jwt() ->> 'email' = user_id)
WITH CHECK (auth.jwt() ->> 'email' = user_id);

-- Note:
-- The 'otps' table intentionally has NO policies created. 
-- Since RLS is enabled, all requests using the public Anon Key (even if authenticated) 
-- will be blocked. Only requests using the 'service_role' key (the backend) 
-- will have access.
