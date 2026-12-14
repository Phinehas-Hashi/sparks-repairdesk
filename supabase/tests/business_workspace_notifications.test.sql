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
  4,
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
