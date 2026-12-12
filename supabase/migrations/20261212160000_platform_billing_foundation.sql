-- Spark RepairDesk SaaS platform billing foundation.
-- No plans/prices are seeded: commercial figures remain draft until founder approval.
-- This migration is committed for review only and has NOT been applied to the live database.
begin;

create table if not exists private.platform_operators (
  app_user_id uuid primary key references private.app_users(id) on delete cascade,
  operator_role text not null default 'owner' check (operator_role in ('owner','support','billing')),
  created_at timestamptz not null default now()
);
revoke all on private.platform_operators from public, anon, authenticated;
alter table private.platform_operators enable row level security;
alter table private.platform_operators force row level security;

create or replace function private.is_platform_operator(p_roles text[] default array['owner','billing','support'])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.platform_operators po
    where po.app_user_id = private.current_app_user_id()
      and po.operator_role = any(p_roles)
  )
$$;
revoke all on function private.is_platform_operator(text[]) from public, anon;
grant execute on function private.is_platform_operator(text[]) to authenticated;

create table if not exists public.platform_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.platform_plan_versions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.platform_plans(id),
  version integer not null check (version > 0),
  currency char(3) not null default 'KES',
  monthly_price numeric(12,2) not null check (monthly_price >= 0),
  annual_price numeric(12,2) not null check (annual_price >= 0),
  entitlements jsonb not null default '{}'::jsonb,
  effective_from timestamptz not null default now(),
  effective_until timestamptz,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique(plan_id, version),
  check (effective_until is null or effective_until > effective_from)
);

create table if not exists public.platform_addons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  billing_type text not null check (billing_type in ('recurring','usage','one_time')),
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.platform_addon_prices (
  id uuid primary key default gen_random_uuid(),
  addon_id uuid not null references public.platform_addons(id),
  currency char(3) not null default 'KES',
  unit_price numeric(12,2) not null check (unit_price >= 0),
  unit_label text not null default 'unit',
  billing_interval text not null check (billing_interval in ('month','year','one_time','usage')),
  effective_from timestamptz not null default now(),
  effective_until timestamptz,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  check (effective_until is null or effective_until > effective_from)
);

create table if not exists public.tenant_subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  plan_version_id uuid not null references public.platform_plan_versions(id),
  status text not null check (status in ('trialing','active','past_due','grace_period','restricted','cancelled','paused')),
  billing_interval text not null check (billing_interval in ('month','year')),
  currency char(3) not null default 'KES',
  trial_started_at timestamptz,
  trial_ends_at timestamptz,
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz not null,
  grace_ends_at timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (current_period_end > current_period_start)
);
create index if not exists tenant_subscriptions_tenant_status_idx
  on public.tenant_subscriptions(tenant_id,status,current_period_end);

create table if not exists public.tenant_subscription_items (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.tenant_subscriptions(id),
  addon_price_id uuid not null references public.platform_addon_prices(id),
  quantity integer not null default 1 check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  currency char(3) not null default 'KES',
  created_at timestamptz not null default now()
);

create table if not exists public.platform_invoices (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  subscription_id uuid references public.tenant_subscriptions(id),
  invoice_number text not null unique,
  currency char(3) not null default 'KES',
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  tax_amount numeric(12,2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(12,2) not null default 0 check (total_amount >= 0),
  amount_paid numeric(12,2) not null default 0 check (amount_paid >= 0),
  status text not null check (status in ('draft','issued','partially_paid','paid','void','overdue')),
  issued_at timestamptz,
  due_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.platform_invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.platform_invoices(id),
  description text not null,
  quantity numeric(12,2) not null default 1 check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  line_total numeric(12,2) not null check (line_total >= 0),
  price_reference jsonb not null default '{}'::jsonb
);

create table if not exists public.platform_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.platform_invoices(id),
  provider text not null,
  provider_reference text,
  idempotency_key text not null unique,
  amount numeric(12,2) not null check (amount > 0),
  currency char(3) not null default 'KES',
  status text not null check (status in ('created','pending','succeeded','failed','cancelled')),
  failure_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(provider,provider_reference)
);

create table if not exists public.platform_payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.platform_invoices(id),
  attempt_id uuid unique references public.platform_payment_attempts(id),
  provider text not null,
  provider_reference text not null,
  amount numeric(12,2) not null check (amount > 0),
  currency char(3) not null default 'KES',
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(provider,provider_reference)
);

