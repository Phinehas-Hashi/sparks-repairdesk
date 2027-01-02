-- Automatically finalize Xdigitex-verified platform subscription and add-on invoices.
-- Only the server-side service role may call this function after retrieving payment status from Xdigitex.
create or replace function public.finalize_xdigitex_platform_invoice(
  p_reference text,
  p_status text,
  p_amount numeric,
  p_currency text
) returns text
language plpgsql
security definer
set search_path=''
as $$
declare
  a public.platform_payment_attempts%rowtype;
  i public.platform_invoices%rowtype;
  r public.tenant_subscription_requests%rowtype;
  s public.tenant_subscriptions%rowtype;
  addon_item record;
  period_end timestamptz;
begin
  if p_reference is null or length(p_reference)>180 then
    raise exception 'Invalid Xdigitex reference' using errcode='22023';
  end if;

  select pa.* into a
  from public.platform_payment_attempts pa
  where pa.provider='xdigitex_paylink' and pa.provider_reference=p_reference
  for update;
  if not found then raise exception 'Xdigitex invoice payment reference not found' using errcode='P0002'; end if;

  select * into i from public.platform_invoices where id=a.invoice_id for update;
  if not found then raise exception 'Linked invoice not found' using errcode='P0002'; end if;

  if p_status in ('failed','cancelled','expired') then
    if a.status<>'succeeded' then
      update public.platform_payment_attempts
      set status='failed',failure_code='provider_'||p_status,updated_at=now()
      where id=a.id;
    end if;
    return 'failed';
  end if;

  if p_status<>'completed' or p_amount is null
     or round(p_amount,2)<>round(a.amount,2)
     or round(p_amount,2)<>round(i.total_amount,2)
     or upper(trim(coalesce(p_currency,'')))<>upper(trim(i.currency::text))
     or upper(trim(coalesce(p_currency,'')))<>upper(trim(a.currency::text)) then
    raise exception 'Xdigitex payment does not match invoice amount or currency' using errcode='22023';
  end if;

  if i.status='paid' then
    if exists(select 1 from public.platform_payments pp where pp.attempt_id=a.id and pp.provider_reference=p_reference) then
      return 'completed';
    end if;
    raise exception 'Invoice is already paid with a different transaction' using errcode='23505';
  end if;
  if i.status not in ('issued','partially_paid','overdue') then
    raise exception 'Invoice is not eligible for payment finalization' using errcode='22023';
  end if;
  if a.status not in ('created','pending','processing','succeeded') then
    raise exception 'Payment attempt is not eligible for finalization' using errcode='22023';
  end if;
  if exists(select 1 from public.platform_payments pp where pp.provider='xdigitex_paylink' and pp.provider_reference=p_reference) then
    raise exception 'Xdigitex reference has already been recorded' using errcode='23505';
  end if;

  insert into public.platform_payments(invoice_id,attempt_id,provider,provider_reference,amount,currency,paid_at)
  values(i.id,a.id,'xdigitex_paylink',p_reference,i.total_amount,i.currency,now());

  update public.platform_payment_attempts
  set status='succeeded',provider_reference=p_reference,failure_code=null,updated_at=now()
  where id=a.id;
  update public.platform_invoices
  set amount_paid=total_amount,status='paid'
  where id=i.id;

  if i.subscription_request_id is null then
    if i.subscription_id is null then
      raise exception 'Add-on invoice is not linked to a subscription' using errcode='22023';
    end if;
    select * into s from public.tenant_subscriptions
    where id=i.subscription_id and tenant_id=i.tenant_id
      and status in ('trialing','active','past_due','grace_period')
    for update;
    if not found then raise exception 'Linked subscription is no longer eligible for add-on activation' using errcode='22023'; end if;

    for addon_item in
      select ii.id,ii.quantity,
        (ii.price_reference->>'addon_price_id')::uuid as addon_price_id,
        ii.price_reference->>'billing_type' as billing_type,
        (ii.price_reference->>'base_unit_price')::numeric as base_unit_price
      from public.platform_invoice_items ii
      where ii.invoice_id=i.id and ii.price_reference->>'kind'='addon'
    loop
      if addon_item.billing_type='recurring' then
        insert into public.tenant_subscription_items(
          subscription_id,addon_price_id,quantity,unit_price,currency,source_invoice_item_id
        ) values (
          s.id,addon_item.addon_price_id,addon_item.quantity::integer,
          addon_item.base_unit_price,i.currency,addon_item.id
        ) on conflict(source_invoice_item_id)
          where source_invoice_item_id is not null do nothing;
      end if;
    end loop;
    return 'completed';
  end if;

  select * into r from public.tenant_subscription_requests
  where id=i.subscription_request_id and tenant_id=i.tenant_id for update;
  if not found then raise exception 'Linked subscription request not found' using errcode='P0002'; end if;

  period_end:=case when r.billing_interval='year'
    then now()+interval '1 year' else now()+interval '1 month' end;

  select * into s from public.tenant_subscriptions
  where tenant_id=i.tenant_id and status in ('trialing','active','past_due','grace_period')
  order by created_at desc limit 1 for update;
  if found then
    update public.tenant_subscriptions
    set plan_version_id=r.requested_plan_version_id,status='active',
      billing_interval=r.billing_interval,currency=i.currency,
      current_period_start=now(),current_period_end=period_end,
      grace_ends_at=null,cancel_at_period_end=false,updated_at=now()
    where id=s.id;
  else
    insert into public.tenant_subscriptions(
      tenant_id,plan_version_id,status,billing_interval,currency,current_period_start,current_period_end
    ) values (
      i.tenant_id,r.requested_plan_version_id,'active',r.billing_interval,
      i.currency,now(),period_end
    );
  end if;

  update public.tenant_subscription_requests
  set status='completed',reviewed_at=now(),updated_at=now()
  where id=r.id;

  return 'completed';
end;
$$;

revoke all on function public.finalize_xdigitex_platform_invoice(text,text,numeric,text) from public,anon,authenticated;
grant execute on function public.finalize_xdigitex_platform_invoice(text,text,numeric,text) to service_role;
