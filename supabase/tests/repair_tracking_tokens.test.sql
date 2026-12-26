begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

-- Provision a Firebase-backed owner identity for this disposable test transaction.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-owner-001","role":"authenticated","email":"tracking-owner@example.test","email_verified":true}',
  true
);
set local role authenticated;
select ok(public.provision_firebase_identity('Tracking Test Owner') is not null,
  'tracking test owner identity is provisioned');
reset role;

-- Provision a separate tenant owner so cross-tenant isolation is tested against
-- a real repair-enabled tenant rather than an unentitled fixture.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-owner-002","role":"authenticated","email":"tracking-owner-002@example.test","email_verified":true}',
  true
);
set local role authenticated;
select ok(public.provision_firebase_identity('Other Tracking Owner') is not null,
  'second tenant owner identity is provisioned');
select set_config(
  'test.other_tenant_id',
  public.create_repairdesk_workspace(
    'Other Tracking Shop',
    'other-tracking-shop',
    'Other Main Branch',
    'repair_shop',
    array['repairs']::text[]
  )::text,
  true
);
select ok(
  current_setting('test.other_tenant_id') <> '',
  'second repair-enabled tenant is created'
);
reset role;

-- A second receptionist is assigned to a different branch in the same tenant.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-receptionist-001","role":"authenticated","email":"tracking-receptionist@example.test","email_verified":true}',
  true
);
set local role authenticated;
select ok(public.provision_firebase_identity('Tracking Test Receptionist') is not null,
  'tracking test receptionist identity is provisioned');
reset role;

insert into public.tenants(id, name, slug, created_by)
select '10000000-0000-4000-8000-000000000001',
       'Tracking Test Shop', 'tracking-test-shop', app_user_id
from private.firebase_identity_map
where firebase_uid = 'tracking-owner-001';

insert into public.tenant_members(tenant_id, user_id, role, status, joined_at)
select '10000000-0000-4000-8000-000000000001', app_user_id, 'owner', 'active', now()
from private.firebase_identity_map
where firebase_uid = 'tracking-owner-001';

insert into public.tenant_members(tenant_id, user_id, role, status, joined_at)
select '10000000-0000-4000-8000-000000000001', app_user_id, 'receptionist', 'active', now()
from private.firebase_identity_map
where firebase_uid = 'tracking-receptionist-001';

insert into public.branches(id, tenant_id, name, code, is_main)
values (
  '20000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  'Tracking Test Branch', 'MAIN', true
);

insert into public.branches(id, tenant_id, name, code, is_main)
values (
  '20000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000001',
  'Tracking Other Branch', 'OTHER', false
);

insert into public.branch_memberships(tenant_id, branch_id, user_id)
select '10000000-0000-4000-8000-000000000001',
       '20000000-0000-4000-8000-000000000002', app_user_id
from private.firebase_identity_map
where firebase_uid = 'tracking-receptionist-001';

insert into public.branch_memberships(tenant_id, branch_id, user_id)
select '10000000-0000-4000-8000-000000000001',
       '20000000-0000-4000-8000-000000000001', app_user_id
from private.firebase_identity_map
where firebase_uid = 'tracking-owner-001';

insert into public.customers(id, tenant_id, full_name, phone)
values (
  '30000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  'Tracking Test Customer', '+254700000001'
);

insert into public.repair_tickets(
  id, tenant_id, branch_id, customer_id, ticket_number,
  device_type, reported_fault, received_by
)
select
  '40000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  'SR-TEST-001', 'Phone', 'Test fault', app_user_id
from private.firebase_identity_map
where firebase_uid = 'tracking-owner-001';

-- Add a ticket to the second repair-enabled tenant. Its owner is distinct
-- from the first tenant's owner and receptionist. Restore that owner's JWT
-- context so the module-boundary trigger evaluates the correct tenant member.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-owner-002","role":"authenticated","email":"tracking-owner-002@example.test","email_verified":true}',
  true
);
insert into public.customers(id, tenant_id, full_name, phone)
select
  '30000000-0000-4000-8000-000000000002',
  t.id,
  'Other Tenant Customer',
  '+254700000002'
