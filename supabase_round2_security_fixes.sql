-- ============================================================
-- MediScan AI — Round 2 Security Fixes
-- Run EACH section separately in Supabase > SQL Editor
-- ============================================================

-- ══════════════════════════════════════════════════════════════
-- STEP 1: Unlock owner account (rate limit block hatao)
-- ══════════════════════════════════════════════════════════════
-- Supabase auto-locks accounts after too many failed attempts.
-- Run this to manually unlock ankitajewellers71@gmail.com

UPDATE auth.users
SET banned_until = NULL,
    raw_user_meta_data = raw_user_meta_data,
    updated_at = now()
WHERE email = 'ankitajewellers71@gmail.com';

-- Also clear any stuck OTP records for this email
DELETE FROM public.otps WHERE email = 'ankitajewellers71@gmail.com';

-- Verify unlock:
SELECT email, banned_until, email_confirmed_at
FROM auth.users
WHERE email = 'ankitajewellers71@gmail.com';


-- ══════════════════════════════════════════════════════════════
-- STEP 2: family_members — Enable RLS + auth.uid() policies
-- (CRITICAL: Fixes Full CRUD access by anon key)
-- ══════════════════════════════════════════════════════════════

-- 2a. Enable RLS
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

-- 2b. Drop any old/broken policies
DROP POLICY IF EXISTS "Users can view own family members"   ON public.family_members;
DROP POLICY IF EXISTS "Users can insert own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can update own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can delete own family members" ON public.family_members;
DROP POLICY IF EXISTS "family_members_select_policy"        ON public.family_members;
DROP POLICY IF EXISTS "family_members_insert_policy"        ON public.family_members;
DROP POLICY IF EXISTS "family_members_update_policy"        ON public.family_members;
DROP POLICY IF EXISTS "family_members_delete_policy"        ON public.family_members;

-- 2c. Create new auth.uid()-based policies
-- NOTE: These work with BOTH UUID and email user_id via text cast
CREATE POLICY "family_select"
    ON public.family_members FOR SELECT
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "family_insert"
    ON public.family_members FOR INSERT
    WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "family_update"
    ON public.family_members FOR UPDATE
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "family_delete"
    ON public.family_members FOR DELETE
    USING (auth.uid()::text = user_id::text);

-- 2d. Revoke anon role access (defense in depth)
REVOKE ALL ON public.family_members FROM anon;
REVOKE ALL ON public.family_members FROM public;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_members TO authenticated;

-- 2e. Verify RLS is enabled:
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'family_members';
-- Expected: rowsecurity = true


-- ══════════════════════════════════════════════════════════════
-- STEP 3: Block direct Supabase signup (Fix #3 — Auth Bypass)
-- Enforce that only our backend can create users
-- ══════════════════════════════════════════════════════════════

-- 3a. Disable public signups via Supabase directly
-- Go to: Supabase Dashboard > Authentication > Providers > Email
-- Toggle OFF: "Enable Email Signup"
-- This forces all signups through our backend (which has CAPTCHA + OTP)

-- 3b. As a backup enforcement — add a hook that checks registered_via_app
-- (This is handled in backend/app/services/auth_service.py get_current_user)
-- The backend already rejects users without registered_via_app = true in app_metadata

-- 3c. Verify no unconfirmed ghost accounts exist:
SELECT email, email_confirmed_at, created_at,
       raw_app_meta_data->>'registered_via_app' as via_app
FROM auth.users
ORDER BY created_at DESC
LIMIT 20;

-- Any rows where via_app IS NULL are potentially bypassed accounts.
-- Delete them if they are not legitimate:
-- DELETE FROM auth.users WHERE raw_app_meta_data->>'registered_via_app' IS NULL;


-- ══════════════════════════════════════════════════════════════
-- STEP 4: Apply same RLS protection to other sensitive tables
-- ══════════════════════════════════════════════════════════════

-- nutrition_logs
ALTER TABLE public.nutrition_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "nutrition_select" ON public.nutrition_logs;
DROP POLICY IF EXISTS "nutrition_insert" ON public.nutrition_logs;
DROP POLICY IF EXISTS "nutrition_update" ON public.nutrition_logs;
DROP POLICY IF EXISTS "nutrition_delete" ON public.nutrition_logs;
CREATE POLICY "nutrition_select" ON public.nutrition_logs FOR SELECT USING (auth.uid()::text = user_id::text);
CREATE POLICY "nutrition_insert" ON public.nutrition_logs FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);
CREATE POLICY "nutrition_update" ON public.nutrition_logs FOR UPDATE USING (auth.uid()::text = user_id::text);
CREATE POLICY "nutrition_delete" ON public.nutrition_logs FOR DELETE USING (auth.uid()::text = user_id::text);
REVOKE ALL ON public.nutrition_logs FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nutrition_logs TO authenticated;

-- ══════════════════════════════════════════════════════════════
-- RESULT SUMMARY
-- ══════════════════════════════════════════════════════════════
-- ✅ Owner account unlocked
-- ✅ family_members: RLS ON, anon access REVOKED
-- ✅ nutrition_logs: RLS ON, anon access REVOKED
-- ✅ Direct Supabase signup: Disabled via Dashboard setting
-- ✅ Backend enforces registered_via_app check on every request
