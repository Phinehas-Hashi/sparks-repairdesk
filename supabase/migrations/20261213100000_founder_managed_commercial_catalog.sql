-- Founder-controlled commercial catalogue. Prices and entitlements are data, never application constants.
begin;

create table if not exists public.platform_commercial_audit (
  id uuid primary key default gen_random_uuid(),
  actor_app_user_id uuid not null references private.app_users(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_state jsonb not null default '{}'::jsonb,
  after_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.platform_commercial_audit enable row level security;
revoke all on public.platform_commercial_audit from public, anon, authenticated;

create or replace function public.platform_founder_save_plan(
  p_code text,
  p_name text,
  p_description text,
  p_monthly_price numeric,
  p_annual_price numeric,
  p_max_branches integer,
  p_max_team_members integer,
  p_features jsonb default '[]'::jsonb,
  p_publish boolean default false
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.current_app_user_id();
  v_plan_id uuid;
  v_previous jsonb := '{}'::jsonb;
  v_version integer;
  v_entitlements jsonb;
  v_new_version uuid;
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode = '42501';
  end if;
  if v_actor is null then raise exception 'Founder identity unavailable' using errcode='42501'; end if;
  if p_code is null or p_code !~ '^[a-z][a-z0-9_]{1,39}$' then raise exception 'Plan code must use lowercase letters, numbers and underscores'; end if;
  if nullif(trim(p_name),'') is null or length(p_name)>80 then raise exception 'Enter a valid plan name'; end if;
  if p_monthly_price is null or p_annual_price is null or p_monthly_price<0 or p_annual_price<0 then raise exception 'Prices must be zero or greater'; end if;
  if p_max_branches is null or p_max_branches<1 or p_max_team_members is null or p_max_team_members<1 then raise exception 'Branch and team allowances must be at least one'; end if;
  if jsonb_typeof(coalesce(p_features,'[]'::jsonb)) <> 'array' then raise exception 'Features must be a list'; end if;
  if exists (select 1 from jsonb_array_elements_text(coalesce(p_features,'[]'::jsonb)) f where length(f)>120) then raise exception 'Feature labels must be 120 characters or fewer'; end if;

  select id into v_plan_id from public.platform_plans where code=lower(trim(p_code)) for update;
  if v_plan_id is null then
    insert into public.platform_plans(code,name,description,is_active)
    values(lower(trim(p_code)),trim(p_name),nullif(trim(p_description),''),false)
    returning id into v_plan_id;
  else
    select to_jsonb(p) into v_previous from public.platform_plans p where p.id=v_plan_id;
    update public.platform_plans set name=trim(p_name),description=nullif(trim(p_description),'') where id=v_plan_id;
  end if;

  select coalesce(max(version),0)+1 into v_version
  from public.platform_plan_versions where plan_id=v_plan_id;
  v_entitlements := jsonb_build_object(
    'max_branches',p_max_branches,
    'max_team_members',p_max_team_members,
    'features',coalesce(p_features,'[]'::jsonb)
  );

  if p_publish then
    update public.platform_plan_versions
      set is_published=false,effective_until=now()
      where plan_id=v_plan_id and is_published=true and effective_until is null;
    update public.platform_plans set is_active=true where id=v_plan_id;
  end if;

  insert into public.platform_plan_versions(
    plan_id,version,currency,monthly_price,annual_price,entitlements,effective_from,is_published
  ) values (
    v_plan_id,v_version,'KES',p_monthly_price,p_annual_price,v_entitlements,now(),p_publish
  ) returning id into v_new_version;

  insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
  values(v_actor,case when p_publish then 'publish_plan_version' else 'save_plan_draft' end,'platform_plan',v_plan_id,
    v_previous,
    jsonb_build_object('plan_id',v_plan_id,'version_id',v_new_version,'version',v_version,
      'code',lower(trim(p_code)),'name',trim(p_name),'monthly_price',p_monthly_price,
      'annual_price',p_annual_price,'entitlements',v_entitlements,'published',p_publish));
  return v_plan_id;
end;
$$;
revoke all on function public.platform_founder_save_plan(text,text,text,numeric,numeric,integer,integer,jsonb,boolean) from public,anon;
grant execute on function public.platform_founder_save_plan(text,text,text,numeric,numeric,integer,integer,jsonb,boolean) to authenticated;

create or replace function public.platform_founder_plan_catalog()
returns table(
  plan_id uuid, code text, name text, description text, is_active boolean,
  version_id uuid, version integer, monthly_price numeric, annual_price numeric,
  currency char(3), entitlements jsonb, is_published boolean, effective_from timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  return query
  select p.id,p.code,p.name,p.description,p.is_active,
    v.id,v.version,v.monthly_price,v.annual_price,v.currency,v.entitlements,v.is_published,v.effective_from
  from public.platform_plans p
  left join lateral (
    select pv.* from public.platform_plan_versions pv
    where pv.plan_id=p.id
    order by pv.version desc limit 1
  ) v on true
  order by p.created_at,p.code;
end;
$$;
revoke all on function public.platform_founder_plan_catalog() from public,anon;
grant execute on function public.platform_founder_plan_catalog() to authenticated;


create or replace function public.platform_founder_save_addon(
  p_code text,
  p_name text,
  p_description text,
  p_billing_type text,
  p_unit_price numeric,
  p_unit_label text,
  p_billing_interval text,
  p_publish boolean default false
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.current_app_user_id();
  v_addon_id uuid;
  v_price_id uuid;
  v_previous jsonb := '{}'::jsonb;
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  if v_actor is null then raise exception 'Founder identity unavailable' using errcode='42501'; end if;
  if p_code is null or p_code !~ '^[a-z][a-z0-9_]{1,39}
  if nullif(trim(p_name),'') is null or length(p_name)>80 then raise exception 'Enter a valid add-on name'; end if;
  if p_billing_type not in ('recurring','usage','one_time') then raise exception 'Invalid billing type'; end if;
  if p_billing_interval not in ('month','year','one_time','usage') then raise exception 'Invalid billing interval'; end if;
  if p_unit_price is null or p_unit_price<0 then raise exception 'Price must be zero or greater'; end if;
  if nullif(trim(p_unit_label),'') is null or length(p_unit_label)>40 then raise exception 'Enter a valid billing unit'; end if;

  select id into v_addon_id from public.platform_addons where code=lower(trim(p_code)) for update;
  if v_addon_id is null then
    insert into public.platform_addons(code,name,description,billing_type,is_active)
    values(lower(trim(p_code)),trim(p_name),nullif(trim(p_description),''),p_billing_type,false)
    returning id into v_addon_id;
  else
    select to_jsonb(a) into v_previous from public.platform_addons a where a.id=v_addon_id;
    update public.platform_addons
      set name=trim(p_name),description=nullif(trim(p_description),''),billing_type=p_billing_type
      where id=v_addon_id;
  end if;

  if p_publish then
    update public.platform_addon_prices
      set is_published=false,effective_until=now()
      where addon_id=v_addon_id and is_published=true and effective_until is null;
    update public.platform_addons set is_active=true where id=v_addon_id;
  end if;

  insert into public.platform_addon_prices(addon_id,currency,unit_price,unit_label,billing_interval,effective_from,is_published)
  values(v_addon_id,'KES',p_unit_price,trim(p_unit_label),p_billing_interval,now(),p_publish)
  returning id into v_price_id;

  insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
  values(v_actor,case when p_publish then 'publish_addon_price' else 'save_addon_draft' end,'platform_addon',v_addon_id,
    v_previous,jsonb_build_object('addon_id',v_addon_id,'price_id',v_price_id,'code',lower(trim(p_code)),
      'name',trim(p_name),'billing_type',p_billing_type,'unit_price',p_unit_price,
      'unit_label',trim(p_unit_label),'billing_interval',p_billing_interval,'published',p_publish));
  return v_addon_id;
end;
$$;
revoke all on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) from public,anon;
grant execute on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) to authenticated;

create or replace function public.platform_founder_addon_catalog()
returns table(
  addon_id uuid, code text, name text, description text, billing_type text, is_active boolean,
  price_id uuid, currency char(3), unit_price numeric, unit_label text, billing_interval text, is_published boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  return query
  select a.id,a.code,a.name,a.description,a.billing_type,a.is_active,
    p.id,p.currency,p.unit_price,p.unit_label,p.billing_interval,p.is_published
  from public.platform_addons a
  left join lateral (
    select ap.* from public.platform_addon_prices ap
    where ap.addon_id=a.id order by ap.created_at desc limit 1
  ) p on true
  order by a.created_at,a.code;
end;
$$;
revoke all on function public.platform_founder_addon_catalog() from public,anon;
grant execute on function public.platform_founder_addon_catalog() to authenticated;

commit;
 then raise exception 'Invalid add-on code'; end if;
  if nullif(trim(p_name),'') is null or length(p_name)>80 then raise exception 'Enter a valid add-on name'; end if;
  if p_billing_type not in ('recurring','usage','one_time') then raise exception 'Invalid billing type'; end if;
  if p_billing_interval not in ('month','year','one_time','usage') then raise exception 'Invalid billing interval'; end if;
  if p_unit_price is null or p_unit_price<0 then raise exception 'Price must be zero or greater'; end if;
  if nullif(trim(p_unit_label),'') is null or length(p_unit_label)>40 then raise exception 'Enter a valid billing unit'; end if;

  select id into v_addon_id from public.platform_addons where code=lower(trim(p_code)) for update;
  if v_addon_id is null then
    insert into public.platform_addons(code,name,description,billing_type,is_active)
    values(lower(trim(p_code)),trim(p_name),nullif(trim(p_description),''),p_billing_type,false)
    returning id into v_addon_id;
  else
    select to_jsonb(a) into v_previous from public.platform_addons a where a.id=v_addon_id;
    update public.platform_addons
      set name=trim(p_name),description=nullif(trim(p_description),''),billing_type=p_billing_type
      where id=v_addon_id;
  end if;

  if p_publish then
    update public.platform_addon_prices
      set is_published=false,effective_until=now()
      where addon_id=v_addon_id and is_published=true and effective_until is null;
    update public.platform_addons set is_active=true where id=v_addon_id;
  end if;

  insert into public.platform_addon_prices(addon_id,currency,unit_price,unit_label,billing_interval,effective_from,is_published)
  values(v_addon_id,'KES',p_unit_price,trim(p_unit_label),p_billing_interval,now(),p_publish)
  returning id into v_price_id;

  insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
  values(v_actor,case when p_publish then 'publish_addon_price' else 'save_addon_draft' end,'platform_addon',v_addon_id,
    v_previous,jsonb_build_object('addon_id',v_addon_id,'price_id',v_price_id,'code',lower(trim(p_code)),
      'name',trim(p_name),'billing_type',p_billing_type,'unit_price',p_unit_price,
      'unit_label',trim(p_unit_label),'billing_interval',p_billing_interval,'published',p_publish));
  return v_addon_id;
end;
$$;
revoke all on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) from public,anon;
grant execute on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) to authenticated;

create or replace function public.platform_founder_addon_catalog()
returns table(
  addon_id uuid, code text, name text, description text, billing_type text, is_active boolean,
  price_id uuid, currency char(3), unit_price numeric, unit_label text, billing_interval text, is_published boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  return query
  select a.id,a.code,a.name,a.description,a.billing_type,a.is_active,
    p.id,p.currency,p.unit_price,p.unit_label,p.billing_interval,p.is_published
  from public.platform_addons a
  left join lateral (
    select ap.* from public.platform_addon_prices ap
    where ap.addon_id=a.id order by ap.created_at desc limit 1
  ) p on true
  order by a.created_at,a.code;
end;
$$;
revoke all on function public.platform_founder_addon_catalog() from public,anon;
grant execute on function public.platform_founder_addon_catalog() to authenticated;

commit;
 then raise exception 'Invalid add-on code'; end if;
  if nullif(trim(p_name),'') is null or length(p_name)>80 then raise exception 'Enter a valid add-on name'; end if;
  if p_billing_type not in ('recurring','usage','one_time') then raise exception 'Invalid billing type'; end if;
  if p_billing_interval not in ('month','year','one_time','usage') then raise exception 'Invalid billing interval'; end if;
  if p_unit_price is null or p_unit_price<0 then raise exception 'Price must be zero or greater'; end if;
  if nullif(trim(p_unit_label),'') is null or length(p_unit_label)>40 then raise exception 'Enter a valid billing unit'; end if;

  select id into v_addon_id from public.platform_addons where code=lower(trim(p_code)) for update;
  if v_addon_id is null then
    insert into public.platform_addons(code,name,description,billing_type,is_active)
    values(lower(trim(p_code)),trim(p_name),nullif(trim(p_description),''),p_billing_type,false)
    returning id into v_addon_id;
  else
    select to_jsonb(a) into v_previous from public.platform_addons a where a.id=v_addon_id;
    update public.platform_addons
      set name=trim(p_name),description=nullif(trim(p_description),''),billing_type=p_billing_type
      where id=v_addon_id;
  end if;

  if p_publish then
    update public.platform_addon_prices
      set is_published=false,effective_until=now()
      where addon_id=v_addon_id and is_published=true and effective_until is null;
    update public.platform_addons set is_active=true where id=v_addon_id;
  end if;

  insert into public.platform_addon_prices(addon_id,currency,unit_price,unit_label,billing_interval,effective_from,is_published)
  values(v_addon_id,'KES',p_unit_price,trim(p_unit_label),p_billing_interval,now(),p_publish)
  returning id into v_price_id;

  insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
  values(v_actor,case when p_publish then 'publish_addon_price' else 'save_addon_draft' end,'platform_addon',v_addon_id,
    v_previous,jsonb_build_object('addon_id',v_addon_id,'price_id',v_price_id,'code',lower(trim(p_code)),
      'name',trim(p_name),'billing_type',p_billing_type,'unit_price',p_unit_price,
      'unit_label',trim(p_unit_label),'billing_interval',p_billing_interval,'published',p_publish));
  return v_addon_id;
end;
$$;
revoke all on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) from public,anon;
grant execute on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) to authenticated;

create or replace function public.platform_founder_addon_catalog()
returns table(
  addon_id uuid, code text, name text, description text, billing_type text, is_active boolean,
  price_id uuid, currency char(3), unit_price numeric, unit_label text, billing_interval text, is_published boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  return query
  select a.id,a.code,a.name,a.description,a.billing_type,a.is_active,
    p.id,p.currency,p.unit_price,p.unit_label,p.billing_interval,p.is_published
  from public.platform_addons a
  left join lateral (
    select ap.* from public.platform_addon_prices ap
    where ap.addon_id=a.id order by ap.created_at desc limit 1
  ) p on true
  order by a.created_at,a.code;
end;
$$;
revoke all on function public.platform_founder_addon_catalog() from public,anon;
grant execute on function public.platform_founder_addon_catalog() to authenticated;

commit;
 then raise exception 'Invalid add-on code'; end if;
  if nullif(trim(p_name),'') is null or length(p_name)>80 then raise exception 'Enter a valid add-on name'; end if;
  if p_billing_type not in ('recurring','usage','one_time') then raise exception 'Invalid billing type'; end if;
  if p_billing_interval not in ('month','year','one_time','usage') then raise exception 'Invalid billing interval'; end if;
  if p_unit_price is null or p_unit_price<0 then raise exception 'Price must be zero or greater'; end if;
  if nullif(trim(p_unit_label),'') is null or length(p_unit_label)>40 then raise exception 'Enter a valid billing unit'; end if;

  select id into v_addon_id from public.platform_addons where code=lower(trim(p_code)) for update;
  if v_addon_id is null then
    insert into public.platform_addons(code,name,description,billing_type,is_active)
    values(lower(trim(p_code)),trim(p_name),nullif(trim(p_description),''),p_billing_type,false)
    returning id into v_addon_id;
  else
    select to_jsonb(a) into v_previous from public.platform_addons a where a.id=v_addon_id;
    update public.platform_addons
      set name=trim(p_name),description=nullif(trim(p_description),''),billing_type=p_billing_type
      where id=v_addon_id;
  end if;

  if p_publish then
    update public.platform_addon_prices
      set is_published=false,effective_until=now()
      where addon_id=v_addon_id and is_published=true and effective_until is null;
    update public.platform_addons set is_active=true where id=v_addon_id;
  end if;

  insert into public.platform_addon_prices(addon_id,currency,unit_price,unit_label,billing_interval,effective_from,is_published)
  values(v_addon_id,'KES',p_unit_price,trim(p_unit_label),p_billing_interval,now(),p_publish)
  returning id into v_price_id;

  insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
  values(v_actor,case when p_publish then 'publish_addon_price' else 'save_addon_draft' end,'platform_addon',v_addon_id,
    v_previous,jsonb_build_object('addon_id',v_addon_id,'price_id',v_price_id,'code',lower(trim(p_code)),
      'name',trim(p_name),'billing_type',p_billing_type,'unit_price',p_unit_price,
      'unit_label',trim(p_unit_label),'billing_interval',p_billing_interval,'published',p_publish));
  return v_addon_id;
end;
$$;
revoke all on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) from public,anon;
grant execute on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) to authenticated;

