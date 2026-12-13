create table public.platform_support_cases (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete set null,
  opened_by_app_user_id uuid not null references private.app_users(id),
  assigned_to_app_user_id uuid references private.app_users(id),
  subject text not null check (length(trim(subject)) between 3 and 180),
  description text not null check (length(trim(description)) between 5 and 5000),
  category text not null default 'general' check (category in ('general','account_access','technical','billing','data','security')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'open' check (status in ('open','in_progress','waiting_customer','resolved','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index platform_support_cases_queue_idx on public.platform_support_cases(status, priority, created_at desc);
create index platform_support_cases_tenant_idx on public.platform_support_cases(tenant_id, created_at desc);
alter table public.platform_support_cases enable row level security;

create table public.platform_support_case_notes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.platform_support_cases(id) on delete cascade,
  author_app_user_id uuid not null references private.app_users(id),
  note text not null check (length(trim(note)) between 1 and 3000),
  created_at timestamptz not null default now()
);
create index platform_support_case_notes_case_idx on public.platform_support_case_notes(case_id, created_at);
alter table public.platform_support_case_notes enable row level security;

create table public.platform_support_audit (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.platform_support_cases(id) on delete cascade,
  actor_app_user_id uuid not null references private.app_users(id),
  action text not null,
  before_state jsonb not null default '{}'::jsonb,
  after_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index platform_support_audit_case_idx on public.platform_support_audit(case_id, created_at desc);
alter table public.platform_support_audit enable row level security;

create or replace function public.platform_support_case_queue(p_limit integer default 100)
returns table (
  case_id uuid, tenant_id uuid, tenant_name text, subject text, description text,
  category text, priority text, status text, opened_by_email text, assigned_to_email text,
  created_at timestamptz, updated_at timestamptz, resolved_at timestamptz, note_count bigint
)
language plpgsql stable security definer set search_path = ''
as $function$
begin
  if not private.is_platform_operator(array['support']) then
    raise exception 'Support administrator access required' using errcode = '42501';
  end if;
  return query
  select c.id,c.tenant_id,t.name,c.subject,c.description,c.category,c.priority,c.status,
    opener.email,assignee.email,c.created_at,c.updated_at,c.resolved_at,
    (select count(*) from public.platform_support_case_notes n where n.case_id=c.id)
  from public.platform_support_cases c
  left join public.tenants t on t.id=c.tenant_id
  left join private.app_users opener on opener.id=c.opened_by_app_user_id
  left join private.app_users assignee on assignee.id=c.assigned_to_app_user_id
  order by case c.status when 'open' then 0 when 'in_progress' then 1 when 'waiting_customer' then 2 when 'resolved' then 3 else 4 end,
    case c.priority when 'urgent' then 0 when 'high' then 1 when 'normal' then 2 else 3 end,
    c.updated_at desc
  limit greatest(1,least(coalesce(p_limit,100),300));
end;
$function$;

create or replace function public.platform_support_case_create(
  p_subject text, p_description text, p_category text default 'general',
  p_priority text default 'normal', p_tenant_id uuid default null
)
returns uuid language plpgsql security definer set search_path = ''
as $function$
declare v_actor uuid; v_case_id uuid;
begin
  if not private.is_platform_operator(array['support']) then
    raise exception 'Support administrator access required' using errcode = '42501';
  end if;
  v_actor := private.current_app_user_id();
  if v_actor is null then raise exception 'Unauthenticated' using errcode = '42501'; end if;
  insert into public.platform_support_cases(tenant_id,opened_by_app_user_id,assigned_to_app_user_id,subject,description,category,priority)
  values(p_tenant_id,v_actor,v_actor,trim(p_subject),trim(p_description),coalesce(p_category,'general'),coalesce(p_priority,'normal'))
  returning id into v_case_id;
  insert into public.platform_support_audit(case_id,actor_app_user_id,action,after_state)
  values(v_case_id,v_actor,'case_created',jsonb_build_object('subject',trim(p_subject),'category',p_category,'priority',p_priority,'tenant_id',p_tenant_id));
  return v_case_id;
end;
$function$;

create or replace function public.platform_support_case_update(
  p_case_id uuid, p_status text, p_priority text, p_assign_to_self boolean default false
)
returns boolean language plpgsql security definer set search_path = ''
as $function$
declare v_actor uuid; v_before jsonb; v_after jsonb;
begin
  if not private.is_platform_operator(array['support']) then
    raise exception 'Support administrator access required' using errcode = '42501';
  end if;
  v_actor := private.current_app_user_id();
  select jsonb_build_object('status',status,'priority',priority,'assigned_to_app_user_id',assigned_to_app_user_id)
    into v_before from public.platform_support_cases where id=p_case_id for update;
  if not found then raise exception 'Support case not found'; end if;
  update public.platform_support_cases
  set status=coalesce(p_status,status), priority=coalesce(p_priority,priority),
      assigned_to_app_user_id=case when p_assign_to_self then v_actor else assigned_to_app_user_id end,
      updated_at=now(), resolved_at=case when coalesce(p_status,status) in ('resolved','closed') then coalesce(resolved_at,now()) else null end
  where id=p_case_id;
  select jsonb_build_object('status',status,'priority',priority,'assigned_to_app_user_id',assigned_to_app_user_id)
    into v_after from public.platform_support_cases where id=p_case_id;
  insert into public.platform_support_audit(case_id,actor_app_user_id,action,before_state,after_state)
  values(p_case_id,v_actor,'case_updated',v_before,v_after);
  return true;
end;
$function$;

create or replace function public.platform_support_case_add_note(p_case_id uuid,p_note text)
returns uuid language plpgsql security definer set search_path = ''
as $function$
declare v_actor uuid; v_note_id uuid;
begin
  if not private.is_platform_operator(array['support']) then
    raise exception 'Support administrator access required' using errcode = '42501';
  end if;
  v_actor := private.current_app_user_id();
  if not exists(select 1 from public.platform_support_cases where id=p_case_id) then
    raise exception 'Support case not found';
  end if;
  insert into public.platform_support_case_notes(case_id,author_app_user_id,note)
  values(p_case_id,v_actor,trim(p_note)) returning id into v_note_id;
  insert into public.platform_support_audit(case_id,actor_app_user_id,action,after_state)
  values(p_case_id,v_actor,'internal_note_added',jsonb_build_object('note_id',v_note_id));
  update public.platform_support_cases set updated_at=now() where id=p_case_id;
  return v_note_id;
end;
$function$;

create or replace function public.platform_support_case_notes(p_case_id uuid)
returns table(note_id uuid, author_email text, note text, created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $function$
begin
  if not private.is_platform_operator(array['support']) then
    raise exception 'Support administrator access required' using errcode = '42501';
  end if;
  return query
  select n.id,a.email,n.note,n.created_at
  from public.platform_support_case_notes n
  join private.app_users a on a.id=n.author_app_user_id
  where n.case_id=p_case_id order by n.created_at desc;
end;
$function$;

revoke all on function public.platform_support_case_queue(integer) from public;
revoke all on function public.platform_support_case_create(text,text,text,text,uuid) from public;
revoke all on function public.platform_support_case_update(uuid,text,text,boolean) from public;
revoke all on function public.platform_support_case_add_note(uuid,text) from public;
revoke all on function public.platform_support_case_notes(uuid) from public;
grant execute on function public.platform_support_case_queue(integer) to authenticated;
grant execute on function public.platform_support_case_create(text,text,text,text,uuid) to authenticated;
grant execute on function public.platform_support_case_update(uuid,text,text,boolean) to authenticated;
grant execute on function public.platform_support_case_add_note(uuid,text) to authenticated;
grant execute on function public.platform_support_case_notes(uuid) to authenticated;
