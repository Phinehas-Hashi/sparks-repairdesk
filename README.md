# Spark RepairDesk

**A multi-branch business management platform for phone repair shops and electronics retailers.**

Owned and developed by **Spark Stack International Tech Firm**.

## Product direction

Spark RepairDesk is a multi-tenant SaaS platform. Each business gets an isolated workspace and can operate one or more branches, manage staff permissions, process retail sales, track repairs, control inventory and review financial activity.

### Core modules
- Business onboarding, tenant workspaces and branch management
- Repair tickets, technician assignments, diagnostics, approvals and collection
- Retail point of sale, receipts, payment recording and returns
- Product catalogue, branch stock, suppliers, purchasing and stock transfers
- Customer directory and service history
- Expenses, reconciliation and operational reports
- Staff roles, permissions and audit history
- Subscription and trial management
- Platform-level administration and support for Spark Stack

## Architecture principles

- Firebase Authentication provides user sign-in and identity.
- Supabase PostgreSQL provides application data, row-level security (RLS) and transactional database functions.
- Tenant membership and branch authorization are resolved and enforced server-side.
- Browser-supplied tenant or branch IDs are untrusted input.
- Service-role credentials remain server-only.
- Stock and financial movements are auditable; ledger history is not silently overwritten.
- Sales, payments and stock operations use database transactions.
- The application is maintained as a modular monolith.
- This repository, database and deployment are separate from Spark Stack Academy.

## Technology stack

- Next.js App Router, React and TypeScript
- Tailwind CSS
- Firebase Authentication and Firebase Admin session verification
- Supabase PostgreSQL, RLS and database RPC functions
- Zod for input validation
- GitHub Actions for type-check, lint, build and disposable-database migration tests
- Vercel for application hosting

## Current release status

- Production application: https://sparks-repairdesk.vercel.app
- Latest recorded production deployment is READY from `main` commit `cd089956c56fbeac82f00c2cfb07bc0125e3a58d`.
- The subscription checkout and founder reconciliation workflow has been tested by the product owner and confirmed active.
- The latest recorded GitHub Actions run passed type checking, lint, production build, clean local database migration reset and database regression tests.
- Pilot readiness is still being verified. In particular, customer-facing repair tracking is currently a demonstration-only page and must not be represented as live ticket tracking. See [docs/PILOT_READINESS.md](docs/PILOT_READINESS.md) for the release gates and manual acceptance plan.

## Official business documentation

- [Business Portal Onboarding & User Guide](docs/BUSINESS_PORTAL_USER_GUIDE.md) — onboarding and day-to-day operating instructions for owners, managers and staff.
- [Pilot readiness and acceptance plan](docs/PILOT_READINESS.md) — release gates and manual acceptance evidence.

## Local development

Requirements: Node.js 24-compatible runtime and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Do not place real secrets in Git. Configure environment variables locally and in the hosting provider.

## Ownership and data

Spark Stack International Tech Firm owns the reusable Spark RepairDesk platform and its code. Each subscribing business controls its own business records, subject to the service agreement and applicable Kenyan law.

## Further documentation

- [Product specification](docs/PRODUCT_SPEC.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Security requirements](docs/SECURITY.md)
- [Database setup](docs/DATABASE_SETUP.md)
- [Purchasing and supplier management](docs/PURCHASING.md)
- [Finance and cash reconciliation](docs/FINANCE.md)
