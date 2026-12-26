-- Link replacement POS sales to processed returns for traceable exchanges.
begin;
alter table public.sale_returns
  add column if not exists exchange_sale_id uuid,
  add constraint sale_returns_exchange_sale_fk
    foreign key (tenant_id,exchange_sale_id) references public.sales(tenant_id,id) on delete restrict;
create index if not exists sale_returns_exchange_sale_idx
  on public.sale_returns(tenant_id,exchange_sale_id) where exchange_sale_id is not null;

create or replace function public.link_sale_return_exchange(
  p_tenant_id uuid,p_return_id uuid,p_exchange_sale_id uuid
) returns void language plpgsql security definer set search_path='' as $$
declare
  v_user uuid:=private.current_app_user_id(); v_role text; v_return public.sale_returns%rowtype;
  v_original public.sales%rowtype; v_exchange public.sales%rowtype;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select tm.role into v_role from public.tenant_members tm
    where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_role not in ('owner','admin','branch_manager','receptionist','cashier') then
    raise exception 'Your role cannot complete a retail exchange' using errcode='42501';
  end if;
  select * into v_return from public.sale_returns sr
    where sr.id=p_return_id and sr.tenant_id=p_tenant_id for update;
  if not found or not private.can_access_branch(p_tenant_id,v_return.branch_id) then
    raise exception 'Return not found at an accessible branch' using errcode='P0002';
  end if;
  if v_return.exchange_sale_id is not null then raise exception 'This return is already linked to an exchange sale' using errcode='22023'; end if;
  select * into v_original from public.sales s
    where s.id=v_return.sale_id and s.tenant_id=p_tenant_id;
  select * into v_exchange from public.sales s
    where s.id=p_exchange_sale_id and s.tenant_id=p_tenant_id;
  if v_exchange.id is null or v_exchange.branch_id<>v_return.branch_id
     or v_exchange.customer_id is distinct from v_original.customer_id
     or v_exchange.id=v_original.id then
    raise exception 'Replacement sale must use the same customer and branch' using errcode='22023';
  end if;
  update public.sale_returns set exchange_sale_id=p_exchange_sale_id
    where id=p_return_id and tenant_id=p_tenant_id and exchange_sale_id is null;
  if not found then raise exception 'Exchange link could not be saved' using errcode='40001'; end if;
  insert into public.workspace_activity_events(tenant_id,branch_id,actor_user_id,event_type,entity_type,entity_id,summary)
  values(p_tenant_id,v_return.branch_id,v_user,'retail.exchange_completed','sale_return',p_return_id::text,
    'Linked replacement sale '||v_exchange.receipt_number||' to return '||v_return.return_number);
end; $$;
revoke all on function public.link_sale_return_exchange(uuid,uuid,uuid) from public,anon;
grant execute on function public.link_sale_return_exchange(uuid,uuid,uuid) to authenticated;
commit;
