begin;

create extension if not exists pgtap with schema extensions;
select plan(23);

-- First owner: create a typed electronics workspace using a verified Firebase identity.
select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"workspace-owner-test-001","role":"authenticated","email":"workspace-owner@example.test","email_verified":true}',
  true
);
set local role authenticated;

select ok(
  public.provision_firebase_identity('Workspace Owner Test') is not null,
  'workspace owner identity is provisioned'
);

select ok(
  public.create_repairdesk_workspace(
    'Electronics Workspace Test',
    'electronics-workspace-test',
    'Main Branch',
    'electronics_shop',
    array['electronics','repairs']::text[]
  ) is not null,
  'typed workspace is created atomically'
);

select ok(
  (select count(*)=1 from public.tenant_capacity_summary()),
  'legacy workspace RPC remains compatible for a single-workspace user'
);

select is(
  (select business_type from public.tenants where slug='electronics-workspace-test'),
  'electronics_shop',
  'primary business type is stored'
);

select ok(
  private.tenant_has_module(
    (select id from public.tenants where slug='electronics-workspace-test'),
    'electronics'
  ),
  'primary electronics module is enabled'
);

select ok(
  private.tenant_has_module(
    (select id from public.tenants where slug='electronics-workspace-test'),
    'repairs'
  ),
  'optional repairs module can be enabled'
);

select ok(
  not private.tenant_has_module(
    (select id from public.tenants where slug='electronics-workspace-test'),
    'retail'
  ),
  'unselected retail module remains disabled'
);

select ok(
  public.tenant_has_module(
    (select id from public.tenants where slug='electronics-workspace-test'),
    'electronics'
  ),
  'public authenticated RPC exposes enabled module check'
);

select ok(
  not public.tenant_has_module(
    (select id from public.tenants where slug='electronics-workspace-test'),
    'retail'
  ),
  'public authenticated RPC denies disabled module'
);

select public.create_repairdesk_workspace(
  'Repairs Only Workspace Test',
  'repairs-only-workspace-test',
  'Main Branch',
  'repair_shop',
  array['repairs']::text[]
);

select throws_ok(
  $test$select * from public.tenant_capacity_summary()$test$,
  '42501',
  'Select an active workspace before continuing',
  'legacy workspace RPC fails closed when the caller has multiple workspaces'
);

select throws_ok(
  $test$insert into public.inventory_products(tenant_id,sku,name,created_by)
    values (
      (select id from public.tenants where slug='repairs-only-workspace-test'),
      'MODULE-BLOCK-001','Disabled Commerce Product',private.current_app_user_id()
    )$test$,
  '42501',
  'Workspace module access denied',
  'disabled commerce module blocks direct inventory writes'
);

-- Inventory product visibility is intentionally retained for repair-part lookup.

-- Seed a fixture while bypassing the module trigger, then prove that a SECURITY DEFINER
-- stock RPC cannot bypass the module entitlement.
reset role;
alter table public.inventory_products disable trigger enforce_module_inventory_products;
insert into public.inventory_products(tenant_id,sku,name,created_by)
select t.id,'MODULE-STOCK-001','Module Boundary Fixture',private.current_app_user_id()
from public.tenants t where t.slug='repairs-only-workspace-test';
alter table public.inventory_products enable trigger enforce_module_inventory_products;

set local role authenticated;

select is(
  (select count(*)::integer from public.inventory_products
   where tenant_id=(select id from public.tenants where slug='repairs-only-workspace-test')),
  1,
  'repairs module can read the spare-parts catalogue without enabling commerce'
);

select throws_ok(
  $test$select public.record_stock_movement(
    (select id from public.tenants where slug='repairs-only-workspace-test'),
    (select id from public.branches where tenant_id=(select id from public.tenants where slug='repairs-only-workspace-test') limit 1),
    (select id from public.inventory_products where sku='MODULE-STOCK-001'),
    'adjustment_in',1,null,null,null
  )$test$,
  '42501',
  'Workspace module access denied',
  'SECURITY DEFINER stock RPC cannot bypass disabled commerce module'
);


select throws_ok(
  $test$select public.create_repairdesk_workspace(
    'Invalid Workspace','invalid-workspace-test','Main Branch','electronics_shop',array['retail']::text[]
  )$test$,
  '22023',
  'The primary business module must be enabled',
  'primary module cannot be omitted from enabled modules'
);

select throws_ok(
  $test$select public.create_repairdesk_workspace(
    'Invalid Workspace','invalid-type-workspace-test','Main Branch','other_shop',array['repairs']::text[]
  )$test$,
  '22023',
  'Select a valid primary business type',
  'unsupported business type is rejected'
);

-- Seed a legacy workspace without assigning a type. Existing operational access is preserved.
reset role;
insert into public.tenants(name,slug,created_by)
select 'Legacy Workspace Test','legacy-workspace-test',private.current_app_user_id();
insert into public.tenant_members(tenant_id,user_id,role,status,joined_at)
select id,private.current_app_user_id(),'owner','active',now()
from public.tenants where slug='legacy-workspace-test';

set local role authenticated;

select is(
  (select workspace_configuration_status from public.tenants where slug='legacy-workspace-test'),
  'legacy_pending',
  'existing workspaces remain pending owner classification'
);

select ok(
  private.tenant_has_module((select id from public.tenants where slug='legacy-workspace-test'),'repairs'),
  'legacy workspace retains repairs access'
);

select ok(
  private.tenant_has_module((select id from public.tenants where slug='legacy-workspace-test'),'retail'),
  'legacy workspace retains retail access'
);

select ok(
  not private.tenant_has_module((select id from public.tenants where slug='legacy-workspace-test'),'electronics'),
  'legacy workspace does not silently enable electronics'
);

select set_config(
  'request.jwt.claims',
  '{"iss":"https://securetoken.google.com/spark-repairdesk","aud":"spark-repairdesk","sub":"workspace-other-test-002","role":"authenticated","email":"workspace-other@example.test","email_verified":true}',
  true
);
select public.provision_firebase_identity('Workspace Other Test');

select throws_ok(
  $test$select public.configure_repairdesk_workspace(
    (select id from public.tenants where slug='electronics-workspace-test'),
    'electronics_shop',
    array['electronics']::text[]
  )$test$,
  '42501',
  'Only the business owner can configure this workspace',
  'unrelated user cannot change another tenant module configuration'
);

select throws_ok(
  $test$select * from public.tenant_capacity_summary(
    (select id from public.tenants where slug='electronics-workspace-test')
  )$test$,
  '42501',
  'Owner or administrator access required',
  'selected tenant must belong to the active user'
);

select throws_ok(
  $test$select * from public.tenant_support_case_history(
    (select id from public.tenants where slug='electronics-workspace-test')
  )$test$,
  '42501',
  'Active business membership required',
  'support history cannot cross tenant boundaries'
);

select throws_ok(
  'insert into public.tenant_modules(tenant_id,module_code,is_enabled) values ((select id from public.tenants where slug=''electronics-workspace-test''),''retail'',true)',
  '42501',
  'permission denied for table tenant_modules',
  'authenticated users cannot directly modify module configuration'
);

select * from finish();
rollback;
