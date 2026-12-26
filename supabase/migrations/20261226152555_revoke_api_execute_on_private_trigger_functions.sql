-- Trigger functions are invoked by PostgreSQL triggers, not directly through PostgREST.
-- Remove unnecessary API execution grants while preserving trigger execution.
do $migration$
declare fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.prorettype = 'trigger'::regtype
  loop
    execute format(
      'revoke all on function %s from public, anon, authenticated',
      fn.signature
    );
  end loop;
end;
$migration$;
