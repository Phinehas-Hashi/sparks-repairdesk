-- Business owner branch administration, invitations and founder-controlled trial allowances.
begin;

create table if not exists public.platform_trial_settings (
  id boolean primary key default true check (id),
  max_branches integer not null default 1 check (max_branches >= 1),
  max_team_members integer not null default 3 check (max_team_members >= 1),
  updated_by uuid references private.app_users(id),
  updated_at timestamptz not null default now()
);
alter table public.platform_trial_settings enable row level security;
revoke all on public.platform_trial_settings from public,anon,authenticated;
insert into public.platform_trial_settings(id,max_branches,max_team_members)
values(true,1,3) on conflict(id) do nothing;

create table if not exists public.tenant_invitations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin','branch_manager','receptionist','technician','cashier','storekeeper','accountant')),
  branch_ids uuid[] not null default '{}'::uuid[],
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending','accepted','revoked','expired')),
  invited_by uuid not null references private.app_users(id),
  expires_at timestamptz not null default now()+interval '7 days',
  accepted_by uuid references private.app_users(id),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  check (email = lower(trim(email)))
);
create index if not exists tenant_invitations_tenant_status_idx
  on public.tenant_invitations(tenant_id,status,expires_at);
alter table public.tenant_invitations enable row level security;
revoke all on public.tenant_invitations from public,anon,authenticated;

create or replace function public.platform_founder_set_trial_allowances(
  p_max_branches integer,
  p_max_team_members integer
) returns void
language plpgsql security definer set search_path=''
as $$
declare v_actor uuid := private.current_app_user_id();
begin
  if not private.is_platform_operator(array['owner']) then raise exception 'Founder access required' using errcode='42501'; end if;
  if p_max_branches < 1 or p_max_team_members < 1 then raise exception 'Trial allowances must be at least one'; end if;
  insert into public.platform_trial_settings(id,max_branches,max_team_members,updated_by,updated_at)
  values(true,p_max_branches,p_max_team_members,v_actor,now())
  on conflict(id) do update set max_branches=excluded.max_branches,max_team_members=excluded.max_team_members,
    updated_by=excluded.updated_by,updated_at=now();
end;
$$;
revoke all on function public.platform_founder_set_trial_allowances(integer,integer) from public,anon;
grant execute on function public.platform_founder_set_trial_allowances(integer,integer) to authenticated;

