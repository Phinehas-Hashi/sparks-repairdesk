begin;
revoke update on public.platform_notifications from authenticated;
grant update(read_at,archived_at) on public.platform_notifications to authenticated;

create or replace function private.notify_platform_operators(
 p_category text,p_severity text,p_title text,p_message text,p_action_url text default null,p_metadata jsonb default '{}'::jsonb
) returns integer language plpgsql security definer set search_path = ''
as $$
declare v_count integer;
begin
 insert into public.platform_notifications(recipient_user_id,category,severity,title,message,action_url,metadata)
 select po.app_user_id,p_category,p_severity,left(p_title,160),left(p_message,2000),
   case when p_action_url like '/founder/%' then p_action_url else null end,coalesce(p_metadata,'{}'::jsonb)
 from private.platform_operators po;
 get diagnostics v_count = row_count;
 return v_count;
end;
$$;
revoke all on function private.notify_platform_operators(text,text,text,text,text,jsonb) from public,anon,authenticated;

create or replace function private.notify_new_tenant()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
 perform private.notify_platform_operators('business','success','New business registered',
   format('%s has created a RepairDesk workspace.',new.name),'/founder/businesses',
   jsonb_build_object('tenant_id',new.id,'tenant_name',new.name));
 return new;
end;
$$;
drop trigger if exists platform_notify_new_tenant on public.tenants;
create trigger platform_notify_new_tenant after insert on public.tenants
for each row execute function private.notify_new_tenant();

create or replace function private.notify_subscription_status_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_name text;
begin
 if old.status is distinct from new.status then
  select name into v_name from public.tenants where id=new.tenant_id;
  perform private.notify_platform_operators('billing',
    case when new.status in ('past_due','restricted','cancelled') then 'warning' else 'info' end,
    'Subscription status changed',
    format('%s subscription changed from %s to %s.',coalesce(v_name,'A business'),old.status,new.status),
    '/founder/subscriptions',jsonb_build_object('subscription_id',new.id,'tenant_id',new.tenant_id,'old_status',old.status,'new_status',new.status));
 end if;
 return new;
end;
$$;
drop trigger if exists platform_notify_subscription_status on public.tenant_subscriptions;
create trigger platform_notify_subscription_status after update of status on public.tenant_subscriptions
for each row execute function private.notify_subscription_status_change();

create or replace function private.notify_platform_payment()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_name text;
begin
 select t.name into v_name from public.platform_invoices i join public.tenants t on t.id=i.tenant_id where i.id=new.invoice_id;
 perform private.notify_platform_operators('billing','success','Platform payment recorded',
   format('A payment of %s %s was recorded for %s.',new.currency,new.amount,coalesce(v_name,'a business')),
   '/founder/subscriptions',jsonb_build_object('payment_id',new.id,'invoice_id',new.invoice_id,'amount',new.amount,'currency',new.currency));
 return new;
end;
$$;
drop trigger if exists platform_notify_payment on public.platform_payments;
create trigger platform_notify_payment after insert on public.platform_payments
for each row execute function private.notify_platform_payment();
commit;