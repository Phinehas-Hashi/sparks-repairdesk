-- Make repair intake atomic for every role explicitly allowed by can_manage_repairs.
-- SECURITY DEFINER is tightly scoped by the current Firebase-backed app user,
-- tenant membership, and branch authorization checks below.
create or replace function public.create_repair_ticket(
  p_tenant_id uuid,
  p_branch_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_device_type text,
  p_brand text,
  p_model text,
  p_serial_or_imei text,
  p_reported_fault text,
  p_device_condition text default null,
  p_accessories text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := private.current_app_user_id();
  v_customer_id uuid;
  v_ticket_id uuid;
  v_ticket_number text;
  v_count bigint;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not private.can_manage_repairs(p_tenant_id, p_branch_id) then
    raise exception 'Branch access denied' using errcode = '42501';
  end if;

  if length(trim(coalesce(p_customer_name, ''))) < 2
     or length(trim(coalesce(p_customer_phone, ''))) < 7 then
    raise exception 'Valid customer name and phone are required' using errcode = '22023';
  end if;

  if length(trim(coalesce(p_device_type, ''))) < 2
     or length(trim(coalesce(p_reported_fault, ''))) < 3 then
    raise exception 'Device type and reported fault are required' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_tenant_id::text, 0));

  insert into public.customers(tenant_id, full_name, phone)
  values (p_tenant_id, trim(p_customer_name), trim(p_customer_phone))
  on conflict (tenant_id, phone) do nothing;

  select c.id into v_customer_id
  from public.customers c
  where c.tenant_id = p_tenant_id
    and c.phone = trim(p_customer_phone);

  if v_customer_id is null then
    raise exception 'Customer could not be created or matched' using errcode = 'P0001';
  end if;

  select count(*) + 1 into v_count
  from public.repair_tickets t
  where t.tenant_id = p_tenant_id
    and t.created_at::date = current_date;

  v_ticket_number := 'SR-' || to_char(current_date, 'YYMMDD') || '-' || lpad(v_count::text, 3, '0');

  insert into public.repair_tickets(
    tenant_id, branch_id, customer_id, ticket_number, device_type, brand,
    model, serial_or_imei, reported_fault, device_condition, accessories, received_by
  )
  values (
    p_tenant_id, p_branch_id, v_customer_id, v_ticket_number,
    trim(p_device_type),
    nullif(trim(coalesce(p_brand, '')), ''),
    nullif(trim(coalesce(p_model, '')), ''),
    nullif(trim(coalesce(p_serial_or_imei, '')), ''),
    trim(p_reported_fault),
    nullif(trim(coalesce(p_device_condition, '')), ''),
    nullif(trim(coalesce(p_accessories, '')), ''),
    v_actor
  )
  returning id into v_ticket_id;

  insert into public.repair_ticket_events(
    tenant_id, branch_id, ticket_id, to_status, changed_by, note
  )
  values (
    p_tenant_id, p_branch_id, v_ticket_id, 'received', v_actor, 'Ticket received'
  );

  return v_ticket_id;
end;
$function$;

revoke all on function public.create_repair_ticket(uuid, uuid, text, text, text, text, text, text, text, text, text) from public;
revoke all on function public.create_repair_ticket(uuid, uuid, text, text, text, text, text, text, text, text, text) from anon;
grant execute on function public.create_repair_ticket(uuid, uuid, text, text, text, text, text, text, text, text, text) to authenticated;
