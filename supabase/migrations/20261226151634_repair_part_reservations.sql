-- Reserve repair parts without consuming stock; issue/cancel is transactional and auditable.
begin;

create table public.repair_part_reservations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  branch_id uuid not null,
  repair_ticket_id uuid not null,
  product_id uuid not null,
  quantity numeric(12,2) not null check (quantity > 0),
  status text not null default 'reserved' check (status in ('reserved','issued','cancelled')),
  reserved_by uuid not null references private.app_users(id),
  reserved_at timestamptz not null default now(),
  expires_at timestamptz not null check (expires_at > reserved_at),
  issued_by uuid references private.app_users(id),
  issued_at timestamptz,
  repair_ticket_part_id uuid references public.repair_ticket_parts(id),
  cancelled_by uuid references private.app_users(id),
  cancelled_at timestamptz,
  cancellation_note text,
  foreign key (tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
  foreign key (tenant_id,repair_ticket_id) references public.repair_tickets(tenant_id,id) on delete restrict,
  foreign key (tenant_id,product_id) references public.inventory_products(tenant_id,id) on delete restrict,
  constraint repair_part_reservation_terminal_fields check (
    (status <> 'issued' or (issued_by is not null and issued_at is not null and repair_ticket_part_id is not null))
    and (status <> 'cancelled' or (cancelled_by is not null and cancelled_at is not null and cancellation_note is not null and length(trim(cancellation_note)) between 3 and 1000))
  )
);
create index repair_part_reservations_active_stock_idx
  on public.repair_part_reservations(tenant_id,branch_id,product_id,expires_at)
  where status='reserved';
create index repair_part_reservations_ticket_idx
  on public.repair_part_reservations(tenant_id,repair_ticket_id,reserved_at desc);

alter table public.repair_part_reservations enable row level security;
alter table public.repair_part_reservations force row level security;
create policy repair_part_reservations_branch_read on public.repair_part_reservations
  for select to authenticated using (private.can_access_branch(tenant_id,branch_id));
grant select on public.repair_part_reservations to authenticated;
revoke insert,update,delete on public.repair_part_reservations from anon,authenticated;

create function public.reserve_repair_part(
  p_tenant_id uuid,p_branch_id uuid,p_ticket_id uuid,p_product_id uuid,
  p_quantity numeric,p_expires_in_hours integer default 48
) returns uuid
language plpgsql security definer set search_path=''
as $$
declare
  v_actor uuid:=private.current_app_user_id();
  v_role text;
  v_ticket public.repair_tickets%rowtype;
  v_stock numeric;
  v_reserved numeric;
  v_reservation uuid;
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_tenant_id is null or p_branch_id is null or p_ticket_id is null or p_product_id is null
     or p_quantity is null or p_quantity<=0 or p_quantity>100000
     or p_expires_in_hours is null or p_expires_in_hours not between 1 and 168 then
    raise exception 'Invalid repair part reservation details' using errcode='22023';
  end if;
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_actor and tm.status='active';
  if v_role is null or v_role not in ('owner','admin','branch_manager','storekeeper','technician')
     or not private.can_access_branch(p_tenant_id,p_branch_id) then
    raise exception 'You cannot reserve parts at this branch' using errcode='42501';
  end if;
  select * into v_ticket from public.repair_tickets t
  where t.id=p_ticket_id and t.tenant_id=p_tenant_id and t.branch_id=p_branch_id for update;
  if not found or v_ticket.status not in ('awaiting_parts','in_repair') then
    raise exception 'Ticket is not accepting part reservations' using errcode='22023';
  end if;
  if v_role='technician' and v_ticket.assigned_to is distinct from v_actor then
    raise exception 'Technicians may only reserve parts for tickets assigned to them' using errcode='42501';
  end if;
  if not exists(select 1 from public.inventory_products p
    where p.id=p_product_id and p.tenant_id=p_tenant_id and p.is_active) then
    raise exception 'Product not found or inactive' using errcode='P0002';
  end if;

  insert into public.branch_stock(tenant_id,branch_id,product_id,quantity)
  values(p_tenant_id,p_branch_id,p_product_id,0) on conflict do nothing;
  select bs.quantity into v_stock from public.branch_stock bs
  where bs.tenant_id=p_tenant_id and bs.branch_id=p_branch_id and bs.product_id=p_product_id
  for update;
  select coalesce(sum(r.quantity),0) into v_reserved
  from public.repair_part_reservations r
  where r.tenant_id=p_tenant_id and r.branch_id=p_branch_id and r.product_id=p_product_id
    and r.status='reserved' and r.expires_at>now();
  if v_stock-v_reserved<p_quantity then
    raise exception 'Insufficient unreserved stock at this branch' using errcode='22023';
  end if;

  insert into public.repair_part_reservations(
    tenant_id,branch_id,repair_ticket_id,product_id,quantity,reserved_by,expires_at
  ) values(
    p_tenant_id,p_branch_id,p_ticket_id,p_product_id,p_quantity,v_actor,
    now()+make_interval(hours=>p_expires_in_hours)
  ) returning id into v_reservation;
  return v_reservation;
