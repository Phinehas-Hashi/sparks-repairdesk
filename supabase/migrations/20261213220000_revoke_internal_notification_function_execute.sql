-- Internal trigger functions must not be callable directly through the private schema.
-- PostgreSQL does not check EXECUTE privileges when invoking a trigger function
-- as part of its owning trigger, so revoking direct execution does not affect
-- tenant, subscription, or payment notification triggers.
revoke all on function private.notify_new_tenant() from public, anon, authenticated;
revoke all on function private.notify_platform_payment() from public, anon, authenticated;
revoke all on function private.notify_subscription_status_change() from public, anon, authenticated;

comment on function private.notify_new_tenant() is
  'Internal trigger only. Direct execution is revoked from API roles.';
comment on function private.notify_platform_payment() is
  'Internal trigger only. Direct execution is revoked from API roles.';
comment on function private.notify_subscription_status_change() is
  'Internal trigger only. Direct execution is revoked from API roles.';
