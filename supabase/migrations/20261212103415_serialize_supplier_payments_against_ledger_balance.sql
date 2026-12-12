create or replace function public.record_repairdesk_supplier_payment(p_tenant_id uuid,p_supplier_id uuid,p_branch_id uuid,p_amount numeric,p_method text,p_reference text default null,p_notes text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_role text; v_id uuid; v_balance numeric;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select tm.role into v_role from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
 if v_role not in ('owner','admin','branch_manager','accountant') or not private.can_access_branch(p_tenant_id,p_branch_id) then raise exception 'You cannot record supplier payments' using errcode='42501'; end if;
 if p_amount is null or p_amount<=0 or p_method not in ('cash','mpesa','card','bank_transfer') then raise exception 'Invalid supplier payment' using errcode='22023'; end if;
 perform 1 from public.inventory_suppliers s where s.id=p_supplier_id and s.tenant_id=p_tenant_id for update;
 if not found then raise exception 'Supplier not found' using errcode='P0002'; end if;
 select coalesce(sum(le.credit-le.debit),0) into v_balance from public.supplier_ledger_entries le where le.tenant_id=p_tenant_id and le.supplier_id=p_supplier_id;
 if p_amount>v_balance then raise exception 'Payment exceeds outstanding supplier balance' using errcode='22023'; end if;
 insert into public.supplier_ledger_entries(tenant_id,supplier_id,branch_id,entry_type,debit,credit,payment_method,reference,notes,created_by)
 values(p_tenant_id,p_supplier_id,p_branch_id,'payment',p_amount,0,p_method,left(p_reference,120),left(p_notes,1000),v_user) returning id into v_id;
 return v_id;
end; $$;
revoke all on function public.record_repairdesk_supplier_payment(uuid,uuid,uuid,numeric,text,text,text) from public,anon;
grant execute on function public.record_repairdesk_supplier_payment(uuid,uuid,uuid,numeric,text,text,text) to authenticated;