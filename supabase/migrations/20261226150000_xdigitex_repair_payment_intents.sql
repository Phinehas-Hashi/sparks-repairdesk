-- Xdigitex-backed M-Pesa intents. Provider callbacks are only triggers; server code
-- must independently retrieve payment status before calling the finalizer RPC.
create table public.repair_payment_intents (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null,
 branch_id uuid not null,
 repair_ticket_id uuid not null,
 provider text not null default 'xdigitex' check(provider='xdigitex'),
 provider_reference text unique,
 amount numeric(12,2) not null check(amount>0),
 currency text not null default 'KES' check(currency='KES'),
 phone text not null check(phone ~ '^\\+254[0-9]{9}$'),
 status text not null default 'initiating'
   check(status in ('initiating','pending','processing','completed','failed')),
 created_by uuid not null references private.app_users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 verified_at timestamptz,
 failure_reason text,
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
 foreign key(tenant_id,repair_ticket_id) references public.repair_tickets(tenant_id,id) on delete restrict
);
create index repair_payment_intents_ticket_idx
 on public.repair_payment_intents(tenant_id,repair_ticket_id,created_at desc);
alter table public.repair_payment_intents enable row level security;
alter table public.repair_payment_intents force row level security;
create policy repair_payment_intents_branch_read on public.repair_payment_intents
 for select to authenticated using(private.can_access_branch(tenant_id,branch_id));
grant select on public.repair_payment_intents to authenticated;
revoke insert,update,delete on public.repair_payment_intents from anon,authenticated;

-- Atomically finalizes a provider-verified completed payment. Only service_role may call it.
create or replace function public.finalize_xdigitex_repair_payment(
 p_reference text, p_status text, p_amount numeric, p_currency text
) returns uuid language plpgsql security definer set search_path='' as $$
declare
 v_intent public.repair_payment_intents%rowtype;
 v_ticket public.repair_tickets%rowtype;
 v_paid numeric;
 v_payment_id uuid;
begin
 if p_reference is null or length(p_reference)>180 then
  raise exception 'Invalid provider reference' using errcode='22023';
 end if;
 select * into v_intent from public.repair_payment_intents
 where provider='xdigitex' and provider_reference=p_reference for update;
 if not found then raise exception 'Payment intent not found' using errcode='P0002'; end if;

 if p_status in ('failed','cancelled','expired') then
  if v_intent.status<>'completed' then
   update public.repair_payment_intents set status='failed',
    failure_reason='Provider reported failed payment',updated_at=now()
   where id=v_intent.id;
  end if;
  return null;
 end if;
 if p_status<>'completed' or p_currency is distinct from 'KES' or p_amount is null
   or round(p_amount,2)<>round(v_intent.amount,2) then
  raise exception 'Provider payment details do not match the intent' using errcode='22023';
 end if;
 if v_intent.status='completed' then
  select id into v_payment_id from public.repair_payments
   where tenant_id=v_intent.tenant_id and lower(reference)=lower(p_reference);
  return v_payment_id;
 end if;

 select * into v_ticket from public.repair_tickets
 where id=v_intent.repair_ticket_id and tenant_id=v_intent.tenant_id for update;
 if not found or v_ticket.branch_id<>v_intent.branch_id
   or v_ticket.status not in ('ready','collected') or v_ticket.estimate_amount is null then
  raise exception 'Repair ticket is not eligible for payment finalization' using errcode='22023';
 end if;
 select coalesce(sum(amount),0) into v_paid from public.repair_payments
 where tenant_id=v_intent.tenant_id and repair_ticket_id=v_intent.repair_ticket_id;
 if v_paid+v_intent.amount>v_ticket.estimate_amount then
  raise exception 'Payment exceeds outstanding repair balance' using errcode='22023';
 end if;

 insert into public.repair_payments
  (tenant_id,branch_id,repair_ticket_id,amount,payment_method,reference,notes,received_by)
 values
  (v_intent.tenant_id,v_intent.branch_id,v_intent.repair_ticket_id,
   v_intent.amount,'mpesa',p_reference,'Xdigitex provider-verified M-Pesa payment',v_intent.created_by)
 returning id into v_payment_id;
 update public.repair_payment_intents set status='completed',verified_at=now(),
  updated_at=now(),failure_reason=null where id=v_intent.id;
 return v_payment_id;
exception when unique_violation then
 raise exception 'Provider reference has already been recorded' using errcode='23505';
end; $$;

revoke all on function public.finalize_xdigitex_repair_payment(text,text,numeric,text) from public,anon,authenticated;
grant execute on function public.finalize_xdigitex_repair_payment(text,text,numeric,text) to service_role;

-- Prevent staff-entered references from bypassing provider verification.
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
   or p_method not in ('cash','card','bank_transfer')
   or (v_reference is not null and length(v_reference)>120)
   or (p_notes is not null and length(p_notes)>1000) then
  raise exception 'Invalid repair payment details; M-Pesa must be provider verified' using errcode='22023';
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
revoke all on function public.record_repair_payment(uuid,uuid,numeric,text,text,text) from public,anon;
grant execute on function public.record_repair_payment(uuid,uuid,numeric,text,text,text) to authenticated;
comment on table public.repair_payment_intents is 'Xdigitex M-Pesa payment intents; completed payments are recorded only after server-side provider verification.';
