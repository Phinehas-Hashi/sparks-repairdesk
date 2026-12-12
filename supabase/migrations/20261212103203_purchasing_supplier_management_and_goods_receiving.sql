-- Purchasing, partial goods receiving and supplier payable ledger.
-- This migration was applied to the isolated Spark RepairDesk Supabase project.
alter table public.inventory_suppliers add column payment_terms text, add column updated_at timestamptz not null default now();
create table public.purchase_orders (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete restrict,
 branch_id uuid not null, supplier_id uuid not null, order_number text not null,
 status text not null default 'submitted' check(status in ('submitted','partially_received','received','cancelled')),
 supplier_reference text, notes text, subtotal numeric(12,2) not null default 0 check(subtotal>=0),
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(tenant_id,id), unique(tenant_id,order_number),
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
 foreign key(tenant_id,supplier_id) references public.inventory_suppliers(tenant_id,id) on delete restrict
);
create table public.purchase_order_items (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null, purchase_order_id uuid not null, product_id uuid not null,
 quantity_ordered numeric(12,2) not null check(quantity_ordered>0), quantity_received numeric(12,2) not null default 0 check(quantity_received>=0 and quantity_received<=quantity_ordered),
 unit_cost numeric(12,2) not null check(unit_cost>=0), line_total numeric(12,2) generated always as (quantity_ordered*unit_cost) stored,
 created_at timestamptz not null default now(), unique(tenant_id,id),
 foreign key(tenant_id,purchase_order_id) references public.purchase_orders(tenant_id,id) on delete restrict,
 foreign key(tenant_id,product_id) references public.inventory_products(tenant_id,id) on delete restrict
);
create table public.goods_receipts (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null, branch_id uuid not null, purchase_order_id uuid not null,
 receipt_number text not null, supplier_invoice_reference text, notes text, received_by uuid not null references auth.users(id),
 received_at timestamptz not null default now(), unique(tenant_id,id), unique(tenant_id,receipt_number),
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
 foreign key(tenant_id,purchase_order_id) references public.purchase_orders(tenant_id,id) on delete restrict
);
create table public.goods_receipt_items (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null, goods_receipt_id uuid not null, purchase_order_item_id uuid not null,
 product_id uuid not null, quantity_received numeric(12,2) not null check(quantity_received>0), unit_cost numeric(12,2) not null check(unit_cost>=0),
 discrepancy_note text, stock_movement_id uuid not null unique references public.stock_movements(id) on delete restrict, created_at timestamptz not null default now(),
 foreign key(tenant_id,goods_receipt_id) references public.goods_receipts(tenant_id,id) on delete restrict,
 foreign key(tenant_id,purchase_order_item_id) references public.purchase_order_items(tenant_id,id) on delete restrict,
 foreign key(tenant_id,product_id) references public.inventory_products(tenant_id,id) on delete restrict
);
create table public.supplier_ledger_entries (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null, supplier_id uuid not null, branch_id uuid,
 purchase_order_id uuid, goods_receipt_id uuid, entry_type text not null check(entry_type in ('goods_received','payment','credit_note','debit_note')),
 debit numeric(12,2) not null default 0 check(debit>=0), credit numeric(12,2) not null default 0 check(credit>=0),
 payment_method text check(payment_method is null or payment_method in ('cash','mpesa','card','bank_transfer')),
 reference text, notes text, created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 check ((debit>0 and credit=0) or (credit>0 and debit=0)),
 foreign key(tenant_id,supplier_id) references public.inventory_suppliers(tenant_id,id) on delete restrict,
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
 foreign key(tenant_id,purchase_order_id) references public.purchase_orders(tenant_id,id) on delete restrict,
 foreign key(tenant_id,goods_receipt_id) references public.goods_receipts(tenant_id,id) on delete restrict
);
create sequence public.purchase_order_seq;
create sequence public.goods_receipt_seq;
create index purchase_orders_tenant_branch_date_idx on public.purchase_orders(tenant_id,branch_id,created_at desc);
create index purchase_orders_supplier_idx on public.purchase_orders(tenant_id,supplier_id,created_at desc);
create index purchase_order_items_order_idx on public.purchase_order_items(tenant_id,purchase_order_id);
create index goods_receipts_order_idx on public.goods_receipts(tenant_id,purchase_order_id,received_at desc);
create index goods_receipt_items_po_item_idx on public.goods_receipt_items(tenant_id,purchase_order_item_id);
create index supplier_ledger_supplier_date_idx on public.supplier_ledger_entries(tenant_id,supplier_id,created_at desc);
create index supplier_ledger_branch_idx on public.supplier_ledger_entries(tenant_id,branch_id,created_at desc);
alter table public.purchase_orders enable row level security; alter table public.purchase_order_items enable row level security;
alter table public.goods_receipts enable row level security; alter table public.goods_receipt_items enable row level security; alter table public.supplier_ledger_entries enable row level security;
alter table public.purchase_orders force row level security; alter table public.purchase_order_items force row level security;
alter table public.goods_receipts force row level security; alter table public.goods_receipt_items force row level security; alter table public.supplier_ledger_entries force row level security;
create policy "Staff read accessible purchase orders" on public.purchase_orders for select to authenticated using ((select private.can_access_branch(tenant_id,branch_id)));
create policy "Staff read purchase order items" on public.purchase_order_items for select to authenticated using (exists(select 1 from public.purchase_orders po where po.tenant_id=purchase_order_items.tenant_id and po.id=purchase_order_items.purchase_order_id));
create policy "Staff read goods receipts" on public.goods_receipts for select to authenticated using ((select private.can_access_branch(tenant_id,branch_id)));
create policy "Staff read goods receipt items" on public.goods_receipt_items for select to authenticated using (exists(select 1 from public.goods_receipts gr where gr.tenant_id=goods_receipt_items.tenant_id and gr.id=goods_receipt_items.goods_receipt_id));
create policy "Staff read supplier ledger at accessible branch" on public.supplier_ledger_entries for select to authenticated using (branch_id is not null and (select private.can_access_branch(tenant_id,branch_id)));
grant select on public.purchase_orders,public.purchase_order_items,public.goods_receipts,public.goods_receipt_items,public.supplier_ledger_entries to authenticated;
revoke insert,update,delete on public.purchase_orders,public.purchase_order_items,public.goods_receipts,public.goods_receipt_items,public.supplier_ledger_entries from anon,authenticated;
revoke all on sequence public.purchase_order_seq,public.goods_receipt_seq from public,anon,authenticated;

