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

## Recommended next actions

1. Complete the function-by-function authorization matrix for all authenticated-executable public RPCs.
2. Add adversarial SQL tests for cross-tenant and cross-branch calls against the high-impact RPCs.
3. Confirm the server-side application calls only the intended RPCs and does not rely on broad function grants.
4. Prepare a narrowly scoped grant migration only for functions proven to be overexposed; test it on a disposable database before any production approval.

No live database objects, grants, policies, function definitions or data were changed during this review.
