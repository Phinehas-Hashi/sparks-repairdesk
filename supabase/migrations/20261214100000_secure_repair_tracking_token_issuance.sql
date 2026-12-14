-- Secure, staff-authorized repair tracking token issuance.
-- Raw bearer tokens are generated in the server action and never stored here.
begin;

create table private.repair_tracking_tokens (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  branch_id uuid not null,
  ticket_id uuid not null,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  issued_by uuid not null references private.app_users(id),
  issued_at timestamptz not null default now(),
  customer_consent_confirmed_at timestamptz not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  constraint repair_tracking_token_expiry check (expires_at > issued_at),
  constraint repair_tracking_token_ticket_fk
    foreign key (tenant_id, ticket_id)
    references public.repair_tickets(tenant_id, id) on delete cascade,
  constraint repair_tracking_token_branch_fk
    foreign key (tenant_id, branch_id)
    references public.branches(tenant_id, id) on delete cascade
);

create index repair_tracking_tokens_ticket_idx
  on private.repair_tracking_tokens(tenant_id, ticket_id, issued_at desc);

alter table private.repair_tracking_tokens enable row level security;
alter table private.repair_tracking_tokens force row level security;
revoke all on private.repair_tracking_tokens from public, anon, authenticated;

create or replace function public.issue_repair_tracking_token(
  p_tenant_id uuid,
  p_ticket_id uuid,
  p_token_hash text,
  p_customer_consent boolean
)
returns table(token_id uuid, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := private.current_app_user_id();
  v_ticket record;
  v_role text;
  v_token_id uuid;
  v_expiry timestamptz := now() + interval '30 days';
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_tenant_id is null or p_ticket_id is null
     or p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}
    raise exception 'Invalid tracking token request' using errcode = '22023';
  end if;

  select t.id, t.tenant_id, t.branch_id, t.status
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
     or not private.can_access_branch(p_tenant_id, v_ticket.branch_id) then
    raise exception 'Tracking token issuance is not permitted for this ticket' using errcode = '42501';
  end if;

  -- Re-issuing a token invalidates every prior token for this ticket.
  update private.repair_tracking_tokens
  set revoked_at = now()
  where tenant_id = p_tenant_id
    and ticket_id = p_ticket_id
    and revoked_at is null;

  insert into private.repair_tracking_tokens(
    tenant_id, branch_id, ticket_id, token_hash, issued_by, customer_consent_confirmed_at, expires_at
  ) values (
    p_tenant_id, v_ticket.branch_id, p_ticket_id, p_token_hash, v_actor, now(), v_expiry
  ) returning id into v_token_id;

  return query select v_token_id, v_expiry;
end;
$function$;

revoke all on function public.issue_repair_tracking_token(uuid, uuid, text, boolean) from public, anon;
grant execute on function public.issue_repair_tracking_token(uuid, uuid, text) to authenticated;

comment on table private.repair_tracking_tokens is
  'Private bearer-token hashes for customer repair tracking. Raw tokens are never stored.';
comment on function public.issue_repair_tracking_token(uuid, uuid, text) is
  'Issues a 30-day tracking token for a ticket after Firebase identity, tenant role, branch access and explicit customer-consent confirmation; reissue revokes prior tokens.';

commit;

     or p_customer_consent is not true then
    raise exception 'Invalid tracking token request' using errcode = '22023';
  end if;

  select t.id, t.tenant_id, t.branch_id, t.status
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
     or not private.can_access_branch(p_tenant_id, v_ticket.branch_id) then
    raise exception 'Tracking token issuance is not permitted for this ticket' using errcode = '42501';
  end if;

  -- Re-issuing a token invalidates every prior token for this ticket.
  update private.repair_tracking_tokens
  set revoked_at = now()
  where tenant_id = p_tenant_id
    and ticket_id = p_ticket_id
    and revoked_at is null;

  insert into private.repair_tracking_tokens(
    tenant_id, branch_id, ticket_id, token_hash, issued_by, expires_at
  ) values (
    p_tenant_id, v_ticket.branch_id, p_ticket_id, p_token_hash, v_actor, v_expiry
  ) returning id into v_token_id;

  return query select v_token_id, v_expiry;
end;
$function$;

revoke all on function public.issue_repair_tracking_token(uuid, uuid, text) from public, anon;
grant execute on function public.issue_repair_tracking_token(uuid, uuid, text) to authenticated;

comment on table private.repair_tracking_tokens is
  'Private bearer-token hashes for customer repair tracking. Raw tokens are never stored.';
comment on function public.issue_repair_tracking_token(uuid, uuid, text) is
  'Issues a 30-day tracking token for a ticket after Firebase identity, tenant role and branch access checks; reissue revokes prior tokens.';

commit;
