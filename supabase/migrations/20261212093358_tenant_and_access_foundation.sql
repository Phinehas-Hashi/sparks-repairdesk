-- Spark RepairDesk: tenant, membership and branch access foundation.
-- Applied to Supabase project koytyrjtlkmxrziyjcvs.
create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status text not null default 'trial' check (status in ('trial','active','grace','restricted','suspended','cancelled')),
  plan_code text not null default 'business_trial' check (plan_code in ('starter','business','professional','business_trial','lifetime')),
  trial_started_at timestamptz not null default now(),
  trial_ends_at timestamptz not null default (now() + interval '7 days'),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tenant_members (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','branch_manager','receptionist','technician','cashier','storekeeper','accountant')),
  status text not null default 'active' check (status in ('invited','active','suspended','removed')),
  invited_by uuid references auth.users(id),
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null check (length(trim(name)) between 2 and 100),
  code text not null,
  phone text,
  email text,
  address text,
  is_main boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, code)
);

create unique index branches_one_main_per_tenant
  on public.branches(tenant_id) where is_main;

create table public.branch_memberships (
  tenant_id uuid not null,
  branch_id uuid not null,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (tenant_id, branch_id, user_id),
  foreign key (tenant_id, branch_id) references public.branches(tenant_id, id) on delete cascade,
  foreign key (tenant_id, user_id) references public.tenant_members(tenant_id, user_id) on delete cascade
);

create index tenant_members_user_idx on public.tenant_members(user_id, status);
create index branches_tenant_idx on public.branches(tenant_id);
create index branch_memberships_user_idx on public.branch_memberships(user_id, tenant_id);

create or replace function private.is_tenant_member(p_tenant_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = p_tenant_id and tm.user_id = (select auth.uid()) and tm.status = 'active'
  );
$$;

create or replace function private.has_tenant_role(p_tenant_id uuid, p_roles text[])
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = p_tenant_id and tm.user_id = (select auth.uid())
      and tm.status = 'active' and tm.role = any(p_roles)
  );
$$;

create or replace function private.can_access_branch(p_tenant_id uuid, p_branch_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = p_tenant_id and tm.user_id = (select auth.uid()) and tm.status = 'active'
      and (
        tm.role in ('owner','admin')
        or exists (
          select 1 from public.branch_memberships bm
          where bm.tenant_id = p_tenant_id and bm.branch_id = p_branch_id and bm.user_id = tm.user_id
        )
      )
  );
$$;

revoke all on function private.is_tenant_member(uuid) from public, anon;
revoke all on function private.has_tenant_role(uuid,text[]) from public, anon;
revoke all on function private.can_access_branch(uuid,uuid) from public, anon;
grant execute on function private.is_tenant_member(uuid) to authenticated;
grant execute on function private.has_tenant_role(uuid,text[]) to authenticated;
grant execute on function private.can_access_branch(uuid,uuid) to authenticated;

create or replace function public.create_repairdesk_tenant(p_name text, p_slug text, p_main_branch_name text default 'Main Branch')
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_tenant_id uuid;
  v_slug text;
  v_branch_name text;
begin
  if auth.uid() is null then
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
  insert into public.tenants(name, slug, created_by)
  values (trim(p_name), v_slug, auth.uid()) returning id into v_tenant_id;
  insert into public.tenant_members(tenant_id,user_id,role,status,joined_at)
  values (v_tenant_id, auth.uid(), 'owner', 'active', now());
  insert into public.branches(tenant_id,name,code,is_main)
  values (v_tenant_id, v_branch_name, 'MAIN', true);
  return v_tenant_id;
end;
$$;
revoke all on function public.create_repairdesk_tenant(text,text,text) from public, anon;
grant execute on function public.create_repairdesk_tenant(text,text,text) to authenticated;

create or replace function public.handle_new_repairdesk_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_repairdesk_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created_repairdesk on auth.users;
create trigger on_auth_user_created_repairdesk after insert on auth.users
for each row execute function public.handle_new_repairdesk_user();

alter table public.profiles enable row level security;
alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;
alter table public.branches enable row level security;
alter table public.branch_memberships enable row level security;

grant select, update on public.profiles to authenticated;
grant select on public.tenants to authenticated;
grant select on public.tenant_members to authenticated;
grant select on public.branches to authenticated;
grant select on public.branch_memberships to authenticated;

create policy "Users can read own profile" on public.profiles for select to authenticated
using ((select auth.uid()) = id);
create policy "Users can update own profile" on public.profiles for update to authenticated
using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "Active members can read their tenants" on public.tenants for select to authenticated
using ((select private.is_tenant_member(id)));
create policy "Members can read tenant membership" on public.tenant_members for select to authenticated
using ((select private.is_tenant_member(tenant_id)));
create policy "Members can read accessible branches" on public.branches for select to authenticated
using ((select private.can_access_branch(tenant_id,id)));
create policy "Members can read their branch assignments" on public.branch_memberships for select to authenticated
using (user_id = (select auth.uid()) or (select private.has_tenant_role(tenant_id, array['owner','admin'])));

alter table public.tenants force row level security;
alter table public.tenant_members force row level security;
alter table public.branches force row level security;
alter table public.branch_memberships force row level security;

comment on table public.tenants is 'RepairDesk customer businesses; tenant boundary for all operational data.';
comment on table public.tenant_members is 'Tenant-level staff membership and role assignments.';
comment on table public.branches is 'Branches belonging to a tenant; branch IDs must always be paired with tenant_id.';
comment on table public.branch_memberships is 'Explicit branch access for staff; owners and admins have tenant-wide branch access.';
comment on function public.create_repairdesk_tenant(text,text,text) is 'Atomic tenant onboarding: creates tenant, owner membership and main branch for the authenticated user.';
