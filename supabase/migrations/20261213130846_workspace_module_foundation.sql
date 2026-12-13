-- Additive workspace type and module configuration foundation.
-- Existing tenants remain legacy_pending until their owners explicitly classify them.
begin;

alter table public.tenants
  add column business_type text,
  add column workspace_configuration_status text not null default 'legacy_pending';

alter table public.tenants
  add constraint tenants_business_type_check
    check (business_type is null or business_type in ('repair_shop','retail_shop','electronics_shop')),
  add constraint tenants_workspace_configuration_status_check
    check (workspace_configuration_status in ('legacy_pending','configured')),
  add constraint tenants_workspace_configuration_consistency_check
    check (
      (workspace_configuration_status = 'legacy_pending' and business_type is null)
      or
      (workspace_configuration_status = 'configured' and business_type is not null)
    );

create table public.tenant_modules (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  module_code text not null check (module_code in ('repairs','retail','electronics')),
  is_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (tenant_id, module_code)
);

create index tenant_modules_enabled_lookup_idx
  on public.tenant_modules(tenant_id, module_code)
  where is_enabled = true;

alter table public.tenant_modules enable row level security;
alter table public.tenant_modules force row level security;

revoke all on public.tenant_modules from public, anon, authenticated;
grant select on public.tenant_modules to authenticated;

create policy "Active tenant members can read workspace modules"
  on public.tenant_modules
  for select
  to authenticated
  using ((select private.is_tenant_member(tenant_id)));