create or replace function public.platform_founder_addon_catalog()
returns table(
  addon_id uuid, code text, name text, description text, billing_type text, is_active boolean,
  price_id uuid, currency char(3), unit_price numeric, unit_label text, billing_interval text, is_published boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  return query
  select a.id,a.code,a.name,a.description,a.billing_type,a.is_active,
    p.id,p.currency,p.unit_price,p.unit_label,p.billing_interval,p.is_published
  from public.platform_addons a
  left join lateral (
    select ap.* from public.platform_addon_prices ap
    where ap.addon_id=a.id order by ap.created_at desc limit 1
  ) p on true
  order by a.created_at,a.code;
end;
$$;
revoke all on function public.platform_founder_addon_catalog() from public,anon;
grant execute on function public.platform_founder_addon_catalog() to authenticated;

commit;
 then raise exception 'Invalid add-on code'; end if;$' then raise exception 'Plan code must use lowercase letters, numbers and underscores'; end if;
  if nullif(trim(p_name),'') is null or length(p_name)>80 then raise exception 'Enter a valid plan name'; end if;
  if p_monthly_price is null or p_annual_price is null or p_monthly_price<0 or p_annual_price<0 then raise exception 'Prices must be zero or greater'; end if;
  if p_max_branches is null or p_max_branches<1 or p_max_team_members is null or p_max_team_members<1 then raise exception 'Branch and team allowances must be at least one'; end if;
  if jsonb_typeof(coalesce(p_features,'[]'::jsonb)) <> 'array' then raise exception 'Features must be a list'; end if;
  if exists (select 1 from jsonb_array_elements_text(coalesce(p_features,'[]'::jsonb)) f where length(f)>120) then raise exception 'Feature labels must be 120 characters or fewer'; end if;

  select id into v_plan_id from public.platform_plans where code=lower(trim(p_code)) for update;
  if v_plan_id is null then
    insert into public.platform_plans(code,name,description,is_active)
    values(lower(trim(p_code)),trim(p_name),nullif(trim(p_description),''),false)
    returning id into v_plan_id;
  else
    select to_jsonb(p) into v_previous from public.platform_plans p where p.id=v_plan_id;
    update public.platform_plans set name=trim(p_name),description=nullif(trim(p_description),'') where id=v_plan_id;
  end if;

  select coalesce(max(version),0)+1 into v_version
  from public.platform_plan_versions where plan_id=v_plan_id;
  v_entitlements := jsonb_build_object(
    'max_branches',p_max_branches,
    'max_team_members',p_max_team_members,
    'features',coalesce(p_features,'[]'::jsonb)
  );

  if p_publish then
    update public.platform_plan_versions
      set is_published=false,effective_until=now()
      where plan_id=v_plan_id and is_published=true and effective_until is null;
    update public.platform_plans set is_active=true where id=v_plan_id;
  end if;

  insert into public.platform_plan_versions(
    plan_id,version,currency,monthly_price,annual_price,entitlements,effective_from,is_published
  ) values (
    v_plan_id,v_version,'KES',p_monthly_price,p_annual_price,v_entitlements,now(),p_publish
  ) returning id into v_new_version;

  insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
  values(v_actor,case when p_publish then 'publish_plan_version' else 'save_plan_draft' end,'platform_plan',v_plan_id,
    v_previous,
    jsonb_build_object('plan_id',v_plan_id,'version_id',v_new_version,'version',v_version,
      'code',lower(trim(p_code)),'name',trim(p_name),'monthly_price',p_monthly_price,
      'annual_price',p_annual_price,'entitlements',v_entitlements,'published',p_publish));
  return v_plan_id;
end;
$$;
revoke all on function public.platform_founder_save_plan(text,text,text,numeric,numeric,integer,integer,jsonb,boolean) from public,anon;
grant execute on function public.platform_founder_save_plan(text,text,text,numeric,numeric,integer,integer,jsonb,boolean) to authenticated;

create or replace function public.platform_founder_plan_catalog()
returns table(
  plan_id uuid, code text, name text, description text, is_active boolean,
  version_id uuid, version integer, monthly_price numeric, annual_price numeric,
  currency char(3), entitlements jsonb, is_published boolean, effective_from timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  return query
  select p.id,p.code,p.name,p.description,p.is_active,
    v.id,v.version,v.monthly_price,v.annual_price,v.currency,v.entitlements,v.is_published,v.effective_from
  from public.platform_plans p
  left join lateral (
    select pv.* from public.platform_plan_versions pv
    where pv.plan_id=p.id
    order by pv.version desc limit 1
  ) v on true
  order by p.created_at,p.code;
end;
$$;
revoke all on function public.platform_founder_plan_catalog() from public,anon;
grant execute on function public.platform_founder_plan_catalog() to authenticated;


create or replace function public.platform_founder_save_addon(
  p_code text,
  p_name text,
  p_description text,
  p_billing_type text,
  p_unit_price numeric,
  p_unit_label text,
  p_billing_interval text,
  p_publish boolean default false
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := private.current_app_user_id();
  v_addon_id uuid;
  v_price_id uuid;
  v_previous jsonb := '{}'::jsonb;
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  if v_actor is null then raise exception 'Founder identity unavailable' using errcode='42501'; end if;
  if p_code is null or p_code !~ '^[a-z][a-z0-9_]{1,39}
  if nullif(trim(p_name),'') is null or length(p_name)>80 then raise exception 'Enter a valid add-on name'; end if;
  if p_billing_type not in ('recurring','usage','one_time') then raise exception 'Invalid billing type'; end if;
  if p_billing_interval not in ('month','year','one_time','usage') then raise exception 'Invalid billing interval'; end if;
  if p_unit_price is null or p_unit_price<0 then raise exception 'Price must be zero or greater'; end if;
  if nullif(trim(p_unit_label),'') is null or length(p_unit_label)>40 then raise exception 'Enter a valid billing unit'; end if;

  select id into v_addon_id from public.platform_addons where code=lower(trim(p_code)) for update;
  if v_addon_id is null then
    insert into public.platform_addons(code,name,description,billing_type,is_active)
    values(lower(trim(p_code)),trim(p_name),nullif(trim(p_description),''),p_billing_type,false)
    returning id into v_addon_id;
  else
    select to_jsonb(a) into v_previous from public.platform_addons a where a.id=v_addon_id;
    update public.platform_addons
      set name=trim(p_name),description=nullif(trim(p_description),''),billing_type=p_billing_type
      where id=v_addon_id;
  end if;

  if p_publish then
    update public.platform_addon_prices
      set is_published=false,effective_until=now()
      where addon_id=v_addon_id and is_published=true and effective_until is null;
    update public.platform_addons set is_active=true where id=v_addon_id;
  end if;

  insert into public.platform_addon_prices(addon_id,currency,unit_price,unit_label,billing_interval,effective_from,is_published)
  values(v_addon_id,'KES',p_unit_price,trim(p_unit_label),p_billing_interval,now(),p_publish)
  returning id into v_price_id;

  insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
  values(v_actor,case when p_publish then 'publish_addon_price' else 'save_addon_draft' end,'platform_addon',v_addon_id,
    v_previous,jsonb_build_object('addon_id',v_addon_id,'price_id',v_price_id,'code',lower(trim(p_code)),
      'name',trim(p_name),'billing_type',p_billing_type,'unit_price',p_unit_price,
      'unit_label',trim(p_unit_label),'billing_interval',p_billing_interval,'published',p_publish));
  return v_addon_id;
end;
$$;
revoke all on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) from public,anon;
grant execute on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) to authenticated;

create or replace function public.platform_founder_addon_catalog()
returns table(
  addon_id uuid, code text, name text, description text, billing_type text, is_active boolean,
  price_id uuid, currency char(3), unit_price numeric, unit_label text, billing_interval text, is_published boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  return query
  select a.id,a.code,a.name,a.description,a.billing_type,a.is_active,
    p.id,p.currency,p.unit_price,p.unit_label,p.billing_interval,p.is_published
  from public.platform_addons a
  left join lateral (
    select ap.* from public.platform_addon_prices ap
    where ap.addon_id=a.id order by ap.created_at desc limit 1
  ) p on true
  order by a.created_at,a.code;
end;
$$;
revoke all on function public.platform_founder_addon_catalog() from public,anon;
grant execute on function public.platform_founder_addon_catalog() to authenticated;

commit;
 then raise exception 'Invalid add-on code'; end if;
  if nullif(trim(p_name),'') is null or length(p_name)>80 then raise exception 'Enter a valid add-on name'; end if;
  if p_billing_type not in ('recurring','usage','one_time') then raise exception 'Invalid billing type'; end if;
  if p_billing_interval not in ('month','year','one_time','usage') then raise exception 'Invalid billing interval'; end if;
  if p_unit_price is null or p_unit_price<0 then raise exception 'Price must be zero or greater'; end if;
  if nullif(trim(p_unit_label),'') is null or length(p_unit_label)>40 then raise exception 'Enter a valid billing unit'; end if;

  select id into v_addon_id from public.platform_addons where code=lower(trim(p_code)) for update;
  if v_addon_id is null then
    insert into public.platform_addons(code,name,description,billing_type,is_active)
    values(lower(trim(p_code)),trim(p_name),nullif(trim(p_description),''),p_billing_type,false)
    returning id into v_addon_id;
  else
    select to_jsonb(a) into v_previous from public.platform_addons a where a.id=v_addon_id;
    update public.platform_addons
      set name=trim(p_name),description=nullif(trim(p_description),''),billing_type=p_billing_type
      where id=v_addon_id;
  end if;

  if p_publish then
    update public.platform_addon_prices
      set is_published=false,effective_until=now()
      where addon_id=v_addon_id and is_published=true and effective_until is null;
    update public.platform_addons set is_active=true where id=v_addon_id;
  end if;

  insert into public.platform_addon_prices(addon_id,currency,unit_price,unit_label,billing_interval,effective_from,is_published)
  values(v_addon_id,'KES',p_unit_price,trim(p_unit_label),p_billing_interval,now(),p_publish)
  returning id into v_price_id;

  insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
  values(v_actor,case when p_publish then 'publish_addon_price' else 'save_addon_draft' end,'platform_addon',v_addon_id,
    v_previous,jsonb_build_object('addon_id',v_addon_id,'price_id',v_price_id,'code',lower(trim(p_code)),
      'name',trim(p_name),'billing_type',p_billing_type,'unit_price',p_unit_price,
      'unit_label',trim(p_unit_label),'billing_interval',p_billing_interval,'published',p_publish));
  return v_addon_id;
end;
$$;
revoke all on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) from public,anon;
grant execute on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) to authenticated;

