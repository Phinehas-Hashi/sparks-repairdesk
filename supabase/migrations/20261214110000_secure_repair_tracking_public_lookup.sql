-- Public repair tracking lookup with privacy-safe projection and bounded abuse controls.
begin;

create table private.repair_tracking_lookup_attempts (
  id bigint generated always as identity primary key,
  request_fingerprint text not null check (request_fingerprint ~ '^[a-f0-9]{64}$'),
  token_hash text not null check (token_hash ~ '^[a-f0-9]{64}$'),
  attempted_at timestamptz not null default now()
);

create index repair_tracking_lookup_attempts_ip_time_idx
  on private.repair_tracking_lookup_attempts(request_fingerprint, attempted_at desc);
create index repair_tracking_lookup_attempts_token_time_idx
  on private.repair_tracking_lookup_attempts(token_hash, attempted_at desc);

alter table private.repair_tracking_lookup_attempts enable row level security;
alter table private.repair_tracking_lookup_attempts force row level security;
revoke all on private.repair_tracking_lookup_attempts from public, anon, authenticated;

create or replace function public.lookup_repair_tracking_token(
  p_token_hash text,
  p_request_fingerprint text
)
returns table(
  result text,
  ticket_number text,
  public_status text,
  last_updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_ip_attempts integer;
  v_token_attempts integer;
begin
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_request_fingerprint is null
     or p_request_fingerprint !~ '^[a-f0-9]{64}$' then
    return;
  end if;

  -- Serialize both counters so parallel requests cannot bypass the limits.
  perform pg_advisory_xact_lock(hashtextextended('repair-track-ip:' || p_request_fingerprint, 0));
  perform pg_advisory_xact_lock(hashtextextended('repair-track-token:' || p_token_hash, 0));

  delete from private.repair_tracking_lookup_attempts
  where attempted_at < now() - interval '24 hours';

  select count(*)::integer into v_ip_attempts
  from private.repair_tracking_lookup_attempts a
  where a.request_fingerprint = p_request_fingerprint
    and a.attempted_at > now() - interval '15 minutes';

  select count(*)::integer into v_token_attempts
  from private.repair_tracking_lookup_attempts a
  where a.token_hash = p_token_hash
    and a.attempted_at > now() - interval '15 minutes';

  if v_ip_attempts >= 40 or v_token_attempts >= 15 then
    return query select 'rate_limited'::text, null::text, null::text, null::timestamptz;
    return;
  end if;

  insert into private.repair_tracking_lookup_attempts(request_fingerprint, token_hash)
  values (p_request_fingerprint, p_token_hash);

  return query
  select
    'ok'::text,
    t.ticket_number,
    case
      when t.status in ('received','diagnosing','awaiting_approval','awaiting_parts') then 'received'
      when t.status in ('in_repair','quality_check') then 'in_progress'
      when t.status = 'ready' then 'ready_for_collection'
      else 'completed'
    end,
    t.updated_at
  from private.repair_tracking_tokens tok
  join public.repair_tickets t
    on t.id = tok.ticket_id
   and t.tenant_id = tok.tenant_id
   and t.branch_id = tok.branch_id
  where tok.token_hash = p_token_hash
    and tok.revoked_at is null
    and tok.expires_at > now()
  limit 1;
end;
$function$;

revoke all on function public.lookup_repair_tracking_token(text, text) from public, anon, authenticated;
grant execute on function public.lookup_repair_tracking_token(text, text) to service_role;

comment on function public.lookup_repair_tracking_token(text, text) is
  'Public bearer-token lookup. Returns only ticket reference, broad customer-safe status and update time; invalid tokens return no rows and attempts are rate limited.';

commit;
