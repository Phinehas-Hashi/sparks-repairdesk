# Spark Fix Security Audit — Milestones 01–02

**Review date:** 26 December 2026  
**Repository:** `Phinehas-Hashi/sparks-repairdesk`  
**Reviewed ref:** `main` at `c18f063cef6ee114fed95beb36275cc16fc1049b`  
**Working branch:** `security/milestone-2-hardening`  
**Scope:** repository architecture, identity/session flow, portal authorization, tenant boundaries, tracking implementation, CI and available Supabase project diagnostics.

## Executive summary

Spark Fix already has a substantial modular-monolith foundation. The repository contains separate workspace, admin and founder route groups; repair, POS, inventory, purchasing, finance, customer and team modules; Firebase-backed identity integration; tenant/branch authorization helpers; SQL migrations; database regression tests; and a GitHub Actions workflow that runs a disposable local Supabase database test suite.

The correct approach is to harden and verify this foundation rather than replace it wholesale.

**No production database migration, production deployment, or destructive operation was performed during this audit.**

## Confirmed repository evidence

### Application and portal structure

- Next.js App Router, React and TypeScript.
- Business workspace routes under `src/app/workspace`.
- Platform admin routes under `src/app/admin`.
- Founder routes under `src/app/founder`.
- Firebase access gateways for admin and founder.
- Public tracking routes under `src/app/track` and `src/app/api/repair-tracking`.
- Repair, POS, sales, inventory, purchases, finance, customers, branches, subscriptions, notifications and team modules are present.
- Current README describes repair tracking as demonstration-only. The inspected `/track` page and API contain a token-based lookup implementation, while `/track/[ticketNumber]` remains an information-only page. Tracking documentation describes deployment/migration/runtime checks as outstanding. Documentation and code status must be reconciled before customer-facing activation.

### Identity and session controls

- Firebase Authentication is the application sign-in provider.
- Server-side Firebase Admin verifies ID tokens and session cookies, including revocation checks.
- Email verification is required before the application session is created.
- Session and ID-token cookies are HttpOnly; production cookies are Secure and SameSite=Lax.
- Workspace identity is resolved server-side from the verified Firebase identity and tenant membership.
- The selected workspace cookie is matched against memberships returned by the database; it is not accepted as proof of tenant access.
- Admin and founder layouts independently check platform operator roles from the database.
- Supabase server client uses the public/publishable key with the verified Firebase ID token; service-role access is isolated to server code.

### Tenant and branch controls

- Tenant membership, branch membership and tenant-aware operational tables exist in the migration history.
- The Firebase identity bridge maps Firebase UID strings to internal UUID actor IDs rather than casting Firebase subjects to UUID.
- The identity migration validates Firebase issuer, audience and authenticated role claims.
- Tenant and branch checks are performed through database policies/functions and server-side workspace resolution.
- SQL tests cover Firebase identity provisioning, wrong Firebase project rejection, tenant visibility and repair tracking token behavior.

### Tracking controls present in source

- Token-based lookup endpoint accepts a high-entropy token in POST JSON.
- Browser removes the token from the URL fragment before submitting it.
- Server hashes token and IP fingerprint, applies request size limits and bounded rate limits, and calls a narrowly scoped database RPC.
- Response is restricted to ticket reference, broad public status and update time.
- API sets no-store, noindex and no-referrer headers.
- Database migration restricts lookup RPC execution to `service_role`.
- Production activation remains unverified because live database migration state and service-role runtime validity could not be confirmed.

### CI

- Existing workflow runs typecheck, lint, build and local Supabase migration/database tests.
- The workflow uses `npm install`, not `npm ci`.
- A `package-lock.json` was not present on the inspected `main` tree.
- SQL database tests run against a disposable local Supabase stack.
- No dedicated browser end-to-end test job or automated cross-tenant API attack suite was evidenced in the inspected workflow.

## Findings and remediation priority

| Priority | Finding | Required action |
|---|---|---|
| Critical verification blocker | Live Supabase SQL connection failed with PostgreSQL password authentication errors. Security advisor checks reported the project hibernated/unavailable despite project metadata reporting ACTIVE_HEALTHY. | Restore supported database diagnostics, then inspect actual tables, grants, RLS, functions, policies and applied migrations. Do not infer live state from repository migrations. |
| High | GitHub branch listing reported `main` as unprotected. | Enable branch rules requiring PRs, passing CI, and no force-push/deletion. Confirm settings in GitHub after configuration. |
| High | No lockfile on `main`; CI uses `npm install`. | Generate and commit a reviewed lockfile, then change CI to `npm ci`; add dependency vulnerability review. |
| High | No automated browser/API attack suite was evidenced for cross-tenant and cross-branch access. | Add tests that mutate tenant/branch IDs, call APIs directly, replay revoked sessions and attempt role escalation. |
| High | Tracking code, README and operational documentation disagree about implementation/activation status. | Reconcile docs and keep public tracking unadvertised until production migration, runtime secret check and live end-to-end tests pass. |
| Medium | Existing CI triggers push builds for `main` and `feat/**`, with PR verification to main. | Ensure the security branch is validated through PR checks; add code scanning and dependency update automation. |
| Medium | Production backup/restore drill is not evidenced in repository documentation. | Perform and record a non-production restore drill before pilot expansion. |

## Supabase live inspection limitation

The connected Supabase project is `spark-repairdesk` (`koytyrjtlkmxrziyjcvs`). Project metadata returned `ACTIVE_HEALTHY`, but database inspection calls for tables and migration history failed with PostgreSQL authentication errors for the read-only and postgres users. Security/performance/health checks reported the project as hibernated/unavailable. Therefore:

- The live schema has not been certified.
- Live RLS policies and grants have not been independently verified.
- Applied migration versions have not been confirmed.
- No production SQL was run.

Retry supported diagnostics after the Supabase connection/project state is healthy. Do not apply a new migration until the live schema and migration history are reconciled with repository state.

## Security architecture baseline

1. Firebase verifies the human identity; trusted server code validates ID/session tokens.
2. A private, database-managed identity map resolves Firebase UID to internal actor UUID.
3. Every tenant-owned row is protected by tenant-aware RLS.
4. Branch-scoped data additionally checks branch membership and tenant/branch pair integrity.
5. Every server action and route handler repeats authorization at the point of use; layouts are not the sole authorization boundary.
6. Service-role credentials remain server-only and are used only for narrowly scoped privileged workflows.
7. Public tracking exposes only an allowlisted projection and uses revocable bearer tokens.
8. Founder/operator privileges are granted from private database records, never client metadata.
9. Privileged and financial changes are auditable and corrected through reversals rather than silent mutation.
10. CI must run deterministic dependency installation, static analysis, SQL regression tests and cross-tenant authorization tests.

## Exit criteria for Milestone 02

- [ ] GitHub main branch protection enabled and verified.
- [ ] Lockfile committed and CI uses `npm ci`.
- [ ] CodeQL and dependency update automation active.
- [ ] Supabase live schema, RLS, grants, functions and migration history inspected.
- [ ] Firebase/Supabase third-party JWT integration confirmed in the intended project.
- [ ] Two-tenant and multi-branch adversarial tests pass.
- [ ] Admin/founder privilege escalation tests pass.
- [ ] Public tracking migration, runtime secret and HTTP behavior verified.
- [ ] No unresolved critical/high findings before production release.

## Change control

This audit and hardening work is isolated on `security/milestone-2-hardening`. Production `main`, the production Supabase database and the live Vercel deployment were not changed.
