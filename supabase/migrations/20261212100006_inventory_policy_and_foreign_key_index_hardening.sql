-- Remove redundant supplier SELECT policy and add covering indexes for new foreign keys.
drop policy if exists "Inventory managers can manage suppliers" on public.inventory_suppliers;
create policy "Inventory managers can create suppliers" on public.inventory_suppliers for insert to authenticated
with check ((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','storekeeper'])));
create policy "Inventory managers can update suppliers" on public.inventory_suppliers for update to authenticated
using ((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','storekeeper'])))
with check ((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','storekeeper'])));
create policy "Inventory managers can delete suppliers" on public.inventory_suppliers for delete to authenticated
using ((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','storekeeper'])));
create index branch_stock_tenant_product_idx on public.branch_stock(tenant_id,product_id);
create index inventory_products_created_by_idx on public.inventory_products(created_by);
create index repair_ticket_parts_added_by_idx on public.repair_ticket_parts(added_by);
create index repair_ticket_parts_tenant_branch_idx on public.repair_ticket_parts(tenant_id,branch_id);
create index repair_ticket_parts_tenant_product_idx on public.repair_ticket_parts(tenant_id,product_id);
create index stock_movements_performed_by_idx on public.stock_movements(performed_by);
create index stock_movements_tenant_ticket_idx on public.stock_movements(tenant_id,repair_ticket_id);
