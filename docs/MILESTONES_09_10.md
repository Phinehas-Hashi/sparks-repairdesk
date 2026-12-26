# Milestones 09–10 — Customer Experience, Security and Reliability

**Repository:** `Phinehas-Hashi/sparks-repairdesk`  
**Working branch:** `feat/milestones-9-10-customer-tracking-security`  
**Release status:** draft branch only; production remains unchanged.

## M09 — Customer repair experience

The existing implementation was reviewed and retained:

- Private repair tracking uses a cryptographically random bearer token, stored only as a hash, with a separate six-digit PIN verifier.
- Tracking links expire after 30 days. Staff can revoke or re-issue them; re-issue invalidates earlier credentials.
- Token issuance requires authenticated staff, tenant/branch authorization and explicit customer-consent confirmation.
- The public lookup is a server-side POST. It returns only ticket reference, broad repair status and last-updated time. Customer identity, contact details, device identifiers, fault descriptions, diagnosis, staff data and payment information are excluded.
- Unknown, expired, revoked and incorrect-PIN lookups do not disclose which credential failed. IP and token attempt limits are enforced in the database.
- A collection receipt is available to authorized workspace staff and includes recorded payments, estimate balance and warranty details. It is a printable receipt, not a tax invoice.
- Warranty claim submission and manager-controlled review are present.
- Xdigitex M-Pesa intents are reconciled by retrieving payment status from the provider. The webhook callback is treated only as a trigger; callback-supplied status and amount are not trusted. Final settlement is restricted to the server role and checks amount, currency, ticket eligibility and outstanding balance.
- Existing in-app business notifications are present for operational events.

### Customer communication and activation limits

- The staff workflow presents the tracking link and PIN separately. Staff must deliver them through separate channels; automatic SMS, WhatsApp or email delivery is **not configured or claimed**.
- In-app business notifications are not the same as outbound customer notifications.
- The secure tracking route and database migration must be deployed and verified against the intended production Supabase project before customer-facing activation.
- The legacy `/track/[ticketNumber]` page remains informational; a ticket number alone is never a tracking credential.
- No live M-Pesa transaction or production payment was performed for this milestone.

## M10 — Security and reliability verification

Added `supabase/tests/customer_repair_security.test.sql` with pgTAP assertions covering:

- RLS and FORCE RLS on customer, repair, payment, warranty and private tracking tables.
- Anonymous read denial for tenant and customer data.
- No direct authenticated writes to payment ledgers, provider intents or warranty decisions.
- Server-role-only Xdigitex settlement and tracking lookup.
- Authenticated-only guarded repair-payment and tracking issuance/revocation functions.
- Denial of anonymous and browser-direct tracking lookup execution.

The repository's existing test suite also covers Firebase identity mapping, workspace capability boundaries, tenant and branch isolation, tracking-token consent, expiry, re-issue, revocation, PIN verification and rate limiting.

### Backup and recovery

A production backup/restore drill is an operational task, not something a code change can truthfully certify. Before pilot launch:

1. Confirm automated backups and point-in-time recovery retention in the intended Supabase project.
2. Create an isolated non-production restore target.
3. Restore a recent backup without overwriting production.
4. Verify migration history, tenant counts, repair records, payment ledger consistency, storage references and authentication integration.
5. Record recovery time, recovery point and any gaps; repeat periodically.

No production backup was created, restored or modified as part of this branch.

## CI and release gates

The new pgTAP suite is included in the existing clean local Supabase database test job. CI must pass on the final branch head before review.

Still required before production release:

- Confirm the target Supabase project's applied migration history and RLS/grants match the reviewed branch.
- Verify the production service-role credential at runtime without exposing its value.
- Run a live HTTP smoke test for tracking response headers and generic invalid-credential behavior.
- Run end-to-end tests using test customers and test payments only.
- Complete and document a non-production backup restore drill.
- Configure an outbound customer-notification provider before promising automated customer delivery.
- Obtain explicit approval before production migrations, merge, deployment, public activation or live payment testing.

## Change boundary

This milestone branch is based on the reviewed Milestone 7–8 head. It does not merge PRs 20 or 21, change production, run production migrations, alter production credentials, or initiate live payment transactions.
