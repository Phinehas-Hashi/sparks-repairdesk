"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/auth/actions";
import { Activity, Boxes, BriefcaseBusiness, Building2, CircleDollarSign, ClipboardList, LayoutDashboard, LogOut, Menu, Users, Wrench, X } from "lucide-react";

const links = [
  { href: "/workspace", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/workspace/repairs", label: "Repairs", icon: Wrench },
  { href: "/workspace/sales", label: "Point of sale", icon: CircleDollarSign },
  { href: "/workspace/inventory", label: "Inventory", icon: Boxes },
  { href: "/workspace/purchases", label: "Purchasing", icon: ClipboardList },
  { href: "/workspace/customers", label: "Customers", icon: Users },
  { href: "/workspace/team", label: "Team", icon: BriefcaseBusiness },
  { href: "/workspace/branches", label: "Branches", icon: Building2 },
  { href: "/workspace/finance", label: "Finance", icon: Activity },
];

export default function WorkspaceSectionShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  return <div className="min-h-screen bg-[#101113] text-[#f5f3ee] lg:flex">
    {mobileOpen && <div className="fixed inset-0 z-50 lg:hidden"><button aria-label="Close navigation overlay" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-black/70"/><aside className="absolute inset-y-0 left-0 flex w-[min(88vw,300px)] flex-col border-r border-white/[.08] bg-[#151619]">
      <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/[.08] px-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d8ad58]/50 bg-[#d8ad58]/10 text-lg font-bold text-[#f0cb7b]">S</div>
        <div><p className="text-xs font-bold tracking-[.13em]">SPARK <span className="text-[#d8ad58]">REPAIRDESK</span></p><p className="mt-1 text-[9px] tracking-[.16em] text-white/35">BUSINESS WORKSPACE</p></div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
        <p className="px-2 text-[10px] font-semibold uppercase tracking-[.18em] text-white/30">Workspace</p>
        <nav aria-label="Business workspace navigation" className="mt-3 space-y-1">{links.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
          return <Link key={href} href={href} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${active ? "bg-[#d8ad58]/12 text-[#f0cb7b]" : "text-white/55 hover:bg-white/[.04] hover:text-white"}`} aria-current={active ? "page" : undefined}><Icon size={17}/><span>{label}</span></Link>;
        })}</nav>
      </div>
      <div className="shrink-0 border-t border-white/[.08] p-4">
        <form action={signOut}><button type="submit" className="flex w-full items-center gap-3 rounded-lg border border-white/[.08] px-3 py-2.5 text-left text-xs text-white/55 transition hover:border-red-400/25 hover:bg-red-400/[.06] hover:text-red-200"><LogOut size={15}/>Sign out</button></form>
        <p className="mt-3 text-center text-[9px] tracking-wide text-white/25">POWERED BY SPARK STACK</p>
      </div>
    </aside></div>}
    <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col border-r border-white/[.08] bg-[#151619] lg:flex">
  </div>;
}
