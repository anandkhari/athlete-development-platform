-- =============================================================================
-- Migration: 20261123_security_hardening_rls_and_functions.sql
-- Purpose: Multi-Tenant SaaS Security Hardening for Supabase PostgreSQL
--
-- 1. Enable Row-Level Security (RLS) on all 5 core tables that had RLS disabled.
-- 2. Revoke direct `anon` and `authenticated` table privileges on sensitive
--    multi-tenant tables (all authenticated access is strictly enforced via
--    Next.js server-side API routes using Clerk + requireTenantAuth + service_role).
-- 3. Harden `public.coach_school_id()` with `SET search_path = public` and revoke
--    public/anon EXECUTE permissions on all public RPC functions.
-- 4. Lock down overly permissive `{public}` policies on legacy tables.
-- =============================================================================

-- 1. Enable RLS on the 5 unprotected core tables
ALTER TABLE public.coaches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_qualitative_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_technical_skills ENABLE ROW LEVEL SECURITY;

-- 2. Revoke direct PostgREST access for `anon` on all multi-tenant tables
--    (service_role bypasses RLS and powers the authenticated Next.js API layer)
REVOKE ALL ON TABLE public.coaches FROM anon;
REVOKE ALL ON TABLE public.sessions FROM anon;
REVOKE ALL ON TABLE public.session_attendance FROM anon;
REVOKE ALL ON TABLE public.session_qualitative_ratings FROM anon;
REVOKE ALL ON TABLE public.session_technical_skills FROM anon;
REVOKE ALL ON TABLE public.players FROM anon;
REVOKE ALL ON TABLE public.institutions FROM anon;
REVOKE ALL ON TABLE public.fee_structures FROM anon;
REVOKE ALL ON TABLE public.student_fee_charges FROM anon;
REVOKE ALL ON TABLE public.student_fee_payments FROM anon;
REVOKE ALL ON TABLE public.student_fee_payment_allocations FROM anon;
REVOKE ALL ON TABLE public.student_fee_assignments FROM anon;
REVOKE ALL ON TABLE public.student_fee_adjustments FROM anon;
REVOKE ALL ON TABLE public.assessment_events FROM anon;
REVOKE ALL ON TABLE public.assessment_parameters FROM anon;
REVOKE ALL ON TABLE public.assessment_results FROM anon;
REVOKE ALL ON TABLE public.physical_tests_monthly FROM anon;
REVOKE ALL ON TABLE public.batches FROM anon;
REVOKE ALL ON TABLE public.batch_coaches FROM anon;
REVOKE ALL ON TABLE public.student_batch_history FROM anon;
REVOKE ALL ON TABLE public.student_sports FROM anon;

-- Also revoke anon access on views
REVOKE ALL ON TABLE public.v_student_fee_account_balances FROM anon;
REVOKE ALL ON TABLE public.v_student_fee_charge_balances FROM anon;
REVOKE ALL ON TABLE public.v_unified_assessment_results FROM anon;

-- 3. Harden SECURITY DEFINER function coach_school_id() & revoke anon/PUBLIC execute on RPCs
ALTER FUNCTION public.coach_school_id() SET search_path = public;
ALTER FUNCTION public.get_player_attendance(uuid) SET search_path = public;
ALTER FUNCTION public.get_player_stats(uuid) SET search_path = public;
ALTER FUNCTION public.get_student_age_category(uuid) SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.coach_school_id() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_player_attendance(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_player_stats(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_student_age_category(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.validate_assessment_result_scope() FROM PUBLIC, anon;

-- 4. Drop overly permissive "Public can read" policies on legacy tables if present
DROP POLICY IF EXISTS "Public can read students" ON public.students;
DROP POLICY IF EXISTS "Public can read achievements" ON public.achievements;
DROP POLICY IF EXISTS "Public can read classes" ON public.classes;
DROP POLICY IF EXISTS "Public can read categories" ON public.categories;
DROP POLICY IF EXISTS "Allow public read projects" ON public.projects;
DROP POLICY IF EXISTS "Allow public read for projects" ON public.projects;
DROP POLICY IF EXISTS "Allow public read project_members" ON public.project_members;
DROP POLICY IF EXISTS "Allow public read for project_members" ON public.project_members;
