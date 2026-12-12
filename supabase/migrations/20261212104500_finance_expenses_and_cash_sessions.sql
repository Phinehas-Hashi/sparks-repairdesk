-- Finance: branch-scoped expenses and atomic daily cash reconciliation.
create table public.expenses (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete cascade, branch_id uuid not null references public.branches(id),
 category text not null check (length(trim(category)) between 2 and 80), description text not null check (length(trim(description)) between 2 and 500),
 amount numeric(12,2) not null check (amount > 0), payment_method text not null check (payment_method in ('cash','mpesa','card','bank_transfer')),
 reference text, expense_date timestamptz not null default now(), notes text, recorded_by uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create table public.cash_sessions (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete cascade, branch_id uuid not null references public.branches(id),
 opened_by uuid not null references auth.users(id), opened_at timestamptz not null default now(), opening_float numeric(12,2) not null default 0 check (opening_float>=0),
 closed_by uuid references auth.users(id), closed_at timestamptz, cash_sales numeric(12,2), cash_refunds numeric(12,2), cash_expenses numeric(12,2),
 expected_cash numeric(12,2), counted_cash numeric(12,2), variance numeric(12,2), closing_notes text, created_at timestamptz not null default now(),
 check ((closed_at is null and closed_by is null and expected_cash is null and counted_cash is null and variance is null) or (closed_at is not null and closed_by is not null and expected_cash is not null and counted_cash is not null and variance is not null))
);
create unique index cash_sessions_one_open_per_branch on public.cash_sessions(tenant_id,branch_id) where closed_at is null;
create index expenses_tenant_branch_date_idx on public.expenses(tenant_id,branch_id,expense_date desc);
create index cash_sessions_tenant_branch_opened_idx on public.cash_sessions(tenant_id,branch_id,opened_at desc);
alter table public.expenses enable row level security; alter table public.expenses force row level security;
alter table public.cash_sessions enable row level security; alter table public.cash_sessions force row level security;
create policy expenses_branch_read on public.expenses for select to authenticated using (private.can_access_branch(tenant_id,branch_id));
create policy cash_sessions_branch_read on public.cash_sessions for select to authenticated using (private.can_access_branch(tenant_id,branch_id));
grant select on public.expenses,public.cash_sessions to authenticated;
revoke insert,update,delete on public.expenses,public.cash_sessions from anon,authenticated;
create or replace function public.record_repairdesk_expense(p_tenant_id uuid,p_branch_id uuid,p_category text,p_description text,p_amount numeric,p_method text,p_reference text default null,p_notes text default null,p_expense_date timestamptz default now()) returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid();v_role text;v_id uuid;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501';end if;
 select tm.role into v_role from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
 if v_role not in ('owner','admin','branch_manager','accountant') or not private.can_access_branch(p_tenant_id,p_branch_id) then raise exception 'Not authorized to record expenses' using errcode='42501';end if;
 if p_amount is null or p_amount<=0 or p_category is null or length(trim(p_category)) not between 2 and 80 or p_description is null or length(trim(p_description)) not between 2 and 500 or p_method not in ('cash','mpesa','card','bank_transfer') then raise exception 'Invalid expense details' using errcode='22023';end if;
 insert into public.expenses(tenant_id,branch_id,category,description,amount,payment_method,reference,notes,expense_date,recorded_by) values(p_tenant_id,p_branch_id,trim(p_category),trim(p_description),p_amount,p_method,left(p_reference,120),left(p_notes,1000),coalesce(p_expense_date,now()),v_user) returning id into v_id; return v_id;
end;$$;
create or replace function public.open_repairdesk_cash_session(p_tenant_id uuid,p_branch_id uuid,p_opening_float numeric default 0) returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid();v_role text;v_id uuid;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501';end if;
 select tm.role into v_role from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
 if v_role not in ('owner','admin','branch_manager','cashier') or not private.can_access_branch(p_tenant_id,p_branch_id) then raise exception 'Not authorized to open cash session' using errcode='42501';end if;
 if p_opening_float is null or p_opening_float<0 then raise exception 'Opening float cannot be negative' using errcode='22023';end if;
 insert into public.cash_sessions(tenant_id,branch_id,opened_by,opening_float) values(p_tenant_id,p_branch_id,v_user,p_opening_float) returning id into v_id; return v_id;
exception when unique_violation then raise exception 'A cash session is already open for this branch' using errcode='23505';
end;$$;
create or replace function public.close_repairdesk_cash_session(p_tenant_id uuid,p_session_id uuid,p_counted_cash numeric,p_notes text default null) returns table(session_id uuid,cash_sales numeric,cash_refunds numeric,cash_expenses numeric,expected_cash numeric,counted_cash numeric,variance numeric) language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid();v_role text;v_s public.cash_sessions%rowtype;v_sales numeric;v_refunds numeric;v_expenses numeric;v_expected numeric;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501';end if;
 select tm.role into v_role from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
 if v_role not in ('owner','admin','branch_manager','cashier','accountant') then raise exception 'Not authorized to close cash session' using errcode='42501';end if;
 if p_counted_cash is null or p_counted_cash<0 then raise exception 'Counted cash cannot be negative' using errcode='22023';end if;
 select * into v_s from public.cash_sessions cs where cs.id=p_session_id and cs.tenant_id=p_tenant_id and cs.closed_at is null for update;
 if not found or not private.can_access_branch(p_tenant_id,v_s.branch_id) then raise exception 'Open cash session not found' using errcode='P0002';end if;
 select coalesce(sum(sp.amount),0) into v_sales from public.sale_payments sp join public.sales s on s.id=sp.sale_id and s.tenant_id=sp.tenant_id where sp.tenant_id=p_tenant_id and s.branch_id=v_s.branch_id and sp.method='cash' and sp.created_at>=v_s.opened_at and sp.created_at<=now();
 select coalesce(sum(sr.refund_amount),0) into v_refunds from public.sale_returns sr where sr.tenant_id=p_tenant_id and sr.branch_id=v_s.branch_id and sr.refund_method='cash' and sr.created_at>=v_s.opened_at and sr.created_at<=now();
 select coalesce(sum(e.amount),0) into v_expenses from public.expenses e where e.tenant_id=p_tenant_id and e.branch_id=v_s.branch_id and e.payment_method='cash' and e.expense_date>=v_s.opened_at and e.expense_date<=now();
 v_expected:=v_s.opening_float+v_sales-v_refunds-v_expenses;
 update public.cash_sessions set closed_by=v_user,closed_at=now(),cash_sales=v_sales,cash_refunds=v_refunds,cash_expenses=v_expenses,expected_cash=v_expected,counted_cash=p_counted_cash,variance=p_counted_cash-v_expected,closing_notes=left(p_notes,1000) where id=v_s.id;
 return query select v_s.id,v_sales,v_refunds,v_expenses,v_expected,p_counted_cash,p_counted_cash-v_expected;
end;$$;
revoke all on function public.record_repairdesk_expense(uuid,uuid,text,text,numeric,text,text,text,timestamptz) from public,anon;
revoke all on function public.open_repairdesk_cash_session(uuid,uuid,numeric) from public,anon;
revoke all on function public.close_repairdesk_cash_session(uuid,uuid,numeric,text) from public,anon;
grant execute on function public.record_repairdesk_expense(uuid,uuid,text,text,numeric,text,text,text,timestamptz) to authenticated;
grant execute on function public.open_repairdesk_cash_session(uuid,uuid,numeric) to authenticated;
grant execute on function public.close_repairdesk_cash_session(uuid,uuid,numeric,text) to authenticated;