from public.tenants t
where t.slug = 'other-tracking-shop';

insert into public.repair_tickets(
  id, tenant_id, branch_id, customer_id, ticket_number,
  device_type, reported_fault, received_by
)
select
  '40000000-0000-4000-8000-000000000002',
  t.id,
  b.id,
  '30000000-0000-4000-8000-000000000002',
  'SR-TEST-002',
  'Phone',
  'Other tenant test fault',
  u.app_user_id
from public.tenants t
join public.branches b on b.tenant_id = t.id
join private.firebase_identity_map u on u.firebase_uid = 'tracking-owner-002'
where t.slug = 'other-tracking-shop'
limit 1;

select ok(
  not has_function_privilege('anon', 'public.issue_repair_tracking_token(uuid,uuid,text,text,boolean)', 'EXECUTE'),
  'anonymous users cannot issue tracking tokens'
);
select ok(
  not has_function_privilege('anon', 'public.lookup_repair_tracking_token(text,text,text)', 'EXECUTE'),
  'anonymous users cannot execute the lookup function'
);
select ok(
  not has_function_privilege('authenticated', 'public.lookup_repair_tracking_token(text,text,text)', 'EXECUTE'),
  'authenticated browser users cannot execute the lookup function'
);
select ok(
  has_function_privilege('service_role', 'public.lookup_repair_tracking_token(text,text,text)', 'EXECUTE'),
  'only the server service role can execute the lookup function'
);
select ok(
  not has_table_privilege('anon', 'private.repair_tracking_tokens', 'SELECT')
  and not has_table_privilege('anon', 'private.repair_tracking_lookup_attempts', 'SELECT'),
  'anonymous users cannot read private tracking tables'
);

-- The owner issues a token; the RPC records the consent attestation.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-owner-001","role":"authenticated","email":"tracking-owner@example.test","email_verified":true}',
  true
);
set local role authenticated;

select is(
  (select count(*)::int from public.issue_repair_tracking_token(
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    encode(digest('tracking-token-a', 'sha256'), 'hex'),
    encode(hmac('111111', 'tracking-token-a', 'sha256'), 'hex'),
    true
  )),
  1,
  'authorized owner can issue a consent-confirmed token'
);

select throws_ok(
  $$select * from public.issue_repair_tracking_token(
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    repeat('b', 64),
    repeat('2', 64),
    false
  )$$,
  '22023',
  'Invalid tracking token request',
  'token issuance rejects missing customer consent'
);

reset role;
set local role postgres;
select is(
  (select count(*)::int from private.repair_tracking_token_events
   where tenant_id = '10000000-0000-4000-8000-000000000001'
     and ticket_id = '40000000-0000-4000-8000-000000000001'
     and event_type = 'issued'),
  1,
  'token issuance creates a private audit event'
);
reset role;
set local role authenticated;

select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-receptionist-001","role":"authenticated","email":"tracking-receptionist@example.test","email_verified":true}',
  true
);
set local role authenticated;

select throws_ok(
  $q$select * from public.issue_repair_tracking_token(
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    repeat('c', 64),
    repeat('3', 64),
    true
  )$q$,
  '42501',
  'Tracking token issuance is not permitted for this ticket',
  'staff assigned to another branch cannot issue a token for this branch ticket'
);
select throws_ok(
  $q$select * from public.issue_repair_tracking_token(
    current_setting('test.other_tenant_id')::uuid,
    '40000000-0000-4000-8000-000000000002',
    repeat('c', 64),
    repeat('3', 64),
    true
  )$q$,
  '42501',
  'Tracking token issuance is not permitted for this ticket',
  'tenant staff cannot issue a token for another tenant ticket'
);
reset role;

