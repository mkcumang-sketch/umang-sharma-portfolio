-- =============================================================================
-- 01_append_only_audit.sql
-- Execute as the migration-only privileged role (db_migrator) AFTER running
-- Prisma schema migrations. NEVER execute this or grant DDL rights to app_rw.
--
-- Precondition:
--   Role `app_rw` already exists with LOGIN and a strong rotated password,
--   and owns NO objects in schema `public`.
-- =============================================================================

BEGIN;

-- 1. Least-privilege schema access: USAGE only (no CREATE on public schema).
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO app_rw;

-- 2. Standard DML access for runtime application tables (no TRUNCATE/REFERENCES/TRIGGER).
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_rw;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_rw;

-- Ensure future tables created by db_migrator follow the same baseline.
-- NOTE: Any future append-only table MUST explicitly revoke UPDATE/DELETE/TRUNCATE.
ALTER DEFAULT PRIVILEGES FOR ROLE db_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_rw;
ALTER DEFAULT PRIVILEGES FOR ROLE db_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO app_rw;

-- 3. Enforce append-only privileges on public.audit_logs.
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.audit_logs FROM PUBLIC;
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.audit_logs FROM app_rw;
GRANT SELECT, INSERT ON TABLE public.audit_logs TO app_rw;

-- 4. Defense-in-depth: trigger prevents mutation even by privileged roles
--    unless explicitly bypassed by superuser/owner maintenance.
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION
    'audit_logs is append-only: % operations are strictly prohibited (OWASP ASVS V7/V16)',
    TG_OP
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_audit_log_mutation ON public.audit_logs;
CREATE TRIGGER trg_prevent_audit_log_mutation
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- In PostgreSQL, TRUNCATE does not fire row-level triggers; guard statement-level too.
DROP TRIGGER IF EXISTS trg_prevent_audit_log_truncate ON public.audit_logs;
CREATE TRIGGER trg_prevent_audit_log_truncate
  BEFORE TRUNCATE ON public.audit_logs
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

COMMIT;
