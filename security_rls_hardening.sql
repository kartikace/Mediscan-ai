-- =========================================================================
-- MEDISCAN AI — SECURITY RLS HARDENING MIGRATION
-- Date: 2026-06-15
-- Purpose: Fix missing/weak RLS on user-data tables found in security audit
-- 
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New Query)
-- =========================================================================

-- ─────────────────────────────────────────────────────────────────────────
-- 1. family_members — CRITICAL (PII exposed in audit)
-- ─────────────────────────────────────────────────────────────────────────

-- Enable + FORCE RLS (even table owner / service role respects policies
-- unless using service_role key which bypasses RLS by design)
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members FORCE ROW LEVEL SECURITY;

-- Drop any existing policies to start clean
DROP POLICY IF EXISTS "Allow authenticated users access to their own records" ON public.family_members;
DROP POLICY IF EXISTS "family_members_select" ON public.family_members;
DROP POLICY IF EXISTS "family_members_insert" ON public.family_members;
DROP POLICY IF EXISTS "family_members_update" ON public.family_members;
DROP POLICY IF EXISTS "family_members_delete" ON public.family_members;

-- Revoke all from anon — anon key must have ZERO access
REVOKE ALL ON public.family_members FROM anon;

-- Grant only to authenticated role
GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_members TO authenticated;

-- Owner-only policies: user_id stores email, match against JWT email claim
CREATE POLICY "family_members_select"
    ON public.family_members FOR SELECT
    TO authenticated
    USING (auth.jwt() ->> 'email' = user_id);

CREATE POLICY "family_members_insert"
    ON public.family_members FOR INSERT
    TO authenticated
    WITH CHECK (auth.jwt() ->> 'email' = user_id);

CREATE POLICY "family_members_update"
    ON public.family_members FOR UPDATE
    TO authenticated
    USING (auth.jwt() ->> 'email' = user_id)
    WITH CHECK (auth.jwt() ->> 'email' = user_id);

CREATE POLICY "family_members_delete"
    ON public.family_members FOR DELETE
    TO authenticated
    USING (auth.jwt() ->> 'email' = user_id);


-- ─────────────────────────────────────────────────────────────────────────
-- 2. nutrition_logs — user health data
-- ─────────────────────────────────────────────────────────────────────────

ALTER TABLE public.nutrition_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nutrition_logs FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated users access to their own logs" ON public.nutrition_logs;
DROP POLICY IF EXISTS "nutrition_logs_select" ON public.nutrition_logs;
DROP POLICY IF EXISTS "nutrition_logs_insert" ON public.nutrition_logs;
DROP POLICY IF EXISTS "nutrition_logs_update" ON public.nutrition_logs;
DROP POLICY IF EXISTS "nutrition_logs_delete" ON public.nutrition_logs;

REVOKE ALL ON public.nutrition_logs FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nutrition_logs TO authenticated;

CREATE POLICY "nutrition_logs_select"
    ON public.nutrition_logs FOR SELECT
    TO authenticated
    USING (auth.jwt() ->> 'email' = user_id);

CREATE POLICY "nutrition_logs_insert"
    ON public.nutrition_logs FOR INSERT
    TO authenticated
    WITH CHECK (auth.jwt() ->> 'email' = user_id);

CREATE POLICY "nutrition_logs_update"
    ON public.nutrition_logs FOR UPDATE
    TO authenticated
    USING (auth.jwt() ->> 'email' = user_id)
    WITH CHECK (auth.jwt() ->> 'email' = user_id);

CREATE POLICY "nutrition_logs_delete"
    ON public.nutrition_logs FOR DELETE
    TO authenticated
    USING (auth.jwt() ->> 'email' = user_id);


-- ─────────────────────────────────────────────────────────────────────────
-- 3. reminders — user health data
-- ─────────────────────────────────────────────────────────────────────────

ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated users access to their own reminders" ON public.reminders;
DROP POLICY IF EXISTS "reminders_select" ON public.reminders;
DROP POLICY IF EXISTS "reminders_insert" ON public.reminders;
DROP POLICY IF EXISTS "reminders_update" ON public.reminders;
DROP POLICY IF EXISTS "reminders_delete" ON public.reminders;

REVOKE ALL ON public.reminders FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reminders TO authenticated;

CREATE POLICY "reminders_select"
    ON public.reminders FOR SELECT
    TO authenticated
    USING (auth.jwt() ->> 'email' = user_id);

CREATE POLICY "reminders_insert"
    ON public.reminders FOR INSERT
    TO authenticated
    WITH CHECK (auth.jwt() ->> 'email' = user_id);

CREATE POLICY "reminders_update"
    ON public.reminders FOR UPDATE
    TO authenticated
    USING (auth.jwt() ->> 'email' = user_id)
    WITH CHECK (auth.jwt() ->> 'email' = user_id);

CREATE POLICY "reminders_delete"
    ON public.reminders FOR DELETE
    TO authenticated
    USING (auth.jwt() ->> 'email' = user_id);


-- ─────────────────────────────────────────────────────────────────────────
-- 4. otps — service-role only (no policies = blocked for anon + authenticated)
-- ─────────────────────────────────────────────────────────────────────────

ALTER TABLE public.otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otps FORCE ROW LEVEL SECURITY;

-- Revoke all from anon and authenticated — only service_role key can access
REVOKE ALL ON public.otps FROM anon;
REVOKE ALL ON public.otps FROM authenticated;


-- ─────────────────────────────────────────────────────────────────────────
-- 5. FORCE RLS on DPDP tables (already have RLS enabled + policies)
-- ─────────────────────────────────────────────────────────────────────────

ALTER TABLE public.user_consents FORCE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_notices FORCE ROW LEVEL SECURITY;
ALTER TABLE public.data_deletion_requests FORCE ROW LEVEL SECURITY;
ALTER TABLE public.data_breach_log FORCE ROW LEVEL SECURITY;
ALTER TABLE public.grievance_tickets FORCE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs FORCE ROW LEVEL SECURITY;

-- Revoke anon access from sensitive DPDP tables
REVOKE ALL ON public.user_consents FROM anon;
REVOKE ALL ON public.data_deletion_requests FROM anon;
REVOKE ALL ON public.data_breach_log FROM anon;
REVOKE ALL ON public.grievance_tickets FROM anon;
REVOKE ALL ON public.audit_logs FROM anon;


-- ─────────────────────────────────────────────────────────────────────────
-- 6. AUDIT QUERY — Run this after applying the migration to verify
-- ─────────────────────────────────────────────────────────────────────────
-- Copy and run this query separately to check the results:
--
-- SELECT schemaname, tablename, rowsecurity, forcerowsecurity
-- FROM pg_tables
-- WHERE schemaname = 'public';
--
-- Expected: ALL tables should show rowsecurity=true, forcerowsecurity=true
-- ─────────────────────────────────────────────────────────────────────────
