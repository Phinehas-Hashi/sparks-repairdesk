# Finance, expenses and daily cash-up

## Scope
The finance workspace currently reports month-to-date retail POS activity, records operating expenses, displays supplier payables, and supports branch-level cash drawer sessions. Repair ticket estimates are not reported as collected revenue because repair payment collection has not yet been implemented.

## POS trading metrics
- Gross POS sales: sale totals recorded in the selected month.
- Refunds: recorded sale returns in the month.
- Net POS sales: gross POS sales less refunds.
- Cost of goods sold: sale-item cost snapshots less the original cost of returned quantities only when the returned stock is restocked.
- Gross profit: net POS sales less estimated COGS.
- Operating expenses: expenses recorded during the month.
- Trading result: gross profit less recorded operating expenses.

Trading result is an operational estimate, not audited net profit. It excludes taxes, depreciation, repair labour revenue, unpaid liabilities not recorded as expenses, payroll accruals and other accounting adjustments. No sales are inferred from repair estimates.

## Expenses
Expenses are append-only records created through a server-side RPC. Each entry is linked to a tenant, branch, actor, category, amount, payment method, date and optional reference. Only owners, admins, branch managers and accountants may record expenses; branch membership is enforced in the database.

## Cash sessions
- One open cash session per branch is enforced by a partial unique index.
- Opening records a physical cash float.
- Closing locks the session and snapshots cash POS receipts, cash refunds and cash expenses since opening.
- Expected cash = opening float + cash receipts - cash refunds - cash expenses.
- Variance = physical cash counted - expected cash.
- Sessions cannot be edited through direct table writes; the database RPC calculates and records the close atomically.

Cash-up should be performed after cash sales are paused for the branch. A sale or refund processed concurrently with closing may fall on either side of the close timestamp; the operator should close at a controlled end-of-day point.

## Security
Expenses and cash sessions use forced RLS and branch-scoped read policies. Authenticated clients have SELECT only; anon/public have no table privileges. Writes and state transitions are exposed only through RPCs that validate auth.uid(), active tenant membership, role and branch access. The service-role key is not used by browser code.
