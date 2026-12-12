-- Firebase third-party identity bridge for the existing UUID-based RepairDesk schema.
-- REVIEW ONLY: this migration is committed to the feature branch and is NOT applied to production.
begin;

create schema if not exists private;
grant usage on schema private to authenticated;

-- Permanent application identity registry. All business actor UUIDs reference this table,
-- not the lifecycle of a Supabase Auth account.
create table if not exists private.app_users (
  id uuid primary key,
  email text,
  created_at timestamptz not null default now()
);

insert into private.app_users(id, email, created_at)
select id, email, coalesce(created_at, now()) from auth.users
on conflict (id) do update set email = coalesce(excluded.email, private.app_users.email);

-- Preserve any pre-existing UUID actor references before replacing Auth foreign keys.
do $$
declare r record; v_sql text;
begin
  for r in
    select c.conrelid::regclass as table_name, a.attname as column_name
    from pg_constraint c
    join unnest(c.conkey) with ordinality k(attnum, ord) on true
    join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.attnum
    where c.contype='f' and c.confrelid='auth.users'::regclass
      and c.connamespace='public'::regnamespace
  loop
    v_sql := format('insert into private.app_users(id) select distinct %I from %s where %I is not null on conflict (id) do nothing', r.column_name, r.table_name, r.column_name);
    execute v_sql;
  end loop;
end $$;

create table if not exists private.firebase_identity_map (
  firebase_uid text primary key,
  app_user_id uuid not null unique default gen_random_uuid(),
  email text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  constraint firebase_identity_uid_nonempty check (length(firebase_uid) between 1 and 128),
  constraint firebase_identity_app_user_fk foreign key (app_user_id) references private.app_users(id) on delete restrict
);

revoke all on private.firebase_identity_map from public, anon, authenticated;
alter table private.firebase_identity_map enable row level security;
alter table private.firebase_identity_map force row level security;

create or replace function private.current_app_user_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.app_user_id
  from private.firebase_identity_map m
  where m.firebase_uid = (select auth.jwt() ->> 'sub')
    and (select auth.jwt() ->> 'iss') = 'https://securetoken.google.com/spark-repairdesk'
    and (select auth.jwt() ->> 'aud') = 'spark-repairdesk'
    and (select auth.jwt() ->> 'role') = 'authenticated'
  limit 1
$$;

revoke all on function private.current_app_user_id() from public, anon;
grant execute on function private.current_app_user_id() to authenticated;

