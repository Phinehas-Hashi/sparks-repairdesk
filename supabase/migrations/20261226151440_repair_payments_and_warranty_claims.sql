-- Repair payment ledger and warranty claim workflow.
create table public.repair_payments (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null,
 branch_id uuid not null,
 repair_ticket_id uuid not null,
 amount numeric(12,2) not null check(amount > 0),
 payment_method text not null check(payment_method in ('cash','mpesa','card','bank_transfer')),
 reference text,
 notes text,
 received_by uuid not null references private.app_users(id),
 received_at timestamptz not null default now(),
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
 foreign key(tenant_id,repair_ticket_id) references public.repair_tickets(tenant_id,id) on delete restrict
);
create index repair_payments_ticket_idx on public.repair_payments(tenant_id,repair_ticket_id,received_at desc);
create unique index repair_payments_reference_unique on public.repair_payments(tenant_id,lower(reference))
 where reference is not null and length(trim(reference))>0;

create table public.repair_warranty_claims (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null,
 branch_id uuid not null,
 repair_ticket_id uuid not null,
 claim_number text not null,
 description text not null check(length(trim(description)) between 5 and 2000),
 status text not null default 'submitted'
   check(status in ('submitted','approved','rejected','in_progress','resolved')),
 resolution_note text,
 submitted_by uuid not null references private.app_users(id),
 reviewed_by uuid references private.app_users(id),
 submitted_at timestamptz not null default now(),
 reviewed_at timestamptz,
 resolved_at timestamptz,
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
 foreign key(tenant_id,repair_ticket_id) references public.repair_tickets(tenant_id,id) on delete restrict,
 unique(tenant_id,claim_number)
);
create index repair_warranty_claims_ticket_idx on public.repair_warranty_claims(tenant_id,repair_ticket_id,submitted_at desc);
create index repair_warranty_claims_branch_idx on public.repair_warranty_claims(tenant_id,branch_id,status);

alter table public.repair_payments enable row level security;
alter table public.repair_payments force row level security;
alter table public.repair_warranty_claims enable row level security;
alter table public.repair_warranty_claims force row level security;
create policy repair_payments_branch_read on public.repair_payments for select to authenticated
 using(private.can_access_branch(tenant_id,branch_id));
create policy repair_warranty_claims_branch_read on public.repair_warranty_claims for select to authenticated
 using(private.can_access_branch(tenant_id,branch_id));
grant select on public.repair_payments,public.repair_warranty_claims to authenticated;
revoke insert,update,delete on public.repair_payments,public.repair_warranty_claims from anon,authenticated;

create or replace function public.record_repair_payment(
 p_tenant_id uuid,p_ticket_id uuid,p_amount numeric,p_method text,
 p_reference text default null,p_notes text default null
) returns uuid language plpgsql security definer set search_path='' as $$
declare
 v_user uuid:=private.current_app_user_id(); v_role text; v_ticket public.repair_tickets%rowtype;
 v_paid numeric; v_id uuid; v_reference text:=nullif(trim(p_reference),'');
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select tm.role into v_role from public.tenant_members tm
 where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
 if v_role is null or v_role not in ('owner','admin','branch_manager','receptionist','cashier','accountant') then
  raise exception 'Not authorized to record repair payments' using errcode='42501';
 end if;
 if p_amount is null or p_amount<=0 or p_amount>100000000
   or p_method not in ('cash','mpesa','card','bank_transfer')
   or (v_reference is not null and length(v_reference)>120)
   or (p_notes is not null and length(p_notes)>1000) then
  raise exception 'Invalid repair payment details' using errcode='22023';
 end if;
 select * into v_ticket from public.repair_tickets t
 where t.id=p_ticket_id and t.tenant_id=p_tenant_id for update;
 if not found or not private.can_access_branch(p_tenant_id,v_ticket.branch_id)
   or v_ticket.status not in ('ready','collected') or v_ticket.estimate_amount is null then
  raise exception 'Repair is not ready to accept payment' using errcode='22023';
 end if;
 select coalesce(sum(rp.amount),0) into v_paid from public.repair_payments rp
 where rp.tenant_id=p_tenant_id and rp.repair_ticket_id=p_ticket_id;
 if v_paid+p_amount>v_ticket.estimate_amount then
  raise exception 'Payment exceeds the outstanding repair balance' using errcode='22023';
 end if;
 insert into public.repair_payments(tenant_id,branch_id,repair_ticket_id,amount,payment_method,reference,notes,received_by)
 values(p_tenant_id,v_ticket.branch_id,p_ticket_id,p_amount,p_method,v_reference,left(p_notes,1000),v_user)
 returning id into v_id;
 return v_id;
exception when unique_violation then
 raise exception 'This payment reference has already been recorded' using errcode='23505';
