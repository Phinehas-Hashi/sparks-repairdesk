-- Founder governance: append-only audit ledger and controlled platform operator roster.
-- Review in PR only. This migration must not be applied to production until the founder portal is approved.
begin;

-- Scope notification rows at the database layer, not just in the admin UI.
drop policy if exists "Platform operators read own notifications" on public.platform_notifications;
create policy "Platform operators read notifications for assigned role"
on public.platform_notifications for select to authenticated
using (
  recipient_user_id = (select private.current_app_user_id())
  and (
    (select private.is_platform_operator(array['owner']))
    or (category = 'support' and (select private.is_platform_operator(array['support'])))
    or (category = 'billing' and (select private.is_platform_operator(array['billing'])))
  )
);

-- Notification mutation RPCs must enforce the same category boundary as row reads.
create or replace function public.platform_mark_notification_read(p_notification_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_platform_operator() then
    raise exception 'Platform operator access required' using errcode = '42501';
  end if;
  update public.platform_notifications
  set read_at=coalesce(read_at,now())
  where id=p_notification_id
    and recipient_user_id=private.current_app_user_id()
    and (
      private.is_platform_operator(array['owner'])
      or (category='support' and private.is_platform_operator(array['support']))
      or (category='billing' and private.is_platform_operator(array['billing']))
    );
  return found;
end;
$$;
revoke all on function public.platform_mark_notification_read(uuid) from public,anon;
grant execute on function public.platform_mark_notification_read(uuid) to authenticated;

create or replace function public.platform_mark_all_notifications_read()
returns integer language plpgsql security definer set search_path = ''
as $$
declare v_count integer;
begin
  if not private.is_platform_operator() then
    raise exception 'Platform operator access required' using errcode = '42501';
  end if;
  update public.platform_notifications
  set read_at=now()
  where recipient_user_id=private.current_app_user_id()
    and read_at is null and archived_at is null
    and (
      private.is_platform_operator(array['owner'])
      or (category='support' and private.is_platform_operator(array['support']))
      or (category='billing' and private.is_platform_operator(array['billing']))
    );
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.platform_mark_all_notifications_read() from public,anon;
grant execute on function public.platform_mark_all_notifications_read() to authenticated;

-- Platform billing and tenant billing records are owner-only. Support and billing
-- operators remain alert-only until dedicated, audited workflows are introduced.
drop policy if exists "Tenant owners and platform operators can view subscriptions" on public.tenant_subscriptions;
create policy "Tenant owners and founder can view subscriptions"
on public.tenant_subscriptions for select to authenticated
using (
  (select private.is_platform_operator(array['owner']))
  or exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = tenant_subscriptions.tenant_id
      and tm.user_id = (select private.current_app_user_id())
      and tm.status = 'active' and tm.role in ('owner','admin')
  )
);

drop policy if exists "Tenant owners and platform operators can view subscription item" on public.tenant_subscription_items;
drop policy if exists "Tenant owners and platform operators can view subscription items" on public.tenant_subscription_items;
create policy "Tenant owners and founder can view subscription items"
on public.tenant_subscription_items for select to authenticated
using (
  (select private.is_platform_operator(array['owner']))
  or exists (
    select 1 from public.tenant_subscriptions s
    join public.tenant_members tm on tm.tenant_id=s.tenant_id
    where s.id=tenant_subscription_items.subscription_id
      and tm.user_id=(select private.current_app_user_id())
      and tm.status='active' and tm.role in ('owner','admin')
  )
);

drop policy if exists "Tenant owners and platform operators can view invoices" on public.platform_invoices;
create policy "Tenant owners and founder can view invoices"
on public.platform_invoices for select to authenticated
using (
  (select private.is_platform_operator(array['owner']))
  or exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id=platform_invoices.tenant_id
      and tm.user_id=(select private.current_app_user_id())
      and tm.status='active' and tm.role in ('owner','admin')
  )
);

drop policy if exists "Tenant owners and platform operators can view invoice items" on public.platform_invoice_items;
create policy "Tenant owners and founder can view invoice items"
on public.platform_invoice_items for select to authenticated
using (
  (select private.is_platform_operator(array['owner']))
  or exists (
    select 1 from public.platform_invoices i
    join public.tenant_members tm on tm.tenant_id=i.tenant_id
    where i.id=platform_invoice_items.invoice_id
      and tm.user_id=(select private.current_app_user_id())
      and tm.status='active' and tm.role in ('owner','admin')
  )
);

drop policy if exists "Platform operators can view payment attempts" on public.platform_payment_attempts;
create policy "Founder can view platform payment attempts"
on public.platform_payment_attempts for select to authenticated
using ((select private.is_platform_operator(array['owner'])));

drop policy if exists "Platform operators can view payments" on public.platform_payments;
create policy "Founder can view platform payments"
on public.platform_payments for select to authenticated
using ((select private.is_platform_operator(array['owner'])));

drop policy if exists "Platform operators can view usage events" on public.tenant_usage_events;
create policy "Founder can view platform usage events"
on public.tenant_usage_events for select to authenticated
using ((select private.is_platform_operator(array['owner'])));

create table if not exists private.platform_audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references private.app_users(id) on delete set null,
  action_key text not null check (length(action_key) between 1 and 100),
  entity_type text not null check (length(entity_type) between 1 and 80),
  entity_id text,
  summary text not null check (length(summary) between 1 and 500),
  before_state jsonb,
  after_state jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists platform_audit_events_created_idx
  on private.platform_audit_events(created_at desc);
create index if not exists platform_audit_events_actor_idx
  on private.platform_audit_events(actor_user_id, created_at desc);
