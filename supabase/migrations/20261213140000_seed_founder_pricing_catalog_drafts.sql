-- Seed the founder-approved RepairDesk pricing catalogue as unpublished drafts.
-- This migration creates catalogue records only. It does not publish prices or activate plans/add-ons.
begin;

with plan_seed(code,name,description,monthly_price,annual_price,max_branches,max_team_members,features) as (
  values
    ('starter','Starter','For independent repair shops that need reliable day-to-day repair, sales and stock operations.',1500::numeric,15000::numeric,1,3,
      '["Repair intake and tracking","Repair collection workflow","Customer management and repair history","Inventory and stock tracking","POS sales and receipts","Expense recording","Basic financial reports","Standard support"]'::jsonb),
    ('growth','Growth','For growing repair businesses operating across multiple branches.',3500::numeric,35000::numeric,2,10,
      '["Everything in Starter","Branch-to-branch stock transfers","Supplier management and purchase orders","Cash sessions and reconciliation","Advanced staff permissions","Combined branch reporting","Business performance dashboard"]'::jsonb),
    ('professional','Professional','For established repair businesses managing several branches and larger teams.',7500::numeric,75000::numeric,5,25,
      '["Everything in Growth","Advanced analytics","Cross-branch performance comparisons","Detailed operational audit history","Advanced financial reporting","Data exports","Priority support","Advanced operational controls"]'::jsonb)
),
created_plans as (
  insert into public.platform_plans(code,name,description,is_active)
  select s.code,s.name,s.description,false
  from plan_seed s
  where not exists (select 1 from public.platform_plans p where p.code=s.code)
  returning id,code
)
insert into public.platform_plan_versions(
  plan_id,version,currency,monthly_price,annual_price,entitlements,effective_from,is_published
)
select p.id,1,'KES',s.monthly_price,s.annual_price,
  jsonb_build_object('max_branches',s.max_branches,'max_team_members',s.max_team_members,'features',s.features),
  now(),false
from plan_seed s
join public.platform_plans p on p.code=s.code
where not exists (
  select 1 from public.platform_plan_versions v where v.plan_id=p.id
);

with addon_seed(code,name,description,billing_type,unit_price,unit_label,billing_interval) as (
  values
    ('extra_branch','Additional branch','Adds one additional operating branch to the business subscription.','recurring',1000::numeric,'branch','month'),
    ('extra_team_member','Additional team member','Adds one additional staff seat to the business subscription.','recurring',200::numeric,'team member','month'),
    ('team_bundle_5','Team bundle — 5 members','Adds five additional staff seats at a bundled monthly rate.','recurring',850::numeric,'5-member bundle','month'),
    ('team_bundle_10','Team bundle — 10 members','Adds ten additional staff seats at a bundled monthly rate.','recurring',1500::numeric,'10-member bundle','month'),
    ('business_onboarding','Business onboarding and setup','Guided initial business configuration and onboarding.','one_time',3000::numeric,'business','one_time'),
    ('data_migration','Data migration and import','Assisted import and migration of eligible existing business data.','one_time',5000::numeric,'migration','one_time'),
    ('onsite_training','On-site staff training','On-site training session for business staff.','one_time',3500::numeric,'session','one_time'),
    ('premium_support','Premium support','Enhanced support arrangement for the business.','recurring',2500::numeric,'business','month'),
    ('advanced_analytics','Advanced analytics','Additional advanced analytics and reporting package.','recurring',1500::numeric,'business','month')
),
created_addons as (
  insert into public.platform_addons(code,name,description,billing_type,is_active)
  select s.code,s.name,s.description,s.billing_type,false
  from addon_seed s
  where not exists (select 1 from public.platform_addons a where a.code=s.code)
  returning id,code
)
insert into public.platform_addon_prices(
  addon_id,currency,unit_price,unit_label,billing_interval,effective_from,is_published
)
select a.id,'KES',s.unit_price,s.unit_label,s.billing_interval,now(),false
from addon_seed s
join public.platform_addons a on a.code=s.code
where not exists (
  select 1 from public.platform_addon_prices p where p.addon_id=a.id
);

commit;
