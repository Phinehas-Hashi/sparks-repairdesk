create index expenses_recorded_by_idx on public.expenses(recorded_by);
create index cash_sessions_opened_by_idx on public.cash_sessions(opened_by);
create index cash_sessions_closed_by_idx on public.cash_sessions(closed_by);
create index sale_returns_tenant_branch_method_date_idx on public.sale_returns(tenant_id,branch_id,refund_method,created_at);
create index sale_payments_tenant_method_date_idx on public.sale_payments(tenant_id,method,created_at);