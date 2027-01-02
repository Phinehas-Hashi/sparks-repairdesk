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

1. A tenant owner/admin chooses a published package or add-on and creates an invoice.
2. The invoice is itemised and remains open until payment is verified.
3. The customer pays the exact invoice total through the shared Xdigitex paylink and retains the Xdigitex transaction receipt.
4. The customer submits the provider transaction reference against the invoice. This links the provider transaction to the existing local invoice; it does not mark the invoice paid.
5. Spark Fix immediately requests the transaction status from Xdigitex using the server-side API key. The webhook endpoint uses the same server-to-server lookup when Xdigitex notifies the application.
6. The backend checks the returned reference, successful status, exact invoice amount and KES currency. It then calls a service-role-only database finalizer.
7. The finalizer atomically records the payment, marks the invoice paid and activates the selected subscription or attaches recurring add-ons. One-time services remain one-time invoice items.
8. Pending transactions remain open. A repeated notification or status check is idempotent and cannot duplicate a payment or add-on activation. Failed/expired transactions remain unpaid and can be retried.

A browser return, screenshot or customer-submitted reference is not proof of payment. The provider's status API is the source of truth. Founder reconciliation remains available as an operational fallback for exceptions.

The current shared paylink flow still requires the customer to submit the Xdigitex transaction reference so Spark Fix can associate the provider payment with the correct invoice. Fully removing that step requires Xdigitex to support passing a unique invoice reference/metadata into the hosted checkout and returning it in its webhook or transaction lookup response. Webhook registration and payload/signature details must be confirmed in the Xdigitex merchant dashboard/specification before claiming unattended end-to-end matching.

Automatic recurring debits and renewal collection are not enabled; a future renewal invoice still requires a new customer payment.

## Data and access safeguards

- Checkout RPCs require an active tenant owner/admin membership and validate all price IDs, publication state, effective dates, currency, billing type and quantity server-side.
- The client cannot set invoice totals or unit prices.
- Add-on invoices are linked to the current tenant subscription.
- Recurring add-on activation records the originating invoice line so repeated reconciliation cannot create duplicates.
- Founder reconciliation remains restricted to the platform owner role and writes a commercial audit event.
- Tenant billing data remains separate from shop POS sales and customer payments.
