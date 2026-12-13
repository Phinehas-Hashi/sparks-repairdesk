-- Repair the catalogue seed: ensure every draft plan/add-on has its unpublished price row.
-- Safe to run repeatedly; no active or published pricing is changed.
begin;

with plan_seed(code,monthly_price,annual_price,max_branches,max_team_members,features) as (
  values
    ('starter',1500::numeric,15000::numeric,1,3,'["Repair intake and tracking","Repair collection workflow","Customer management and repair history","Inventory and stock tracking","POS sales and receipts","Expense recording","Basic financial reports","Standard support"]'::jsonb),
    ('growth',3500::numeric,35000::numeric,2,10,'["Everything in Starter","Branch-to-branch stock transfers","Supplier management and purchase orders","Cash sessions and reconciliation","Advanced staff permissions","Combined branch reporting","Business performance dashboard"]'::jsonb),
    ('professional',7500::numeric,75000::numeric,5,25,'["Everything in Growth","Advanced analytics","Cross-branch performance comparisons","Detailed operational audit history","Advanced financial reporting","Data exports","Priority support","Advanced operational controls"]'::jsonb)
)
insert into public.platform_plan_versions(plan_id,version,currency,monthly_price,annual_price,entitlements,effective_from,is_published)
select p.id,1,'KES',s.monthly_price,s.annual_price,
  jsonb_build_object('max_branches',s.max_branches,'max_team_members',s.max_team_members,'features',s.features),
  now(),false
from plan_seed s
join public.platform_plans p on p.code=s.code
where not exists(select 1 from public.platform_plan_versions v where v.plan_id=p.id);

with addon_seed(code,unit_price,unit_label,billing_interval) as (
  values
    ('extra_branch',1000::numeric,'branch','month'),
    ('extra_team_member',200::numeric,'team member','month'),
    ('team_bundle_5',850::numeric,'5-member bundle','month'),
    ('team_bundle_10',1500::numeric,'10-member bundle','month'),
    ('business_onboarding',3000::numeric,'business','one_time'),
    ('data_migration',5000::numeric,'migration','one_time'),
    ('onsite_training',3500::numeric,'session','one_time'),
    ('premium_support',2500::numeric,'business','month'),
    ('advanced_analytics',1500::numeric,'business','month'),
    ('business_website_setup',15000::numeric,'website setup','one_time'),
    ('custom_branding_setup',5000::numeric,'branding setup','one_time')
)
insert into public.platform_addon_prices(addon_id,currency,unit_price,unit_label,billing_interval,effective_from,is_published)
select a.id,'KES',s.unit_price,s.unit_label,s.billing_interval,now(),false
from addon_seed s
join public.platform_addons a on a.code=s.code
where not exists(select 1 from public.platform_addon_prices ap where ap.addon_id=a.id);

commit;