-- Require a separate customer verification PIN in addition to the private tracking link.
begin;

alter table private.repair_tracking_tokens
  add column verification_pin_hash text
  check (verification_pin_hash is null or verification_pin_hash ~ '^[a-f0-9]{64}$');

-- Replace the original four-argument issuer and two-argument public lookup.
drop function public.issue_repair_tracking_token(uuid, uuid, text, boolean);
drop function public.lookup_repair_tracking_token(text, text);

create function public.issue_repair_tracking_token(
  p_tenant_id uuid,
  p_ticket_id uuid,
  p_token_hash text,
  p_verification_pin_hash text,
  p_customer_consent boolean
)
returns table(token_id uuid, expires_at timestamptz)
language plpgsql security definer set search_path = ''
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
     or p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_verification_pin_hash is null or p_verification_pin_hash !~ '^[a-f0-9]{64}$'
     or p_customer_consent is not true then
    raise exception 'Invalid tracking token request' using errcode = '22023';
  end if;

  select t.id, t.tenant_id, t.branch_id, t.status into v_ticket
  from public.repair_tickets t
  where t.id = p_ticket_id and t.tenant_id = p_tenant_id
  for update;
  if not found then raise exception 'Repair ticket not found' using errcode = 'P0002'; end if;

  select tm.role into v_role from public.tenant_members tm
  where tm.tenant_id = p_tenant_id and tm.user_id = v_actor and tm.status = 'active';
  if coalesce(v_role, '') not in ('owner', 'admin', 'branch_manager', 'receptionist')
     or (v_role not in ('owner', 'admin') and not exists (
       select 1 from public.branch_memberships bm
       where bm.tenant_id = p_tenant_id and bm.branch_id = v_ticket.branch_id and bm.user_id = v_actor
     )) then
    raise exception 'Tracking token issuance is not permitted for this ticket' using errcode = '42501';
  end if;

  update private.repair_tracking_tokens set revoked_at = now()
  where tenant_id = p_tenant_id and ticket_id = p_ticket_id and revoked_at is null;

  insert into private.repair_tracking_tokens(
    tenant_id, branch_id, ticket_id, token_hash, verification_pin_hash, issued_by,
    customer_consent_confirmed_at, expires_at
  ) values (
    p_tenant_id, v_ticket.branch_id, p_ticket_id, p_token_hash, p_verification_pin_hash,
    v_actor, now(), v_expiry
  ) returning id into v_token_id;
  return query select v_token_id, v_expiry;
end;
$function$;

create function public.lookup_repair_tracking_token(
  p_token_hash text,
  p_request_fingerprint text,
  p_verification_pin_hash text
)
returns table(result text, ticket_number text, public_status text, last_updated_at timestamptz)
language plpgsql security definer set search_path = ''
as $function$
declare
  v_ip_attempts integer;
  v_token_attempts integer;
begin
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_request_fingerprint is null or p_request_fingerprint !~ '^[a-f0-9]{64}$'
     or p_verification_pin_hash is null or p_verification_pin_hash !~ '^[a-f0-9]{64}$' then
    return;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('repair-track-ip:' || p_request_fingerprint, 0));
  perform pg_advisory_xact_lock(hashtextextended('repair-track-token:' || p_token_hash, 0));
  delete from private.repair_tracking_lookup_attempts where attempted_at < now() - interval '24 hours';

  select count(*)::integer into v_ip_attempts from private.repair_tracking_lookup_attempts a
  where a.request_fingerprint = p_request_fingerprint and a.attempted_at > now() - interval '15 minutes';
  select count(*)::integer into v_token_attempts from private.repair_tracking_lookup_attempts a
  where a.token_hash = p_token_hash and a.attempted_at > now() - interval '15 minutes';
  if v_ip_attempts >= 40 or v_token_attempts >= 15 then
    return query select 'rate_limited'::text, null::text, null::text, null::timestamptz;
    return;
  end if;

  -- Count wrong PINs exactly like unknown tokens; never reveal which factor failed.
  insert into private.repair_tracking_lookup_attempts(request_fingerprint, token_hash)
  values (p_request_fingerprint, p_token_hash);

  return query
  select 'ok'::text, t.ticket_number,
    case
      when t.status in ('received','diagnosing','awaiting_approval','awaiting_parts') then 'received'
      when t.status in ('in_repair','quality_check') then 'in_progress'
      when t.status = 'ready' then 'ready_for_collection'
      when t.status = 'collected' then 'completed'
      else 'closed'
    end,
    t.updated_at
  from private.repair_tracking_tokens tok
  join public.repair_tickets t on t.id = tok.ticket_id
    and t.tenant_id = tok.tenant_id and t.branch_id = tok.branch_id
  where tok.token_hash = p_token_hash
    and tok.verification_pin_hash = p_verification_pin_hash
    and tok.revoked_at is null and tok.expires_at > now()
  limit 1;
end;
$function$;

revoke all on function public.issue_repair_tracking_token(uuid,uuid,text,text,boolean) from public, anon;
grant execute on function public.issue_repair_tracking_token(uuid,uuid,text,text,boolean) to authenticated;
revoke all on function public.lookup_repair_tracking_token(text,text,text) from public, anon, authenticated;
grant execute on function public.lookup_repair_tracking_token(text,text,text) to service_role;

comment on column private.repair_tracking_tokens.verification_pin_hash is
  'HMAC-SHA-256 verifier of the separate six-digit customer PIN keyed by the high-entropy raw bearer token; neither raw PIN nor bearer token is stored.';
comment on function public.lookup_repair_tracking_token(text,text,text) is
  'Returns the privacy-safe repair projection only when both the bearer token and separate customer PIN match; both failure modes are indistinguishable and rate limited.';

commit;
