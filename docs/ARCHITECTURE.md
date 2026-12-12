# Architecture

## Approach

Start with a modular monolith: one Next.js application and one dedicated Supabase PostgreSQL project. Keep business capabilities isolated by feature modules and server-side services. Do not introduce microservices, Redis or a separate API until measured scale or operational requirements justify them.

## Application layers

- App Router: route composition, layouts and request entry points.
- Components: reusable UI primitives and feature-specific views.
- Features: domain types, schemas and UI for each business capability.
- Server: authorization, domain services and data access.
- Supabase: authentication, PostgreSQL, RLS and private object storage.

## Suggested source layout

```text
src/
  app/
    (marketing)/
    (auth)/
    (workspace)/
    (platform)/
    track/
  components/
  features/
    tenants/ branches/ memberships/ permissions/ subscriptions/
    customers/ repairs/ inventory/ suppliers/ purchasing/
    point-of-sale/ payments/ expenses/ reporting/
    notifications/ warranties/ returns/ platform-admin/
  lib/
  server/
  types/
supabase/
  migrations/
  seed.sql
tests/
  unit/
  integration/
  e2e/
docs/
```

## Data boundaries

All tenant-owned rows carry tenant_id. Branch-scoped records also carry branch_id where appropriate. Foreign keys and constraints should prevent cross-tenant references. RLS policies validate the authenticated user's active membership and permitted scope. Server-side services repeat authorization checks before writes and sensitive reads.

## Transaction boundaries

Use PostgreSQL functions/RPC or server-side transactions for operations that must be atomic:
- Sale + sale items + payment + stock movements.
- Repair parts consumption + inventory movement.
- Purchase receiving + stock movements.
- Refund/return + reversal movements.
- Inter-branch dispatch and receipt.

## Storage

Use private buckets for customer/device attachments and generated documents where appropriate. Use short-lived signed URLs, strict content-type/size validation and tenant-scoped object paths.

## Environments

Development, staging and production must use separate Supabase projects and credentials. Production data must never be used as a casual test fixture. Keep Academy infrastructure completely separate.
