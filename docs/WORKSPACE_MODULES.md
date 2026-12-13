# Workspace and module architecture

## Workspace model

RepairDesk uses one tenant per business workspace. A workspace has one primary business type and can enable additional operational modules without creating a separate application or database.

Supported primary business types:

| Business type | Required primary module |
| --- | --- |
| `repair_shop` | `repairs` |
| `retail_shop` | `retail` |
| `electronics_shop` | `electronics` |

Supported modules are `repairs`, `retail`, and `electronics`. The primary module must always be enabled. Other modules are optional.

Customers, staff, branches, inventory, POS, payments, receipts, finance, reports, notifications, and billing remain shared platform capabilities. Their availability is controlled by the workspace, role, branch membership, and module configuration where relevant.

## Identity and authorization

- Firebase remains the authentication provider.
- `private.current_app_user_id()` resolves the verified Firebase identity to the internal application UUID.
- A selected workspace is a convenience, not an authorization grant.
- Every protected server request must revalidate the user's active membership in the selected tenant.
- Module access requires both active tenant membership and an enabled module.
- Hiding a navigation item is not a security boundary. Server actions, route handlers, RPCs, and RLS policies must enforce access.
- Browser roles cannot directly insert, update, or delete `public.tenant_modules`; workspace creation and configuration use restricted RPC functions.

## Existing workspaces

Existing tenants are intentionally left with a null `business_type` and `legacy_pending` configuration status. Their business type is not inferred from a display name or from a small sample of operational records.

During the transition, legacy workspaces retain their existing repairs and retail capabilities. Electronics is not silently enabled. An owner must explicitly classify the workspace and choose its modules before the new module restrictions are applied to that workspace.

No existing customer, repair, sale, inventory, finance, staff, branch, or payment record is deleted or rewritten by the workspace foundation migration.

## Workspace selection behavior

The application must resolve active memberships from the database:

1. No active membership: show business onboarding.
2. One active membership: select it automatically.
3. Multiple active memberships: require an explicit workspace selection.
4. A saved selection must be checked against the current user's active membership on every protected request.
5. Suspended or removed memberships must be rejected.

The current application still contains first-membership selection in several server-rendered routes and database RPCs. Those must be replaced with explicit workspace context before multi-workspace support is considered complete.

## Database foundation

The additive workspace migration introduces:

- `tenants.business_type`
- `tenants.workspace_configuration_status`
- `public.tenant_modules`
- `private.tenant_has_module(tenant_id, module_code)`
- `public.create_repairdesk_workspace(...)`
- `public.configure_repairdesk_workspace(...)`

The module table is RLS-protected and read-only to authenticated browser roles. Privileged writes are performed through owner-authorized functions.

## Verification requirements

Before release, test:

- New repair, retail, and electronics workspace defaults.
- Primary module cannot be disabled.
- Optional modules can be enabled or disabled.
- Existing workspaces retain their current records and legacy capabilities.
- An owner can explicitly classify a legacy workspace.
- A user cannot read or configure another tenant's modules.
- A suspended or removed membership cannot select a workspace.
- A disabled module is denied at server and database boundaries.
- Multiple active memberships require an explicit selection.
- All existing first-membership RPC and page-resolution paths use explicit tenant context.
