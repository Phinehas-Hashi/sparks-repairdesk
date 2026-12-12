# Database foundation

RepairDesk uses a dedicated Supabase project: `koytyrjtlkmxrziyjcvs` (Mumbai region). It is separate from Spark Stack Academy.

## Environment

Set these in the RepairDesk deployment environment only:

- `NEXT_PUBLIC_SUPABASE_URL`: the RepairDesk project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the RepairDesk publishable key (or legacy anon key).
- `SUPABASE_SERVICE_ROLE_KEY`: server-only secret; never expose it to browser code or commit it.

## Initial migration

`supabase/migrations/20261212080709_tenant_and_access_foundation.sql` establishes:

- Profiles tied to Supabase Auth users.
- Tenant/business records with a seven-day trial default.
- Tenant membership and the RepairDesk staff role set.
- Multiple branches per tenant and explicit branch memberships.
- Private security-definer helpers for tenant and branch authorization.
- Atomic tenant onboarding that creates the tenant, owner membership and main branch together.
- Row Level Security on every exposed public table, with no anonymous data access.

The onboarding function is intentionally callable by authenticated users so a signed-in business owner can create their tenant atomically. Supabase's database linter flags callable security-definer functions as a warning; the function validates the caller from `auth.uid()`, pins an empty search path, accepts no caller-supplied owner ID, and only creates the caller's own tenant.

## Security boundaries

- Never treat a browser-provided `tenant_id` as proof of membership.
- Always pair `branch_id` with `tenant_id`.
- Owners and admins can read all branches in their tenant; other staff need an explicit branch membership.
- No operational data tables should be added without RLS, least-privilege grants, tenant policies, and branch policies where applicable.
- Public ticket tracking must use a server endpoint with a short-lived verified token or OTP; do not expose ticket rows to `anon`.
- Never store device unlock PINs or passwords.
