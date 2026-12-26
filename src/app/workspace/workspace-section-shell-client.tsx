"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/auth/actions";
import { Activity, Boxes, BriefcaseBusiness, Building2, CircleDollarSign, ClipboardList, LayoutDashboard, LogOut, Menu, Users, Wrench, X, CreditCard, LifeBuoy, Bell, Settings, BarChart3 } from "lucide-react";

const links = [
  { href: "/workspace", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/workspace/notifications", label: "Notifications", icon: Bell },
  { href: "/workspace/repairs", label: "Repairs", icon: Wrench },
  { href: "/workspace/sales", label: "Point of sale", icon: CircleDollarSign },
  { href: "/workspace/analytics", label: "Retail analytics", icon: BarChart3 },
  { href: "/workspace/staff", label: "Staff workspace", icon: Users },
  { href: "/workspace/inventory", label: "Inventory", icon: Boxes },
  { href: "/workspace/purchases", label: "Purchasing", icon: ClipboardList },
  { href: "/workspace/customers", label: "Customers", icon: Users },
  { href: "/workspace/team", label: "Team", icon: BriefcaseBusiness },
  { href: "/workspace/branches", label: "Branches", icon: Building2 },
  { href: "/workspace/configuration", label: "Workspace configuration", icon: Settings },
  { href: "/workspace/finance", label: "Finance", icon: Activity },
  { href: "/workspace/subscription", label: "Packages & billing", icon: CreditCard },
  { href: "/workspace/support", label: "Support", icon: LifeBuoy },
];

export default function WorkspaceSectionShellClient({ children, enabledModules, unreadCount, canConfigure, canViewAnalytics }: { children: React.ReactNode; enabledModules: string[]; unreadCount: number; canConfigure: boolean; canViewAnalytics: boolean }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const visibleLinks = links.filter(({ href }) => {
    if (href === "/workspace/configuration") return canConfigure;
    if (href === "/workspace/analytics") return canViewAnalytics && (enabledModules.includes("retail") || enabledModules.includes("electronics"));
    if (href === "/workspace/repairs") return enabledModules.includes("repairs");
    if (["/workspace/sales", "/workspace/inventory", "/workspace/purchases"].includes(href)) return enabledModules.includes("retail") || enabledModules.includes("electronics");
    return true;
  });
  const navigation = (mobile = false) => <nav aria-label="Business workspace navigation" className="mt-3 space-y-1">{visibleLinks.map(({ href, label, icon: Icon, exact }) => {
    const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
    return <Link key={href} href={href} onClick={mobile ? () => setMobileOpen(false) : undefined} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${active ? "bg-[#f2b84b]/12 text-[#ffd27a]" : "text-white/55 hover:bg-white/[.04] hover:text-white"}`}><Icon size={17}/><span className="flex-1">{label}</span>{label === "Notifications" && unreadCount > 0 && <span className="min-w-5 rounded-full bg-[#f2b84b] px-1.5 py-0.5 text-center text-[10px] font-bold text-[#15120b]">{unreadCount > 99 ? "99+" : unreadCount}</span>}</Link>;
  })}</nav>;
  const sidebar = (mobile = false) => <div className="flex h-full min-h-0 flex-col">
    <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/[.08] px-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#f2b84b]/50 bg-[#f2b84b]/10 text-lg font-bold text-[#ffd27a]">S</div>
      <div><p className="text-xs font-bold tracking-[.13em]">SPARK<span className="text-[#f2b84b]">FIX</span></p><p className="mt-1 text-[9px] tracking-[.16em] text-white/35">BUSINESS WORKSPACE</p></div>
      {mobile && <button aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="ml-auto text-white/50"><X size={18}/></button>}
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6"><p className="px-2 text-[10px] font-semibold uppercase tracking-[.18em] text-white/30">Workspace</p>{navigation(mobile)}</div>
    <div className="shrink-0 border-t border-white/[.08] p-4">
      <form action={signOut}><button type="submit" className="flex w-full items-center gap-3 rounded-lg border border-white/[.08] px-3 py-2.5 text-left text-xs text-white/55 transition hover:border-red-400/25 hover:bg-red-400/[.06] hover:text-red-200"><LogOut size={15}/>Sign out</button></form>
      <p className="mt-3 text-center text-[9px] tracking-wide text-white/25">POWERED BY SPARK STACK</p>
    </div>
  </div>;
  return <div className="min-h-screen bg-[#101113] text-[#f5f3ee] lg:flex">
    {mobileOpen && <div className="fixed inset-0 z-50 lg:hidden"><button aria-label="Close navigation overlay" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-black/70"/><aside className="absolute inset-y-0 left-0 w-[min(88vw,300px)] border-r border-white/[.08] bg-[#151619]">{sidebar(true)}</aside></div>}
    <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 border-r border-white/[.08] bg-[#151619] lg:block">{sidebar()}</aside>
    <div className="min-w-0 flex-1"><div className="flex h-14 items-center border-b border-white/[.08] px-4 lg:hidden"><button aria-label="Open navigation" onClick={() => setMobileOpen(true)} className="rounded-lg border border-white/10 p-2 text-white/65"><Menu size={18}/></button><span className="ml-3 text-xs font-semibold tracking-wide">SPARKFIX</span></div>{children}</div>
  </div>;
}