end;
$$;

create function public.issue_repair_part_reservation(
  p_tenant_id uuid,p_reservation_id uuid
) returns uuid
language plpgsql security definer set search_path=''
as $$
declare
  v_actor uuid:=private.current_app_user_id();
  v_role text;
  v_reservation public.repair_part_reservations%rowtype;
  v_ticket public.repair_tickets%rowtype;
  v_stock numeric;
  v_cost numeric;
  v_movement uuid;
  v_part uuid;
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_actor and tm.status='active';
  if v_role is null or v_role not in ('owner','admin','branch_manager','storekeeper','technician') then
    raise exception 'Not authorized to issue reserved parts' using errcode='42501';
  end if;
  select * into v_reservation from public.repair_part_reservations r
  where r.id=p_reservation_id and r.tenant_id=p_tenant_id for update;
  if not found or not private.can_access_branch(p_tenant_id,v_reservation.branch_id) then
    raise exception 'Part reservation not found' using errcode='P0002';
  end if;
  if v_reservation.status<>'reserved' or v_reservation.expires_at<=now() then
    raise exception 'Part reservation is no longer active' using errcode='22023';
  end if;
  select * into v_ticket from public.repair_tickets t
  where t.id=v_reservation.repair_ticket_id and t.tenant_id=p_tenant_id
    and t.branch_id=v_reservation.branch_id for update;
  if not found or v_ticket.status not in ('awaiting_parts','in_repair') then
    raise exception 'Ticket is not accepting reserved parts' using errcode='22023';
  end if;
  if v_role='technician' and v_ticket.assigned_to is distinct from v_actor then
    raise exception 'Technicians may only issue parts for tickets assigned to them' using errcode='42501';
  end if;
  insert into public.branch_stock(tenant_id,branch_id,product_id,quantity)
  values(p_tenant_id,v_reservation.branch_id,v_reservation.product_id,0) on conflict do nothing;
  select bs.quantity into v_stock from public.branch_stock bs
  where bs.tenant_id=p_tenant_id and bs.branch_id=v_reservation.branch_id
    and bs.product_id=v_reservation.product_id for update;
  if v_stock<v_reservation.quantity then
    raise exception 'Stock changed; the reservation cannot be issued' using errcode='22023';
  end if;
  select p.cost_price into v_cost from public.inventory_products p
  where p.id=v_reservation.product_id and p.tenant_id=p_tenant_id and p.is_active;
  if not found then raise exception 'Product not found or inactive' using errcode='P0002'; end if;

  update public.branch_stock set quantity=quantity-v_reservation.quantity,updated_at=now()
  where tenant_id=p_tenant_id and branch_id=v_reservation.branch_id
    and product_id=v_reservation.product_id and quantity>=v_reservation.quantity;
  if not found then raise exception 'Insufficient stock to issue reservation' using errcode='22023'; end if;
  insert into public.stock_movements(
    tenant_id,branch_id,product_id,movement_type,quantity_delta,unit_cost,
    repair_ticket_id,notes,performed_by
  ) values(
    p_tenant_id,v_reservation.branch_id,v_reservation.product_id,'repair_use',
    -v_reservation.quantity,v_cost,v_reservation.repair_ticket_id,
    'Issued reserved parts to repair ticket '||v_ticket.ticket_number,v_actor
  ) returning id into v_movement;
  insert into public.repair_ticket_parts(
    tenant_id,branch_id,repair_ticket_id,product_id,quantity,unit_cost,movement_id,added_by
  ) values(
    p_tenant_id,v_reservation.branch_id,v_reservation.repair_ticket_id,
    v_reservation.product_id,v_reservation.quantity,v_cost,v_movement,v_actor
  ) returning id into v_part;
  update public.repair_part_reservations set status='issued',issued_by=v_actor,
    issued_at=now(),repair_ticket_part_id=v_part where id=v_reservation.id;
  return v_part;
