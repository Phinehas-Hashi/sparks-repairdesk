# Spark RepairDesk — Official Business Portal Onboarding & User Guide

**Product:** Spark RepairDesk  
**Document:** Business Portal User Guide  
**Release:** v1.0.0  
**Audience:** Business owners, branch managers and authorized staff  
**Publisher:** Spark Stack International Tech Firm  
**Last updated:** 14 December 2026

---

## 1. Welcome to Spark RepairDesk

Spark RepairDesk is a business workspace for phone repair shops and electronics retailers. It brings repair operations, retail sales, inventory, suppliers, customers, staff, branches and business finances into one tenant-isolated workspace.

Each business operates in its own workspace. Staff access is controlled by their assigned role and branch permissions. A user should only see and perform actions that their business role permits.

This guide explains the intended day-to-day workflows and the current operating boundaries of the v1.0.0 business portal.

### What the portal helps you manage

- Repair intake, diagnosis, estimates, approvals and repair progress.
- Retail point-of-sale transactions and receipts.
- Products, branch stock, stock transfers and purchasing.
- Suppliers, customers and customer service history.
- Expenses, supplier balances and branch cash-up.
- Branches, staff access and role-based permissions.
- Subscription plans, billing and optional add-ons.
- Business notifications and support.

> **Important release note:** The public customer repair-tracking page is not yet production-active. Do not promise customers that a ticket number or tracking link will provide live tracking until Spark RepairDesk announces that the secure tracking feature has been enabled. Staff can continue to manage repair progress inside the business portal.

---

## 2. Before you begin

Prepare the following information before onboarding:

- The registered or trading name of the business.
- A business phone number and email address.
- The primary business location and branch details.
- The owner or administrator's sign-in email.
- The names, phone numbers and work emails of staff who need access.
- A list of products, common repair parts and suppliers, if you intend to configure stock immediately.
- The plan and billing option selected for the business.

Use an email address that the business owner can access. Never share passwords, one-time codes or payment credentials with staff or support personnel.

## 3. Create and access your business workspace

1. Open the official Spark RepairDesk application using the link supplied by Spark Stack International Tech Firm.
2. Choose the available sign-in or registration option and authenticate using the account invited or registered for your business.
3. Complete the business onboarding details requested in the portal.
4. Confirm the business profile and primary branch information.
5. Review the subscription or trial information shown for the workspace.
6. Once access is granted, open the business dashboard.

If you cannot sign in, confirm that you are using the invited email address. Ask the business owner or authorized administrator to check your invitation and access status. Do not create a second business workspace to work around an invitation problem.

### First-time setup checklist

- [ ] Confirm the business name and contact information.
- [ ] Confirm the primary branch and its location.
- [ ] Review the owner account and authorized administrators.
- [ ] Add staff members and assign the least access they need.
- [ ] Configure products, services and opening stock.
- [ ] Add suppliers and customer records as needed.
- [ ] Review subscription, billing and add-on requirements.
- [ ] Train staff before recording real sales or repair jobs.

---

## 4. Understanding the dashboard and navigation

The dashboard is the starting point for daily work. Use the navigation available to your account to open the relevant business area. The modules visible to a user can vary according to role, branch assignment and subscription entitlements.

Use the dashboard to orient yourself before starting work:

- Check the business and branch context selected for the session.
- Review available operational summaries and outstanding work.
- Open the relevant module rather than recording the same activity in multiple places.
- Check notifications for updates or actions that require attention.

If a module or action is unavailable, it may be outside your role, branch scope or current plan. Ask the business owner or administrator to review access before assuming that the feature is broken.

---

## 5. Customers

The customer directory helps staff identify customers and review their relationship with the business.

### Add or find a customer

1. Open the Customers area.
2. Search by customer name or phone number before creating a new record.
3. If the customer does not already exist, choose the add-customer action.
4. Enter the customer's name and a valid contact number. Add other requested contact details only when necessary.
5. Save the record and confirm that it belongs to the correct business.

Use an existing customer record when creating a repair ticket or recording a sale. This keeps the customer's service and transaction history together.

**Privacy:** Collect only information needed to serve the customer. Do not store device PINs, passwords, unlock patterns or other authentication secrets in customer notes or repair descriptions.

