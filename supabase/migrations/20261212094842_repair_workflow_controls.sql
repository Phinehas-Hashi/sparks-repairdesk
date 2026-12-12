-- Repair workflow controls, quality gates, collection and audit history.
alter table public.repair_tickets
  add column if not exists quality_check_passed boolean not null default false,
  add column if not exists quality_check_notes text,
  add column if not exists collected_at timestamptz;

drop policy if exists "Repair staff can update accessible repair tickets" on public.repair_tickets;
create policy "Repair staff can update accessible repair tickets"
on public.repair_tickets for update to authenticated
using ((select private.can_manage_repairs(tenant_id,branch_id)))
with check ((select private.can_manage_repairs(tenant_id,branch_id)));

drop policy if exists "Cashiers can record collection for accessible tickets" on public.repair_tickets;
create policy "Cashiers can record collection for accessible tickets"
on public.repair_tickets for update to authenticated
using ((select private.has_tenant_role(tenant_id,array['cashier'])) and (select private.can_access_branch(tenant_id,branch_id)))
with check ((select private.has_tenant_role(tenant_id,array['cashier'])) and (select private.can_access_branch(tenant_id,branch_id)));

grant update (diagnosis, estimate_amount, assigned_to, approved_at, status, warranty_days, quality_check_passed, quality_check_notes, collected_at, updated_at)
on public.repair_tickets to authenticated;

create or replace function public.enforce_repair_ticket_workflow()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare v_user uuid := auth.uid(); v_role text; v_assignee_role text; v_assignee_branch boolean;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=new.tenant_id and tm.user_id=v_user and tm.status='active';
  if v_role is null or not private.can_access_branch(new.tenant_id,new.branch_id)
     or v_role not in ('owner','admin','branch_manager','receptionist','technician','cashier') then
    raise exception 'You do not have access to this repair branch' using errcode='42501';
  end if;
  if v_role='cashier' then
    if old.status<>'ready' or new.status<>'collected'
       or new.tenant_id<>old.tenant_id or new.branch_id<>old.branch_id
       or new.customer_id<>old.customer_id or new.ticket_number<>old.ticket_number
       or new.received_by<>old.received_by or new.created_at<>old.created_at
       or new.device_type<>old.device_type or new.brand is distinct from old.brand
       or new.model is distinct from old.model or new.serial_or_imei is distinct from old.serial_or_imei
       or new.reported_fault<>old.reported_fault or new.device_condition is distinct from old.device_condition
       or new.accessories is distinct from old.accessories or new.diagnosis is distinct from old.diagnosis
       or new.estimate_amount is distinct from old.estimate_amount or new.approved_at is distinct from old.approved_at
       or new.assigned_to is distinct from old.assigned_to or new.warranty_days<>old.warranty_days
       or new.quality_check_passed<>old.quality_check_passed
       or new.quality_check_notes is distinct from old.quality_check_notes then
      raise exception 'Cashiers may only record collection of ready devices' using errcode='42501';
    end if;
    new.collected_at:=coalesce(new.collected_at,now()); new.updated_at:=now(); return new;
  end if;
  if not private.can_manage_repairs(new.tenant_id,new.branch_id) then
    raise exception 'You do not have permission to manage repairs at this branch' using errcode='42501';
  end if;
  if new.tenant_id<>old.tenant_id or new.branch_id<>old.branch_id or new.customer_id<>old.customer_id
     or new.ticket_number<>old.ticket_number or new.received_by<>old.received_by or new.created_at<>old.created_at then
    raise exception 'Ticket identity and intake details cannot be reassigned' using errcode='42501';
  end if;
  if new.assigned_to is distinct from old.assigned_to then
    if v_role not in ('owner','admin','branch_manager') then raise exception 'Only managers can assign technicians' using errcode='42501'; end if;
    if new.assigned_to is not null then
      select tm.role into v_assignee_role from public.tenant_members tm
      where tm.tenant_id=new.tenant_id and tm.user_id=new.assigned_to and tm.status='active';
      select exists(select 1 from public.branch_memberships bm where bm.tenant_id=new.tenant_id and bm.branch_id=new.branch_id and bm.user_id=new.assigned_to) into v_assignee_branch;
      if v_assignee_role<>'technician' or not v_assignee_branch then
        raise exception 'Assigned user must be an active technician at this branch' using errcode='22023';
      end if;
    end if;
  end if;
  if new.diagnosis is distinct from old.diagnosis then
    if v_role not in ('owner','admin','branch_manager','technician') then raise exception 'You cannot edit diagnosis' using errcode='42501'; end if;
    if v_role='technician' and new.assigned_to is distinct from v_user then raise exception 'Technicians can only diagnose tickets assigned to them' using errcode='42501'; end if;
  end if;
  if new.estimate_amount is distinct from old.estimate_amount and v_role not in ('owner','admin','branch_manager','receptionist') then
    raise exception 'You cannot edit repair estimates' using errcode='42501';
  end if;
  if new.warranty_days is distinct from old.warranty_days and v_role not in ('owner','admin','branch_manager') then
    raise exception 'Only managers can set warranty duration' using errcode='42501';
  end if;
  if new.status is distinct from old.status then
    if v_role='technician' and new.assigned_to is distinct from v_user then
      raise exception 'Technicians can only update tickets assigned to them' using errcode='42501';
    end if;
    if not (
      (old.status='received' and new.status in ('diagnosing','cancelled','unrepairable')) or
      (old.status='diagnosing' and new.status in ('awaiting_approval','cancelled','unrepairable')) or
      (old.status='awaiting_approval' and new.status in ('awaiting_parts','in_repair','declined','cancelled','unrepairable')) or
      (old.status='awaiting_parts' and new.status in ('in_repair','cancelled','unrepairable')) or
      (old.status='in_repair' and new.status in ('quality_check','cancelled','unrepairable')) or
      (old.status='quality_check' and new.status in ('ready','in_repair','cancelled','unrepairable')) or
      (old.status='ready' and new.status='collected')
    ) then raise exception 'Invalid repair status transition: % -> %',old.status,new.status using errcode='22023'; end if;
    if old.status='awaiting_approval' and new.status in ('awaiting_parts','in_repair') then
      if new.approved_at is null then raise exception 'Customer approval must be recorded before work begins' using errcode='22023'; end if;
      if v_role not in ('owner','admin','branch_manager','receptionist') then raise exception 'You cannot record customer approval' using errcode='42501'; end if;
    end if;
    if old.status='awaiting_approval' and new.status='declined' and v_role not in ('owner','admin','branch_manager','receptionist') then
      raise exception 'You cannot record customer decline' using errcode='42501';
    end if;
    if old.status='diagnosing' and new.status='awaiting_approval' and new.estimate_amount is null then
      raise exception 'A repair estimate is required before requesting approval' using errcode='22023';
    end if;
    if old.status='quality_check' and new.status='ready' and new.quality_check_passed is not true then
      raise exception 'Quality check must pass before the device can be marked ready' using errcode='22023';
    end if;
    if old.status='quality_check' and new.status='in_repair' and new.quality_check_passed is not false then
      raise exception 'Record a failed quality check before returning the device to repair' using errcode='22023';
    end if;
    if old.status='quality_check' and new.status in ('ready','in_repair') and coalesce(length(trim(new.quality_check_notes)),0)=0 then
      raise exception 'Quality check notes are required' using errcode='22023';
    end if;
    if new.status='collected' then
      if v_role not in ('owner','admin','branch_manager','receptionist','cashier') then raise exception 'You cannot record device collection' using errcode='42501'; end if;
      new.collected_at:=coalesce(new.collected_at,now());
    end if;
    if new.status in ('quality_check','ready') and v_role not in ('owner','admin','branch_manager','technician') then
      raise exception 'Only repair staff can complete quality checks' using errcode='42501';
    end if;
    if new.status='in_repair' and old.status='quality_check' and v_role not in ('owner','admin','branch_manager','technician') then
      raise exception 'Only repair staff can record a failed quality check' using errcode='42501';
    end if;
  end if;
  if new.approved_at is distinct from old.approved_at and not (old.status='awaiting_approval' and new.status in ('awaiting_parts','in_repair')) then
    raise exception 'Approval timestamp can only be set while recording customer approval' using errcode='42501';
  end if;
  if new.quality_check_passed is distinct from old.quality_check_passed and not (old.status='quality_check' and new.status in ('ready','in_repair')) then
    raise exception 'Quality result can only be recorded during quality check' using errcode='42501';
  end if;
  if new.quality_check_notes is distinct from old.quality_check_notes and v_role not in ('owner','admin','branch_manager','technician') then
    raise exception 'You cannot edit quality check notes' using errcode='42501';
  end if;
  new.updated_at:=now(); return new;
