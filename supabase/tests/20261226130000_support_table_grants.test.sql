-- Ensure support internals are not directly accessible through the Data API.
-- Privileged access must go through RPCs that enforce operator or tenant checks.
do $$
declare
  v_role text;
  v_table text;
begin
  foreach v_role in array array['anon','authenticated'] loop
    foreach v_table in array array[
      'public.platform_support_audit',
      'public.platform_support_case_notes',
      'public.platform_support_cases'
    ] loop
      if has_table_privilege(v_role, v_table, 'SELECT')
         or has_table_privilege(v_role, v_table, 'INSERT')
         or has_table_privilege(v_role, v_table, 'UPDATE')
         or has_table_privilege(v_role, v_table, 'DELETE')
         or has_table_privilege(v_role, v_table, 'TRUNCATE')
         or has_table_privilege(v_role, v_table, 'REFERENCES')
         or has_table_privilege(v_role, v_table, 'TRIGGER') then
        raise exception 'Unexpected direct table privilege: role %, table %', v_role, v_table;
      end if;
    end loop;
  end loop;

  if not has_function_privilege(
    'authenticated',
    'public.tenant_support_case_create(uuid,text,text,text)',
    'EXECUTE'
  ) then
    raise exception 'Authenticated tenant support RPC must remain executable';
  end if;

  if not has_function_privilege(
    'authenticated',
    'public.platform_support_case_create(text,text,text,text,uuid)',
    'EXECUTE'
  ) then
    raise exception 'Authenticated platform support RPC must remain executable; function enforces support-operator role';
  end if;
end
$$;