---

## 6. Repair jobs and workshop operations

The repair workflow provides a record of the device, reported fault, diagnosis, estimate, work progress and collection.

### 6.1 Receive a device

1. Open the Repairs or Workshop area.
2. Start a new repair ticket.
3. Select an existing customer or create a customer record.
4. Record the device category, make/model and serial or IMEI only where required.
5. Describe the fault reported by the customer.
6. Record visible condition and accessories received.
7. Select the correct branch and save the ticket.
8. Confirm the generated ticket reference and the customer/device details.

Record the device condition accurately at intake. Do not record a device PIN, password or unlock credential.

### 6.2 Diagnose and quote

1. Open the repair ticket.
2. Record diagnostic findings and recommended work.
3. Prepare the estimate or quotation.
4. Move the ticket to the customer-approval stage using the available workflow.
5. Record the customer's approval or decline before repair work begins.

Do not begin chargeable work on an estimate that has not been approved. If the customer declines, use the appropriate declined or cancelled outcome and follow the business's device-return procedure.

### 6.3 Assign and complete the repair

A permitted manager or dispatcher assigns the ticket to an eligible technician. Technicians should work only on tickets assigned to them and within their authorized branch.

The standard repair lifecycle is:

**Received → Diagnosing → Awaiting approval → Awaiting parts → In repair → Quality check → Ready → Collected**

Other possible outcomes include **Declined**, **Cancelled** and **Unrepairable**.

- Record diagnosis and work notes in the ticket.
- Request or allocate required parts through the approved inventory workflow.
- Record parts consumed against the repair.
- Update the ticket status when the work genuinely reaches the next stage.
- Complete quality control before marking the device ready.
- Record collection using the available collection workflow.

A failed quality check should return the device to repair. Do not mark a device ready until the required quality check has passed.

### 6.4 Repair history and customer communication

Use the ticket's status and activity history as the internal source of truth. Share only information that the business is authorized to disclose. Until live public tracking is formally enabled, give customers progress updates through the business's approved communication channel.

---

## 7. Retail point of sale (POS)

Use POS to record sales of products and accessories.

1. Open the POS area and confirm the correct branch.
2. Find or scan the product and enter the quantity.
3. Review the product, quantity, price and any permitted discount.
4. Confirm that stock is available.
5. Select the payment method supported for the transaction.
6. For split tender, record each payment portion accurately.
7. Confirm the transaction and wait for the system to complete it.
8. Open, print or save the generated receipt.

Payment methods may include cash and M-Pesa recording, subject to the options enabled for the business. When recording a payment reference, enter the reference accurately.

**Important:** A customer screenshot, payment prompt, redirect or typed transaction reference is not by itself proof that money has reached the merchant account. Follow the business's payment verification procedure. Never record a payment as received merely because a customer says it was sent.

### Receipts

A receipt is the transaction record for the customer and the business. Check the branch, items, quantities, totals and payment details before handing it over. If the receipt is missing or incorrect, do not create a second sale to compensate. Ask an authorized manager to inspect the original transaction.

---

## 8. Inventory and stock control

Inventory is branch-aware. Stock received, sold, consumed, transferred or adjusted should have a traceable movement record.

### 8.1 Products

1. Open Products or Inventory.
2. Add the product with its name, SKU or barcode where applicable, cost and selling price.
3. Set the appropriate reorder threshold.
4. Save and verify the product record.

Avoid creating duplicate products for the same item. Use consistent SKU conventions across branches.

### 8.2 Receive stock

Stock should be received through the appropriate purchase or receiving workflow. A purchase order alone does not mean that stock has arrived.

1. Select the supplier and receiving branch.
2. Open the relevant purchase order or receiving workflow.
3. Enter the quantities actually delivered.
4. Record invoice or delivery references and any discrepancies.
5. Confirm the receipt.
6. Verify that the branch stock balance reflects the received quantity.

Partial deliveries should be recorded as partial receipts. Do not mark goods as received if they have not physically arrived.

### 8.3 Stock transfers

Use the transfer workflow when moving stock between branches.

