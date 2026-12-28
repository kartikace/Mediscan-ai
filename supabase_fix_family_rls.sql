-- ============================================================
-- MediScan AI — Security Fixes SQL
-- Run this in Supabase > SQL Editor
-- Fixes: #2 IDOR on family_members + #8 RLS using auth.uid()
-- ============================================================

-- ── Fix #2/#8: family_members RLS using auth.uid() UUID ──────────────────
-- The table was using email as user_id (string). New backend now sends UUID.
-- Enable RLS and create policies using auth.uid() for defense-in-depth.

ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

-- Drop any old policies first
DROP POLICY IF EXISTS "Users can view own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can insert own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can update own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can delete own family members" ON public.family_members;

-- Create new UUID-based RLS policies
-- NOTE: user_id column must be UUID type for this to work with auth.uid()
-- If user_id is TEXT, first run: ALTER TABLE family_members ALTER COLUMN user_id TYPE UUID USING user_id::UUID;

CREATE POLICY "Users can view own family members"
    ON public.family_members FOR SELECT
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert own family members"
    ON public.family_members FOR INSERT
    WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update own family members"
    ON public.family_members FOR UPDATE
    USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete own family members"
    ON public.family_members FOR DELETE
    USING (auth.uid()::text = user_id::text);

-- ── Fix: Restrict anon key from reading family_members ───────────────────
-- Revoke anon role SELECT access (RLS above already blocks, this is extra hardening)
REVOKE SELECT ON public.family_members FROM anon;
REVOKE INSERT ON public.family_members FROM anon;
REVOKE UPDATE ON public.family_members FROM anon;
REVOKE DELETE ON public.family_members FROM anon;

-- ── Verify: Check RLS is enabled ─────────────────────────────────────────
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('family_members', 'user_consents', 'nutrition_logs');

-- ============================================================
-- RESULT: family_members is now:
-- 1. Protected by RLS (anon key cannot read any rows)
-- 2. User-scoped (each user only sees their own data)
-- 3. UUID-matched (not email-based, prevents enumeration)
-- ============================================================
