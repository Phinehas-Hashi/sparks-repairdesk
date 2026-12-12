create index sale_payments_received_by_idx on public.sale_payments(received_by);
create index sale_returns_processed_by_idx on public.sale_returns(processed_by);
create index sale_returns_tenant_branch_idx on public.sale_returns(tenant_id,branch_id);
create index sales_sold_by_idx on public.sales(sold_by);
create index stock_movements_sale_return_idx on public.stock_movements(sale_return_id);
create or replace function public.record_repairdesk_sale_payment(p_tenant_id uuid,p_sale_id uuid,p_method text,p_amount numeric,p_reference text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid();v_sale public.sales%rowtype;v_role text;v_payment_id uuid:=gen_random_uuid();v_paid numeric;
begin
if v_user is null then raise exception 'Authentication required' using errcode='42501';end if;
select * into v_sale from public.sales s where s.id=p_sale_id and s.tenant_id=p_tenant_id for update;if not found then raise exception 'Sale not found' using errcode='P0002';end if;
select tm.role into v_role from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
if v_role not in('owner','admin','branch_manager','receptionist','cashier') or not private.can_access_branch(p_tenant_id,v_sale.branch_id) then raise exception 'You cannot collect payment for this sale' using errcode='42501';end if;
if v_sale.status='refunded' then raise exception 'Cannot collect payment for a fully returned sale' using errcode='22023';end if;
if p_method not in('cash','mpesa','card','bank_transfer') or p_amount is null or p_amount<=0 then raise exception 'Invalid payment details' using errcode='22023';end if;
if p_amount>v_sale.total_amount-v_sale.amount_paid then raise exception 'Payment exceeds the outstanding balance' using errcode='22023';end if;
insert into public.sale_payments(id,tenant_id,sale_id,method,amount,reference,received_by) values(v_payment_id,p_tenant_id,p_sale_id,p_method,p_amount,left(nullif(p_reference,''),120),v_user);
v_paid:=v_sale.amount_paid+p_amount;update public.sales set amount_paid=v_paid,payment_status=case when v_paid=total_amount then 'paid' when v_paid>0 then 'partially_paid' else 'unpaid' end where id=p_sale_id and tenant_id=p_tenant_id;return v_payment_id;end;$$;
revoke all on function public.record_repairdesk_sale_payment(uuid,uuid,text,numeric,text) from public,anon;
grant execute on function public.record_repairdesk_sale_payment(uuid,uuid,text,numeric,text) to authenticated;
