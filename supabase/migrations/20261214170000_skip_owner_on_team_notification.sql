begin;
create or replace function private.notify_business_team_joined()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_email text;
begin
  if new.role <> 'owner'
     and new.status='active'
     and (tg_op='INSERT' or old.status is distinct from new.status) then
    select email into v_email from private.app_users where id=new.user_id;
    perform private.notify_business_owners(new.tenant_id,'team','info',
      'A team member joined your workspace',
      format('%s joined your business workspace.',coalesce(v_email,'A team member')),
      '/workspace/team',
      jsonb_build_object('member_id',new.user_id,'event','team_member_joined'));
  end if;
  return new;
end;
$$;
commit;
