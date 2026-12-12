# Firebase Authentication Integration

## Project identity
- Firebase project: `spark-repairdesk`
- Firebase project number: `614824857454`
- Web app ID: `1:614824857454:web:547befdf3ada4b9bbffb7f`
- Firebase Authentication is the sole application sign-in provider.
- Supabase project `koytyrjtlkmxrziyjcvs` remains the PostgreSQL, RLS and Storage layer.

## Client configuration
Set the `NEXT_PUBLIC_FIREBASE_*` values from the Firebase Web app configuration in each environment. The Firebase Web API key and app identifiers are public client configuration; never put service-account credentials in public variables.

The client SDK is initialized in `src/lib/firebase/client.ts`. Analytics is intentionally not initialized in the shared client module because it is not required for authentication and must be browser-only.

## Firebase Console tasks
1. Enable Authentication > Sign-in method > Email/Password.
2. Add authorized domains: `localhost` and `sparks-repairdesk.vercel.app`.
3. Configure email verification and password reset templates.
4. Keep email-link sign-in disabled unless separately approved.

## Supabase third-party integration
Configure Authentication > Third-Party Auth > Firebase on the RepairDesk Supabase project with Firebase project ID `spark-repairdesk`. Do not configure the Academy project.

Firebase ID tokens must contain the `role: authenticated` custom claim for Supabase's `authenticated` Postgres role. Apply it using a trusted Firebase Admin process, then force-refresh the ID token after claim assignment.

## Identity and migration safety
Firebase token `sub` is a string UID. Existing RepairDesk user ownership columns are UUIDs and many foreign keys point to `auth.users`. Do not cast Firebase `sub` to UUID and do not use `auth.uid()` with Firebase tokens.

Before switching application traffic:
- Add a private Firebase UID-to-internal-UUID identity map.
- Replace all application authorization helpers and SECURITY DEFINER RPC checks that call `auth.uid()` with a single trusted mapping helper.
- Remove application-owned foreign keys to `auth.users` only after replacement identity constraints are validated.
- Preserve all existing UUID references and records.
- Test cross-tenant and cross-branch access denial with multiple Firebase identities.
- Verify signup, verification, login, logout, password reset, onboarding and workspace routes.
- Keep the current Supabase Auth configuration untouched until the new flow is verified.

No production migration, merge or deployment is authorized by this document.
