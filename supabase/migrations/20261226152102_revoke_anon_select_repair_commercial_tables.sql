-- Remove inherited anonymous SELECT privileges from repair commercial tables.
-- Authenticated reads remain governed by the branch-scoped RLS policies.
revoke all privileges on table
  public.repair_payments,
  public.repair_warranty_claims,
  public.repair_warranty_claim_events,
  public.repair_payment_intents,
  public.repair_part_reservations
from public, anon;

grant select on table
  public.repair_payments,
  public.repair_warranty_claims,
  public.repair_warranty_claim_events,
  public.repair_payment_intents,
  public.repair_part_reservations
to authenticated;

revoke insert, update, delete, truncate, references, trigger on table
  public.repair_payments,
  public.repair_warranty_claims,
  public.repair_warranty_claim_events,
  public.repair_payment_intents,
  public.repair_part_reservations
from authenticated;
