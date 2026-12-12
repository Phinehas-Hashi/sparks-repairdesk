-- Enforce role-specific repair workflow actions and freeze closed tickets.
create or replace function public.guard_repair_ticket_role_transitions()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare v_user uuid:=auth.uid(); v_role text;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=new.tenant_id and tm.user_id=v_user and tm.status='active';
  if old.status in ('collected','declined','cancelled','unrepairable')
     and (new.diagnosis is distinct from old.diagnosis or new.estimate_amount is distinct from old.estimate_amount
       or new.assigned_to is distinct from old.assigned_to
       or new.quality_check_passed is distinct from old.quality_check_passed
       or new.quality_check_notes is distinct from old.quality_check_notes) then
    raise exception 'Closed tickets cannot be edited' using errcode='42501';
  end if;
  if new.status is distinct from old.status then
    if new.status='diagnosing' and v_role not in ('owner','admin','branch_manager','technician') then raise exception 'Only managers or technicians can begin diagnosis' using errcode='42501'; end if;
    if new.status='awaiting_approval' and v_role not in ('owner','admin','branch_manager','receptionist') then raise exception 'Only reception or management can submit an estimate for approval' using errcode='42501'; end if;
    if new.status='awaiting_parts' and v_role not in ('owner','admin','branch_manager','receptionist') then raise exception 'Only reception or management can record customer approval' using errcode='42501'; end if;
    if new.status='in_repair' and old.status='awaiting_parts' and v_role not in ('owner','admin','branch_manager','technician') then raise exception 'Only repair staff can start work after parts arrive' using errcode='42501'; end if;
    if new.status='quality_check' and v_role not in ('owner','admin','branch_manager','technician') then raise exception 'Only repair staff can submit quality checks' using errcode='42501'; end if;
    if new.status='ready' and v_role not in ('owner','admin','branch_manager','technician') then raise exception 'Only repair staff can pass quality checks' using errcode='42501'; end if;
    if new.status='in_repair' and old.status='quality_check' and v_role not in ('owner','admin','branch_manager','technician') then raise exception 'Only repair staff can record failed quality checks' using errcode='42501'; end if;
    if new.status='declined' and v_role not in ('owner','admin','branch_manager','receptionist') then raise exception 'Only reception or management can record customer decline' using errcode='42501'; end if;
    if new.status='cancelled' and v_role not in ('owner','admin','branch_manager','receptionist') then raise exception 'Only reception or management can cancel tickets' using errcode='42501'; end if;
    if new.status='unrepairable' and v_role not in ('owner','admin','branch_manager','technician') then raise exception 'Only repair staff or management can mark a device unrepairable' using errcode='42501'; end if;
  end if;
  return new;
end;
$$;
drop trigger if exists guard_repair_ticket_role_transitions on public.repair_tickets;
create trigger guard_repair_ticket_role_transitions before update on public.repair_tickets
for each row execute function public.guard_repair_ticket_role_transitions();
revoke all on function public.guard_repair_ticket_role_transitions() from public,anon,authenticated;