create or replace function public.platform_founder_addon_catalog()
returns table(
  addon_id uuid, code text, name text, description text, billing_type text, is_active boolean,
  price_id uuid, currency char(3), unit_price numeric, unit_label text, billing_interval text, is_published boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  return query
  select a.id,a.code,a.name,a.description,a.billing_type,a.is_active,
    p.id,p.currency,p.unit_price,p.unit_label,p.billing_interval,p.is_published
  from public.platform_addons a
  left join lateral (
    select ap.* from public.platform_addon_prices ap
    where ap.addon_id=a.id order by ap.created_at desc limit 1
  ) p on true
  order by a.created_at,a.code;
end;
$$;
revoke all on function public.platform_founder_addon_catalog() from public,anon;
grant execute on function public.platform_founder_addon_catalog() to authenticated;

commit;
 then raise exception 'Invalid add-on code'; end if;
  if nullif(trim(p_name),'') is null or length(p_name)>80 then raise exception 'Enter a valid add-on name'; end if;
  if p_billing_type not in ('recurring','usage','one_time') then raise exception 'Invalid billing type'; end if;
  if p_billing_interval not in ('month','year','one_time','usage') then raise exception 'Invalid billing interval'; end if;
  if p_unit_price is null or p_unit_price<0 then raise exception 'Price must be zero or greater'; end if;
  if nullif(trim(p_unit_label),'') is null or length(p_unit_label)>40 then raise exception 'Enter a valid billing unit'; end if;

  select id into v_addon_id from public.platform_addons where code=lower(trim(p_code)) for update;
  if v_addon_id is null then
    insert into public.platform_addons(code,name,description,billing_type,is_active)
    values(lower(trim(p_code)),trim(p_name),nullif(trim(p_description),''),p_billing_type,false)
    returning id into v_addon_id;
  else
    select to_jsonb(a) into v_previous from public.platform_addons a where a.id=v_addon_id;
    update public.platform_addons
      set name=trim(p_name),description=nullif(trim(p_description),''),billing_type=p_billing_type
      where id=v_addon_id;
  end if;

  if p_publish then
    update public.platform_addon_prices
      set is_published=false,effective_until=now()
      where addon_id=v_addon_id and is_published=true and effective_until is null;
    update public.platform_addons set is_active=true where id=v_addon_id;
  end if;

  insert into public.platform_addon_prices(addon_id,currency,unit_price,unit_label,billing_interval,effective_from,is_published)
  values(v_addon_id,'KES',p_unit_price,trim(p_unit_label),p_billing_interval,now(),p_publish)
  returning id into v_price_id;

  insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
  values(v_actor,case when p_publish then 'publish_addon_price' else 'save_addon_draft' end,'platform_addon',v_addon_id,
    v_previous,jsonb_build_object('addon_id',v_addon_id,'price_id',v_price_id,'code',lower(trim(p_code)),
      'name',trim(p_name),'billing_type',p_billing_type,'unit_price',p_unit_price,
      'unit_label',trim(p_unit_label),'billing_interval',p_billing_interval,'published',p_publish));
  return v_addon_id;
end;
$$;
revoke all on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) from public,anon;
grant execute on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) to authenticated;

