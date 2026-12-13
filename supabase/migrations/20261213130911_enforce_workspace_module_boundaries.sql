-- Enforce workspace module entitlements at the database boundary.
-- Restrictive RLS policies cover direct Data API access; triggers cover SECURITY DEFINER RPC writes.
begin;

create or replace function private.enforce_tenant_module_boundary()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
declare
  v_tenant_id uuid;
  v_allowed boolean := false;
  v_module text;
begin
  if tg_op='DELETE' then
    v_tenant_id := old.tenant_id;
  else
    v_tenant_id := new.tenant_id;
  end if;

  if v_tenant_id is null then
    raise exception 'Workspace context is required' using errcode='42501';
  end if;

  if tg_table_name in ('repair_tickets','repair_ticket_events','repair_ticket_parts') then
    v_allowed := private.tenant_has_module(v_tenant_id,'repairs');
  elsif tg_table_name='stock_movements' then
    v_module := case when (case when tg_op='DELETE' then old.movement_type else new.movement_type end)='repair_use' then 'repairs' else null end;
    if v_module='repairs' then
      v_allowed := private.tenant_has_module(v_tenant_id,'repairs');
    else
      v_allowed := private.tenant_has_module(v_tenant_id,'retail')
        or private.tenant_has_module(v_tenant_id,'electronics');
    end if;
  elsif tg_table_name='branch_stock' then
    v_allowed := private.tenant_has_module(v_tenant_id,'repairs')
      or private.tenant_has_module(v_tenant_id,'retail')
      or private.tenant_has_module(v_tenant_id,'electronics');
  else
    v_allowed := private.tenant_has_module(v_tenant_id,'retail')
      or private.tenant_has_module(v_tenant_id,'electronics');
  end if;

  if not coalesce(v_allowed,false) then
    raise exception 'Workspace module access denied' using errcode='42501';
  end if;

  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;

revoke all on function private.enforce_tenant_module_boundary() from public,anon,authenticated;

-- RLS restrictive policies require both tenant membership (existing permissive policies)
-- and the matching module entitlement for all authenticated reads and writes.
create policy "module boundary repairs tickets"
on public.repair_tickets as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'repairs')))
with check ((select private.tenant_has_module(tenant_id,'repairs')));

create policy "module boundary repair events"
on public.repair_ticket_events as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'repairs')))
with check ((select private.tenant_has_module(tenant_id,'repairs')));

create policy "module boundary repair parts"
on public.repair_ticket_parts as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'repairs')))
with check ((select private.tenant_has_module(tenant_id,'repairs')));

create policy "module boundary inventory products read"
on public.inventory_products as restrictive for select to authenticated
using ((select private.tenant_has_module(tenant_id,'repairs') or private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));
create policy "module boundary inventory products insert"
on public.inventory_products as restrictive for insert to authenticated
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));
create policy "module boundary inventory products update"
on public.inventory_products as restrictive for update to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));
create policy "module boundary inventory products delete"
on public.inventory_products as restrictive for delete to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary inventory suppliers"
on public.inventory_suppliers as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary branch stock"
on public.branch_stock as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'repairs') or private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'repairs') or private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary stock movements"
on public.stock_movements as restrictive for all to authenticated
using ((select case when movement_type='repair_use'
  then private.tenant_has_module(tenant_id,'repairs')
  else private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics') end))
with check ((select case when movement_type='repair_use'
  then private.tenant_has_module(tenant_id,'repairs')
  else private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics') end));

create policy "module boundary sales"
on public.sales as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary sale items"
on public.sale_items as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary sale payments"
on public.sale_payments as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary sale returns"
on public.sale_returns as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary sale return items"
on public.sale_return_items as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary purchase orders"
on public.purchase_orders as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary purchase order items"
on public.purchase_order_items as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary goods receipts"
on public.goods_receipts as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary goods receipt items"
on public.goods_receipt_items as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

create policy "module boundary supplier ledger"
on public.supplier_ledger_entries as restrictive for all to authenticated
using ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')))
with check ((select private.tenant_has_module(tenant_id,'retail') or private.tenant_has_module(tenant_id,'electronics')));

-- Protect SECURITY DEFINER RPCs that write through these tables.
create trigger enforce_module_repair_tickets before insert or update or delete on public.repair_tickets
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_repair_events before insert or update or delete on public.repair_ticket_events
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_repair_parts before insert or update or delete on public.repair_ticket_parts
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_inventory_products before insert or update or delete on public.inventory_products
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_inventory_suppliers before insert or update or delete on public.inventory_suppliers
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_branch_stock before insert or update or delete on public.branch_stock
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_stock_movements before insert or update or delete on public.stock_movements
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_sales before insert or update or delete on public.sales
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_sale_items before insert or update or delete on public.sale_items
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_sale_payments before insert or update or delete on public.sale_payments
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_sale_returns before insert or update or delete on public.sale_returns
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_sale_return_items before insert or update or delete on public.sale_return_items
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_purchase_orders before insert or update or delete on public.purchase_orders
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_purchase_order_items before insert or update or delete on public.purchase_order_items
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_goods_receipts before insert or update or delete on public.goods_receipts
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_goods_receipt_items before insert or update or delete on public.goods_receipt_items
for each row execute function private.enforce_tenant_module_boundary();
create trigger enforce_module_supplier_ledger before insert or update or delete on public.supplier_ledger_entries
for each row execute function private.enforce_tenant_module_boundary();

commit;
