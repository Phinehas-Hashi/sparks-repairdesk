# Secure Customer Repair Tracking — Design Decision

Status: **Partially implemented on the pilot-readiness branch; public tracking remains disabled**  
Scope: public customer-facing repair status lookup  
Decision owner: Spark Stack International Tech Firm

## Current safeguard

The public `/track/[ticketNumber]` route is a static information page. It does not query the database, validate ticket numbers, accept phone suffixes, or reveal whether a ticket exists. Demonstration records have been removed. Do not advertise online tracking as an available feature until the controls below are implemented and tested. The pilot-readiness branch now includes the private token-hash table, a Firebase-identity/tenant/branch/role-checked issuance RPC, and a server-only token generator. The staff UI remains deliberately gated until the public lookup endpoint and complete test suite exist.

## Security model required before activation

Use a high-entropy, revocable bearer token rather than a ticket number plus phone suffix. Ticket numbers are identifiers, not credentials; phone suffixes are low-entropy personal information and must not authorize access.

### Token issuance

- Generate at least 32 cryptographically random bytes using a server-side cryptographic random generator.
- Encode the token using base64url without padding.
- Store only a SHA-256 hash of the token; never store the raw token in the database or application logs. **Implemented on the pilot-readiness branch.**
- Bind the token to exactly one repair ticket and tenant. **Implemented on the pilot-readiness branch, including branch binding.**
- Set an explicit expiry (initial policy: 30 days after issue). **Implemented on the pilot-readiness branch.**
- Permit revocation and re-issue. Re-issue invalidates every prior token for that ticket. **Re-issue invalidation is implemented; a separate staff revoke control remains outstanding.**
- Reveal the raw token only once to an authenticated, authorized staff member at intake, with a controlled copy/share flow for the customer. Do not put it in query strings, analytics, logs, or referrer-bearing third-party URLs. **The server action generates the raw token and returns it once; the staff panel is not connected to the page until public lookup is complete. The eventual link will carry the token in the URL fragment, not the path or query.**
- Do not issue a token until the staff member has confirmed the customer contact and consented to receive the link.

### Public lookup

- Accept the token through a POST request, not a URL path or query string.
- Use a server-side database function that hashes the submitted token and returns only a minimal public projection.
- Return the same generic response for unknown, expired, revoked, or invalid tokens.
- Never return customer name, phone, email, IMEI/serial, reported fault, diagnosis, internal notes, staff identities, payment data, or branch-private information.
- Return only ticket reference, broad customer-safe status, last status update, and the shop's explicitly approved public contact details.
- Avoid exposing raw internal status labels where they reveal sensitive workflow or customer decisions.
- Apply per-IP and per-token rate limits, request size limits, and monitoring. Do not trust caller-supplied tenant IDs or ticket IDs.
- Add cache-control `no-store`; prevent indexing and referrer leakage.
- Do not log tokens or request bodies.

### Authorization and database controls

- The public function must be narrowly scoped and return only the public projection.
- Revoke default execute privileges and grant only the minimum role required for the public endpoint.
- Keep token tables in a non-exposed schema with RLS enabled and no direct browser table access.
- Use a separate, authenticated staff-only function to issue and revoke tokens. It must resolve the current Firebase-backed application identity and verify tenant, branch, role, and ticket ownership.
- Keep all staff issuance/revocation actions auditable without recording the token value.

### Required tests

- Valid token returns only approved public fields.
- Invalid, expired, revoked, and unknown tokens return indistinguishable responses.
- Token cannot be used for another ticket or tenant.
- Re-issued token invalidates the previous token.
- Unauthenticated users cannot issue or revoke tokens.
- Staff from another tenant or branch cannot issue/revoke.
- No public endpoint can query by ticket number alone.
- Rate limits and replay behavior are tested.
- Response headers prevent caching and indexing.
- Logs and error reports never contain raw tokens or sensitive ticket fields.

## Activation gate

Do not enable the public lookup until token issuance and delivery, the public lookup function, rate limiting, privacy-safe response projection, audit events, and automated regression tests are implemented together. The current information-only page remains in place until then.