- Confirm the source and destination branches.
- Check the quantity available at the source.
- Record dispatch through the authorized workflow.
- Confirm receipt at the destination branch.
- Investigate discrepancies rather than manually changing quantities.

### 8.4 Stock adjustments

Only authorized staff should make stock adjustments. Record a clear reason and supporting evidence. Never use an adjustment to conceal an unrecorded sale, missing stock or an incorrect transfer.

---

## 9. Suppliers and purchasing

Supplier records support purchase orders, goods receiving and payable tracking.

### Add a supplier

1. Open Suppliers.
2. Add the supplier's business name and relevant contact information.
3. Save the record and check for duplicates.

### Create and receive a purchase order

1. Select the supplier.
2. Select the branch that will receive the goods.
3. Add products, ordered quantities and unit costs.
4. Review and save the purchase order.
5. When goods arrive, receive the actual quantities delivered.
6. Record invoice/delivery references and discrepancies.
7. Confirm the receipt and review the updated stock and supplier balance.

A purchase order does not increase stock or create a payable until goods are received. The supplier payable is based on goods actually received, not simply the amount ordered.

### Record a supplier payment

Authorized owners, administrators, branch managers or accountants can record supplier payments, subject to branch permissions. Enter the amount, payment method and reference accurately. Do not record a payment greater than the outstanding supplier balance.

Supplier credit/debit notes and purchase-order cancellation controls may not be available in this release. Use the supported workflow and contact support for cases that require those adjustments.

---

## 10. Expenses, finance and cash-up

The Finance area provides operational visibility. It should not be treated as a substitute for audited accounting records.

### 10.1 Record an expense

1. Open Finance or Expenses.
2. Select the correct branch and expense category.
3. Enter the amount, date, payment method and reference where applicable.
4. Add a concise description and supporting information.
5. Save and confirm the entry.

Only authorized roles should record expenses. Correct errors through the approved adjustment process; do not attempt to delete financial history.

### 10.2 Understand the reported figures

The finance workspace can report retail POS activity, refunds, estimated cost of goods sold, gross profit, recorded operating expenses, supplier payables and cash sessions.

- **Gross POS sales:** sale totals recorded in the selected period.
- **Refunds:** recorded sale returns.
- **Net POS sales:** gross POS sales less refunds.
- **Cost of goods sold:** estimated product cost for sold quantities, adjusted for qualifying returned stock.
- **Gross profit:** net POS sales less estimated cost of goods sold.
- **Operating expenses:** expenses recorded in the period.
- **Trading result:** gross profit less recorded operating expenses.

The trading result is an operational estimate, not audited net profit. It may exclude taxes, depreciation, payroll accruals, repair labour revenue and other accounting adjustments. Repair estimates are not the same as collected revenue.

### 10.3 Cash drawer sessions

At the start of a cash session, record the physical opening float. At the end of the session, count the physical cash and close the session using the available cash-up workflow.

Expected cash is calculated as:

**Opening float + cash receipts − cash refunds − cash expenses**

The cash variance is:

**Physical cash counted − expected cash**

Perform cash-up at a controlled end-of-day point. Review the variance and investigate differences. Do not alter a closed session to force the figures to match.

---

## 11. Branches

A business can operate more than one branch where its plan and account configuration allow it.

Owners and authorized managers should:

1. Create the branch with its correct name and location.
2. Assign the appropriate manager and staff.
3. Confirm branch access for each user.
4. Maintain branch-specific stock and operating records.
5. Review branch activity and consolidated reports only where permitted.

Always confirm the active branch before creating a repair ticket, sale, expense, stock receipt or transfer. Branch permissions are enforced independently of what appears in the browser.

---

## 12. Staff, roles and permissions

Give each staff member an individual account. Do not share one cashier, technician or owner login among multiple people.

Typical role responsibilities are:

| Role | Typical responsibilities |
|---|---|
| Owner | Full business administration and business-wide oversight |
| Branch manager | Authorized branch operations and reports |
| Receptionist | Customer intake and repair ticket creation |
| Technician | Assigned repairs, diagnosis, parts requests and repair updates |
| Cashier | POS, receipts and payment recording |
| Storekeeper | Stock, receiving and transfers |
| Accountant | Financial records and reports |

