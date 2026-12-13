-- Resolve tenant-facing operations against the explicitly selected workspace.
begin;

drop function if exists public.create_tenant_branch(text,text,text,text,text);
drop function if exists public.create_tenant_invitation(text,text,uuid[]);
drop function if exists public.list_tenant_invitations();
drop function if exists public.request_tenant_subscription_change(uuid,text);
drop function if exists public.tenant_capacity_summary();
drop function if exists public.tenant_subscription_request_history();
drop function if exists public.tenant_support_case_create(text,text,text);
drop function if exists public.tenant_support_case_history();

create function public.create_tenant_branch(
  p_tenant_id uuid,p_name text,p_code text,p_phone text default null,p_email text default null,p_address text default null
) returns uuid language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=private.current_app_user_id(); v_role text; v_limit record; v_count integer; v_id uuid;
begin
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_user is null or p_tenant_id is null or coalesce(v_role,'') not in ('owner','admin') then raise exception 'Owner or administrator access required' using errcode='42501'; end if;
  perform 1 from public.tenants t where t.id=p_tenant_id for update;
  if not found then raise exception 'Workspace not found' using errcode='42501'; end if;
  if nullif(trim(p_name),'') is null or length(trim(p_name))>100 then raise exception 'Enter a valid branch name'; end if;
  if nullif(trim(p_code),'') is null or length(trim(p_code))>24 then raise exception 'Enter a valid branch code'; end if;
  select * into v_limit from private.tenant_capacity(p_tenant_id);
  select count(*) into v_count from public.branches b where b.tenant_id=p_tenant_id and b.is_active;
  if v_count >= v_limit.max_branches then raise exception 'Branch allowance reached. Upgrade your plan or add branch capacity' using errcode='P0001'; end if;
  insert into public.branches(tenant_id,name,code,phone,email,address,is_main)
  values(p_tenant_id,trim(p_name),upper(trim(p_code)),nullif(trim(p_phone),''),nullif(lower(trim(p_email)),''),nullif(trim(p_address),''),false)
  returning id into v_id;
  return v_id;
end; $$;

create function public.create_tenant_invitation(
  p_tenant_id uuid,p_email text,p_role text,p_branch_ids uuid[] default '{}'::uuid[]
) returns table(invitation_id uuid,invite_token text,expires_at timestamptz)
language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=private.current_app_user_id(); v_actor_role text; v_limit record; v_count integer;
  v_email text:=lower(trim(coalesce(p_email,''))); v_token text:=encode(gen_random_bytes(32),'hex');
  v_invitation uuid; v_branch_count integer;
begin
  select tm.role into v_actor_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_user is null or p_tenant_id is null or coalesce(v_actor_role,'') not in ('owner','admin') then raise exception 'Owner or administrator access required' using errcode='42501'; end if;
  perform 1 from public.tenants t where t.id=p_tenant_id for update;
  if not found then raise exception 'Workspace not found' using errcode='42501'; end if;
  if position('@' in v_email)=0 or position('.' in split_part(v_email,'@',2))=0 or position(' ' in v_email)>0 then raise exception 'Enter a valid email address'; end if;
  if p_role not in ('admin','branch_manager','receptionist','technician','cashier','storekeeper','accountant') then raise exception 'Select a valid team role'; end if;
  if p_role='admin' and v_actor_role<>'owner' then raise exception 'Only the business owner can invite an administrator' using errcode='42501'; end if;
  if cardinality(coalesce(p_branch_ids,'{}'::uuid[]))>50 then raise exception 'Too many branch assignments'; end if;
  if exists(select 1 from unnest(coalesce(p_branch_ids,'{}'::uuid[])) b(id)
    where not exists(select 1 from public.branches br where br.id=b.id and br.tenant_id=p_tenant_id and br.is_active))
    then raise exception 'One or more selected branches are invalid'; end if;
  if p_role<>'admin' and cardinality(coalesce(p_branch_ids,'{}'::uuid[]))=0 then raise exception 'Assign at least one branch'; end if;
  select * into v_limit from private.tenant_capacity(p_tenant_id);
  select count(*) into v_count from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.status in ('active','invited');
  v_count:=v_count+(select count(*) from public.tenant_invitations ti where ti.tenant_id=p_tenant_id and ti.status='pending' and ti.expires_at>now());
  select count(*) into v_branch_count from public.tenant_invitations ti where ti.tenant_id=p_tenant_id and ti.email=v_email and ti.status='pending' and ti.expires_at>now();
  if v_count>=v_limit.max_team_members then raise exception 'Team member allowance reached. Upgrade your plan or add team capacity' using errcode='P0001'; end if;
  if v_branch_count>0 or exists(select 1 from public.tenant_members tm join private.app_users au on au.id=tm.user_id
    where tm.tenant_id=p_tenant_id and lower(au.email)=v_email and tm.status in ('active','invited'))
    then raise exception 'This email already belongs to the business or has a pending invitation'; end if;
  insert into public.tenant_invitations(tenant_id,email,role,branch_ids,token_hash,invited_by)
  values(p_tenant_id,v_email,p_role,coalesce(p_branch_ids,'{}'::uuid[]),encode(digest(v_token,'sha256'),'hex'),v_user)
  returning id,tenant_invitations.expires_at into v_invitation,expires_at;
  invitation_id:=v_invitation; invite_token:=v_token; return next;
