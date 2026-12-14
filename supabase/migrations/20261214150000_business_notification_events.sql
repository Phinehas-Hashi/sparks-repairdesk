begin;

create or replace function private.notify_business_owners(
  p_tenant_id uuid,
  p_category text,
  p_severity text,
  p_title text,
  p_message text,
  p_action_url text default null,
  p_metadata jsonb default '{}'::jsonb
) returns integer
language plpgsql security definer set search_path = ''
as $$
declare v_count integer;
begin
  if p_category not in ('billing','team','support','system')
     or p_severity not in ('info','success','warning','critical') then
    raise exception 'Invalid business notification classification' using errcode = '22023';
  end if;
  insert into public.business_notifications(
    tenant_id,branch_id,recipient_user_id,category,severity,title,message,action_url,metadata
  )
  select p_tenant_id,null,tm.user_id,p_category,p_severity,left(p_title,160),left(p_message,1000),
    case when p_action_url like '/workspace/%' then p_action_url else null end,
    coalesce(p_metadata,'{}'::jsonb)
  from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.status='active' and tm.role in ('owner','admin');
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function private.notify_business_owners(uuid,text,text,text,text,text,jsonb) from public,anon,authenticated;

create or replace function private.notify_business_invoice_status()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if old.status is distinct from new.status then
    perform private.notify_business_owners(new.tenant_id,'billing',
      case when new.status in ('overdue','void') then 'warning'
           when new.status='paid' then 'success' else 'info' end,
      'Subscription invoice updated',
      format('Invoice %s changed from %s to %s. Amount: %s %s.',
        new.invoice_number,old.status,new.status,new.currency,to_char(new.total_amount,'FM999,999,990.00')),
      '/workspace/subscription',
      jsonb_build_object('invoice_id',new.id,'invoice_number',new.invoice_number,
        'from_status',old.status,'to_status',new.status,'event','invoice_status'));
  end if;
  return new;
end;
$$;
drop trigger if exists business_notify_invoice_status on public.platform_invoices;
create trigger business_notify_invoice_status after update of status on public.platform_invoices
for each row when (old.status is distinct from new.status)
execute function private.notify_business_invoice_status();

create or replace function private.notify_business_subscription_status()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if old.status is distinct from new.status then
    perform private.notify_business_owners(new.tenant_id,'billing',
      case when new.status in ('past_due','grace_period','restricted','cancelled') then 'warning'
           when new.status='active' then 'success' else 'info' end,
      'Subscription status changed',
      format('Your subscription changed from %s to %s.',old.status,new.status),
      '/workspace/subscription',
      jsonb_build_object('subscription_id',new.id,'from_status',old.status,
        'to_status',new.status,'event','subscription_status'));
  end if;
  return new;
end;
$$;
drop trigger if exists business_notify_subscription_status on public.tenant_subscriptions;
create trigger business_notify_subscription_status after update of status on public.tenant_subscriptions
for each row when (old.status is distinct from new.status)
execute function private.notify_business_subscription_status();

create or replace function private.notify_business_support_case()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if old.status is distinct from new.status then
    perform private.notify_business_owners(new.tenant_id,'support',
      case when new.status in ('resolved','closed') then 'success'
           when new.status='waiting_customer' then 'warning' else 'info' end,
      'Support request updated',
      format('Your support request "%s" changed from %s to %s.',
        new.subject,replace(old.status,'_',' '),replace(new.status,'_',' ')),
      '/workspace/support',
      jsonb_build_object('case_id',new.id,'from_status',old.status,
        'to_status',new.status,'event','support_status'));
  end if;
  return new;
end;
$$;
drop trigger if exists business_notify_support_case_status on public.platform_support_cases;
create trigger business_notify_support_case_status after update of status on public.platform_support_cases
for each row when (old.status is distinct from new.status)
execute function private.notify_business_support_case();

create or replace function private.notify_business_team_joined()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_email text;
begin
  if new.status='active' and (tg_op='INSERT' or old.status is distinct from new.status) then
    select email into v_email from private.app_users where id=new.user_id;
    perform private.notify_business_owners(new.tenant_id,'team','info',
      'A team member joined your workspace',
      format('%s joined your business workspace.',coalesce(v_email,'A team member')),
      '/workspace/team',
      jsonb_build_object('member_id',new.user_id,'event','team_member_joined'));
  end if;
  return new;
end;
$$;
drop trigger if exists business_notify_team_member_joined on public.tenant_members;
create trigger business_notify_team_member_joined
after insert or update of status on public.tenant_members
for each row execute function private.notify_business_team_joined();

comment on function private.notify_business_owners(uuid,text,text,text,text,text,jsonb) is
  'Delivers tenant billing, support and team notifications only to active owner/admin members.';

commit;
