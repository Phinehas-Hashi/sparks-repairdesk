# Pilot Readiness and Acceptance Plan

Last reviewed: 14 December 2026

## Purpose

This document separates implemented application areas from checks that still require evidence. A route or database function existing in the repository does not, by itself, prove that a real user workflow works end to end.

## Current evidence

| Area | Current evidence | Pilot status |
|---|---|---|
| Production hosting | Production alias is deployed and the latest deployment is READY. | Deployed |
| Subscription checkout | Product owner tested the live workflow and confirmed it is active. | Owner-tested |
| CI verification | Latest recorded `main` run passed typecheck, lint, build, clean local database migration reset and database tests. | Passed |
| Repairs, customers, inventory and POS | Application pages, server actions and transactional database functions exist. | Manual acceptance still required |
| Tenant and branch security | Firebase identity bridge, tenant membership, branch membership and RLS foundations exist; automated coverage is strongest for identity and platform workflows. | Security test expansion required |
| Xdigitex payment confirmation | Customer submits a reference; founder verifies against merchant history and reconciles. Redirects and customer-entered references are not proof of payment. | Manual founder verification |
| Customer-facing ticket tracking | Branch contains private token issuance, staff revocation, append-only issue/revoke audit events, server-only lookup, rate limits and minimal public status projection; migrations and runtime validation of the production service-role secret are pending. | **Not production-active; end-to-end tests outstanding** |
| Backups and restore | No completed production restore drill is evidenced in this repository review. | Evidence required |
| Privacy and customer terms | Security requirements are documented, but published customer-facing terms/privacy and data-processing documents were not verified. | Evidence required |

## Gate 1 — Core business workflow acceptance

Use a dedicated pilot/test tenant and clearly labelled test records. Do not create fake sales, repairs or payments in a real shop's live books. Record the tester, date, build, outcome and evidence for every test.

### A. Customer and repair intake

- [ ] Create a customer with name and valid phone number.
- [ ] Reject an invalid phone number and malformed email.
- [ ] Detect an existing customer with the same phone number within the same tenant.
- [ ] Create a repair ticket using an existing customer.
- [ ] Create a repair ticket using a new customer.
- [ ] Reject a ticket with missing branch, customer contact, device type or reported fault.
- [ ] Confirm the ticket number, branch and customer are correct.
- [ ] Confirm another tenant cannot read the customer or ticket.

### B. Repair lifecycle

- [ ] Assign an active technician who belongs to the ticket's branch.
- [ ] Reject assignment to an inactive or wrong-branch technician.
- [ ] Begin diagnosis and save diagnosis notes.
- [ ] Submit an estimate and verify the ticket enters awaiting approval.
- [ ] Record customer approval method before work starts.
- [ ] Confirm a technician cannot start an unapproved repair.
- [ ] Record parts required, receive parts and resume repair.
- [ ] Submit quality check; require notes for pass or fail.
- [ ] Confirm a failed quality check returns the ticket to repair.
- [ ] Confirm only a passed quality check can mark the device ready.
- [ ] Record collection and generate the repair receipt.
- [ ] Confirm a closed ticket cannot be silently edited.
- [ ] Confirm each status change creates an activity event.

### C. Inventory

- [ ] Create a product with SKU, cost, selling price and reorder threshold.
- [ ] Reject duplicate SKU within a tenant.
- [ ] Receive stock into the correct branch.
- [ ] Confirm stock ledger and branch balance update together.
- [ ] Reject zero/negative stock movements and insufficient stock.
- [ ] Transfer stock between two authorized branches.
- [ ] Confirm source and destination ledger entries balance.
- [ ] Allocate a part to a repair ticket and verify stock deduction.
- [ ] Confirm staff outside the branch cannot read or change its stock.

### D. Point of sale and receipts

- [ ] Complete a cash sale and open its receipt.
- [ ] Complete an M-Pesa sale with a reference.
- [ ] Complete a split-tender sale.
- [ ] Record a partial payment and confirm the outstanding balance.
- [ ] Reject payment totals greater than the sale total.
- [ ] Reject checkout when stock is insufficient.
- [ ] Confirm product prices are calculated server-side, not trusted from the browser.
- [ ] Print or save the receipt from a mobile device and desktop browser.
- [ ] Record a partial return and verify quantity, refund and restock handling.
- [ ] Confirm a return cannot exceed the unreturned quantity.
- [ ] Confirm cashier, receptionist and manager permissions match policy.

### E. Customers and finance

