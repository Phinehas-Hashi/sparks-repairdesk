# RepairDesk Subscription and Add-on Billing

## Published package catalogue

All prices are in KES. Annual package prices are ten monthly instalments (two months free).

| Package | Monthly | Annual | Branches | Staff |
|---|---:|---:|---:|---:|
| Starter | 1,500 | 15,000 | 1 | 3 |
| Growth | 3,500 | 35,000 | 2 | 10 |
| Professional | 7,500 | 75,000 | 5 | 25 |
| Enterprise | Negotiated | Negotiated | Agreed scope | Agreed scope |

Growth is highlighted as the recommended package in the customer workspace. The recommendation is a presentation choice, not a forced upgrade.

## Add-on catalogue

- Capacity and team packs: additional branch, additional team member, 5-member bundle and 10-member bundle.
- Recurring business services: premium support and advanced analytics.
- One-time setup and services: onboarding, data migration, on-site training, website setup and custom branding.
- Usage-based services are displayed separately and cannot be checked out until metered rates are configured.

Recurring add-ons are invoiced in the subscription currency for the selected billing period and attached to the subscription. When a monthly add-on is purchased by an annual subscriber, the charge is ten monthly instalments, matching the two-month annual discount. One-time services are invoiced once and are not attached as recurring subscription items. Automatic renewal invoice generation and automatic Xdigitex debits are not enabled; future renewal collection must be initiated and reconciled separately.

## Checkout and automatic verification

1. A tenant owner/admin chooses a published package or add-on and enters the Kenyan M-Pesa phone number that should receive the payment prompt.
2. Spark Fix creates an itemised invoice and a server-side payment attempt. The customer cannot set the amount, currency or invoice identity.
3. Spark Fix sends a `POST /payments/initiate` request to Xdigitex using `gateway: "mobile"`, the exact invoice amount in KES, the international-format phone number, a description containing the invoice number, and the Spark Fix webhook URL.
4. Xdigitex returns its transaction reference and sends an M-Pesa STK push. Spark Fix immediately stores the provider reference against the exact local payment attempt before showing the success message.
5. Xdigitex POSTs a `payment.completed` or `payment.failed` event to `/api/webhooks/xdigitex`. The webhook payload is treated only as a notification; Spark Fix independently calls `GET /payments/{reference}/status` with the server-side API key.
6. The backend checks the returned reference, completed status, exact invoice amount and KES currency. It then calls a service-role-only database finalizer.
7. The finalizer atomically records the payment, marks the invoice paid and activates the selected subscription or attaches recurring add-ons. One-time services remain one-time invoice items.
8. Pending transactions remain open. Repeated notifications or status checks are idempotent and cannot duplicate a payment or add-on activation. Failed transactions remain unpaid and can be retried by sending a new STK push.

A browser redirect, STK prompt acceptance, screenshot or customer-submitted reference is never treated as proof of payment. The provider's status API is the source of truth. Founder reconciliation remains available as an operational fallback for exceptions.

Xdigitex's Kenya mobile-money documentation lists a minimum payment amount of KSh 10. The current published Spark Fix subscription prices are higher than that. No KSh 1 live payment test is supported by the documented minimum. The integration uses the `XDITIGEX_API_KEY` server environment variable and the documented `X-API-Key` request header.

Automatic recurring debits and renewal collection are not enabled; a future renewal invoice still requires a new customer-initiated M-Pesa STK payment.

## Data and access safeguards

- Checkout RPCs require an active tenant owner/admin membership and validate all price IDs, publication state, effective dates, currency, billing type and quantity server-side.
- The client cannot set invoice totals or unit prices.
- Add-on invoices are linked to the current tenant subscription.
- Recurring add-on activation records the originating invoice line so repeated reconciliation cannot create duplicates.
- Founder reconciliation remains restricted to the platform owner role and writes a commercial audit event.
- Tenant billing data remains separate from shop POS sales and customer payments.
