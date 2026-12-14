begin;

create table if not exists public.business_notifications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  branch_id uuid,
  recipient_user_id uuid not null references private.app_users(id) on delete cascade,
  category text not null check (category in ('repairs','sales','inventory','team','billing','system')),
  severity text not null default 'info' check (severity in ('info','success','warning','critical')),
  title text not null check (length(trim(title)) between 1 and 160),
  message text not null check (length(trim(message)) between 1 and 1000),
  action_url text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  archived_at timestamptz,
  foreign key (tenant_id, branch_id) references public.branches(tenant_id,id) on delete cascade
);

create index if not exists business_notifications_recipient_idx
  on public.business_notifications(tenant_id, recipient_user_id, created_at desc);
create index if not exists business_notifications_unread_idx
  on public.business_notifications(tenant_id, recipient_user_id, created_at desc)
  where read_at is null and archived_at is null;

alter table public.business_notifications enable row level security;
alter table public.business_notifications force row level security;
revoke all on public.business_notifications from public, anon, authenticated;
grant select on public.business_notifications to authenticated;
grant update(read_at, archived_at) on public.business_notifications to authenticated;

drop policy if exists "Business members read own notifications" on public.business_notifications;
create policy "Business members read own notifications"
on public.business_notifications for select to authenticated
using (
  recipient_user_id = (select private.current_app_user_id())
  and (select private.is_tenant_member(tenant_id))
  and (branch_id is null or (select private.can_access_branch(tenant_id, branch_id)))
);

drop policy if exists "Business members update own notification state" on public.business_notifications;
create policy "Business members update own notification state"
on public.business_notifications for update to authenticated
using (
  recipient_user_id = (select private.current_app_user_id())
  and (select private.is_tenant_member(tenant_id))
  and (branch_id is null or (select private.can_access_branch(tenant_id, branch_id)))
)
with check (
  recipient_user_id = (select private.current_app_user_id())
  and (select private.is_tenant_member(tenant_id))
  and (branch_id is null or (select private.can_access_branch(tenant_id, branch_id)))
);

