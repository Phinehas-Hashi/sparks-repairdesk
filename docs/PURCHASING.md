# Purchasing and Supplier Management

## Overview
Purchasing is branch-aware and tenant-isolated. Purchase orders do not change inventory or create a payable until goods are actually received.

## Workflow
1. An authorized owner, admin, branch manager or storekeeper creates a purchase order for one supplier and one receiving branch.
2. Each line snapshots the ordered quantity and unit cost. Orders may contain multiple products.
3. Goods are received against outstanding order lines. A receipt may be partial and may record the supplier invoice/delivery reference, actual unit cost and discrepancy notes.
4. Each received line creates a purchase_receipt stock movement and updates branch_stock in the same database transaction.
5. The purchase order becomes partially_received while any ordered quantity remains outstanding, otherwise received.
6. A supplier ledger credit is posted only for the value of goods actually received. A later supplier payment posts a debit and cannot exceed the outstanding balance.

## Records
- purchase_orders and purchase_order_items: order header and quantity/cost snapshots.
- goods_receipts and goods_receipt_items: immutable receipt and discrepancy evidence.
- supplier_ledger_entries: append-only payable ledger.
- stock_movements: stock receipt evidence linked by receipt reference and movement ID.

Supplier balances are calculated as ledger credits minus debits. They are not inferred from order totals, and an unpaid purchase is not treated as paid.

## Permissions
- Owners, admins, branch managers and storekeepers create orders and receive goods, subject to branch access.
- Owners, admins, branch managers and accountants record supplier payments, subject to branch access.
- Staff can read only purchase/receipt/ledger records for branches they can access.
- No direct authenticated writes to purchasing, receiving or supplier ledger tables. Database RPCs validate auth.uid(), active tenant membership, role and branch access.
- Supplier payments lock the supplier row while checking the payable balance to prevent concurrent overpayment.
- Stock is updated only through the atomic receiving RPC and append-only stock ledger.

## Important accounting notes
- A goods receipt records a supplier liability; it does not record cash paid.
- A supplier payment reduces the liability and records method/reference.
- The receipt item preserves actual unit cost at receipt time. The product catalogue cost is updated to the latest received unit cost; historical cost evidence remains in receipt and stock movement rows.
- Supplier credit/debit notes and purchase order cancellation UI are not yet implemented.
- No test purchase orders, receipts or payments have been seeded.
