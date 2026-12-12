# Database foundation

RepairDesk uses a dedicated Supabase project: `koytyrjtlkmxrziyjcvs` (Mumbai region). It is separate from Spark Stack Academy.

## Environment

Set these in the RepairDesk deployment environment only:

- `NEXT_PUBLIC_SUPABASE_URL`: the RepairDesk project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the RepairDesk publishable key (or legacy anon key).
- `SUPABASE_SERVICE_ROLE_KEY`: server-only secret; never expose it to browser code or commit it.

## Initial migration

`supabase/migrations/20261212093358_tenant_and_access_foundation.sql` establishes:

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


## Inventory migrations

- `20261212095841_inventory_catalog_stock_ledger_and_repair_parts.sql` adds the tenant product catalogue, supplier directory, branch stock balances, append-only stock movements, repair part allocations and transactional RPCs.
- `20261212100006_inventory_policy_and_foreign_key_index_hardening.sql` is represented in the migration history by the timestamped follow-up migration file in the repository; it consolidates supplier policies and adds foreign-key indexes.
- Stock balance and ledger writes are revoked from browser roles. Authenticated stock operations use narrowly scoped RPC functions that validate membership, role, branch access, ticket state and available quantities. These functions are intentionally SECURITY DEFINER so they can update protected ledger tables; each validates `auth.uid()`, uses a fixed empty search path and is not executable by `anon`/`PUBLIC`. Supabase's security advisor will report these authenticated SECURITY DEFINER endpoints as warnings, alongside the pre-existing tenant onboarding function. Review the function body and grants whenever these functions change.


## POS migrations

- `20261212101814_retail_pos_sales_split_payments_and_returns.sql` adds sales, line items, split payment records, returns, return lines and atomic checkout/return RPCs.
- `20261212102050_harden_pos_json_inputs_and_price_locking.sql` hardens null/invalid JSON handling and locks product price rows during checkout calculation.
- `20261212102137_pos_payment_collection_and_fk_indexes.sql` adds collection of outstanding sale balances and indexes for POS foreign keys.
- POS tables use forced RLS, branch-scoped read policies and no direct authenticated write grants. Checkout, payment collection and returns are transactional authenticated RPCs.
