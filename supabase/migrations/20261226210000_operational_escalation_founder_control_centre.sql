begin;
alter table public.platform_support_cases add column if not exists escalation_level integer not null default 0 check(escalation_level between 0 and 3), add column if not exists escalated_at timestamptz, add column if not exists escalation_reason text, add column if not exists sla_due_at timestamptz, add column if not exists last_escalated_by uuid references private.app_users(id);
create index if not exists platform_support_escalation_queue_idx on public.platform_support_cases(escalation_level desc,priority,updated_at desc) where status not in ('resolved','closed');
create table if not exists public.platform_configuration(key text primary key check(key ~ '^[a-z][a-z0-9_]{1,63}$'),value jsonb not null default '{}'::jsonb,description text not null,updated_by_app_user_id uuid references private.app_users(id),updated_at timestamptz not null default now());
alter table public.platform_configuration enable row level security; revoke all on public.platform_configuration from public,anon,authenticated;
create table if not exists public.platform_health_snapshots(id uuid primary key default gen_random_uuid(),captured_by_app_user_id uuid references private.app_users(id),status text not null check(status in ('healthy','degraded','attention_required')),checks jsonb not null default '[]'::jsonb,summary jsonb not null default '{}'::jsonb,created_at timestamptz not null default now());
create index if not exists platform_health_snapshots_created_idx on public.platform_health_snapshots(created_at desc);
alter table public.platform_health_snapshots enable row level security; revoke all on public.platform_health_snapshots from public,anon,authenticated;
create or replace function public.platform_founder_set_tenant_status(p_tenant_id uuid,p_status text,p_reason text) returns void language plpgsql security definer set search_path='' as $function$
declare v_actor uuid:=private.current_app_user_id(); v_before jsonb; v_after jsonb;
begin
if not private.is_platform_operator(array['owner']) then raise exception 'Founder access required' using errcode='42501'; end if;
if p_status not in ('active','restricted','suspended','cancelled') then raise exception 'Unsupported business account status'; end if;
if length(trim(coalesce(p_reason,'')))<8 or length(p_reason)>500 then raise exception 'Provide an account-management reason (8 to 500 characters)'; end if;
select jsonb_build_object('id',id,'name',name,'status',status,'plan_code',plan_code) into v_before from public.tenants where id=p_tenant_id for update;
if v_before is null then raise exception 'Business account not found'; end if;
update public.tenants set status=p_status,updated_at=now() where id=p_tenant_id;
select jsonb_build_object('id',id,'name',name,'status',status,'plan_code',plan_code) into v_after from public.tenants where id=p_tenant_id;
insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,entity_id,before_state,after_state) values(v_actor,'business_account_status_changed','tenant',p_tenant_id,v_before||jsonb_build_object('reason',p_reason),v_after||jsonb_build_object('reason',p_reason));
end;$function$;
create or replace function public.platform_founder_escalate_support_case(p_case_id uuid,p_level integer,p_reason text,p_assignee uuid default null) returns void language plpgsql security definer set search_path='' as $function$
declare v_actor uuid:=private.current_app_user_id(); v_before jsonb; v_after jsonb;
begin
if not private.is_platform_operator(array['owner']) then raise exception 'Founder access required' using errcode='42501'; end if;
if p_level not between 1 and 3 then raise exception 'Escalation level must be 1, 2 or 3'; end if;
if length(trim(coalesce(p_reason,'')))<8 or length(p_reason)>1000 then raise exception 'Provide an escalation reason (8 to 1000 characters)'; end if;
select to_jsonb(c) into v_before from public.platform_support_cases c where c.id=p_case_id and c.status not in ('resolved','closed') for update;
if v_before is null then raise exception 'Open support case not found'; end if;
update public.platform_support_cases set escalation_level=p_level,escalated_at=now(),escalation_reason=trim(p_reason),last_escalated_by=v_actor,assigned_to_app_user_id=coalesce(p_assignee,assigned_to_app_user_id),priority=case when p_level=3 then 'urgent' when p_level=2 then 'high' else priority end,updated_at=now() where id=p_case_id;
select to_jsonb(c) into v_after from public.platform_support_cases c where c.id=p_case_id;
insert into public.platform_support_audit(case_id,actor_app_user_id,action,before_state,after_state) values(p_case_id,v_actor,'case_escalated',v_before||jsonb_build_object('reason',p_reason),v_after);
end;$function$;
create or replace function public.platform_founder_save_configuration(p_key text,p_value jsonb,p_description text) returns void language plpgsql security definer set search_path='' as $function$
declare v_actor uuid:=private.current_app_user_id(); v_before jsonb;
begin
if not private.is_platform_operator(array['owner']) then raise exception 'Founder access required' using errcode='42501'; end if;
if p_key not in ('maintenance_mode','support_escalation_hours','default_trial_days','incident_banner','support_contact_email') then raise exception 'Configuration key is not editable here'; end if;
if p_value is null or length(coalesce(p_description,'')) not between 4 and 240 then raise exception 'A valid value and description are required'; end if;
if p_key='maintenance_mode' and jsonb_typeof(p_value)<>'boolean' then raise exception 'Maintenance mode must be boolean'; end if;
if p_key='support_escalation_hours' and (jsonb_typeof(p_value)<>'number' or (p_value#>>'{}')::numeric not between 1 and 168) then raise exception 'Escalation hours must be between 1 and 168'; end if;
if p_key='default_trial_days' and (jsonb_typeof(p_value)<>'number' or (p_value#>>'{}')::numeric not between 1 and 90) then raise exception 'Trial days must be between 1 and 90'; end if;
if p_key='incident_banner' and (jsonb_typeof(p_value)<>'string' or length(p_value#>>'{}')>500) then raise exception 'Incident banner must be text up to 500 characters'; end if;
if p_key='support_contact_email' and (jsonb_typeof(p_value)<>'string' or ((p_value#>>'{}')<>'' and (p_value#>>'{}') !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')) then raise exception 'Enter a valid support email address'; end if;
select jsonb_build_object('value',value,'description',description) into v_before from public.platform_configuration where key=p_key;
insert into public.platform_configuration(key,value,description,updated_by_app_user_id,updated_at) values(p_key,p_value,trim(p_description),v_actor,now()) on conflict(key) do update set value=excluded.value,description=excluded.description,updated_by_app_user_id=excluded.updated_by_app_user_id,updated_at=now();
insert into public.platform_commercial_audit(actor_app_user_id,action,entity_type,before_state,after_state) values(v_actor,'platform_configuration_updated','configuration',coalesce(v_before,'{}'::jsonb),jsonb_build_object('key',p_key,'value',p_value,'description',p_description));
end;$function$;
create or replace function public.platform_founder_system_snapshot() returns jsonb language plpgsql security definer set search_path='' as $function$
declare v_result jsonb;
begin
if not private.is_platform_operator(array['owner']) then raise exception 'Founder access required' using errcode='42501'; end if;
select jsonb_build_object('captured_at',now(),'businesses_total',(select count(*) from public.tenants),'businesses_active',(select count(*) from public.tenants where status='active'),'businesses_restricted',(select count(*) from public.tenants where status='restricted'),'businesses_suspended',(select count(*) from public.tenants where status='suspended'),'support_open',(select count(*) from public.platform_support_cases where status in ('open','in_progress','waiting_customer')),'support_escalated',(select count(*) from public.platform_support_cases where escalation_level>0 and status not in ('resolved','closed')),'support_urgent',(select count(*) from public.platform_support_cases where priority='urgent' and status not in ('resolved','closed')),'subscriptions_past_due',(select count(*) from public.tenant_subscriptions where status='past_due')) into v_result;
insert into public.platform_health_snapshots(captured_by_app_user_id,status,checks,summary) values(private.current_app_user_id(),case when coalesce((v_result->>'support_urgent')::int,0)>0 or coalesce((v_result->>'subscriptions_past_due')::int,0)>0 then 'degraded' else 'healthy' end,jsonb_build_array(jsonb_build_object('name','Database access','status','healthy'),jsonb_build_object('name','Support queue','status',case when coalesce((v_result->>'support_urgent')::int,0)>0 then 'attention_required' else 'healthy' end),jsonb_build_object('name','Subscription exceptions','status',case when coalesce((v_result->>'subscriptions_past_due')::int,0)>0 then 'degraded' else 'healthy' end)),v_result);
return v_result;
end;$function$;
revoke all on function public.platform_founder_set_tenant_status(uuid,text,text) from public,anon,authenticated;
revoke all on function public.platform_founder_escalate_support_case(uuid,integer,text,uuid) from public,anon,authenticated;
revoke all on function public.platform_founder_save_configuration(text,jsonb,text) from public,anon,authenticated;
revoke all on function public.platform_founder_system_snapshot() from public,anon,authenticated;
grant execute on function public.platform_founder_set_tenant_status(uuid,text,text) to authenticated;
grant execute on function public.platform_founder_escalate_support_case(uuid,integer,text,uuid) to authenticated;
grant execute on function public.platform_founder_save_configuration(text,jsonb,text) to authenticated;
grant execute on function public.platform_founder_system_snapshot() to authenticated;

drop policy if exists platform_configuration_founder_read on public.platform_configuration;
create policy platform_configuration_founder_read on public.platform_configuration
  for select to authenticated using (private.is_platform_operator(array['owner']));
grant select on public.platform_configuration to authenticated;
drop policy if exists platform_health_snapshots_founder_read on public.platform_health_snapshots;
create policy platform_health_snapshots_founder_read on public.platform_health_snapshots
  for select to authenticated using (private.is_platform_operator(array['owner']));
grant select on public.platform_health_snapshots to authenticated;

create or replace function public.platform_founder_support_queue(p_limit integer default 100)
returns table(
  case_id uuid, tenant_id uuid, tenant_name text, subject text, description text,
  category text, priority text, status text, opened_by_email text, assigned_to_email text,
  created_at timestamptz, updated_at timestamptz, resolved_at timestamptz, note_count bigint,
  escalation_level integer, escalation_reason text, escalated_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $function$
begin
  if not private.is_platform_operator(array['owner']) then
    raise exception 'Founder access required' using errcode = '42501';
  end if;
  return query
  select c.id, c.tenant_id, t.name, c.subject, c.description, c.category, c.priority, c.status,
    opener.email, assignee.email, c.created_at, c.updated_at, c.resolved_at,
    (select count(*) from public.platform_support_case_notes n where n.case_id=c.id),
    c.escalation_level, c.escalation_reason, c.escalated_at
  from public.platform_support_cases c
  left join public.tenants t on t.id=c.tenant_id
  left join private.app_users opener on opener.id=c.opened_by_app_user_id
  left join private.app_users assignee on assignee.id=c.assigned_to_app_user_id
  order by
    case c.status when 'open' then 0 when 'in_progress' then 1 when 'waiting_customer' then 2 when 'resolved' then 3 else 4 end,
    case c.priority when 'urgent' then 0 when 'high' then 1 when 'normal' then 2 else 3 end,
    c.updated_at desc
  limit greatest(1,least(coalesce(p_limit,100),300));
end;
$function$;
revoke all on function public.platform_founder_support_queue(integer) from public, anon, authenticated;
grant execute on function public.platform_founder_support_queue(integer) to authenticated;

commit;