-- Add staff-controlled revocation and append-only audit events for repair tracking tokens.
begin;

create table private.repair_tracking_token_events (
  id bigint generated always as identity primary key,
  tenant_id uuid not null,
  branch_id uuid not null,
  ticket_id uuid not null,
  token_id uuid not null,
  event_type text not null check (event_type in ('issued', 'revoked')),
  actor_id uuid not null references private.app_users(id),
  occurred_at timestamptz not null default now()
);

create index repair_tracking_token_events_ticket_idx
  on private.repair_tracking_token_events(tenant_id, ticket_id, occurred_at desc);

alter table private.repair_tracking_token_events enable row level security;
alter table private.repair_tracking_token_events force row level security;
revoke all on private.repair_tracking_token_events from public, anon, authenticated;

create or replace function private.audit_repair_tracking_token_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := private.current_app_user_id();
begin
  if tg_op = 'INSERT' then
    insert into private.repair_tracking_token_events(
      tenant_id, branch_id, ticket_id, token_id, event_type, actor_id
    ) values (
      new.tenant_id, new.branch_id, new.ticket_id, new.id, 'issued',
      coalesce(v_actor, new.issued_by)
    );
  elsif tg_op = 'UPDATE'
        and old.revoked_at is null
        and new.revoked_at is not null then
    if v_actor is null then
      raise exception 'Authentication required to revoke a tracking token'
        using errcode = '42501';
    end if;
    insert into private.repair_tracking_token_events(
      tenant_id, branch_id, ticket_id, token_id, event_type, actor_id
    ) values (
      new.tenant_id, new.branch_id, new.ticket_id, new.id, 'revoked', v_actor
    );
  end if;
  return new;
end;
$function$;

revoke all on function private.audit_repair_tracking_token_change() from public, anon, authenticated;

create trigger repair_tracking_token_audit_insert
after insert on private.repair_tracking_tokens
for each row execute function private.audit_repair_tracking_token_change();

create trigger repair_tracking_token_audit_revoke
after update of revoked_at on private.repair_tracking_tokens
for each row execute function private.audit_repair_tracking_token_change();

create or replace function public.revoke_repair_tracking_token(
  p_tenant_id uuid,
  p_ticket_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := private.current_app_user_id();
  v_ticket record;
  v_role text;
  v_revoked_count integer;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_tenant_id is null or p_ticket_id is null then
    raise exception 'Invalid tracking token request' using errcode = '22023';
  end if;

  select t.id, t.tenant_id, t.branch_id
    into v_ticket
  from public.repair_tickets t
  where t.id = p_ticket_id and t.tenant_id = p_tenant_id
  for update;

  if not found then
    raise exception 'Repair ticket not found' using errcode = 'P0002';
  end if;

  select tm.role into v_role
  from public.tenant_members tm
  where tm.tenant_id = p_tenant_id
    and tm.user_id = v_actor
    and tm.status = 'active';

  if coalesce(v_role, '') not in ('owner', 'admin', 'branch_manager', 'receptionist')
     or (
       v_role not in ('owner', 'admin')
       and not exists (
         select 1
         from public.branch_memberships bm
         where bm.tenant_id = p_tenant_id
           and bm.branch_id = v_ticket.branch_id
           and bm.user_id = v_actor
       )
     ) then
    raise exception 'Tracking token revocation is not permitted for this ticket'
      using errcode = '42501';
  end if;

  update private.repair_tracking_tokens tok
  set revoked_at = now()
  where tok.tenant_id = p_tenant_id
    and tok.ticket_id = p_ticket_id
    and tok.revoked_at is null
    and tok.expires_at > now();

  get diagnostics v_revoked_count = row_count;
  return v_revoked_count > 0;
end;
$function$;

revoke all on function public.revoke_repair_tracking_token(uuid, uuid) from public, anon;
grant execute on function public.revoke_repair_tracking_token(uuid, uuid) to authenticated;

comment on table private.repair_tracking_token_events is
  'Append-only security audit trail for tracking token issue and revocation; contains no bearer tokens or customer contact data.';
comment on function public.revoke_repair_tracking_token(uuid, uuid) is
  'Revokes the active tracking token for a ticket after Firebase identity, tenant role and branch access checks.';

commit;
