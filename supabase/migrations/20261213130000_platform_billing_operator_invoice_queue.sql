create or replace function public.platform_billing_invoice_queue(p_limit integer default 100)
returns table (
  invoice_id uuid,
  tenant_id uuid,
  tenant_name text,
  invoice_number text,
  currency character(3),
  total_amount numeric,
  amount_paid numeric,
  balance_due numeric,
  invoice_status text,
  issued_at timestamptz,
  due_at timestamptz,
  subscription_status text,
  billing_interval text,
  latest_attempt_status text,
  latest_attempt_provider text,
  latest_attempt_reference text,
  latest_attempt_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not private.is_platform_operator(array['owner','billing']) then
    raise exception 'Billing administrator access required' using errcode = '42501';
  end if;

  return query
  select
    i.id,
    i.tenant_id,
    t.name,
    i.invoice_number,
    i.currency,
    i.total_amount,
    i.amount_paid,
    greatest(i.total_amount - i.amount_paid, 0),
    i.status,
    i.issued_at,
    i.due_at,
    s.status,
    s.billing_interval,
    a.status,
    a.provider,
    a.provider_reference,
    a.created_at
  from public.platform_invoices i
  join public.tenants t on t.id = i.tenant_id
  left join public.tenant_subscriptions s on s.id = i.subscription_id
  left join lateral (
    select pa.status, pa.provider, pa.provider_reference, pa.created_at
    from public.platform_payment_attempts pa
    where pa.invoice_id = i.id
    order by pa.created_at desc
    limit 1
  ) a on true
  order by
    case when i.status in ('issued','overdue','partially_paid') then 0 else 1 end,
    coalesce(i.due_at, i.issued_at, i.created_at) asc,
    i.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 300));
end;
$function$;

revoke all on function public.platform_billing_invoice_queue(integer) from public;
grant execute on function public.platform_billing_invoice_queue(integer) to authenticated;
