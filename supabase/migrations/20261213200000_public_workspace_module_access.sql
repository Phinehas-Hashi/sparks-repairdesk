-- Expose the authenticated workspace module check through PostgREST RPC.
begin;

create or replace function public.tenant_has_module(
  p_tenant_id uuid,
  p_module_code text
) returns boolean
language sql
stable
security definer
set search_path=''
as $$
  select private.tenant_has_module(p_tenant_id,p_module_code);
$$;

revoke all on function public.tenant_has_module(uuid,text) from public,anon;
grant execute on function public.tenant_has_module(uuid,text) to authenticated;

comment on function public.tenant_has_module(uuid,text) is
  'Checks whether the authenticated caller has active membership and the requested module in the specified workspace.';

commit;
