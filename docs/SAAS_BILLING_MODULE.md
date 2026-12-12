# Spark RepairDesk — SaaS Business & Billing Module

Status: implementation specification. Prices are proposed; founder approval is required before activation or customer billing.

## Purpose
Provide Spark Stack with a controlled platform console to sell, provision, bill, support and measure RepairDesk subscriptions. This is separate from each shop's own sales, expenses and cash management.

## Actors
- Platform owner: manages products, plans, add-ons, prices, trials, invoices, credits and platform-level support.
- Platform support: limited support access; cannot change prices, issue credits or view tenant financial/customer details by default.
- Tenant owner: manages the shop's subscription, add-ons, billing contacts, invoices and payment method.
- Branch managers and staff: no access to subscription billing unless explicitly granted by the tenant owner.

## Platform console modules
1. Overview: active tenants, trial tenants, paid tenants, MRR, ARR, churn, failed renewals, trial conversion, add-on attach rate and overdue accounts.
2. Businesses: tenant profile, owner contact, onboarding status, plan, branch count, staff count, status, trial dates and support history.
3. Plans & pricing: versioned plan catalogue, monthly/annual prices, currency, limits, feature entitlements, effective dates and archived prices.
4. Add-on catalogue: optional branch/staff capacity, messaging, branded tracking, analytics, accounting exports, API/integrations and extended audit.
5. Subscriptions: start, trial, upgrade, downgrade, renewal, pause, cancellation, grace and read-only states.
6. Billing: invoices, line items, payments, credits, refunds, failed payment attempts and reconciliation references.
7. Usage: active users, branches, message counts, API calls and storage usage against plan allowances.
8. Promotions: invitation-only pilot offers, coupons, time-limited discounts and referral credits with expiry and audit trail.
9. Support: tickets, SLA, authorised temporary support access and a complete access log.
10. Audit: immutable record of platform operator changes to plans, subscriptions, credits, tenant status and support access.

## Tenant subscription lifecycle
trialing -> active -> past_due -> grace_period -> restricted -> cancelled
- Trial: seven days; Business feature set and no card requirement.
- Before expiry: notify owner at 3 days remaining and 1 day remaining.
- Expiry: create a subscription invoice or request payment; do not silently charge.
- Failed renewal: notify immediately and retry according to disclosed schedule.
- Grace period: proposed 7 days; continue normal access while collecting payment.
- Restricted: block new operational writes, preserve read access to existing records and allow exports/invoice settlement.
- Cancellation: effective at end of paid period unless owner requests immediate cancellation; retain/export/delete according to contract and retention policy.
- Reactivation: restore entitlements after confirmed payment without recreating tenant data.
- No automatic deletion of business records for non-payment.

## Entitlement model
Do not scatter plan-name checks through application code. Resolve effective entitlements from versioned plan entitlements, purchased add-ons, paid capacity packs, temporary audited promotional grants, and subscription status/billing period.

Each entitlement has a stable key, value/limit, source, effective start and end. Examples:
- branches.max
- staff.active.max
- analytics.advanced
- customer_portal.branded
- messaging.monthly_platform_fee
- api.monthly_calls
- audit.retention_days

Enforce entitlements on the server and in database-backed operations. UI may explain limits but is not an enforcement layer. Prevent a tenant from bypassing limits by sending a different tenant_id or branch_id.

## Proposed commercial catalogue (KES)
### Plans
- Starter: KSh 1,500/month; KSh 15,000/year.
- Business: KSh 3,500/month; KSh 35,000/year.
- Professional: KSh 6,500/month; KSh 65,000/year.

### Recurring add-ons
- Extra branch: KSh 750 per branch/month.
- Staff pack: KSh 500 per 5 active staff/month.
- Messaging: KSh 500/month platform fee plus metered SMS/WhatsApp provider charges.
- Branded tracking portal: KSh 500/month.
- Advanced analytics: KSh 750/month.
- Accounting exports: KSh 500/month.
- API/integrations: from KSh 1,500/month.
- Extended audit/compliance tools: KSh 750/month.

### One-time services
- Guided setup: KSh 3,000 / 7,500 / from 15,000 by plan complexity.
- Spreadsheet migration: KSh 2,000–10,000 after sample review.
- On-site training: from KSh 5,000/day plus travel.
- Custom workflows, reports and integrations: quoted separately with written scope and deposit.

Prices are proposed launch assumptions and must be validated with actual pilot customers and service delivery costs before publication.

## Billing rules
- Invoice items are immutable after issue; corrections use credit notes or adjustment invoices.
- Record currency, tax treatment, price version, billing period, due date and payment status.
- Keep provider transaction references unique and idempotent.
- Payment webhook handlers verify provider signatures and reconcile server-side; never trust browser success redirects.
- No duplicate subscription extension on repeated callbacks.
- Support partial payments only if explicitly supported by the payment provider and billing policy.
- Refunds and credits require reason, actor and audit record.
- Show plan, add-ons, usage, taxes/fees and total before checkout.
- Never mix a tenant's customer payments with Spark Stack subscription payments.

## Suggested data entities
- platform_plans, platform_plan_versions, platform_entitlements
- platform_addons, platform_addon_prices
- tenant_subscriptions, tenant_subscription_items
- tenant_entitlement_overrides
- platform_invoices, platform_invoice_items
- platform_payment_attempts, platform_payments, platform_credit_notes
- tenant_usage_counters, tenant_usage_events
- platform_coupons, platform_coupon_redemptions
- platform_support_cases, platform_support_access_grants
- platform_audit_events

Every tenant-linked row carries tenant_id and is protected from cross-tenant access. Platform tables must be inaccessible to ordinary tenant roles. Platform actions use dedicated server-side authorization and audited service functions. Never expose the service-role key to clients.

## Notifications
Email/in-app first. Add SMS/WhatsApp only with explicit owner opt-in and metered costs. Send trial reminders, invoice issued, payment received, renewal due, payment failed, grace-period warning, restricted-state warning, cancellation confirmation and receipt.

## Metrics definitions
- MRR: normalized recurring subscription and recurring add-on revenue for active paid accounts; exclude one-time setup and usage pass-through.
- ARR: MRR x 12.
- Trial conversion: trials becoming paid within a defined conversion window / eligible trials.
- Churn: paid accounts cancelled in period / paid accounts at period start.
- ARPA: recurring revenue / active paid accounts.
- Gross margin: revenue less direct hosting, messaging, payment and support delivery costs.
- Cash collected is not the same as recognized revenue or profit.

## Acceptance criteria
- A tenant owner can see plan, renewal date, add-ons, invoices and payment history.
- A platform owner can create a versioned plan and schedule a price change without rewriting existing invoices.
- Subscription state changes are idempotent and audited.
- Server-side entitlements block over-limit branches/staff and paid features.
- Failed payment never deletes tenant data.
- Cross-tenant billing access tests pass.
- Webhook signature and duplicate-event tests pass.
- Platform billing and shop-level POS/finance remain completely separate.
