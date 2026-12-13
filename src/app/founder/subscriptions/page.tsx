import { createClient } from "@/lib/supabase/server";
import SubscriptionDirectory from "./subscription-directory";
import CommercialCatalog from "./commercial-catalog";
import AddonCatalog, { type Addon } from "./addon-catalog";
import TrialSettings from "./trial-settings";
import SubscriptionRequests, { type SubscriptionRequest } from "./subscription-requests";
import XdigitexReconciliation, { type XdigitexInvoice } from "./xdigitex-reconciliation";

type Subscription = {
  id: string;
  tenant_id: string;
  status: string;
  billing_interval: string;
  currency: string;
  current_period_end: string;
  trial_ends_at: string | null;
  plan_version_id: string;
};
type Business = { id: string; name: string };
type Plan = {
  plan_id: string; code: string; name: string; description: string | null;
  is_active: boolean; version_id: string | null; version: number | null;
  monthly_price: number | null; annual_price: number | null;
  currency: string | null; entitlements: { max_branches?: number; max_team_members?: number; features?: string[] } | null;
  is_published: boolean | null; effective_from: string | null;
};

export default async function FounderSubscriptions() {
  const db = await createClient();
  const [{ data: subscriptions, error }, { data: businesses }, { data: plans, error: plansError }, { data: addons, error: addonsError }, { data: trialSettings, error: trialError }, { data: requests, error: requestsError }, { data: xdigitexInvoices, error: xdigitexError }] = await Promise.all([
    db.from("tenant_subscriptions").select("id,tenant_id,status,billing_interval,currency,current_period_end,trial_ends_at,plan_version_id").order("created_at", { ascending: false }).limit(200),
    db.rpc("platform_founder_businesses", { p_limit: 100, p_search: null }),
    db.rpc("platform_founder_plan_catalog"),
    db.rpc("platform_founder_addon_catalog"),
    db.rpc("platform_founder_get_trial_allowances"),
    db.rpc("platform_founder_subscription_requests", {p_limit:100}),
    db.rpc("platform_founder_xdigitex_reconciliation_queue", {p_limit:100}),
  ]);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs text-white/35">Commercial operations</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Subscriptions & pricing</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Manage package pricing, capacity allowances and subscription exceptions across RepairDesk businesses.</p>
      </header>
      {plansError && <div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">The commercial catalogue could not be loaded. Confirm the founder pricing migration has been applied.</div>}
      <CommercialCatalog plans={(plans ?? []) as Plan[]}/>
      {addonsError && <div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">The add-on catalogue could not be loaded. Confirm the founder pricing migration has been applied.</div>}
      <AddonCatalog addons={(addons ?? []) as Addon[]}/>
      {trialError && <div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">Trial capacity settings are unavailable until the branch and staff administration migration is applied.</div>}
      <TrialSettings settings={(trialSettings?.[0] ?? {max_branches:1,max_team_members:3}) as {max_branches:number;max_team_members:number}}/>
      {requestsError && <div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">Subscription requests are unavailable until the request workflow migration is applied.</div>}
      <SubscriptionRequests requests={(requests ?? []) as SubscriptionRequest[]}/>
      {xdigitexError && <div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">Xdigitex reconciliation queue is unavailable until the checkout migration is applied.</div>}
      <XdigitexReconciliation invoices={(xdigitexInvoices ?? []) as XdigitexInvoice[]}/>
      <div className="border-t border-white/[.08] pt-7">
        <div className="mb-5"><h2 className="text-xl font-semibold">Business subscriptions</h2><p className="mt-1 text-xs text-white/40">Trial periods, renewals and subscription exceptions.</p></div>
        {error && <div role="alert" className="mb-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">Subscription records are unavailable. Confirm the billing read policies and founder role.</div>}
        <SubscriptionDirectory subscriptions={(subscriptions ?? []) as Subscription[]} businesses={(businesses ?? []) as Business[]}/>
      </div>
    </div>
  );
}
