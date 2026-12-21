"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, Smartphone, ArrowUpRight } from "lucide-react";

type Ticket = {
  id: string;
  ticket_number: string;
  device_type: string;
  brand: string | null;
  model: string | null;
  reported_fault: string;
  status: string;
  created_at: string;
  customers: { full_name: string; phone: string } | null;
  branches: { name: string } | null;
};

const labels: Record<string, string> = {
  received: "Received", diagnosing: "Diagnosing", awaiting_approval: "Awaiting approval",
  awaiting_parts: "Awaiting parts", in_repair: "In repair", quality_check: "Quality check",
  ready: "Ready", collected: "Collected", declined: "Declined", cancelled: "Cancelled",
  unrepairable: "Unrepairable",
};

const styles: Record<string, string> = {
  received: "bg-slate-400/10 text-slate-300",
  diagnosing: "bg-blue-400/10 text-blue-200",
  awaiting_approval: "bg-amber-400/10 text-amber-200",
  awaiting_parts: "bg-orange-400/10 text-orange-200",
  in_repair: "bg-violet-400/10 text-violet-200",
  quality_check: "bg-cyan-400/10 text-cyan-200",
  ready: "bg-emerald-400/10 text-emerald-200",
  collected: "bg-white/5 text-white/45",
  declined: "bg-rose-400/10 text-rose-200",
  cancelled: "bg-white/5 text-white/45",
  unrepairable: "bg-rose-400/10 text-rose-200",
};

function date(value: string) {
  return new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function Status({ value }: { value: string }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${styles[value] ?? "bg-white/5 text-white/60"}`}>{labels[value] ?? value.replaceAll("_", " ")}</span>;
}

export default function RepairQueue({ tickets }: { tickets: Ticket[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const matchesStatus = status === "all" || ticket.status === status;
      const searchable = [ticket.ticket_number, ticket.customers?.full_name, ticket.customers?.phone,
        ticket.device_type, ticket.brand, ticket.model, ticket.reported_fault, ticket.branches?.name].filter(Boolean).join(" ").toLowerCase();
      return matchesStatus && (!term || searchable.includes(term));
    });
  }, [tickets, query, status]);

  return <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#12161b]">
    <div className="flex flex-col gap-4 border-b border-white/[.07] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-base font-semibold">Repair queue</h2><p className="mt-1 text-xs text-white/40">Search and filter jobs across your accessible branches.</p></div>
        <span className="rounded-full border border-[#f2b84b]/20 bg-[#f2b84b]/[.07] px-3 py-1.5 text-[10px] font-semibold text-[#ffd27a]">{filtered.length} of {tickets.length} tickets</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <label className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#0c1014] px-3.5 py-3">
          <Search size={16} className="shrink-0 text-white/35"/>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search ticket, customer, phone, device..." className="w-full bg-transparent text-xs text-white outline-none placeholder:text-white/30"/>
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0c1014] px-3.5 py-3">
          <SlidersHorizontal size={15} className="text-white/35"/>
          <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by repair status" className="w-full bg-transparent text-xs text-white outline-none">
            <option value="all" className="bg-[#12161b]">All statuses</option>
            {Object.entries(labels).map(([value, label]) => <option key={value} value={value} className="bg-[#12161b]">{label}</option>)}
          </select>
        </label>
      </div>
    </div>
    {filtered.length === 0 ? <div className="p-10 text-center"><Smartphone size={24} className="mx-auto text-white/25"/><h3 className="mt-3 text-sm font-semibold">{tickets.length ? "No matching repair tickets" : "Your workshop is ready"}</h3><p className="mt-2 text-xs text-white/40">{tickets.length ? "Try another search term or status filter." : "Register your first device to start managing repair jobs here."}</p></div> :
      <>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px] text-left">
            <thead className="bg-white/[.02] text-[9px] font-semibold uppercase tracking-[.16em] text-white/30"><tr>{["Ticket & customer","Device","Reported fault","Branch","Received","Status",""].map((label) => <th key={label} className="px-5 py-3.5">{label}</th>)}</tr></thead>
            <tbody>{filtered.map((ticket) => <tr key={ticket.id} className="border-t border-white/[.055] text-xs transition hover:bg-white/[.018]">
              <td className="px-5 py-4"><Link href={`/workspace/repairs/${ticket.id}`} className="font-semibold text-white/85 hover:text-[#ffd27a]">{ticket.customers?.full_name ?? "Customer"}</Link><p className="mt-1 text-[10px] text-white/35">{ticket.ticket_number} · {ticket.customers?.phone ?? "No phone"}</p></td>
              <td className="px-5 py-4 text-white/70">{[ticket.brand, ticket.model, ticket.device_type].filter(Boolean).join(" ")}</td>
              <td className="max-w-[230px] px-5 py-4 text-white/45"><span className="line-clamp-2">{ticket.reported_fault}</span></td>
              <td className="px-5 py-4 text-white/45">{ticket.branches?.name ?? "—"}</td>
              <td className="whitespace-nowrap px-5 py-4 text-white/40">{date(ticket.created_at)}</td>
              <td className="px-5 py-4"><Status value={ticket.status}/></td>
              <td className="px-4 py-4"><Link href={`/workspace/repairs/${ticket.id}`} aria-label={`Open ticket ${ticket.ticket_number}`} className="inline-flex rounded-lg border border-white/10 p-2 text-white/40 hover:border-[#f2b84b]/30 hover:text-[#ffd27a]"><ArrowUpRight size={15}/></Link></td>
            </tr>)}</tbody>
          </table>
        </div>
        <div className="divide-y divide-white/[.06] md:hidden">
          {filtered.map((ticket) => <Link key={ticket.id} href={`/workspace/repairs/${ticket.id}`} className="block p-4 transition hover:bg-white/[.025]">
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{ticket.customers?.full_name ?? "Customer"}</p><p className="mt-1 text-[10px] text-white/40">{ticket.ticket_number} · {ticket.customers?.phone ?? "No phone"}</p></div><Status value={ticket.status}/></div>
            <p className="mt-3 text-xs text-white/70">{[ticket.brand, ticket.model, ticket.device_type].filter(Boolean).join(" ")}</p>
            <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-white/40">{ticket.reported_fault}</p>
            <div className="mt-3 flex items-center justify-between text-[10px] text-white/35"><span>{ticket.branches?.name ?? "Branch"} · {date(ticket.created_at)}</span><ArrowUpRight size={14}/></div>
          </Link>)}
        </div>
      </>
    }
  </section>;
}
