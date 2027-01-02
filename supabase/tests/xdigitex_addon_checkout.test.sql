begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

-- Provision an owner identity for an isolated tenant.
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-customer-test","role":"authenticated","email":"addon-customer@example.test","email_verified":true}',true);
set local role authenticated;
select public.provision_firebase_identity('Add-on Customer Test');
select set_config('test.addon_customer_id',private.current_app_user_id()::text,true);
reset role;

insert into public.tenants(name,slug,created_by)
values('Add-on Checkout Test Shop','addon-checkout-test',current_setting('test.addon_customer_id')::uuid);
insert into public.tenant_members(tenant_id,user_id,role,status,joined_at)
select id,current_setting('test.addon_customer_id')::uuid,'owner','active',now()
from public.tenants where slug='addon-checkout-test';

insert into public.platform_plans(code,name,is_active)
values('addon_checkout_test_plan','Add-on Checkout Test Plan',true);
insert into public.platform_plan_versions(plan_id,version,currency,monthly_price,annual_price,entitlements,is_published)
select id,1,'KES',1500,15000,'{}'::jsonb,true
from public.platform_plans where code='addon_checkout_test_plan';
insert into public.tenant_subscriptions(tenant_id,plan_version_id,status,billing_interval,currency,current_period_start,current_period_end)
select t.id,pv.id,'active','month','KES',now(),now()+interval '30 days'
from public.tenants t cross join public.platform_plan_versions pv
join public.platform_plans p on p.id=pv.plan_id
where t.slug='addon-checkout-test' and p.code='addon_checkout_test_plan';

insert into public.platform_addons(code,name,description,billing_type,is_active)
values
 ('addon_checkout_test_recurring','Additional test branch','Recurring branch capacity test','recurring',true),
 ('addon_checkout_test_one_time','Test onboarding service','One-time onboarding test','one_time',true);
insert into public.platform_addon_prices(addon_id,currency,unit_price,unit_label,billing_interval,is_published)
select id,'KES',500,'branch','month',true from public.platform_addons where code='addon_checkout_test_recurring';
insert into public.platform_addon_prices(addon_id,currency,unit_price,unit_label,billing_interval,is_published)
select id,'KES',3000,'service','one_time',true from public.platform_addons where code='addon_checkout_test_one_time';

-- Customer creates an itemised subscription package invoice.
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-customer-test","role":"authenticated","email":"addon-customer@example.test","email_verified":true}',true);
set local role authenticated;
select set_config('test.subscription_invoice',(
  public.create_xdigitex_subscription_checkout(
    (select id from public.tenants where slug='addon-checkout-test'),
    (select pv.id from public.platform_plan_versions pv join public.platform_plans p on p.id=pv.plan_id where p.code='addon_checkout_test_plan'),
    'month'
  )->>'invoice_id'
),true);
select is((select total_amount from public.platform_invoices where id=current_setting('test.subscription_invoice')::uuid),1500::numeric,
  'subscription checkout invoices the selected package price');
select is((select count(*)::integer from public.platform_invoice_items where invoice_id=current_setting('test.subscription_invoice')::uuid and price_reference->>'kind'='subscription_plan'),1,
  'subscription package invoice includes an itemised plan line');
reset role;
update public.platform_payment_attempts set status='failed'
where invoice_id=current_setting('test.subscription_invoice')::uuid;
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-customer-test","role":"authenticated","email":"addon-customer@example.test","email_verified":true}',true);
set local role authenticated;
select public.create_xdigitex_subscription_checkout(
  (select id from public.tenants where slug='addon-checkout-test'),
  (select pv.id from public.platform_plan_versions pv join public.platform_plans p on p.id=pv.plan_id where p.code='addon_checkout_test_plan'),
  'month'
);
reset role;
select is((select count(*)::integer from public.platform_payment_attempts where invoice_id=current_setting('test.subscription_invoice')::uuid and status='pending'),1,
  'subscription checkout retries a failed payment attempt');

-- Customer creates a two-branch monthly add-on invoice.
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-customer-test","role":"authenticated","email":"addon-customer@example.test","email_verified":true}',true);
set local role authenticated;
select set_config('test.monthly_addon_invoice',(
  public.create_xdigitex_addon_checkout(
    (select id from public.tenants where slug='addon-checkout-test'),
    (select ap.id from public.platform_addon_prices ap join public.platform_addons a on a.id=ap.addon_id where a.code='addon_checkout_test_recurring'),
    2
  )->>'invoice_id'
),true);
select is((select total_amount from public.platform_invoices where id=current_setting('test.monthly_addon_invoice')::uuid),1000::numeric,
  'monthly recurring add-on invoice multiplies price by quantity');
select is((select count(*)::integer from public.platform_invoice_items where invoice_id=current_setting('test.monthly_addon_invoice')::uuid),1,
  'add-on invoice contains an itemised line');
reset role;
update public.platform_payment_attempts set status='failed'
where invoice_id=current_setting('test.monthly_addon_invoice')::uuid;
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-customer-test","role":"authenticated","email":"addon-customer@example.test","email_verified":true}',true);
set local role authenticated;
select public.create_xdigitex_addon_checkout(
  (select id from public.tenants where slug='addon-checkout-test'),
  (select ap.id from public.platform_addon_prices ap join public.platform_addons a on a.id=ap.addon_id where a.code='addon_checkout_test_recurring'),
  2
);
reset role;
select is((select count(*)::integer from public.platform_payment_attempts where invoice_id=current_setting('test.monthly_addon_invoice')::uuid and status='pending'),1,
  'add-on checkout retries a failed payment attempt');
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-customer-test","role":"authenticated","email":"addon-customer@example.test","email_verified":true}',true);
set local role authenticated;
select public.tenant_submit_xdigitex_reference(
  (select id from public.tenants where slug='addon-checkout-test'),
  current_setting('test.monthly_addon_invoice')::uuid,'XDG-ADDON-MONTH-001'
);
reset role;