-- Public lookup is executable only through the server role.
set local role service_role;
select set_config(
  'test.tracking_valid',
  (select 'valid:' || ticket_number || ':' || public_status
   from public.lookup_repair_tracking_token(encode(digest('tracking-token-a', 'sha256'), 'hex'), encode(hmac('111111', 'tracking-token-a', 'sha256'), 'hex'), encode(hmac('111111', 'tracking-token-a', 'sha256'), 'hex'))),
  true
);
select set_config(
  'test.tracking_unknown',
  (select count(*)::text
   from public.lookup_repair_tracking_token(repeat('f', 64), repeat('2', 64), repeat('2', 64))),
  true
);
reset role;

select is(current_setting('test.tracking_valid'), 'valid:SR-TEST-001:received',
  'valid token returns only ticket reference and broad public status');

select set_config(
  'test.tracking_wrong_pin',
  (select count(*)::text
   from public.lookup_repair_tracking_token(encode(digest('tracking-token-a', 'sha256'), 'hex'), encode(digest('tracking-token-9', 'sha256'), 'hex'), encode(hmac('000000', 'tracking-token-a', 'sha256'), 'hex'))),
  true
);
select is(current_setting('test.tracking_wrong_pin'), '0',
  'a valid link with an incorrect customer PIN reveals no ticket record');
select is(current_setting('test.tracking_unknown'), '0',
  'unknown token returns no public ticket record');

-- Re-issue with a new hash. The first token must stop working immediately.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-owner-001","role":"authenticated","email":"tracking-owner@example.test","email_verified":true}',
  true
);
set local role authenticated;
select is(
  (select count(*)::int from public.issue_repair_tracking_token(
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    encode(digest('tracking-token-d', 'sha256'), 'hex'),
    encode(hmac('444444', 'tracking-token-d', 'sha256'), 'hex'),
    true
  )),
  1,
  'authorized re-issue succeeds'
);
reset role;

set local role service_role;
select set_config(
  'test.tracking_revoked',
  (select count(*)::text
   from public.lookup_repair_tracking_token(encode(digest('tracking-token-a', 'sha256'), 'hex'), repeat('3', 64), encode(hmac('111111', 'tracking-token-a', 'sha256'), 'hex'))),
  true
);
select set_config(
  'test.tracking_reissued',
  (select 'valid:' || ticket_number
   from public.lookup_repair_tracking_token(encode(digest('tracking-token-d', 'sha256'), 'hex'), encode(hmac('444444', 'tracking-token-d', 'sha256'), 'hex'), encode(hmac('444444', 'tracking-token-d', 'sha256'), 'hex'))),
  true
);
reset role;

select is(current_setting('test.tracking_revoked'), '0',
  're-issuing a token invalidates the previous token');
select is(current_setting('test.tracking_reissued'), 'valid:SR-TEST-001',
  'replacement token returns the bound ticket');

-- Expired token responses are also empty, matching unknown and revoked tokens.
update private.repair_tracking_tokens
set issued_at = now() - interval '2 hours',
    expires_at = now() - interval '1 minute'
where token_hash = encode(digest('tracking-token-d', 'sha256'), 'hex');

set local role service_role;
select set_config(
  'test.tracking_expired',
  (select count(*)::text
   from public.lookup_repair_tracking_token(encode(digest('tracking-token-d', 'sha256'), 'hex'), repeat('5', 64), encode(hmac('444444', 'tracking-token-d', 'sha256'), 'hex'))),
  true
);

-- Forty attempts are accepted in the window; the next attempt is throttled.
do $$
begin
  for i in 1..40 loop
    perform 1
    from public.lookup_repair_tracking_token(
      repeat(lpad(to_hex(i), 2, '0'), 32),
      repeat('6', 64),
      repeat('6', 64)
    );
  end loop;
end;
$$;

select set_config(
  'test.tracking_limited',
  (select result
   from public.lookup_repair_tracking_token(repeat('e', 64), repeat('6', 64), repeat('6', 64))),
  true
);
reset role;

