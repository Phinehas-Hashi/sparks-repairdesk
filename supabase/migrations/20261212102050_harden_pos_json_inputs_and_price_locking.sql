-- Harden nullable JSON inputs and lock catalogue prices while calculating checkout totals.
create or replace function public.create_repairdesk_sale(p_tenant_id uuid,p_branch_id uuid,p_customer_id uuid,p_items jsonb,p_payments jsonb,p_discount numeric default 0)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid();v_role text;v_sale_id uuid:=gen_random_uuid();v_receipt text;v_subtotal numeric(12,2):=0;v_total numeric(12,2);v_paid numeric(12,2):=0;v_item jsonb;v_product public.inventory_products%rowtype;v_qty numeric;v_price numeric;v_line numeric;v_method text;v_amount numeric;v_stock numeric;v_discount numeric:=coalesce(p_discount,0);
begin
if v_user is null then raise exception 'Authentication required' using errcode='42501';end if;
select tm.role into v_role from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
if v_role not in('owner','admin','branch_manager','receptionist','cashier') or not private.can_access_branch(p_tenant_id,p_branch_id) then raise exception 'You cannot record sales at this branch' using errcode='42501';end if;
if p_items is null or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items)=0 or jsonb_array_length(p_items)>100 then raise exception 'Add between 1 and 100 sale lines' using errcode='22023';end if;
if p_payments is null or jsonb_typeof(p_payments) is distinct from 'array' or jsonb_array_length(p_payments)>10 then raise exception 'Invalid payment details' using errcode='22023';end if;
if p_customer_id is not null and not exists(select 1 from public.customers c where c.id=p_customer_id and c.tenant_id=p_tenant_id) then raise exception 'Customer not found' using errcode='P0002';end if;
if v_discount<0 then raise exception 'Discount cannot be negative' using errcode='22023';end if;
if v_role not in('owner','admin','branch_manager') and v_discount>0 then raise exception 'Only managers can apply discounts' using errcode='42501';end if;
for v_item in select value from jsonb_array_elements(p_items) loop
if coalesce(v_item->>'product_id','') !~* '^[0-9a-f-]{36}$' then raise exception 'Invalid product' using errcode='22023';end if;
v_qty:=nullif(v_item->>'quantity','')::numeric;if v_qty is null or v_qty<=0 or v_qty>10000 then raise exception 'Invalid quantity' using errcode='22023';end if;
select * into v_product from public.inventory_products p where p.id=(v_item->>'product_id')::uuid and p.tenant_id=p_tenant_id and p.is_active for share;
if not found then raise exception 'Product unavailable' using errcode='P0002';end if;
v_price:=v_product.selling_price;v_line:=round(v_qty*v_price,2);v_subtotal:=v_subtotal+v_line;end loop;
v_subtotal:=round(v_subtotal,2);if v_discount>v_subtotal then raise exception 'Discount cannot exceed subtotal' using errcode='22023';end if;v_total:=round(v_subtotal-v_discount,2);
for v_item in select value from jsonb_array_elements(p_payments) loop v_method:=v_item->>'method';v_amount:=nullif(v_item->>'amount','')::numeric;if v_method not in('cash','mpesa','card','bank_transfer') or v_amount is null or v_amount<=0 then raise exception 'Invalid payment line' using errcode='22023';end if;v_paid:=v_paid+v_amount;end loop;
v_paid:=round(v_paid,2);if v_paid>v_total then raise exception 'Payments exceed sale total' using errcode='22023';end if;
v_receipt:='SRD-'||to_char(now() at time zone 'Africa/Nairobi','YYMMDD')||'-'||lpad(nextval('public.sale_receipt_seq')::text,6,'0');
insert into public.sales(id,tenant_id,branch_id,customer_id,receipt_number,subtotal,discount_amount,total_amount,amount_paid,payment_status,sold_by) values(v_sale_id,p_tenant_id,p_branch_id,p_customer_id,v_receipt,v_subtotal,v_discount,v_total,v_paid,case when v_paid=v_total then 'paid' when v_paid>0 then 'partially_paid' else 'unpaid' end,v_user);
for v_item in select value from jsonb_array_elements(p_items) loop select * into v_product from public.inventory_products p where p.id=(v_item->>'product_id')::uuid and p.tenant_id=p_tenant_id and p.is_active;v_qty:=(v_item->>'quantity')::numeric;v_price:=v_product.selling_price;v_line:=round(v_qty*v_price,2);
insert into public.branch_stock(tenant_id,branch_id,product_id,quantity) values(p_tenant_id,p_branch_id,v_product.id,0) on conflict do nothing;
select quantity into v_stock from public.branch_stock bs where bs.tenant_id=p_tenant_id and bs.branch_id=p_branch_id and bs.product_id=v_product.id for update;
if v_stock<v_qty then raise exception 'Insufficient stock for % (available %)',v_product.name,v_stock using errcode='22023';end if;
update public.branch_stock set quantity=quantity-v_qty,updated_at=now() where tenant_id=p_tenant_id and branch_id=p_branch_id and product_id=v_product.id;
insert into public.sale_items(tenant_id,sale_id,product_id,sku_snapshot,name_snapshot,quantity,unit_price,unit_cost,line_total) values(p_tenant_id,v_sale_id,v_product.id,v_product.sku,v_product.name,v_qty,v_price,v_product.cost_price,v_line);
insert into public.stock_movements(tenant_id,branch_id,product_id,movement_type,quantity_delta,unit_cost,sale_id,reference,performed_by) values(p_tenant_id,p_branch_id,v_product.id,'sale',-v_qty,v_product.cost_price,v_sale_id,v_receipt,v_user);end loop;
for v_item in select value from jsonb_array_elements(p_payments) loop insert into public.sale_payments(tenant_id,sale_id,method,amount,reference,received_by) values(p_tenant_id,v_sale_id,v_item->>'method',(v_item->>'amount')::numeric,left(nullif(v_item->>'reference',''),120),v_user);end loop;return v_sale_id;end;$$;
create or replace function public.record_repairdesk_sale_return(p_tenant_id uuid,p_sale_id uuid,p_items jsonb,p_reason text,p_refund_amount numeric default 0,p_refund_method text default null,p_refund_reference text default null,p_restock boolean default true)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid();v_sale public.sales%rowtype;v_role text;v_return_id uuid:=gen_random_uuid();v_item jsonb;v_sale_item public.sale_items%rowtype;v_qty numeric;v_already numeric;v_line numeric;v_return_value numeric:=0;v_paid numeric;v_refunded numeric;
begin
if v_user is null then raise exception 'Authentication required' using errcode='42501';end if;
select s.* into v_sale from public.sales s where s.id=p_sale_id and s.tenant_id=p_tenant_id for update;if not found then raise exception 'Sale not found' using errcode='P0002';end if;
select tm.role into v_role from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
if v_role not in('owner','admin','branch_manager','cashier') or not private.can_access_branch(p_tenant_id,v_sale.branch_id) then raise exception 'You cannot process returns for this sale' using errcode='42501';end if;
if v_sale.status='refunded' then raise exception 'Sale has already been fully returned' using errcode='22023';end if;
if p_items is null or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items)=0 or jsonb_array_length(p_items)>100 then raise exception 'Select items to return' using errcode='22023';end if;
if length(trim(coalesce(p_reason,'')))<3 then raise exception 'A return reason is required' using errcode='22023';end if;
if coalesce(p_refund_amount,0)<0 then raise exception 'Refund cannot be negative' using errcode='22023';end if;
if coalesce(p_refund_amount,0)>0 and (p_refund_method is null or p_refund_method not in('cash','mpesa','card','bank_transfer')) then raise exception 'Choose a valid refund method' using errcode='22023';end if;
select coalesce(sum(sp.amount),0) into v_paid from public.sale_payments sp where sp.sale_id=p_sale_id and sp.tenant_id=p_tenant_id;select coalesce(sum(sr.refund_amount),0) into v_refunded from public.sale_returns sr where sr.sale_id=p_sale_id and sr.tenant_id=p_tenant_id;
if coalesce(p_refund_amount,0)>least(v_sale.total_amount,v_paid)-v_refunded then raise exception 'Refund exceeds the amount paid or remaining refundable balance' using errcode='22023';end if;
insert into public.sale_returns(id,tenant_id,sale_id,branch_id,return_number,reason,refund_amount,refund_method,refund_reference,restock,processed_by) values(v_return_id,p_tenant_id,p_sale_id,v_sale.branch_id,'RET-'||to_char(now() at time zone 'Africa/Nairobi','YYMMDD')||'-'||lpad(nextval('public.sale_receipt_seq')::text,6,'0'),left(trim(p_reason),500),coalesce(p_refund_amount,0),case when coalesce(p_refund_amount,0)>0 then p_refund_method else null end,left(nullif(p_refund_reference,''),120),coalesce(p_restock,true),v_user);
for v_item in select value from jsonb_array_elements(p_items) loop if coalesce(v_item->>'sale_item_id','') !~* '^[0-9a-f-]{36}$' then raise exception 'Invalid sale item' using errcode='22023';end if;v_qty:=nullif(v_item->>'quantity','')::numeric;if v_qty is null or v_qty<=0 then raise exception 'Invalid return quantity' using errcode='22023';end if;
select * into v_sale_item from public.sale_items si where si.id=(v_item->>'sale_item_id')::uuid and si.sale_id=p_sale_id and si.tenant_id=p_tenant_id for update;if not found then raise exception 'Sale item not found' using errcode='P0002';end if;
select coalesce(sum(sri.quantity),0) into v_already from public.sale_return_items sri join public.sale_returns sr on sr.id=sri.return_id where sri.sale_item_id=v_sale_item.id and sr.sale_id=p_sale_id;
if v_already+v_qty>v_sale_item.quantity then raise exception 'Return quantity exceeds sold quantity for %',v_sale_item.name_snapshot using errcode='22023';end if;
v_line:=round(v_qty*v_sale_item.unit_price,2);v_return_value:=v_return_value+v_line;
insert into public.sale_return_items(tenant_id,return_id,sale_item_id,quantity,unit_refund_price,line_total) values(p_tenant_id,v_return_id,v_sale_item.id,v_qty,v_sale_item.unit_price,v_line);
if coalesce(p_restock,true) then insert into public.branch_stock(tenant_id,branch_id,product_id,quantity) values(p_tenant_id,v_sale.branch_id,v_sale_item.product_id,0) on conflict do nothing;update public.branch_stock set quantity=quantity+v_qty,updated_at=now() where tenant_id=p_tenant_id and branch_id=v_sale.branch_id and product_id=v_sale_item.product_id;
insert into public.stock_movements(tenant_id,branch_id,product_id,movement_type,quantity_delta,unit_cost,sale_id,sale_return_id,reference,performed_by) values(p_tenant_id,v_sale.branch_id,v_sale_item.product_id,'sale_return',v_qty,v_sale_item.unit_cost,p_sale_id,v_return_id,v_sale.receipt_number,v_user);end if;end loop;
if coalesce(p_refund_amount,0)>v_return_value then raise exception 'Refund cannot exceed the value of returned items' using errcode='22023';end if;
update public.sales s set status=case when (select coalesce(sum(sri.quantity),0) from public.sale_items si left join public.sale_return_items sri on sri.sale_item_id=si.id where si.sale_id=s.id)>=(select coalesce(sum(si.quantity),0) from public.sale_items si where si.sale_id=s.id) then 'refunded' else 'partially_refunded' end where s.id=p_sale_id and s.tenant_id=p_tenant_id;return v_return_id;end;$$;
revoke all on function public.create_repairdesk_sale(uuid,uuid,uuid,jsonb,jsonb,numeric) from public,anon;
revoke all on function public.record_repairdesk_sale_return(uuid,uuid,jsonb,text,numeric,text,text,boolean) from public,anon;
grant execute on function public.create_repairdesk_sale(uuid,uuid,uuid,jsonb,jsonb,numeric) to authenticated;
grant execute on function public.record_repairdesk_sale_return(uuid,uuid,jsonb,text,numeric,text,text,boolean) to authenticated;
