begin;
create extension if not exists pgtap with schema extensions;
select plan(5);
select has_function('public','finalize_xdigitex_platform_invoice',array['text','text','numeric','text'],
  'server-side Xdigitex platform invoice finalizer exists');
select ok(not has_function_privilege('anon',
  'public.finalize_xdigitex_platform_invoice(text,text,numeric,text)','execute'),
  'anonymous users cannot finalize platform invoices');
select ok(not has_function_privilege('authenticated',
  'public.finalize_xdigitex_platform_invoice(text,text,numeric,text)','execute'),
  'authenticated users cannot bypass provider verification');
select ok(has_function_privilege('service_role',
  'public.finalize_xdigitex_platform_invoice(text,text,numeric,text)','execute'),
  'only the trusted service role can finalize provider-verified invoices');
select ok(exists(select 1 from pg_indexes where schemaname='public'
  and indexname='platform_payment_attempts_provider_provider_reference_key'),
  'provider reference lookup is unique');
select * from finish();
rollback;
