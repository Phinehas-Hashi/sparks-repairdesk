# Spark RepairDesk — Product Specification

## 1. Product

A multi-tenant SaaS workspace for phone repair shops and electronics retailers, initially piloted with a repair/electronics shop in Lodwar, Kenya.

## 2. Tenancy and branches

- Every business is a tenant with its own settings, subscription and members.
- A tenant can operate multiple branches.
- Users can belong to one or more tenants and receive scoped roles.
- Branch-level access must be enforced server-side.
- Owners and authorized managers can view consolidated reports.

## 3. Roles

Initial role templates:
- Owner: full business administration.
- Branch manager: branch operations and authorized reports.
- Receptionist: customer intake and repair ticket creation.
- Technician: assigned repairs, diagnosis, parts requests and repair updates.
- Cashier: POS, receipts and payment recording.
- Storekeeper: stock, receiving and transfers.
- Accountant: financial records and reports.

Permissions are granular and tenant-scoped; role names alone are not authorization.

## 4. Repair workflow

Ticket lifecycle:
Received → Diagnosing → Awaiting approval → Awaiting parts → In repair → Quality check → Ready → Collected.

Additional terminal outcomes: Declined, Cancelled and Unrepairable.

A ticket captures:
- Customer name and contact details.
- Device category, make/model and optional serial/IMEI.
- Reported fault and visible device condition/accessories.
- Diagnosis, quotation and customer approval.
- Assigned technician, parts consumed and status history.
- Quality-control result, collection confirmation and applicable warranty.

Never collect device PINs, passwords or unlock credentials.

## 5. Retail and POS

- Products, variants, SKU/barcodes and optional serial/IMEI tracking.
- Branch-specific pricing and inventory.
- Discounts controlled by permission and audit.
- Cash, M-Pesa and split-tender payment recording.
- Receipts, returns and exchanges with traceable reversals.

## 6. Inventory and procurement

- Suppliers, purchase orders and receiving.
- Branch inventory and immutable stock movement history.
- Parts reservation and consumption against repair tickets.
- Damaged/returned stock workflows.
- Inter-branch transfer with linked dispatch and receiving movements.
- No direct quantity edits without a reasoned, audited adjustment movement.

## 7. Finance and reporting

Track sales, repair revenue, deposits, balances, payments, expenses, refunds, cost of goods sold and gross-profit estimates. Clearly distinguish revenue, cash collected and profit. Financial corrections use reversal/adjustment entries, not silent deletion.

## 8. Customer and public tracking

Customers can be searched by authorized staff and see their service history. Public ticket tracking reveals only the minimum status information and requires an additional verification factor; a ticket number alone must not expose personal or device details.

## 9. Documents and notifications

Generate quotations, receipts and invoices in printable PDF and thermal-friendly layouts. WhatsApp/SMS integrations are later-phase features with transparent usage charges and appropriate consent.

## 10. Subscription model — draft, subject to validation

Seven-day trial with Business-level feature access. On expiry, move to a restricted/read-only state after a defined grace period; do not delete business data. Permit data export.

Indicative draft pricing:
- Starter: KSh 1,500/month or KSh 15,000/year.
- Business: KSh 3,500/month or KSh 35,000/year.
- Professional: KSh 6,500/month or KSh 65,000/year.
- Lifetime licence: KSh 75,000, with scope and supported version defined; hosting, support and ongoing services are separate.

These are working assumptions, not confirmed market prices. Plan entitlements control staff, branch and feature limits.

## 11. Platform administration

Spark Stack platform operators can manage business accounts, plans, subscriptions, usage and support. Platform access to tenant business data is restricted, justified, logged and support-scoped.

## 12. Delivery phases

1. Foundation: authentication, tenancy, branches, authorization and audit.
2. Operations: customers, repairs and staff workflows.
3. Commerce: inventory, POS, suppliers and purchasing.
4. Finance: payments, expenses, reports and documents.
5. SaaS operations: subscriptions, trial lifecycle and platform console.
6. Hardening: security review, backups, recovery tests, performance and pilot acceptance.
