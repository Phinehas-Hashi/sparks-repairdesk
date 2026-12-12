# Platform Operator Bootstrap

The SaaS billing migration intentionally does not seed a founder identity or hard-code an email address. The platform owner must be explicitly linked after the founder has completed Firebase sign-in and the Firebase identity bridge has been applied.

## One-time owner bootstrap

1. Sign in to the RepairDesk application with the designated Spark Stack founder account.
2. In Firebase Console, open Authentication > Users and copy that account's Firebase UID. Do not copy or share its ID token, refresh token, password, or service-account JSON.
3. Open the SQL Editor for the dedicated RepairDesk Supabase project only (project ref: koytyrjtlkmxrziyjcvs).
4. Replace the placeholder below with the exact Firebase UID and run it once:

```sql
insert into private.platform_operators (app_user_id, operator_role)
select app_user_id, 'owner'
from private.firebase_identity_map
where firebase_uid = '<FOUNDER_FIREBASE_UID>'
on conflict (app_user_id)
do update set operator_role = 'owner';
```

5. Verify that exactly one row exists for that UID:

```sql
select m.firebase_uid, p.operator_role
from private.firebase_identity_map m
join private.platform_operators p on p.app_user_id = m.app_user_id
where m.firebase_uid = '<FOUNDER_FIREBASE_UID>';
```

## Safety

- Run this only after the identity migration has been reviewed, tested, and deliberately applied to the RepairDesk database.
- Never run it against the Spark Stack Academy project.
- Do not grant `owner` to a shop tenant owner. This role is for Spark Stack platform administration, not customer business ownership.
- Keep the `private` schema and operator table inaccessible through public client APIs.
- Record any later support or billing operator grants in the platform audit process.
- Do not seed real plan prices or activate plans until the founder approves the commercial schedule.
