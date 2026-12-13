-- Tenant-facing plan change requests with founder review.
begin;

create table if not exists public.tenant_subscription_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  requested_plan_version_id uuid not null references public.platform_plan_versions(id),
  billing_interval text not null check (billing_interval in ('month','year')),
  status text not null default 'pending' check (status in ('pending','approved','declined','invoiced','completed','cancelled')),
  requested_by uuid not null references private.app_users(id),
  reviewed_by uuid references private.app_users(id),
  founder_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tenant_subscription_requests_tenant_status_idx
  on public.tenant_subscription_requests(tenant_id,status,created_at desc);
alter table public.tenant_subscription_requests enable row level security;
revoke all on public.tenant_subscription_requests from public,anon,authenticated;

create or replace function public.request_tenant_subscription_change(
  p_plan_version_id uuid,p_billing_interval text
) returns uuid
language plpgsql security definer set search_path=''
as $$
declare
  v_user uuid := private.current_app_user_id();
  v_tenant uuid;
  v_role text;
  v_request_id uuid;
begin
  select tm.tenant_id,tm.role into v_tenant,v_role from public.tenant_members tm
  where tm.user_id=v_user and tm.status='active' order by tm.created_at limit 1;
  if v_tenant is null or v_role not in ('owner','admin') then raise exception 'Business owner access required' using errcode='42501'; end if;
  if p_billing_interval not in ('month','year') then raise exception 'Select monthly or annual billing'; end if;
  if not exists(
    select 1 from public.platform_plan_versions pv
    join public.platform_plans p on p.id=pv.plan_id
    where pv.id=p_plan_version_id and pv.is_published=true and p.is_active=true
      and pv.effective_from<=now() and (pv.effective_until is null or pv.effective_until>now())
  ) then raise exception 'This package is no longer available'; end if;
  if exists(select 1 from public.tenant_subscription_requests r where r.tenant_id=v_tenant and r.status='pending') then
    raise exception 'You already have a pending subscription request';
  end if;
  insert into public.tenant_subscription_requests(tenant_id,requested_plan_version_id,billing_interval,requested_by)
  values(v_tenant,p_plan_version_id,p_billing_interval,v_user)
  returning id into v_request_id;
  return v_request_id;
end;
$$;
revoke all on function public.request_tenant_subscription_change(uuid,text) from public,anon;
grant execute on function public.request_tenant_subscription_change(uuid,text) to authenticated;

create or replace function public.platform_founder_subscription_requests(p_limit integer default 100)
returns table(
  id uuid,tenant_id uuid,tenant_name text,plan_name text,plan_version integer,
  billing_interval text,monthly_price numeric,annual_price numeric,status text,
  requested_by_email text,created_at timestamptz,founder_notes text
)
language plpgsql stable security definer set search_path=''
as $$
begin
  if not private.is_platform_operator(array['owner']) then raise exception 'Founder access required' using errcode='42501'; end if;
  return query
  select r.id,r.tenant_id,t.name,p.name,pv.version,r.billing_interval,pv.monthly_price,pv.annual_price,
    r.status,au.email,r.created_at,r.founder_notes
  from public.tenant_subscription_requests r
  join public.tenants t on t.id=r.tenant_id
  join public.platform_plan_versions pv on pv.id=r.requested_plan_version_id
  join public.platform_plans p on p.id=pv.plan_id
  left join private.app_users au on au.id=r.requested_by
  order by r.created_at desc limit greatest(1,least(coalesce(p_limit,100),300));
end;
$$;
revoke all on function public.platform_founder_subscription_requests(integer) from public,anon;
grant execute on function public.platform_founder_subscription_requests(integer) to authenticated;

create or replace function public.platform_founder_review_subscription_request(
  p_request_id uuid,p_decision text,p_notes text default null
) returns void
language plpgsql security definer set search_path=''
as $$
declare v_actor uuid := private.current_app_user_id(); v_before jsonb;
begin
  if not private.is_platform_operator(array['owner']) then raise exception 'Founder access required' using errcode='42501'; end if;
  if p_decision not in ('approved','declined') then raise exception 'Select approve or decline'; end if;
  select to_jsonb(r) into v_before from public.tenant_subscription_requests r where r.id=p_request_id and r.status='pending' for update;
  if v_before is null then raise exception 'Pending request not found'; end if;
  update public.tenant_subscription_requests
    set status=p_decision,founder_notes=nullif(left(trim(coalesce(p_notes,'')),1000),''),reviewed_by=v_actor,reviewed_at=now(),updated_at=now()
    where id=p_request_id;
  insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
  values(v_actor,'review_subscription_request','tenant_subscription_request',p_request_id,v_before,
    jsonb_build_object('status',p_decision,'founder_notes',nullif(left(trim(coalesce(p_notes,'')),1000),'')));
end;
$$;
revoke all on function public.platform_founder_review_subscription_request(uuid,text,text) from public,anon;
grant execute on function public.platform_founder_review_subscription_request(uuid,text,text) to authenticated;


-- Subscribers can still read the immutable version and add-on prices attached to their own records.
drop policy if exists "Subscribers can view their recorded plan versions" on public.platform_plan_versions;
create policy "Subscribers can view their recorded plan versions"
on public.platform_plan_versions for select to authenticated
using (exists(
  select 1 from public.tenant_subscriptions s
  join public.tenant_members tm on tm.tenant_id=s.tenant_id
  where s.plan_version_id=platform_plan_versions.id
    and tm.user_id=(select private.current_app_user_id())
    and tm.status='active' and tm.role in ('owner','admin')
));

drop policy if exists "Subscribers can view their recorded add-on prices" on public.platform_addon_prices;
create policy "Subscribers can view their recorded add-on prices"
on public.platform_addon_prices for select to authenticated
using (exists(
  select 1 from public.tenant_subscription_items i
  join public.tenant_subscriptions s on s.id=i.subscription_id
  join public.tenant_members tm on tm.tenant_id=s.tenant_id
  where i.addon_price_id=platform_addon_prices.id
    and tm.user_id=(select private.current_app_user_id())
    and tm.status='active' and tm.role in ('owner','admin')
));

create or replace function public.tenant_subscription_request_history()
returns table(id uuid,plan_name text,plan_version integer,billing_interval text,status text,created_at timestamptz,founder_notes text)
language plpgsql stable security definer set search_path=''
as $$
declare v_user uuid := private.current_app_user_id(); v_tenant uuid; v_role text;
begin
  select tm.tenant_id,tm.role into v_tenant,v_role from public.tenant_members tm
  where tm.user_id=v_user and tm.status='active' order by tm.created_at limit 1;
  if v_tenant is null or v_role not in ('owner','admin') then raise exception 'Business owner access required' using errcode='42501'; end if;
  return query
  select r.id,p.name,pv.version,r.billing_interval,r.status,r.created_at,r.founder_notes
  from public.tenant_subscription_requests r
  join public.platform_plan_versions pv on pv.id=r.requested_plan_version_id
  join public.platform_plans p on p.id=pv.plan_id
  where r.tenant_id=v_tenant order by r.created_at desc limit 50;
end;
$$;
revoke all on function public.tenant_subscription_request_history() from public,anon;
grant execute on function public.tenant_subscription_request_history() to authenticated;

commit;
