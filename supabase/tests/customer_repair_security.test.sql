-- Milestones 09-10: customer-facing and financial security boundaries.
begin;
create extension if not exists pgtap with schema extensions;
select plan(37);

-- Tenant-owned customer and repair data must be protected at the table boundary.
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.customers'::regclass),'customers enforce RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.repair_tickets'::regclass),'repair tickets enforce RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.repair_ticket_events'::regclass),'repair ticket events enforce RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.repair_payments'::regclass),'repair payment ledger enforces RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.repair_payment_intents'::regclass),'repair payment intents enforce RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.repair_warranty_claims'::regclass),'warranty claims enforce RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='private.repair_tracking_tokens'::regclass),'private tracking tokens enforce RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='private.repair_tracking_lookup_attempts'::regclass),'private tracking attempts enforce RLS');

-- Anonymous access must never expose tenant, payment, warranty or tracking records.
select ok(not exists (select 1 from pg_policies where schemaname='public' and tablename='customers' and cmd in ('SELECT','ALL') and (roles @> array['anon'::name] or roles @> array['public'::name])),'anon has no customer-row policy');
select ok(not exists (select 1 from pg_policies where schemaname='public' and tablename='repair_tickets' and cmd in ('SELECT','ALL') and (roles @> array['anon'::name] or roles @> array['public'::name])),'anon has no repair-ticket row policy');
select ok(not exists (select 1 from pg_policies where schemaname='public' and tablename='repair_ticket_events' and cmd in ('SELECT','ALL') and (roles @> array['anon'::name] or roles @> array['public'::name])),'anon has no repair-history row policy');
select ok(not exists (select 1 from pg_policies where schemaname='public' and tablename='repair_payments' and cmd in ('SELECT','ALL') and (roles @> array['anon'::name] or roles @> array['public'::name])),'anon has no repair-payment row policy');
select ok(not exists (select 1 from pg_policies where schemaname='public' and tablename='repair_payment_intents' and cmd in ('SELECT','ALL') and (roles @> array['anon'::name] or roles @> array['public'::name])),'anon has no payment-intent row policy');
select ok(not exists (select 1 from pg_policies where schemaname='public' and tablename='repair_warranty_claims' and cmd in ('SELECT','ALL') and (roles @> array['anon'::name] or roles @> array['public'::name])),'anon has no warranty-claim row policy');
select ok(not has_table_privilege('anon','private.repair_tracking_tokens','SELECT'),'anon cannot read private tracking tokens');
select ok(not has_table_privilege('anon','private.repair_tracking_lookup_attempts','SELECT'),'anon cannot read tracking attempt fingerprints');

-- Financial writes go through guarded RPCs, not direct PostgREST table mutations.
select ok(not has_table_privilege('authenticated','public.repair_payments','INSERT'),'authenticated users cannot directly insert ledger payments');
select ok(not has_table_privilege('authenticated','public.repair_payments','UPDATE'),'authenticated users cannot rewrite ledger payments');
select ok(not has_table_privilege('authenticated','public.repair_payments','DELETE'),'authenticated users cannot delete ledger payments');
select ok(not has_table_privilege('authenticated','public.repair_payment_intents','INSERT'),'authenticated users cannot forge payment intents');
select ok(not has_table_privilege('authenticated','public.repair_payment_intents','UPDATE'),'authenticated users cannot alter provider payment status');
select ok(not has_table_privilege('authenticated','public.repair_payment_intents','DELETE'),'authenticated users cannot delete payment intents');
select ok(not has_table_privilege('authenticated','public.repair_warranty_claims','INSERT'),'warranty claims are created through guarded RPCs');
select ok(not has_table_privilege('authenticated','public.repair_warranty_claims','UPDATE'),'warranty decisions use guarded RPCs');
select ok(not has_table_privilege('authenticated','public.repair_warranty_claims','DELETE'),'warranty history cannot be directly deleted');

-- Provider settlement is service-role-only; normal staff can record only permitted methods.
select ok(has_function_privilege('service_role','public.finalize_xdigitex_repair_payment(text,text,numeric,text)','EXECUTE'),'provider finalizer is available to server role');
select ok(not has_function_privilege('authenticated','public.finalize_xdigitex_repair_payment(text,text,numeric,text)','EXECUTE'),'browser-authenticated users cannot finalize provider payments');
select ok(not has_function_privilege('anon','public.finalize_xdigitex_repair_payment(text,text,numeric,text)','EXECUTE'),'anonymous users cannot finalize provider payments');
select ok(has_function_privilege('authenticated','public.record_repair_payment(uuid,uuid,numeric,text,text,text)','EXECUTE'),'staff use guarded repair payment RPC');
select ok(not has_function_privilege('anon','public.record_repair_payment(uuid,uuid,numeric,text,text,text)','EXECUTE'),'anonymous users cannot record repair payments');

-- Public tracking is a server-mediated, two-factor lookup; issue/revoke stays staff-only.
select ok(has_function_privilege('authenticated','public.issue_repair_tracking_token(uuid,uuid,text,text,boolean)','EXECUTE'),'authenticated staff can request guarded tracking issuance');
select ok(not has_function_privilege('anon','public.issue_repair_tracking_token(uuid,uuid,text,text,boolean)','EXECUTE'),'anonymous users cannot issue tracking credentials');
select ok(has_function_privilege('service_role','public.lookup_repair_tracking_token(text,text,text)','EXECUTE'),'server role can perform privacy-safe tracking lookup');
select ok(not has_function_privilege('authenticated','public.lookup_repair_tracking_token(text,text,text)','EXECUTE'),'browser users cannot call tracking lookup RPC');
select ok(not has_function_privilege('anon','public.lookup_repair_tracking_token(text,text,text)','EXECUTE'),'anonymous users cannot call tracking lookup RPC');
select ok(has_function_privilege('authenticated','public.revoke_repair_tracking_token(uuid,uuid)','EXECUTE'),'staff can request guarded tracking revocation');
select ok(not has_function_privilege('anon','public.revoke_repair_tracking_token(uuid,uuid)','EXECUTE'),'anonymous users cannot revoke tracking credentials');

select * from finish();
rollback;