create table if not exists public.tenant_usage_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  event_key text not null,
  quantity numeric(14,3) not null default 1 check (quantity > 0),
  source_reference text,
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists tenant_usage_events_lookup_idx
  on public.tenant_usage_events(tenant_id,event_key,occurred_at);

-- Tenant owners can view their own subscription and invoices; platform operators
-- can view platform billing. Writes are performed only by trusted server processes.
alter table public.platform_plans enable row level security;
alter table public.platform_plan_versions enable row level security;
alter table public.platform_addons enable row level security;
alter table public.platform_addon_prices enable row level security;
alter table public.tenant_subscriptions enable row level security;
alter table public.tenant_subscription_items enable row level security;
alter table public.platform_invoices enable row level security;
alter table public.platform_invoice_items enable row level security;
alter table public.platform_payment_attempts enable row level security;
alter table public.platform_payments enable row level security;
alter table public.tenant_usage_events enable row level security;

create policy "Authenticated users can view active plans"
on public.platform_plans for select to authenticated
using (is_active or (select private.is_platform_operator()));

create policy "Authenticated users can view published plan versions"
on public.platform_plan_versions for select to authenticated
using (is_published or (select private.is_platform_operator()));

create policy "Authenticated users can view active add-ons"
on public.platform_addons for select to authenticated
using (is_active or (select private.is_platform_operator()));

create policy "Authenticated users can view published add-on prices"
on public.platform_addon_prices for select to authenticated
using (is_published or (select private.is_platform_operator()));

create policy "Tenant owners and platform operators can view subscriptions"
on public.tenant_subscriptions for select to authenticated
using (
  (select private.is_platform_operator())
  or exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = tenant_subscriptions.tenant_id
      and tm.user_id = (select private.current_app_user_id())
      and tm.status = 'active' and tm.role in ('owner','admin')
  )
);

create policy "Tenant owners and platform operators can view subscription items"
on public.tenant_subscription_items for select to authenticated
using (
  (select private.is_platform_operator())
  or exists (
    select 1 from public.tenant_subscriptions s
    join public.tenant_members tm on tm.tenant_id=s.tenant_id
    where s.id=tenant_subscription_items.subscription_id
      and tm.user_id=(select private.current_app_user_id())
      and tm.status='active' and tm.role in ('owner','admin')
  )
);

create policy "Tenant owners and platform operators can view invoices"
on public.platform_invoices for select to authenticated
using (
  (select private.is_platform_operator())
  or exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id=platform_invoices.tenant_id
      and tm.user_id=(select private.current_app_user_id())
      and tm.status='active' and tm.role in ('owner','admin')
  )
);

create policy "Tenant owners and platform operators can view invoice items"
on public.platform_invoice_items for select to authenticated
using (
  (select private.is_platform_operator())
  or exists (
    select 1 from public.platform_invoices i
    join public.tenant_members tm on tm.tenant_id=i.tenant_id
    where i.id=platform_invoice_items.invoice_id
      and tm.user_id=(select private.current_app_user_id())
      and tm.status='active' and tm.role in ('owner','admin')
  )
);

create policy "Platform operators can view payment attempts"
on public.platform_payment_attempts for select to authenticated
using ((select private.is_platform_operator()));

create policy "Platform operators can view payments"
on public.platform_payments for select to authenticated
using ((select private.is_platform_operator()));

create policy "Platform operators can view usage events"
on public.tenant_usage_events for select to authenticated
using ((select private.is_platform_operator()));

revoke all on public.platform_plans, public.platform_plan_versions,
  public.platform_addons, public.platform_addon_prices,
  public.tenant_subscriptions, public.tenant_subscription_items,
  public.platform_invoices, public.platform_invoice_items,
  public.platform_payment_attempts, public.platform_payments,
  public.tenant_usage_events from public, anon, authenticated;

grant select on public.platform_plans, public.platform_plan_versions,
  public.platform_addons, public.platform_addon_prices,
  public.tenant_subscriptions, public.tenant_subscription_items,
  public.platform_invoices, public.platform_invoice_items,
  public.platform_payment_attempts, public.platform_payments,
  public.tenant_usage_events to authenticated;

comment on schema private is 'Private application authorization helpers and identity mappings.';
comment on table public.tenant_subscriptions is 'Spark Stack SaaS subscription billing; separate from tenant shop sales and finance.';
comment on table public.platform_payments is 'Payments received by Spark Stack for RepairDesk subscriptions, never shop customer payments.';

commit;
