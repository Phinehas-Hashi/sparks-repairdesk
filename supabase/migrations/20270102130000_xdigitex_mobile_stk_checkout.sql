-- Reserve one unlinked Xdigitex attempt per invoice before issuing an M-Pesa STK push.
-- The advisory lock prevents concurrent requests from sharing the same unlinked attempt.
begin;

create or replace function public.reserve_xdigitex_mobile_attempt(
  p_tenant_id uuid,
  p_invoice_id uuid
) returns uuid
language plpgsql
security definer
set search_path=''
as $$
declare
  i public.platform_invoices%rowtype;
  a public.platform_payment_attempts%rowtype;
begin
  if p_tenant_id is null or p_invoice_id is null then
    raise exception 'Tenant and invoice are required' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_invoice_id::text,0));

  select * into i
  from public.platform_invoices
  where id=p_invoice_id and tenant_id=p_tenant_id
  for update;
  if not found then raise exception 'Invoice not found' using errcode='P0002'; end if;
  if i.status not in ('issued','partially_paid','overdue') then
    raise exception 'Invoice is not open for payment' using errcode='22023';
  end if;
  if i.currency<>'KES' or i.total_amount<10 then
    raise exception 'Xdigitex mobile money requires at least KSh 10' using errcode='22023';
  end if;

  if exists(
    select 1 from public.platform_payment_attempts
    where invoice_id=i.id and provider='xdigitex_paylink'
      and status in ('created','pending') and provider_reference is not null
  ) then
    raise exception 'An Xdigitex payment is already awaiting confirmation' using errcode='55000';
  end if;

  select * into a
  from public.platform_payment_attempts
  where invoice_id=i.id and provider='xdigitex_paylink'
    and status in ('created','pending') and provider_reference is null
  order by created_at desc
  limit 1
  for update;
  if found then return a.id; end if;

  insert into public.platform_payment_attempts(
    invoice_id,provider,idempotency_key,amount,currency,status
  ) values(
    i.id,'xdigitex_paylink','xdigitex-mobile:'||i.id::text||':'||gen_random_uuid()::text,
    i.total_amount,i.currency,'created'
  ) returning id into a.id;

  return a.id;
end;
$$;

revoke all on function public.reserve_xdigitex_mobile_attempt(uuid,uuid) from public,anon,authenticated;
grant execute on function public.reserve_xdigitex_mobile_attempt(uuid,uuid) to service_role;

commit;
