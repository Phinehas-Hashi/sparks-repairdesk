# SparkFix

**Repair Management Platform — Repair Smarter. Manage Better. Grow Faster.**

Powered by **Spark Stack International Tech Firm**.

SparkFix is a multi-tenant SaaS platform for phone repair shops, electronics repair businesses and electronics retailers. Each business receives an isolated workspace and can manage one or more branches, staff permissions, repair jobs, customers, retail sales, inventory and financial activity.

## Product capabilities

- Business onboarding, tenant workspaces and branch management
- Repair tickets, technician assignments, diagnostics, approvals and collection
- Retail point of sale, receipts, payment recording and returns
- Product catalogue, branch stock, suppliers, purchasing and stock transfers
- Customer directory and service history
- Expenses, reconciliation and operational reports
- Staff roles, permissions and audit history
- Subscription and trial management
- Separate platform-level administration and founder operations

## Architecture principles

- Firebase Authentication provides user sign-in and identity.
- Supabase PostgreSQL provides application data, row-level security (RLS) and transactional database functions.
- Tenant membership and branch authorization are resolved and enforced server-side.
- Browser-supplied tenant or branch IDs are untrusted input.
- Service-role credentials remain server-only.
- Stock and financial movements are auditable; ledger history is not silently overwritten.
- Sales, payments and stock operations use database transactions.
- The application is maintained as a modular monolith.
- SparkFix infrastructure remains separate from Spark Stack Academy.

## Technology stack

- Next.js App Router, React and TypeScript
- Tailwind CSS
- Firebase Authentication and Firebase Admin session verification
- Supabase PostgreSQL, RLS and database RPC functions
- Zod for input validation
- GitHub Actions for type-check, lint, build and disposable-database migration tests
- Vercel for application hosting

## Production

- Current application domain: https://sparkfix.dpdns.org
- Previous Vercel application domain: https://sparks-repairdesk.vercel.app
- Rebranding and redesign work is being prepared on the dedicated branch `rebrand/sparkfix-master-redesign`.
- Customer-facing repair tracking is currently a demonstration-only page and must not be represented as live ticket tracking until the feature is implemented and accepted. See [docs/PILOT_READINESS.md](docs/PILOT_READINESS.md).

## Local development

Requirements: Node.js 24-compatible runtime and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Do not place real secrets in Git. Configure environment variables locally and in the hosting provider.

## Ownership and data

Spark Stack International Tech Firm owns the reusable SparkFix platform and its code. Each subscribing business controls its own business records, subject to the service agreement and applicable Kenyan law.

## Further documentation

- [Business Portal Onboarding & User Guide](docs/BUSINESS_PORTAL_USER_GUIDE.md)
- [Pilot readiness and acceptance plan](docs/PILOT_READINESS.md)
- [Product specification](docs/PRODUCT_SPEC.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Security requirements](docs/SECURITY.md)
- [Database setup](docs/DATABASE_SETUP.md)
- [Purchasing and supplier management](docs/PURCHASING.md)
- [Finance and cash reconciliation](docs/FINANCE.md)
