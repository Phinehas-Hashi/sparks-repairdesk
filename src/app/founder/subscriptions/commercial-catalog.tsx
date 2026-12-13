"use client";

import { useState } from "react";
import { saveCommercialPlan } from "./actions";
import Drawer from "@/components/drawer";

type Plan = {
  plan_id: string; code: string; name: string; description: string | null;
  is_active: boolean; version_id: string | null; version: number | null;
  monthly_price: number | null; annual_price: number | null;
  currency: string | null; entitlements: { max_branches?: number; max_team_members?: number; features?: string[] } | null;
  is_published: boolean | null;
};

export default function CommercialCatalog({ plans }: { plans: Plan[] }) {
  const [selected, setSelected] = useState<Plan | null | undefined>(undefined);
  const [message, setMessage] = useState("");
  return <section className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs text-white/35">Founder controls</p><h2 className="mt-1 text-xl font-semibold">Plan catalogue & pricing</h2><p className="mt-1 text-xs text-white/40">Edit prices and capacity here. Each save creates a new immutable price version.</p></div>
      <button type="button" onClick={() => { setSelected(null); setMessage(""); }} className="rounded-xl border border-[#d8ad58]/30 bg-[#d8ad58]/10 px-4 py-2.5 text-xs font-medium text-[#e8c77e]">Create a plan</button>
    </div>
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {plans.map((plan) => <article key={plan.plan_id} className="rounded-2xl border border-white/[.08] bg-[#15181d] p-4">
        <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{plan.name}</h3><p className="mt-1 text-[10px] text-white/35">{plan.code} · version {plan.version ?? "draft"}</p></div><span className={`rounded-full border px-2 py-1 text-[9px] ${plan.is_published ? "border-emerald-400/20 bg-emerald-400/5 text-emerald-300" : "border-amber-400/20 bg-amber-400/5 text-amber-200"}`}>{plan.is_published ? "Published" : "Draft"}</span></div>
        <div className="mt-4 grid grid-cols-2 gap-3"><div><p className="text-[10px] text-white/35">Monthly</p><p className="mt-1 text-lg font-semibold">{plan.monthly_price == null ? "Not priced" : new Intl.NumberFormat("en-KE",{style:"currency",currency:plan.currency?.trim()||"KES",maximumFractionDigits:0}).format(plan.monthly_price)}</p></div><div><p className="text-[10px] text-white/35">Annual</p><p className="mt-1 text-lg font-semibold">{plan.annual_price == null ? "Not priced" : new Intl.NumberFormat("en-KE",{style:"currency",currency:plan.currency?.trim()||"KES",maximumFractionDigits:0}).format(plan.annual_price)}</p></div></div>
        <div className="mt-4 flex gap-3 text-[10px] text-white/45"><span>{plan.entitlements?.max_branches ?? "—"} branches</span><span>{plan.entitlements?.max_team_members ?? "—"} team members</span></div>
        <button type="button" onClick={() => {setSelected(plan);setMessage("");}} className="mt-4 w-full rounded-xl border border-white/10 py-2.5 text-xs text-white/70 hover:bg-white/[.04]">Edit plan & pricing</button>
      </article>)}
      {!plans.length && <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-xs text-white/40">No commercial plans exist yet. Create the first plan here.</div>}
      <article className="rounded-2xl border border-dashed border-[#d8ad58]/25 bg-[#15181d] p-4"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Enterprise</h3><span className="rounded-full border border-[#d8ad58]/20 bg-[#d8ad58]/5 px-2 py-1 text-[9px] text-[#e8c77e]">Negotiated</span></div><p className="mt-2 text-xs text-white/45">Custom branch and team capacity, onboarding, integrations and support arrangements. Businesses contact the Founder for a tailored quotation. No public price or self-service checkout.</p></article>
    </div>
    <Drawer open={selected !== undefined} onOpenChange={(open) => { if (!open) setSelected(undefined); }} title={selected ? `Edit ${selected.name}` : "New plan"} description="Edit package prices, entitlements and included features. Publishing creates a new immutable version." size="lg">
    {selected !== undefined && <div className="rounded-2xl border border-[#d8ad58]/20 bg-[#15181d] p-5">
      <div className="mb-4 flex items-center justify-between"><div><h3 className="font-semibold">{selected ? `Edit ${selected.name}` : "New plan"}</h3><p className="mt-1 text-[10px] text-white/40">Publishing makes this version available to business owners. Existing subscriptions retain their recorded version and price.</p></div><button type="button" onClick={() => setSelected(undefined)} className="text-xs text-white/45">Close</button></div>
      <form action={async (data) => { setMessage(""); try { await saveCommercialPlan(data); setMessage(data.get("publish")==="true" ? "Plan version published." : "Draft version saved."); setSelected(undefined as unknown as null); } catch(e) { setMessage(e instanceof Error ? e.message : "Could not save plan."); } }} className="grid gap-4 md:grid-cols-2">
        <label className="space-y-1.5 text-xs text-white/55">Plan code<input name="code" required pattern="[a-z][a-z0-9_]{1,39}" defaultValue={selected?.code ?? ""} readOnly={!!selected} placeholder="starter" className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none focus:border-[#d8ad58]/50"/></label>
        <label className="space-y-1.5 text-xs text-white/55">Display name<input name="name" required maxLength={80} defaultValue={selected?.name ?? ""} placeholder="Starter" className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none focus:border-[#d8ad58]/50"/></label>
        <label className="space-y-1.5 text-xs text-white/55">Monthly price (KES)<input name="monthly_price" required type="number" min="0" step="0.01" defaultValue={selected?.monthly_price ?? ""} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none"/></label>
        <label className="space-y-1.5 text-xs text-white/55">Annual price (KES)<input name="annual_price" required type="number" min="0" step="0.01" defaultValue={selected?.annual_price ?? ""} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none"/></label>
        <label className="space-y-1.5 text-xs text-white/55">Included branches<input name="max_branches" required type="number" min="1" step="1" defaultValue={selected?.entitlements?.max_branches ?? 1} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none"/></label>
        <label className="space-y-1.5 text-xs text-white/55">Included team members<input name="max_team_members" required type="number" min="1" step="1" defaultValue={selected?.entitlements?.max_team_members ?? 3} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none"/></label>
        <label className="space-y-1.5 text-xs text-white/55 md:col-span-2">Description<input name="description" maxLength={300} defaultValue={selected?.description ?? ""} placeholder="Who this package is designed for" className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none"/></label>
        <label className="space-y-1.5 text-xs text-white/55 md:col-span-2">Included features (one per line)<textarea name="features" rows={5} defaultValue={selected?.entitlements?.features?.join("\n") ?? ""} placeholder={"Customer management\nRepair tracking\nSales and receipts"} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none"/></label>
        <div className="flex flex-wrap gap-2 md:col-span-2"><button name="publish" value="false" type="submit" className="rounded-xl border border-white/10 px-4 py-3 text-xs text-white/70">Save as draft</button><button name="publish" value="true" type="submit" className="rounded-xl bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-[#17130a]">Publish price & package</button></div>
      </form>
      {message && <p role="status" className="mt-3 text-xs text-white/60">{message}</p>}
    </div>}
    </Drawer>
  </section>;
}
