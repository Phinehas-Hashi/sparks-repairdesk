-- Fan out repair payment and warranty claim events to authorized workspace members.
begin;

create or replace function private.notify_repair_payment_recorded()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_ticket_number text;
begin
  select t.ticket_number into v_ticket_number
  from public.repair_tickets t
  where t.id=new.repair_ticket_id and t.tenant_id=new.tenant_id;
  perform private.notify_business_members(
    new.tenant_id,new.branch_id,'repairs','success',
    'Repair payment recorded',
    format('A payment of KSh %s was recorded for repair %s.',
      to_char(new.amount,'FM999,999,990.00'),coalesce(v_ticket_number,'ticket')),
    format('/workspace/repairs/%s',new.repair_ticket_id),
    jsonb_build_object('ticket_id',new.repair_ticket_id,'payment_id',new.id,'event','repair_payment_recorded')
  );
  return new;
end;
$$;

create trigger business_notify_repair_payment
after insert on public.repair_payments
for each row execute function private.notify_repair_payment_recorded();

create or replace function private.notify_repair_warranty_claim()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_ticket_number text; v_title text; v_message text; v_severity text;
begin
  select t.ticket_number into v_ticket_number
  from public.repair_tickets t
  where t.id=new.repair_ticket_id and t.tenant_id=new.tenant_id;
  if tg_op='INSERT' then
    v_title:='New repair warranty claim';
    v_message:=format('Warranty claim %s was submitted for repair %s.',new.claim_number,coalesce(v_ticket_number,'ticket'));
    v_severity:='warning';
  elsif old.status is distinct from new.status then
    v_title:='Warranty claim updated';
    v_message:=format('Warranty claim %s for repair %s is now %s.',new.claim_number,coalesce(v_ticket_number,'ticket'),replace(new.status,'_',' '));
    v_severity:=case when new.status in ('resolved','approved') then 'success' when new.status='rejected' then 'warning' else 'info' end;
  else
    return new;
  end if;
  perform private.notify_business_members(
    new.tenant_id,new.branch_id,'repairs',v_severity,v_title,v_message,
    format('/workspace/repairs/%s',new.repair_ticket_id),
    jsonb_build_object('ticket_id',new.repair_ticket_id,'claim_id',new.id,'claim_number',new.claim_number,'status',new.status,'event','warranty_claim')
  );
  return new;
end;
$$;

create trigger business_notify_repair_warranty_claim_insert
after insert on public.repair_warranty_claims
for each row execute function private.notify_repair_warranty_claim();

create trigger business_notify_repair_warranty_claim_status
after update of status on public.repair_warranty_claims
for each row when(old.status is distinct from new.status)
execute function private.notify_repair_warranty_claim();

revoke all on function private.notify_repair_payment_recorded() from public,anon,authenticated;
revoke all on function private.notify_repair_warranty_claim() from public,anon,authenticated;

comment on function private.notify_repair_payment_recorded() is
  'Creates tenant- and branch-scoped inbox notifications after a repair payment is committed.';
comment on function private.notify_repair_warranty_claim() is
  'Creates tenant- and branch-scoped inbox notifications for warranty claim submission and state changes.';

commit;