create or replace function public.create_repairdesk_purchase_order(p_tenant_id uuid,p_branch_id uuid,p_supplier_id uuid,p_items jsonb,p_supplier_reference text default null,p_notes text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_role text; v_order_id uuid:=gen_random_uuid(); v_number text; v_item jsonb; v_product uuid; v_qty numeric; v_cost numeric; v_total numeric:=0; v_count integer:=0;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select tm.role into v_role from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
 if v_role not in ('owner','admin','branch_manager','storekeeper') or not private.can_access_branch(p_tenant_id,p_branch_id) then raise exception 'You cannot create purchase orders for this branch' using errcode='42501'; end if;
 if not exists(select 1 from public.inventory_suppliers s where s.id=p_supplier_id and s.tenant_id=p_tenant_id and s.is_active) then raise exception 'Supplier not found or inactive' using errcode='P0002'; end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 or jsonb_array_length(p_items)>100 then raise exception 'Add between 1 and 100 purchase lines' using errcode='22023'; end if;
 v_number:='PO-'||to_char(timezone('Africa/Nairobi',now()),'YYMMDD')||'-'||lpad(nextval('public.purchase_order_seq')::text,6,'0');
 insert into public.purchase_orders(id,tenant_id,branch_id,supplier_id,order_number,supplier_reference,notes,created_by) values(v_order_id,p_tenant_id,p_branch_id,p_supplier_id,v_number,left(p_supplier_reference,120),left(p_notes,1000),v_user);
 for v_item in select value from jsonb_array_elements(p_items) loop
  if jsonb_typeof(v_item)<>'object' then raise exception 'Invalid purchase line' using errcode='22023'; end if;
  v_product:=(v_item->>'product_id')::uuid; v_qty:=(v_item->>'quantity')::numeric; v_cost:=(v_item->>'unit_cost')::numeric;
  if v_qty<=0 or v_cost<0 then raise exception 'Invalid quantity or unit cost' using errcode='22023'; end if;
  if not exists(select 1 from public.inventory_products p where p.id=v_product and p.tenant_id=p_tenant_id and p.is_active) then raise exception 'Product not found or inactive' using errcode='P0002'; end if;
  insert into public.purchase_order_items(tenant_id,purchase_order_id,product_id,quantity_ordered,unit_cost) values(p_tenant_id,v_order_id,v_product,v_qty,v_cost);
  v_total:=v_total+(v_qty*v_cost); v_count:=v_count+1;
 end loop;
 if v_count=0 then raise exception 'No valid purchase lines' using errcode='22023'; end if;
 update public.purchase_orders set subtotal=v_total where id=v_order_id and tenant_id=p_tenant_id; return v_order_id;
end; $$;

create or replace function public.receive_repairdesk_purchase(p_tenant_id uuid,p_purchase_order_id uuid,p_items jsonb,p_supplier_invoice_reference text default null,p_notes text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_role text; v_po public.purchase_orders%rowtype; v_receipt uuid:=gen_random_uuid(); v_receipt_no text; v_item jsonb; v_line public.purchase_order_items%rowtype; v_qty numeric; v_cost numeric; v_movement uuid; v_total numeric:=0; v_any boolean:=false; v_remaining boolean;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select tm.role into v_role from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
 if v_role not in ('owner','admin','branch_manager','storekeeper') then raise exception 'You cannot receive purchases' using errcode='42501'; end if;
 select * into v_po from public.purchase_orders po where po.id=p_purchase_order_id and po.tenant_id=p_tenant_id for update;
 if not found or v_po.status not in ('submitted','partially_received') or not private.can_access_branch(p_tenant_id,v_po.branch_id) then raise exception 'Purchase order is unavailable for receiving' using errcode='22023'; end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 or jsonb_array_length(p_items)>100 then raise exception 'Add received quantities' using errcode='22023'; end if;
 v_receipt_no:='GR-'||to_char(timezone('Africa/Nairobi',now()),'YYMMDD')||'-'||lpad(nextval('public.goods_receipt_seq')::text,6,'0');
 insert into public.goods_receipts(id,tenant_id,branch_id,purchase_order_id,receipt_number,supplier_invoice_reference,notes,received_by) values(v_receipt,p_tenant_id,v_po.branch_id,v_po.id,v_receipt_no,left(p_supplier_invoice_reference,120),left(p_notes,1000),v_user);
 for v_item in select value from jsonb_array_elements(p_items) loop
  select * into v_line from public.purchase_order_items poi where poi.id=(v_item->>'purchase_order_item_id')::uuid and poi.tenant_id=p_tenant_id and poi.purchase_order_id=v_po.id for update;
  if not found then raise exception 'Purchase order line not found' using errcode='P0002'; end if;
  v_qty:=(v_item->>'quantity_received')::numeric; v_cost:=coalesce(nullif(v_item->>'unit_cost','')::numeric,v_line.unit_cost);
  if v_qty<=0 or v_qty>(v_line.quantity_ordered-v_line.quantity_received) or v_cost<0 then raise exception 'Received quantity exceeds outstanding order quantity or cost is invalid' using errcode='22023'; end if;
  insert into public.branch_stock(tenant_id,branch_id,product_id,quantity) values(p_tenant_id,v_po.branch_id,v_line.product_id,0) on conflict do nothing;
  update public.branch_stock set quantity=quantity+v_qty,updated_at=now() where tenant_id=p_tenant_id and branch_id=v_po.branch_id and product_id=v_line.product_id;
  insert into public.stock_movements(tenant_id,branch_id,product_id,movement_type,quantity_delta,unit_cost,reference,notes,performed_by) values(p_tenant_id,v_po.branch_id,v_line.product_id,'purchase_receipt',v_qty,v_cost,v_receipt_no,'Goods receipt for '||v_po.order_number,v_user) returning id into v_movement;
  insert into public.goods_receipt_items(tenant_id,goods_receipt_id,purchase_order_item_id,product_id,quantity_received,unit_cost,discrepancy_note,stock_movement_id) values(p_tenant_id,v_receipt,v_line.id,v_line.product_id,v_qty,v_cost,left(v_item->>'discrepancy_note',500),v_movement);
  update public.purchase_order_items set quantity_received=quantity_received+v_qty where id=v_line.id;
  update public.inventory_products set cost_price=v_cost,updated_at=now() where id=v_line.product_id and tenant_id=p_tenant_id;
  v_total:=v_total+(v_qty*v_cost); v_any:=true;
 end loop;
 if not v_any then raise exception 'No received quantities supplied' using errcode='22023'; end if;
 select exists(select 1 from public.purchase_order_items poi where poi.purchase_order_id=v_po.id and poi.tenant_id=p_tenant_id and poi.quantity_received<poi.quantity_ordered) into v_remaining;
 update public.purchase_orders set status=case when v_remaining then 'partially_received' else 'received' end,updated_at=now() where id=v_po.id;
 insert into public.supplier_ledger_entries(tenant_id,supplier_id,branch_id,purchase_order_id,goods_receipt_id,entry_type,debit,credit,reference,notes,created_by) values(p_tenant_id,v_po.supplier_id,v_po.branch_id,v_po.id,v_receipt,'goods_received',0,v_total,v_receipt_no,left(p_notes,1000),v_user);
 return v_receipt;
end; $$;

create or replace function public.record_repairdesk_supplier_payment(p_tenant_id uuid,p_supplier_id uuid,p_branch_id uuid,p_amount numeric,p_method text,p_reference text default null,p_notes text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_role text; v_id uuid; v_balance numeric;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select tm.role into v_role from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
 if v_role not in ('owner','admin','branch_manager','accountant') or not private.can_access_branch(p_tenant_id,p_branch_id) then raise exception 'You cannot record supplier payments' using errcode='42501'; end if;
 if p_amount is null or p_amount<=0 or p_method not in ('cash','mpesa','card','bank_transfer') then raise exception 'Invalid supplier payment' using errcode='22023'; end if;
 if not exists(select 1 from public.inventory_suppliers s where s.id=p_supplier_id and s.tenant_id=p_tenant_id) then raise exception 'Supplier not found' using errcode='P0002'; end if;
 select coalesce(sum(le.credit-le.debit),0) into v_balance from public.supplier_ledger_entries le where le.tenant_id=p_tenant_id and le.supplier_id=p_supplier_id;
 if p_amount>v_balance then raise exception 'Payment exceeds outstanding supplier balance' using errcode='22023'; end if;
 insert into public.supplier_ledger_entries(tenant_id,supplier_id,branch_id,entry_type,debit,credit,payment_method,reference,notes,created_by) values(p_tenant_id,p_supplier_id,p_branch_id,'payment',p_amount,0,p_method,left(p_reference,120),left(p_notes,1000),v_user) returning id into v_id;
 return v_id;
end; $$;
revoke all on function public.create_repairdesk_purchase_order(uuid,uuid,uuid,jsonb,text,text) from public,anon;
revoke all on function public.receive_repairdesk_purchase(uuid,uuid,jsonb,text,text) from public,anon;
revoke all on function public.record_repairdesk_supplier_payment(uuid,uuid,uuid,numeric,text,text,text) from public,anon;
grant execute on function public.create_repairdesk_purchase_order(uuid,uuid,uuid,jsonb,text,text) to authenticated;
grant execute on function public.receive_repairdesk_purchase(uuid,uuid,jsonb,text,text) to authenticated;
grant execute on function public.record_repairdesk_supplier_payment(uuid,uuid,uuid,numeric,text,text,text) to authenticated;
comment on table public.supplier_ledger_entries is 'Append-only supplier payable ledger: goods received add credits (liability); payments and credit notes reduce balances via debits.';
comment on table public.goods_receipt_items is 'Immutable receipt line snapshots linked to append-only stock movements.';
