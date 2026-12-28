-- ============================================================
-- MediScan AI — DPDP Act 2023 Consent Table Setup
-- Run this in Supabase > SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS public.user_consents (
    id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    consent_type    TEXT NOT NULL,
    granted         BOOLEAN NOT NULL DEFAULT true,
    consent_version TEXT NOT NULL DEFAULT 'v1.0',
    ip_address      TEXT,
    user_agent      TEXT,
    granted_at      TIMESTAMPTZ DEFAULT now(),
    withdrawn_at    TIMESTAMPTZ DEFAULT NULL,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Index for fast lookups by user + type
CREATE INDEX IF NOT EXISTS idx_user_consents_user_id ON public.user_consents(user_id);
CREATE INDEX IF NOT EXISTS idx_user_consents_type    ON public.user_consents(consent_type);

-- Row Level Security: users can only see their own consents
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own consents"
    ON public.user_consents FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own consents"
    ON public.user_consents FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own consents"
    ON public.user_consents FOR UPDATE
    USING (auth.uid() = user_id);

-- ============================================================
-- NOTE: Service role key (used by backend) bypasses RLS — this
-- is intentional and correct for server-side operations.
-- ============================================================
