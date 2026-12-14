begin;

alter table public.tenant_subscription_items
  add column if not exists source_invoice_item_id uuid references public.platform_invoice_items(id);
create unique index if not exists tenant_subscription_items_source_invoice_item_uidx
  on public.tenant_subscription_items(source_invoice_item_id)
  where source_invoice_item_id is not null;

create or replace function public.create_xdigitex_subscription_checkout(
  p_tenant_id uuid,p_plan_version_id uuid,p_billing_interval text
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  u uuid:=private.current_app_user_id();
  r public.tenant_subscription_requests%rowtype;
  i public.platform_invoices%rowtype;
  a public.platform_payment_attempts%rowtype;
  role_name text;
  price numeric(12,2);
  curr char(3);
  sub_id uuid;
  plan_name text;
  plan_version integer;
begin
  if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_tenant_id::text,0));
  select role into role_name from public.tenant_members
  where tenant_id=p_tenant_id and user_id=u and status='active';
  if coalesce(role_name,'') not in ('owner','admin') then
    raise exception 'Business owner access required' using errcode='42501';
  end if;
  if p_billing_interval not in ('month','year') then raise exception 'Select monthly or annual billing'; end if;
  select case when p_billing_interval='year' then pv.annual_price else pv.monthly_price end,
    pv.currency,p.name,pv.version
  into price,curr,plan_name,plan_version
  from public.platform_plan_versions pv
  join public.platform_plans p on p.id=pv.plan_id
  where pv.id=p_plan_version_id and pv.is_published and p.is_active
    and pv.effective_from<=now() and (pv.effective_until is null or pv.effective_until>now());
  if not found or price is null or price<=0 then raise exception 'This package is unavailable for checkout'; end if;

  select * into r from public.tenant_subscription_requests
  where tenant_id=p_tenant_id and status in ('pending','invoiced')
  order by created_at desc limit 1 for update;
  if found then
    if r.requested_plan_version_id<>p_plan_version_id or r.billing_interval<>p_billing_interval then
      raise exception 'A different package request is awaiting payment. Resume or resolve its invoice first.';
    end if;
  else
    insert into public.tenant_subscription_requests(
      tenant_id,requested_plan_version_id,billing_interval,requested_by,status
    ) values(p_tenant_id,p_plan_version_id,p_billing_interval,u,'pending')
    returning * into r;
  end if;

  select * into i from public.platform_invoices
  where subscription_request_id=r.id for update;
  if not found then
    select id into sub_id from public.tenant_subscriptions
    where tenant_id=p_tenant_id and status in ('trialing','active','past_due','grace_period')
    order by created_at desc limit 1;
    insert into public.platform_invoices(
      tenant_id,subscription_id,subscription_request_id,invoice_number,currency,
      subtotal,tax_amount,total_amount,amount_paid,status,issued_at,due_at
    ) values(
      p_tenant_id,sub_id,r.id,
      'SRD-SUB-'||to_char(now() at time zone 'UTC','YYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
      curr,price,0,price,0,'issued',now(),now()+interval '7 days'
    ) returning * into i;
    insert into public.platform_payment_attempts(
      invoice_id,provider,idempotency_key,amount,currency,status
    ) values(i.id,'xdigitex_paylink','xdigitex-subscription:'||r.id::text,price,curr,'pending')
    returning * into a;
    update public.tenant_subscription_requests set status='invoiced',updated_at=now() where id=r.id;
  else
    select * into a from public.platform_payment_attempts
    where invoice_id=i.id and provider='xdigitex_paylink' and status in ('created','pending')
    order by created_at desc limit 1;
    if not found then
      insert into public.platform_payment_attempts(
        invoice_id,provider,idempotency_key,amount,currency,status
      ) values(i.id,'xdigitex_paylink','xdigitex-subscription-retry:'||gen_random_uuid()::text,i.total_amount,i.currency,'pending')
      returning * into a;
    end if;
  end if;

  if not exists(select 1 from public.platform_invoice_items where invoice_id=i.id) then
    insert into public.platform_invoice_items(
      invoice_id,description,quantity,unit_price,line_total,price_reference
    ) values(
      i.id,plan_name||' package — '||p_billing_interval||' billing',1,price,price,
      jsonb_build_object(
        'kind','subscription_plan','plan_version_id',p_plan_version_id,
        'plan_version',plan_version,'billing_interval',p_billing_interval,
        'unit_price',price,'currency',curr
      )
    );
  end if;

  return jsonb_build_object(
    'request_id',r.id,'invoice_id',i.id,'invoice_number',i.invoice_number,
    'amount',i.total_amount,'currency',i.currency,'invoice_status',i.status,
    'payment_attempt_id',a.id,'provider_reference',a.provider_reference
  );
end;
$$;

create or replace function public.create_xdigitex_addon_checkout(
  p_tenant_id uuid,
  p_addon_price_id uuid,
  p_quantity integer default 1
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  u uuid:=private.current_app_user_id();
  role_name text;
  s public.tenant_subscriptions%rowtype;
  ap public.platform_addon_prices%rowtype;
  addon public.platform_addons%rowtype;
  i public.platform_invoices%rowtype;
  a public.platform_payment_attempts%rowtype;
  multiplier numeric(12,2):=1;
  charged_unit numeric(12,2);
  line_total numeric(12,2);
  invoice_item_id uuid;
  addon_label text;
begin
  if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_quantity is null or p_quantity<1 or p_quantity>20 then
    raise exception 'Select a quantity between 1 and 20';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_tenant_id::text,0));
  select role into role_name from public.tenant_members
  where tenant_id=p_tenant_id and user_id=u and status='active';
  if coalesce(role_name,'') not in ('owner','admin') then
    raise exception 'Business owner access required' using errcode='42501';
  end if;
  select * into s from public.tenant_subscriptions
  where tenant_id=p_tenant_id and status in ('trialing','active','past_due','grace_period')
  order by created_at desc limit 1 for update;
  if not found then raise exception 'Choose and activate a subscription package before purchasing add-ons'; end if;
  select * into ap from public.platform_addon_prices
  where id=p_addon_price_id and is_published and effective_from<=now()
    and (effective_until is null or effective_until>now());
  if not found then raise exception 'This add-on price is not currently available'; end if;
  select * into addon from public.platform_addons
  where id=ap.addon_id and is_active;
  if not found then raise exception 'This add-on is not currently available'; end if;
  if addon.billing_type='usage' then raise exception 'Usage-based add-ons are not available for fixed-price checkout'; end if;
  if ap.currency<>s.currency then raise exception 'Add-on currency must match the current subscription currency'; end if;
  if addon.billing_type='one_time' and ap.billing_interval<>'one_time' then
    raise exception 'One-time add-ons must use one-time pricing';
  elsif addon.billing_type='recurring' and ap.billing_interval not in ('month','year') then
    raise exception 'Recurring add-ons must use monthly or annual pricing';
  end if;
  if ap.billing_interval='year' and s.billing_interval<>'year' then
    raise exception 'Annual add-on pricing requires an annual subscription';
  end if;
  if ap.billing_interval='month' and s.billing_interval='year' then multiplier:=10; end if;
  charged_unit:=ap.unit_price*multiplier;
  line_total:=charged_unit*p_quantity;
  if line_total<=0 then raise exception 'This add-on cannot be invoiced at zero value'; end if;
  addon_label:=addon.name;

  select * into i from public.platform_invoices inv
  where inv.tenant_id=p_tenant_id and inv.subscription_id=s.id
    and inv.status in ('issued','partially_paid','overdue')
    and exists(
      select 1 from public.platform_invoice_items ii
      where ii.invoice_id=inv.id
        and ii.price_reference->>'addon_price_id'=ap.id::text
        and ii.price_reference->>'quantity'=p_quantity::text
    )
  order by inv.created_at desc limit 1 for update;
  if found then
    select * into a from public.platform_payment_attempts
    where invoice_id=i.id and provider='xdigitex_paylink' and status in ('created','pending')
    order by created_at desc limit 1;
    if not found then
      insert into public.platform_payment_attempts(invoice_id,provider,idempotency_key,amount,currency,status)
      values(i.id,'xdigitex_paylink','xdigitex-addon-retry:'||gen_random_uuid()::text,i.total_amount,i.currency,'pending')
      returning * into a;
    end if;
    return jsonb_build_object('invoice_id',i.id,'invoice_number',i.invoice_number,
      'amount',i.total_amount,'currency',i.currency,'invoice_status',i.status,
      'payment_attempt_id',a.id);
  end if;

  insert into public.platform_invoices(
    tenant_id,subscription_id,invoice_number,currency,subtotal,tax_amount,total_amount,
    amount_paid,status,issued_at,due_at
  ) values(
    p_tenant_id,s.id,
    'SRD-ADD-'||to_char(now() at time zone 'UTC','YYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
    ap.currency, line_total,0,line_total,0,'issued',now(),now()+interval '7 days'
  ) returning * into i;

  insert into public.platform_invoice_items(invoice_id,description,quantity,unit_price,line_total,price_reference)
  values(
    i.id,addon_label,p_quantity,charged_unit,line_total,
    jsonb_build_object(
      'kind','addon','addon_id',addon.id,'addon_code',addon.code,
      'addon_price_id',ap.id,'billing_type',addon.billing_type,
      'billing_interval',ap.billing_interval,'base_unit_price',ap.unit_price,
      'unit_label',ap.unit_label,'quantity',p_quantity,
      'annual_discount_months',case when multiplier=10 then 2 else 0 end
    )
  ) returning id into invoice_item_id;

  insert into public.platform_payment_attempts(invoice_id,provider,idempotency_key,amount,currency,status)
  values(i.id,'xdigitex_paylink','xdigitex-addon:'||invoice_item_id::text,line_total,ap.currency,'pending')
  returning * into a;

  return jsonb_build_object('invoice_id',i.id,'invoice_number',i.invoice_number,
    'amount',i.total_amount,'currency',i.currency,'invoice_status',i.status,
    'payment_attempt_id',a.id);
end;
$$;

revoke all on function public.create_xdigitex_addon_checkout(uuid,uuid,integer) from public,anon;
grant execute on function public.create_xdigitex_addon_checkout(uuid,uuid,integer) to authenticated;

create or replace function public.platform_founder_xdigitex_reconciliation_queue(p_limit integer default 100)
returns table(
  invoice_id uuid,tenant_id uuid,tenant_name text,invoice_number text,total_amount numeric,
  currency character,invoice_status text,invoice_created_at timestamptz,
  plan_name text,billing_interval text,provider_reference text,attempt_status text
)
language plpgsql
stable
security definer
set search_path=''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  return query
  select i.id,i.tenant_id,t.name,i.invoice_number,i.total_amount,i.currency,i.status,i.created_at,
    coalesce(p.name,'Add-ons: '||nullif(lines.description,''),'Add-on purchase'),
    coalesce(r.billing_interval,lines.billing_interval,'one_time'),
    a.provider_reference,a.status
  from public.platform_invoices i
  join public.tenants t on t.id=i.tenant_id
  left join public.tenant_subscription_requests r on r.id=i.subscription_request_id
  left join public.platform_plan_versions pv on pv.id=r.requested_plan_version_id
  left join public.platform_plans p on p.id=pv.plan_id
  left join lateral(
    select string_agg(ii.description,', ' order by ii.id) as description,
      max(ii.price_reference->>'billing_interval') as billing_interval
    from public.platform_invoice_items ii where ii.invoice_id=i.id
  ) lines on true
  left join lateral(
    select pa.provider_reference,pa.status
    from public.platform_payment_attempts pa
    where pa.invoice_id=i.id and pa.provider='xdigitex_paylink'
    order by pa.created_at desc limit 1
  ) a on true
  where i.status in ('issued','partially_paid','overdue')
    and (
      i.subscription_request_id is not null
      or exists(select 1 from public.platform_invoice_items ii
        where ii.invoice_id=i.id and ii.price_reference->>'kind'='addon')
    )
  order by i.created_at asc
  limit greatest(1,least(coalesce(p_limit,100),300));
end;
$$;

create or replace function public.platform_founder_reconcile_xdigitex_payment(
  p_invoice_id uuid,p_provider_reference text,p_confirmed_amount numeric,p_founder_note text default null
)
returns boolean
language plpgsql
security definer
set search_path=''
as $$
declare
  actor uuid:=private.current_app_user_id();
  i public.platform_invoices%rowtype;
  a public.platform_payment_attempts%rowtype;
  r public.tenant_subscription_requests%rowtype;
  s public.tenant_subscriptions%rowtype;
  ref text:=nullif(trim(p_provider_reference),'');
  note_text text:=nullif(left(trim(coalesce(p_founder_note,'')),1000),'');
  period_end timestamptz;
  before_row jsonb;
  has_request boolean:=false;
  addon_item record;
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  if ref is null or length(ref)>120 then raise exception 'A valid Xdigitex transaction reference is required'; end if;
  select * into i from public.platform_invoices where id=p_invoice_id for update;
  if not found then raise exception 'Invoice not found'; end if;
  if i.status='paid' then
    if exists(select 1 from public.platform_payments where invoice_id=i.id and provider='xdigitex_paylink' and provider_reference=ref) then return true; end if;
    raise exception 'Invoice already reconciled with another transaction';
  end if;
  if i.status not in ('issued','partially_paid','overdue') then raise exception 'Invoice is not open'; end if;
  if p_confirmed_amount is null or p_confirmed_amount<>i.total_amount then
    raise exception 'Confirmed amount must exactly match invoice total';
  end if;
  select * into a from public.platform_payment_attempts
  where invoice_id=i.id and provider='xdigitex_paylink' and status in ('created','pending')
  order by created_at desc limit 1 for update;
  if not found then raise exception 'Open Xdigitex payment attempt not found'; end if;
  if a.provider_reference is not null and a.provider_reference<>ref then
    raise exception 'Transaction reference does not match the business submission';
  end if;
  if exists(select 1 from public.platform_payments where provider='xdigitex_paylink' and provider_reference=ref) then
    raise exception 'Transaction reference already used';
  end if;
  before_row:=to_jsonb(i);
  insert into public.platform_payments(invoice_id,attempt_id,provider,provider_reference,amount,currency,paid_at)
  values(i.id,a.id,'xdigitex_paylink',ref,i.total_amount,i.currency,now());
  update public.platform_payment_attempts set provider_reference=ref,status='succeeded',updated_at=now() where id=a.id;
  update public.platform_invoices set amount_paid=total_amount,status='paid' where id=i.id;

  if i.subscription_request_id is null then
    if i.subscription_id is null then raise exception 'Add-on invoice is not linked to a subscription'; end if;
    select * into s from public.tenant_subscriptions
    where id=i.subscription_id and tenant_id=i.tenant_id
      and status in ('trialing','active','past_due','grace_period')
    for update;
    if not found then raise exception 'The linked subscription is no longer eligible for add-on activation'; end if;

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
        ) values(
          s.id,addon_item.addon_price_id,addon_item.quantity,addon_item.base_unit_price,i.currency,addon_item.id
        ) on conflict(source_invoice_item_id) where source_invoice_item_id is not null do nothing;
      end if;
    end loop;

    insert into public.platform_commercial_audit(
      actor_app_user_id,action,entity_type,entity_id,before_state,after_state
    ) values(
      actor,'reconcile_xdigitex_addon_payment','platform_invoice',i.id,before_row,
      jsonb_build_object('status','paid','provider','xdigitex_paylink','provider_reference',ref,
        'amount',i.total_amount,'subscription_id',s.id,'founder_note',note_text)
    );
    return true;
  end if;

  select * into r from public.tenant_subscription_requests where id=i.subscription_request_id for update;
  if not found then raise exception 'Linked subscription request not found'; end if;
  period_end:=case when r.billing_interval='year' then now()+interval '1 year' else now()+interval '1 month' end;
  select * into s from public.tenant_subscriptions
  where tenant_id=i.tenant_id and status in ('trialing','active','past_due','grace_period')
  order by created_at desc limit 1 for update;
  if found then
    update public.tenant_subscriptions set plan_version_id=r.requested_plan_version_id,status='active',
      billing_interval=r.billing_interval,currency=i.currency,current_period_start=now(),
      current_period_end=period_end,grace_ends_at=null,cancel_at_period_end=false,updated_at=now()
    where id=s.id;
  else
    insert into public.tenant_subscriptions(
      tenant_id,plan_version_id,status,billing_interval,currency,current_period_start,current_period_end
    ) values(i.tenant_id,r.requested_plan_version_id,'active',r.billing_interval,i.currency,now(),period_end);
  end if;
  update public.tenant_subscription_requests set status='completed',reviewed_by=actor,reviewed_at=now(),
    founder_notes=coalesce(note_text,founder_notes),updated_at=now() where id=r.id;
  insert into public.platform_commercial_audit(
    actor_app_user_id,action,entity_type,entity_id,before_state,after_state
  ) values(
    actor,'reconcile_xdigitex_subscription_payment','platform_invoice',i.id,before_row,
    jsonb_build_object('status','paid','provider','xdigitex_paylink','provider_reference',ref,
      'amount',i.total_amount,'subscription_status','active','founder_note',note_text)
  );
  return true;
end;
$$;

commit;
