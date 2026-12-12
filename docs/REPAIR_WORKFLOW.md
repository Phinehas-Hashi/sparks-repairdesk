# Repair workflow

## Status sequence
`received → diagnosing → awaiting_approval → awaiting_parts → in_repair → quality_check → ready → collected`

A customer may decline while approval is pending. Authorized staff can cancel or mark a device unrepairable from an active stage. Closed tickets cannot be reopened by ordinary workflow updates.

## Staff responsibilities
- **Owner / admin / branch manager:** assign branch technicians, manage estimates and warranty, oversee transitions.
- **Receptionist:** submit estimates, record customer approval or decline, cancel tickets, confirm collection.
- **Technician:** begin diagnosis when assigned, save diagnosis, move assigned work through parts received, repair and quality check, and record quality results.
- **Cashier:** confirm collection of a Ready ticket only. The database rejects edits to any other ticket fields for this role.

## Approval evidence
When a customer approves an estimate, staff must record the method (in person, phone, WhatsApp, SMS or written consent). The signed-in staff member and timestamp are stored with an optional note. Work cannot start from `awaiting_approval` without this evidence.

## Quality control
A repair cannot move from `quality_check` to `ready` unless the check passes and notes are recorded. A failed check returns the ticket to `in_repair`. The quality result and notes remain on the ticket.

## Collection and warranty
Collection records a timestamp and appends a status event. Managers can set a warranty duration from 0 to 3,650 days. This stage records the warranty term; warranty claim handling is a later workflow.

## Data integrity
- Database triggers enforce legal transitions and role restrictions, not only UI visibility.
- Ticket identity, intake details and branch ownership cannot be changed through the workflow editor.
- Status changes append an immutable event row.
- RLS scopes ticket and event access to tenant and branch membership.
- Approval and quality evidence can only be written at the relevant workflow stage.
- Customer tracking remains separate and must not reveal contact details, IMEI or serial data based on a ticket number alone.

## Remaining work
Inventory allocation/deduction, payments and balances, repair-part usage, customer notifications, warranty claims, OTP-based public tracking and end-to-end tests with real tenant users are not included in this workflow stage.
