# Spark RepairDesk — Business Portal User Manual

**Edition:** Business Portal v1.0  
**Audience:** Business owners, administrators, branch managers, receptionists, cashiers and technicians  
**Product:** Spark RepairDesk  
**Portal:** [https://sparks-repairdesk.vercel.app](https://sparks-repairdesk.vercel.app)

---

## 1. What the Business Portal does

The Business Portal brings day-to-day shop operations into one workspace. Depending on the modules enabled for your business and your assigned role, you can manage:

- Repair intake, technician work and repair progress.
- Point-of-sale transactions and receipts.
- Product catalogue, stock balances and stock movements.
- Suppliers, purchase orders and supplier payments.
- Customer records and repair history.
- Branches and staff access.
- Cash sessions, operating expenses and financial summaries.
- Subscription packages, invoices and optional add-ons.
- Operational notifications and support requests.

The portal is tenant-based: your business records are separated from other businesses. Staff access is restricted by role and, where applicable, branch assignment.

## 2. Sign in and navigate

1. Open the portal URL.
2. Sign in using the email address and password associated with your RepairDesk account.
3. If you do not yet have an account, use **Create an account** and follow the registration process provided by your business.
4. After authentication, the system opens your business workspace. If your account belongs to more than one business, complete the workspace selection/onboarding step when prompted.
5. Use the left navigation to open a module. On a phone, tap the menu icon to show or hide the navigation.
6. Use **Sign out** when you finish on a shared device.

### Business overview

The Overview page is the operational dashboard. It may show:

- Recent sales and today's recorded sales total.
- Active repairs and repairs ready for collection.
- Low-stock items.
- Customer and active staff counts.
- Recent repair tickets and sales.
- A branch selector for **All branches** or one selected branch.
- Shortcuts to create a repair ticket or open the point of sale, when those modules are enabled.
- A notifications shortcut and unread count.

The branch selector changes the branch-scoped figures and lists on the overview. It does not move records between branches. If a figure looks unexpected, check the selected branch and open the relevant module to inspect the underlying records. Dashboard values are based on recorded activity, not estimates.

### Modules and access

Your navigation may differ from another staff member's. Repair tools appear when the Repairs module is enabled. Sales, Inventory and Purchasing appear when a commerce module is enabled. Individual actions are additionally restricted by your role and branch assignment. If a button or page is unavailable, ask the business owner or administrator to check your access and the business's enabled modules.

## 3. Repairs

### Register a repair

1. Open **Repairs**.
2. Use **Register a repair**.
3. Enter the customer's full name and phone number. Add email when available.
4. Select the device type and enter its brand and model.
5. Record the reported fault in the customer's words.
6. Record the device's visible condition and the accessories received. Add serial/IMEI only when required for the job.
7. Confirm the correct branch and submit the ticket.
8. Give the customer the generated ticket number and keep the device intake details accurate.

Record existing scratches, cracks, missing parts and accessories at intake. This helps avoid disputes when the device is returned.

### Workshop queue and ticket details

The Workshop queue lists tickets with their customer, ticket number, device, reported fault, branch, received date and current status. Open a ticket to see:

- Customer and device details.
- Assigned technician.
- Reported fault, intake condition and accessories.
- Repair progress and activity history.
- Diagnosis, estimate and approval details where recorded.
- Quality-check result and warranty information.
- Actions allowed for your role at the current stage.

### Repair status flow

A normal repair can move through these stages:

1. **Received** — intake has been recorded.
2. **Diagnosing** — the technician is inspecting the device.
3. **Awaiting customer approval** — a diagnosis/estimate has been submitted and the shop is waiting for the customer's decision.
4. **Awaiting parts** — required parts are not yet available.
5. **In repair** — repair work is underway.
6. **Quality check** — the repair is being tested before release.
7. **Ready for collection** — the device has passed the required checks and can be collected.
8. **Collected** — the device has been handed back to the customer.

Other terminal outcomes include **Declined**, **Cancelled** and **Unrepairable**. A closed ticket remains available for reference; it is not reopened by editing its history.

The application enforces valid transitions and permissions. The actions shown on a ticket depend on the ticket's current status and the user's role.

### Diagnosis, estimate and customer approval

- The technician records the diagnosis before an estimate is submitted.
- Enter the estimate amount accurately and record the customer's approval method and any approval note when requested.
- Do not begin chargeable work while approval is still outstanding.
- Keep a clear note when a customer declines or changes the repair instructions.

### Technician assignment and repair work

Owners, administrators and branch managers can assign an eligible technician from the ticket's branch. Technicians can work on tickets assigned to them. Keep assignment current so the right staff member sees the job and its work history.

### Parts and stock allocation

When a repair needs a part, move the ticket to **Awaiting parts**. Use **Inventory → Allocate parts to repair** to select the active ticket, its branch and the part. The system validates the ticket's branch and stage and deducts the allocated quantity through the stock ledger. Do not manually reduce stock as a substitute for allocating a repair part.

### Quality check, ready for collection and warranty

Record the quality-check result and notes. A failed check should be addressed before the ticket is marked ready. When the device is ready, contact the customer using the shop's normal process. Record collection only after the device is handed over. Set the warranty period accurately; the ticket records the warranty information for later reference.

### Customer repair tracking

A staff member with the appropriate ticket access can issue a secure customer tracking link from the ticket's tracking panel. Share that link privately with the customer. It is token-based rather than a public search by ticket number or phone number.

- Treat the tracking link like a private access credential. Send it only to the customer or an authorised contact.
- The token is shown at issuance; store/share it securely because staff should not expect to retrieve the original token later.
- Links expire after 30 days and can be revoked or reissued by authorised staff.
- The public view intentionally shows only limited progress information. It does not expose personal contact details, IMEI/serial numbers, fault descriptions, diagnosis, internal notes, payments or staff identity.

If a customer loses the link or it expires, ask authorised staff to issue a replacement. Do not send internal ticket screenshots as a workaround.

## 4. Point of sale (POS) and sales receipts

### Create a sale

1. Open **Point of sale**.
2. Select the branch where the goods are being sold.
3. Search for a product by name or SKU, or scan/type its SKU.
4. Add products to the current sale. The catalogue shows the available stock at the selected branch.
5. Adjust quantities or remove a line as needed. Quantity cannot exceed available branch stock.
6. Select an existing customer if appropriate, or leave the sale as a walk-in transaction.
7. Apply a discount only if your role permits it.
8. Review the subtotal, discount and final total.
9. Enter one or more payment lines. Select the payment method, amount and an optional reference where available.
10. Check that the total paid does not exceed the sale total, then submit the sale.
11. Open the generated receipt from Recent sales and use the available print action to provide a customer copy.

Use the payment reference field for a transaction code or other traceable reference. For split payments, enter each method and amount separately. Never record a payment that has not actually been received.

### Recent sales and receipts

Recent sales show receipt number, date, branch, total, amount paid, payment status and sale status. Open a receipt to inspect its details and print it. If a sale or receipt action fails, do not repeatedly submit the same transaction. Check Recent sales first, then ask an owner/administrator to investigate before retrying.

## 5. Inventory

Inventory controls the product catalogue and the stock ledger across branches.

### Product catalogue

Use the product form to add a product with its name, SKU, category, unit and selling/cost information requested by the form. Keep SKUs unique and descriptive. Use a consistent naming convention so staff can find products quickly at the POS.

### Stock by branch

The stock view shows the quantity held at each branch. A product can exist in the catalogue while having zero stock at a particular branch. POS sales are restricted to stock available at the selected branch.

### Receive or adjust stock

Use **Receive / adjust stock** to record a stock movement against a selected branch and product. Enter the quantity and a supplier invoice, reason or supporting note where applicable. Use receiving for stock that has physically arrived. Use adjustments only to correct a genuine discrepancy and explain the reason.

The system maintains balances through database transactions and a stock ledger. Staff should not directly edit on-hand quantities or delete stock movement history.

### Transfer stock between branches

1. Open **Transfer between branches**.
2. Select the product.
3. Choose the sending branch and receiving branch.
4. Enter the quantity and submit.
5. Confirm the resulting movement in the stock history.

A transfer is not a sale. It moves stock between locations and should be recorded only when the stock is physically transferred.

### Suppliers

Use the Suppliers area to keep supplier details available for purchasing and stock records. Select the correct supplier when creating a purchase order or recording supplier-related activity.

### Allocate parts to repair

Use this workflow when a repair ticket needs a part. Select the active repair, the matching branch and the inventory part, then allocate and deduct stock. The ticket must belong to that branch and be in **Awaiting parts** or **In repair**. The database checks those conditions.

### Recent stock movements

Review the movement date, product, branch, movement type, quantity change and reference. Use this ledger to investigate stock differences. Positive quantities increase stock; negative quantities reduce it.

## 6. Purchasing and supplier balances

### Create a purchase order

1. Open **Purchasing**.
2. Select **Create purchase order**.
3. Choose the supplier and receiving branch.
4. Add the products and quantities being ordered.
5. Review the order and submit it.
6. Keep the supplier's invoice or order reference for later matching.

A purchase order records what the business intends to buy. It does not mean that goods have been received or that the supplier has been paid.

### Receive goods

1. Open the relevant purchase order.
2. Choose **Receive goods**.
3. Enter the quantities actually received.
4. Record any short, missing or damaged items in the receiving notes.
5. Submit the receipt.

Partial receipts are supported. Stock movements and supplier payable records are created when goods are received. Do not mark goods received until they are physically checked.

### Supplier balances and payments

The supplier balance view shows amounts owed. Use **Record supplier payment** to select the supplier and branch, enter the payment amount and method, and add a reference where available. Available methods include M-Pesa, cash, bank transfer and card. A payment reduces the outstanding supplier balance; it does not create or receive stock.

Purchases are not automatically treated as paid. Reconcile the supplier statement against received goods and recorded payments.

## 7. Customers

The Customers page stores customer profiles for use in repairs and sales.

- Use **Add customer** to enter a customer's name, phone number, optional email and useful details.
- Use the search field to find a customer by name, phone number or email.
- The list shows contact information, latest repair where available and the date the customer record was created.
- Customers can also be created during repair intake or a sale, depending on the workflow.

Use accurate contact details. Avoid creating duplicate profiles for the same person; search before adding a new record.

## 8. Finance

Finance provides operating summaries and cash-control tools. The figures are based on transactions recorded in RepairDesk.

### Month-to-date and branch performance

Review month-to-date performance and the branch performance section to compare recorded activity across locations. Select the correct period/branch context before making operational decisions. These summaries are not a substitute for reconciling cash, mobile-money and bank statements.

### Record an operating expense

1. Choose **Record operating expense**.
2. Enter a clear description, category, amount, date and payment method requested by the form.
3. Select the relevant branch.
4. Submit and verify the expense appears in Recent operating expenses.

Record each expense once. Keep receipts or other supporting evidence outside the system according to your business's accounting process.

### Cash drawer sessions

**Open a cash session** when a cashier begins a controlled cash period. Follow the form's opening cash instructions and use the session for the relevant branch.

At the end of the session:

1. Count the physical cash.
2. Open the active session and choose **Close and reconcile cash session**.
3. Enter the physical cash counted and a closing note if needed.
4. Submit **Close & reconcile**.
5. Review the recorded session and investigate any difference between expected and counted cash.

Do not share one cashier's session with another cashier. Open and close sessions at the correct handover points.

## 9. Branches

The Branches page shows the business's locations, branch codes, contact details and active/inactive status.

Owners and administrators can use **Add a branch** to enter a branch name and code, plus optional phone, email and address. The main branch is marked separately.

Branch creation may be restricted by the current subscription's branch limit. Staff assignment and branch access are controlled through authorised workflows. Check the branch selector before creating tickets, receiving stock, making sales or recording expenses.

## 10. Team and staff access

The Team page shows recent invitations and current workspace members, including their role, branch access and membership status.

### Invite a team member

1. Open **Team** and choose **Invite a team member**.
2. Enter the invitee's verified email address.
3. Select the permitted role and branch assignment.
4. Submit the invitation.
5. The invited person must accept using the invited email identity before the membership becomes active.

Seat limits are checked by the system. Owners and administrators have broader access; branch-level roles are restricted by their assignment. A team member with no branch assignment may not see branch-scoped work.

Role changes and account suspension are restricted operations. If a member needs a different role or access, contact the owner/administrator rather than sharing another person's login. Do not share passwords.

## 11. Notifications

The Notifications centre collects operational updates for your business and accessible branches. It can update as new events arrive.

Available filters include:

- **All** — every visible notification.
- **Unread** — notifications not yet marked as read.
- **Repairs** — repair ticket activity.
- **Sales** — sale activity.
- **Inventory** — stock-related alerts, including low-stock events where configured.
- **Billing** — subscription and invoice updates.
- **Support** — support-case updates.
- **Team** — membership and team events.
- **System** — general system messages.

Open **Notifications** from the sidebar or bell icon. Choose **Open related page** when a notification includes a destination. Use **Mark as read** for one item or **Mark all read** to clear the unread count. Marking a notification read does not delete the underlying repair, sale, stock movement or invoice.

Notifications are recipient-specific. You only see notifications addressed to your account within the business workspace.

## 12. Subscription, packages and add-ons

Open **Packages & billing** to review the current subscription, available packages, invoices, package request history and optional add-ons.

### Packages

The current catalogue includes Starter, Growth and Professional packages, with Enterprise handled by negotiation. Published prices, feature entitlements, branch limits and team-seat limits are controlled by Spark RepairDesk. Growth is highlighted as the recommended package when published.

The current catalogue values are:

| Package | Monthly | Annual | Branches | Team members |
|---|---:|---:|---:|---:|
| Starter | KSh 1,500 | KSh 15,000 | 1 | 3 |
| Growth | KSh 3,500 | KSh 35,000 | 2 | 10 |
| Professional | KSh 7,500 | KSh 75,000 | 5 | 25 |
| Enterprise | By agreement | By agreement | By agreement | By agreement |

Annual package pricing equals ten monthly instalments (two months free). The catalogue displayed in your account is authoritative if prices or entitlements are updated later.

### Request a package and pay

1. Select the package and monthly or annual billing interval.
2. Choose **Create invoice & continue**.
3. Review the invoice number, item description and exact amount.
4. Open **Pay with Xdigitex** and complete payment for the exact invoice amount.
5. Keep the Xdigitex transaction receipt.
6. Enter the Xdigitex transaction reference in the invoice form and submit it.
7. Wait for the Spark RepairDesk team to verify the payment against the merchant transaction record.

Submitting a transaction reference does not itself activate the package. Payment verification is manual; do not assume that a submitted reference means the payment is approved. The subscription changes only after successful verification and reconciliation.

### Outstanding and paid invoices

Outstanding invoices show the invoice number, itemised lines, quantity, amount and status. Use the existing invoice rather than creating a duplicate. Recent paid invoices provide a record of completed subscription and add-on payments.

### Add-ons

Optional add-ons are grouped into:

- **Capacity & team packs** — extra branches, extra team members and bundled team seats.
- **Recurring business services** — services billed on a recurring interval.
- **One-time setup & services** — onboarding, data migration and training purchases that do not renew.
- **Usage-based services** — shown for transparency; checkout remains unavailable until metered rates are configured.

Choose a quantity where the form provides it (1–20), then create the invoice. The amount is calculated by the server using the published price. Review the itemised invoice and pay through the Xdigitex link. Annual subscribers purchasing monthly-priced recurring add-ons are charged ten monthly instalments, reflecting the same two-month discount. One-time services are invoiced once and do not become recurring subscription items.

Recurring add-ons are attached to the active subscription only after the founder verifies payment. One-time services remain one-time invoice items. Usage-based checkout is not yet enabled.

## 13. Support

Use **Support** to contact the Spark RepairDesk team about account, billing or technical issues.

1. Choose **New support request**.
2. Enter a clear subject.
3. Select a category: General question, Technical problem, Account or login access, Packages and billing, Data or records, or Security concern.
4. Describe what happened, which page you were using and what you expected to happen.
5. Submit the request and follow its status in **Your support requests**.

Support statuses are displayed as:

- **Submitted** — the request has been received.
- **Being handled** — the team is working on it.
- **Waiting for your response** — the team needs more information.
- **Resolved** — the issue has been resolved.
- **Closed** — the case is closed.

This support area is for contacting the platform team. It is separate from repair tickets your business creates for its customers.

## 14. Good operating practices

- Select the correct branch before recording work.
- Search for an existing customer or product before creating a duplicate.
- Record repairs at intake, including device condition and accessories.
- Keep diagnosis, estimate, customer approval and quality-check notes clear.
- Record sales only after checking products and quantities.
- Receive and transfer stock only when the physical movement has occurred.
- Use repair-part allocation instead of an informal stock deduction.
- Record supplier payments separately from purchase orders and goods received.
- Reconcile cash sessions at each cashier handover.
- Keep payment references and supporting receipts.
- Never share account passwords or customer tracking links publicly.
- Sign out on shared devices.
- Ask an owner or administrator to review access when a module or action is missing.

## 15. Troubleshooting

| Situation | What to check |
|---|---|
| A module is missing | Confirm that the business has the relevant module enabled and that your role permits access. |
| A branch or product is missing at POS | Check the selected branch, active product status and available stock for that branch. |
| POS will not submit | Confirm at least one item is in the cart, quantities do not exceed stock, payment amounts are positive and total payments do not exceed the sale total. |
| A repair action is unavailable | Check the ticket's current stage, your role, technician assignment and branch access. |
| A part cannot be allocated | Confirm the ticket belongs to the selected branch and is Awaiting parts or In repair. |
| A purchase order has not increased stock | Goods must be received through the receiving workflow; creating an order alone does not add stock. |
| An invoice is still outstanding | Confirm the exact amount was paid and the transaction reference was submitted. The founder must verify it against Xdigitex records. |
| An add-on cannot be purchased | Check that a subscription is active, the price is published and effective, and the add-on is available for the subscription interval. |
| A customer tracking link no longer works | It may have expired or been revoked. Ask authorised staff to issue a new link. |
| A notification count has not changed | Open Notifications, mark the item read and refresh if necessary. |
| A page reports an error | Avoid repeating a transaction that may already have succeeded. Check the relevant history first, then contact support with the page, time and reference. |

## 16. Important limitations and controls

- What a user can see and do depends on role, branch assignment, subscription limits and enabled modules.
- Public repair tracking is private-link based. It is not an open ticket-number/phone-number lookup service.
- Xdigitex payment references are verified manually by the Spark RepairDesk team. No automatic payment approval is implied.
- Usage-based add-on checkout is not enabled until rates are configured.
- Team role changes and account suspension remain restricted operations.
- Inventory quantities are controlled through stock movements; ledger entries are not directly edited or deleted by staff.
- The application records operational activity, but businesses remain responsible for checking their cash, M-Pesa, bank and supplier statements.

---

**Document maintenance:** This guide describes the Business Portal v1.0 workflows reviewed for the December 2026 release. Screens, prices, permissions and available modules may change as the platform is updated. When the live portal differs from this guide, follow the current on-screen instructions and contact your business administrator or Spark RepairDesk support.
