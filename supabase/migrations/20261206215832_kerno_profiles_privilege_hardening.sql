-- Kerno profile table privilege hardening.
-- RLS limits rows to auth.uid() = id; this migration additionally removes
-- unnecessary table-level capabilities from the authenticated client role.
-- Profile deletion is handled only by the verified server-side account
-- deletion Edge Function. No client-side DELETE or TRUNCATE is required.
REVOKE ALL PRIVILEGES ON TABLE public.profiles FROM authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
