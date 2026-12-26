"use client";

import { useState } from "react";
import { signOut } from "@/app/auth/actions";
import Link from "next/link";
import {
  Activity, Boxes, BriefcaseBusiness,
  Building2, ChevronDown, CircleDollarSign, ClipboardList, LayoutDashboard,
  LogOut, Menu, ShieldCheck, Smartphone, Users, Wrench, X, CreditCard, LifeBuoy, Bell,
} from "lucide-react";

type Branch = { id: string; name: string; is_main?: boolean };
type Repair = {
  id: string; ticket_number: string; device_type: string; brand: string | null;
  model: string | null; reported_fault: string; status: string; created_at: string;
  customers: { full_name: string; phone: string } | null;
  branches: { name: string } | null;
};
type Sale = {
  id: string; receipt_number: string; total_amount: number | string;
  created_at: string; status: string; branches: { name: string } | null;
};
type StockLine = {
  quantity: number | string;
  inventory_products: { name: string; sku: string; reorder_level: number | string; unit: string } | null;
  branches: { name: string } | null;
};

const money = (value: number) => "KSh " + value.toLocaleString("en-KE", { maximumFractionDigits: 0 });
const statusLabel: Record<string, string> = {
  received: "Received", diagnosing: "Diagnosing", awaiting_approval: "Awaiting approval",
  awaiting_parts: "Awaiting parts", in_repair: "In repair", quality_check: "Quality check",
  ready: "Ready", collected: "Collected", declined: "Declined", cancelled: "Cancelled",
  unrepairable: "Unrepairable",
};
const statusStyle: Record<string, string> = {
  received: "bg-slate-400/10 text-slate-300", diagnosing: "bg-blue-400/10 text-blue-200",
  awaiting_approval: "bg-amber-400/10 text-amber-200", awaiting_parts: "bg-orange-400/10 text-orange-200",
  in_repair: "bg-violet-400/10 text-violet-200", quality_check: "bg-cyan-400/10 text-cyan-200",
  ready: "bg-emerald-400/10 text-emerald-200", collected: "bg-white/5 text-white/45",
  declined: "bg-rose-400/10 text-rose-200", cancelled: "bg-white/5 text-white/45",
  unrepairable: "bg-rose-400/10 text-rose-200",
};

