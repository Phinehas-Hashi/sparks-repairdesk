begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"business-notifications-owner","role":"authenticated","email":"business-notifications@test.example","email_verified":true}',
  true
);
set local role authenticated;
select public.provision_firebase_identity('Business Notifications Test Owner');
select set_config('test.user_id', private.current_app_user_id()::text, true);
select set_config('test.tenant_id', public.create_repairdesk_tenant(
  'Business Notifications Test Shop','business-notifications-test','Main Branch'
)::text, true);
select set_config(
  'test.branch_id',
  (select id::text from public.branches where tenant_id=current_setting('test.tenant_id')::uuid and is_main),
  true
);

select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"business-notifications-branch-member","role":"authenticated","email":"branch-member@test.example","email_verified":true}',
  true
);
set local role authenticated;
select public.provision_firebase_identity('Branch Notification Member');
select set_config('test.branch_member_id', private.current_app_user_id()::text, true);
reset role;

select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"business-notifications-unassigned-member","role":"authenticated","email":"unassigned-member@test.example","email_verified":true}',
  true
);
set local role authenticated;
select public.provision_firebase_identity('Unassigned Notification Member');
select set_config('test.unassigned_member_id', private.current_app_user_id()::text, true);
reset role;

-- Restore the tenant owner's identity for module-boundary checks in triggers.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"business-notifications-owner","role":"authenticated","email":"business-notifications@test.example","email_verified":true}',
  true
);

insert into public.customers(tenant_id,full_name,phone)
values(current_setting('test.tenant_id')::uuid,'Notification Test Customer','+254700000991');

select public.create_repair_ticket(
  current_setting('test.tenant_id')::uuid,
  current_setting('test.branch_id')::uuid,
  'Notification Test Customer',
  '+254700000991',
  'Phone',
  'Test Brand',
  'Test Model',
  null,
  'Notification trigger test fault',
  null,
  null
);

select ok(
  (select count(*) = 1 from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.user_id')::uuid
     and category='repairs'
     and title='New repair ticket received'),
  'new repair intake creates a notification for the authorized business member'
);
reset role;
set local role service_role;

-- Active team joins notify owners; only branch-assigned members receive
-- branch-scoped operational notifications.
insert into public.tenant_members(tenant_id,user_id,role,status,joined_at)
values
  (current_setting('test.tenant_id')::uuid,current_setting('test.branch_member_id')::uuid,'technician','active',now()),
  (current_setting('test.tenant_id')::uuid,current_setting('test.unassigned_member_id')::uuid,'technician','active',now());
insert into public.branch_memberships(tenant_id,branch_id,user_id)
values (
  current_setting('test.tenant_id')::uuid,
  current_setting('test.branch_id')::uuid,
  current_setting('test.branch_member_id')::uuid
);

-- Low-stock threshold crossing on branch stock insert.
insert into public.inventory_products(
  id,tenant_id,sku,name,unit,reorder_level,created_by
) values (
  '70000000-0000-4000-8000-000000000001',
  current_setting('test.tenant_id')::uuid,
  'NOTIFY-LOW-001','Low Stock Notification Product','piece',5,
  current_setting('test.user_id')::uuid
);
insert into public.branch_stock(tenant_id,branch_id,product_id,quantity)
values (
  current_setting('test.tenant_id')::uuid,
  current_setting('test.branch_id')::uuid,
  '70000000-0000-4000-8000-000000000001',
  3
);

-- Subscription status transition generates an owner/admin billing notification.
insert into public.platform_plans(id,code,name,description,is_active)
values (
  '80000000-0000-4000-8000-000000000001',
  'NOTIFY-TEST-PLAN','Notification Test Plan','Test-only plan',true
);
insert into public.platform_plan_versions(
  id,plan_id,version,currency,monthly_price,annual_price,entitlements,effective_from,is_published
) values (
  '80000000-0000-4000-8000-000000000002',
  '80000000-0000-4000-8000-000000000001',
  1,'KES',100,1000,'{}'::jsonb,now(),true
);
insert into public.tenant_subscriptions(
  id,tenant_id,plan_version_id,status,billing_interval,currency,
  current_period_start,current_period_end
) values (
  '80000000-0000-4000-8000-000000000003',
  current_setting('test.tenant_id')::uuid,
  '80000000-0000-4000-8000-000000000002',
  'trialing','month','KES',now(),now()+interval '30 days'
);
update public.tenant_subscriptions
set status='active'
where id='80000000-0000-4000-8000-000000000003';

