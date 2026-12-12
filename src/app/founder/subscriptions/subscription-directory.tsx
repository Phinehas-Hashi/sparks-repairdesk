"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, CreditCard, X, Clock3, Building2 } from "lucide-react";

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
const date = (value: string | null) => value ? new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(new Date(value)) : "Not scheduled";
const statusTone = (status: string) => ["active","trialing"].includes(status) ? "border-emerald-400/20 bg-emerald-400/[.07] text-emerald-300" : ["past_due","grace_period"].includes(status) ? "border-amber-400/20 bg-amber-400/[.07] text-amber-200" : ["restricted","cancelled","paused"].includes(status) ? "border-red-400/20 bg-red-400/[.07] text-red-300" : "border-white/10 bg-white/[.04] text-white/55";

export default function SubscriptionDirectory({ subscriptions, businesses }: { subscriptions: Subscription[]; businesses: Business[] }) {
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<Subscription | null>(null);
  const names = useMemo(() => new Map(businesses.map((business) => [business.id, business.name])), [businesses]);
  const statuses = [...new Set(subscriptions.map((subscription) => subscription.status))].sort();
  const filtered = subscriptions.filter((subscription) => filter === "all" || subscription.status === filter);
  const attention = subscriptions.filter((subscription) => ["past_due","grace_period","restricted"].includes(subscription.status)).length;
  return <>
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-4"><p className="text-[11px] text-white/40">Subscription records</p><p className="mt-2 text-2xl font-semibold">{subscriptions.length}</p></div>
      <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-4"><p className="text-[11px] text-white/40">Active subscriptions</p><p className="mt-2 text-2xl font-semibold">{subscriptions.filter((item) => item.status === "active").length}</p></div>
      <div className="rounded-2xl border border-amber-400/15 bg-amber-400/[.035] p-4"><p className="text-[11px] text-amber-200/65">Need attention</p><p className="mt-2 text-2xl font-semibold text-amber-100">{attention}</p></div>
    </div>
    <div className="flex items-center gap-2 overflow-x-auto pb-1"><span className="shrink-0 text-[10px] text-white/30">Filter</span>{["all",...statuses].map((status) => <button key={status} type="button" onClick={() => setFilter(status)} className={`shrink-0 rounded-full border px-3 py-1.5 text-[10px] capitalize ${filter===status?"border-[#d8ad58]/35 bg-[#d8ad58]/10 text-[#e8c77e]":"border-white/10 text-white/40"}`}>{status==="all"?"All":status.replaceAll("_"," ")}</button>)}</div>
    <div className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#15181d]">
      <div className="hidden grid-cols-[1.4fr_.8fr_.7fr_.8fr] gap-3 border-b border-white/[.07] px-5 py-3 text-[10px] uppercase tracking-wider text-white/35 sm:grid"><span>Business</span><span>Status</span><span>Billing</span><span>Period end</span></div>
      <div className="divide-y divide-white/[.06]">{filtered.map((subscription) => <button type="button" key={subscription.id} onClick={() => setSelected(subscription)} className="grid w-full grid-cols-1 gap-2 px-4 py-4 text-left transition hover:bg-white/[.025] sm:grid-cols-[1.4fr_.8fr_.7fr_.8fr] sm:items-center sm:gap-3 sm:px-5">
        <span className="flex min-w-0 items-center gap-2"><Building2 size={15} className="shrink-0 text-[#d8ad58]"/><span className="truncate text-xs font-medium text-white/80">{names.get(subscription.tenant_id)??"Unknown workspace"}</span></span>
        <span><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] capitalize ${statusTone(subscription.status)}`}>{subscription.status.replaceAll("_"," ")}</span></span>
        <span className="text-xs capitalize text-white/55">{subscription.billing_interval}</span>
        <span className="text-xs text-white/55">{date(subscription.current_period_end)}</span>
      </button>)}{!filtered.length&&<div className="px-5 py-12 text-center"><CreditCard size={22} className="mx-auto text-white/20"/><p className="mt-3 text-xs text-white/40">No subscriptions in this view.</p></div>}</div>
    </div>
    {selected&&<div className="fixed inset-0 z-[80]" role="presentation"><button type="button" aria-label="Close subscription details" onClick={()=>setSelected(null)} className="absolute inset-0 bg-black/70 backdrop-blur-sm"/><aside role="dialog" aria-modal="true" aria-labelledby="subscription-drawer-title" className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col border-l border-white/10 bg-[#121418] shadow-2xl shadow-black/60">
      <div className="flex items-center justify-between border-b border-white/[.08] px-5 py-4"><div><p className="text-[10px] uppercase tracking-[.18em] text-[#d8ad58]">Commercial operations</p><h2 id="subscription-drawer-title" className="mt-1 text-base font-semibold">Subscription details</h2></div><button type="button" onClick={()=>setSelected(null)} aria-label="Close drawer" className="rounded-xl border border-white/10 p-2 text-white/55"><X size={18}/></button></div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5"><h3 className="text-lg font-semibold">{names.get(selected.tenant_id)??"Unknown workspace"}</h3><p className="mt-1 text-[10px] text-white/35">Subscription ID · {selected.id}</p><div className="mt-5"><span className={`inline-flex rounded-full border px-3 py-1.5 text-xs capitalize ${statusTone(selected.status)}`}>{selected.status.replaceAll("_"," ")}</span></div><div className="mt-6 space-y-3 rounded-xl border border-white/[.08] bg-white/[.025] p-4">
        <div className="flex items-center justify-between text-xs"><span className="text-white/35">Billing interval</span><span className="capitalize text-white/70">{selected.billing_interval}</span></div>
        <div className="flex items-center justify-between text-xs"><span className="text-white/35">Currency</span><span className="text-white/70">{selected.currency}</span></div>
        <div className="flex items-center justify-between text-xs"><span className="text-white/35">Plan version</span><span className="font-mono text-[10px] text-white/65">{selected.plan_version_id}</span></div>
        <div className="flex items-center justify-between text-xs"><span className="flex items-center gap-1.5 text-white/35"><CalendarClock size={13}/> Current period end</span><span className="text-white/70">{date(selected.current_period_end)}</span></div>
        <div className="flex items-center justify-between text-xs"><span className="flex items-center gap-1.5 text-white/35"><Clock3 size={13}/> Trial ends</span><span className="text-white/70">{date(selected.trial_ends_at)}</span></div>
      </div><div className="mt-5 rounded-xl border border-amber-400/15 bg-amber-400/[.04] p-4"><div className="flex items-center gap-2 text-xs font-medium text-amber-200"><AlertTriangle size={14}/> Read-only billing controls</div><p className="mt-2 text-[11px] leading-5 text-white/40">Subscription changes, invoice adjustments and refunds are disabled until audited billing workflows and payment reconciliation are complete.</p></div></div>
      <div className="border-t border-white/[.08] p-4"><button type="button" onClick={()=>setSelected(null)} className="w-full rounded-xl border border-white/10 py-3 text-xs text-white/65">Close details</button></div>
    </aside></div>}
  </>;
}
