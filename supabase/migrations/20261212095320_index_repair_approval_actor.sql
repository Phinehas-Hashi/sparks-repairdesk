-- Cover the approval actor foreign key for cleanup and audit lookups.
create index if not exists repair_tickets_approved_by_idx
on public.repair_tickets(approved_by);
