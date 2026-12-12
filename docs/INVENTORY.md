# Inventory and spare-parts foundation

This stage adds a tenant-scoped product catalogue, supplier directory, per-branch balances, an append-only stock ledger, atomic branch transfers and repair-part allocations.

## Database objects
- `inventory_products`: tenant catalogue, SKU, category, unit, barcode, cost, selling price and reorder threshold.
- `inventory_suppliers`: tenant supplier contacts.
- `branch_stock`: current balance by tenant, branch and product. Direct writes are revoked.
- `stock_movements`: append-only signed ledger for receipts, adjustments, returns, repair usage and paired transfers.
- `repair_ticket_parts`: links consumed parts to repair tickets and their originating movement.

## Controlled operations
- `record_stock_movement`: receives stock, records positive/negative adjustments or returns; rejects a negative balance.
- `transfer_branch_stock`: moves stock atomically and creates matching transfer-out/transfer-in ledger rows with one transfer ID.
- `allocate_repair_part`: locks the repair ticket, validates branch/status/technician assignment, deducts stock and records the part usage in one transaction.

All three functions require an authenticated tenant member with the appropriate role and branch access. They use a fixed empty search path, validate the caller with database-side membership helpers, and are not executable by anon/PUBLIC. RLS is enabled and forced on every new table. The exposed tables have explicit grants because Supabase changed new-table Data API exposure defaults in 2026.

## Current scope and limitations
- Receiving is recorded as a stock movement with a supplier invoice/reference. Full purchase orders, supplier balances and payable accounting are a later finance/procurement stage.
- Transfer is an immediate paired dispatch/receipt operation, not a transit workflow. A future workflow can add dispatched/in-transit/received states and discrepancy handling.
- Product cost is captured on repair-part allocation; full weighted-average/FIFO costing and retail POS integration are not yet implemented.
- No demo inventory or customer records are seeded.

## Access
Product and supplier catalogues are tenant-scoped. Stock, movements and repair part allocations are branch-scoped. Owners/admins/branch managers/storekeepers manage stock. Technicians can allocate parts only to tickets assigned to them.

- `20261212100306_inventory_column_level_update_grants.sql` prevents product and supplier tenant identity fields from being changed through authenticated update APIs by granting updates only to business-editable columns.
