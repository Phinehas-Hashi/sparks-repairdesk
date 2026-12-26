-- Auditable, one-time reversal of parts consumed by a repair ticket.
begin;

alter table public.repair_ticket_parts
  add column reversed_at timestamptz,
  add column reversed_by uuid references private.app_users(id),
  add column reversal_movement_id uuid references public.stock_movements(id),
  add column reversal_note text,
  add constraint repair_ticket_parts_reversal_state_check check (
    (reversed_at is null and reversed_by is null and reversal_movement_id is null and reversal_note is null)
    or (reversed_at is not null and reversed_by is not null and reversal_movement_id is not null and length(trim(reversal_note)) >= 3)
  );

create or replace function public.reverse_repair_part(
  p_tenant_id uuid,
  p_part_id uuid,
  p_note text
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_actor uuid := private.current_app_user_id();
  v_role text;
  v_part public.repair_ticket_parts%rowtype;
  v_ticket public.repair_tickets%rowtype;
  v_movement uuid;
begin
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_tenant_id is null or p_part_id is null or p_note is null
     or length(trim(p_note)) not between 3 and 1000 then
    raise exception 'A reversal reason of 3 to 1,000 characters is required' using errcode='22023';
  end if;

  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_actor and tm.status='active';
  if v_role is null then raise exception 'Active tenant membership required' using errcode='42501'; end if;

  select * into v_part from public.repair_ticket_parts p
  where p.id=p_part_id and p.tenant_id=p_tenant_id for update;
  if not found then raise exception 'Repair part record not found' using errcode='P0002'; end if;
  if v_part.reversed_at is not null then raise exception 'This repair part has already been reversed' using errcode='23505'; end if;

  select * into v_ticket from public.repair_tickets t
  where t.id=v_part.repair_ticket_id and t.tenant_id=p_tenant_id and t.branch_id=v_part.branch_id;
  if not found or not private.can_access_branch(p_tenant_id,v_part.branch_id) then
    raise exception 'Repair part record not found' using errcode='P0002';
  end if;
  if v_role not in ('owner','admin','branch_manager','storekeeper')
     and not (v_role='technician' and v_ticket.assigned_to=v_actor) then
    raise exception 'You cannot reverse parts for this repair' using errcode='42501';
  end if;

  insert into public.branch_stock(tenant_id,branch_id,product_id,quantity)
  values(p_tenant_id,v_part.branch_id,v_part.product_id,0) on conflict do nothing;
  update public.branch_stock set quantity=quantity+v_part.quantity,updated_at=now()
  where tenant_id=p_tenant_id and branch_id=v_part.branch_id and product_id=v_part.product_id;

  insert into public.stock_movements(
    tenant_id,branch_id,product_id,movement_type,quantity_delta,unit_cost,
    repair_ticket_id,notes,performed_by
  ) values(
    p_tenant_id,v_part.branch_id,v_part.product_id,'return_in',v_part.quantity,
    v_part.unit_cost,v_part.repair_ticket_id,'Repair part reversal: '||trim(p_note),v_actor
  ) returning id into v_movement;

  update public.repair_ticket_parts set reversed_at=now(),reversed_by=v_actor,
    reversal_movement_id=v_movement,reversal_note=trim(p_note)
  where id=v_part.id;
  return v_movement;
end;
$$;

revoke all on function public.reverse_repair_part(uuid,uuid,text) from public,anon;
grant execute on function public.reverse_repair_part(uuid,uuid,text) to authenticated;
comment on function public.reverse_repair_part(uuid,uuid,text) is
  'Returns consumed repair stock once, records a positive return movement, and preserves the original part allocation with actor and reason.';

commit;
