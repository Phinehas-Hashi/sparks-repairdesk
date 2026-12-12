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

The repository is at the foundation stage. No production database, payment provider, customer data or live deployment is connected yet.

See [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/SECURITY.md](docs/SECURITY.md) for the initial product and engineering specifications.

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