create or replace function public.platform_founder_get_trial_allowances()
returns table(max_branches integer,max_team_members integer,updated_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
begin
  if not private.is_platform_operator(array['owner']) then raise exception 'Founder access required' using errcode='42501'; end if;
  return query select s.max_branches,s.max_team_members,s.updated_at from public.platform_trial_settings s where s.id=true;
end;
$$;
revoke all on function public.platform_founder_get_trial_allowances() from public,anon;
grant execute on function public.platform_founder_get_trial_allowances() to authenticated;

create or replace function private.tenant_capacity(p_tenant_id uuid)
returns table(max_branches integer,max_team_members integer)
language plpgsql stable security definer set search_path=''
as $$
declare
  v_subscription_id uuid;
  v_subscription_trial_end timestamptz;
  v_entitlements jsonb;
  v_branches integer;
  v_members integer;
  v_status text;
  v_trial_ends timestamptz;
begin
  select t.status,t.trial_ends_at into v_status,v_trial_ends from public.tenants t where t.id=p_tenant_id;
  select s.id,s.trial_ends_at,pv.entitlements into v_subscription_id,v_subscription_trial_end,v_entitlements
  from public.tenant_subscriptions s
  join public.platform_plan_versions pv on pv.id=s.plan_version_id
  where s.tenant_id=p_tenant_id and s.status in ('trialing','active','past_due','grace_period')
    and (s.status<>'trialing' or s.trial_ends_at is null or s.trial_ends_at>now())
  order by s.created_at desc limit 1;

  if v_subscription_id is null then
    if v_status not in ('trial','active','grace') or (v_status='trial' and v_trial_ends<=now()) then
      return query select 0,0; return;
    end if;
    select ts.max_branches,ts.max_team_members into v_branches,v_members
    from public.platform_trial_settings ts where ts.id=true;
    return query select coalesce(v_branches,1),coalesce(v_members,3);
    return;
  end if;

  v_branches := greatest(1,coalesce((v_entitlements->>'max_branches')::integer,1));
  v_members := greatest(1,coalesce((v_entitlements->>'max_team_members')::integer,3));
  select v_branches + coalesce(sum(i.quantity),0)::integer into v_branches
  from public.tenant_subscription_items i
  join public.platform_addon_prices ap on ap.id=i.addon_price_id
  join public.platform_addons a on a.id=ap.addon_id
  where i.subscription_id=v_subscription_id and a.code='extra_branch';
  select greatest(1,coalesce((v_entitlements->>'max_team_members')::integer,3)) + coalesce(sum(i.quantity),0)::integer into v_members
  from public.tenant_subscription_items i
  join public.platform_addon_prices ap on ap.id=i.addon_price_id
  join public.platform_addons a on a.id=ap.addon_id
  where i.subscription_id=v_subscription_id and a.code='extra_team_member';
  return query select v_branches,v_members;
end;
$$;
revoke all on function private.tenant_capacity(uuid) from public,anon,authenticated;

create or replace function public.create_tenant_branch(
  p_name text,p_code text,p_phone text default null,p_email text default null,p_address text default null
) returns uuid
language plpgsql security definer set search_path=''
as $$
declare
  v_user uuid := private.current_app_user_id();
  v_tenant uuid;
  v_role text;
  v_limit record;
  v_count integer;
  v_id uuid;
begin
  select tm.tenant_id,tm.role into v_tenant,v_role from public.tenant_members tm
  where tm.user_id=v_user and tm.status='active' order by tm.created_at limit 1;
  if v_tenant is null or v_role not in ('owner','admin') then raise exception 'Owner or administrator access required' using errcode='42501'; end if;
  perform 1 from public.tenants t where t.id=v_tenant for update;
  if nullif(trim(p_name),'') is null or length(trim(p_name))>100 then raise exception 'Enter a valid branch name'; end if;
  if nullif(trim(p_code),'') is null or length(trim(p_code))>24 then raise exception 'Enter a valid branch code'; end if;
  select * into v_limit from private.tenant_capacity(v_tenant);
  select count(*) into v_count from public.branches b where b.tenant_id=v_tenant and b.is_active;
  if v_count >= v_limit.max_branches then raise exception 'Branch allowance reached. Upgrade your plan or add branch capacity.' using errcode='P0001'; end if;
  insert into public.branches(tenant_id,name,code,phone,email,address,is_main)
  values(v_tenant,trim(p_name),upper(trim(p_code)),nullif(trim(p_phone),''),nullif(lower(trim(p_email)),''),nullif(trim(p_address),''),false)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.create_tenant_branch(text,text,text,text,text) from public,anon;
grant execute on function public.create_tenant_branch(text,text,text,text,text) to authenticated;

create or replace function public.create_tenant_invitation(
  p_email text,p_role text,p_branch_ids uuid[] default '{}'::uuid[]
) returns table(invitation_id uuid,invite_token text,expires_at timestamptz)
language plpgsql security definer set search_path=''
as $$
declare
  v_user uuid := private.current_app_user_id();
  v_tenant uuid;
  v_actor_role text;
  v_limit record;
  v_count integer;
  v_email text := lower(trim(coalesce(p_email,'')));
  v_token text := encode(gen_random_bytes(32),'hex');
  v_invitation uuid;
  v_branch_count integer;
begin
  select tm.tenant_id,tm.role into v_tenant,v_actor_role from public.tenant_members tm
  where tm.user_id=v_user and tm.status='active' order by tm.created_at limit 1;
  if v_tenant is null or v_actor_role not in ('owner','admin') then raise exception 'Owner or administrator access required' using errcode='42501'; end if;
  perform 1 from public.tenants t where t.id=v_tenant for update;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Enter a valid email address'; end if;
  if p_role not in ('admin','branch_manager','receptionist','technician','cashier','storekeeper','accountant') then raise exception 'Select a valid team role'; end if;
  if p_role='admin' and v_actor_role<>'owner' then raise exception 'Only the business owner can invite an administrator' using errcode='42501'; end if;
  if cardinality(coalesce(p_branch_ids,'{}'::uuid[])) > 50 then raise exception 'Too many branch assignments'; end if;
  if exists(select 1 from unnest(coalesce(p_branch_ids,'{}'::uuid[])) b(id) where not exists(select 1 from public.branches br where br.id=b.id and br.tenant_id=v_tenant and br.is_active)) then raise exception 'One or more selected branches are invalid'; end if;
  if p_role not in ('admin') and cardinality(coalesce(p_branch_ids,'{}'::uuid[]))=0 then raise exception 'Assign at least one branch'; end if;
  select * into v_limit from private.tenant_capacity(v_tenant);
  select count(*) into v_count from public.tenant_members tm where tm.tenant_id=v_tenant and tm.status in ('active','invited');
  v_count := v_count + (select count(*) from public.tenant_invitations ti where ti.tenant_id=v_tenant and ti.status='pending' and ti.expires_at>now());
  select count(*) into v_branch_count from public.tenant_invitations ti where ti.tenant_id=v_tenant and ti.email=v_email and ti.status='pending' and ti.expires_at>now();
  if v_count >= v_limit.max_team_members then raise exception 'Team member allowance reached. Upgrade your plan or add team capacity.' using errcode='P0001'; end if;
  if v_branch_count>0 or exists(select 1 from public.tenant_members tm join private.app_users au on au.id=tm.user_id where tm.tenant_id=v_tenant and lower(au.email)=v_email and tm.status in ('active','invited')) then raise exception 'This email already belongs to the business or has a pending invitation'; end if;
  insert into public.tenant_invitations(tenant_id,email,role,branch_ids,token_hash,invited_by)
  values(v_tenant,v_email,p_role,coalesce(p_branch_ids,'{}'::uuid[]),encode(digest(v_token,'sha256'),'hex'),v_user)
  returning id,tenant_invitations.expires_at into v_invitation,expires_at;
  invitation_id:=v_invitation; invite_token:=v_token; return next;
end;
$$;
revoke all on function public.create_tenant_invitation(text,text,uuid[]) from public,anon;
grant execute on function public.create_tenant_invitation(text,text,uuid[]) to authenticated;

create or replace function public.accept_tenant_invitation(p_token text)
returns uuid
language plpgsql security definer set search_path=''
as $$
declare
  v_user uuid := private.current_app_user_id();
  v_email text := lower(coalesce(auth.jwt()->>'email',''));
  v_verified boolean := coalesce((auth.jwt()->>'email_verified')::boolean,false);
  v_invitation public.tenant_invitations%rowtype;
  v_branch uuid;
begin
  if v_user is null or not v_verified or v_email='' then raise exception 'A verified Firebase email is required' using errcode='42501'; end if;
  select * into v_invitation from public.tenant_invitations ti
  where ti.token_hash=encode(digest(coalesce(p_token,''),'sha256'),'hex')
  for update;
  if v_invitation.id is null or v_invitation.status<>'pending' or v_invitation.expires_at<=now() then raise exception 'Invitation is invalid or expired'; end if;
  if v_invitation.email<>v_email then raise exception 'This invitation belongs to a different email address' using errcode='42501'; end if;
  if exists(select 1 from public.tenant_members tm where tm.tenant_id=v_invitation.tenant_id and tm.user_id=v_user) then raise exception 'You already belong to this business'; end if;
  perform 1 from public.tenants t where t.id=v_invitation.tenant_id for update;
  if (select count(*) from public.tenant_members tm where tm.tenant_id=v_invitation.tenant_id and tm.status in ('active','invited')) + (select count(*) from public.tenant_invitations ti where ti.tenant_id=v_invitation.tenant_id and ti.status='pending' and ti.expires_at>now() and ti.id<>v_invitation.id) >= (select c.max_team_members from private.tenant_capacity(v_invitation.tenant_id) c) then raise exception 'Team member allowance has changed. Ask the business owner to increase capacity.'; end if;
  insert into public.tenant_members(tenant_id,user_id,role,status,invited_by,joined_at)
  values(v_invitation.tenant_id,v_user,v_invitation.role,'active',v_invitation.invited_by,now());
  foreach v_branch in array v_invitation.branch_ids loop
    insert into public.branch_memberships(tenant_id,branch_id,user_id)
    values(v_invitation.tenant_id,v_branch,v_user) on conflict do nothing;
  end loop;
  update public.tenant_invitations set status='accepted',accepted_by=v_user,accepted_at=now() where id=v_invitation.id;
  return v_invitation.tenant_id;
end;
$$;
revoke all on function public.accept_tenant_invitation(text) from public,anon;
grant execute on function public.accept_tenant_invitation(text) to authenticated;

create or replace function public.list_tenant_invitations()
returns table(id uuid,email text,role text,status text,expires_at timestamptz,created_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
declare v_user uuid := private.current_app_user_id(); v_tenant uuid; v_role text;
begin
  select tm.tenant_id,tm.role into v_tenant,v_role from public.tenant_members tm
  where tm.user_id=v_user and tm.status='active' order by tm.created_at limit 1;
  if v_tenant is null or v_role not in ('owner','admin') then raise exception 'Owner or administrator access required' using errcode='42501'; end if;
  return query select ti.id,ti.email,ti.role,
    case when ti.status='pending' and ti.expires_at<=now() then 'expired' else ti.status end,
    ti.expires_at,ti.created_at
  from public.tenant_invitations ti where ti.tenant_id=v_tenant order by ti.created_at desc limit 100;
end;
$$;
revoke all on function public.list_tenant_invitations() from public,anon;
grant execute on function public.list_tenant_invitations() to authenticated;


create or replace function public.tenant_capacity_summary()
returns table(branch_count bigint,branch_limit integer,team_count bigint,team_limit integer)
language plpgsql stable security definer set search_path=''
as $$
declare v_user uuid := private.current_app_user_id(); v_tenant uuid; v_role text; v_limit record;
begin
  select tm.tenant_id,tm.role into v_tenant,v_role from public.tenant_members tm
  where tm.user_id=v_user and tm.status='active' order by tm.created_at limit 1;
  if v_tenant is null or v_role not in ('owner','admin') then raise exception 'Owner or administrator access required' using errcode='42501'; end if;
  select * into v_limit from private.tenant_capacity(v_tenant);
  return query
  select (select count(*) from public.branches b where b.tenant_id=v_tenant and b.is_active),
    v_limit.max_branches,
    (select count(*) from public.tenant_members tm where tm.tenant_id=v_tenant and tm.status in ('active','invited')) +
      (select count(*) from public.tenant_invitations ti where ti.tenant_id=v_tenant and ti.status='pending' and ti.expires_at>now()),
    v_limit.max_team_members;
end;
$$;
revoke all on function public.tenant_capacity_summary() from public,anon;
grant execute on function public.tenant_capacity_summary() to authenticated;

commit;
