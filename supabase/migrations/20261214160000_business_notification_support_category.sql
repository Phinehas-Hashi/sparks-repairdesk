begin;
alter table public.business_notifications drop constraint if exists business_notifications_category_check;
alter table public.business_notifications add constraint business_notifications_category_check
  check (category in ('repairs','sales','inventory','team','billing','support','system'));

create or replace function private.notify_business_support_case()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.tenant_id is not null and old.status is distinct from new.status then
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
commit;
