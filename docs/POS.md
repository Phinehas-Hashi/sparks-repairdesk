# Point of sale

The POS uses the RepairDesk tenant and branch boundary. It is available to owners, admins, branch managers, receptionists and cashiers; discounts are restricted to owners, admins and branch managers.

## Checkout
- Product prices and cost snapshots are read from the database, never accepted from the browser.
- Checkout accepts multiple payment lines (cash, M-Pesa, card and bank transfer).
- Partial payment is recorded as a customer balance; overpayment is rejected.
- Additional payments can be collected later against the outstanding balance, with the payment method and reference recorded.
- The database transaction locks branch stock, rejects insufficient quantities, records sale lines and payment lines, deducts stock and appends stock ledger movements.
- Each completed sale receives a unique receipt number.

## Returns
- Returns require a reason and are linked to original sale lines.
- Returned quantity cannot exceed the sold quantity less previous returns.
- The sale row is locked while a return is processed to prevent concurrent over-returns.
- Restocking is optional and, when selected, adds stock and an append-only stock movement.
- Refund amount cannot exceed the paid balance or the value of returned items. The refund method and reference are recorded; the system does not initiate external money transfers.

## Security
- Sales, line items, payment records, returns and return lines have forced RLS.
- Authenticated users can read only sales at branches they can access.
- Direct writes are revoked; checkout and return operations are narrow authenticated RPCs with tenant membership, role, branch and quantity checks.
- Receipt details are available only to authenticated staff with branch access. Public ticket tracking does not expose sales records.