create or replace function public.platform_founder_addon_catalog()
returns table(
  addon_id uuid, code text, name text, description text, billing_type text, is_active boolean,
  price_id uuid, currency char(3), unit_price numeric, unit_label text, billing_interval text, is_published boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  return query
  select a.id,a.code,a.name,a.description,a.billing_type,a.is_active,
    p.id,p.currency,p.unit_price,p.unit_label,p.billing_interval,p.is_published
  from public.platform_addons a
  left join lateral (
    select ap.* from public.platform_addon_prices ap
    where ap.addon_id=a.id order by ap.created_at desc limit 1
  ) p on true
  order by a.created_at,a.code;
end;
$$;
revoke all on function public.platform_founder_addon_catalog() from public,anon;
grant execute on function public.platform_founder_addon_catalog() to authenticated;

commit;
 then raise exception 'Invalid add-on code'; end if;
  if nullif(trim(p_name),'') is null or length(p_name)>80 then raise exception 'Enter a valid add-on name'; end if;
  if p_billing_type not in ('recurring','usage','one_time') then raise exception 'Invalid billing type'; end if;
  if p_billing_interval not in ('month','year','one_time','usage') then raise exception 'Invalid billing interval'; end if;
  if p_unit_price is null or p_unit_price<0 then raise exception 'Price must be zero or greater'; end if;
  if nullif(trim(p_unit_label),'') is null or length(p_unit_label)>40 then raise exception 'Enter a valid billing unit'; end if;

  select id into v_addon_id from public.platform_addons where code=lower(trim(p_code)) for update;
  if v_addon_id is null then
    insert into public.platform_addons(code,name,description,billing_type,is_active)
    values(lower(trim(p_code)),trim(p_name),nullif(trim(p_description),''),p_billing_type,false)
    returning id into v_addon_id;
  else
    select to_jsonb(a) into v_previous from public.platform_addons a where a.id=v_addon_id;
    update public.platform_addons
      set name=trim(p_name),description=nullif(trim(p_description),''),billing_type=p_billing_type
      where id=v_addon_id;
  end if;

  if p_publish then
    update public.platform_addon_prices
      set is_published=false,effective_until=now()
      where addon_id=v_addon_id and is_published=true and effective_until is null;
    update public.platform_addons set is_active=true where id=v_addon_id;
  end if;

  insert into public.platform_addon_prices(addon_id,currency,unit_price,unit_label,billing_interval,effective_from,is_published)
  values(v_addon_id,'KES',p_unit_price,trim(p_unit_label),p_billing_interval,now(),p_publish)
  returning id into v_price_id;

  insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state)
  values(v_actor,case when p_publish then 'publish_addon_price' else 'save_addon_draft' end,'platform_addon',v_addon_id,
    v_previous,jsonb_build_object('addon_id',v_addon_id,'price_id',v_price_id,'code',lower(trim(p_code)),
      'name',trim(p_name),'billing_type',p_billing_type,'unit_price',p_unit_price,
      'unit_label',trim(p_unit_label),'billing_interval',p_billing_interval,'published',p_publish));
  return v_addon_id;
end;
$$;
revoke all on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) from public,anon;
grant execute on function public.platform_founder_save_addon(text,text,text,text,numeric,text,text,boolean) to authenticated;

create or replace function public.platform_founder_addon_catalog()
returns table(
  addon_id uuid, code text, name text, description text, billing_type text, is_active boolean,
  price_id uuid, currency char(3), unit_price numeric, unit_label text, billing_interval text, is_published boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode='42501';
  end if;
  return query
  select a.id,a.code,a.name,a.description,a.billing_type,a.is_active,
    p.id,p.currency,p.unit_price,p.unit_label,p.billing_interval,p.is_published
  from public.platform_addons a
  left join lateral (
    select ap.* from public.platform_addon_prices ap
    where ap.addon_id=a.id order by ap.created_at desc limit 1
  ) p on true
  order by a.created_at,a.code;
end;
$$;
revoke all on function public.platform_founder_addon_catalog() from public,anon;
grant execute on function public.platform_founder_addon_catalog() to authenticated;

commit;