select is(current_setting('test.tracking_expired'), '0',
  'expired token returns no public ticket record');
select is(current_setting('test.tracking_limited'), 'rate_limited',
  'lookup attempts are throttled after the per-IP limit');

-- A single bearer token is also rate-limited across distinct client fingerprints.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-owner-001","role":"authenticated","email":"tracking-owner@example.test","email_verified":true}',
  true
);
set local role authenticated;
select is(
  (select count(*)::int from public.issue_repair_tracking_token(
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    encode(digest('tracking-token-7', 'sha256'), 'hex'),
    encode(digest('tracking-token-7', 'sha256'), 'hex'),
    true
  )),
  1,
  'owner issues a token for per-token throttle testing'
);
reset role;
set local role service_role;
do $q$
begin
  for i in 1..15 loop
    perform 1
    from public.lookup_repair_tracking_token(
      encode(digest('tracking-token-7', 'sha256'), 'hex'),
      encode(digest('tracking-client-' || i::text, 'sha256'), 'hex'),
      encode(digest('tracking-token-7', 'sha256'), 'hex')
    );
  end loop;
end;
$q$;
select set_config(
  'test.tracking_token_limited',
  (select result
   from public.lookup_repair_tracking_token(
     encode(digest('tracking-token-7', 'sha256'), 'hex'),
     encode(digest('tracking-client-16', 'sha256'), 'hex'),
     encode(digest('tracking-token-7', 'sha256'), 'hex')
   )),
  true
);
reset role;
select is(current_setting('test.tracking_token_limited'), 'rate_limited',
  'lookup attempts are throttled per token across different client fingerprints');

-- Issue a fresh token and revoke it through the staff-only RPC.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-owner-001","role":"authenticated","email":"tracking-owner@example.test","email_verified":true}',
  true
);
set local role authenticated;
select is(
  (select count(*)::int from public.issue_repair_tracking_token(
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    encode(digest('tracking-token-9', 'sha256'), 'hex'),
    encode(digest('tracking-token-9', 'sha256'), 'hex'),
    true
  )),
  1,
  'owner can issue a replacement token before revocation'
);
select is(
  public.revoke_repair_tracking_token(
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001'
  ),
  true,
  'authorized owner can revoke the active tracking token'
);
reset role;

set local role service_role;
select set_config(
  'test.tracking_manually_revoked',
  (select count(*)::text
   from public.lookup_repair_tracking_token(encode(digest('tracking-token-9', 'sha256'), 'hex'), encode(digest('tracking-token-7', 'sha256'), 'hex'), encode(digest('tracking-token-9', 'sha256'), 'hex'))),
  true
);
reset role;
select is(current_setting('test.tracking_manually_revoked'), '0',
  'manually revoked token returns no public ticket record');

-- Closed repair outcomes must not be presented as completed collections.
-- The earlier token was deliberately revoked; issue a fresh token for this assertion.
set local role authenticated;
select is(
  (select count(*)::int from public.issue_repair_tracking_token(
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    encode(digest('tracking-token-8', 'sha256'), 'hex'),
    encode(digest('tracking-token-8', 'sha256'), 'hex'),
    true
  )),
  1,
  'owner can issue a fresh token for terminal-status lookup'
);
reset role;
update public.repair_tickets set status = 'cancelled'
where id = '40000000-0000-4000-8000-000000000001';
set local role service_role;
select set_config(
  'test.tracking_closed',
  (select public_status
   from public.lookup_repair_tracking_token(encode(digest('tracking-token-8', 'sha256'), 'hex'), encode(digest('tracking-token-8', 'sha256'), 'hex'), encode(digest('tracking-token-8', 'sha256'), 'hex'))),
  true
);
reset role;
select is(current_setting('test.tracking_closed'), 'closed',
  'cancelled repairs are shown as closed, not completed');

