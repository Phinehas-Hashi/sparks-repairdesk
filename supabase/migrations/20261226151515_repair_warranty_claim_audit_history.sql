-- Append-only audit history for repair warranty claim submissions and decisions.
begin;

create table public.repair_warranty_claim_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  branch_id uuid not null,
  repair_ticket_id uuid not null,
  claim_id uuid not null,
  from_status text,
  to_status text not null check(to_status in ('submitted','approved','rejected','in_progress','resolved')),
  changed_by uuid not null references private.app_users(id),
  note text,
  created_at timestamptz not null default now(),
  foreign key(tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
  foreign key(tenant_id,repair_ticket_id) references public.repair_tickets(tenant_id,id) on delete restrict,
  foreign key(claim_id) references public.repair_warranty_claims(id) on delete restrict
);
create index repair_warranty_claim_events_idx
 on public.repair_warranty_claim_events(tenant_id,claim_id,created_at desc);

alter table public.repair_warranty_claim_events enable row level security;
alter table public.repair_warranty_claim_events force row level security;
create policy repair_warranty_claim_events_branch_read on public.repair_warranty_claim_events
 for select to authenticated using(private.can_access_branch(tenant_id,branch_id));
grant select on public.repair_warranty_claim_events to authenticated;
revoke insert,update,delete on public.repair_warranty_claim_events from public,anon,authenticated;

create or replace function private.audit_repair_warranty_claim_change()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=private.current_app_user_id();
begin
 if tg_op='INSERT' then
  insert into public.repair_warranty_claim_events(
   tenant_id,branch_id,repair_ticket_id,claim_id,from_status,to_status,changed_by,note
  ) values(new.tenant_id,new.branch_id,new.repair_ticket_id,new.id,null,new.status,new.submitted_by,'Warranty claim submitted');
 elsif old.status is distinct from new.status then
  if v_actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
  insert into public.repair_warranty_claim_events(
   tenant_id,branch_id,repair_ticket_id,claim_id,from_status,to_status,changed_by,note
  ) values(new.tenant_id,new.branch_id,new.repair_ticket_id,new.id,old.status,new.status,v_actor,new.resolution_note);
 end if;
 return new;
end;
$$;
revoke all on function private.audit_repair_warranty_claim_change() from public,anon,authenticated;

create trigger repair_warranty_claim_audit_insert
after insert on public.repair_warranty_claims
for each row execute function private.audit_repair_warranty_claim_change();

create trigger repair_warranty_claim_audit_status
after update of status on public.repair_warranty_claims
for each row when(old.status is distinct from new.status)
execute function private.audit_repair_warranty_claim_change();

comment on table public.repair_warranty_claim_events is
 'Append-only branch-scoped audit history for warranty claim submission and every status transition.';

commit;