end; $$;

create function public.list_tenant_invitations(p_tenant_id uuid)
returns table(id uuid,email text,role text,status text,expires_at timestamptz,created_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
declare v_user uuid:=private.current_app_user_id(); v_role text;
begin
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_user is null or p_tenant_id is null or coalesce(v_role,'') not in ('owner','admin') then raise exception 'Owner or administrator access required' using errcode='42501'; end if;
  return query select ti.id,ti.email,ti.role,
    case when ti.status='pending' and ti.expires_at<=now() then 'expired' else ti.status end,
    ti.expires_at,ti.created_at
  from public.tenant_invitations ti where ti.tenant_id=p_tenant_id order by ti.created_at desc limit 100;
end; $$;

create function public.request_tenant_subscription_change(p_tenant_id uuid,p_plan_version_id uuid,p_billing_interval text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=private.current_app_user_id(); v_role text; v_request_id uuid;
begin
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_user is null or p_tenant_id is null or coalesce(v_role,'') not in ('owner','admin') then raise exception 'Business owner access required' using errcode='42501'; end if;
  if p_billing_interval not in ('month','year') then raise exception 'Select monthly or annual billing'; end if;
  if not exists(select 1 from public.platform_plan_versions pv join public.platform_plans p on p.id=pv.plan_id
    where pv.id=p_plan_version_id and pv.is_published=true and p.is_active=true
    and pv.effective_from<=now() and (pv.effective_until is null or pv.effective_until>now()))
    then raise exception 'This package is no longer available'; end if;
  if exists(select 1 from public.tenant_subscription_requests r where r.tenant_id=p_tenant_id and r.status='pending')
    then raise exception 'You already have a pending subscription request'; end if;
  insert into public.tenant_subscription_requests(tenant_id,requested_plan_version_id,billing_interval,requested_by)
  values(p_tenant_id,p_plan_version_id,p_billing_interval,v_user) returning id into v_request_id;
  return v_request_id;
end; $$;

create function public.tenant_capacity_summary(p_tenant_id uuid)
returns table(branch_count bigint,branch_limit integer,team_count bigint,team_limit integer)
language plpgsql stable security definer set search_path=''
as $$
declare v_user uuid:=private.current_app_user_id(); v_role text; v_limit record;
begin
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_user is null or p_tenant_id is null or coalesce(v_role,'') not in ('owner','admin') then raise exception 'Owner or administrator access required' using errcode='42501'; end if;
  select * into v_limit from private.tenant_capacity(p_tenant_id);
  return query select
    (select count(*) from public.branches b where b.tenant_id=p_tenant_id and b.is_active),
    v_limit.max_branches,
    (select count(*) from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.status in ('active','invited'))+
      (select count(*) from public.tenant_invitations ti where ti.tenant_id=p_tenant_id and ti.status='pending' and ti.expires_at>now()),
    v_limit.max_team_members;
end; $$;

create function public.tenant_subscription_request_history(p_tenant_id uuid)
returns table(id uuid,plan_name text,plan_version integer,billing_interval text,status text,created_at timestamptz,founder_notes text)
language plpgsql stable security definer set search_path=''
as $$
declare v_user uuid:=private.current_app_user_id(); v_role text;
begin
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_user is null or p_tenant_id is null or coalesce(v_role,'') not in ('owner','admin') then raise exception 'Business owner access required' using errcode='42501'; end if;
  return query select r.id,p.name,pv.version,r.billing_interval,r.status,r.created_at,r.founder_notes
  from public.tenant_subscription_requests r join public.platform_plan_versions pv on pv.id=r.requested_plan_version_id
  join public.platform_plans p on p.id=pv.plan_id
  where r.tenant_id=p_tenant_id order by r.created_at desc limit 50;
end; $$;

create function public.tenant_support_case_create(
  p_tenant_id uuid,p_subject text,p_description text,p_category text default 'general'
) returns uuid language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=private.current_app_user_id(); v_case_id uuid;
begin
  if v_actor is null or p_tenant_id is null or not exists(select 1 from public.tenant_members tm
    where tm.tenant_id=p_tenant_id and tm.user_id=v_actor and tm.status='active')
    then raise exception 'Active business membership required' using errcode='42501'; end if;
  if length(trim(coalesce(p_subject,''))) not between 3 and 180
    or length(trim(coalesce(p_description,''))) not between 5 and 5000
    then raise exception 'A valid subject and description are required' using errcode='22023'; end if;
  if coalesce(p_category,'general') not in ('general','account_access','technical','billing','data','security')
    then raise exception 'Invalid support category' using errcode='22023'; end if;
  insert into public.platform_support_cases(tenant_id,opened_by_app_user_id,subject,description,category,priority,status)
  values(p_tenant_id,v_actor,trim(p_subject),trim(p_description),coalesce(p_category,'general'),'normal','open')
  returning id into v_case_id;
  insert into public.platform_support_audit(case_id,actor_app_user_id,action,after_state)
  values(v_case_id,v_actor,'business_support_case_created',jsonb_build_object('tenant_id',p_tenant_id,'category',coalesce(p_category,'general')));
  return v_case_id;
end; $$;

create function public.tenant_support_case_history(p_tenant_id uuid)
returns table(case_id uuid,subject text,description text,category text,priority text,status text,created_at timestamptz,updated_at timestamptz,resolved_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
declare v_actor uuid:=private.current_app_user_id();
begin
  if v_actor is null or p_tenant_id is null or not exists(select 1 from public.tenant_members tm
    where tm.tenant_id=p_tenant_id and tm.user_id=v_actor and tm.status='active')
    then raise exception 'Active business membership required' using errcode='42501'; end if;
  return query select c.id,c.subject,c.description,c.category,c.priority,c.status,c.created_at,c.updated_at,c.resolved_at
  from public.platform_support_cases c where c.tenant_id=p_tenant_id order by c.updated_at desc limit 100;
end; $$;

revoke all on function public.create_tenant_branch(uuid,text,text,text,text,text) from public,anon;
revoke all on function public.create_tenant_invitation(uuid,text,text,uuid[]) from public,anon;
revoke all on function public.list_tenant_invitations(uuid) from public,anon;
revoke all on function public.request_tenant_subscription_change(uuid,uuid,text) from public,anon;
revoke all on function public.tenant_capacity_summary(uuid) from public,anon;
revoke all on function public.tenant_subscription_request_history(uuid) from public,anon;
revoke all on function public.tenant_support_case_create(uuid,text,text,text) from public,anon;
revoke all on function public.tenant_support_case_history(uuid) from public,anon;

grant execute on function public.create_tenant_branch(uuid,text,text,text,text,text) to authenticated;
grant execute on function public.create_tenant_invitation(uuid,text,text,uuid[]) to authenticated;
grant execute on function public.list_tenant_invitations(uuid) to authenticated;
grant execute on function public.request_tenant_subscription_change(uuid,uuid,text) to authenticated;
grant execute on function public.tenant_capacity_summary(uuid) to authenticated;
grant execute on function public.tenant_subscription_request_history(uuid) to authenticated;
grant execute on function public.tenant_support_case_create(uuid,text,text,text) to authenticated;
grant execute on function public.tenant_support_case_history(uuid) to authenticated;

commit;
 then raise exception 'Enter a valid email address'; end if;
  if p_role not in ('admin','branch_manager','receptionist','technician','cashier','storekeeper','accountant') then raise exception 'Select a valid team role'; end if;
  if p_role='admin' and v_actor_role<>'owner' then raise exception 'Only the business owner can invite an administrator' using errcode='42501'; end if;
  if cardinality(coalesce(p_branch_ids,'{}'::uuid[]))>50 then raise exception 'Too many branch assignments'; end if;
  if exists(select 1 from unnest(coalesce(p_branch_ids,'{}'::uuid[])) b(id)
    where not exists(select 1 from public.branches br where br.id=b.id and br.tenant_id=p_tenant_id and br.is_active))
    then raise exception 'One or more selected branches are invalid'; end if;
  if p_role<>'admin' and cardinality(coalesce(p_branch_ids,'{}'::uuid[]))=0 then raise exception 'Assign at least one branch'; end if;
  select * into v_limit from private.tenant_capacity(p_tenant_id);
  select count(*) into v_count from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.status in ('active','invited');
  v_count:=v_count+(select count(*) from public.tenant_invitations ti where ti.tenant_id=p_tenant_id and ti.status='pending' and ti.expires_at>now());
  select count(*) into v_branch_count from public.tenant_invitations ti where ti.tenant_id=p_tenant_id and ti.email=v_email and ti.status='pending' and ti.expires_at>now();
  if v_count>=v_limit.max_team_members then raise exception 'Team member allowance reached. Upgrade your plan or add team capacity' using errcode='P0001'; end if;
  if v_branch_count>0 or exists(select 1 from public.tenant_members tm join private.app_users au on au.id=tm.user_id
    where tm.tenant_id=p_tenant_id and lower(au.email)=v_email and tm.status in ('active','invited'))
    then raise exception 'This email already belongs to the business or has a pending invitation'; end if;
  insert into public.tenant_invitations(tenant_id,email,role,branch_ids,token_hash,invited_by)
  values(p_tenant_id,v_email,p_role,coalesce(p_branch_ids,'{}'::uuid[]),encode(digest(v_token,'sha256'),'hex'),v_user)
  returning id,tenant_invitations.expires_at into v_invitation,expires_at;
  invitation_id:=v_invitation; invite_token:=v_token; return next;
end; $$;

create function public.list_tenant_invitations(p_tenant_id uuid)
returns table(id uuid,email text,role text,status text,expires_at timestamptz,created_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
declare v_user uuid:=private.current_app_user_id(); v_role text;
begin
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_user is null or p_tenant_id is null or coalesce(v_role,'') not in ('owner','admin') then raise exception 'Owner or administrator access required' using errcode='42501'; end if;
  return query select ti.id,ti.email,ti.role,
    case when ti.status='pending' and ti.expires_at<=now() then 'expired' else ti.status end,
    ti.expires_at,ti.created_at
  from public.tenant_invitations ti where ti.tenant_id=p_tenant_id order by ti.created_at desc limit 100;
end; $$;

create function public.request_tenant_subscription_change(p_tenant_id uuid,p_plan_version_id uuid,p_billing_interval text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=private.current_app_user_id(); v_role text; v_request_id uuid;
begin
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_user is null or p_tenant_id is null or coalesce(v_role,'') not in ('owner','admin') then raise exception 'Business owner access required' using errcode='42501'; end if;
  if p_billing_interval not in ('month','year') then raise exception 'Select monthly or annual billing'; end if;
  if not exists(select 1 from public.platform_plan_versions pv join public.platform_plans p on p.id=pv.plan_id
    where pv.id=p_plan_version_id and pv.is_published=true and p.is_active=true
    and pv.effective_from<=now() and (pv.effective_until is null or pv.effective_until>now()))
    then raise exception 'This package is no longer available'; end if;
  if exists(select 1 from public.tenant_subscription_requests r where r.tenant_id=p_tenant_id and r.status='pending')
    then raise exception 'You already have a pending subscription request'; end if;
  insert into public.tenant_subscription_requests(tenant_id,requested_plan_version_id,billing_interval,requested_by)
  values(p_tenant_id,p_plan_version_id,p_billing_interval,v_user) returning id into v_request_id;
  return v_request_id;
end; $$;

create function public.tenant_capacity_summary(p_tenant_id uuid)
returns table(branch_count bigint,branch_limit integer,team_count bigint,team_limit integer)
language plpgsql stable security definer set search_path=''
as $$
declare v_user uuid:=private.current_app_user_id(); v_role text; v_limit record;
begin
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_user is null or p_tenant_id is null or coalesce(v_role,'') not in ('owner','admin') then raise exception 'Owner or administrator access required' using errcode='42501'; end if;
  select * into v_limit from private.tenant_capacity(p_tenant_id);
  return query select
    (select count(*) from public.branches b where b.tenant_id=p_tenant_id and b.is_active),
    v_limit.max_branches,
    (select count(*) from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.status in ('active','invited'))+
      (select count(*) from public.tenant_invitations ti where ti.tenant_id=p_tenant_id and ti.status='pending' and ti.expires_at>now()),
    v_limit.max_team_members;
end; $$;

create function public.tenant_subscription_request_history(p_tenant_id uuid)
returns table(id uuid,plan_name text,plan_version integer,billing_interval text,status text,created_at timestamptz,founder_notes text)
language plpgsql stable security definer set search_path=''
as $$
declare v_user uuid:=private.current_app_user_id(); v_role text;
begin
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_user is null or p_tenant_id is null or coalesce(v_role,'') not in ('owner','admin') then raise exception 'Business owner access required' using errcode='42501'; end if;
  return query select r.id,p.name,pv.version,r.billing_interval,r.status,r.created_at,r.founder_notes
  from public.tenant_subscription_requests r join public.platform_plan_versions pv on pv.id=r.requested_plan_version_id
  join public.platform_plans p on p.id=pv.plan_id
  where r.tenant_id=p_tenant_id order by r.created_at desc limit 50;
end; $$;

create function public.tenant_support_case_create(
  p_tenant_id uuid,p_subject text,p_description text,p_category text default 'general'
) returns uuid language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=private.current_app_user_id(); v_case_id uuid;
begin
  if v_actor is null or p_tenant_id is null or not exists(select 1 from public.tenant_members tm
    where tm.tenant_id=p_tenant_id and tm.user_id=v_actor and tm.status='active')
    then raise exception 'Active business membership required' using errcode='42501'; end if;
  if length(trim(coalesce(p_subject,''))) not between 3 and 180
    or length(trim(coalesce(p_description,''))) not between 5 and 5000
    then raise exception 'A valid subject and description are required' using errcode='22023'; end if;
  if coalesce(p_category,'general') not in ('general','account_access','technical','billing','data','security')
    then raise exception 'Invalid support category' using errcode='22023'; end if;
  insert into public.platform_support_cases(tenant_id,opened_by_app_user_id,subject,description,category,priority,status)
  values(p_tenant_id,v_actor,trim(p_subject),trim(p_description),coalesce(p_category,'general'),'normal','open')
  returning id into v_case_id;
  insert into public.platform_support_audit(case_id,actor_app_user_id,action,after_state)
  values(v_case_id,v_actor,'business_support_case_created',jsonb_build_object('tenant_id',p_tenant_id,'category',coalesce(p_category,'general')));
  return v_case_id;
end; $$;

create function public.tenant_support_case_history(p_tenant_id uuid)
returns table(case_id uuid,subject text,description text,category text,priority text,status text,created_at timestamptz,updated_at timestamptz,resolved_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
declare v_actor uuid:=private.current_app_user_id();
begin
  if v_actor is null or p_tenant_id is null or not exists(select 1 from public.tenant_members tm
    where tm.tenant_id=p_tenant_id and tm.user_id=v_actor and tm.status='active')
    then raise exception 'Active business membership required' using errcode='42501'; end if;
  return query select c.id,c.subject,c.description,c.category,c.priority,c.status,c.created_at,c.updated_at,c.resolved_at
  from public.platform_support_cases c where c.tenant_id=p_tenant_id order by c.updated_at desc limit 100;
end; $$;

revoke all on function public.create_tenant_branch(uuid,text,text,text,text,text) from public,anon;
revoke all on function public.create_tenant_invitation(uuid,text,text,uuid[]) from public,anon;
revoke all on function public.list_tenant_invitations(uuid) from public,anon;
revoke all on function public.request_tenant_subscription_change(uuid,uuid,text) from public,anon;
revoke all on function public.tenant_capacity_summary(uuid) from public,anon;
revoke all on function public.tenant_subscription_request_history(uuid) from public,anon;
revoke all on function public.tenant_support_case_create(uuid,text,text,text) from public,anon;
revoke all on function public.tenant_support_case_history(uuid) from public,anon;

grant execute on function public.create_tenant_branch(uuid,text,text,text,text,text) to authenticated;
grant execute on function public.create_tenant_invitation(uuid,text,text,uuid[]) to authenticated;
grant execute on function public.list_tenant_invitations(uuid) to authenticated;
grant execute on function public.request_tenant_subscription_change(uuid,uuid,text) to authenticated;
grant execute on function public.tenant_capacity_summary(uuid) to authenticated;
grant execute on function public.tenant_subscription_request_history(uuid) to authenticated;
grant execute on function public.tenant_support_case_create(uuid,text,text,text) to authenticated;
grant execute on function public.tenant_support_case_history(uuid) to authenticated;

commit;
