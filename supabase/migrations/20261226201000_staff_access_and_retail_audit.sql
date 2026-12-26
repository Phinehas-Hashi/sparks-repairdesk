-- Staff account role and branch administration, plus operational activity audit hooks.
begin;

create or replace function public.update_staff_member_access(
  p_tenant_id uuid,p_user_id uuid,p_role text,p_branch_ids uuid[]
) returns void language plpgsql security definer set search_path='' as $$
declare v_actor uuid:=private.current_app_user_id(); v_old_role text; v_branch_count integer;
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if not private.has_tenant_role(p_tenant_id,array['owner','admin']) then
    raise exception 'Owner or administrator access required' using errcode='42501';
  end if;
  if p_user_id=v_actor then raise exception 'You cannot change your own staff access here' using errcode='42501'; end if;
  if p_role not in ('branch_manager','receptionist','technician','cashier','storekeeper','accountant') then
    raise exception 'Select a valid staff role' using errcode='22023';
  end if;
  select role into v_old_role from public.tenant_members
    where tenant_id=p_tenant_id and user_id=p_user_id and status='active' for update;
  if not found then raise exception 'Active staff account not found' using errcode='P0002'; end if;
  if v_old_role in ('owner','admin') then raise exception 'Owner and administrator roles cannot be changed here' using errcode='42501'; end if;
  if p_branch_ids is null or cardinality(p_branch_ids)=0 or cardinality(p_branch_ids)>50 then
    raise exception 'Assign at least one branch' using errcode='22023';
  end if;
  select count(*) into v_branch_count from (
    select distinct unnest(p_branch_ids) as id
  ) requested join public.branches b on b.id=requested.id and b.tenant_id=p_tenant_id and b.is_active;
  if v_branch_count<>cardinality(array(select distinct unnest(p_branch_ids))) then
    raise exception 'One or more selected branches are unavailable' using errcode='22023';
  end if;
  update public.tenant_members set role=p_role where tenant_id=p_tenant_id and user_id=p_user_id;
  delete from public.branch_memberships where tenant_id=p_tenant_id and user_id=p_user_id;
  insert into public.branch_memberships(tenant_id,branch_id,user_id)
    select p_tenant_id,branch_id,p_user_id from (select distinct unnest(p_branch_ids) branch_id) selected;
  insert into public.workspace_activity_events(tenant_id,branch_id,actor_user_id,event_type,entity_type,entity_id,summary)
  values(p_tenant_id,null,v_actor,'staff.access_updated','tenant_member',p_user_id::text,'Updated staff role and branch assignments');
end; $$;
revoke all on function public.update_staff_member_access(uuid,uuid,text,uuid[]) from public,anon;
grant execute on function public.update_staff_member_access(uuid,uuid,text,uuid[]) to authenticated;

create or replace function public.log_workspace_business_activity()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_tenant uuid; v_branch uuid; v_actor uuid; v_entity text; v_event text; v_summary text;
begin
  v_tenant:=(to_jsonb(new)->>'tenant_id')::uuid;
  v_branch:=nullif(to_jsonb(new)->>'branch_id','')::uuid;
  v_entity:=coalesce(to_jsonb(new)->>'id','');
  v_actor:=coalesce(private.current_app_user_id(),
    nullif(to_jsonb(new)->>'sold_by','')::uuid,
    nullif(to_jsonb(new)->>'performed_by','')::uuid,
    nullif(to_jsonb(new)->>'created_by','')::uuid);
  if tg_table_name='sales' then
    v_event:='retail.sale_created'; v_summary:='POS sale recorded: '||coalesce(to_jsonb(new)->>'receipt_number','receipt');
  elsif tg_table_name='stock_movements' then
    v_event:='retail.stock_movement'; v_summary:='Stock movement recorded: '||coalesce(to_jsonb(new)->>'movement_type','movement');
  elsif tg_table_name='sale_returns' then
    v_event:='retail.sale_return'; v_summary:='Sale return recorded: '||coalesce(to_jsonb(new)->>'return_number','return');
  else
    v_event:='retail.purchase_order_created'; v_summary:='Purchase order created: '||coalesce(to_jsonb(new)->>'order_number','purchase order');
  end if;
  if v_tenant is not null and v_actor is not null then
    insert into public.workspace_activity_events(tenant_id,branch_id,actor_user_id,event_type,entity_type,entity_id,summary)
    values(v_tenant,v_branch,v_actor,v_event,tg_table_name,v_entity,left(v_summary,500));
  end if;
  return new;
end; $$;

drop trigger if exists audit_retail_sales on public.sales;
create trigger audit_retail_sales after insert on public.sales
for each row execute function public.log_workspace_business_activity();
drop trigger if exists audit_retail_stock_movements on public.stock_movements;
create trigger audit_retail_stock_movements after insert on public.stock_movements
for each row execute function public.log_workspace_business_activity();
drop trigger if exists audit_retail_purchase_orders on public.purchase_orders;
create trigger audit_retail_purchase_orders after insert on public.purchase_orders
for each row execute function public.log_workspace_business_activity();
drop trigger if exists audit_retail_sale_returns on public.sale_returns;
create trigger audit_retail_sale_returns after insert on public.sale_returns
for each row execute function public.log_workspace_business_activity();

revoke all on function public.log_workspace_business_activity() from public,anon,authenticated;
commit;
