-- Prevent tenant identity reassignment through product/supplier update APIs.
revoke update on public.inventory_products from authenticated;
grant update (sku,name,category,description,unit,barcode,cost_price,selling_price,reorder_level,is_active,updated_at)
on public.inventory_products to authenticated;
revoke update on public.inventory_suppliers from authenticated;
grant update (name,phone,email,notes,is_active)
on public.inventory_suppliers to authenticated;