-- Provisioning binds the Firebase UID from the verified Supabase third-party JWT.
-- The caller cannot choose a UID or internal UUID.
create or replace function private.provision_firebase_identity(p_display_name text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := auth.jwt() ->> 'sub';
  v_email text := auth.jwt() ->> 'email';
  v_email_verified boolean := coalesce((auth.jwt() ->> 'email_verified')::boolean, false);
  v_app_user_id uuid;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'authenticated'
     or coalesce(auth.jwt() ->> 'iss', '') <> 'https://securetoken.google.com/spark-repairdesk'
     or coalesce(auth.jwt() ->> 'aud', '') <> 'spark-repairdesk'
     or v_uid is null or length(v_uid) not between 1 and 128 then
    raise exception 'A valid Firebase identity is required' using errcode = '42501';
  end if;

  -- Keep provisioning idempotent: an established Firebase UID always retains
  -- its original internal UUID, even if the email claim later changes.
  select m.app_user_id into v_app_user_id
  from private.firebase_identity_map m
  where m.firebase_uid = v_uid;

  -- Link a legacy account only when Firebase asserts a verified matching email.
  if v_app_user_id is null and v_email_verified and v_email is not null then
    select u.id into v_app_user_id
    from auth.users u
    where lower(u.email) = lower(v_email)
    order by u.created_at
    limit 1;
  end if;

  v_app_user_id := coalesce(v_app_user_id, gen_random_uuid());

  insert into private.app_users(id, email)
  values (v_app_user_id, case when v_email_verified then v_email else null end)
  on conflict (id) do update set email = coalesce(excluded.email, private.app_users.email);

  insert into private.firebase_identity_map(firebase_uid, app_user_id, email, last_seen_at)
  values (v_uid, v_app_user_id, case when v_email_verified then v_email else null end, now())
  on conflict (firebase_uid) do update
    set email = coalesce(excluded.email, private.firebase_identity_map.email),
        last_seen_at = now()
  returning app_user_id into v_app_user_id;

  insert into public.profiles(id, display_name)
  values (v_app_user_id, nullif(left(trim(coalesce(p_display_name, '')), 100), ''))
  on conflict (id) do update
    set display_name = coalesce(public.profiles.display_name, excluded.display_name),
        updated_at = now();

  return v_app_user_id;
end;
$$;

revoke all on function private.provision_firebase_identity(text) from public, anon;
grant execute on function private.provision_firebase_identity(text) to authenticated;

-- Exposed RPC is invoker-rights only; privileged writes stay in the private schema.
create or replace function public.provision_firebase_identity(p_display_name text default null)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.provision_firebase_identity(p_display_name)
$$;

revoke all on function public.provision_firebase_identity(text) from public, anon;
grant execute on function public.provision_firebase_identity(text) to authenticated;

-- Existing user audit columns remain UUIDs, but no longer depend on Supabase Auth.
-- Keep their values and all operational rows intact.
do $$
declare
  r record;
begin
  for r in
    select c.conrelid::regclass as table_name, c.conname,
      replace(pg_get_constraintdef(c.oid), 'REFERENCES auth.users', 'REFERENCES private.app_users') as constraint_definition
    from pg_constraint c
    where c.contype = 'f'
      and c.confrelid = 'auth.users'::regclass
      and c.connamespace = 'public'::regnamespace
  loop
    execute format('alter table %s drop constraint %I', r.table_name, r.conname);
    execute format('alter table %s add constraint %I %s not valid',
      r.table_name, r.conname, r.constraint_definition);
    execute format('alter table %s validate constraint %I', r.table_name, r.conname);
  end loop;
end $$;

-- Replace auth.uid() in all existing application functions with the safe UUID
-- resolver. Firebase sub is a string and must never be cast directly to UUID.
do $$
declare
  r record;
  v_definition text;
begin
  for r in
    select p.oid
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private')
      and p.prosrc like '%auth.uid()%'
  loop
    v_definition := pg_get_functiondef(r.oid);
    v_definition := replace(v_definition, 'auth.uid()', 'private.current_app_user_id()');
    execute v_definition;
  end loop;
end $$;

-- Rebuild every application policy expression that directly calls auth.uid().
do $$
declare
  r record;
  v_roles text;
  v_command text;
  v_sql text;
begin
  for r in
    select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (coalesce(qual, '') like '%auth.uid()%'
        or coalesce(with_check, '') like '%auth.uid()%')
  loop
    v_roles := array_to_string(r.roles, ', ');
    v_command := case r.cmd
      when 'SELECT' then 'SELECT'
      when 'INSERT' then 'INSERT'
      when 'UPDATE' then 'UPDATE'
      when 'DELETE' then 'DELETE'
      else 'ALL'
    end;

    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);

    v_sql := format(
      'create policy %I on %I.%I as %s for %s to %s',
      r.policyname, r.schemaname, r.tablename,
      lower(r.permissive), v_command, v_roles
    );
    if r.qual is not null then
      v_sql := v_sql || ' using (' || replace(r.qual, 'auth.uid()', 'private.current_app_user_id()') || ')';
    end if;
    if r.with_check is not null then
      v_sql := v_sql || ' with check (' || replace(r.with_check, 'auth.uid()', 'private.current_app_user_id()') || ')';
    end if;
    execute v_sql;
  end loop;
end $$;

-- A Firebase UID is the trusted external identity; the UUID returned by this
-- function remains the internal actor ID used by all existing operational tables.
comment on table private.firebase_identity_map is
  'Private mapping from verified Firebase UID (text) to RepairDesk internal UUID actor ID.';
comment on function private.current_app_user_id() is
  'Resolves the authenticated Firebase JWT sub claim to the internal RepairDesk UUID.';
comment on function public.provision_firebase_identity(text) is
  'Creates or resolves the internal UUID mapping for the caller Firebase identity.';

commit;
