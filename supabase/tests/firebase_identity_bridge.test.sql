begin;

create extension if not exists pgtap with schema extensions;

select plan(8);

-- Provisioning is tested with Firebase-shaped JWT claims. Supabase local
-- accepts the configured Firebase issuer; the database function validates
-- issuer, audience, role and UID again before mapping the identity.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"firebase-test-user-001","role":"authenticated","email":"owner@example.test","email_verified":true}',
  true
);
set local role authenticated;

select ok(
  public.provision_firebase_identity('RepairDesk Test Owner') is not null,
  'first Firebase identity is provisioned'
);

reset role;

select is(
  (select count(*)::int from private.firebase_identity_map where firebase_uid = 'firebase-test-user-001'),
  1,
  'Firebase UID has exactly one identity mapping'
);

select is(
  (select count(*)::int from public.profiles p
   join private.firebase_identity_map m on m.app_user_id = p.id
   where m.firebase_uid = 'firebase-test-user-001'),
  1,
  'provisioning creates the corresponding profile'
);

set local role authenticated;

select is(
  private.current_app_user_id(),
  (select app_user_id from private.firebase_identity_map where firebase_uid = 'firebase-test-user-001'),
  'JWT subject resolves to the mapped internal UUID'
);

select is(
  public.provision_firebase_identity('Changed Display Name'),
  private.current_app_user_id(),
  'repeated provisioning is idempotent and preserves the internal UUID'
);

select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/another-firebase-project","aud":"another-firebase-project","sub":"attacker-user-001","role":"authenticated","email":"attacker@example.test","email_verified":true}',
  true
);

select throws_ok(
  $$select public.provision_firebase_identity('Untrusted')$$,
  '42501',
  'A valid Firebase identity is required',
  'identity from a different Firebase project is rejected'
);

select is(
  private.current_app_user_id(),
  null::uuid,
  'unmapped or wrong-project Firebase subject resolves to no internal user'
);

select * from finish();
rollback;