end;
$$;

create or replace function public.record_repair_ticket_status_event()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    insert into public.repair_ticket_events(tenant_id,branch_id,ticket_id,from_status,to_status,changed_by,note)
    values(new.tenant_id,new.branch_id,new.id,old.status,new.status,auth.uid(),
      case
        when new.status='awaiting_approval' then 'Estimate submitted for customer approval'
        when new.status='awaiting_parts' then 'Customer approved; awaiting parts'
        when new.status='in_repair' and old.status='awaiting_approval' then 'Customer approved; repair started'
        when new.status='quality_check' then 'Submitted for quality check'
        when new.status='ready' then coalesce(new.quality_check_notes,'Quality check passed')
        when new.status='collected' then 'Device collected'
        when new.status='declined' then 'Customer declined repair'
        else 'Status updated'
      end);
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_repair_ticket_workflow on public.repair_tickets;
create trigger enforce_repair_ticket_workflow before update on public.repair_tickets
for each row execute function public.enforce_repair_ticket_workflow();
drop trigger if exists record_repair_ticket_status_event on public.repair_tickets;
create trigger record_repair_ticket_status_event after update on public.repair_tickets
for each row execute function public.record_repair_ticket_status_event();

drop policy if exists "Cashiers can record ticket collection events" on public.repair_ticket_events;
create policy "Cashiers can record ticket collection events"
on public.repair_ticket_events for insert to authenticated
with check (
  changed_by=(select auth.uid()) and to_status='collected'
  and (select private.has_tenant_role(tenant_id,array['cashier']))
  and (select private.can_access_branch(tenant_id,branch_id))
  and exists(select 1 from public.repair_tickets t where t.id=ticket_id
    and t.tenant_id=repair_ticket_events.tenant_id and t.branch_id=repair_ticket_events.branch_id and t.status='collected')
);

revoke all on function public.enforce_repair_ticket_workflow() from public,anon,authenticated;
revoke all on function public.record_repair_ticket_status_event() from public,anon,authenticated;
