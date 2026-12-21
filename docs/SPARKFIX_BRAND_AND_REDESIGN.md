# SparkFix Brand & Redesign System

Status: approved product identity; implementation in progress.

## Brand identity
- Product name: SparkFix
- Product category: Repair Management Platform
- Tagline: Repair Smarter. Manage Better. Grow Faster.
- Endorsement: Powered by Spark Stack International
- Audience: phone repair shops, electronics repair businesses and electronics retailers.

## Brand character
Confident, practical, precise, trustworthy and modern. The product should feel like serious business software: clear hierarchy, fast workflows, predictable controls and calm visual feedback. Avoid gimmicky gradients, excessive glow, decorative motion and crowded dashboards.

## Visual system
- Foundation: deep graphite / near-black surfaces.
- Primary accent: warm electric amber (#F2B84B).
- Highlight: pale amber (#FFD27A).
- Primary text: soft white (#F5F6F7).
- Secondary text: cool muted grey (#A3ABB5).
- Success, warning and danger must use distinct semantic colours and must not rely on colour alone.
- Use restrained borders, consistent radii, deliberate whitespace and legible typography.
- Respect reduced-motion preferences and support narrow mobile screens.

## Product experience principles
1. Keep the business workspace, Spark Stack admin portal and founder portal distinct.
2. Preserve tenant isolation, branch scope, role permissions and existing records.
3. Prioritise mobile-friendly repair intake and technician workflows.
4. Make status, next action, owner and due date obvious on operational records.
5. Keep financial figures auditable and distinguish revenue, collections and profit.
6. Never imply a feature is live when it is still a demo or placeholder.
7. Do not collect device unlock PINs or passwords.
8. Do not change production data or credentials as part of a visual rebrand.

## Redesign workstreams
- Public marketing site and product messaging.
- Authentication, registration and onboarding identity.
- Business workspace navigation, dashboard and responsive layouts.
- Repair tickets, customer records, inventory, POS, purchasing and finance UX.
- Admin and founder portal visual consistency while preserving access separation.
- Accessibility, loading/error/empty states, performance and regression tests.

## Release safeguards
- Work on `rebrand/sparkfix-master-redesign`; do not commit experimental work to `main`.
- Run type-check, lint, tests and production build.
- Review database migrations and authorization/RLS impact before any schema change.
- Keep existing production integrations and secrets unchanged unless separately approved.
- Deploy only after preview acceptance and production-readiness checks.
