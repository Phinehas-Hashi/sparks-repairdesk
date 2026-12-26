-- Include cash repair payments in branch cash-up reconciliation.
begin;

create or replace function public.close_repairdesk_cash_session(
  p_tenant_id uuid,
  p_session_id uuid,
  p_counted_cash numeric,
  p_notes text default null
)
returns table(
  session_id uuid,
  cash_sales numeric,
  cash_refunds numeric,
  cash_expenses numeric,
  expected_cash numeric,
  counted_cash numeric,
  variance numeric
)
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.current_app_user_id();
  v_role text;
  v_session public.cash_sessions%rowtype;
  v_sales numeric;
  v_repair_cash numeric;
  v_refunds numeric;
  v_expenses numeric;
  v_expected numeric;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
  if v_role is null or v_role not in ('owner','admin','branch_manager','cashier','accountant') then
    raise exception 'Not authorized to close cash session' using errcode='42501';
  end if;
  if p_counted_cash is null or p_counted_cash<0 then
    raise exception 'Counted cash cannot be negative' using errcode='22023';
  end if;

  select * into v_session from public.cash_sessions cs
  where cs.id=p_session_id and cs.tenant_id=p_tenant_id and cs.closed_at is null
  for update;
  if not found or not private.can_access_branch(p_tenant_id,v_session.branch_id) then
    raise exception 'Open cash session not found' using errcode='P0002';
  end if;

  select coalesce(sum(sp.amount),0) into v_sales
  from public.sale_payments sp
  join public.sales s on s.id=sp.sale_id and s.tenant_id=sp.tenant_id
  where sp.tenant_id=p_tenant_id and s.branch_id=v_session.branch_id
    and sp.method='cash' and sp.created_at>=v_session.opened_at and sp.created_at<=now();

  select coalesce(sum(rp.amount),0) into v_repair_cash
  from public.repair_payments rp
  where rp.tenant_id=p_tenant_id and rp.branch_id=v_session.branch_id
    and rp.payment_method='cash' and rp.received_at>=v_session.opened_at and rp.received_at<=now();

  select coalesce(sum(sr.refund_amount),0) into v_refunds
  from public.sale_returns sr
  where sr.tenant_id=p_tenant_id and sr.branch_id=v_session.branch_id
    and sr.refund_method='cash' and sr.created_at>=v_session.opened_at and sr.created_at<=now();

  select coalesce(sum(e.amount),0) into v_expenses
  from public.expenses e
  where e.tenant_id=p_tenant_id and e.branch_id=v_session.branch_id
    and e.payment_method='cash' and e.expense_date>=v_session.opened_at and e.expense_date<=now();

  v_sales:=v_sales+v_repair_cash;
  v_expected:=v_session.opening_float+v_sales-v_refunds-v_expenses;
  update public.cash_sessions set closed_by=v_user,closed_at=now(),cash_sales=v_sales,
    cash_refunds=v_refunds,cash_expenses=v_expenses,expected_cash=v_expected,
    counted_cash=p_counted_cash,variance=p_counted_cash-v_expected,
    closing_notes=left(p_notes,1000)
  where id=v_session.id;

  return query select v_session.id,v_sales,v_refunds,v_expenses,v_expected,
    p_counted_cash,p_counted_cash-v_expected;
end;
$$;

revoke all on function public.close_repairdesk_cash_session(uuid,uuid,numeric,text) from public,anon;
grant execute on function public.close_repairdesk_cash_session(uuid,uuid,numeric,text) to authenticated;
comment on function public.close_repairdesk_cash_session(uuid,uuid,numeric,text) is
  'Closes a branch cash session and reconciles cash POS receipts plus repair cash payments, cash refunds and cash expenses.';

commit;