- [ ] Search customers by name and phone.
- [ ] Confirm customer history shows only the current tenant's records.
- [ ] Record an operating expense with the correct branch and category.
- [ ] Open and close a cash session; reconcile expected and counted cash.
- [ ] Confirm sales, collections, refunds and expenses are not conflated in reports.
- [ ] Confirm financial corrections use traceable reversals or adjustments.

## Gate 2 — Tenant, branch and role isolation

Run with at least two unrelated test tenants and users assigned to different branches.

- [ ] Tenant A cannot read, update or delete Tenant B's customers, tickets, products, sales, suppliers, expenses or reports.
- [ ] A staff member cannot change the tenant or branch ID in a request to gain access.
- [ ] A branch-restricted user cannot operate in an unassigned branch.
- [ ] Owner and admin access is limited to their own tenant.
- [ ] Technician can only update tickets assigned to them and within their branch.
- [ ] Cashier cannot change repair diagnosis, estimates, assignments or stock.
- [ ] Storekeeper cannot access founder-only controls.
- [ ] Founder/support access to tenant data is limited, justified and audited.
- [ ] Revoked staff access stops working immediately after session refresh/revalidation.
- [ ] Invitation links expire, are single-use and require the invited verified email.

## Gate 3 — Customer-facing ticket tracking blocker

The legacy /track/[ticketNumber] route remains an information-only page. The new /track token flow is implemented on the pilot-readiness branch but is not production-active. It uses a 32-byte random bearer token, server-side SHA-256 hashing, 30-day expiry, reissue invalidation, a private lookup function, a service-role-only server API, and a minimal public status projection. The staff panel requires customer contact confirmation and consent.

Before enabling live tracking in production:

1. Review and apply the tracking token issuance and public lookup migrations to the correct RepairDesk Supabase project only after branch CI passes.
2. Verify the already-present production SUPABASE_SERVICE_ROLE_KEY authenticates against the intended RepairDesk Supabase project; do not reveal or expose its value to client code.
3. Verify that browser/anon roles cannot execute the lookup RPC or read private token and attempt tables.
4. Test valid, invalid, expired, revoked, reissued, cross-tenant and wrong-branch cases; confirm invalid-token responses are indistinguishable.
5. Test per-IP and per-token throttling, request size limits, cache/noindex/referrer headers, and absence of sensitive fields in responses/logs.
6. Verify the staff revoke control and append-only issue/revoke audit events with regression tests.
7. Complete the regression checklist in docs/SECURE_REPAIR_TRACKING.md before promoting the feature to production.

## Gate 4 — Reliability and operations

- [ ] Verify production environment variables are present and scoped to the correct RepairDesk project.
- [ ] Verify secrets are not present in Git history or client bundles.
- [ ] Confirm database backups are enabled and retention is appropriate.
- [ ] Perform a restore drill into a separate non-production database and document recovery time and data-loss window.
- [ ] Verify error monitoring and alert ownership.
- [ ] Verify mobile layout on a small Android device for intake, POS, stock receiving and receipt printing.
- [ ] Verify empty states, validation errors and recoverable database errors.
- [ ] Verify trial expiry and paid subscription expiry behavior without changing real pilot subscriptions.
- [ ] Confirm data export is available before restricting or closing an expired tenant.
- [ ] Confirm support contact, incident escalation and support hours are published.

## Gate 5 — Pilot onboarding and legal readiness

- [ ] Prepare a tenant setup checklist and guided onboarding session.
- [ ] Configure the business profile, branches, users and role permissions.
- [ ] Import only customer/product data the business is authorized to provide.
- [ ] Train staff on repair intake, customer approval, POS, receipts, stock and returns.
- [ ] Publish clear pricing, trial end date, cancellation and data export terms.
- [ ] Publish a privacy notice and data-processing terms suitable for the service and Kenyan requirements.
- [ ] Explain manual Xdigitex verification and expected activation timing to business owners.
- [ ] Obtain written pilot consent and feedback permission.
- [ ] Define how pilot data will be retained, exported or deleted at pilot end.

## Pilot launch rule

Do not call the platform fully pilot-ready until Gates 1–5 have recorded evidence and live ticket tracking is either securely implemented and tested or clearly excluded from the pilot offer and onboarding materials. The owner-confirmed subscription test is one completed check, not a substitute for these gates.

## Pilot feedback record

For each participating shop, record:

- Business type and branch count.
- Staff roles tested (not passwords or authentication secrets).
- Workflows attempted and outcomes.
- Errors with timestamp, route and non-sensitive reproduction steps.
- Staff feedback and requested changes.
- Owner sign-off to continue the pilot.

Never put customer names, phone numbers, IMEI values, payment credentials or access tokens in issue reports.