-- Seed a previously consumed part and prove the reversal is atomic, auditable,
-- and cannot be applied twice.
insert into public.inventory_products(id,tenant_id,sku,name,unit,cost_price,created_by)
select '50000000-0000-4000-8000-000000000001',
       '10000000-0000-4000-8000-000000000001',
       'TEST-PART-001','Test replacement screen','piece',1200,app_user_id
from private.firebase_identity_map where firebase_uid='tracking-owner-001';

insert into public.branch_stock(tenant_id,branch_id,product_id,quantity)
values ('10000000-0000-4000-8000-000000000001',
        '20000000-0000-4000-8000-000000000001',
        '50000000-0000-4000-8000-000000000001',3);

insert into public.stock_movements(
  id,tenant_id,branch_id,product_id,movement_type,quantity_delta,unit_cost,
  repair_ticket_id,notes,performed_by
)
select '60000000-0000-4000-8000-000000000001',
       '10000000-0000-4000-8000-000000000001',
       '20000000-0000-4000-8000-000000000001',
       '50000000-0000-4000-8000-000000000001',
       'repair_use',-2,1200,'40000000-0000-4000-8000-000000000001',
       'Previously allocated test part',app_user_id
from private.firebase_identity_map where firebase_uid='tracking-owner-001';

insert into public.repair_ticket_parts(
  id,tenant_id,branch_id,repair_ticket_id,product_id,quantity,unit_cost,movement_id,added_by
)
select '70000000-0000-4000-8000-000000000001',
       '10000000-0000-4000-8000-000000000001',
       '20000000-0000-4000-8000-000000000001',
       '40000000-0000-4000-8000-000000000001',
       '50000000-0000-4000-8000-000000000001',2,1200,
       '60000000-0000-4000-8000-000000000001',app_user_id
from private.firebase_identity_map where firebase_uid='tracking-owner-001';

select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-owner-001","role":"authenticated","email":"tracking-owner@example.test","email_verified":true}',
  true
);
set local role authenticated;
select set_config(
  'test.reversal_movement_id',
  public.reverse_repair_part(
    '10000000-0000-4000-8000-000000000001',
    '70000000-0000-4000-8000-000000000001',
    'Part was not fitted and returned unused'
  )::text,
  true
);
reset role;

select is(
  (select quantity from public.branch_stock
   where tenant_id='10000000-0000-4000-8000-000000000001'
     and branch_id='20000000-0000-4000-8000-000000000001'
     and product_id='50000000-0000-4000-8000-000000000001'),
  5::numeric,
  'part reversal restores the exact quantity to branch stock'
);
select is(
  (select movement_type || ':' || quantity_delta::text
   from public.stock_movements where id=current_setting('test.reversal_movement_id')::uuid),
  'return_in:2.00',
  'part reversal records a positive return movement'
);
select ok(
  (select reversed_at is not null and reversal_movement_id=current_setting('test.reversal_movement_id')::uuid
          and reversal_note='Part was not fitted and returned unused'
   from public.repair_ticket_parts where id='70000000-0000-4000-8000-000000000001'),
  'part allocation retains an immutable reversal reference and reason'
);
set local role authenticated;
select throws_ok(
  'select public.reverse_repair_part(''10000000-0000-4000-8000-000000000001'', ''70000000-0000-4000-8000-000000000001'', ''Attempt duplicate return'')',
  '23505',
  'This repair part has already been reversed',
  'a repair part cannot be returned to stock twice'
);
reset role;

-- A repair cash receipt must be included in the branch cash-up calculation.
insert into public.repair_tickets(
  id,tenant_id,branch_id,customer_id,ticket_number,device_type,reported_fault,
  received_by,status,estimate_amount,collected_at,warranty_days
)
select '40000000-0000-4000-8000-000000000003',
       '10000000-0000-4000-8000-000000000001',
       '20000000-0000-4000-8000-000000000001',
       '30000000-0000-4000-8000-000000000001',
       'SR-TEST-003','Phone','Cash reconciliation test repair',
       app_user_id,'collected',1000,now(),0
