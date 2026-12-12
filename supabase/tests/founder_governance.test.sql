begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"founder-governance-owner","role":"authenticated","email":"owner@governance.test","email_verified":true}',true);
set local role authenticated;
select public.provision_firebase_identity('Governance Test Owner');
reset role;
insert into private.platform_operators(app_user_id,operator_role)
select app_user_id,'owner' from private.firebase_identity_map where firebase_uid='founder-governance-owner';

select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"founder-governance-admin","role":"authenticated","email":"admin@governance.test","email_verified":true}',true);
set local role authenticated;
select public.provision_firebase_identity('Governance Test Admin');
reset role;

select set_config('request.jwt.claims','{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"founder-governance-owner","role":"authenticated","email":"owner@governance.test","email_verified":true}',true);
set local role authenticated;
select is((select count(*)::integer from public.platform_founder_operator_roster()),1,'owner sees the existing platform owner roster');
select ok(public.platform_founder_set_operator('founder-governance-admin','support'),'owner can appoint an existing Firebase user as support admin');
select is((select operator_role from public.platform_founder_operator_roster() where firebase_uid='founder-governance-admin'),'support','support role is stored against the internal UUID');
select ok(public.platform_founder_set_operator('founder-governance-admin','billing'),'owner can update an administrator role');
select is((select count(*)::integer from public.platform_founder_audit_events(20,null) where action_key='platform_operator.role_set'),2,'each operator role change creates an audit event');
select throws_ok($$select public.platform_founder_set_operator('founder-governance-admin','owner')$$,'22023','Only support or billing operator roles may be assigned here','workflow cannot appoint another owner');
select throws_ok($$select public.platform_founder_revoke_operator('founder-governance-owner')$$,'42501','You cannot revoke your own owner access','owner cannot revoke their own access');
select ok(public.platform_founder_revoke_operator('founder-governance-admin'),'owner can revoke another administrator');
reset role;

select is((select count(*)::integer from private.platform_operators po join private.firebase_identity_map m on m.app_user_id=po.app_user_id where m.firebase_uid='founder-governance-admin'),0,'revoked administrator no longer has platform privileges');
select is((select count(*)::integer from pg_policies where schemaname='public' and tablename in ('tenant_subscriptions','tenant_subscription_items','platform_invoices','platform_invoice_items','platform_payment_attempts','platform_payments','tenant_usage_events') and coalesce(qual,'') ilike '%owner%'),7,'platform billing and usage records are restricted to founder or tenant owners');
select is((select count(*)::integer from pg_policies where schemaname='public' and tablename='platform_notifications' and coalesce(qual,'') ilike '%owner%' and coalesce(qual,'') ilike '%support%' and coalesce(qual,'') ilike '%billing%'),1,'notification rows are scoped to owner, support or billing categories at the database layer');
select ok(pg_get_functiondef('public.platform_mark_notification_read(uuid)'::regprocedure) ilike '%category%', 'single notification read RPC enforces role category scope');
select ok(pg_get_functiondef('public.platform_mark_all_notifications_read()'::regprocedure) ilike '%category%', 'mark-all notification RPC enforces role category scope');
select * from finish();
rollback;
