# Business Workspace Notifications

## Scope

The business notification inbox is available at `/workspace/notifications`. It is a tenant-scoped inbox for operational and account events. Notifications are not a substitute for the underlying repair, sale, inventory, billing or support records.

## Categories and event sources

| Category | Event source | Intended recipients |
|---|---|---|
| Repairs | New repair ticket and repair status changes | Active members of the ticket branch, plus tenant owners/admins |
| Sales | Completed sale creation | Active members of the sale branch, plus tenant owners/admins |
| Inventory | Branch stock reaches or crosses the configured reorder threshold | Active members of the stock branch, plus tenant owners/admins |
| Billing | Invoice and subscription status changes | Active tenant owners/admins |
| Support | Tenant support case status changes | Active tenant owners/admins |
| Team | A non-owner team member joins or becomes active | Active tenant owners/admins |
| System | Reserved for platform-generated business notices | Explicitly selected recipients |

## Access and data controls

- Each notification is tied to one tenant and one recipient. The recipient must be an active tenant member.
- Branch-scoped events are delivered only to members assigned to that branch, plus tenant owners/admins.
- Billing, support and team events are owner/admin-only.
- Row-level security enforces tenant and recipient isolation; branch-scoped rows also require branch access.
- Authenticated users may update only `read_at` and `archived_at`; they cannot change notification content, recipient, severity, metadata or action URL.
- Notification fan-out runs inside database triggers/private functions. Client code cannot create arbitrary notifications.
- Action URLs are restricted to internal `/workspace/` paths. Metadata should contain record identifiers and event facts only, never secrets or authentication tokens.

## Inbox behavior

- Filters: All, Unread, Repairs, Sales, Inventory, Billing, Team, Support and System.
- Users can mark one notification or all of their own notifications as read.
- Realtime events refresh the inbox and unread indicators; the page also supports manual refresh.
- Opening an action URL takes the user to the relevant authenticated workspace page, where the underlying record's own permissions still apply.

## Regression coverage

The SQL suite `supabase/tests/business_workspace_notifications.test.sql` covers repair intake, sales, low-stock threshold crossing, invoice status, subscription status, support status, team joins, branch-scoped recipient delivery, read-state column permissions and mark-all-read behavior.

Run the full repository CI before merging. After production deployment, test the inbox with an owner/admin, a branch-assigned member and a member without access to the event branch. Confirm unread counts, Realtime refresh, action routing and tenant isolation.