from private.firebase_identity_map where firebase_uid='tracking-owner-001';

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-owner-001","role":"authenticated","email":"tracking-owner@example.test","email_verified":true}',
  true
);
select set_config(
  'test.cash_session_id',
  public.open_repairdesk_cash_session(
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    0
  )::text,
  true
);
select public.record_repair_payment(
  '10000000-0000-4000-8000-000000000001',
  '40000000-0000-4000-8000-000000000003',
  1000,'cash','CASH-REPAIR-TEST-001',null
);
select * from public.close_repairdesk_cash_session(
  '10000000-0000-4000-8000-000000000001',
  current_setting('test.cash_session_id')::uuid,
  1000,
  'Cash repair payment included'
);
reset role;

select is(
  (select cash_sales from public.cash_sessions
   where id=current_setting('test.cash_session_id')::uuid),
  1000::numeric,
  'cash reconciliation includes cash repair payments as branch receipts'
);
select is(
  (select expected_cash from public.cash_sessions
   where id=current_setting('test.cash_session_id')::uuid),
  1000::numeric,
  'expected cash includes the repair cash receipt'
);

-- Warranty claim resolution must record a structured disposition and audit it.
insert into public.repair_tickets(
  id,tenant_id,branch_id,customer_id,ticket_number,device_type,reported_fault,
  received_by,status,estimate_amount,collected_at,warranty_days
)
select '40000000-0000-4000-8000-000000000004',
       '10000000-0000-4000-8000-000000000001',
       '20000000-0000-4000-8000-000000000001',
       '30000000-0000-4000-8000-000000000001',
       'SR-TEST-004','Phone','Warranty outcome test repair',
       app_user_id,'collected',1000,now(),30
from private.firebase_identity_map where firebase_uid='tracking-owner-001';

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"tracking-owner-001","role":"authenticated","email":"tracking-owner@example.test","email_verified":true}',
  true
);
select set_config(
  'test.warranty_claim_id',
  public.submit_repair_warranty_claim(
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000004',
    'Screen has failed again during the active warranty period'
  )::text,
  true
);
select public.update_repair_warranty_claim(
  '10000000-0000-4000-8000-000000000001',
  current_setting('test.warranty_claim_id')::uuid,
  'approve','Approved under warranty',null
);
select public.update_repair_warranty_claim(
  '10000000-0000-4000-8000-000000000001',
  current_setting('test.warranty_claim_id')::uuid,
  'start','Warranty work started',null
);
select throws_ok(
  $q$select public.update_repair_warranty_claim(
    '10000000-0000-4000-8000-000000000001',
    current_setting('test.warranty_claim_id')::uuid,
    'resolve','Outcome is required',null
  )$q$,
  '22023',
  'Invalid warranty claim action or resolution outcome',
  'warranty claim cannot resolve without an explicit outcome'
);
select public.update_repair_warranty_claim(
  '10000000-0000-4000-8000-000000000001',
  current_setting('test.warranty_claim_id')::uuid,
  'resolve','Defective screen replaced under warranty','replacement'
);
reset role;

select is(
  (select resolution_type from public.repair_warranty_claims
   where id=current_setting('test.warranty_claim_id')::uuid),
  'replacement',
  'resolved warranty claim stores its structured repair or replacement outcome'
);
select is(
  (select resolution_type from public.repair_warranty_claim_events
   where claim_id=current_setting('test.warranty_claim_id')::uuid
     and to_status='resolved'),
  'replacement',
  'warranty audit history records the structured resolution outcome'
);


