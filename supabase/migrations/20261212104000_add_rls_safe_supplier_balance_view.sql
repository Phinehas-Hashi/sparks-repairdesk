create or replace view public.supplier_balances with (security_invoker=true) as
select tenant_id,supplier_id,coalesce(sum(credit-debit),0)::numeric(12,2) as outstanding_balance
from public.supplier_ledger_entries
group by tenant_id,supplier_id;
grant select on public.supplier_balances to authenticated;
revoke all on public.supplier_balances from anon;