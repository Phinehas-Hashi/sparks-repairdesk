"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, Boxes, BriefcaseBusiness,
  CheckCircle2, ChevronDown, CircleDollarSign, ClipboardList, Clock3,
  LayoutDashboard, Menu, Plus, Search, Settings2, ShieldCheck, Smartphone,
  Users, Wrench, X,
} from "lucide-react";

type Status = "Received" | "Diagnosing" | "Awaiting approval" | "In repair" | "Quality check" | "Ready" | "Collected";
type Ticket = { id: string; customer: string; device: string; issue: string; technician: string; status: Status; amount: number; branch: string; };

const initialTickets: Ticket[] = [
  { id: "SR-2612-041", customer: "Mary Akinyi", device: "Samsung A14", issue: "Charging port not working", technician: "Kevin M.", status: "In repair", amount: 2500, branch: "Lodwar Main" },
  { id: "SR-2612-040", customer: "Peter Ekai", device: "iPhone 11", issue: "Cracked screen replacement", technician: "Brian L.", status: "Awaiting approval", amount: 8500, branch: "Lodwar Main" },
  { id: "SR-2612-039", customer: "Lilian N.", device: "Tecno Spark 10", issue: "Battery drains quickly", technician: "Kevin M.", status: "Ready", amount: 1800, branch: "Lodwar Main" },
  { id: "SR-2612-038", customer: "John Ekal", device: "Redmi Note 12", issue: "Software fault", technician: "Unassigned", status: "Diagnosing", amount: 1200, branch: "Kanamkemer" },
  { id: "SR-2612-037", customer: "Esther Lok", device: "Nokia C32", issue: "Screen replacement", technician: "Brian L.", status: "Received", amount: 3000, branch: "Lodwar Main" },
];

const inventory = [
  { name: "USB-C Charging Port", sku: "PRT-USB-C-04", category: "Repair parts", stock: 4, reorder: 8, price: 850 },
  { name: "Samsung A14 Screen", sku: "SCR-SAM-A14", category: "Screens", stock: 2, reorder: 3, price: 4200 },
  { name: "20W USB-C Adapter", sku: "ACC-20W-01", category: "Accessories", stock: 26, reorder: 10, price: 1200 },
  { name: "Tempered Glass 6.5in", sku: "ACC-TG-65", category: "Accessories", stock: 38, reorder: 12, price: 300 },
];

const nav = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Repairs", icon: Wrench, count: "12" },
  { label: "Inventory", icon: Boxes },
  { label: "Sales", icon: CircleDollarSign },
  { label: "Purchasing", icon: ClipboardList },
  { label: "Customers", icon: Users },
  { label: "Staff", icon: BriefcaseBusiness },
  { label: "Finance", icon: Activity },
];

const money = (n: number) => "KSh " + n.toLocaleString("en-KE");

