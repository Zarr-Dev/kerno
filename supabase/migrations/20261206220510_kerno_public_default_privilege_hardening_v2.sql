-- Complete the default privilege hardening for new application objects.
-- Revoke every table capability and sequence access from API roles, not only
-- the common read/write privileges. Exposed tables and sequences must opt in
-- through explicit grants in reviewed migrations.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
REVOKE ALL PRIVILEGES ON TABLES FROM anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
REVOKE ALL PRIVILEGES ON SEQUENCES FROM anon, authenticated, service_role;

-- Public RPC functions are opt-in: explicitly grant EXECUTE only when a
-- reviewed function is intended to be callable through the Data API.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated, service_role;