create or replace function private.notify_business_members(
  p_tenant_id uuid,
  p_branch_id uuid,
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
  if p_category not in ('repairs','sales','inventory','team','billing','system')
     or p_severity not in ('info','success','warning','critical') then
    raise exception 'Invalid business notification classification' using errcode = '22023';
  end if;

  insert into public.business_notifications(
    tenant_id, branch_id, recipient_user_id, category, severity,
    title, message, action_url, metadata
  )
  select p_tenant_id, p_branch_id, tm.user_id, p_category, p_severity,
    left(p_title,160), left(p_message,1000),
    case
      when p_action_url like '/workspace/%' then p_action_url
      else null
    end,
    coalesce(p_metadata,'{}'::jsonb)
  from public.tenant_members tm
  where tm.tenant_id = p_tenant_id
    and tm.status = 'active'
    and (
      p_branch_id is null
      or tm.role in ('owner','admin')
      or exists (
        select 1 from public.branch_memberships bm
        where bm.tenant_id = p_tenant_id
          and bm.branch_id = p_branch_id
          and bm.user_id = tm.user_id
      )
    );

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function private.notify_business_members(uuid,uuid,text,text,text,text,text,jsonb) from public, anon, authenticated;

create or replace function private.notify_business_repair_ticket()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_branch_name text;
begin
  select b.name into v_branch_name from public.branches b
  where b.tenant_id = new.tenant_id and b.id = new.branch_id;

  if tg_op = 'INSERT' then
    perform private.notify_business_members(new.tenant_id,new.branch_id,'repairs','info',
      'New repair ticket received',
      format('%s was opened at %s.',new.ticket_number,coalesce(v_branch_name,'your branch')),
      '/workspace/repairs',
      jsonb_build_object('ticket_id',new.id,'ticket_number',new.ticket_number,'event','created'));
  elsif old.status is distinct from new.status then
    perform private.notify_business_members(new.tenant_id,new.branch_id,'repairs',
      case when new.status in ('ready','collected') then 'success'
           when new.status in ('declined','cancelled','unrepairable') then 'warning'
           else 'info' end,
      'Repair status updated',
      format('%s changed from %s to %s.',new.ticket_number,replace(old.status,'_',' '),replace(new.status,'_',' ')),
      '/workspace/repairs',
      jsonb_build_object('ticket_id',new.id,'ticket_number',new.ticket_number,'from_status',old.status,'to_status',new.status,'event','status_changed'));
  end if;
  return new;
end;
$$;
drop trigger if exists business_notify_repair_ticket_created on public.repair_tickets;
create trigger business_notify_repair_ticket_created
after insert on public.repair_tickets
for each row execute function private.notify_business_repair_ticket();
drop trigger if exists business_notify_repair_ticket_status on public.repair_tickets;
create trigger business_notify_repair_ticket_status
after update of status on public.repair_tickets
for each row when (old.status is distinct from new.status)
execute function private.notify_business_repair_ticket();

create or replace function private.notify_business_sale()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_branch_name text;
begin
  select b.name into v_branch_name from public.branches b
  where b.tenant_id = new.tenant_id and b.id = new.branch_id;
  perform private.notify_business_members(new.tenant_id,new.branch_id,'sales','success',
    'Sale recorded',
    format('Receipt %s was recorded for KSh %s at %s.',new.receipt_number,to_char(new.total_amount,'FM999,999,990.00'),coalesce(v_branch_name,'your branch')),
    '/workspace/sales',
    jsonb_build_object('sale_id',new.id,'receipt_number',new.receipt_number,'event','sale_created'));
  return new;
end;
$$;
drop trigger if exists business_notify_sale_created on public.sales;
create trigger business_notify_sale_created after insert on public.sales
for each row execute function private.notify_business_sale();

create or replace function private.notify_business_low_stock()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_product public.inventory_products%rowtype; v_should_notify boolean;
begin
  select * into v_product from public.inventory_products p
  where p.tenant_id = new.tenant_id and p.id = new.product_id;
  if not found then return new; end if;

  if tg_op = 'INSERT' then
    v_should_notify := new.quantity <= v_product.reorder_level;
  else
    v_should_notify := new.quantity <= v_product.reorder_level
      and old.quantity > v_product.reorder_level;
  end if;
  if v_should_notify then
    perform private.notify_business_members(new.tenant_id,new.branch_id,'inventory','warning',
      'Stock reached reorder level',
      format('%s has %s %s remaining (reorder level: %s).',v_product.name,new.quantity,v_product.unit,v_product.reorder_level),
      '/workspace/inventory',
      jsonb_build_object('product_id',v_product.id,'product_name',v_product.name,'quantity',new.quantity,'reorder_level',v_product.reorder_level,'event','low_stock'));
  end if;
  return new;
end;
$$;
drop trigger if exists business_notify_low_stock on public.branch_stock;
create trigger business_notify_low_stock
after insert or update of quantity on public.branch_stock
for each row execute function private.notify_business_low_stock();

create or replace function public.business_mark_notification_read(p_notification_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if private.current_app_user_id() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  update public.business_notifications
  set read_at = coalesce(read_at, now())
  where id = p_notification_id
    and recipient_user_id = private.current_app_user_id()
    and archived_at is null;
  return found;
end;
$$;
revoke all on function public.business_mark_notification_read(uuid) from public, anon;
grant execute on function public.business_mark_notification_read(uuid) to authenticated;

create or replace function public.business_mark_all_notifications_read(p_tenant_id uuid)
returns integer language plpgsql security definer set search_path = ''
as $$
declare v_count integer;
begin
  if private.current_app_user_id() is null or not private.is_tenant_member(p_tenant_id) then
    raise exception 'Workspace access required' using errcode = '42501';
  end if;
  update public.business_notifications
  set read_at = now()
  where tenant_id = p_tenant_id
    and recipient_user_id = private.current_app_user_id()
    and read_at is null
    and archived_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.business_mark_all_notifications_read(uuid) from public, anon;
grant execute on function public.business_mark_all_notifications_read(uuid) to authenticated;

do $$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime')
     and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='business_notifications') then
    alter publication supabase_realtime add table public.business_notifications;
  end if;
end $$;

comment on table public.business_notifications is
  'Tenant-isolated, recipient-scoped business workspace notifications generated by operational events.';

commit;
