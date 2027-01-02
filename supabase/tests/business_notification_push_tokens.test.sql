begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"push-token-owner","role":"authenticated","email":"push-owner@test.example","email_verified":true}',
  true
);
set local role authenticated;
select public.provision_firebase_identity('Push Token Owner');
select set_config('test.push_owner_id', private.current_app_user_id()::text, true);

insert into public.business_notification_push_tokens(user_id,fcm_token)
values(current_setting('test.push_owner_id')::uuid,repeat('A',160));

select is(
  (select count(*)::integer from public.business_notification_push_tokens
   where user_id=current_setting('test.push_owner_id')::uuid),
  1,
  'a user can register their own push device'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"push-token-other-user","role":"authenticated","email":"push-other@test.example","email_verified":true}',
  true
);
set local role authenticated;
select public.provision_firebase_identity('Other Push User');
select set_config('test.push_other_id', private.current_app_user_id()::text, true);

select is(
  (select count(*)::integer from public.business_notification_push_tokens),
  0,
  'another user cannot read a registered push token'
);

select throws_ok(
  format(
    'insert into public.business_notification_push_tokens(user_id,fcm_token) values (%L::uuid,%L)',
    current_setting('test.push_owner_id'), repeat('B',160)
  ),
  '42501',
  null,
  'a user cannot register a push token for another user'
);

delete from public.business_notification_push_tokens
where user_id=current_setting('test.push_owner_id')::uuid;

reset role;
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"push-token-owner","role":"authenticated","email":"push-owner@test.example","email_verified":true}',
  true
);
set local role authenticated;

select is(
  (select count(*)::integer from public.business_notification_push_tokens
   where user_id=current_setting('test.push_owner_id')::uuid),
  1,
  'another user cannot delete a registered push token'
);

reset role;
select * from finish();
rollback;
