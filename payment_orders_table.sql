-- =========================================================================
-- MEDISCAN AI — PAYMENT ORDERS TABLE
-- Date: 2026-06-15
-- Purpose: Persist payment orders server-side for verification integrity
-- 
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New Query)
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.payment_orders (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         TEXT NOT NULL,          -- email (matches app convention)
    order_id        TEXT NOT NULL UNIQUE,    -- Razorpay order_id
    plan            TEXT NOT NULL,
    amount          INTEGER NOT NULL,        -- amount in paise
    currency        TEXT NOT NULL DEFAULT 'INR',
    status          TEXT NOT NULL DEFAULT 'created'
                        CHECK (status IN ('created', 'paid', 'failed', 'refunded')),
    razorpay_payment_id TEXT,               -- filled after verification
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_orders_user
    ON public.payment_orders(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payment_orders_order_id
    ON public.payment_orders(order_id);

-- Enable + FORCE RLS
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_orders FORCE ROW LEVEL SECURITY;

-- Revoke anon access
REVOKE ALL ON public.payment_orders FROM anon;

-- Users can only read their own orders
GRANT SELECT ON public.payment_orders TO authenticated;

CREATE POLICY "payment_orders_select"
    ON public.payment_orders FOR SELECT
    TO authenticated
    USING (auth.jwt() ->> 'email' = user_id);

-- Insert and update are done via service_role key (backend only)
-- No INSERT/UPDATE/DELETE policies for authenticated = blocked
-- Service role bypasses RLS by design