-- Reservation holds reduce available stock without changing on-hand quantity.
insert into public.repair_tickets(
  id,tenant_id,branch_id,customer_id,ticket_number,device_type,reported_fault,
  received_by,status
)
select '40000000-0000-4000-8000-000000000005',
       '10000000-0000-4000-8000-000000000001',
       '20000000-0000-4000-8000-000000000001',
       '30000000-0000-4000-8000-000000000001',
       'SR-TEST-005','Phone','Part reservation test repair',
       app_user_id,'awaiting_parts'
from private.firebase_identity_map where firebase_uid='tracking-owner-001';

set local role authenticated;
select set_config(
  'test.part_reservation_id',
  public.reserve_repair_part(
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000005',
    '50000000-0000-4000-8000-000000000001',
    3,48
  )::text,
  true
);
reset role;
select is(
  (select quantity from public.branch_stock
   where tenant_id='10000000-0000-4000-8000-000000000001'
     and branch_id='20000000-0000-4000-8000-000000000001'
     and product_id='50000000-0000-4000-8000-000000000001'),
  5::numeric,
  'reserving repair parts does not decrement on-hand inventory'
);
select is(
  (select status from public.repair_part_reservations
   where id=current_setting('test.part_reservation_id')::uuid),
  'reserved',
  'repair reservation is recorded as an active hold'
);
set local role authenticated;
select throws_ok(
  $q$select public.reserve_repair_part(
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000005',
    '50000000-0000-4000-8000-000000000001',
    3,48
  )$q$,
  '22023',
  'Insufficient unreserved stock at this branch',
  'active reservations prevent a second repair from overbooking stock'
);
select set_config(
  'test.issued_repair_part_id',
  public.issue_repair_part_reservation(
    '10000000-0000-4000-8000-000000000001',
    current_setting('test.part_reservation_id')::uuid
  )::text,
  true
);
reset role;
select is(
  (select quantity from public.branch_stock
   where tenant_id='10000000-0000-4000-8000-000000000001'
     and branch_id='20000000-0000-4000-8000-000000000001'
     and product_id='50000000-0000-4000-8000-000000000001'),
  2::numeric,
  'issuing a reservation deducts stock exactly once'
);
select is(
  (select status from public.repair_part_reservations
   where id=current_setting('test.part_reservation_id')::uuid),
  'issued',
  'issued reservation records its terminal state'
);
select ok(
  exists(select 1 from public.repair_ticket_parts
    where id=current_setting('test.issued_repair_part_id')::uuid
      and repair_ticket_id='40000000-0000-4000-8000-000000000005'
      and quantity=3),
  'issuing a reservation creates the repair part ledger record'
);
set local role authenticated;
select set_config(
  'test.cancelled_reservation_id',
  public.reserve_repair_part(
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000005',
    '50000000-0000-4000-8000-000000000001',
    1,24
  )::text,
  true
);
select public.cancel_repair_part_reservation(
  '10000000-0000-4000-8000-000000000001',
  current_setting('test.cancelled_reservation_id')::uuid,
  'Customer changed repair approval'
);
reset role;
select is(
  (select status from public.repair_part_reservations
   where id=current_setting('test.cancelled_reservation_id')::uuid),
  'cancelled',
  'cancelled reservation retains its audit status'
);
select is(
  (select quantity from public.branch_stock
   where tenant_id='10000000-0000-4000-8000-000000000001'
     and branch_id='20000000-0000-4000-8000-000000000001'
     and product_id='50000000-0000-4000-8000-000000000001'),
  2::numeric,
  'cancelling a reservation releases the hold without a stock movement'
);

select ok(
  not has_table_privilege('authenticated','public.repair_part_reservations','INSERT')
  and not has_table_privilege('authenticated','public.repair_part_reservations','UPDATE')
  and not has_table_privilege('authenticated','public.repair_part_reservations','DELETE'),
  'repair reservations cannot be written directly through the table API'
);
select ok(
  not has_function_privilege('anon','public.reserve_repair_part(uuid,uuid,uuid,uuid,numeric,integer)','EXECUTE'),
  'anonymous callers cannot create repair part reservations'
);

select * from finish();
rollback;