function StatusPill({ status }: { status: Status }) {
  const styles: Record<Status, string> = {
    Received: "bg-slate-500/15 text-slate-300",
    Diagnosing: "bg-blue-500/15 text-blue-300",
    "Awaiting approval": "bg-amber-500/15 text-amber-300",
    "In repair": "bg-violet-500/15 text-violet-300",
    "Quality check": "bg-cyan-500/15 text-cyan-300",
    Ready: "bg-emerald-500/15 text-emerald-300",
    Collected: "bg-white/10 text-white/50",
  };
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${styles[status]}`}>{status}</span>;
}

export default function WorkspacePage() {
  const [section, setSection] = useState("Overview");
  const [branch, setBranch] = useState("All branches");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [tickets, setTickets] = useState(initialTickets);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [newCustomer, setNewCustomer] = useState("");
  const [newDevice, setNewDevice] = useState("");
  const [newIssue, setNewIssue] = useState("");

  const visibleTickets = useMemo(() => tickets.filter((ticket) => {
    const matchesQuery = [ticket.id, ticket.customer, ticket.device, ticket.issue].join(" ").toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === "All" || ticket.status === filter;
    const matchesBranch = branch === "All branches" || ticket.branch === branch;
    return matchesQuery && matchesFilter && matchesBranch;
  }), [tickets, query, filter, branch]);

  function addTicket(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newCustomer.trim() || !newDevice.trim() || !newIssue.trim()) return;
    const ticket: Ticket = {
      id: `SR-2612-${String(42 + tickets.length - initialTickets.length).padStart(3, "0")}`,
      customer: newCustomer.trim(), device: newDevice.trim(), issue: newIssue.trim(),
      technician: "Unassigned", status: "Received", amount: 0, branch: branch === "All branches" ? "Lodwar Main" : branch,
    };
    setTickets((current) => [ticket, ...current]);
    setNewCustomer(""); setNewDevice(""); setNewIssue(""); setShowNewTicket(false); setSection("Repairs");
  }

  return (
    <div className="min-h-screen bg-[#101113] text-[#f5f3ee] lg:flex">
      {mobileNav && <button aria-label="Close navigation" onClick={() => setMobileNav(false)} className="fixed inset-0 z-30 bg-black/60 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[250px] flex-col border-r border-white/[.08] bg-[#151619] transition-transform lg:static lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[76px] items-center gap-3 border-b border-white/[.08] px-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d8ad58]/50 bg-[#d8ad58]/10 text-lg font-bold text-[#f0cb7b]">S</div>
          <div><p className="text-xs font-bold tracking-[.14em]">SPARK <span className="text-[#d8ad58]">REPAIRDESK</span></p><p className="mt-1 text-[9px] tracking-[.17em] text-white/35">BUSINESS WORKSPACE</p></div>
          <button className="ml-auto text-white/40 lg:hidden" onClick={() => setMobileNav(false)}><X size={18}/></button>
        </div>
        <div className="px-4 pt-6">
          <p className="px-2 text-[10px] font-semibold uppercase tracking-[.18em] text-white/30">Workspace</p>
          <div className="mt-3 space-y-1">
            {nav.map(({ label, icon: Icon, count }) => (
              <button key={label} onClick={() => { if (label === "Inventory") { window.location.assign("/workspace/inventory"); return; } if (label === "Sales") { window.location.assign("/workspace/sales"); return; } if (label === "Purchasing") { window.location.assign("/workspace/purchases"); return; } if (label === "Finance") { window.location.assign("/workspace/finance"); return; } setSection(label); setMobileNav(false); }} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${section === label ? "bg-[#d8ad58]/12 text-[#f0cb7b]" : "text-white/55 hover:bg-white/[.04] hover:text-white"}`}>
                <Icon size={17}/><span className="flex-1">{label}</span>{count && <span className="rounded-md bg-white/[.07] px-2 py-0.5 text-[10px]">{count}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-8 px-4">
          <p className="px-2 text-[10px] font-semibold uppercase tracking-[.18em] text-white/30">Manage</p>
          <button onClick={() => setSection("Settings")} className={`mt-3 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${section === "Settings" ? "bg-[#d8ad58]/12 text-[#f0cb7b]" : "text-white/55 hover:bg-white/[.04]"}`}><Settings2 size={17}/>Settings</button>
        </div>
        <div className="mt-auto border-t border-white/[.08] p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/[.035] p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d8ad58]/15 text-xs font-semibold text-[#f0cb7b]">LO</div>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">Lodwar Tech Centre</p><p className="mt-1 text-[10px] text-white/35">Business owner</p></div>
            <ShieldCheck size={15} className="text-[#d8ad58]"/>
          </div>
          <p className="mt-3 text-center text-[9px] tracking-wide text-white/25">POWERED BY SPARK STACK</p>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-white/[.08] bg-[#101113]/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3">
            <button className="text-white/60 lg:hidden" onClick={() => setMobileNav(true)}><Menu size={21}/></button>
            <div><p className="text-sm font-semibold">{section}</p><p className="mt-1 hidden text-[11px] text-white/35 sm:block">Welcome back. Here is your business at a glance.</p></div>
          </div>
          <div className="flex items-center gap-3">
            <label className="hidden items-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-3 py-2 sm:flex">
              <span className="text-[10px] text-white/35">Branch</span>
              <select value={branch} onChange={(e) => setBranch(e.target.value)} className="max-w-[130px] bg-transparent text-xs text-white/80 outline-none"><option className="bg-[#191b1f]">All branches</option><option className="bg-[#191b1f]">Lodwar Main</option><option className="bg-[#191b1f]">Kanamkemer</option></select>
              <ChevronDown size={13} className="text-white/30"/>
            </label>
            <button aria-label="Notifications" className="relative rounded-lg border border-white/10 p-2 text-white/55"><Bell size={17}/><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#d8ad58]"/></button>
            <div className="hidden h-8 w-8 items-center justify-center rounded-full bg-[#d8ad58]/15 text-[10px] font-semibold text-[#f0cb7b] sm:flex">PE</div>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] p-4 sm:p-7">
          {section === "Overview" && <>
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div><p className="text-xs text-white/40">Saturday, 12 December 2026 · Business overview</p><h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Good morning, Owner</h1><p className="mt-2 text-sm text-white/45">Here is what is happening across your shop today.</p></div>
              <button onClick={() => setShowNewTicket(true)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#d8ad58] px-4 py-2.5 text-sm font-semibold text-[#171717] hover:bg-[#f0cb7b]"><Plus size={17}/> New repair ticket</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Today's sales", value: "KSh 24,850", change: "+12.8%", icon: CircleDollarSign, up: true },
                { label: "Active repairs", value: String(tickets.filter(t => t.status !== "Collected").length + 7), change: "3 ready for pickup", icon: Wrench, up: true },
                { label: "Awaiting collection", value: "3", change: "Customer follow-up", icon: Smartphone, up: false },
                { label: "Low stock items", value: "2", change: "Reorder recommended", icon: Boxes, up: false },
              ].map(({label,value,change,icon:Icon,up}) => <div key={label} className="rounded-xl border border-white/[.08] bg-[#191b1f] p-4 sm:p-5"><div className="flex items-center justify-between"><span className="text-xs text-white/45">{label}</span><span className="rounded-lg bg-[#d8ad58]/10 p-2 text-[#d8ad58]"><Icon size={17}/></span></div><p className="mt-4 text-2xl font-semibold tracking-tight">{value}</p><p className="mt-2 flex items-center gap-1 text-[11px] text-white/40">{up ? <ArrowUpRight size={13} className="text-emerald-400"/> : <ArrowDownRight size={13} className="text-amber-400"/>}{change}</p></div>)}
            </div>
            <div className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_.8fr]">
              <section className="rounded-xl border border-white/[.08] bg-[#191b1f]">
                <div className="flex items-center justify-between border-b border-white/[.07] px-5 py-4"><div><h2 className="text-sm font-semibold">Recent repair tickets</h2><p className="mt-1 text-[11px] text-white/35">Latest customer devices received</p></div><button onClick={() => setSection("Repairs")} className="text-xs text-[#d8ad58]">View all</button></div>
                <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead className="text-[10px] uppercase tracking-wider text-white/30"><tr><th className="px-5 py-3 font-medium">Ticket / Customer</th><th className="px-3 py-3 font-medium">Device</th><th className="px-3 py-3 font-medium">Technician</th><th className="px-5 py-3 font-medium">Status</th></tr></thead><tbody>{tickets.slice(0,4).map(t => <tr key={t.id} className="border-t border-white/[.05] text-xs"><td className="px-5 py-3.5"><p className="font-medium">{t.customer}</p><p className="mt-1 text-[10px] text-white/35">{t.id}</p></td><td className="px-3 py-3.5 text-white/65">{t.device}</td><td className="px-3 py-3.5 text-white/50">{t.technician}</td><td className="px-5 py-3.5"><StatusPill status={t.status}/></td></tr>)}</tbody></table></div>
              </section>
              <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
                <h2 className="text-sm font-semibold">Today’s activity</h2><p className="mt-1 text-[11px] text-white/35">A quick look at shop operations</p>
                <div className="mt-5 space-y-5">
                  {[["New repair received","SR-2612-037 · Nokia C32","10:42 AM"],["Repair marked ready","SR-2612-039 · Tecno Spark 10","10:18 AM"],["Stock running low","Samsung A14 Screen · 2 left","09:55 AM"],["Sale completed","Receipt #SAL-0081 · KSh 3,400","09:31 AM"]].map(([title,detail,time],i)=><div key={title} className="flex gap-3"><div className="mt-0.5 h-2 w-2 rounded-full bg-[#d8ad58] ring-4 ring-[#d8ad58]/10"/><div className="min-w-0 flex-1"><p className="text-xs font-medium">{title}</p><p className="mt-1 truncate text-[11px] text-white/40">{detail}</p></div><span className="whitespace-nowrap text-[10px] text-white/30">{time}</span></div>)}
                </div>
              </section>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[["Repair turnaround","1.8 days","Average completion"],["Customer balances", "KSh 12,400", "Outstanding invoices"],["Gross sales this month","KSh 186,500","Before expenses and costs"]].map(([a,b,c])=><div key={a} className="rounded-xl border border-white/[.08] bg-[#191b1f] p-4"><p className="text-xs text-white/40">{a}</p><p className="mt-2 text-xl font-semibold">{b}</p><p className="mt-1 text-[10px] text-white/30">{c}</p></div>)}
            </div>
          </>}

          {section === "Repairs" && <section className="rounded-xl border border-white/[.08] bg-[#191b1f]">
            <div className="flex flex-col justify-between gap-4 border-b border-white/[.07] p-5 sm:flex-row sm:items-center"><div><h1 className="text-lg font-semibold">Repair tickets</h1><p className="mt-1 text-xs text-white/40">Register, assign and follow every device through the workshop.</p></div><div className="flex flex-wrap gap-2"><Link href="/workspace/repairs" className="rounded-lg border border-white/15 px-3 py-2.5 text-xs text-white/75 hover:border-[#d8ad58]/50">Open repair management</Link><button onClick={() => setShowNewTicket(true)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#d8ad58] px-4 py-2.5 text-xs font-semibold text-[#171717]"><Plus size={15}/> New ticket</button></div></div>
            <div className="flex flex-col gap-3 p-4 sm:flex-row"><div className="flex flex-1 items-center gap-2 rounded-lg border border-white/10 px-3"><Search size={15} className="text-white/35"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search ticket, customer or device..." className="w-full bg-transparent py-2.5 text-xs outline-none placeholder:text-white/25"/></div><select value={filter} onChange={e=>setFilter(e.target.value)} className="rounded-lg border border-white/10 bg-[#202329] px-3 py-2 text-xs outline-none"><option>All</option>{["Received","Diagnosing","Awaiting approval","In repair","Quality check","Ready","Collected"].map(s=><option key={s}>{s}</option>)}</select></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left"><thead className="bg-white/[.025] text-[10px] uppercase tracking-wider text-white/30"><tr>{["Ticket / Customer","Device & reported issue","Technician","Branch","Estimate","Status"].map(x=><th key={x} className="px-5 py-3 font-medium">{x}</th>)}</tr></thead><tbody>{visibleTickets.map(t=><tr key={t.id} className="border-t border-white/[.05] text-xs"><td className="px-5 py-4"><p className="font-medium">{t.customer}</p><p className="mt-1 text-[10px] text-white/35">{t.id}</p></td><td className="px-5 py-4"><p>{t.device}</p><p className="mt-1 text-[10px] text-white/40">{t.issue}</p></td><td className="px-5 py-4 text-white/55">{t.technician}</td><td className="px-5 py-4 text-white/55">{t.branch}</td><td className="px-5 py-4">{t.amount ? money(t.amount) : "Pending"}</td><td className="px-5 py-4"><StatusPill status={t.status}/></td></tr>)}</tbody></table>{visibleTickets.length===0&&<p className="p-8 text-center text-xs text-white/40">No tickets match your search.</p>}</div>
            <div className="border-t border-white/[.07] px-5 py-3 text-[10px] text-white/35">Showing {visibleTickets.length} of {tickets.length} demo tickets. Changes are stored only in this browser session.</div>
          </section>}

          {section === "Inventory" && <section className="rounded-xl border border-white/[.08] bg-[#191b1f]"><div className="border-b border-white/[.07] p-5"><h1 className="text-lg font-semibold">Inventory</h1><p className="mt-1 text-xs text-white/40">Branch stock visibility and reorder monitoring.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left"><thead className="text-[10px] uppercase tracking-wider text-white/30"><tr>{["Product","SKU","Category","On hand","Unit price","Stock status"].map(x=><th key={x} className="px-5 py-3 font-medium">{x}</th>)}</tr></thead><tbody>{inventory.map(p=><tr key={p.sku} className="border-t border-white/[.05] text-xs"><td className="px-5 py-4 font-medium">{p.name}</td><td className="px-5 py-4 text-white/45">{p.sku}</td><td className="px-5 py-4 text-white/45">{p.category}</td><td className="px-5 py-4">{p.stock}</td><td className="px-5 py-4">{money(p.price)}</td><td className="px-5 py-4">{p.stock<=p.reorder?<span className="text-amber-300">Reorder soon</span>:<span className="text-emerald-300">In stock</span>}</td></tr>)}</tbody></table></div><p className="border-t border-white/[.07] p-4 text-[10px] text-white/35">Sample inventory only. Live stock ledger and purchasing workflows are planned for the backend phase.</p></section>}

          {!["Overview","Repairs","Inventory"].includes(section) && <div className="rounded-xl border border-dashed border-white/15 bg-[#191b1f] px-6 py-16 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#d8ad58]/10 text-[#d8ad58]"><Settings2 size={21}/></div><h2 className="mt-4 text-lg font-semibold">{section} workspace</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/45">This module is in the product roadmap. The navigation is in place; its data model, permissions and workflows will be implemented in the next development stages.</p></div>}
        </div>
      </main>

      {showNewTicket && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onMouseDown={e=>{if(e.target===e.currentTarget)setShowNewTicket(false)}}><form onSubmit={addTicket} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#1b1d21] p-6 shadow-2xl"><div className="flex items-center justify-between"><div><h2 className="text-lg font-semibold">Register a repair</h2><p className="mt-1 text-xs text-white/40">Create a new customer device ticket.</p></div><button type="button" onClick={()=>setShowNewTicket(false)} className="text-white/45"><X size={19}/></button></div><div className="mt-6 space-y-4">{[["Customer name",newCustomer,setNewCustomer,"e.g. Amina Ekal"],["Device make and model",newDevice,setNewDevice,"e.g. Tecno Camon 20"],["Reported fault",newIssue,setNewIssue,"Describe the customer's issue"]].map(([label,value,setter,placeholder])=><label key={label as string} className="block"><span className="mb-2 block text-xs text-white/60">{label as string}</span><input required value={value as string} onChange={e=>(setter as (v:string)=>void)(e.target.value)} placeholder={placeholder as string} className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-[#d8ad58]/60"/></label>)}</div><div className="mt-6 flex gap-3"><button type="button" onClick={()=>setShowNewTicket(false)} className="flex-1 rounded-lg border border-white/10 px-4 py-3 text-xs text-white/65">Cancel</button><button type="submit" className="flex-1 rounded-lg bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-[#171717]">Create ticket</button></div></form></div>}
    </div>
  );
}
