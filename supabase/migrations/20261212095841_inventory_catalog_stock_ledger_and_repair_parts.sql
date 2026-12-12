-- Inventory catalogue, branch stock ledger, supplier directory and repair part allocation.
create table public.inventory_products (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete restrict,
 sku text not null, name text not null check(length(trim(name)) between 2 and 160), category text, description text,
 unit text not null default 'piece' check(unit in ('piece','set','pack','meter','bottle','other')), barcode text,
 cost_price numeric(12,2) not null default 0 check(cost_price>=0), selling_price numeric(12,2) not null default 0 check(selling_price>=0),
 reorder_level numeric(12,2) not null default 0 check(reorder_level>=0), is_active boolean not null default true,
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(tenant_id,sku), unique(tenant_id,id)
);
create table public.inventory_suppliers (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null references public.tenants(id) on delete restrict,
 name text not null check(length(trim(name)) between 2 and 160), phone text, email text, notes text,
 is_active boolean not null default true, created_at timestamptz not null default now(), unique(tenant_id,id)
);
create table public.branch_stock (
 tenant_id uuid not null, branch_id uuid not null, product_id uuid not null, quantity numeric(12,2) not null default 0 check(quantity>=0),
 updated_at timestamptz not null default now(), primary key(tenant_id,branch_id,product_id),
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
 foreign key(tenant_id,product_id) references public.inventory_products(tenant_id,id) on delete restrict
);
create table public.stock_movements (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null, branch_id uuid not null, product_id uuid not null,
 movement_type text not null check(movement_type in ('purchase_receipt','adjustment_in','adjustment_out','repair_use','return_in','transfer_in','transfer_out')),
 quantity_delta numeric(12,2) not null check(quantity_delta<>0), unit_cost numeric(12,2) check(unit_cost is null or unit_cost>=0),
 reference text, transfer_id uuid, repair_ticket_id uuid, notes text, performed_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
 foreign key(tenant_id,product_id) references public.inventory_products(tenant_id,id) on delete restrict,
 foreign key(tenant_id,repair_ticket_id) references public.repair_tickets(tenant_id,id) on delete restrict,
 check((movement_type in ('purchase_receipt','adjustment_in','return_in','transfer_in') and quantity_delta>0)
 or (movement_type in ('adjustment_out','repair_use','transfer_out') and quantity_delta<0))
);
create table public.repair_ticket_parts (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null, branch_id uuid not null, repair_ticket_id uuid not null,
 product_id uuid not null, quantity numeric(12,2) not null check(quantity>0), unit_cost numeric(12,2) not null check(unit_cost>=0),
 movement_id uuid not null unique references public.stock_movements(id) on delete restrict,
 added_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id) on delete restrict,
 foreign key(tenant_id,repair_ticket_id) references public.repair_tickets(tenant_id,id) on delete restrict,
 foreign key(tenant_id,product_id) references public.inventory_products(tenant_id,id) on delete restrict
);
create index inventory_products_tenant_name_idx on public.inventory_products(tenant_id,name);
create index branch_stock_branch_idx on public.branch_stock(tenant_id,branch_id);
create index stock_movements_product_created_idx on public.stock_movements(tenant_id,product_id,created_at desc);
create index stock_movements_branch_created_idx on public.stock_movements(tenant_id,branch_id,created_at desc);
create index repair_ticket_parts_ticket_idx on public.repair_ticket_parts(tenant_id,repair_ticket_id);
create index inventory_suppliers_tenant_name_idx on public.inventory_suppliers(tenant_id,name);
alter table public.inventory_products enable row level security;
alter table public.inventory_suppliers enable row level security;
alter table public.branch_stock enable row level security;
alter table public.stock_movements enable row level security;
alter table public.repair_ticket_parts enable row level security;
alter table public.inventory_products force row level security;
alter table public.inventory_suppliers force row level security;
alter table public.branch_stock force row level security;
alter table public.stock_movements force row level security;
alter table public.repair_ticket_parts force row level security;
create policy "Members can read inventory products" on public.inventory_products for select to authenticated using((select private.is_tenant_member(tenant_id)));
create policy "Inventory managers can create products" on public.inventory_products for insert to authenticated with check((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','storekeeper'])) and created_by=(select auth.uid()));
create policy "Inventory managers can update products" on public.inventory_products for update to authenticated using((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','storekeeper']))) with check((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','storekeeper'])));
create policy "Members can read suppliers" on public.inventory_suppliers for select to authenticated using((select private.is_tenant_member(tenant_id)));
create policy "Inventory managers can manage suppliers" on public.inventory_suppliers for all to authenticated using((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','storekeeper']))) with check((select private.has_tenant_role(tenant_id,array['owner','admin','branch_manager','storekeeper'])));
create policy "Staff can read accessible branch stock" on public.branch_stock for select to authenticated using((select private.can_access_branch(tenant_id,branch_id)));
create policy "Staff can read accessible stock movements" on public.stock_movements for select to authenticated using((select private.can_access_branch(tenant_id,branch_id)));
create policy "Staff can read accessible repair parts" on public.repair_ticket_parts for select to authenticated using((select private.can_access_branch(tenant_id,branch_id)));
grant select,insert,update on public.inventory_products to authenticated;
grant select,insert,update,delete on public.inventory_suppliers to authenticated;
grant select on public.branch_stock,public.stock_movements,public.repair_ticket_parts to authenticated;
revoke insert,update,delete on public.branch_stock,public.stock_movements,public.repair_ticket_parts from anon,authenticated;
create or replace function public.record_stock_movement(p_tenant_id uuid,p_branch_id uuid,p_product_id uuid,p_movement_type text,p_quantity numeric,p_unit_cost numeric default null,p_reference text default null,p_notes text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_id uuid; v_delta numeric;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_quantity is null or p_quantity<=0 then raise exception 'Quantity must be greater than zero' using errcode='22023'; end if;
 if p_movement_type not in ('purchase_receipt','adjustment_in','adjustment_out','return_in') then raise exception 'Unsupported stock movement type' using errcode='22023'; end if;
 if not private.has_tenant_role(p_tenant_id,array['owner','admin','branch_manager','storekeeper']) or not private.can_access_branch(p_tenant_id,p_branch_id) then raise exception 'You cannot manage stock at this branch' using errcode='42501'; end if;
 if not exists(select 1 from public.inventory_products p where p.id=p_product_id and p.tenant_id=p_tenant_id and p.is_active) then raise exception 'Product not found or inactive' using errcode='P0002'; end if;
 v_delta:=case when p_movement_type='adjustment_out' then -p_quantity else p_quantity end;
 insert into public.branch_stock(tenant_id,branch_id,product_id,quantity) values(p_tenant_id,p_branch_id,p_product_id,0) on conflict do nothing;
 update public.branch_stock set quantity=quantity+v_delta,updated_at=now() where tenant_id=p_tenant_id and branch_id=p_branch_id and product_id=p_product_id and quantity+v_delta>=0;
 if not found then raise exception 'Insufficient stock for this movement' using errcode='22023'; end if;
 insert into public.stock_movements(tenant_id,branch_id,product_id,movement_type,quantity_delta,unit_cost,reference,notes,performed_by)
 values(p_tenant_id,p_branch_id,p_product_id,p_movement_type,v_delta,p_unit_cost,left(p_reference,120),left(p_notes,1000),v_user) returning id into v_id;
 return v_id;
end; $$;
create or replace function public.transfer_branch_stock(p_tenant_id uuid,p_from_branch_id uuid,p_to_branch_id uuid,p_product_id uuid,p_quantity numeric,p_notes text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_transfer uuid:=gen_random_uuid();
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_quantity is null or p_quantity<=0 or p_from_branch_id=p_to_branch_id then raise exception 'Invalid transfer details' using errcode='22023'; end if;
 if not private.has_tenant_role(p_tenant_id,array['owner','admin','branch_manager','storekeeper']) or not private.can_access_branch(p_tenant_id,p_from_branch_id) or not private.can_access_branch(p_tenant_id,p_to_branch_id) then raise exception 'You cannot transfer stock between these branches' using errcode='42501'; end if;
 insert into public.branch_stock(tenant_id,branch_id,product_id,quantity) values(p_tenant_id,p_from_branch_id,p_product_id,0),(p_tenant_id,p_to_branch_id,p_product_id,0) on conflict do nothing;
 update public.branch_stock set quantity=quantity-p_quantity,updated_at=now() where tenant_id=p_tenant_id and branch_id=p_from_branch_id and product_id=p_product_id and quantity>=p_quantity;
 if not found then raise exception 'Insufficient stock at sending branch' using errcode='22023'; end if;
 update public.branch_stock set quantity=quantity+p_quantity,updated_at=now() where tenant_id=p_tenant_id and branch_id=p_to_branch_id and product_id=p_product_id;
 insert into public.stock_movements(tenant_id,branch_id,product_id,movement_type,quantity_delta,transfer_id,notes,performed_by)
 values(p_tenant_id,p_from_branch_id,p_product_id,'transfer_out',-p_quantity,v_transfer,left(p_notes,1000),v_user),(p_tenant_id,p_to_branch_id,p_product_id,'transfer_in',p_quantity,v_transfer,left(p_notes,1000),v_user);
 return v_transfer;
end; $$;
create or replace function public.allocate_repair_part(p_tenant_id uuid,p_branch_id uuid,p_ticket_id uuid,p_product_id uuid,p_quantity numeric)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_role text; v_ticket public.repair_tickets%rowtype; v_cost numeric; v_movement uuid; v_part uuid;
begin
 if v_user is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_quantity is null or p_quantity<=0 then raise exception 'Quantity must be greater than zero' using errcode='22023'; end if;
 select tm.role into v_role from public.tenant_members tm where tm.tenant_id=p_tenant_id and tm.user_id=v_user and tm.status='active';
 if v_role not in ('owner','admin','branch_manager','storekeeper','technician') or not private.can_access_branch(p_tenant_id,p_branch_id) then raise exception 'You cannot allocate parts at this branch' using errcode='42501'; end if;
 select * into v_ticket from public.repair_tickets t where t.id=p_ticket_id and t.tenant_id=p_tenant_id and t.branch_id=p_branch_id for update;
 if not found or v_ticket.status not in ('awaiting_parts','in_repair') then raise exception 'Ticket is not accepting parts' using errcode='22023'; end if;
 if v_role='technician' and v_ticket.assigned_to is distinct from v_user then raise exception 'Technicians may only allocate parts to tickets assigned to them' using errcode='42501'; end if;
 select cost_price into v_cost from public.inventory_products where id=p_product_id and tenant_id=p_tenant_id and is_active;
 if not found then raise exception 'Product not found or inactive' using errcode='P0002'; end if;
 insert into public.branch_stock(tenant_id,branch_id,product_id,quantity) values(p_tenant_id,p_branch_id,p_product_id,0) on conflict do nothing;
 update public.branch_stock set quantity=quantity-p_quantity,updated_at=now() where tenant_id=p_tenant_id and branch_id=p_branch_id and product_id=p_product_id and quantity>=p_quantity;
 if not found then raise exception 'Insufficient stock at this branch' using errcode='22023'; end if;
 insert into public.stock_movements(tenant_id,branch_id,product_id,movement_type,quantity_delta,unit_cost,repair_ticket_id,notes,performed_by)
 values(p_tenant_id,p_branch_id,p_product_id,'repair_use',-p_quantity,v_cost,p_ticket_id,'Allocated to repair ticket '||v_ticket.ticket_number,v_user) returning id into v_movement;
 insert into public.repair_ticket_parts(tenant_id,branch_id,repair_ticket_id,product_id,quantity,unit_cost,movement_id,added_by)
 values(p_tenant_id,p_branch_id,p_ticket_id,p_product_id,p_quantity,v_cost,v_movement,v_user) returning id into v_part;
 return v_part;
end; $$;
revoke all on function public.record_stock_movement(uuid,uuid,uuid,text,numeric,numeric,text,text) from public,anon;
revoke all on function public.transfer_branch_stock(uuid,uuid,uuid,uuid,numeric,text) from public,anon;
revoke all on function public.allocate_repair_part(uuid,uuid,uuid,uuid,numeric) from public,anon;
grant execute on function public.record_stock_movement(uuid,uuid,uuid,text,numeric,numeric,text,text) to authenticated;
grant execute on function public.transfer_branch_stock(uuid,uuid,uuid,uuid,numeric,text) to authenticated;
grant execute on function public.allocate_repair_part(uuid,uuid,uuid,uuid,numeric) to authenticated;
comment on table public.stock_movements is 'Append-only inventory ledger; stock quantity changes only through transactional RPC functions.';
comment on table public.branch_stock is 'Current stock by tenant, branch and product; updated only by controlled database functions.';
