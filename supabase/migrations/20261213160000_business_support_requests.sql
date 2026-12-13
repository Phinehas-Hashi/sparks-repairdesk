create or replace function public.tenant_support_case_create(
  p_subject text,
  p_description text,
  p_category text default 'general'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := private.current_app_user_id();
  v_tenant uuid;
  v_case_id uuid;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select tm.tenant_id into v_tenant
  from public.tenant_members tm
  where tm.user_id = v_actor and tm.status = 'active'
  order by tm.created_at
  limit 1;

  if v_tenant is null then
    raise exception 'Active business membership required' using errcode = '42501';
  end if;

  if length(trim(coalesce(p_subject, ''))) not between 3 and 180
     or length(trim(coalesce(p_description, ''))) not between 5 and 5000 then
    raise exception 'A valid subject and description are required' using errcode = '22023';
  end if;

  if coalesce(p_category, 'general') not in ('general','account_access','technical','billing','data','security') then
    raise exception 'Invalid support category' using errcode = '22023';
  end if;

  insert into public.platform_support_cases(
    tenant_id, opened_by_app_user_id, subject, description, category, priority, status
  )
  values (
    v_tenant, v_actor, trim(p_subject), trim(p_description),
    coalesce(p_category, 'general'), 'normal', 'open'
  )
  returning id into v_case_id;

  insert into public.platform_support_audit(case_id, actor_app_user_id, action, after_state)
  values (
    v_case_id, v_actor, 'business_support_case_created',
    jsonb_build_object('tenant_id', v_tenant, 'category', coalesce(p_category, 'general'))
  );

  return v_case_id;
end;
$function$;

create or replace function public.tenant_support_case_history()
returns table (
  case_id uuid,
  subject text,
  description text,
  category text,
  priority text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  resolved_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := private.current_app_user_id();
  v_tenant uuid;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select tm.tenant_id into v_tenant
  from public.tenant_members tm
  where tm.user_id = v_actor and tm.status = 'active'
  order by tm.created_at
  limit 1;

  if v_tenant is null then
    raise exception 'Active business membership required' using errcode = '42501';
  end if;

  return query
  select c.id, c.subject, c.description, c.category, c.priority, c.status,
         c.created_at, c.updated_at, c.resolved_at
  from public.platform_support_cases c
  where c.tenant_id = v_tenant
  order by c.updated_at desc
  limit 100;
end;
$function$;

revoke all on function public.tenant_support_case_create(text,text,text) from public;
revoke all on function public.tenant_support_case_create(text,text,text) from anon;
grant execute on function public.tenant_support_case_create(text,text,text) to authenticated;
revoke all on function public.tenant_support_case_history() from public;
revoke all on function public.tenant_support_case_history() from anon;
grant execute on function public.tenant_support_case_history() to authenticated;
