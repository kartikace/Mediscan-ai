-- ============================================================
-- family_members RLS FIX — Copy karo, SQL Editor mein paste karo, Run dabao
-- ============================================================

ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can insert own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can update own family members" ON public.family_members;
DROP POLICY IF EXISTS "Users can delete own family members" ON public.family_members;
DROP POLICY IF EXISTS "family_select" ON public.family_members;
DROP POLICY IF EXISTS "family_insert" ON public.family_members;
DROP POLICY IF EXISTS "family_update" ON public.family_members;
DROP POLICY IF EXISTS "family_delete" ON public.family_members;

CREATE POLICY "family_select" ON public.family_members FOR SELECT USING (auth.uid()::text = user_id::text);
CREATE POLICY "family_insert" ON public.family_members FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);
CREATE POLICY "family_update" ON public.family_members FOR UPDATE USING (auth.uid()::text = user_id::text);
CREATE POLICY "family_delete" ON public.family_members FOR DELETE USING (auth.uid()::text = user_id::text);

REVOKE ALL ON public.family_members FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_members TO authenticated;

-- ============================================================
-- nutrition_logs RLS FIX
-- ============================================================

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

-- ============================================================
-- VERIFY — Yeh result aana chahiye: rowsecurity = true
-- ============================================================

SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('family_members', 'nutrition_logs');