alter table private.platform_audit_events enable row level security;
alter table private.platform_audit_events force row level security;
revoke all on private.platform_audit_events from public, anon, authenticated;

create or replace function public.platform_founder_operator_roster()
returns table(firebase_uid text, email text, operator_role text, appointed_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode = '42501';
  end if;
  return query
    select m.firebase_uid, coalesce(m.email,u.email), po.operator_role, po.created_at
    from private.platform_operators po
    join private.firebase_identity_map m on m.app_user_id=po.app_user_id
    left join private.app_users u on u.id=po.app_user_id
    order by case po.operator_role when 'owner' then 0 when 'support' then 1 else 2 end, po.created_at;
end;
$$;
revoke all on function public.platform_founder_operator_roster() from public,anon;
grant execute on function public.platform_founder_operator_roster() to authenticated;

create or replace function public.platform_founder_set_operator(p_firebase_uid text,p_operator_role text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  v_actor uuid := private.current_app_user_id();
  v_target uuid;
  v_before text;
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode = '42501';
  end if;
  if p_operator_role is null or p_operator_role not in ('support','billing') then
    raise exception 'Only support or billing operator roles may be assigned here' using errcode = '22023';
  end if;
  if p_firebase_uid is null or length(trim(p_firebase_uid)) not between 1 and 128 then
    raise exception 'A valid Firebase UID is required' using errcode = '22023';
  end if;
  select app_user_id into v_target from private.firebase_identity_map where firebase_uid=trim(p_firebase_uid);
  if v_target is null then
    raise exception 'This Firebase account has not signed in to RepairDesk yet' using errcode = 'P0002';
  end if;
  select operator_role into v_before from private.platform_operators where app_user_id=v_target;
  if v_before='owner' then
    raise exception 'The owner role cannot be changed through administrator management' using errcode = '42501';
  end if;

  insert into private.platform_operators(app_user_id,operator_role)
  values(v_target,p_operator_role)
  on conflict(app_user_id) do update set operator_role=excluded.operator_role;

  insert into private.platform_audit_events(actor_user_id,action_key,entity_type,entity_id,summary,before_state,after_state)
  values(v_actor,'platform_operator.role_set','platform_operator',trim(p_firebase_uid),
    'Platform operator role assigned or updated.',
    case when v_before is null then null else jsonb_build_object('role',v_before) end,
    jsonb_build_object('role',p_operator_role));
  perform private.notify_platform_operators('security','warning','Platform access changed',
    'A platform operator role was assigned or updated. Review the audit log for details.',
    '/founder/team',jsonb_build_object('firebase_uid',trim(p_firebase_uid),'role',p_operator_role));
  return true;
end;
$$;
revoke all on function public.platform_founder_set_operator(text,text) from public,anon;
grant execute on function public.platform_founder_set_operator(text,text) to authenticated;

create or replace function public.platform_founder_revoke_operator(p_firebase_uid text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  v_actor uuid := private.current_app_user_id();
  v_target uuid;
  v_before text;
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode = '42501';
  end if;
  if p_firebase_uid is null or length(trim(p_firebase_uid)) not between 1 and 128 then
    raise exception 'A valid Firebase UID is required' using errcode = '22023';
  end if;
  select app_user_id into v_target from private.firebase_identity_map where firebase_uid=trim(p_firebase_uid);
  if v_target is null then
    raise exception 'Platform operator not found' using errcode = 'P0002';
  end if;
  if v_target=v_actor then
    raise exception 'You cannot revoke your own owner access' using errcode = '42501';
  end if;
  select operator_role into v_before from private.platform_operators where app_user_id=v_target;
  if v_before is null then return false; end if;
  if v_before='owner' then
    raise exception 'Owner access cannot be revoked through this workflow' using errcode = '42501';
  end if;
  delete from private.platform_operators where app_user_id=v_target;
  insert into private.platform_audit_events(actor_user_id,action_key,entity_type,entity_id,summary,before_state,after_state)
  values(v_actor,'platform_operator.revoked','platform_operator',trim(p_firebase_uid),
    'Platform operator access revoked.',jsonb_build_object('role',v_before),null);
  perform private.notify_platform_operators('security','warning','Platform access revoked',
    'A platform operator access grant was revoked. Review the audit log for details.',
    '/founder/team',jsonb_build_object('firebase_uid',trim(p_firebase_uid),'previous_role',v_before));
  return true;
end;
$$;
revoke all on function public.platform_founder_revoke_operator(text) from public,anon;
grant execute on function public.platform_founder_revoke_operator(text) to authenticated;

create or replace function public.platform_founder_audit_events(p_limit integer default 50,p_search text default null)
returns table(id uuid,actor_email text,action_key text,entity_type text,entity_id text,summary text,before_state jsonb,after_state jsonb,created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode = '42501';
  end if;
  return query
    select e.id,coalesce(m.email,u.email),e.action_key,e.entity_type,e.entity_id,e.summary,e.before_state,e.after_state,e.created_at
    from private.platform_audit_events e
    left join private.firebase_identity_map m on m.app_user_id=e.actor_user_id
    left join private.app_users u on u.id=e.actor_user_id
    where p_search is null
      or e.action_key ilike '%'||left(p_search,80)||'%'
      or e.entity_type ilike '%'||left(p_search,80)||'%'
      or e.summary ilike '%'||left(p_search,120)||'%'
    order by e.created_at desc
    limit greatest(1,least(coalesce(p_limit,50),200));
end;
$$;
revoke all on function public.platform_founder_audit_events(integer,text) from public,anon;
grant execute on function public.platform_founder_audit_events(integer,text) to authenticated;

comment on table private.platform_audit_events is 'Append-only record of privileged founder and platform operations. Access only through owner-gated RPCs.';
commit;
