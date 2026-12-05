-- =============================================================================
-- HomeVibes Pre-Launch Database Security Hardening (Supabase / PostgreSQL)
-- Run in Supabase SQL Editor -> https://supabase.com/dashboard -> SQL Editor
-- Covers Checklist Items: #4 RLS, #6 Auth, #7 Record Isolation, #8 Field Lock,
-- #14 Server-Side Validation, #17 Least-Privilege Reads
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. contact_leads — Write-only for public visitors; ZERO client SELECT/UPDATE/DELETE
--    (Fixes critical leak where `TO authenticated USING (true)` let any signed-in
--     user read all customer leads!)
-- -----------------------------------------------------------------------------
ALTER TABLE public.contact_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_leads FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert on contact_leads" ON public.contact_leads;
DROP POLICY IF EXISTS "Allow authenticated select on contact_leads" ON public.contact_leads;
DROP POLICY IF EXISTS "Allow public all insert contact_leads" ON public.contact_leads;
DROP POLICY IF EXISTS "Allow public all select contact_leads" ON public.contact_leads;
DROP POLICY IF EXISTS "Enable public insert for leads" ON public.contact_leads;
DROP POLICY IF EXISTS "Enable select for authenticated users only" ON public.contact_leads;
DROP POLICY IF EXISTS "hv_leads_insert_validated" ON public.contact_leads;

-- Revoke broad table privileges from anon/authenticated; allow ONLY validated INSERT
REVOKE ALL ON public.contact_leads FROM anon, authenticated;
GRANT INSERT (full_name, company, email, interest, timeline, source, neighborhood, created_at)
  ON public.contact_leads TO anon, authenticated;

-- Allow validated lead inserts only (blocks empty emails, oversized spam, forged sources)
CREATE POLICY "hv_leads_insert_validated"
ON public.contact_leads
FOR INSERT
TO anon, authenticated
WITH CHECK (
  email IS NOT NULL
  AND length(email) <= 254
  AND email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'
  AND (full_name IS NULL OR length(full_name) <= 120)
  AND (company IS NULL OR length(company) <= 120)
  AND (neighborhood IS NULL OR length(neighborhood) <= 120)
  AND source IN ('b2b_contact_form', 'premium_unlock', 'user_signup_register', 'custom_report_request')
);

-- NOTE: No SELECT / UPDATE / DELETE policies are granted to anon or authenticated.
-- Only Supabase Dashboard / service_role (server-side) can read lead PII.

-- -----------------------------------------------------------------------------
-- 2. user_events — Write-only analytics; ZERO client SELECT/UPDATE/DELETE
-- -----------------------------------------------------------------------------
ALTER TABLE public.user_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_events FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert on user_events" ON public.user_events;
DROP POLICY IF EXISTS "Allow authenticated select on user_events" ON public.user_events;
DROP POLICY IF EXISTS "Allow public all insert user_events" ON public.user_events;
DROP POLICY IF EXISTS "Allow public all select user_events" ON public.user_events;
DROP POLICY IF EXISTS "Enable public insert for events" ON public.user_events;
DROP POLICY IF EXISTS "Enable select for authenticated users only" ON public.user_events;
DROP POLICY IF EXISTS "hv_events_insert_only" ON public.user_events;

REVOKE ALL ON public.user_events FROM anon, authenticated;
GRANT INSERT ON public.user_events TO anon, authenticated;

CREATE POLICY "hv_events_insert_only"
ON public.user_events
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 3. user_preferences — Strict per-user isolation (auth.uid() = id)
-- -----------------------------------------------------------------------------
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "hv_prefs_select_own" ON public.user_preferences;
DROP POLICY IF EXISTS "hv_prefs_insert_own" ON public.user_preferences;
DROP POLICY IF EXISTS "hv_prefs_update_own" ON public.user_preferences;
DROP POLICY IF EXISTS "hv_prefs_delete_own" ON public.user_preferences;

REVOKE ALL ON public.user_preferences FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_preferences TO authenticated;

CREATE POLICY "hv_prefs_select_own"
ON public.user_preferences
FOR SELECT
TO authenticated
USING (auth.uid() = id);

CREATE POLICY "hv_prefs_insert_own"
ON public.user_preferences
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "hv_prefs_update_own"
ON public.user_preferences
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "hv_prefs_delete_own"
ON public.user_preferences
FOR DELETE
TO authenticated
USING (auth.uid() = id);
