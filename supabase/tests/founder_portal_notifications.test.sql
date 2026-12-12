begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"founder-portal-test-owner","role":"authenticated","email":"founder@test.example","email_verified":true}',true);
set local role authenticated;
select public.provision_firebase_identity('Founder Portal Test Owner');
reset role;
insert into private.platform_operators(app_user_id,operator_role)
select app_user_id,'owner' from private.firebase_identity_map where firebase_uid='founder-portal-test-owner';

insert into public.tenants(name,slug,created_by)
select 'Founder Notification Test Shop','founder-notification-test',app_user_id
from private.firebase_identity_map where firebase_uid='founder-portal-test-owner';

set local role authenticated;
select ok(not has_table_privilege('authenticated','public.platform_notifications','UPDATE'),'authenticated operators cannot directly update notification records');
select is(public.current_platform_operator_role(),'owner','founder identity resolves to owner role');
select is((public.platform_founder_overview()->>'businesses_total')::integer,1,'founder overview returns tenant totals');
select is((select count(*)::integer from public.platform_founder_businesses(20,null)),1,'founder can list tenant workspaces');
select is((select count(*)::integer from public.platform_notifications where archived_at is null),1,'new tenant trigger creates founder notification');
select is((select count(*)::integer from public.platform_notifications where read_at is null),1,'new tenant notification starts unread');
select ok(public.platform_mark_all_notifications_read()=1,'founder can mark own notifications read');
select is((select count(*)::integer from public.platform_notifications where read_at is null),0,'read state is persisted');

reset role;
select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"founder-portal-test-outsider","role":"authenticated","email":"outsider@test.example","email_verified":true}',true);
set local role authenticated;
select throws_ok($$select public.platform_founder_overview()$$,'42501','Founder access required','ordinary user cannot access founder metrics');
reset role;
select * from finish();
rollback;