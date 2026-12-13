"use client";

import { useState } from "react";
import { saveCommercialAddon } from "./actions";
import Drawer from "@/components/drawer";

export type Addon = {
  addon_id: string; code: string; name: string; description: string | null;
  billing_type: string; is_active: boolean; price_id: string | null;
  currency: string | null; unit_price: number | null; unit_label: string | null;
  billing_interval: string | null; is_published: boolean | null;
};

export default function AddonCatalog({ addons }: { addons: Addon[] }) {
  const [selected, setSelected] = useState<Addon | null | undefined>(undefined);
  const [message, setMessage] = useState("");
  return <section className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs text-white/35">Founder controls</p><h2 className="mt-1 text-xl font-semibold">Add-ons & extra capacity</h2><p className="mt-1 text-xs text-white/40">Set separate prices for branches, seats, messaging and professional services. Use the codes extra_branch and extra_team_member for automatic capacity increases.</p></div>
      <button type="button" onClick={() => {setSelected(null);setMessage("");}} className="rounded-xl border border-[#d8ad58]/30 bg-[#d8ad58]/10 px-4 py-2.5 text-xs font-medium text-[#e8c77e]">Create an add-on</button>
    </div>
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {addons.map(addon => <article key={addon.addon_id} className="rounded-2xl border border-white/[.08] bg-[#15181d] p-4">
        <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{addon.name}</h3><p className="mt-1 text-[10px] text-white/35">{addon.code} · {addon.billing_type}</p></div><span className={`rounded-full border px-2 py-1 text-[9px] ${addon.is_published ? "border-emerald-400/20 bg-emerald-400/5 text-emerald-300" : "border-amber-400/20 bg-amber-400/5 text-amber-200"}`}>{addon.is_published ? "Published" : "Draft"}</span></div>
        <p className="mt-4 text-lg font-semibold">{addon.unit_price == null ? "Not priced" : new Intl.NumberFormat("en-KE",{style:"currency",currency:addon.currency?.trim()||"KES",maximumFractionDigits:2}).format(addon.unit_price)} <span className="text-[10px] font-normal text-white/40">/ {addon.unit_label ?? "unit"} · {addon.billing_interval ?? "unpriced"}</span></p>
        <button type="button" onClick={()=>{setSelected(addon);setMessage("");}} className="mt-4 w-full rounded-xl border border-white/10 py-2.5 text-xs text-white/70">Edit add-on & pricing</button>
      </article>)}
      {!addons.length && <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-xs text-white/40">No add-ons have been configured.</div>}
      <article className="rounded-2xl border border-dashed border-[#d8ad58]/25 bg-[#15181d] p-4"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Business website setup</h3><span className="rounded-full border border-[#d8ad58]/20 bg-[#d8ad58]/5 px-2 py-1 text-[9px] text-[#e8c77e]">From KSh 15,000</span></div><p className="mt-2 text-xs text-white/45">A professionally configured business website. Final scope and quote are confirmed before work begins.</p></article>
      <article className="rounded-2xl border border-dashed border-[#d8ad58]/25 bg-[#15181d] p-4"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Custom branding & configuration</h3><span className="rounded-full border border-[#d8ad58]/20 bg-[#d8ad58]/5 px-2 py-1 text-[9px] text-[#e8c77e]">From KSh 5,000</span></div><p className="mt-2 text-xs text-white/45">Brand-aligned workspace setup, business identity and configuration tailored to the customer.</p></article>
      <article className="rounded-2xl border border-dashed border-white/10 bg-[#15181d] p-4"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Additional operational training</h3><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] text-white/50">Quotation</span></div><p className="mt-2 text-xs text-white/45">Role-based workflows, advanced team coaching and follow-up training scoped to the business.</p></article>
      <article className="rounded-2xl border border-dashed border-white/10 bg-[#15181d] p-4"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Hardware & accessories integration</h3><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] text-white/50">Quotation</span></div><p className="mt-2 text-xs text-white/45">Assessment and integration of compatible printers, scanners, payment devices and shop hardware.</p></article>
      <article className="rounded-2xl border border-dashed border-[#d8ad58]/25 bg-[#15181d] p-4"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Custom integrations</h3><span className="rounded-full border border-[#d8ad58]/20 bg-[#d8ad58]/5 px-2 py-1 text-[9px] text-[#e8c77e]">Quotation</span></div><p className="mt-2 text-xs text-white/45">Custom integrations are scoped and priced individually by the Founder. This is an enquiry item, not a zero-priced add-on.</p></article>
      <article className="rounded-2xl border border-dashed border-white/10 bg-[#15181d] p-4"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">SMS / WhatsApp credits</h3><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] text-white/50">Usage-based</span></div><p className="mt-2 text-xs text-white/45">Prepaid usage credits. Per-message and bundle pricing will be configured after provider rates and delivery costs are confirmed.</p></article>
    </div>
    <Drawer open={selected !== undefined} onOpenChange={(open) => { if (!open) setSelected(undefined); }} title={selected ? `Edit ${selected.name}` : "New add-on"} description="Configure add-on pricing and billing rules. Publishing creates a new price record." size="lg">
    {selected !== undefined && <div className="rounded-2xl border border-[#d8ad58]/20 bg-[#15181d] p-5">
      <div className="mb-4 flex items-center justify-between"><div><h3 className="font-semibold">{selected ? `Edit ${selected.name}` : "New add-on"}</h3><p className="mt-1 text-[10px] text-white/40">Publishing creates a new price record. Historical subscription items retain their captured unit price.</p></div><button type="button" onClick={()=>setSelected(undefined)} className="text-xs text-white/45">Close</button></div>
      <form action={async data=>{setMessage("");try{await saveCommercialAddon(data);setMessage(data.get("publish")==="true"?"Add-on price published.":"Add-on draft saved.");setSelected(undefined);}catch(e){setMessage(e instanceof Error?e.message:"Could not save add-on.");}}} className="grid gap-4 md:grid-cols-2">
        <label className="space-y-1.5 text-xs text-white/55">Add-on code<input name="code" required pattern="[a-z][a-z0-9_]{1,39}" readOnly={!!selected} defaultValue={selected?.code??""} placeholder="extra_branch" className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"/></label>
        <label className="space-y-1.5 text-xs text-white/55">Display name<input name="name" required maxLength={80} defaultValue={selected?.name??""} placeholder="Additional branch" className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"/></label>
        <label className="space-y-1.5 text-xs text-white/55">Billing type<select name="billing_type" defaultValue={selected?.billing_type??"recurring"} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"><option value="recurring">Recurring</option><option value="usage">Usage based</option><option value="one_time">One-time</option></select></label>
        <label className="space-y-1.5 text-xs text-white/55">Price (KES)<input name="unit_price" required type="number" min="0" step="0.01" defaultValue={selected?.unit_price??""} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"/></label>
        <label className="space-y-1.5 text-xs text-white/55">Unit label<input name="unit_label" required maxLength={40} defaultValue={selected?.unit_label??"unit"} placeholder="branch or team member" className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"/></label>
        <label className="space-y-1.5 text-xs text-white/55">Billing interval<select name="billing_interval" defaultValue={selected?.billing_interval??"month"} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"><option value="month">Monthly</option><option value="year">Annually</option><option value="one_time">One-time</option><option value="usage">Per usage</option></select></label>
        <label className="space-y-1.5 text-xs text-white/55 md:col-span-2">Description<input name="description" maxLength={300} defaultValue={selected?.description??""} placeholder="What the add-on provides" className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"/></label>
        <div className="flex flex-wrap gap-2 md:col-span-2"><button name="publish" value="false" type="submit" className="rounded-xl border border-white/10 px-4 py-3 text-xs text-white/70">Save draft</button><button name="publish" value="true" type="submit" className="rounded-xl bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-[#17130a]">Publish add-on price</button></div>
      </form>
      {message&&<p role="status" className="mt-3 text-xs text-white/60">{message}</p>}
    </div>}
    </Drawer>
  </section>;
}
