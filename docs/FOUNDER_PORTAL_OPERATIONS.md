# Founder Portal Operations

This document describes the founder-only controls introduced by the founder portal completion pull request.

## Access model

- Founder pages are protected by the private Firebase session and the current_platform_operator_role() check.
- The founder portal requires the owner platform role.
- Platform operator records are separate from tenant membership and shop employee roles.
- The operator management workflow can appoint only support and billing roles. It cannot create another owner or change an existing owner.
- A target Firebase account must have signed into RepairDesk at least once so its verified Firebase UID is already mapped to an internal application UUID.
- Revoking platform operator access does not delete the user's Firebase account, internal profile, tenant memberships, or business data.

## Operator administration

The owner-only RPCs are:

- platform_founder_operator_roster()
- platform_founder_set_operator(p_firebase_uid, p_operator_role)
- platform_founder_revoke_operator(p_firebase_uid)

All functions derive the actor from the verified Firebase JWT mapping. Callers cannot supply their own actor UUID. The server actions also check the founder role before invoking the RPCs.

## Audit ledger

Privileged operator changes are written to private.platform_audit_events. The table has RLS enabled and grants no direct table access to application roles. Founder reads go through platform_founder_audit_events(p_limit, p_search), which is owner-gated.

Audit records capture the actor, action, entity, summary, before state, after state and timestamp. The application exposes no edit or delete operation for audit records.

## Release safeguards

- The governance migration and its pgTAP tests are part of this review branch only.
- Do not apply the migration to the hosted RepairDesk database until the founder portal PR is approved for release.
- Do not merge this PR or trigger a production deployment during the founder portal work phase.
- Do not place service-role credentials or Firebase service-account secrets in client components.
- Shop roles and tenant membership never grant platform operator privileges.

## Current limitations

- Support and billing administrators have a dedicated /admin workspace. They can read only their own notifications in their assigned category. They do not have access to the owner-only business directory, audit ledger, operator roster or founder settings.
- The founder portal currently presents read-only tenant and subscription inspection. Suspension, impersonation, refunds and billing adjustments remain disabled until their own audited workflows are designed and tested.
- Support case intake, invoice reconciliation, refunds and global runtime configuration are not represented as live controls until their underlying scoped workflows and audit policies exist.
