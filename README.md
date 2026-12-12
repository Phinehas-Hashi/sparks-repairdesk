# Spark RepairDesk

**A multi-branch business management platform for phone repair shops and electronics retailers.**

Owned and developed by **Spark Stack International Tech Firm**.

## Product direction

Spark RepairDesk is a multi-tenant SaaS platform. Each business gets an isolated workspace, can operate one or more branches, manage staff permissions, process retail sales, track repairs, control inventory and review financial activity.

### Core modules
- Business onboarding, tenant workspaces and branch management
- Repair tickets, technician assignments, diagnostics, approvals and collection
- Retail point of sale, receipts and payment recording
- Product catalogue, branch stock, suppliers, purchasing and stock transfers
- Customer directory and service history
- Expenses, reconciliation and operational reports
- Staff roles, permissions and audit history
- Subscription and trial management
- Platform-level administration for Spark Stack

## Architecture principles

- Separate tenant data with PostgreSQL row-level security (RLS).
- Enforce membership, role and branch authorization on the server.
- Treat browser-supplied tenant or branch IDs as untrusted input.
- Keep service-role credentials server-only.
- Use auditable stock and financial movements; do not silently overwrite ledger history.
- Use database transactions for sales, payments and stock deductions.
- Build as a modular monolith before considering distributed services.
- Keep this repository, database and deployment separate from Spark Stack Academy.

## Planned stack

- Next.js App Router, React and TypeScript (strict)
- Tailwind CSS
- Supabase Auth, PostgreSQL and Storage
- Zod for input validation
- React Hook Form for forms
- Vitest and Playwright for testing
- Vercel for application hosting

## Development status

The dedicated Supabase project is provisioned and the first tenant/access migration is applied. The current database foundation includes profiles, tenant records, staff membership, branches, branch membership, a seven-day trial default and RLS policies. Operational modules and end-to-end tests are still in progress; no production deployment has been made.

See [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/SECURITY.md](docs/SECURITY.md) and [docs/DATABASE_SETUP.md](docs/DATABASE_SETUP.md).

## Local development

Requirements: Node.js 24 LTS-compatible runtime and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Do not place real secrets in Git. Configure environment variables locally and in the hosting provider.

## Ownership and data

Spark Stack International Tech Firm owns the reusable Spark RepairDesk platform and its code. Each subscribing business controls its own business records, subject to the service agreement and applicable Kenyan law.


## Purchasing and supplier management

Purchase orders, partial goods receiving, discrepancy capture and supplier payable ledger are documented in [docs/PURCHASING.md](docs/PURCHASING.md). Goods receipt updates stock and records supplier liability atomically; supplier payments are separate ledger debits.


## Finance and cash reconciliation

The finance module records operating expenses, calculates month-to-date POS trading metrics and supports branch cash drawer opening/closing with expected-cash reconciliation. See [docs/FINANCE.md](docs/FINANCE.md) for metric definitions, limitations and controls.
