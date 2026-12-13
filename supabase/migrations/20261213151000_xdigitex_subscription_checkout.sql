begin;
alter table public.platform_invoices add column if not exists subscription_request_id uuid references public.tenant_subscription_requests(id);
create unique index if not exists platform_invoices_subscription_request_uidx on public.platform_invoices(subscription_request_id) where subscription_request_id is not null;

create or replace function public.create_xdigitex_subscription_checkout(p_tenant_id uuid,p_plan_version_id uuid,p_billing_interval text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=private.current_app_user_id(); r public.tenant_subscription_requests%rowtype; i public.platform_invoices%rowtype;
a public.platform_payment_attempts%rowtype; role_name text; price numeric(12,2); curr char(3); sub_id uuid;
begin
 if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_tenant_id::text,0));
 select role into role_name from public.tenant_members where tenant_id=p_tenant_id and user_id=u and status='active';
 if coalesce(role_name,'') not in ('owner','admin') then raise exception 'Business owner access required' using errcode='42501'; end if;
 if p_billing_interval not in ('month','year') then raise exception 'Select monthly or annual billing'; end if;
 select case when p_billing_interval='year' then pv.annual_price else pv.monthly_price end,pv.currency into price,curr
 from public.platform_plan_versions pv join public.platform_plans p on p.id=pv.plan_id
 where pv.id=p_plan_version_id and pv.is_published and p.is_active and pv.effective_from<=now() and (pv.effective_until is null or pv.effective_until>now());
 if not found or price is null or price<=0 then raise exception 'This package is unavailable for checkout'; end if;
 select * into r from public.tenant_subscription_requests where tenant_id=p_tenant_id and status in ('pending','invoiced') order by created_at desc limit 1 for update;
 if found then
   if r.requested_plan_version_id<>p_plan_version_id or r.billing_interval<>p_billing_interval then raise exception 'A different package request is awaiting payment. Resume or resolve its invoice first.'; end if;
 else
   insert into public.tenant_subscription_requests(tenant_id,requested_plan_version_id,billing_interval,requested_by,status)
   values(p_tenant_id,p_plan_version_id,p_billing_interval,u,'pending') returning * into r;
 end if;
 select * into i from public.platform_invoices where subscription_request_id=r.id for update;
 if not found then
   select id into sub_id from public.tenant_subscriptions where tenant_id=p_tenant_id and status in ('trialing','active','past_due','grace_period') order by created_at desc limit 1;
   insert into public.platform_invoices(tenant_id,subscription_id,subscription_request_id,invoice_number,currency,subtotal,tax_amount,total_amount,amount_paid,status,issued_at,due_at)
   values(p_tenant_id,sub_id,r.id,'SRD-SUB-'||to_char(now() at time zone 'UTC','YYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),curr,price,0,price,0,'issued',now(),now()+interval '7 days') returning * into i;
   insert into public.platform_payment_attempts(invoice_id,provider,idempotency_key,amount,currency,status)
   values(i.id,'xdigitex_paylink','xdigitex-subscription:'||r.id::text,price,curr,'pending') returning * into a;
   update public.tenant_subscription_requests set status='invoiced',updated_at=now() where id=r.id;
 else
   select * into a from public.platform_payment_attempts where invoice_id=i.id and provider='xdigitex_paylink' order by created_at desc limit 1;
   if not found then
     insert into public.platform_payment_attempts(invoice_id,provider,idempotency_key,amount,currency,status)
     values(i.id,'xdigitex_paylink','xdigitex-subscription:'||r.id::text,i.total_amount,i.currency,'pending') returning * into a;
   end if;
 end if;
 return jsonb_build_object('request_id',r.id,'invoice_id',i.id,'invoice_number',i.invoice_number,'amount',i.total_amount,'currency',i.currency,'invoice_status',i.status,'payment_attempt_id',a.id,'provider_reference',a.provider_reference);
end; $$;

create or replace function public.tenant_submit_xdigitex_reference(p_tenant_id uuid,p_invoice_id uuid,p_provider_reference text)
returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=private.current_app_user_id(); role_name text; aid uuid; ref text:=nullif(trim(p_provider_reference),'');
begin
 select role into role_name from public.tenant_members where tenant_id=p_tenant_id and user_id=u and status='active';
 if u is null or coalesce(role_name,'') not in ('owner','admin') then raise exception 'Business owner access required' using errcode='42501'; end if;
 if ref is null or length(ref)>120 then raise exception 'Enter the transaction reference from your Xdigitex receipt'; end if;
 select pa.id into aid from public.platform_payment_attempts pa join public.platform_invoices i on i.id=pa.invoice_id
 where i.id=p_invoice_id and i.tenant_id=p_tenant_id and i.status in ('issued','partially_paid','overdue') and pa.provider='xdigitex_paylink' and pa.status in ('created','pending')
 order by pa.created_at desc limit 1 for update of pa;
 if aid is null then raise exception 'No open Xdigitex payment attempt was found'; end if;
 update public.platform_payment_attempts set provider_reference=ref,updated_at=now() where id=aid;
end; $$;

create or replace function public.platform_founder_xdigitex_reconciliation_queue(p_limit integer default 100)
returns table(invoice_id uuid,tenant_id uuid,tenant_name text,invoice_number text,total_amount numeric,currency character,invoice_status text,invoice_created_at timestamptz,plan_name text,billing_interval text,provider_reference text,attempt_status text)
language plpgsql stable security definer set search_path='' as $$
begin
 if not private.is_platform_operator(array['owner']) then raise exception 'Founder access required' using errcode='42501'; end if;
 return query select i.id,i.tenant_id,t.name,i.invoice_number,i.total_amount,i.currency,i.status,i.created_at,p.name,r.billing_interval,a.provider_reference,a.status
 from public.platform_invoices i join public.tenants t on t.id=i.tenant_id join public.tenant_subscription_requests r on r.id=i.subscription_request_id
 join public.platform_plan_versions pv on pv.id=r.requested_plan_version_id join public.platform_plans p on p.id=pv.plan_id
 left join lateral (select pa.provider_reference,pa.status from public.platform_payment_attempts pa where pa.invoice_id=i.id and pa.provider='xdigitex_paylink' order by pa.created_at desc limit 1) a on true
 where i.status in ('issued','partially_paid','overdue') order by i.created_at asc limit greatest(1,least(coalesce(p_limit,100),300));
end; $$;

create or replace function public.platform_founder_reconcile_xdigitex_payment(p_invoice_id uuid,p_provider_reference text,p_confirmed_amount numeric,p_founder_note text default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.current_app_user_id(); i public.platform_invoices%rowtype; a public.platform_payment_attempts%rowtype;
r public.tenant_subscription_requests%rowtype; s public.tenant_subscriptions%rowtype; ref text:=nullif(trim(p_provider_reference),'');
note_text text:=nullif(left(trim(coalesce(p_founder_note,'')),1000),''); period_end timestamptz; before_row jsonb;
begin
 if not private.is_platform_operator(array['owner']) then raise exception 'Founder access required' using errcode='42501'; end if;
 if ref is null or length(ref)>120 then raise exception 'A valid Xdigitex transaction reference is required'; end if;
 select * into i from public.platform_invoices where id=p_invoice_id for update;
 if not found then raise exception 'Invoice not found'; end if;
 if i.status='paid' then
   if exists(select 1 from public.platform_payments where invoice_id=i.id and provider='xdigitex_paylink' and provider_reference=ref) then return true; end if;
   raise exception 'Invoice already reconciled with another transaction';
 end if;
 if i.status not in ('issued','partially_paid','overdue') then raise exception 'Invoice is not open'; end if;
 if p_confirmed_amount is null or p_confirmed_amount<>i.total_amount then raise exception 'Confirmed amount must exactly match invoice total'; end if;
 select * into a from public.platform_payment_attempts where invoice_id=i.id and provider='xdigitex_paylink' and status in ('created','pending') order by created_at desc limit 1 for update;
 if not found then raise exception 'Open Xdigitex payment attempt not found'; end if;
 if a.provider_reference is not null and a.provider_reference<>ref then raise exception 'Transaction reference does not match the business submission'; end if;
 if exists(select 1 from public.platform_payments where provider='xdigitex_paylink' and provider_reference=ref) then raise exception 'Transaction reference already used'; end if;
 select * into r from public.tenant_subscription_requests where id=i.subscription_request_id for update;
 if not found then raise exception 'Linked subscription request not found'; end if;
 before_row:=to_jsonb(i);
 insert into public.platform_payments(invoice_id,attempt_id,provider,provider_reference,amount,currency,paid_at)
 values(i.id,a.id,'xdigitex_paylink',ref,i.total_amount,i.currency,now());
 update public.platform_payment_attempts set provider_reference=ref,status='succeeded',updated_at=now() where id=a.id;
 update public.platform_invoices set amount_paid=total_amount,status='paid' where id=i.id;
 period_end:=case when r.billing_interval='year' then now()+interval '1 year' else now()+interval '1 month' end;
 select * into s from public.tenant_subscriptions where tenant_id=i.tenant_id and status in ('trialing','active','past_due','grace_period') order by created_at desc limit 1 for update;
 if found then
   update public.tenant_subscriptions set plan_version_id=r.requested_plan_version_id,status='active',billing_interval=r.billing_interval,currency=i.currency,current_period_start=now(),current_period_end=period_end,grace_ends_at=null,cancel_at_period_end=false,updated_at=now() where id=s.id;
 else
   insert into public.tenant_subscriptions(tenant_id,plan_version_id,status,billing_interval,currency,current_period_start,current_period_end)
   values(i.tenant_id,r.requested_plan_version_id,'active',r.billing_interval,i.currency,now(),period_end);
 end if;
 update public.tenant_subscription_requests set status='completed',reviewed_by=actor,reviewed_at=now(),founder_notes=coalesce(note_text,founder_notes),updated_at=now() where id=r.id;
 insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
 values(actor,'reconcile_xdigitex_subscription_payment','platform_invoice',i.id,before_row,jsonb_build_object('status','paid','provider','xdigitex_paylink','provider_reference',ref,'amount',i.total_amount,'subscription_status','active','founder_note',note_text));
 return true;
end; $$;

revoke all on function public.create_xdigitex_subscription_checkout(uuid,uuid,text) from public,anon;
revoke all on function public.tenant_submit_xdigitex_reference(uuid,uuid,text) from public,anon;
revoke all on function public.platform_founder_xdigitex_reconciliation_queue(integer) from public,anon;
revoke all on function public.platform_founder_reconcile_xdigitex_payment(uuid,text,numeric,text) from public,anon;
grant execute on function public.create_xdigitex_subscription_checkout(uuid,uuid,text) to authenticated;
grant execute on function public.tenant_submit_xdigitex_reference(uuid,uuid,text) to authenticated;
grant execute on function public.platform_founder_xdigitex_reconciliation_queue(integer) to authenticated;
grant execute on function public.platform_founder_reconcile_xdigitex_payment(uuid,text,numeric,text) to authenticated;
commit;