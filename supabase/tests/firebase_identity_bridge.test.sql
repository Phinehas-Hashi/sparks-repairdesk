begin;

create extension if not exists pgtap with schema extensions;

select plan(21);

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

-- Billing fixtures are created only in this disposable test transaction.
with active_plan as (
  insert into public.platform_plans(code, name, is_active)
  values ('test-business', 'Test Business', true)
  returning id
),
active_version as (
  insert into public.platform_plan_versions(plan_id, version, currency, monthly_price, annual_price, entitlements, is_published)
  select id, 1, 'KES', 1500, 15000, '{}'::jsonb, true from active_plan
  returning id
),
subscription as (
  insert into public.tenant_subscriptions(
    tenant_id, plan_version_id, status, billing_interval, currency,
    current_period_start, current_period_end
  )
  select t.id, v.id, 'trialing', 'month', 'KES', now(), now() + interval '30 days'
  from public.tenants t cross join active_version v
  where t.slug = 'repairdesk-test-shop'
  returning id, tenant_id
),
invoice as (
  insert into public.platform_invoices(
    tenant_id, subscription_id, invoice_number, subtotal, total_amount, status
  )
  select tenant_id, id, 'TEST-INV-0001', 1500, 1500, 'issued'
  from subscription
  returning id
)
insert into public.platform_payment_attempts(
  invoice_id, provider, idempotency_key, amount, currency, status
)
select id, 'manual-test', 'repairdesk-test-payment-001', 1500, 'KES', 'created'
from invoice;

insert into public.platform_plans(code, name, is_active)
values ('test-hidden', 'Hidden Test Plan', false);

insert into public.platform_plan_versions(
  plan_id, version, currency, monthly_price, annual_price, is_published
)
select id, 1, 'KES', 9000, 90000, false
from public.platform_plans where code = 'test-hidden';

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

select is(
  (select count(*)::int from public.platform_plans),
  1,
  'all authenticated users can see active plans only'
);

select is(
  (select count(*)::int from public.platform_plan_versions),
  1,
  'all authenticated users can see published plan versions only'
);

select is(
  (select count(*)::int from public.tenant_subscriptions),
  0,
  'unrelated user cannot read another tenant subscription'
);

select is(
  (select count(*)::int from public.platform_payment_attempts),
  0,
  'non-operator cannot read platform payment attempts'
);

-- Switch back to the first user and verify the tenant is visible to its owner.
reset role;
insert into private.platform_operators(app_user_id, operator_role)
select app_user_id, 'owner'
from private.firebase_identity_map
where firebase_uid = 'firebase-test-user-001';

set local role authenticated;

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

select is(
  (select count(*)::int from public.tenant_subscriptions),
  1,
  'tenant owner can read their own subscription'
);

select is(
  (select count(*)::int from public.platform_invoices),
  1,
  'tenant owner can read their own platform invoices'
);

select ok(
  private.is_platform_operator(),
  'platform operator identity is recognized'
);

select is(
  (select count(*)::int from public.platform_payment_attempts),
  1,
  'platform operator can read platform payment attempts'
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