insert into public.platform_invoices(tenant_id,invoice_number,currency,total_amount,amount_paid,status,issued_at,due_at)
values(current_setting('test.tenant_id')::uuid,'TEST-NOTIFY-INVOICE','KES',1500,0,'issued',now(),now()+interval '7 days');
update public.platform_invoices set status='paid'
where invoice_number='TEST-NOTIFY-INVOICE';

insert into public.sales(
  tenant_id,branch_id,receipt_number,subtotal,total_amount,amount_paid,payment_status,sold_by
) values (
  current_setting('test.tenant_id')::uuid,current_setting('test.branch_id')::uuid,
  'TEST-NOTIFY-RECEIPT',250,250,250,'paid',current_setting('test.user_id')::uuid
);

insert into public.platform_support_cases(
  tenant_id,opened_by_app_user_id,subject,description,category,priority,status
) values (
  current_setting('test.tenant_id')::uuid,current_setting('test.user_id')::uuid,
  'Notification support test','Testing support status notification','technical','normal','open'
);
update public.platform_support_cases set status='resolved'
where subject='Notification support test';

-- Verify branch-scoped fan-out directly as service_role, including a member
-- who is not assigned to the event branch.
select is(
  (select count(*)::integer from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.branch_member_id')::uuid
     and category='sales' and title='Sale recorded'),
  1,
  'branch member receives branch-scoped sales notification'
);
select is(
  (select count(*)::integer from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.unassigned_member_id')::uuid
     and category='sales' and title='Sale recorded'),
  0,
  'member without branch assignment does not receive branch-scoped sales notification'
);
select is(
  (select count(*)::integer from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.branch_member_id')::uuid
     and category='inventory' and title='Stock reached reorder level'),
  1,
  'branch member receives low-stock threshold notification'
);
select is(
  (select count(*)::integer from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.unassigned_member_id')::uuid
     and category='inventory' and title='Stock reached reorder level'),
  0,
  'member without branch assignment does not receive branch-scoped inventory notification'
);

reset role;
set local role authenticated;
select ok(
  (select count(*) = 1 from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.user_id')::uuid
     and category='billing' and title='Subscription invoice updated'),
  'paid invoice status creates a billing notification for business owners'
);
select ok(
  (select count(*) = 1 from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.user_id')::uuid
     and category='sales' and title='Sale recorded'),
  'sale creation creates a sales notification for business members'
);
select ok(
  (select count(*) = 1 from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.user_id')::uuid
     and category='inventory' and title='Stock reached reorder level'),
  'low-stock threshold crossing creates an inventory notification'
);
select ok(
  (select count(*) = 1 from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.user_id')::uuid
     and category='billing' and title='Subscription status changed'),
  'subscription status transition creates a billing notification'
);
select is(
  (select count(*)::integer from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.user_id')::uuid
     and category='team' and title='A team member joined your workspace'),
  2,
  'team member joins notify business owners'
);
select ok(
  (select count(*) = 1 from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.user_id')::uuid
     and category='support' and title='Support request updated'),
  'support case resolution creates a support notification for business owners'
);
select ok(
  not has_table_privilege('authenticated','public.business_notifications','UPDATE')
  and has_column_privilege('authenticated','public.business_notifications','read_at','UPDATE'),
  'members can update only notification read/archive state, not notification content'
);
select is(
  public.business_mark_all_notifications_read(current_setting('test.tenant_id')::uuid),
  8,
  'business member can mark own workspace notifications read'
);
select is(
  (select count(*)::integer from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=current_setting('test.user_id')::uuid
     and read_at is null),
  0,
  'mark all read persists the recipient read state'
);

reset role;
select * from finish();
rollback;
