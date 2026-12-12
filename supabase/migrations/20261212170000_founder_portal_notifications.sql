begin;

create table if not exists public.platform_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references private.app_users(id) on delete cascade,
  category text not null check (category in ('system','business','billing','security','support')),
  severity text not null default 'info' check (severity in ('info','success','warning','critical')),
  title text not null check (length(trim(title)) between 1 and 160),
  message text not null check (length(trim(message)) between 1 and 2000),
  action_url text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  archived_at timestamptz
);
create index if not exists platform_notifications_recipient_created_idx
  on public.platform_notifications(recipient_user_id, created_at desc);
create index if not exists platform_notifications_unread_idx
  on public.platform_notifications(recipient_user_id, created_at desc)
  where read_at is null and archived_at is null;
alter table public.platform_notifications enable row level security;
alter table public.platform_notifications force row level security;
revoke all on public.platform_notifications from public, anon, authenticated;
grant select, update on public.platform_notifications to authenticated;
create policy "Platform operators read own notifications"
on public.platform_notifications for select to authenticated
using (recipient_user_id = (select private.current_app_user_id())
  and (select private.is_platform_operator()));
create policy "Platform operators update own notifications"
on public.platform_notifications for update to authenticated
using (recipient_user_id = (select private.current_app_user_id())
  and (select private.is_platform_operator()))
with check (recipient_user_id = (select private.current_app_user_id())
  and (select private.is_platform_operator()));

create or replace function public.current_platform_operator_role()
returns text language sql stable security definer set search_path = ''
as $$
  select po.operator_role from private.platform_operators po
  where po.app_user_id = private.current_app_user_id()
  limit 1
$$;
revoke all on function public.current_platform_operator_role() from public, anon;
grant execute on function public.current_platform_operator_role() to authenticated;

create or replace function public.platform_founder_overview()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare v_result jsonb;
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'businesses_total', (select count(*) from public.tenants),
    'businesses_active', (select count(*) from public.tenants where status = 'active'),
    'businesses_trialing', (select count(*) from public.tenants where status in ('trial','trialing')),
    'businesses_suspended', (select count(*) from public.tenants where status in ('suspended','restricted')),
    'subscriptions_active', (select count(*) from public.tenant_subscriptions where status = 'active'),
    'subscriptions_past_due', (select count(*) from public.tenant_subscriptions where status in ('past_due','grace_period')),
    'monthly_recurring_revenue', (select coalesce(sum(pv.monthly_price),0) from public.tenant_subscriptions s join public.platform_plan_versions pv on pv.id=s.plan_version_id where s.status='active' and s.billing_interval='month'),
    'annual_recurring_revenue', (select coalesce(sum(pv.annual_price),0) from public.tenant_subscriptions s join public.platform_plan_versions pv on pv.id=s.plan_version_id where s.status='active' and s.billing_interval='year'),
    'notifications_unread', (select count(*) from public.platform_notifications n where n.recipient_user_id=private.current_app_user_id() and n.read_at is null and n.archived_at is null)
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.platform_founder_overview() from public, anon;
grant execute on function public.platform_founder_overview() to authenticated;

create or replace function public.platform_founder_businesses(p_limit integer default 50, p_search text default null)
returns table(id uuid,name text,slug text,status text,plan_code text,created_at timestamptz,member_count bigint,branch_count bigint)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner','support']) then
    raise exception 'Platform operator access required' using errcode = '42501';
  end if;
  return query
    select t.id,t.name,t.slug,t.status,t.plan_code,t.created_at,
      (select count(*) from public.tenant_members tm where tm.tenant_id=t.id and tm.status='active'),
      (select count(*) from public.branches b where b.tenant_id=t.id and b.is_active)
    from public.tenants t
    where p_search is null or t.name ilike '%'||left(p_search,100)||'%' or t.slug ilike '%'||left(p_search,100)||'%'
    order by t.created_at desc
    limit greatest(1,least(coalesce(p_limit,50),100));
end;
$$;
revoke all on function public.platform_founder_businesses(integer,text) from public, anon;
grant execute on function public.platform_founder_businesses(integer,text) to authenticated;

create or replace function public.platform_mark_notification_read(p_notification_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_platform_operator() then
    raise exception 'Platform operator access required' using errcode = '42501';
  end if;
  update public.platform_notifications
  set read_at=coalesce(read_at,now())
  where id=p_notification_id and recipient_user_id=private.current_app_user_id();
  return found;
end;
$$;
revoke all on function public.platform_mark_notification_read(uuid) from public, anon;
grant execute on function public.platform_mark_notification_read(uuid) to authenticated;

create or replace function public.platform_mark_all_notifications_read()
returns integer language plpgsql security definer set search_path = ''
as $$
declare v_count integer;
begin
  if not private.is_platform_operator() then
    raise exception 'Platform operator access required' using errcode = '42501';
  end if;
  update public.platform_notifications set read_at=now()
  where recipient_user_id=private.current_app_user_id() and read_at is null and archived_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.platform_mark_all_notifications_read() from public, anon;
grant execute on function public.platform_mark_all_notifications_read() to authenticated;

commit;