function StatusPill({ status }: { status: string }) {
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium ${statusStyle[status] ?? "bg-white/5 text-white/50"}`}>{statusLabel[status] ?? status.replaceAll("_", " ")}</span>;
}

function Metric({ label, value, note, icon: Icon, tone = "gold" }: {
  label: string; value: string; note: string; icon: typeof CircleDollarSign; tone?: "gold" | "green" | "blue" | "amber";
}) {
  const tones = {
    gold: "bg-[#f2b84b]/10 text-[#f2b84b]", green: "bg-emerald-400/10 text-emerald-300",
    blue: "bg-blue-400/10 text-blue-300", amber: "bg-amber-400/10 text-amber-200",
  };
  return <article className="rounded-xl border border-white/[.08] bg-[#191b1f] p-4 sm:p-5">
    <div className="flex items-center justify-between"><span className="text-xs text-white/45">{label}</span><span className={`rounded-lg p-2 ${tones[tone]}`}><Icon size={17}/></span></div>
    <p className="mt-4 text-2xl font-semibold tracking-tight">{value}</p><p className="mt-2 text-[11px] text-white/35">{note}</p>
  </article>;
}

export default function WorkspacePage({ businessName, ownerName, branches, selectedBranch, sales, repairs, lowStock, customerCount, staffCount, activeRepairCount, readyCount, salesTotal, todayLabel, dataWarnings, enabledModules, unreadNotificationCount }: {
  businessName: string; ownerName: string; branches: Branch[]; selectedBranch: string;
  sales: Sale[]; repairs: Repair[]; lowStock: StockLine[]; customerCount: number;
  staffCount: number; activeRepairCount: number; readyCount: number; salesTotal: number;
  todayLabel: string; dataWarnings: string[]; enabledModules: string[]; unreadNotificationCount: number;
}) {
  const [mobileNav, setMobileNav] = useState(false);
  const nav = [
    { label: "Overview", href: "/workspace", icon: LayoutDashboard, active: true },
    { label: "Notifications", href: "/workspace/notifications", icon: Bell },
    { label: "Repairs", href: "/workspace/repairs", icon: Wrench },
    { label: "Point of sale", href: "/workspace/sales", icon: CircleDollarSign },
    { label: "Inventory", href: "/workspace/inventory", icon: Boxes },
    { label: "Purchasing", href: "/workspace/purchases", icon: ClipboardList },
    { label: "Customers", href: "/workspace/customers", icon: Users },
    { label: "Team", href: "/workspace/team", icon: BriefcaseBusiness },
    { label: "Staff workspace", href: "/workspace/staff", icon: Users },
    { label: "Retail analytics", href: "/workspace/analytics", icon: Activity },
    { label: "Branches", href: "/workspace/branches", icon: Building2 },
    { label: "Finance", href: "/workspace/finance", icon: Activity },
    { label: "Packages & billing", href: "/workspace/subscription", icon: CreditCard },
    { label: "Support", href: "/workspace/support", icon: LifeBuoy },
  ];
  const visibleNav = nav.filter(({ href }) => {
    if (href === "/workspace/repairs") return enabledModules.includes("repairs");
    if (href === "/workspace/analytics") return enabledModules.includes("retail") || enabledModules.includes("electronics");
    if (["/workspace/sales", "/workspace/inventory", "/workspace/purchases"].includes(href)) return enabledModules.includes("retail") || enabledModules.includes("electronics");
    return true;
  });

  return <div className="min-h-screen bg-[#101113] text-[#f5f3ee] lg:flex">
    {mobileNav && <button aria-label="Close navigation" onClick={() => setMobileNav(false)} className="fixed inset-0 z-30 bg-black/70 lg:hidden"/>}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-white/[.08] bg-[#151619] transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/[.08] px-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#f2b84b]/50 bg-[#f2b84b]/10 text-lg font-bold text-[#ffd27a]">S</div>
        <div className="min-w-0"><p className="truncate text-xs font-bold tracking-[.13em]">SPARK <span className="text-[#f2b84b]">REPAIRDESK</span></p><p className="mt-1 text-[9px] tracking-[.16em] text-white/35">BUSINESS WORKSPACE</p></div>
        <button aria-label="Close menu" className="ml-auto text-white/40 lg:hidden" onClick={() => setMobileNav(false)}><X size={18}/></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
        <p className="px-2 text-[10px] font-semibold uppercase tracking-[.18em] text-white/30">Workspace</p>
        <nav className="mt-3 space-y-1">{visibleNav.map(({ label, href, icon: Icon, active }) => <Link key={href} href={href} onClick={() => setMobileNav(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${active ? "bg-[#f2b84b]/12 text-[#ffd27a]" : "text-white/55 hover:bg-white/[.04] hover:text-white"}`}><Icon size={17}/><span className="flex-1">{label}</span>{label === "Notifications" && unreadNotificationCount > 0 && <span className="min-w-5 rounded-full bg-[#f2b84b] px-1.5 py-0.5 text-center text-[10px] font-bold text-[#15120b]">{unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}</span>}</Link>)}</nav>
      </div>
      <div className="shrink-0 border-t border-white/[.08] p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/[.035] p-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f2b84b]/15 text-xs font-semibold text-[#ffd27a]">{businessName.slice(0, 2).toUpperCase()}</div>
          <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{businessName}</p><p className="mt-1 truncate text-[10px] text-white/35">{ownerName} · Owner</p></div><ShieldCheck size={15} className="text-[#f2b84b]"/>
        </div>
        <form action={signOut} className="mt-3"><button type="submit" className="flex w-full items-center gap-3 rounded-lg border border-white/[.08] px-3 py-2.5 text-left text-xs text-white/55 transition hover:border-red-400/25 hover:bg-red-400/[.06] hover:text-red-200"><LogOut size={15}/>Sign out</button></form>
        <p className="mt-3 text-center text-[9px] tracking-wide text-white/25">POWERED BY SPARK STACK</p>
      </div>
    </aside>

    <main className="min-w-0 flex-1">
      <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-white/[.08] bg-[#101113]/90 px-4 backdrop-blur-xl sm:px-7">
        <div className="flex items-center gap-3"><button aria-label="Open navigation" className="text-white/60 lg:hidden" onClick={() => setMobileNav(true)}><Menu size={21}/></button><div><p className="text-sm font-semibold">Business overview</p><p className="mt-1 hidden text-[11px] text-white/35 sm:block">Live operating position · {todayLabel}</p></div></div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link href="/workspace/notifications" aria-label={`Notifications, ${unreadNotificationCount} unread`} className="relative rounded-lg border border-white/10 p-2.5 text-white/60 transition hover:border-[#f2b84b]/30 hover:text-[#ffd27a]"><Bell size={17}/>{unreadNotificationCount > 0 && <span className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#f2b84b] px-1 text-[9px] font-bold text-black">{unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}</span>}</Link>
          <form action="/workspace" method="get" className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-2.5 py-2">
            <span className="hidden text-[10px] text-white/35 sm:block">Branch</span><select name="branch" defaultValue={selectedBranch} onChange={(event) => event.currentTarget.form?.requestSubmit()} className="max-w-[135px] bg-transparent text-xs text-white/80 outline-none"><option value="all" className="bg-[#191b1f]">All branches</option>{branches.map((branch) => <option key={branch.id} value={branch.id} className="bg-[#191b1f]">{branch.name}</option>)}</select><ChevronDown size={13} className="text-white/30"/>
          </form>
          <div className="hidden h-8 w-8 items-center justify-center rounded-full bg-[#f2b84b]/15 text-[10px] font-semibold text-[#ffd27a] sm:flex">{ownerName.split(" ").map((part) => part[0]).slice(0,2).join("").toUpperCase()}</div>
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] space-y-6 p-4 sm:p-7">
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p className="text-xs text-white/40">{todayLabel} · Business overview</p><h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back, {ownerName.split(" ")[0] || "Owner"}</h1><p className="mt-2 text-sm text-white/45">Your operating position, based on recorded business activity.</p></div>
          <div className="flex flex-wrap gap-2">{enabledModules.includes("repairs") && <Link href="/workspace/repairs" className="rounded-lg bg-[#f2b84b] px-4 py-2.5 text-xs font-semibold text-[#171717]">New repair ticket</Link>}{(enabledModules.includes("retail") || enabledModules.includes("electronics")) && <Link href="/workspace/sales" className="rounded-lg border border-white/15 px-4 py-2.5 text-xs text-white/75">Open POS</Link>}</div>
        </section>

        {dataWarnings.length > 0 && <div role="status" className="rounded-lg border border-amber-400/20 bg-amber-400/[.06] p-3 text-xs text-amber-100">Some dashboard data could not be loaded. Refresh or open the relevant module to check its records.</div>}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {(enabledModules.includes("retail") || enabledModules.includes("electronics")) && <Metric label="Recent sales" value={money(salesTotal)} note="Latest 8 transactions today" icon={CircleDollarSign} tone="gold"/>}
          {enabledModules.includes("repairs") && <Metric label="Active repairs" value={String(activeRepairCount)} note="Open workshop tickets" icon={Wrench} tone="blue"/>}
          {enabledModules.includes("repairs") && <Metric label="Ready for collection" value={String(readyCount)} note="Customers to follow up" icon={Smartphone} tone="green"/>}
          <Metric label="Low-stock lines" value={String(lowStock.length)} note="At or below reorder level" icon={Boxes} tone="amber"/>
        </section>

        <section className={`grid gap-5 ${enabledModules.includes("repairs") ? "xl:grid-cols-[1.45fr_.85fr]" : "xl:grid-cols-1"}`}>
          {enabledModules.includes("repairs") && <article className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]">
            <div className="flex items-center justify-between border-b border-white/[.07] px-5 py-4"><div><h2 className="text-sm font-semibold">Workshop queue</h2><p className="mt-1 text-[11px] text-white/35">Latest jobs moving through your repair workflow</p></div><Link href="/workspace/repairs" className="text-xs text-[#f2b84b]">View all</Link></div>
            {repairs.length === 0 ? <p className="p-8 text-center text-xs text-white/40">No repair tickets recorded yet. Create your first ticket to start tracking workshop activity.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead className="text-[10px] uppercase tracking-wider text-white/30"><tr><th className="px-5 py-3 font-medium">Ticket / customer</th><th className="px-3 py-3 font-medium">Device</th><th className="px-3 py-3 font-medium">Branch</th><th className="px-5 py-3 font-medium">Status</th></tr></thead><tbody>{repairs.map((ticket) => <tr key={ticket.id} className="border-t border-white/[.05] text-xs"><td className="px-5 py-3.5"><Link href={`/workspace/repairs/${ticket.id}`} className="font-medium transition hover:text-[#ffd27a]">{ticket.customers?.full_name ?? "Customer"}</Link><Link href={`/workspace/repairs/${ticket.id}`} className="mt-1 block text-[10px] text-white/35 transition hover:text-[#ffd27a]">{ticket.ticket_number} · Open ticket</Link></td><td className="px-3 py-3.5 text-white/65">{[ticket.brand, ticket.model, ticket.device_type].filter(Boolean).join(" ")}</td><td className="px-3 py-3.5 text-white/45">{ticket.branches?.name ?? "—"}</td><td className="px-5 py-3.5"><StatusPill status={ticket.status}/></td></tr>)}</tbody></table></div>}
          </article>}
          <article className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
            <div className="flex items-center justify-between"><div><h2 className="text-sm font-semibold">Stock attention</h2><p className="mt-1 text-[11px] text-white/35">Products at reorder level</p></div><Boxes size={17} className="text-[#f2b84b]"/></div>
            {lowStock.length === 0 ? <p className="py-8 text-center text-xs text-white/40">No low-stock alerts in the current view.</p> : <div className="mt-5 space-y-4">{lowStock.slice(0,6).map((line,index) => <div key={line.inventory_products?.sku ?? index} className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-xs font-medium">{line.inventory_products?.name ?? "Product"}</p><p className="mt-1 text-[10px] text-white/35">{line.branches?.name ?? "Branch"} · reorder at {line.inventory_products?.reorder_level ?? 0}</p></div><span className="whitespace-nowrap text-xs font-semibold text-amber-200">{line.quantity} {line.inventory_products?.unit ?? ""}</span></div>)}</div>}
            {(enabledModules.includes("retail") || enabledModules.includes("electronics")) && <Link href="/workspace/inventory" className="mt-5 inline-block text-xs text-[#f2b84b]">Manage inventory</Link>}
          </article>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          <Link href="/workspace/customers" className="rounded-xl border border-white/[.08] bg-[#191b1f] p-4 hover:border-[#f2b84b]/30"><div className="flex items-center justify-between"><span className="text-xs text-white/45">Customers</span><Users size={17} className="text-[#f2b84b]"/></div><p className="mt-3 text-2xl font-semibold">{customerCount.toLocaleString("en-KE")}</p><p className="mt-1 text-[10px] text-white/35">Customer profiles</p></Link>
          <Link href="/workspace/team" className="rounded-xl border border-white/[.08] bg-[#191b1f] p-4 hover:border-[#f2b84b]/30"><div className="flex items-center justify-between"><span className="text-xs text-white/45">Team members</span><BriefcaseBusiness size={17} className="text-[#f2b84b]"/></div><p className="mt-3 text-2xl font-semibold">{staffCount.toLocaleString("en-KE")}</p><p className="mt-1 text-[10px] text-white/35">Active workspace members</p></Link>
          <Link href="/workspace/branches" className="rounded-xl border border-white/[.08] bg-[#191b1f] p-4 hover:border-[#f2b84b]/30"><div className="flex items-center justify-between"><span className="text-xs text-white/45">Branches</span><Building2 size={17} className="text-[#f2b84b]"/></div><p className="mt-3 text-2xl font-semibold">{branches.length}</p><p className="mt-1 text-[10px] text-white/35">Active locations</p></Link>
        </section>

        {(enabledModules.includes("retail") || enabledModules.includes("electronics")) && <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]">
          <div className="flex items-center justify-between border-b border-white/[.07] px-5 py-4"><div><h2 className="text-sm font-semibold">Recent POS sales</h2><p className="mt-1 text-[11px] text-white/35">Latest completed checkout records</p></div><Link href="/workspace/sales" className="text-xs text-[#f2b84b]">Open POS</Link></div>
          {sales.length === 0 ? <p className="p-8 text-center text-xs text-white/40">No sales have been recorded for this date.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wider text-white/30"><tr><th className="px-5 py-3">Receipt</th><th className="px-3 py-3">Branch</th><th className="px-3 py-3">Date</th><th className="px-5 py-3 text-right">Total</th></tr></thead><tbody>{sales.map((sale) => <tr key={sale.id} className="border-t border-white/[.05]"><td className="px-5 py-3.5 font-medium">{sale.receipt_number}</td><td className="px-3 py-3.5 text-white/45">{sale.branches?.name ?? "—"}</td><td className="px-3 py-3.5 text-white/45">{new Date(sale.created_at).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" })}</td><td className="px-5 py-3.5 text-right font-medium">{money(Number(sale.total_amount))}</td></tr>)}</tbody></table></div>}
        </section>}
        <p className="text-[10px] leading-5 text-white/30">Figures reflect records available to your account and selected branch. Sales are based on recorded POS transactions; repair estimates are not counted as collected revenue.</p>
      </div>
    </main>
  </div>;
}
