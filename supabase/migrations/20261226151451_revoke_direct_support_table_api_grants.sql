-- Remove unnecessary direct API access to support-case internals.
-- Access remains available through SECURITY DEFINER RPCs that enforce
-- platform-operator or active-tenant membership checks.
revoke all privileges on table
  public.platform_support_audit,
  public.platform_support_case_notes,
  public.platform_support_cases
from anon, authenticated;
