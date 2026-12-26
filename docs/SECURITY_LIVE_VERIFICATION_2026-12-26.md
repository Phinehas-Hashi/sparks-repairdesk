# Spark Fix Live Security Verification — 26 December 2026

**Repository:** `Phinehas-Hashi/sparks-repairdesk`  
**Working branch:** `security/milestone-2-hardening`  
**Supabase project:** `spark-repairdesk` (`koytyrjtlkmxrziyjcvs`)  
**Scope:** read-only verification of the connected production Supabase project and GitHub CI.  
**Change control:** no production SQL, migrations, Auth settings, deployment, or merge was performed.

## Verified project access and health

- Supabase project metadata reports `ACTIVE_HEALTHY`.
- Database metadata reports PostgreSQL 17.12 in `ap-south-1`.
- Read-only database access is working.
- Applied migration history is readable.
- The live project lists 48 tables in the `public` schema; RLS is enabled on every listed table.
- The project migration history is now accessible, resolving the live-inspection blocker recorded in the initial audit.

## Supabase security advisor findings

The live security check completed and reported:

1. **Leaked password protection disabled** — warning. Enable through Supabase Auth security settings after confirming the intended user experience and rollout.
2. **65 authenticated SECURITY DEFINER execution warnings** — warning. The advisor flags signed-in execution of privileged functions. This is not, by itself, proof of an exploitable authorization flaw; each function must be reviewed for internal tenant/role checks and intended application use before changing grants.
3. **14 RLS-enabled tables without policies** — informational. A follow-up public-schema grant inspection found seven public RLS-enabled tables without policies. Four had no direct `anon` or `authenticated` table privileges; the three platform support audit/case tables had broad direct grants and are the target of the new revocation migration. The remaining advisor findings include non-public/private-schema tables; do not add permissive policies merely to silence the advisor.

## Read-only privilege and function inspection

A catalog query confirmed:

- 67 public function signatures are executable by `authenticated`; 65 of these are `SECURITY DEFINER`.
- No `PUBLIC` or `anon` execute grants appeared in the inspected public-function ACLs.
- The inspected `SECURITY DEFINER` functions have an empty function-level `search_path` setting. This is a restrictive configuration, but function bodies still need review to confirm that referenced objects are schema-qualified and that authorization is enforced internally.
- `postgres` and `service_role` have the expected broad execution rights in the inspected catalog output.

**Do not bulk-revoke authenticated execution.** The application uses database RPCs for operational workflows. First map each RPC to its server/client call sites, inspect its body, verify its authorization checks, and then create a narrowly scoped grant migration only for confirmed excess privileges.

## GitHub CI verification

The security branch currently contains 11 commits ahead of `main` and zero commits behind. Draft PR #19 remains open and unmerged. CodeQL and RepairDesk CI previously passed on earlier commits. On the current head, the CodeQL run and RepairDesk CI rerun are still in progress. The earlier database run applied every migration successfully, including the support-table grant revocation, but its new pgTAP test initially failed because it lacked a test plan. That test has since been corrected with 44 planned assertions and is being rerun on the current branch head.

CI success on an earlier commit does not replace current-head validation or production end-to-end tenant-isolation tests.

## Next remediation sequence

1. Complete the remaining manual line-by-line review of authenticated-executable `SECURITY DEFINER` functions and map each to application call sites. A catalog scan found no function lacking a recognized identity, tenant/branch, operator, active-tenant delegation, or recipient-ownership guard pattern; this is triage evidence, not semantic proof.
2. Add adversarial two-tenant and multi-branch tests, including attempts to spoof tenant/branch IDs and escalate admin/founder privileges.
3. Review the 14 no-policy tables against their intended access model and verify schema/table grants.
4. Enable leaked-password protection after confirming the Auth rollout.
5. Add production-safe verification for Firebase JWT integration and repair-tracking runtime behavior.
6. Keep PR #19 draft and production unchanged until the high-priority gates are satisfied and the user explicitly approves merge/deployment.

## Safety note

All Supabase checks in this report were read-only. No live database settings, grants, policies, functions, tables, or data were changed.
