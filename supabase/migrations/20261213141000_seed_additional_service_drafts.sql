-- Additional professional services for the Founder catalogue.
-- Fixed-price services are seeded as unpublished drafts. Quotation services remain enquiry-only.
begin;

with addon_seed(code,name,description,billing_type,unit_price,unit_label,billing_interval) as (
  values
    ('business_website_setup','Business website setup','Professional business website setup. Starting price; final scope may change the quotation.','one_time',15000::numeric,'website setup','one_time'),
    ('custom_branding_setup','Custom branding and business configuration','Custom branding and business configuration. Starting price; final scope may change the quotation.','one_time',5000::numeric,'branding setup','one_time')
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
