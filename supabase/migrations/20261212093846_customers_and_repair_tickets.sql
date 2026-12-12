-- Persistent customer directory and repair intake.
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 2 and 120),
  phone text not null,
  email text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, phone)
);
create index customers_tenant_name_idx on public.customers(tenant_id, full_name);

create table public.repair_tickets (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  branch_id uuid not null,
  customer_id uuid not null,
  ticket_number text not null,
  device_type text not null check (length(trim(device_type)) between 2 and 80),
  brand text,
  model text,
  serial_or_imei text,
  reported_fault text not null check (length(trim(reported_fault)) between 3 and 2000),
  device_condition text,
  accessories text,
  diagnosis text,
  estimate_amount numeric(12,2) check (estimate_amount is null or estimate_amount >= 0),
  approved_at timestamptz,
  assigned_to uuid,
  status text not null default 'received' check (status in ('received','diagnosing','awaiting_approval','awaiting_parts','in_repair','quality_check','ready','collected','declined','cancelled','unrepairable')),
  warranty_days integer not null default 0 check (warranty_days between 0 and 3650),
  received_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, id),
  unique (tenant_id, ticket_number),
  foreign key (tenant_id, branch_id) references public.branches(tenant_id,id),
  foreign key (tenant_id, customer_id) references public.customers(tenant_id,id),
  foreign key (tenant_id, assigned_to) references public.tenant_members(tenant_id,user_id)
);
create index repair_tickets_branch_status_idx on public.repair_tickets(tenant_id,branch_id,status,created_at desc);
create index repair_tickets_customer_idx on public.repair_tickets(tenant_id,customer_id,created_at desc);

create table public.repair_ticket_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  branch_id uuid not null,
  ticket_id uuid not null,
  from_status text,
  to_status text not null check (to_status in ('received','diagnosing','awaiting_approval','awaiting_parts','in_repair','quality_check','ready','collected','declined','cancelled','unrepairable')),
  note text,
  changed_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (tenant_id,branch_id) references public.branches(tenant_id,id),
  foreign key (tenant_id,ticket_id) references public.repair_tickets(tenant_id,id)
);
create index repair_ticket_events_ticket_idx on public.repair_ticket_events(tenant_id,ticket_id,created_at);

create or replace function private.can_manage_repairs(p_tenant_id uuid, p_branch_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists (
   select 1 from public.tenant_members tm
   where tm.tenant_id=p_tenant_id and tm.user_id=(select auth.uid())
   and tm.status='active'
   and tm.role in ('owner','admin','branch_manager','receptionist','technician')
   and (
     tm.role in ('owner','admin')
     or exists(select 1 from public.branch_memberships bm where bm.tenant_id=p_tenant_id and bm.branch_id=p_branch_id and bm.user_id=tm.user_id)
   )
 );
$$;
revoke all on function private.can_manage_repairs(uuid,uuid) from public, anon;
grant execute on function private.can_manage_repairs(uuid,uuid) to authenticated;

alter table public.customers enable row level security;
alter table public.repair_tickets enable row level security;
alter table public.repair_ticket_events enable row level security;
alter table public.customers force row level security;
alter table public.repair_tickets force row level security;
alter table public.repair_ticket_events force row level security;

grant select, insert, update on public.customers to authenticated;
grant select, insert on public.repair_tickets to authenticated;
grant select, insert on public.repair_ticket_events to authenticated;

create policy "Staff can read tenant customers" on public.customers for select to authenticated
using ((select private.is_tenant_member(tenant_id)));
create policy "Repair staff can add customers" on public.customers for insert to authenticated
with check ((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','receptionist'])));
create policy "Managers can update customers" on public.customers for update to authenticated
using ((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','receptionist'])))
with check ((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','receptionist'])));

create policy "Staff can read accessible repair tickets" on public.repair_tickets for select to authenticated
using ((select private.can_access_branch(tenant_id,branch_id)));
create policy "Repair staff can create tickets" on public.repair_tickets for insert to authenticated
with check (
  received_by=(select auth.uid())
  and (select private.can_manage_repairs(tenant_id,branch_id))
  and (assigned_to is null or exists (
    select 1 from public.tenant_members tm where tm.tenant_id=repair_tickets.tenant_id
      and tm.user_id=repair_tickets.assigned_to and tm.status='active' and tm.role='technician'
  ))
);
create policy "Staff can read accessible ticket events" on public.repair_ticket_events for select to authenticated
using ((select private.can_access_branch(tenant_id,branch_id)));
create policy "Repair staff can add ticket events" on public.repair_ticket_events for insert to authenticated
with check (
  changed_by=(select auth.uid())
  and (select private.can_manage_repairs(tenant_id,branch_id))
  and exists(select 1 from public.repair_tickets t where t.id=ticket_id and t.tenant_id=repair_ticket_events.tenant_id and t.branch_id=repair_ticket_events.branch_id)
);

create or replace function public.create_repair_ticket(
  p_tenant_id uuid, p_branch_id uuid, p_customer_name text, p_customer_phone text,
  p_device_type text, p_brand text, p_model text, p_serial_or_imei text,
  p_reported_fault text, p_device_condition text default null, p_accessories text default null
) returns uuid language plpgsql security invoker set search_path = ''
as $$
declare v_customer_id uuid; v_ticket_id uuid; v_ticket_number text; v_count bigint;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if not private.can_manage_repairs(p_tenant_id,p_branch_id) then raise exception 'Branch access denied' using errcode='42501'; end if;
 if length(trim(coalesce(p_customer_name,''))) < 2 or length(trim(coalesce(p_customer_phone,''))) < 7 then
   raise exception 'Valid customer name and phone are required' using errcode='22023';
 end if;
 insert into public.customers(tenant_id,full_name,phone)
 values(p_tenant_id,trim(p_customer_name),trim(p_customer_phone))
 on conflict (tenant_id,phone) do update set full_name=excluded.full_name, updated_at=now()
 returning id into v_customer_id;
 select count(*)+1 into v_count from public.repair_tickets where tenant_id=p_tenant_id and created_at::date=current_date;
 v_ticket_number := 'SR-' || to_char(current_date,'YYMMDD') || '-' || lpad(v_count::text,3,'0');
 insert into public.repair_tickets(tenant_id,branch_id,customer_id,ticket_number,device_type,brand,model,serial_or_imei,reported_fault,device_condition,accessories,received_by)
 values(p_tenant_id,p_branch_id,v_customer_id,v_ticket_number,trim(p_device_type),nullif(trim(coalesce(p_brand,'')),''),nullif(trim(coalesce(p_model,'')),''),nullif(trim(coalesce(p_serial_or_imei,'')),''),trim(p_reported_fault),nullif(trim(coalesce(p_device_condition,'')),''),nullif(trim(coalesce(p_accessories,'')),''),auth.uid())
 returning id into v_ticket_id;
 insert into public.repair_ticket_events(tenant_id,branch_id,ticket_id,to_status,changed_by,note)
 values(p_tenant_id,p_branch_id,v_ticket_id,'received',auth.uid(),'Ticket received');
 return v_ticket_id;
end;
$$;
revoke all on function public.create_repair_ticket(uuid,uuid,text,text,text,text,text,text,text,text,text) from public, anon;
grant execute on function public.create_repair_ticket(uuid,uuid,text,text,text,text,text,text,text,text,text) to authenticated;

comment on table public.customers is 'Tenant-owned customer directory; phone is unique within a tenant.';
comment on table public.repair_tickets is 'Persistent repair intake and workflow records; branch scoped and tenant isolated.';
comment on table public.repair_ticket_events is 'Append-only repair ticket status and activity history.';
