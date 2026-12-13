begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

-- Provision isolated support, billing and ordinary users in the disposable test DB.
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"support-ops-test","role":"authenticated","email":"support@example.test","email_verified":true}',true);
set local role authenticated;
select public.provision_firebase_identity('Support Operations Test');
reset role;
insert into private.platform_operators(app_user_id,operator_role)
select app_user_id,'support' from private.firebase_identity_map where firebase_uid='support-ops-test';

select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"billing-ops-test","role":"authenticated","email":"billing@example.test","email_verified":true}',true);
set local role authenticated;
select public.provision_firebase_identity('Billing Operations Test');
reset role;
insert into private.platform_operators(app_user_id,operator_role)
select app_user_id,'billing' from private.firebase_identity_map where firebase_uid='billing-ops-test';

select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"ordinary-ops-test","role":"authenticated","email":"ordinary@example.test","email_verified":true}',true);
set local role authenticated;
select public.provision_firebase_identity('Ordinary Operations Test');
reset role;

-- Create one tenant invoice and payment attempt as test fixtures.
with tenant as (
  insert into public.tenants(name,slug,created_by)
  select 'Operations Test Shop','operations-test-shop',app_user_id
  from private.firebase_identity_map where firebase_uid='support-ops-test'
  returning id
), plan as (
  insert into public.platform_plans(code,name,is_active)
  values ('operations-test-plan','Operations Test Plan',true)
  returning id
), version as (
  insert into public.platform_plan_versions(plan_id,version,currency,monthly_price,annual_price,entitlements,is_published)
  select id,1,'KES',1500,15000,'{}'::jsonb,true from plan
  returning id
), subscription as (
  insert into public.tenant_subscriptions(tenant_id,plan_version_id,status,billing_interval,currency,current_period_start,current_period_end)
  select tenant.id,version.id,'trialing','month','KES',now(),now()+interval '30 days'
  from tenant cross join version
  returning id,tenant_id
), invoice as (
  insert into public.platform_invoices(tenant_id,subscription_id,invoice_number,subtotal,total_amount,status)
  select tenant_id,id,'OPS-TEST-INV-001',1500,1500,'issued' from subscription
  returning id
)
insert into public.platform_payment_attempts(invoice_id,provider,idempotency_key,amount,currency,status)
select id,'test-provider','ops-test-attempt-001',1500,'KES','created' from invoice;

-- Support operator workflow: create, queue, assign/update, add and read a note.
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"support-ops-test","role":"authenticated","email":"support@example.test","email_verified":true}',true);
set local role authenticated;
select ok(
  public.platform_support_case_create('Test repair intake issue','Customer cannot submit a repair intake form.','technical','high',
    (select id from public.tenants where slug='operations-test-shop')) is not null,
  'support operator can create a tenant-linked case'
);
select is((select count(*)::int from public.platform_support_case_queue(50)),1,'support operator can view the case queue');
select ok(
  public.platform_support_case_update((select case_id from public.platform_support_case_queue(50) limit 1),'in_progress','urgent',true),
  'support operator can update status, priority and self-assignment'
);
select ok(
  public.platform_support_case_add_note((select case_id from public.platform_support_case_queue(50) limit 1),'Contacted the shop and requested a device error log.') is not null,
  'support operator can add an internal note'
);
select is((select count(*)::int from public.platform_support_case_notes((select case_id from public.platform_support_case_queue(50) limit 1))),1,
  'support operator can read internal note history');
select is((select note_count::int from public.platform_support_case_queue(50) limit 1),1,
  'internal note count is reflected in the audited case workflow');

-- A support operator cannot access the billing queue.
select throws_ok(
  $$select * from public.platform_billing_invoice_queue(50)$$,
  '42501','Billing administrator access required',
  'support operator cannot read billing queue'
);
reset role;

-- Billing operator can read invoices and latest attempts but cannot manage support cases.
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"billing-ops-test","role":"authenticated","email":"billing@example.test","email_verified":true}',true);
set local role authenticated;
select is((select count(*)::int from public.platform_billing_invoice_queue(50)),1,
  'billing operator can read invoice and payment attempt queue');
select throws_ok(
  $$select * from public.platform_support_case_queue(50)$$,
  '42501','Support administrator access required',
  'billing operator cannot read support queue'
);
reset role;

-- Ordinary authenticated users have neither operational capability.
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"ordinary-ops-test","role":"authenticated","email":"ordinary@example.test","email_verified":true}',true);
set local role authenticated;
select throws_ok(
  $$select * from public.platform_support_case_queue(50)$$,
  '42501','Support administrator access required',
  'ordinary user cannot read support queue'
);
select throws_ok(
  $$select * from public.platform_billing_invoice_queue(50)$$,
  '42501','Billing administrator access required',
  'ordinary user cannot read billing queue'
);

select * from finish();
rollback;