-- Provision the founder operator who reconciles merchant-side payment.
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-founder-test","role":"authenticated","email":"addon-founder@example.test","email_verified":true}',true);
set local role authenticated;
select public.provision_firebase_identity('Add-on Founder Test');
reset role;
insert into private.platform_operators(app_user_id,operator_role)
select app_user_id,'owner' from private.firebase_identity_map where firebase_uid='addon-founder-test';

select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-founder-test","role":"authenticated","email":"addon-founder@example.test","email_verified":true}',true);
set local role authenticated;
select is((select count(*)::integer from public.platform_founder_xdigitex_reconciliation_queue(50) where invoice_id=current_setting('test.monthly_addon_invoice')::uuid),1,
  'founder reconciliation queue includes add-on invoices');
select is((select count(*)::integer from public.platform_payment_attempts where invoice_id=current_setting('test.monthly_addon_invoice')::uuid and status='pending'),1,
  'add-on invoice creates one pending Xdigitex payment attempt');
reset role;
select is(public.finalize_xdigitex_platform_invoice(
  'XDG-ADDON-MONTH-001','completed',1000,'KES'
),'completed','provider-verified add-on invoice finalizes automatically');
set local role authenticated;
select is((select status from public.platform_invoices where id=current_setting('test.monthly_addon_invoice')::uuid),'paid',
  'reconciled add-on invoice becomes paid');
select is((select count(*)::integer from public.tenant_subscription_items where source_invoice_item_id in (select id from public.platform_invoice_items where invoice_id=current_setting('test.monthly_addon_invoice')::uuid)),1,
  'paid recurring add-on is attached to the tenant subscription');
reset role;
select is(public.finalize_xdigitex_platform_invoice(
  'XDG-ADDON-MONTH-001','completed',1000,'KES'
),'completed','repeated provider verification is idempotent');
set local role authenticated;
select is((select count(*)::integer from public.tenant_subscription_items where source_invoice_item_id in (select id from public.platform_invoice_items where invoice_id=current_setting('test.monthly_addon_invoice')::uuid)),1,
  'repeated reconciliation does not duplicate the subscription add-on');
reset role;

-- Annual subscriptions receive ten monthly instalments (two months free).
update public.tenant_subscriptions set billing_interval='year'
where tenant_id=(select id from public.tenants where slug='addon-checkout-test');
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-customer-test","role":"authenticated","email":"addon-customer@example.test","email_verified":true}',true);
set local role authenticated;
select set_config('test.annual_addon_invoice',(
  public.create_xdigitex_addon_checkout(
    (select id from public.tenants where slug='addon-checkout-test'),
    (select ap.id from public.platform_addon_prices ap join public.platform_addons a on a.id=ap.addon_id where a.code='addon_checkout_test_recurring'),
    1
  )->>'invoice_id'
),true);
select is((select total_amount from public.platform_invoices where id=current_setting('test.annual_addon_invoice')::uuid),5000::numeric,
  'annual recurring add-on charges ten monthly instalments');
select public.tenant_submit_xdigitex_reference(
  (select id from public.tenants where slug='addon-checkout-test'),
  current_setting('test.annual_addon_invoice')::uuid,'XDG-ADDON-YEAR-001'
);
reset role;
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-founder-test","role":"authenticated","email":"addon-founder@example.test","email_verified":true}',true);
set local role authenticated;
select ok(public.platform_founder_reconcile_xdigitex_payment(
  current_setting('test.annual_addon_invoice')::uuid,'XDG-ADDON-YEAR-001',5000,'verified annual add-on'
),'annual add-on payment reconciles');
reset role;

-- One-time services are invoiced once and are not stored as recurring subscription items.
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-customer-test","role":"authenticated","email":"addon-customer@example.test","email_verified":true}',true);
set local role authenticated;
select set_config('test.one_time_addon_invoice',(
  public.create_xdigitex_addon_checkout(
    (select id from public.tenants where slug='addon-checkout-test'),
    (select ap.id from public.platform_addon_prices ap join public.platform_addons a on a.id=ap.addon_id where a.code='addon_checkout_test_one_time'),
    1
  )->>'invoice_id'
),true);
select is((select total_amount from public.platform_invoices where id=current_setting('test.one_time_addon_invoice')::uuid),3000::numeric,
  'one-time add-on invoice uses its published fixed price');
select public.tenant_submit_xdigitex_reference(
  (select id from public.tenants where slug='addon-checkout-test'),
  current_setting('test.one_time_addon_invoice')::uuid,'XDG-ADDON-ONCE-001'
);
reset role;
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"addon-founder-test","role":"authenticated","email":"addon-founder@example.test","email_verified":true}',true);
set local role authenticated;
select ok(public.platform_founder_reconcile_xdigitex_payment(
  current_setting('test.one_time_addon_invoice')::uuid,'XDG-ADDON-ONCE-001',3000,'verified one-time add-on'
),'one-time add-on payment reconciles');
select is((select count(*)::integer from public.tenant_subscription_items where source_invoice_item_id in (select id from public.platform_invoice_items where invoice_id=current_setting('test.one_time_addon_invoice')::uuid)),0,
  'one-time service does not become a recurring subscription item');

select * from finish();
rollback;
