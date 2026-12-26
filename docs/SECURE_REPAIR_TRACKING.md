# Secure Customer Repair Tracking — Design Decision

Status: **Partially implemented on the pilot-readiness branch; public tracking remains disabled**  
Scope: public customer-facing repair status lookup  
Decision owner: Spark Stack International Tech Firm

## Current safeguard

The legacy `/track/[ticketNumber]` route remains a static information page. The new `/track` route accepts only a private token carried in the URL fragment and performs lookup through a server-side POST. The pilot-readiness branch now includes token issuance, a privacy-safe lookup function, the public page/API, and a staff panel gated by role and customer consent. **This is branch code only:** the lookup migration has not been applied to production, the branch has not been merged, and no deployment has occurred. The `SUPABASE_SERVICE_ROLE_KEY` variable name is present in the production environment of the intended RepairDesk Vercel project; its secret value has not been read. After migration, a runtime smoke test must confirm that it authenticates against the intended Supabase project. Do not advertise the feature until migration, runtime secret validation, CI, and end-to-end tests are complete.

## Security model required before activation

Use a high-entropy, revocable bearer token rather than a ticket number plus phone suffix. Ticket numbers are identifiers, not credentials; phone suffixes are low-entropy personal information and must not authorize access.

### Token issuance

- Generate at least 32 cryptographically random bytes using a server-side cryptographic random generator.
- Encode the token using base64url without padding.
- Store only a SHA-256 hash of the token; never store the raw token in the database or application logs. **Implemented on the pilot-readiness branch.**
- Bind the token to exactly one repair ticket and tenant. **Implemented on the pilot-readiness branch, including branch binding.**
- Require a separate six-digit customer PIN, generated with a cryptographically secure random generator. Store only an HMAC-SHA-256 verifier keyed by the high-entropy raw bearer token and require it on every lookup. This prevents an offline PIN-only brute-force from the database verifier alone. **Implemented on the feature branch.** Staff must give the PIN separately from the link (in person or on a printed receipt); no email/SMS provider is configured, so automatic PIN delivery is not claimed.
- Set an explicit expiry (initial policy: 30 days after issue). **Implemented on the pilot-readiness branch.**
- Permit revocation and re-issue. Re-issue invalidates every prior token for that ticket. **Implemented:** re-issue invalidation and a staff revoke control.
- Reveal the raw token only once to an authenticated, authorized staff member at intake, with a controlled copy/share flow for the customer. Do not put it in query strings, analytics, logs, or referrer-bearing third-party URLs. **The server action generates the raw token and returns it once; the staff panel displays it once for copying. The link carries the token in the URL fragment, not the path or query.**
- Do not issue a token until the staff member has confirmed the customer contact and consented to receive the link.

### Public lookup

- Accept the token through a POST request, not a URL path or query string. **Implemented:** the browser reads the token from the URL fragment, removes it from the address bar, and posts it in JSON.
- Use a server-side database function that hashes the submitted token and returns only a minimal public projection. **Implemented:** the route hashes the token; the function returns only ticket reference, broad status, and update time.
- Return the same generic response for unknown, expired, revoked, or invalid tokens. **Implemented in the lookup function/API response.**
- Never return customer name, phone, email, IMEI/serial, reported fault, diagnosis, internal notes, staff identities, payment data, or branch-private information. **The public projection excludes these fields.**
- Map internal states to `received`, `in_progress`, `ready_for_collection`, `completed` (collected only), or `closed` (declined, cancelled or unrepairable).
- Apply per-IP and per-token rate limits, request size limits, and monitoring. **Implemented:** 40 attempts per IP fingerprint and 15 per token hash in 15 minutes, including incorrect PIN attempts; old attempt fingerprints are purged after 24 hours. The API uses the platform-provided `x-real-ip` header and the database RPC is restricted to `service_role` so browsers cannot forge the fingerprint. Request size is capped at 2 KB.
- Add cache-control `no-store`; prevent indexing and referrer leakage. **Implemented** on the public API and tracking page metadata.
- Do not log tokens or request bodies. **The API logs only a database error code.**

### Authorization and database controls

- The public function must be narrowly scoped and return only the public projection.
- Revoke default execute privileges and grant only the minimum role required for the public endpoint. **The lookup function is executable only by `service_role`; the route uses `SUPABASE_SERVICE_ROLE_KEY` server-side.**
- Keep token tables and lookup-attempt fingerprints in the private schema with RLS enabled and no direct browser table access.
- Use separate authenticated staff-only functions to issue and revoke tokens. Both resolve the current Firebase-backed application identity and verify tenant, branch, role, and ticket access. **Implemented on this branch.**
- Keep all staff issuance/revocation actions auditable without recording the token value. **Implemented on this branch:** a private append-only event table records token ID, ticket, tenant, branch, actor, event type and timestamp only.

### Required tests

- [x] Valid token plus correct separate PIN returns only approved public fields.
- [x] Correct bearer link with incorrect PIN returns no ticket data.
- [x] Invalid, expired, revoked, and unknown tokens return indistinguishable responses.
- [x] Tenant-bound issuance rejects a ticket ID paired with another tenant ID; token rows are joined on tenant, branch and ticket.
- [x] Re-issued token invalidates the previous token.
- [x] Authorized staff can revoke an active token; revoked tokens return no public record.
- [x] Issue/revoke audit events are recorded without raw tokens.
- [x] Anonymous users cannot execute issuance; staff assigned to a different branch are rejected. Cross-tenant ticket/tenant mismatch is rejected.
- [x] Browser/anon roles cannot execute the lookup RPC or read private token/attempt tables.
- [x] Public lookup accepts only a bearer token; the legacy ticket-number route is information-only.
- [x] Per-IP and per-token rate limits, expiry, re-issue invalidation and revocation are covered by SQL regression tests. Concurrency behavior still requires load verification.
- [ ] Verify deployed API response headers (`no-store`, `noindex`, `no-referrer`) in a live HTTP test.
- [ ] Verify production logs/error reporting contain no bearer token, request body or sensitive ticket fields.

## Activation gate

Do not activate the public lookup in production until the branch passes CI, the migration is reviewed and applied to the correct RepairDesk Supabase project, the configured production `SUPABASE_SERVICE_ROLE_KEY` is verified at runtime against that project without exposing its value, the feature is deployed, and the automated/manual regression suite above passes. The staff panel is branch-connected but cannot work in production before those steps. The customer PIN is a manually delivered second factor, not an SMS/email OTP; a delivery provider is not configured. The staff revoke control and append-only issue/revoke audit events are implemented and covered by the database test suite. Full production end-to-end verification remains outstanding.
