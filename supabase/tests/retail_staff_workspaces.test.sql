-- pgTAP regression coverage for retail analytics and staff operations.
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.staff_tasks'::regclass), 'staff_tasks enforces RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.staff_attendance'::regclass), 'staff_attendance enforces RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.workspace_activity_events'::regclass), 'workspace activity enforces RLS');
select ok(not has_table_privilege('anon','public.staff_tasks','SELECT'), 'anon cannot read staff tasks');
select ok(not has_table_privilege('anon','public.staff_attendance','SELECT'), 'anon cannot read attendance');
select ok(not has_table_privilege('anon','public.workspace_activity_events','SELECT'), 'anon cannot read activity');
select ok(not has_table_privilege('authenticated','public.staff_tasks','INSERT'), 'staff task writes require RPC');
select ok(not has_table_privilege('authenticated','public.staff_tasks','UPDATE'), 'staff task updates require RPC');
select ok(not has_table_privilege('authenticated','public.staff_attendance','INSERT'), 'attendance clock-in requires RPC');
select ok(not has_table_privilege('authenticated','public.staff_attendance','UPDATE'), 'attendance clock-out requires RPC');
select ok(not has_table_privilege('authenticated','public.workspace_activity_events','INSERT'), 'activity writes are controlled');
select ok(has_function_privilege('authenticated','public.create_staff_task(uuid,uuid,uuid,text,text,text,timestamp with time zone)','EXECUTE'), 'authenticated can assign tasks through guarded RPC');
select ok(has_function_privilege('authenticated','public.update_staff_task_status(uuid,uuid,text)','EXECUTE'), 'authenticated can update task status through guarded RPC');
select ok(has_function_privilege('authenticated','public.staff_clock_in(uuid,uuid,text)','EXECUTE'), 'authenticated can clock in through guarded RPC');
select ok(has_function_privilege('authenticated','public.staff_clock_out(uuid,uuid,text)','EXECUTE'), 'authenticated can clock out through guarded RPC');
select ok(has_function_privilege('authenticated','public.update_staff_member_access(uuid,uuid,text,uuid[])','EXECUTE'), 'authenticated can request staff access update through guarded RPC');
select ok(not has_function_privilege('anon','public.update_staff_member_access(uuid,uuid,text,uuid[])','EXECUTE'), 'anon cannot update staff access');
select ok(exists(select 1 from pg_views where schemaname='public' and viewname='retail_branch_daily_summary'), 'retail daily summary view exists');
select ok(exists(select 1 from pg_trigger where tgname='audit_retail_sales' and not tgisinternal), 'sales create events are audited');
select ok(exists(select 1 from pg_trigger where tgname='audit_retail_stock_movements' and not tgisinternal), 'stock movements are audited');
select ok(exists(select 1 from pg_trigger where tgname='audit_retail_purchase_orders' and not tgisinternal), 'purchase orders are audited');
select ok(exists(select 1 from pg_trigger where tgname='audit_retail_sale_returns' and not tgisinternal), 'sale returns are audited');
select ok(not has_table_privilege('anon','public.retail_branch_daily_summary','SELECT'), 'anon cannot read retail analytics');
select ok(exists(select 1 from information_schema.columns where table_schema='public' and table_name='sale_returns' and column_name='exchange_sale_id'), 'sale returns store their replacement sale link');
select ok(has_function_privilege('authenticated','public.link_sale_return_exchange(uuid,uuid,uuid)','EXECUTE'), 'authenticated can link an exchange through guarded RPC');
select ok(not has_function_privilege('anon','public.link_sale_return_exchange(uuid,uuid,uuid)','EXECUTE'), 'anon cannot link exchanges');

select * from finish();
rollback;
