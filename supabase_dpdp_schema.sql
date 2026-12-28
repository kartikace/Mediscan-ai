-- ============================================================
-- DPDP Act 2023 Compliance Schema for MediScan AI
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLE 1: user_consents
-- DPDP Section 6: Consent must be recorded with full audit trail
-- ============================================================
CREATE TABLE IF NOT EXISTS public.user_consents (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    consent_type    TEXT NOT NULL CHECK (consent_type IN (
                        'symptom_processing',
                        'report_storage',
                        'ai_training',
                        'marketing',
                        'third_party_share',
                        'telemedicine_share'
                    )),
    granted         BOOLEAN NOT NULL DEFAULT true,
    granted_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    withdrawn_at    TIMESTAMPTZ,
    consent_version TEXT NOT NULL DEFAULT 'v1.0',
    ip_address      TEXT,
    user_agent      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Computed active check: granted=true AND withdrawn_at IS NULL
CREATE INDEX IF NOT EXISTS idx_user_consents_user_active
    ON public.user_consents(user_id, consent_type)
    WHERE granted = true AND withdrawn_at IS NULL;

-- RLS for user_consents
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own consents"
    ON public.user_consents FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users insert own consents"
    ON public.user_consents FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own consents"
    ON public.user_consents FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Admins read all consents"
    ON public.user_consents FOR SELECT
    USING (auth.jwt() ->> 'role' = 'admin');

-- ============================================================
-- TABLE 2: privacy_notices
-- DPDP Section 5: Privacy notice must be available publicly
-- ============================================================
CREATE TABLE IF NOT EXISTS public.privacy_notices (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    version         TEXT NOT NULL,
    language        TEXT NOT NULL DEFAULT 'en',
    content         TEXT NOT NULL,
    effective_date  DATE NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(version, language)
);

ALTER TABLE public.privacy_notices ENABLE ROW LEVEL SECURITY;

-- Public read — anyone can read privacy notices
CREATE POLICY "Public read privacy notices"
    ON public.privacy_notices FOR SELECT
    USING (true);

CREATE POLICY "Admins manage privacy notices"
    ON public.privacy_notices FOR ALL
    USING (auth.jwt() ->> 'role' = 'admin');

-- ============================================================
-- TABLE 3: data_deletion_requests
-- DPDP Section 12: Right to erasure
-- ============================================================
CREATE TABLE IF NOT EXISTS public.data_deletion_requests (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    requested_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status          TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'processing', 'completed', 'rejected')),
    completed_at    TIMESTAMPTZ,
    deletion_scope  TEXT[] NOT NULL DEFAULT ARRAY['all']
);

CREATE INDEX IF NOT EXISTS idx_deletion_requests_user
    ON public.data_deletion_requests(user_id, status);

ALTER TABLE public.data_deletion_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own deletion requests"
    ON public.data_deletion_requests FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users insert own deletion requests"
    ON public.data_deletion_requests FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins manage deletion requests"
    ON public.data_deletion_requests FOR ALL
    USING (auth.jwt() ->> 'role' = 'admin');

-- ============================================================
-- TABLE 4: data_breach_log
-- DPDP Section 8: Data breaches must be reported to DPB
-- ADMIN ONLY
-- ============================================================
CREATE TABLE IF NOT EXISTS public.data_breach_log (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    detected_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    description         TEXT NOT NULL,
    affected_users      INTEGER NOT NULL DEFAULT 0,
    reported_to_board   BOOLEAN NOT NULL DEFAULT false,
    reported_at         TIMESTAMPTZ,
    severity            TEXT NOT NULL DEFAULT 'medium'
                            CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.data_breach_log ENABLE ROW LEVEL SECURITY;

-- ADMIN ONLY — no user access at all
CREATE POLICY "Admins only breach log"
    ON public.data_breach_log FOR ALL
    USING (auth.jwt() ->> 'role' = 'admin');

-- ============================================================
-- TABLE 5: grievance_tickets
-- DPDP Section 13: Grievance redressal within 30 days
-- ============================================================
CREATE TABLE IF NOT EXISTS public.grievance_tickets (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id                 UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    subject                 TEXT NOT NULL,
    description             TEXT NOT NULL,
    status                  TEXT NOT NULL DEFAULT 'open'
                                CHECK (status IN ('open', 'in_review', 'resolved', 'closed')),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at             TIMESTAMPTZ,
    grievance_officer_notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_grievance_user
    ON public.grievance_tickets(user_id, status);

ALTER TABLE public.grievance_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own tickets"
    ON public.grievance_tickets FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users insert own tickets"
    ON public.grievance_tickets FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins manage all tickets"
    ON public.grievance_tickets FOR ALL
    USING (auth.jwt() ->> 'role' = 'admin');

-- ============================================================
-- TABLE 6: audit_logs
-- DPDP Act: Immutable audit trail — INSERT only, 2yr retention
-- ============================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action      TEXT NOT NULL,
    endpoint    TEXT,
    ip_address  TEXT,
    user_agent  TEXT,
    success     BOOLEAN NOT NULL DEFAULT true,
    status_code INTEGER,
    duration_ms INTEGER,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for 2-year retention queries and user lookups
CREATE INDEX IF NOT EXISTS idx_audit_logs_created
    ON public.audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user
    ON public.audit_logs(user_id, created_at);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- INSERT only for service role (backend uses service key)
-- Users cannot read/write audit logs — admin only
CREATE POLICY "Admins read audit logs"
    ON public.audit_logs FOR SELECT
    USING (auth.jwt() ->> 'role' = 'admin');

-- Backend service role inserts (via service_role key, bypasses RLS)
-- No UPDATE or DELETE policies — immutable by design

-- ============================================================
-- Seed privacy_notices with v1.0 English notice
-- ============================================================
INSERT INTO public.privacy_notices (version, language, content, effective_date)
VALUES (
    'v1.0',
    'en',
    'MediScan AI Privacy Notice v1.0 — Effective 2024-01-01. We collect symptoms, medical reports, and profile data solely to provide health analysis services. Your data is never sold. You may access, correct, or delete your data at any time. Grievance Officer: MediScan AI Team — Mediscanai1107@gmail.com. Response within 30 days.',
    '2024-01-01'
) ON CONFLICT (version, language) DO NOTHING;

INSERT INTO public.privacy_notices (version, language, content, effective_date)
VALUES (
    'v1.0',
    'hi',
    'MediScan AI गोपनीयता नोटिस v1.0 — प्रभावी 2024-01-01। हम केवल स्वास्थ्य विश्लेषण सेवाएं प्रदान करने के लिए लक्षण, मेडिकल रिपोर्ट और प्रोफ़ाइल डेटा एकत्र करते हैं। आपका डेटा कभी नहीं बेचा जाता। शिकायत अधिकारी: MediScan AI Team — Mediscanai1107@gmail.com। 30 दिनों के भीतर जवाब।',
    '2024-01-01'
) ON CONFLICT (version, language) DO NOTHING;
