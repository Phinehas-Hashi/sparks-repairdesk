-- Add covering indexes for operational foreign keys identified by Supabase advisors.
create index if not exists branch_memberships_tenant_user_idx on public.branch_memberships(tenant_id,user_id);
create index if not exists repair_ticket_events_changed_by_idx on public.repair_ticket_events(changed_by);
create index if not exists repair_ticket_events_tenant_branch_idx on public.repair_ticket_events(tenant_id,branch_id);
create index if not exists repair_tickets_received_by_idx on public.repair_tickets(received_by);
create index if not exists repair_tickets_tenant_assigned_to_idx on public.repair_tickets(tenant_id,assigned_to);
create index if not exists tenant_members_invited_by_idx on public.tenant_members(invited_by);
create index if not exists tenants_created_by_idx on public.tenants(created_by);
