import { createClient } from "@/lib/supabase/server";
import SubscriptionDirectory from "./subscription-directory";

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

export default async function FounderSubscriptions() {
  const db = await createClient();
  const [{ data: subscriptions, error }, { data: businesses }] = await Promise.all([
    db.from("tenant_subscriptions").select("id,tenant_id,status,billing_interval,currency,current_period_end,trial_ends_at,plan_version_id").order("created_at", { ascending: false }).limit(200),
    db.rpc("platform_founder_businesses", { p_limit: 100, p_search: null }),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs text-white/35">Commercial operations</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Subscriptions</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Monitor trial periods, renewals and subscription exceptions across workspaces. Select a record to inspect its billing timeline.</p>
      </header>
      {error && <div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">Subscription records are unavailable. Confirm the billing read policies and founder role.</div>}
      <SubscriptionDirectory subscriptions={(subscriptions ?? []) as Subscription[]} businesses={(businesses ?? []) as Business[]}/>
      <p className="text-[10px] text-white/25">This view is read-only. Plan prices remain unpublished until commercial approval. No billing action is performed from this screen.</p>
    </div>
  );
}