end;
$$;

create function public.cancel_repair_part_reservation(
  p_tenant_id uuid,p_reservation_id uuid,p_note text
) returns void
language plpgsql security definer set search_path=''
as $$
declare
  v_actor uuid:=private.current_app_user_id();
  v_role text;
  v_reservation public.repair_part_reservations%rowtype;
  v_ticket public.repair_tickets%rowtype;
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_note is null or length(trim(p_note)) not between 3 and 1000 then
    raise exception 'A cancellation reason of 3 to 1,000 characters is required' using errcode='22023';
  end if;
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_actor and tm.status='active';
  if v_role is null or v_role not in ('owner','admin','branch_manager','storekeeper','technician') then
    raise exception 'Not authorized to cancel part reservations' using errcode='42501';
  end if;
  select * into v_reservation from public.repair_part_reservations r
  where r.id=p_reservation_id and r.tenant_id=p_tenant_id for update;
  if not found or not private.can_access_branch(p_tenant_id,v_reservation.branch_id) then
    raise exception 'Part reservation not found' using errcode='P0002';
  end if;
  if v_reservation.status<>'reserved' then
    raise exception 'Only active reservations can be cancelled' using errcode='22023';
  end if;
  select * into v_ticket from public.repair_tickets t
  where t.id=v_reservation.repair_ticket_id and t.tenant_id=p_tenant_id;
  if not found then raise exception 'Repair ticket not found' using errcode='P0002'; end if;
  if v_role='technician' and v_ticket.assigned_to is distinct from v_actor then
    raise exception 'Technicians may only cancel reservations for tickets assigned to them' using errcode='42501';
  end if;
  update public.repair_part_reservations set status='cancelled',cancelled_by=v_actor,
    cancelled_at=now(),cancellation_note=trim(p_note) where id=v_reservation.id;
end;
$$;

revoke all on function public.reserve_repair_part(uuid,uuid,uuid,uuid,numeric,integer) from public,anon;
revoke all on function public.issue_repair_part_reservation(uuid,uuid) from public,anon;
revoke all on function public.cancel_repair_part_reservation(uuid,uuid,text) from public,anon;
grant execute on function public.reserve_repair_part(uuid,uuid,uuid,uuid,numeric,integer) to authenticated;
grant execute on function public.issue_repair_part_reservation(uuid,uuid) to authenticated;
grant execute on function public.cancel_repair_part_reservation(uuid,uuid,text) to authenticated;

comment on table public.repair_part_reservations is
  'Auditable repair stock holds; active unexpired reservations reduce available stock but do not decrement on-hand quantity until issued.';
comment on function public.reserve_repair_part(uuid,uuid,uuid,uuid,numeric,integer) is
  'Locks branch stock and creates a time-limited reservation without consuming on-hand inventory.';
comment on function public.issue_repair_part_reservation(uuid,uuid) is
  'Issues a live reservation atomically, decrements stock, and creates the repair part and stock movement records.';
comment on function public.cancel_repair_part_reservation(uuid,uuid,text) is
  'Cancels a live reservation with an auditable reason; no stock ledger movement is created because stock was never consumed.';

commit;