end; $$;

create or replace function public.submit_repair_warranty_claim(
 p_tenant_id uuid,p_ticket_id uuid,p_description text
) returns uuid language plpgsql security definer set search_path='' as $$
declare
 v_user uuid:=private.current_app_user_id(); v_role text; v_ticket public.repair_tickets%rowtype;
 v_id uuid; v_number text;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select tm.role into v_role from public.tenant_members tm
 where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
 if v_role is null or v_role not in ('owner','admin','branch_manager','receptionist') then
  raise exception 'Not authorized to submit warranty claims' using errcode='42501';
 end if;
 if p_description is null or length(trim(p_description)) not between 5 and 2000 then
  raise exception 'Claim description must be between 5 and 2,000 characters' using errcode='22023';
 end if;
 select * into v_ticket from public.repair_tickets t
 where t.id=p_ticket_id and t.tenant_id=p_tenant_id for update;
 if not found or not private.can_access_branch(p_tenant_id,v_ticket.branch_id)
   or v_ticket.status<>'collected' or v_ticket.collected_at is null
   or v_ticket.warranty_days<=0
   or now()>v_ticket.collected_at+(v_ticket.warranty_days||' days')::interval then
  raise exception 'This repair is not within its active warranty period' using errcode='22023';
 end if;
 if exists(select 1 from public.repair_warranty_claims c where c.tenant_id=p_tenant_id
   and c.repair_ticket_id=p_ticket_id and c.status in ('submitted','approved','in_progress')) then
  raise exception 'An active warranty claim already exists for this repair' using errcode='23505';
 end if;
 v_number:='WR-'||to_char(now() at time zone 'utc','YYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
 insert into public.repair_warranty_claims(tenant_id,branch_id,repair_ticket_id,claim_number,description,submitted_by)
 values(p_tenant_id,v_ticket.branch_id,p_ticket_id,v_number,trim(p_description),v_user)
 returning id into v_id;
 return v_id;
end; $$;

create or replace function public.update_repair_warranty_claim(
 p_tenant_id uuid,p_claim_id uuid,p_action text,p_note text default null
) returns void language plpgsql security definer set search_path='' as $$
declare v_user uuid:=private.current_app_user_id(); v_role text; v_claim public.repair_warranty_claims%rowtype;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select tm.role into v_role from public.tenant_members tm
 where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
 if v_role is null or v_role not in ('owner','admin','branch_manager') then
  raise exception 'Only managers may review warranty claims' using errcode='42501';
 end if;
 if p_action not in ('approve','reject','start','resolve')
   or (p_note is not null and length(p_note)>1000) then
  raise exception 'Invalid warranty claim action' using errcode='22023';
 end if;
 select * into v_claim from public.repair_warranty_claims c
 where c.id=p_claim_id and c.tenant_id=p_tenant_id for update;
 if not found or not private.can_access_branch(p_tenant_id,v_claim.branch_id) then
  raise exception 'Warranty claim not found' using errcode='P0002';
 end if;
 if (p_action='approve' and v_claim.status<>'submitted')
  or (p_action='reject' and v_claim.status<>'submitted')
  or (p_action='start' and v_claim.status<>'approved')
  or (p_action='resolve' and v_claim.status<>'in_progress') then
  raise exception 'Warranty claim cannot move from its current status' using errcode='22023';
 end if;
 update public.repair_warranty_claims set
  status=case p_action when 'approve' then 'approved' when 'reject' then 'rejected'
   when 'start' then 'in_progress' else 'resolved' end,
  resolution_note=coalesce(left(p_note,1000),resolution_note),
  reviewed_by=case when p_action in ('approve','reject') then v_user else reviewed_by end,
  reviewed_at=case when p_action in ('approve','reject') then now() else reviewed_at end,
  resolved_at=case when p_action='resolve' then now() else resolved_at end
 where id=p_claim_id;
end; $$;

revoke all on function public.record_repair_payment(uuid,uuid,numeric,text,text,text) from public,anon;
revoke all on function public.submit_repair_warranty_claim(uuid,uuid,text) from public,anon;
revoke all on function public.update_repair_warranty_claim(uuid,uuid,text,text) from public,anon;
grant execute on function public.record_repair_payment(uuid,uuid,numeric,text,text,text) to authenticated;
grant execute on function public.submit_repair_warranty_claim(uuid,uuid,text) to authenticated;
grant execute on function public.update_repair_warranty_claim(uuid,uuid,text,text) to authenticated;

comment on table public.repair_payments is 'Append-only branch-scoped repair payment ledger; payment writes use record_repair_payment.';
comment on table public.repair_warranty_claims is 'Branch-scoped warranty claims with manager-controlled state transitions.';
