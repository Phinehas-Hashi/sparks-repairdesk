# Spark Fix Notification System v1.1

## Existing notification centre

The business inbox remains at `/workspace/notifications`. Existing tenant and branch scoped notification records, Realtime updates, read-state RPCs and server-generated notification events remain the source of truth.

## Browser push

Browser push uses Firebase Cloud Messaging (FCM) and the Firebase service worker served at `/firebase-messaging-sw.js`.

Required Vercel environment variables:

- `NEXT_PUBLIC_FIREBASE_VAPID_KEY`: the Web Push certificate public key from Firebase Console → Project Settings → Cloud Messaging → Web Push certificates. This is a public key, not the private service-account credential.
- `SPARKFIX_NOTIFICATION_WEBHOOK_SECRET`: a long random secret shared only by the Vercel server environment and the Supabase Database Webhook configuration.

The existing `FIREBASE_SERVICE_ACCOUNT_JSON` must be a service account for the same Firebase project and must have permission to send Firebase Cloud Messaging messages. It remains server-side only.

## Database setup

Apply `20270102140000_business_notification_push_tokens.sql`. It creates a device-token table with row-level security. A user can manage only their own registered devices.

## Push delivery webhook

After the production deployment and environment variables are configured, create a Supabase Database Webhook:

- Table: `public.business_notifications`
- Event: `INSERT`
- Method: `POST`
- URL: `https://sparkfix.dpdns.org/api/internal/notifications/push`
- Header: `x-sparkfix-notification-secret: <same SPARKFIX_NOTIFICATION_WEBHOOK_SECRET value>`
- Content-Type: `application/json`

The endpoint accepts only an authenticated webhook event for a newly inserted business notification. It reloads the notification and device tokens using a server-only service-role client, sends through Firebase Admin, and removes invalid/expired tokens. The client cannot send arbitrary push content.

## Browser behavior and limitations

- Users explicitly opt in through the browser permission prompt.
- Push permission is per browser/device. Users can disable a device from the notification centre or revoke permission in browser settings.
- Push delivery depends on browser support, device connectivity, operating-system settings and Firebase service availability.
- iOS browser push requires an installed Home Screen web app on supported iOS versions.
- Push messages contain the notification title/body and an internal workspace destination. Sensitive records are not embedded in push payloads.

## Production verification

1. Confirm the VAPID key and server service account belong to the same Firebase project.
2. Register one Android Chrome device using an owner account.
3. Trigger a safe test notification through an existing business event.
4. Confirm the notification appears in the in-app inbox and as a browser push while the site is closed.
5. Tap the push and verify it opens the correct authenticated workspace route.
6. Repeat with a branch-restricted staff account and confirm no notification from an inaccessible branch is delivered.
7. Disable the device and confirm no further pushes arrive.
8. Confirm invalid tokens are removed and webhook failures do not affect the underlying business transaction.
