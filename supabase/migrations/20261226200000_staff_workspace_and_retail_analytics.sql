-- Milestones 5-6: retail analytics foundation and secure staff operations.
begin;

create table if not exists public.staff_tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  branch_id uuid not null,
  title text not null check (length(trim(title)) between 3 and 180),
  description text,
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','completed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  due_at timestamptz,
  assigned_to uuid not null references private.app_users(id),
  created_by uuid not null references private.app_users(id),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id,id),
  foreign key (tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict
);

create table if not exists public.staff_attendance (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  branch_id uuid not null,
  user_id uuid not null references private.app_users(id),
  clocked_in_at timestamptz not null default now(),
  clocked_out_at timestamptz,
  clock_in_note text,
  clock_out_note text,
  created_at timestamptz not null default now(),
  unique (tenant_id,id),
  foreign key (tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
  check (clocked_out_at is null or clocked_out_at >= clocked_in_at)
);
create unique index if not exists staff_attendance_one_open_shift_idx
  on public.staff_attendance(tenant_id,user_id) where clocked_out_at is null;
create index if not exists staff_attendance_branch_clock_idx
  on public.staff_attendance(tenant_id,branch_id,clocked_in_at desc);
create index if not exists staff_tasks_assignee_due_idx
  on public.staff_tasks(tenant_id,assigned_to,status,due_at);

create table if not exists public.workspace_activity_events (
  id bigint generated always as identity primary key,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  branch_id uuid,
  actor_user_id uuid references private.app_users(id),
  event_type text not null check (length(trim(event_type)) between 2 and 100),
  entity_type text not null check (length(trim(entity_type)) between 2 and 80),
  entity_id text,
  summary text not null check (length(trim(summary)) between 2 and 500),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata)='object'),
  created_at timestamptz not null default now(),
  foreign key (tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict
);
create index if not exists workspace_activity_tenant_created_idx
  on public.workspace_activity_events(tenant_id,created_at desc);
create index if not exists workspace_activity_branch_created_idx
  on public.workspace_activity_events(tenant_id,branch_id,created_at desc);

alter table public.staff_tasks enable row level security;
alter table public.staff_tasks force row level security;
alter table public.staff_attendance enable row level security;
alter table public.staff_attendance force row level security;
alter table public.workspace_activity_events enable row level security;
alter table public.workspace_activity_events force row level security;

