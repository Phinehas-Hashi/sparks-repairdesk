begin;

create extension if not exists pgtap with schema extensions;

select plan(13);

-- First user: verified Firebase identity for the configured RepairDesk project.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"firebase-test-user-001","role":"authenticated","email":"owner@example.test","email_verified":true}',
  true
);
set local role authenticated;

select ok(
  public.provision_firebase_identity('RepairDesk Test Owner') is not null,
  'first Firebase identity is provisioned'
);

reset role;

select is(
  (select count(*)::int from private.firebase_identity_map where firebase_uid = 'firebase-test-user-001'),
  1,
  'Firebase UID has exactly one identity mapping'
);

select is(
  (select count(*)::int from public.profiles p
   join private.firebase_identity_map m on m.app_user_id = p.id
   where m.firebase_uid = 'firebase-test-user-001'),
  1,
  'provisioning creates the corresponding profile'
);

-- Seed one tenant owned by the first identity. This is test-only data inside
-- the disposable local database and is rolled back at the end of this file.
with created as (
  insert into public.tenants(name, slug, created_by)
  select 'RepairDesk Test Shop', 'repairdesk-test-shop', app_user_id
  from private.firebase_identity_map
  where firebase_uid = 'firebase-test-user-001'
  returning id
)
insert into public.tenant_members(tenant_id, user_id, role, status, joined_at)
select created.id, mapping.app_user_id, 'owner', 'active', now()
from created
cross join private.firebase_identity_map mapping
where mapping.firebase_uid = 'firebase-test-user-001';

-- Provision a second, unrelated Firebase user.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"firebase-test-user-002","role":"authenticated","email":"staff@example.test","email_verified":true}',
  true
);
set local role authenticated;

select ok(
  public.provision_firebase_identity('Unrelated RepairDesk User') is not null,
  'second Firebase identity is provisioned'
);

select is(
  (select count(*)::int from public.tenants),
  0,
  'second user cannot read the first user tenant'
);

-- Switch back to the first user and verify the tenant is visible to its owner.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"firebase-test-user-001","role":"authenticated","email":"owner@example.test","email_verified":true}',
  true
);

select is(
  (select count(*)::int from public.tenants),
  1,
  'tenant owner can read their own tenant'
);

select is(
  private.current_app_user_id(),
  (select id from public.profiles where display_name = 'RepairDesk Test Owner'),
  'Firebase subject resolves to the correct internal UUID'
);

select is(
  public.provision_firebase_identity('Changed Display Name'),
  private.current_app_user_id(),
  'repeated provisioning is idempotent and preserves the internal UUID'
);

select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/another-firebase-project","aud":"another-firebase-project","sub":"attacker-user-001","role":"authenticated","email":"attacker@example.test","email_verified":true}',
  true
);

select throws_ok(
  $$select public.provision_firebase_identity('Untrusted')$$,
  '42501',
  'A valid Firebase identity is required',
  'identity from a different Firebase project is rejected'
);

select is(
  private.current_app_user_id(),
  null::uuid,
  'wrong-project Firebase subject resolves to no internal user'
);

reset role;

select is(
  (select count(*)::int from pg_constraint
   where contype = 'f' and confrelid = 'auth.users'::regclass
     and connamespace = 'public'::regnamespace),
  0,
  'application foreign keys no longer depend on Supabase Auth UUIDs'
);

select is(
  (select count(*)::int from pg_policies
   where schemaname = 'public'
     and (coalesce(qual, '') like '%auth.uid()%'
       or coalesce(with_check, '') like '%auth.uid()%')),
  0,
  'application RLS policies no longer depend on auth.uid()'
);

select is(
  (select count(*)::int from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public', 'private') and p.prosrc like '%auth.uid()%'),
  0,
  'application functions no longer depend on auth.uid()'
);

select * from finish();
rollback;
