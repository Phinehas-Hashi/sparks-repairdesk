# Spark Fix — Milestones 03–04 Delivery Plan

**Working branch:** `feat/milestones-3-4-shared-architecture-repair-portal`
**Base:** `security/milestone-2-hardening` at `ac05a15eb9b9366c0cd8d14e3096a56d164b62f0`
**Status:** Milestone 03 implementation is delivered on this feature branch. Milestone 04 core repair workflows are implemented; external payment/communications integrations and staging end-to-end acceptance remain open. Latest verified implementation commit `321a54809c2a84788c8e5667d832d7e8cac51f31` passes application CI, clean Supabase migrations and 214 SQL regression tests. No production changes.

This plan separates delivered implementation from the external and operational gates still required before production rollout.

## Milestone 03 — Shared application architecture

### Existing foundation confirmed
- Next.js modular monolith with Firebase identity and Supabase data access.
- Separate business workspace, platform admin and founder route groups.
- Tenant and branch membership tables, role templates and database authorization helpers.
- Workspace module configuration for repairs, retail and electronics.
- Shared business workspace navigation and module-aware navigation visibility.

### Delivered in this branch
- `getWorkspaceIdentity` validates the active Firebase-backed tenant membership and requires explicit tenant selection when a user has multiple active memberships.
- A typed shared role-to-capability policy drives repair ticket mutations, repair payment/warranty actions, inventory, finance, sales, purchasing, customer creation, branch management and team invitations.
- Page visibility and server actions use the same capability policy. Supabase RLS and database functions remain the final authorization boundary.
- Owner-only Workspace Configuration page lets owners classify legacy workspaces and manage business type/module selection. The database enforces owner-only changes and requires the primary business module to remain enabled.
- Shared `getWorkspaceBranches` context restricts active branch choices to owner/admin-wide access or the user's assigned branches. It is used by the dashboard, repair intake, inventory, POS, purchasing and finance.
- Workspace navigation now exposes configuration only to business owners and remains module-aware.
- Eight automated capability tests cover owner/admin, branch managers, receptionists, cashiers, accountants, technicians, storekeepers and unknown roles.

### Milestone 03 acceptance
- Protected routes/actions validate active tenant identity; tenant selection is explicit when multiple memberships exist.
- Branch selection is restricted to active assigned branches; database operations independently verify tenant/branch membership.
- Disabled modules are denied by both server and database boundaries.
- Navigation and workspace configuration are owner/role aware.
- Latest application typecheck, security tests, capability tests, lint and production build pass.
- Clean local Supabase migration application and all 214 SQL regression tests pass.

**Milestone 03 implementation: delivered on the feature branch.** Staging user-journey verification remains part of final release acceptance.

## Milestone 04 — Electronics and repair portal

### Existing foundation confirmed
- Repair intake creates customer + ticket + initial event through a database RPC.
- Ticket detail includes diagnosis, estimates, customer approval evidence, technician assignment, workflow history, quality checks, collection and warranty duration.
- Token-based public tracking includes consent attestation, 30-day expiry, revocation, branch/tenant checks, privacy-safe projection and IP/token rate limits.

### Delivered in this branch
1. **Repair intake:** Kenyan mobile validation and clear input guidance; branch choices restricted to assigned locations; customer/ticket creation remains transactional.
2. **Technician workflow:** server-side action capability, role, tenant and branch checks protect assignment, diagnosis, approval, quality-control, collection, cancellation and warranty actions.
3. **Repair parts:** branch stock allocation, auditable usage history, one-time reversal with stock restoration and reason history, plus time-limited reservations. Active holds reduce available stock without deducting on-hand quantity. Issuing a hold creates the stock movement and repair-ticket part atomically; cancellation records a reason and releases the hold. Direct table writes are revoked.
4. **Payments and balances:** append-only repair payment ledger supports partial/final cash, M-Pesa, card and bank-transfer records, balance calculation, duplicate-reference prevention and receipt display. Repair cash receipts feed branch cash-session expected-cash calculations alongside POS receipts, refunds and expenses.
5. **Warranty claims:** active-warranty eligibility, manager approval/rejection, in-progress/resolved transitions, structured repair/replacement/refund/no-fault-found/other outcomes and append-only audit history.
6. **In-app notifications:** branch-scoped notification events for repair payments and warranty claim submission/status changes.
7. **Customer tracking:** a separate six-digit PIN is required in addition to the bearer link. Only a token-keyed HMAC verifier is stored; wrong attempts are rate-limited and do not reveal ticket data. Staff are instructed to deliver the PIN separately, in person or on a printed receipt.

### Remaining Milestone 04 gates
1. **Automatic M-Pesa verification:** provider callback/query integration, credentials, idempotency and reconciliation tests are still required. The current repair ledger records payment evidence but does not independently verify a transaction with Safaricom or another provider.
2. **External email/SMS delivery:** no delivery provider or credentials are configured for Spark Fix. Provider adapter, consent/preferences, delivery failure states and delivery tests remain open.
3. **Staging end-to-end acceptance:** exercise intake through collection, declined/cancelled/unrepairable paths, reservation expiry/issue/cancel, payment/refund, warranty outcomes, notification events, tracking PIN abuse cases and cross-tenant/branch attacks against a deployed staging environment. These full user journeys have not yet been run.
4. **Public tracking activation:** remains disabled until staging security checks and live customer-facing verification pass.

**Milestone 04 core implementation: delivered on the feature branch; external integrations and staging acceptance remain open.**

## Delivery controls
- Work is isolated on this feature branch.
- Milestone 02 still has outstanding manual security-review gates; green CI does not replace review of SECURITY DEFINER functions, adversarial tenant/branch tests, remaining table access models or leaked-password protection.
- No production migration, Auth setting change, deployment, merge or public tracking activation is authorized by this implementation branch.
- Database changes are additive and have been tested against a disposable local Supabase stack.
- Before rollout, review the complete migration set against live migration history and run the documented staging acceptance suite.
- Preserve existing business records and the Spark Fix product identity.