create or replace function private.tenant_has_module(
  p_tenant_id uuid,
  p_module_code text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_module_code not in ('repairs','retail','electronics') then false
    else exists (
      select 1
      from public.tenants t
      join public.tenant_members tm on tm.tenant_id = t.id
      where t.id = p_tenant_id
        and tm.user_id = (select private.current_app_user_id())
        and tm.status = 'active'
        and (
          (
            t.workspace_configuration_status = 'legacy_pending'
            and p_module_code in ('repairs','retail')
          )
          or exists (
            select 1
            from public.tenant_modules m
            where m.tenant_id = t.id
              and m.module_code = p_module_code
              and m.is_enabled = true
          )
        )
    )
  end;
$$;

revoke all on function private.tenant_has_module(uuid,text) from public, anon;
grant execute on function private.tenant_has_module(uuid,text) to authenticated;

create or replace function private.can_configure_workspace(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tenant_members tm
    where tm.tenant_id = p_tenant_id
      and tm.user_id = (select private.current_app_user_id())
      and tm.status = 'active'
      and tm.role = 'owner'
  );
$$;

revoke all on function private.can_configure_workspace(uuid) from public, anon;
grant execute on function private.can_configure_workspace(uuid) to authenticated;

create or replace function public.create_repairdesk_workspace(
  p_name text,
  p_slug text,
  p_main_branch_name text default 'Main Branch',
  p_business_type text default 'repair_shop',
  p_enabled_modules text[] default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := private.current_app_user_id();
  v_tenant_id uuid;
  v_slug text;
  v_branch_name text;
  v_primary_module text;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_name is null or length(trim(p_name)) not between 2 and 120 then
    raise exception 'Business name must be between 2 and 120 characters' using errcode = '22023';
  end if;

  v_slug := lower(trim(coalesce(p_slug,'')));
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_slug) > 60 then
    raise exception 'Slug must contain lowercase letters, numbers and single hyphens' using errcode = '22023';
  end if;

  v_branch_name := coalesce(nullif(trim(p_main_branch_name),''),'Main Branch');
  if length(v_branch_name) > 100 then
    raise exception 'Main branch name is too long' using errcode = '22023';
  end if;

  v_primary_module := case p_business_type
    when 'repair_shop' then 'repairs'
    when 'retail_shop' then 'retail'
    when 'electronics_shop' then 'electronics'
    else null
  end;

  if v_primary_module is null then
    raise exception 'Select a valid primary business type' using errcode = '22023';
  end if;

  if p_enabled_modules is null then
    p_enabled_modules := array[v_primary_module];
  end if;

  if cardinality(p_enabled_modules) not between 1 and 3
     or exists (
       select 1
       from unnest(p_enabled_modules) as requested(module_code)
       where requested.module_code is null
          or requested.module_code not in ('repairs','retail','electronics')
     ) then
    raise exception 'Select one or more valid business modules' using errcode = '22023';
  end if;

  if not (v_primary_module = any(p_enabled_modules)) then
    raise exception 'The primary business module must be enabled' using errcode = '22023';
  end if;

  insert into public.tenants(
    name, slug, created_by, business_type, workspace_configuration_status
  )
  values (
    trim(p_name), v_slug, v_user, p_business_type, 'configured'
  )
  returning id into v_tenant_id;

  insert into public.tenant_members(tenant_id,user_id,role,status,joined_at)
  values (v_tenant_id, v_user, 'owner', 'active', now());

  insert into public.branches(tenant_id,name,code,is_main)
  values (v_tenant_id, v_branch_name, 'MAIN', true);

  insert into public.tenant_modules(tenant_id,module_code,is_enabled)
  select v_tenant_id, modules.module_code, modules.module_code = any(p_enabled_modules)
  from (values ('repairs'),('retail'),('electronics')) as modules(module_code);

  return v_tenant_id;
end;
$$;

revoke all on function public.create_repairdesk_workspace(text,text,text,text,text[]) from public, anon;
grant execute on function public.create_repairdesk_workspace(text,text,text,text,text[]) to authenticated;

create or replace function public.configure_repairdesk_workspace(
  p_tenant_id uuid,
  p_business_type text,
  p_enabled_modules text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_primary_module text;
begin
  if not private.can_configure_workspace(p_tenant_id) then
    raise exception 'Only the business owner can configure this workspace' using errcode = '42501';
  end if;

  v_primary_module := case p_business_type
    when 'repair_shop' then 'repairs'
    when 'retail_shop' then 'retail'
    when 'electronics_shop' then 'electronics'
    else null
  end;

  if v_primary_module is null then
    raise exception 'Select a valid primary business type' using errcode = '22023';
  end if;

  if p_enabled_modules is null
     or cardinality(p_enabled_modules) not between 1 and 3
     or exists (
       select 1
       from unnest(p_enabled_modules) as requested(module_code)
       where requested.module_code is null
          or requested.module_code not in ('repairs','retail','electronics')
     ) then
    raise exception 'Select one or more valid business modules' using errcode = '22023';
  end if;

  if not (v_primary_module = any(p_enabled_modules)) then
    raise exception 'The primary business module must be enabled' using errcode = '22023';
  end if;

  update public.tenants
  set business_type = p_business_type,
      workspace_configuration_status = 'configured',
      updated_at = now()
  where id = p_tenant_id;

  insert into public.tenant_modules(tenant_id,module_code,is_enabled)
  select p_tenant_id, modules.module_code, modules.module_code = any(p_enabled_modules)
  from (values ('repairs'),('retail'),('electronics')) as modules(module_code)
  on conflict (tenant_id,module_code)
  do update set is_enabled = excluded.is_enabled, updated_at = now();
end;
$$;

revoke all on function public.configure_repairdesk_workspace(uuid,text,text[]) from public, anon;
grant execute on function public.configure_repairdesk_workspace(uuid,text,text[]) to authenticated;

-- Preserve the existing three-argument onboarding RPC for older clients.
-- New onboarding uses create_repairdesk_workspace with an explicit business type.
create or replace function public.create_repairdesk_tenant(
  p_name text,
  p_slug text,
  p_main_branch_name text default 'Main Branch'
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select public.create_repairdesk_workspace(
    p_name,
    p_slug,
    p_main_branch_name,
    'repair_shop',
    array['repairs','retail']::text[]
  );
$$;

revoke all on function public.create_repairdesk_tenant(text,text,text) from public, anon;
grant execute on function public.create_repairdesk_tenant(text,text,text) to authenticated;

comment on column public.tenants.business_type is
  'Primary business type: repair_shop, retail_shop or electronics_shop. NULL is reserved for legacy tenants awaiting owner classification.';
comment on column public.tenants.workspace_configuration_status is
  'legacy_pending preserves existing module access until the owner explicitly configures the workspace.';
comment on table public.tenant_modules is
  'Tenant-scoped enabled module configuration. Direct browser writes are prohibited; use the owner-authorized configuration RPC.';
comment on function private.tenant_has_module(uuid,text) is
  'Checks active membership and enabled module configuration; legacy_pending tenants retain existing repairs and retail access.';
comment on function public.create_repairdesk_workspace(text,text,text,text,text[]) is
  'Atomically creates a typed business workspace, owner membership, first branch and module configuration.';
comment on function public.configure_repairdesk_workspace(uuid,text,text[]) is
  'Allows the workspace owner to classify a legacy workspace and explicitly enable its modules.';

commit;
