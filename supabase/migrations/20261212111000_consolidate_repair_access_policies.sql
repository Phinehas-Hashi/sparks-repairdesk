-- Consolidate role-specific ticket and event policies to avoid duplicate permissive policies.
drop policy if exists "Cashiers can record collection for accessible tickets" on public.repair_tickets;
drop policy if exists "Repair staff can update accessible repair tickets" on public.repair_tickets;
drop policy if exists "Authorized staff can update repair tickets" on public.repair_tickets;
create policy "Authorized staff can update repair tickets"
on public.repair_tickets for update to authenticated
using ((select private.can_manage_repairs(tenant_id,branch_id)) or ((select private.has_tenant_role(tenant_id,array['cashier'])) and (select private.can_access_branch(tenant_id,branch_id))))
with check ((select private.can_manage_repairs(tenant_id,branch_id)) or ((select private.has_tenant_role(tenant_id,array['cashier'])) and (select private.can_access_branch(tenant_id,branch_id))));

drop policy if exists "Cashiers can record ticket collection events" on public.repair_ticket_events;
drop policy if exists "Repair staff can add current-state ticket events" on public.repair_ticket_events;
drop policy if exists "Authorized staff can add current-state ticket events" on public.repair_ticket_events;
create policy "Authorized staff can add current-state ticket events"
on public.repair_ticket_events for insert to authenticated
with check (
 changed_by=(select auth.uid())
 and exists(select 1 from public.repair_tickets t where t.id=ticket_id and t.tenant_id=repair_ticket_events.tenant_id and t.branch_id=repair_ticket_events.branch_id and t.status=repair_ticket_events.to_status)
 and ((select private.can_manage_repairs(tenant_id,branch_id)) or (to_status='collected' and (select private.has_tenant_role(tenant_id,array['cashier'])) and (select private.can_access_branch(tenant_id,branch_id))))
);
