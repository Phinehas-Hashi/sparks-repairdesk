# Spark Fix — Milestones 03–04 Delivery Plan

**Working branch:** `feat/milestones-3-4-shared-architecture-repair-portal`
**Base:** `security/milestone-2-hardening` at `ac05a15eb9b9366c0cd8d14e3096a56d164b62f0`
**Status:** implementation delivered to the feature branch; latest verified commit `d09684be4eb4723a865f4660b791bfe60614d219` passes application CI, clean database migrations and database regression tests (204 SQL tests). Remaining acceptance gates are listed below; no production changes.

This plan records the agreed scope and separates existing capabilities from remaining work. It is not a completion certificate.

## Milestone 03 — Shared application architecture

### Existing foundation confirmed
- Next.js modular monolith with Firebase identity and Supabase data access.
- Separate business workspace, platform admin and founder route groups.
- Tenant and branch membership tables, role templates and database authorization helpers.
- Workspace module configuration for repairs, retail and electronics.
- Shared business workspace navigation and module-aware navigation visibility.

### Delivered in this branch
- `getWorkspaceIdentity` validates the active Firebase-backed tenant membership; tenant selection remains explicit when multiple active memberships exist.
- A typed shared role-to-capability policy now drives repair ticket mutations, repair payment/warranty actions, inventory actions and finance expense/cash-session actions; database functions remain authoritative.
- Dashboard branch choices for non-owner/admin roles are restricted to their assigned branch memberships.
- Seven automated role-capability tests cover owner/admin, branch-facing roles, finance roles, technicians, storekeepers and unknown roles.

### Remaining delivery work
1. **Workspace context:** replace all first-membership assumptions with an explicit, validated selected tenant; require selection when a user has multiple active memberships; reject suspended or removed memberships on every protected request.
2. **Shared permission engine:** centralize typed capability checks for route/page visibility and server actions, while retaining database/RLS checks as the final authorization boundary. Role labels alone must never authorize a mutation.
3. **Business configuration:** complete owner-controlled business type/module setup, legacy workspace classification, and primary-module invariants without silently enabling electronics or altering existing records.
4. **Branch context:** standardize active branch selection, branch membership validation, and tenant/branch pair checks across workspace services.
5. **Shared shell/components:** consolidate repeated workspace page framing, status/empty/error states, responsive navigation, and consistent loading/feedback patterns without changing the established Spark Fix charcoal/gold visual identity.
6. **Regression coverage:** add multi-tenant/multi-branch tests for selection, switching, module denial, role boundaries and stale membership.

### Milestone 03 acceptance
- No protected route or server action trusts a client-selected tenant/branch without server-side membership validation.
- Multiple memberships require explicit selection; a single active membership can be selected safely.
- Disabled modules are denied by both server and database boundaries.
- Navigation and reusable shell are consistent across workspace modules.
- Typecheck, lint, build and relevant database/API tests pass.

## Milestone 04 — Electronics and repair portal

### Existing foundation confirmed
- Repair intake creates customer + ticket + initial event through a database RPC.
- Ticket detail includes diagnosis, estimates, customer approval evidence, technician assignment, workflow history, quality checks, collection and warranty duration.
- Database migration/test coverage already exists for repair ticket creation, role restrictions, branch access and legal status transitions.
- Token-based public tracking implementation exists with consent attestation, 30-day expiry, revocation, branch/tenant checks, privacy-safe projection and IP/token rate limits. A separate six-digit customer PIN is now required on every lookup; only a token-keyed HMAC verifier is stored and wrong PINs reveal no ticket data. The staff panel instructs separate-channel delivery (in person/printed receipt); automated email/SMS delivery is not configured. Public activation remains disabled pending CI and live end-to-end verification.

### Remaining delivery work
1. **Repair intake hardening:** validate/normalize Kenyan phone numbers, improve device/accessory/condition capture, prevent sensitive device unlock credentials from being requested, and add duplicate/customer lookup safeguards.
2. **Technician workflow:** complete assignment eligibility, technician work queue, diagnosis notes, parts requests and status transitions with actor/time audit.
3. **Repair parts:** connect issue/consumption and stock movements to repair tickets atomically; ticket detail now exposes branch stock allocation, an auditable parts history, and a one-time reversal workflow that restores stock through a positive return movement with actor/reason history. Reservation handling remains outstanding.
4. **Payments and balances:** an append-only repair payment ledger now supports partial/final cash, M-Pesa, card and bank-transfer records, balance calculation, duplicate-reference prevention and receipt display. Cash repair receipts now flow into branch cash-session expected-cash calculations alongside POS receipts, refunds and expenses. A unified accounting ledger and automated M-Pesa verification remain outstanding.
5. **Warranty claims:** claim intake, active-warranty eligibility, manager approval/rejection, in-progress/resolved transitions and reviewer timestamps are implemented. Structured repair, replacement, refund, no-fault-found and other outcomes are recorded on resolution and copied into the append-only claim audit timeline.
6. **Customer communications:** the existing tenant/branch-scoped in-app notification inbox now also receives repair payment and warranty claim events. External email/SMS delivery, consent preferences and provider failure states remain outstanding.
7. **Customer tracking:** require a separate six-digit customer PIN in addition to the bearer link before revealing ticket status, rate-limit wrong attempts, and expose only an allowlisted projection. Token-keyed HMAC verification of the six-digit PIN, per-IP/per-token throttling, and a separate-channel staff delivery instruction are implemented on this branch. Automated OTP delivery is not configured; keep public activation disabled until CI, production prerequisites and live end-to-end verification pass.
8. **End-to-end acceptance:** exercise intake through collection, declined/cancelled/unrepairable paths, parts and payment flows, warranty claims, tracking abuse cases and cross-tenant/branch attacks. These full user-journey tests have not yet been run against a deployed staging environment.

### Milestone 04 acceptance
- Repair lifecycle is enforced by database constraints/functions and server-side authorization, not UI-only rules.
- Parts and payment side effects are atomic, tenant/branch scoped and auditable.
- Customer-facing tracking requires a second factor and never exposes customer contact, IMEI/serial or internal notes.
- Warranty and notification workflows are auditable and tested.
- Full regression, security and production-build checks pass.

## Delivery controls
- Work is isolated on this feature branch; Milestone 02's successful current-head CI is not a substitute for its remaining manual review and production security gates.
- No production migration, Auth setting change, deployment, merge, or public tracking activation is authorized by this implementation branch.
- Database changes must be additive where possible, tested on a disposable local Supabase stack, and reviewed against the live migration history before any production rollout.
- Preserve existing business records and the Spark Fix product identity.
