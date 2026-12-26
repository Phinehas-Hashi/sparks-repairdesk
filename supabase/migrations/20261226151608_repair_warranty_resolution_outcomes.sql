-- Capture an explicit warranty claim outcome and retain it in the audit timeline.
begin;

alter table public.repair_warranty_claims
  add column resolution_type text
  check (resolution_type is null or resolution_type in ('repair','replacement','refund','no_fault_found','other'));
alter table public.repair_warranty_claim_events
  add column resolution_type text
  check (resolution_type is null or resolution_type in ('repair','replacement','refund','no_fault_found','other'));

create or replace function private.audit_repair_warranty_claim_change()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=private.current_app_user_id();
begin
  if tg_op='INSERT' then
    insert into public.repair_warranty_claim_events(
      tenant_id,branch_id,repair_ticket_id,claim_id,from_status,to_status,
      changed_by,note,resolution_type
    ) values(
      new.tenant_id,new.branch_id,new.repair_ticket_id,new.id,null,new.status,
      new.submitted_by,'Warranty claim submitted',new.resolution_type
    );
  elsif old.status is distinct from new.status then
    if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
    insert into public.repair_warranty_claim_events(
      tenant_id,branch_id,repair_ticket_id,claim_id,from_status,to_status,
      changed_by,note,resolution_type
    ) values(
      new.tenant_id,new.branch_id,new.repair_ticket_id,new.id,old.status,new.status,
      v_actor,new.resolution_note,new.resolution_type
    );
  end if;
  return new;
end;
$$;
revoke all on function private.audit_repair_warranty_claim_change() from public,anon,authenticated;

drop function public.update_repair_warranty_claim(uuid,uuid,text,text);
create function public.update_repair_warranty_claim(
  p_tenant_id uuid,
  p_claim_id uuid,
  p_action text,
  p_note text default null,
  p_resolution_type text default null
) returns void language plpgsql security definer set search_path='' as $$
declare
  v_user uuid:=private.current_app_user_id();
  v_role text;
  v_claim public.repair_warranty_claims%rowtype;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_role is null or v_role not in ('owner','admin','branch_manager') then
    raise exception 'Only managers may review warranty claims' using errcode='42501';
  end if;
  if p_action is null or p_action not in ('approve','reject','start','resolve')
     or (p_note is not null and length(p_note)>1000)
     or (p_action='resolve' and (p_resolution_type is null or p_resolution_type not in ('repair','replacement','refund','no_fault_found','other')))
     or (p_action<>'resolve' and p_resolution_type is not null) then
    raise exception 'Invalid warranty claim action or resolution outcome' using errcode='22023';
  end if;

  select * into v_claim from public.repair_warranty_claims c
  where c.id=p_claim_id and c.tenant_id=p_tenant_id for update;
  if not found or not private.can_access_branch(p_tenant_id,v_claim.branch_id) then
    raise exception 'Warranty claim not found' using errcode='P0002';
  end if;
  if (p_action in ('approve','reject') and v_claim.status<>'submitted')
     or (p_action='start' and v_claim.status<>'approved')
     or (p_action='resolve' and v_claim.status<>'in_progress') then
    raise exception 'Warranty claim cannot move from its current status' using errcode='22023';
  end if;

  update public.repair_warranty_claims set
    status=case p_action when 'approve' then 'approved' when 'reject' then 'rejected'
      when 'start' then 'in_progress' else 'resolved' end,
    resolution_note=coalesce(left(p_note,1000),resolution_note),
    resolution_type=case when p_action='resolve' then p_resolution_type else resolution_type end,
    reviewed_by=case when p_action in ('approve','reject') then v_user else reviewed_by end,
    reviewed_at=case when p_action in ('approve','reject') then now() else reviewed_at end,
    resolved_at=case when p_action='resolve' then now() else resolved_at end
  where id=p_claim_id;
end;
$$;

revoke all on function public.update_repair_warranty_claim(uuid,uuid,text,text,text) from public,anon;
grant execute on function public.update_repair_warranty_claim(uuid,uuid,text,text,text) to authenticated;
comment on column public.repair_warranty_claims.resolution_type is
  'Explicit warranty disposition: repair, replacement, refund, no fault found or other.';

commit;