The exact actions available depend on configured granular permissions and branch membership. Role names alone do not grant access to every action.

### Staff access good practice

- Invite staff using their own work email.
- Assign the minimum permissions required for the job.
- Restrict staff to the branches where they work.
- Review access when responsibilities change.
- Revoke access promptly when a staff member leaves.
- Never share passwords or verification codes.

---

## 13. Notifications

Use the portal's notification area and preferences, where available, to review operational messages and choose the notifications relevant to your work.

Notifications are intended to help users notice events requiring attention. They do not replace checking the underlying repair ticket, sale, stock movement, payment or subscription record.

If an expected notification does not appear:
1. Open the relevant record and confirm that the event was saved.
2. Check the notification area and any available preference settings.
3. Confirm that the user has access to the relevant branch and module.
4. Ask the business administrator or Spark RepairDesk support to investigate if the issue continues.

Do not assume a payment, repair status or stock movement succeeded solely because a notification appeared.

---

## 14. Subscription, billing and add-ons

Subscription controls determine the plan and optional services available to the business workspace. The current checkout presents the available packs, billing period and eligible add-ons.

### 14.1 Choose a plan

Review the plan descriptions and included limits before checkout. The **Growth** package is highlighted as the recommended option in the current plan presentation. The recommended label is guidance; choose the package that matches the business's actual branch, staff and usage needs.

Where annual billing is offered, the annual price includes the equivalent of two months free compared with paying the monthly rate for twelve months. Review the exact amount displayed in the portal before proceeding.

### 14.2 Add-ons

Add-ons are selected separately from the base subscription.

1. Review the available add-on description and whether it is recurring or one-time.
2. Select the required add-on and enter the quantity where quantity is requested.
3. Review the resulting invoice/checkout amount before payment.
4. Do not purchase duplicate add-ons to retry a payment that is still awaiting verification.

Recurring add-ons are intended to activate once for the subscription and renew according to their billing terms. One-time services are non-recurring and should not be treated as a monthly subscription.

### 14.3 Pay using the payment link

The current payment process uses an Xdigitex payment link:

1. Select the plan or add-ons and review the invoice.
2. Open the payment link provided by the portal.
3. Complete payment using a method offered on the Xdigitex checkout.
4. Keep the transaction reference supplied after payment.
5. Return to the business portal and submit the requested reference or payment details.
6. Allow the platform/founder reconciliation process to verify the transaction against the merchant payment history.

**Payment verification is manual in the current workflow.** A redirect to the portal, screenshot, customer-entered reference or payment claim does not automatically prove settlement. Subscription or add-on activation may remain pending until the transaction is verified.

### 14.4 Subscription and add-on reconciliation

The platform reconciliation process distinguishes the base subscription from add-on purchases. Do not assume that paying for an add-on has also paid the subscription invoice, or vice versa. If a payment remains pending, provide the transaction reference and invoice details to the authorized support channel rather than submitting repeated payments.

Keep payment references and receipts for your business records. Do not send API keys, passwords, card details or one-time codes to support.

---

## 15. Customer-facing repair tracking

The secure public tracking feature is not enabled for production use in this release. The older public tracking page is informational and must not be described as live ticket tracking.

Until an official activation notice is issued:

- Customers should contact the business through its normal approved channel for repair updates.
- Staff should check the repair ticket inside the authenticated business portal.
- Do not publish private customer or device information through an unofficial tracking page.
- Do not promise that a ticket number alone can reveal live repair status.

This section will be updated when the secure token-based tracking flow has passed production migration, configuration and end-to-end security tests.

---

## 16. Support and troubleshooting

### I cannot sign in
- Confirm the email address is the one registered or invited.
- Check for an expired or already-used invitation.
- Ask the business owner or administrator to verify your membership.
- Contact support if access still fails.

### I cannot see a module or action
- Confirm the selected business and branch.
- Check your assigned role and permissions.
- Ask an owner or administrator to review access.
- Check whether the subscription plan includes the feature.

### A sale, repair or stock action failed
- Do not repeat the action immediately if you are unsure whether it completed.
- Refresh and inspect the relevant record first.
- Check the transaction, ticket or stock movement history.
- If the record is missing or inconsistent, contact an authorized manager/support with the date, branch and non-sensitive reference.

