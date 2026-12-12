# Security Requirements

## Identity and authorization

- Use Firebase Authentication exclusively for user sign-in and identity; validate Firebase ID tokens or session cookies on the server.
- Supabase is the database, storage and RLS layer. Do not use Supabase Auth sign-in methods in the application.
- Supabase third-party Firebase integration must be configured for project `spark-repairdesk`; Firebase JWTs must carry the `role: authenticated` custom claim.
- Resolve Firebase `sub` to the existing internal UUID identity through a private, trusted mapping. Never trust a browser-supplied internal user ID.
- Resolve tenant membership from trusted database records, never from a client-provided tenant_id.
- Enforce role and branch scope on every server action, route handler and data query.
- RLS is mandatory for tenant-owned tables.
- Service-role keys are server-only and never exposed to browser bundles.
- Apply rate limits to login, password recovery and public ticket tracking.

## Data protection

- Collect only data needed to provide the service.
- Never request or store device PINs, passwords or unlock credentials.
- Restrict public tracking to non-sensitive ticket status.
- Validate and scan uploaded files; store them privately.
- Define retention, export and deletion workflows.
- Provide privacy notices and data-processing terms aligned with Kenya's Data Protection Act and applicable regulations.
- Obtain appropriate consent for SMS/WhatsApp communications.

## Audit and financial integrity

Audit stock adjustments, sales, refunds, payment changes, role changes, exports and privileged support access. Preserve immutable movement history. Correct mistakes through reversals and linked adjustment records rather than deleting financial or inventory history.

## Operational security

- Keep secrets out of Git and client-side code.
- Use separate credentials for development, staging and production.
- Review dependency vulnerabilities.
- Test RLS with multiple tenants and branch memberships.
- Back up the database and periodically test restoration.
- Log security events without unnecessarily logging customer personal data.

## Release gates

No pilot launch until tenant isolation, branch authorization, transaction integrity, backups/restore, access-control tests and privacy disclosures have been reviewed.
