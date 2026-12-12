# Repair intake data model

This stage adds the first persistent operational records to the isolated RepairDesk Supabase project.

## Tables
- `customers`: one customer record per tenant and normalized contact phone (normalization is currently caller responsibility).
- `repair_tickets`: branch-bound device intake, fault, condition, accessories, estimate, technician reference and current workflow status.
- `repair_ticket_events`: append-only event history tied to the same tenant, branch and ticket.

## Creating a ticket
Use the authenticated Supabase RPC `create_repair_ticket`. It checks the signed-in user's active tenant role and branch access, upserts the customer by tenant + phone, generates a daily ticket number, inserts the ticket and writes the initial `received` event in one transaction. Ticket numbering is serialized per tenant with a transaction advisory lock.

## Access model
- All three tables have RLS enabled and forced.
- Customer reads are tenant-scoped.
- Repair ticket and event reads are branch-scoped through `private.can_access_branch`.
- Ticket intake is limited to owner, admin, branch manager, receptionist and technician roles with branch access.
- The ticket RPC is SECURITY INVOKER; it does not elevate privileges.
- Ticket events have no update/delete grants. Event insertion is constrained to the ticket's current status.

## Not yet implemented
This schema is the persistence foundation, not the complete repair workflow. Status transitions, approvals, technician assignment, diagnosis/estimate editing, QC gates, customer OTP tracking and notifications still need dedicated server-side commands and tests. Do not expose IMEI/serial values or customer contact details on the public tracking route.
