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

## Checkout and reconciliation

1. A tenant owner/admin chooses a published package or add-on and creates an invoice.
2. The invoice is itemised and remains open until payment is verified.
3. The customer pays the exact invoice total through the shared Xdigitex paylink and retains the Xdigitex transaction receipt.
4. The customer submits the transaction reference against the invoice.
5. A platform founder independently checks the Xdigitex merchant transaction history, reference, successful status, currency and exact amount.
6. Founder reconciliation records the payment, marks the invoice paid and activates the requested package or attaches recurring add-ons. One-time add-ons remain one-time invoice items.
7. Reconciliation is idempotent. A repeated callback/action cannot duplicate a payment or subscription item.

A browser return, screenshot or customer-submitted reference is not proof of payment. There is no claim of automatic Xdigitex payment verification.

## Data and access safeguards

- Checkout RPCs require an active tenant owner/admin membership and validate all price IDs, publication state, effective dates, currency, billing type and quantity server-side.
- The client cannot set invoice totals or unit prices.
- Add-on invoices are linked to the current tenant subscription.
- Recurring add-on activation records the originating invoice line so repeated reconciliation cannot create duplicates.
- Founder reconciliation remains restricted to the platform owner role and writes a commercial audit event.
- Tenant billing data remains separate from shop POS sales and customer payments.
