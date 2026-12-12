# Spark RepairDesk — Commercial Model & Revenue Modules

Status: proposed launch model for founder review. Prices below are recommended test prices, not yet approved or encoded in billing.

## Positioning
Spark RepairDesk is a business operations platform for phone/electronics repair shops and retailers. It connects customer intake, repair workflow, technicians, parts, inventory, POS, procurement, cash control and branch reporting in one workspace. Sell the outcome: fewer lost jobs, clearer accountability, accurate stock and faster customer updates.

## Core subscription plans (KES)
| Plan | Monthly | Annual (2 months free) | Best fit |
|---|---:|---:|---|
| Starter | 1,500 | 15,000 | One small shop, owner plus small team |
| Business | 3,500 | 35,000 | Busy repair/retail shop needing staff controls and reporting |
| Professional | 6,500 | 65,000 | Multi-branch operator needing consolidated oversight |

All plans include core repair tickets, customer records, job status history, basic receipts and secure cloud data. Exact staff/branch limits and feature entitlements must be enforced by subscription entitlements, not UI-only checks. Seven-day trial; no card required. Trial has Business-level access. Expiry moves through a clearly disclosed grace period into restricted/read-only access; never delete tenant data and always allow export.

### Suggested entitlements
- Starter: 1 branch, up to 3 staff, repair tickets, customer directory, basic inventory, basic POS/receipts, daily summary.
- Business: up to 3 branches, up to 10 staff, all Starter features plus purchasing/suppliers, technician workload, stock transfers, expenses/cash sessions, advanced reports and role controls.
- Professional: up to 10 branches, up to 30 staff, all Business features plus consolidated multi-branch dashboards, advanced audit exports, priority support and API access allowance.
- Additional branches/staff are paid capacity packs; do not hard-code plan limits into application logic.

## Paid add-ons (recurring)
| Add-on | Suggested price | Billing rule |
|---|---:|---|
| Additional branch | KSh 750/branch/month | Added to tenant subscription |
| Staff capacity pack | KSh 500 per 5 additional active staff/month | Only above plan allowance |
| Customer messaging tools | KSh 500/month platform fee + SMS/WhatsApp usage | Usage charged transparently; customer consent required |
| Branded customer tracking portal | KSh 500/month | Custom logo, colours and business contact details |
| Advanced analytics pack | KSh 750/month | Technician productivity, repair margins, branch comparisons, ageing jobs |
| Accounting export pack | KSh 500/month | Structured CSV/accountant exports and period close reports |
| API & integrations pack | From KSh 1,500/month | Access to documented API/webhooks; bespoke integrations quoted separately |
| Extended audit & compliance pack | KSh 750/month | Longer audit retention, export tools and access review reports |

Do not charge separately for essential security, data export, basic repair workflow, or data ownership. Messaging usage must be itemised; never market unlimited SMS/WhatsApp unless a provider contract supports it.

## One-time professional services
- Remote setup and onboarding: KSh 3,000 Starter / KSh 7,500 Business / from KSh 15,000 Professional.
- Data migration from spreadsheets/old software: KSh 2,000–10,000 after sample review; larger migrations quoted.
- On-site training: from KSh 5,000 per day plus travel/accommodation where applicable.
- Custom receipt/quotation branding: KSh 2,500–5,000.
- Custom reports or workflow configuration: quoted after scope; collect a deposit before work.
- Branch rollout and staff training: quote per site.

Clearly distinguish one-time service fees from recurring subscription fees. Never promise custom work as part of a standard plan without estimating delivery and support cost.

## Lifetime licence policy
Keep lifetime as a limited, version-defined commercial offer, not the default plan: indicative KSh 75,000 for the defined major version and one agreed business scope. Hosting, backups, messaging, support, integrations, upgrades to later major versions and additional branches remain separately chargeable. Put scope, term and exclusions in a signed order form. Avoid the phrase "lifetime hosting".

## Platform revenue and customer billing
- Subscription fees are billed monthly or annually in KES.
- Add-ons are opt-in and shown as separate invoice lines.
- Usage-based communications are metered and itemised.
- Setup, migration, training and customisation are one-off professional services.
- Payment-provider charges are disclosed and passed through only where contractually permitted.
- Do not take a percentage of a shop's repair revenue by default; it creates friction and complicates reconciliation.
- Failed renewals: notify, allow a disclosed grace period, restrict new writes after grace, preserve records and permit export.

## Illustrative recurring revenue scenarios (not forecasts)
Assume a mix of plans plus paid add-ons. Figures exclude taxes, payment fees, hosting, support labour, customer acquisition and other costs.
| Active businesses | Illustrative subscription MRR | Illustrative add-on MRR | Total MRR |
|---:|---:|---:|---:|
| 10 | KSh 29,200 | KSh 6,200 | KSh 35,400 |
| 25 | KSh 73,000 | KSh 15,500 | KSh 88,500 |
| 50 | KSh 146,000 | KSh 31,000 | KSh 177,000 |
| 100 | KSh 292,000 | KSh 62,000 | KSh 354,000 |

Illustration uses an assumed average subscription of KSh 2,920 per business and add-on revenue averaging KSh 620 per business; values are rounded to the nearest KSh 100 where needed. Actual revenue depends on plan mix, add-on adoption, discounts, churn and collection rate. Revenue is not profit.

## Sales motion
1. Lead with a free workflow assessment and 7-day guided trial.
2. Demo a real job from intake to diagnosis, quote approval, parts use, QC, payment and collection.
3. Show the owner dashboard: open jobs, ageing tickets, low stock, cash collected, expenses and staff accountability.
4. Offer paid onboarding and data migration when the customer wants hands-on setup.
5. Convert to annual billing after a successful pilot; annual plan offers two months' equivalent discount.
6. Ask for a referral only after the shop has used the product successfully.

## Pilot offer
For the first 3–5 design partners: 30-day pilot extension by invitation, onboarding assistance, weekly feedback call and a locked introductory subscription rate for 12 months in return for structured feedback and permission to use an approved testimonial/logo. No public use of customer name, logo or data without written permission.

## Key business metrics
Track qualified leads, demo-to-trial conversion, trial-to-paid conversion, monthly recurring revenue (MRR), annual recurring revenue (ARR), average revenue per account, add-on attach rate, churn, failed payment rate, support hours per account, gross margin and customer acquisition cost/payback. Review pricing after the first 10 paying businesses.

## Legal and trust commitments
Each shop controls its customer/business data; Spark Stack operates the platform under contract. Publish privacy notice, terms, data processing terms, retention/export/deletion policy and support-access policy. Determine controller/processor roles for each processing activity and assess applicable ODPC registration obligations. Obtain consent for promotional and customer messaging. Do not store phone unlock PINs/passwords.