drop policy if exists "Staff can read assigned tasks" on public.staff_tasks;
create policy "Staff can read assigned tasks" on public.staff_tasks
for select to authenticated using (
  assigned_to=(select private.current_app_user_id())
  and (select private.can_access_branch(tenant_id,branch_id))
  or (select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager']))
     and (select private.can_access_branch(tenant_id,branch_id))
);
drop policy if exists "Managers can update branch tasks" on public.staff_tasks;
create policy "Managers can update branch tasks" on public.staff_tasks
for update to authenticated using (
  (select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager']))
  and (select private.can_access_branch(tenant_id,branch_id))
) with check (
  (select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager']))
  and (select private.can_access_branch(tenant_id,branch_id))
);
drop policy if exists "Assignees can update own task status" on public.staff_tasks;
create policy "Assignees can update own task status" on public.staff_tasks
for update to authenticated using (
  assigned_to=(select private.current_app_user_id()) and (select private.can_access_branch(tenant_id,branch_id))
) with check (
  assigned_to=(select private.current_app_user_id()) and (select private.can_access_branch(tenant_id,branch_id))
);
drop policy if exists "Managers can assign branch tasks" on public.staff_tasks;
create policy "Managers can assign branch tasks" on public.staff_tasks
for insert to authenticated with check (
  (select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager']))
  and (select private.can_access_branch(tenant_id,branch_id))
  and exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id=staff_tasks.tenant_id and tm.user_id=staff_tasks.assigned_to
      and tm.status='active'
      and (tm.role in ('owner','admin') or exists (
        select 1 from public.branch_memberships bm
        where bm.tenant_id=staff_tasks.tenant_id and bm.branch_id=staff_tasks.branch_id and bm.user_id=staff_tasks.assigned_to
      ))
  )
);
drop policy if exists "Staff can read own attendance" on public.staff_attendance;
create policy "Staff can read own attendance" on public.staff_attendance
for select to authenticated using (
  user_id=(select private.current_app_user_id()) and (select private.can_access_branch(tenant_id,branch_id))
  or (select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager']))
     and (select private.can_access_branch(tenant_id,branch_id))
);
drop policy if exists "Staff can clock in to assigned branch" on public.staff_attendance;
create policy "Staff can clock in to assigned branch" on public.staff_attendance
for insert to authenticated with check (
  user_id=(select private.current_app_user_id())
  and (select private.is_tenant_member(tenant_id))
  and (select private.can_access_branch(tenant_id,branch_id))
);
drop policy if exists "Staff can close own attendance" on public.staff_attendance;
create policy "Staff can close own attendance" on public.staff_attendance
for update to authenticated using (
  user_id=(select private.current_app_user_id()) and (select private.can_access_branch(tenant_id,branch_id))
  or (select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager']))
     and (select private.can_access_branch(tenant_id,branch_id))
 ) with check (
  (user_id=(select private.current_app_user_id()) or (select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager'])))
  and (select private.can_access_branch(tenant_id,branch_id))
);
drop policy if exists "Managers can read branch activity" on public.workspace_activity_events;
create policy "Managers can read branch activity" on public.workspace_activity_events
for select to authenticated using (
  (select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager']))
  and (branch_id is null or (select private.can_access_branch(tenant_id,branch_id)))
  or actor_user_id=(select private.current_app_user_id()) and (branch_id is null or (select private.can_access_branch(tenant_id,branch_id)))
);

drop policy if exists "Members can append workspace activity" on public.workspace_activity_events;
create policy "Members can append workspace activity" on public.workspace_activity_events
for insert to authenticated with check (
  actor_user_id=(select private.current_app_user_id())
  and (select private.is_tenant_member(tenant_id))
  and (branch_id is null or (select private.can_access_branch(tenant_id,branch_id)))
);
revoke all on public.staff_tasks,public.staff_attendance,public.workspace_activity_events from anon;
grant select on public.staff_tasks,public.staff_attendance,public.workspace_activity_events to authenticated;
revoke insert,update,delete on public.staff_tasks,public.staff_attendance,public.workspace_activity_events from anon,authenticated;

create or replace function public.create_staff_task(
  p_tenant_id uuid,p_branch_id uuid,p_assigned_to uuid,p_title text,
  p_description text default null,p_priority text default 'normal',p_due_at timestamptz default null
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=private.current_app_user_id(); v_id uuid:=gen_random_uuid();
begin
  if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if not private.has_tenant_role(p_tenant_id,array['owner','admin','branch_manager'])
     or not private.can_access_branch(p_tenant_id,p_branch_id) then
    raise exception 'Manager access to this branch is required' using errcode='42501';
  end if;
  if not exists(select 1 from public.tenant_members tm
    where tm.tenant_id=p_tenant_id and tm.user_id=p_assigned_to and tm.status='active'
      and (tm.role in ('owner','admin') or exists (
        select 1 from public.branch_memberships bm
        where bm.tenant_id=p_tenant_id and bm.branch_id=p_branch_id and bm.user_id=p_assigned_to
      ))) then
    raise exception 'Assigned staff member is not active or is not assigned to this branch' using errcode='22023';
  end if;
  if length(trim(coalesce(p_title,''))) not between 3 and 180
     or p_priority not in ('low','normal','high','urgent') then
    raise exception 'Invalid task details' using errcode='22023';
  end if;
  insert into public.staff_tasks(id,tenant_id,branch_id,title,description,priority,due_at,assigned_to,created_by)
  values(v_id,p_tenant_id,p_branch_id,trim(p_title),left(nullif(trim(p_description),''),2000),p_priority,p_due_at,p_assigned_to,v_user);
  insert into public.workspace_activity_events(tenant_id,branch_id,actor_user_id,event_type,entity_type,entity_id,summary)
  values(p_tenant_id,p_branch_id,v_user,'task.created','staff_task',v_id::text,'Assigned a task to a staff member');
  return v_id;
end; $$;

create or replace function public.update_staff_task_status(
  p_tenant_id uuid,p_task_id uuid,p_status text
) returns void language plpgsql security definer set search_path='' as $$
declare v_user uuid:=private.current_app_user_id(); v_task public.staff_tasks%rowtype;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_status not in ('todo','in_progress','blocked','completed','cancelled') then
    raise exception 'Invalid task status' using errcode='22023';
  end if;
  select * into v_task from public.staff_tasks t
  where t.id=p_task_id and t.tenant_id=p_tenant_id for update;
  if not found or not private.can_access_branch(p_tenant_id,v_task.branch_id) then
    raise exception 'Task not found' using errcode='P0002';
  end if;
  if v_task.assigned_to<>v_user and not private.has_tenant_role(p_tenant_id,array['owner','admin','branch_manager']) then
    raise exception 'You may only update your assigned tasks' using errcode='42501';
  end if;
  update public.staff_tasks set status=p_status,
    completed_at=case when p_status='completed' then now() else null end,
    updated_at=now() where id=p_task_id and tenant_id=p_tenant_id;
  insert into public.workspace_activity_events(tenant_id,branch_id,actor_user_id,event_type,entity_type,entity_id,summary)
  values(p_tenant_id,v_task.branch_id,v_user,'task.status_changed','staff_task',p_task_id::text,'Changed task status to '||p_status);
end; $$;

create or replace function public.staff_clock_in(
  p_tenant_id uuid,p_branch_id uuid,p_note text default null
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=private.current_app_user_id(); v_id uuid:=gen_random_uuid();
begin
  if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if not exists(select 1 from public.tenant_members tm where tm.tenant_id=p_tenant_id
    and tm.user_id=v_user and tm.status='active')
    or not private.can_access_branch(p_tenant_id,p_branch_id) then
    raise exception 'You are not assigned to this branch' using errcode='42501';
  end if;
  insert into public.staff_attendance(id,tenant_id,branch_id,user_id,clock_in_note)
  values(v_id,p_tenant_id,p_branch_id,v_user,left(nullif(trim(p_note),''),500));
  insert into public.workspace_activity_events(tenant_id,branch_id,actor_user_id,event_type,entity_type,entity_id,summary)
  values(p_tenant_id,p_branch_id,v_user,'attendance.clocked_in','attendance',v_id::text,'Staff member clocked in');
  return v_id;
end; $$;

create or replace function public.staff_clock_out(p_tenant_id uuid,p_attendance_id uuid,p_note text default null)
returns void language plpgsql security definer set search_path='' as $$
declare v_user uuid:=private.current_app_user_id(); v_row public.staff_attendance%rowtype;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into v_row from public.staff_attendance a
  where a.id=p_attendance_id and a.tenant_id=p_tenant_id for update;
  if not found or (v_row.user_id<>v_user and not private.has_tenant_role(p_tenant_id,array['owner','admin','branch_manager']))
     or not private.can_access_branch(p_tenant_id,v_row.branch_id) then
    raise exception 'Attendance record not found or access denied' using errcode='42501';
  end if;
  if v_row.clocked_out_at is not null then raise exception 'This shift is already closed' using errcode='22023'; end if;
  update public.staff_attendance set clocked_out_at=now(),clock_out_note=left(nullif(trim(p_note),''),500)
  where id=p_attendance_id and tenant_id=p_tenant_id;
  insert into public.workspace_activity_events(tenant_id,branch_id,actor_user_id,event_type,entity_type,entity_id,summary)
  values(p_tenant_id,v_row.branch_id,v_user,'attendance.clocked_out','attendance',p_attendance_id::text,'Staff member clocked out');
end; $$;

create or replace view public.retail_branch_daily_summary
with (security_invoker=true) as
with return_totals as (
  select sr.tenant_id,sr.sale_id,
         coalesce(sum(sri.line_total),0)::numeric(14,2) as returned_value,
         coalesce(sum(sri.quantity*si.unit_cost) filter (where sr.restock),0)::numeric(14,2) as returned_cost,
         coalesce(sum(sr.refund_amount),0)::numeric(14,2) as refund_amount
  from public.sale_returns sr
  join public.sale_return_items sri on sri.tenant_id=sr.tenant_id and sri.return_id=sr.id
  join public.sale_items si on si.tenant_id=sri.tenant_id and si.id=sri.sale_item_id
  group by sr.tenant_id,sr.sale_id
), sale_costs as (
  select tenant_id,sale_id,
         coalesce(sum(quantity*unit_cost),0)::numeric(14,2) as cost_of_goods_sold
  from public.sale_items group by tenant_id,sale_id
)
select s.tenant_id,s.branch_id,(s.created_at at time zone 'Africa/Nairobi')::date as sale_date,
       count(*) filter (where s.status<>'refunded') as transaction_count,
       coalesce(sum(greatest(0,s.total_amount-
         case when s.subtotal>0 then coalesce(rt.returned_value,0)*(s.total_amount/s.subtotal)
              else coalesce(rt.returned_value,0) end)) filter (where s.status<>'refunded'),0)::numeric(14,2) as gross_sales,
       coalesce(sum(greatest(0,s.amount_paid-coalesce(rt.refund_amount,0))),0)::numeric(14,2) as amount_collected,
       coalesce(sum(s.discount_amount),0)::numeric(14,2) as discounts,
       coalesce(sum(greatest(0,sc.cost_of_goods_sold-coalesce(rt.returned_cost,0))),0)::numeric(14,2) as cost_of_goods_sold,
       coalesce(sum(greatest(0,s.total_amount-
         case when s.subtotal>0 then coalesce(rt.returned_value,0)*(s.total_amount/s.subtotal)
              else coalesce(rt.returned_value,0) end)
         -greatest(0,sc.cost_of_goods_sold-coalesce(rt.returned_cost,0))) filter (where s.status<>'refunded'),0)::numeric(14,2) as gross_margin
from public.sales s
left join sale_costs sc on sc.tenant_id=s.tenant_id and sc.sale_id=s.id
left join return_totals rt on rt.tenant_id=s.tenant_id and rt.sale_id=s.id
group by s.tenant_id,s.branch_id,(s.created_at at time zone 'Africa/Nairobi')::date;
revoke all on public.retail_branch_daily_summary from anon;
grant select on public.retail_branch_daily_summary to authenticated;

revoke all on function public.create_staff_task(uuid,uuid,uuid,text,text,text,timestamptz) from public,anon;
revoke all on function public.update_staff_task_status(uuid,uuid,text) from public,anon;
revoke all on function public.staff_clock_in(uuid,uuid,text) from public,anon;
create or replace function public.retail_analytics_start_date(p_days integer default 30)
returns date language sql stable security invoker set search_path='' as $function$
  select (now() at time zone 'Africa/Nairobi')::date
    - (greatest(1,least(90,coalesce(p_days,30)))-1);
$function$;
revoke all on function public.retail_analytics_start_date(integer) from public,anon;
grant execute on function public.retail_analytics_start_date(integer) to authenticated;

revoke all on function public.staff_clock_out(uuid,uuid,text) from public,anon;
grant execute on function public.create_staff_task(uuid,uuid,uuid,text,text,text,timestamptz) to authenticated;
grant execute on function public.update_staff_task_status(uuid,uuid,text) to authenticated;
grant execute on function public.staff_clock_in(uuid,uuid,text) to authenticated;
grant execute on function public.staff_clock_out(uuid,uuid,text) to authenticated;

comment on table public.workspace_activity_events is 'Append-only operational audit events. Writes are performed by controlled server-side database functions.';
comment on table public.staff_attendance is 'Branch-scoped staff clock records; timestamps are generated by the database server.';
commit;
