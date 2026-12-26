# Spark Fix SECURITY DEFINER Function Review — 26 December 2026

**Project:** `spark-repairdesk` (`koytyrjtlkmxrziyjcvs`)  
**Repository branch:** `security/milestone-2-hardening`  
**Method:** read-only inspection of live PostgreSQL function definitions, ACLs and selected trigger definitions.

## Summary

The Supabase advisor reports 65 public `SECURITY DEFINER` functions executable by `authenticated`. This warning needs careful treatment: the application uses RPC functions for tenant-scoped business operations, and the advisor does not determine whether each function enforces authorization internally.

The inspected public function ACLs showed no `PUBLIC` or `anon` execute grants. The inspected definer functions set an empty function-level `search_path`, and their bodies use schema-qualified references. A catalog heuristic identified four public definer functions without the common explicit auth-marker patterns; all four were inspected individually:

| Function | Live implementation review |
|---|---|
| `configure_repairdesk_workspace(uuid,text,text[])` | Calls `private.can_configure_workspace`, which checks that the current app user is an active owner of the specified tenant. |
| `handle_new_repairdesk_user()` | Trigger function that creates a profile from the new Auth user row. Execute ACL is limited to `postgres` and `service_role`; it is not granted to `authenticated`. |
| `lookup_repair_tracking_token(text,text)` | Uses token hash and request-fingerprint validation, rate limits, revoked/expiry checks, and an allowlisted ticket projection. Execute ACL is limited to `postgres` and `service_role`; it is not granted to `authenticated`. |
| `tenant_has_module(uuid,text)` | Delegates to `private.tenant_has_module`, which verifies the current app user has active membership in the requested tenant before returning module state. |

Selected high-impact functions were also inspected:

- `create_repair_ticket` verifies the current app user and calls `private.can_manage_repairs(tenant, branch)` before writing.
- `create_repairdesk_workspace` requires an authenticated app identity, validates business/module inputs, and creates the caller as tenant owner.
- `accept_tenant_invitation` requires a verified Firebase email, validates the hashed invitation token, checks invitation expiry/status/email ownership, and enforces team capacity.
- Founder-only payment reconciliation, plan editing, and operator-role management functions call `private.is_platform_operator(array['owner'])` before privileged writes.

## Important limitation

This was a focused review of selected functions plus a catalog heuristic, not a complete line-by-line review of all 65 functions. It does not justify bulk grant changes or treating the advisor warning as fully resolved. Continue reviewing each exposed RPC and its caller, including branch/tenant authorization, argument validation, side effects and audit behavior.

## Complete catalog inventory triage

A fresh live catalog query on 26 December 2026 returned 65 public `SECURITY DEFINER` function signatures executable by `authenticated`. All 65 have an empty function-level `search_path`. A static source-pattern inventory found:

- 24 definitions containing the `private.is_platform_operator` guard.
- 40 definitions containing tenant/branch authorization helpers or wrappers.
- 5 definitions containing a recipient-owned notification update predicate.
- 34 definitions delegate authorization to private helper functions.
- 39 definitions contain row-write operations.

These categories overlap. A second negative-pattern query returned **zero** functions without any recognized identity, tenant/branch, operator, active-tenant delegation, or recipient-ownership authorization pattern. Wrapper functions were traced to their guarded overloads/private helpers. This is a static inventory, not proof of semantic correctness or a substitute for adversarial runtime tests.

## Cross-tenant and role-test coverage already present

The disposable-database test suite includes:
- Firebase identity bridge tests that provision two unrelated Firebase users and assert the second user cannot read the first tenant, its subscription, or platform payment attempts.
- Founder governance tests that restrict operator appointment/revocation and prevent an ordinary admin from granting owner privileges.
- Platform support/billing tests that enforce separation between support, billing, and ordinary authenticated users.
- Repair tracking tests that exercise distinct tenants and branch membership, and deny browser execution of the private lookup RPC.

The new support-table-grant test adds 44 explicit pgTAP assertions for `anon`/`authenticated` table privileges and retained guarded RPC execution.

**Remaining review limitation:** The catalog and test inventory substantially broadens the review, but not every one of the 65 function bodies has had a separate manual line-by-line review. Do not describe the advisor warning as fully resolved until that review and the current-head CI run are complete.

## Recommended next actions

1. Complete the function-by-function authorization matrix for all authenticated-executable public RPCs.
2. Add adversarial SQL tests for cross-tenant and cross-branch calls against the high-impact RPCs.
3. Confirm the server-side application calls only the intended RPCs and does not rely on broad function grants.
4. Prepare a narrowly scoped grant migration only for functions proven to be overexposed; test it on a disposable database before any production approval.

No live database objects, grants, policies, function definitions or data were changed during this review.