### A payment is pending
- Keep the Xdigitex transaction reference and invoice reference.
- Check whether the payment is visible in the payment provider's merchant history.
- Wait for authorized reconciliation.
- Do not submit another payment simply to clear the pending status.

### A receipt did not appear
- Check the original sale in POS before attempting anything else.
- Ask a manager to inspect the transaction.
- Never create a duplicate sale just to generate another receipt.

### Stock or supplier balances look incorrect
- Review the relevant receipt, transfer, sale, return or supplier payment record.
- Do not directly overwrite stock quantities or financial balances.
- Escalate the discrepancy with its record reference and supporting evidence.

When contacting support, include the business name, branch, approximate time, affected module and a non-sensitive record reference. Do not include passwords, payment credentials, customer identity documents, device unlock information or access tokens.

---

## 17. Security and responsible use

Every user is responsible for protecting business and customer information.

- Use individual accounts and strong, unique passwords.
- Never share sign-in codes or passwords.
- Lock devices when leaving the counter or workshop.
- Collect only customer data required for the service.
- Never request or store device PINs, passwords or unlock credentials.
- Verify payments through the authorized merchant process.
- Keep receipts and transaction references for reconciliation.
- Record stock movements and financial corrections through supported workflows.
- Report suspected unauthorized access immediately.
- Do not export, disclose or use another business's information.

Spark RepairDesk uses tenant and branch authorization controls. Users must not attempt to bypass them by changing IDs, URLs or request parameters.

---

## 18. Daily operating checklist

### Opening
- [ ] Sign in using your own account.
- [ ] Confirm the active business and branch.
- [ ] Review outstanding repair tickets and notifications.
- [ ] Confirm opening cash float where cash sessions are used.
- [ ] Check critical stock availability.

### During the day
- [ ] Record every repair intake in the repair workflow.
- [ ] Obtain customer approval before chargeable repair work.
- [ ] Record sales in POS and issue the generated receipt.
- [ ] Record stock receipts, transfers and parts consumption through their workflows.
- [ ] Record customer payments accurately and follow verification rules.
- [ ] Keep customer and device information private.

### Closing
- [ ] Complete or hand over outstanding repair tickets.
- [ ] Review sales, refunds and expenses.
- [ ] Close the cash session and investigate any variance.
- [ ] Confirm goods received and transfers are correctly recorded.
- [ ] Sign out of shared or public devices.

---

## 19. Release boundaries and feature availability

This guide describes the v1.0.0 business portal and its documented workflows. Availability can depend on plan entitlements, permissions, branch membership and production activation.

The following limitations must be understood:

- Public live repair tracking is not production-active.
- Xdigitex payment verification is manual; a customer-submitted reference is not automatic settlement confirmation.
- Finance figures are operational estimates and are not audited accounting statements.
- Repair estimates must not be counted as collected repair revenue.
- Supplier credit/debit notes and purchase-order cancellation controls are not currently documented as available workflows.
- SMS/WhatsApp automation and related messaging charges should only be represented as available when enabled and confirmed by Spark RepairDesk.
- Production readiness of a workflow must be based on successful end-to-end acceptance, not merely the existence of a screen or database function.

Spark RepairDesk may update this guide as new capabilities are activated. Always follow the latest in-app instructions and official release notices.

---

## 20. Glossary

| Term | Meaning |
|---|---|
| Tenant | The isolated business workspace |
| Branch | A physical business location within a tenant |
| Repair ticket | The record of a device received for service |
| POS | Point of sale for retail transactions |
| Stock movement | A traceable change to inventory quantity |
| Purchase order | A request/order for goods from a supplier |
| Goods receipt | The record of goods actually delivered and received |
| Supplier payable | The outstanding amount owed for received goods |
| Cash session | A branch cash drawer period from opening float to close |
| Add-on | An optional paid service or capacity separate from the base plan |
| Reconciliation | Matching a claimed payment to confirmed merchant transaction records |

---

**Spark RepairDesk**  
A business operations platform by **Spark Stack International Tech Firm**.

For official onboarding, account access or product support, use the support contact provided by Spark Stack International Tech Firm in your business onboarding communication.
