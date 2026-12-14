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
     and recipient_user_id=private.current_app_user_id()
     and category='repairs'
     and title='New repair ticket received'),
  'new repair intake creates a notification for the authorized business member'
);
select ok(
  not has_table_privilege('authenticated','public.business_notifications','UPDATE')
  and has_column_privilege('authenticated','public.business_notifications','read_at','UPDATE'),
  'members can update only notification read/archive state, not notification content'
);
select is(
  public.business_mark_all_notifications_read(current_setting('test.tenant_id')::uuid),
  1,
  'business member can mark own workspace notifications read'
);
select is(
  (select count(*)::integer from public.business_notifications
   where tenant_id=current_setting('test.tenant_id')::uuid
     and recipient_user_id=private.current_app_user_id()
     and read_at is null),
  0,
  'mark all read persists the recipient read state'
);

reset role;
select * from finish();
rollback;
