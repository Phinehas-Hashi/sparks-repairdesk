"use client";

import { useMemo, useState } from "react";
import { Building2, Search, X, Users, GitBranch, CalendarDays, ExternalLink, SlidersHorizontal } from "lucide-react";

type Business = {
  id: string;
  name: string;
  slug: string;
  status: string;
  plan_code: string | null;
  created_at: string;
  member_count: number;
  branch_count: number;
};

const date = (value: string) => new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(new Date(value));
const statusTone = (status: string) => {
  if (["active", "trial", "trialing"].includes(status)) return "border-emerald-400/20 bg-emerald-400/[.07] text-emerald-300";
  if (["suspended", "restricted", "cancelled"].includes(status)) return "border-red-400/20 bg-red-400/[.07] text-red-300";
  if (["past_due", "grace_period"].includes(status)) return "border-amber-400/20 bg-amber-400/[.07] text-amber-200";
  return "border-white/10 bg-white/[.04] text-white/55";
};

export default function BusinessDirectory({ businesses, initialQuery = "" }: { businesses: Business[]; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<Business | null>(null);
  const filtered = useMemo(() => businesses.filter((business) => {
    const matchesQuery = [business.name, business.slug].some((value) => value.toLowerCase().includes(query.trim().toLowerCase()));
    return matchesQuery && (status === "all" || business.status === status);
  }), [businesses, query, status]);
  const statuses = [...new Set(businesses.map((business) => business.status))].sort();

  return (
    <>
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-4"><p className="text-[11px] text-white/40">Total workspaces</p><p className="mt-2 text-2xl font-semibold">{businesses.length}</p></div>
        <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-4"><p className="text-[11px] text-white/40">Active / trial</p><p className="mt-2 text-2xl font-semibold">{businesses.filter((business) => ["active", "trial", "trialing"].includes(business.status)).length}</p></div>
        <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-4"><p className="text-[11px] text-white/40">Members across listed workspaces</p><p className="mt-2 text-2xl font-semibold">{businesses.reduce((sum, business) => sum + Number(business.member_count || 0), 0)}</p></div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-[#15181d] px-3">
            <Search size={16} className="shrink-0 text-white/35"/>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search business name or workspace slug" className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-white/25"/>
            {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-white/35 hover:text-white"><X size={15}/></button>}
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#15181d] px-3 text-white/50">
            <SlidersHorizontal size={15}/>
            <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status" className="bg-transparent py-3 text-xs text-white outline-none">
              <option value="all" className="bg-[#15181d]">All statuses</option>
              {statuses.map((value) => <option key={value} value={value} className="bg-[#15181d]">{value.replaceAll("_", " ")}</option>)}
            </select>
          </label>
        </div>
        <div className="flex items-center justify-between text-[11px] text-white/35"><span>{filtered.length} matching workspaces</span><span>Newest first</span></div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#15181d]">
        <div className="hidden grid-cols-[1.6fr_.7fr_.5fr_.5fr] gap-3 border-b border-white/[.07] px-5 py-3 text-[10px] uppercase tracking-wider text-white/35 sm:grid"><span>Business</span><span>Status</span><span>Members</span><span>Branches</span></div>
        <div className="divide-y divide-white/[.06]">
          {filtered.map((business) => (
            <button type="button" key={business.id} onClick={() => setSelected(business)} className="grid w-full grid-cols-1 gap-3 px-4 py-4 text-left transition hover:bg-white/[.025] sm:grid-cols-[1.6fr_.7fr_.5fr_.5fr] sm:items-center sm:px-5">
              <span className="flex min-w-0 items-center gap-3"><span className="rounded-xl border border-[#d8ad58]/15 bg-[#d8ad58]/[.07] p-2 text-[#d8ad58]"><Building2 size={17}/></span><span className="min-w-0"><span className="block truncate text-sm font-medium text-white/85">{business.name}</span><span className="mt-1 block truncate text-[10px] text-white/35">{business.slug}</span></span></span>
              <span><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] capitalize ${statusTone(business.status)}`}>{business.status.replaceAll("_", " ")}</span></span>
              <span className="text-xs text-white/60 sm:pl-1">{business.member_count} <span className="sm:hidden text-white/30">members</span></span>
              <span className="text-xs text-white/60 sm:pl-1">{business.branch_count} <span className="sm:hidden text-white/30">branches</span></span>
            </button>
          ))}
          {!filtered.length && <div className="px-5 py-14 text-center"><Search size={22} className="mx-auto text-white/20"/><p className="mt-3 text-sm text-white/55">No matching workspaces</p><p className="mt-1 text-xs text-white/30">Try another search or clear the status filter.</p></div>}
        </div>
      </section>

      {selected && <div className="fixed inset-0 z-[80]" role="presentation">
        <button type="button" aria-label="Close business details" onClick={() => setSelected(null)} className="absolute inset-0 bg-black/70 backdrop-blur-sm"/>
        <aside role="dialog" aria-modal="true" aria-labelledby="business-drawer-title" className="absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col border-l border-white/10 bg-[#121418] shadow-2xl shadow-black/60">
          <div className="flex items-center justify-between border-b border-white/[.08] px-5 py-4"><div><p className="text-[10px] uppercase tracking-[.18em] text-[#d8ad58]">Workspace profile</p><h2 id="business-drawer-title" className="mt-1 text-base font-semibold">Business details</h2></div><button type="button" onClick={() => setSelected(null)} aria-label="Close drawer" className="rounded-xl border border-white/10 p-2 text-white/55 hover:bg-white/5"><X size={18}/></button></div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <div className="flex items-start gap-3"><div className="rounded-xl border border-[#d8ad58]/20 bg-[#d8ad58]/10 p-3 text-[#d8ad58]"><Building2 size={22}/></div><div className="min-w-0"><h3 className="break-words text-lg font-semibold">{selected.name}</h3><p className="mt-1 break-all text-xs text-white/35">{selected.slug}</p></div></div>
            <div className="mt-5"><span className={`inline-flex rounded-full border px-3 py-1.5 text-xs capitalize ${statusTone(selected.status)}`}>{selected.status.replaceAll("_", " ")}</span></div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/[.08] bg-white/[.025] p-4"><Users size={16} className="text-[#d8ad58]"/><p className="mt-3 text-xl font-semibold">{selected.member_count}</p><p className="mt-1 text-[10px] text-white/35">Active members</p></div>
              <div className="rounded-xl border border-white/[.08] bg-white/[.025] p-4"><GitBranch size={16} className="text-[#d8ad58]"/><p className="mt-3 text-xl font-semibold">{selected.branch_count}</p><p className="mt-1 text-[10px] text-white/35">Active branches</p></div>
            </div>
            <div className="mt-5 space-y-3 rounded-xl border border-white/[.08] bg-white/[.025] p-4">
              <div className="flex items-center justify-between gap-3 text-xs"><span className="text-white/35">Workspace ID</span><span className="max-w-[210px] truncate font-mono text-[10px] text-white/65">{selected.id}</span></div>
              <div className="flex items-center justify-between gap-3 text-xs"><span className="text-white/35">Plan code</span><span className="text-white/65">{selected.plan_code || "Not assigned"}</span></div>
              <div className="flex items-center justify-between gap-3 text-xs"><span className="text-white/35">Registered</span><span className="flex items-center gap-1.5 text-white/65"><CalendarDays size={13}/>{date(selected.created_at)}</span></div>
            </div>
            <div className="mt-5 rounded-xl border border-amber-400/15 bg-amber-400/[.04] p-4"><p className="text-xs font-medium text-amber-200">Read-only workspace inspection</p><p className="mt-2 text-[11px] leading-5 text-white/40">Suspension, billing changes and staff impersonation are intentionally unavailable until audit logging and scoped support access are complete.</p></div>
            <a href={`/founder/subscriptions?tenant=${encodeURIComponent(selected.id)}`} className="mt-5 inline-flex items-center gap-2 text-xs text-[#e8c77e] hover:underline">View subscription records <ExternalLink size={13}/></a>
          </div>
          <div className="border-t border-white/[.08] p-4"><button type="button" onClick={() => setSelected(null)} className="w-full rounded-xl border border-white/10 py-3 text-xs font-medium text-white/70 hover:bg-white/[.04]">Close details</button></div>
        </aside>
      </div>}
    </>
  );
}
