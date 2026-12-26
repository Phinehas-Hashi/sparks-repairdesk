"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity, Bell, Building2, CreditCard, LayoutDashboard, LifeBuoy,
  LogOut, Menu, Settings, Shield, Users, X, ChevronRight
} from "lucide-react";
import { signOutFounder } from "@/app/auth/actions";

const nav = [
  { href: "/founder", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/founder/businesses", label: "Businesses", icon: Building2 },
  { href: "/founder/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/founder/team", label: "Platform team", icon: Users },
  { href: "/founder/notifications", label: "Notifications", icon: Bell },
  { href: "/founder/activity", label: "Audit & activity", icon: Activity },
  { href: "/founder/support", label: "Support centre", icon: LifeBuoy },
  { href: "/founder/operations", label: "Operations centre", icon: Shield },
  { href: "/founder/system", label: "System monitoring", icon: Activity },
  { href: "/founder/settings", label: "Platform settings", icon: Settings },
];

type Props = {
  children: React.ReactNode;
  userName: string;
  unreadCount: number;
};

export default function FounderShell({ children, userName, unreadCount }: Props) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const initials = userName.trim().split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "FO";

  function renderSidebar(mobile = false) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/[.07] px-5">
          <Link href="/founder" onClick={() => setDrawerOpen(false)} className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f2b84b]/50 bg-[#f2b84b]/10 text-lg font-bold text-[#ffd27a]">S</div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold tracking-[.12em]">SPARK<span className="text-[#f2b84b]">FIX</span></p>
              <p className="mt-1 text-[9px] uppercase tracking-[.18em] text-white/35">Founder console</p>
            </div>
          </Link>
          {mobile && <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close navigation" className="rounded-lg p-2 text-white/55 hover:bg-white/10"><X size={19}/></button>}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 [scrollbar-color:rgba(242,184,75,.28)_transparent] [scrollbar-width:thin]">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[.2em] text-white/30">Platform control</p>
          <nav aria-label="Founder navigation" className="mt-3 space-y-1">
            {nav.map(({ href, label, icon: Icon, exact }) => {
              const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
              return (
                <Link key={href} href={href} onClick={() => setDrawerOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`group flex items-center gap-3 rounded-xl border px-3 py-3 text-[13px] transition-colors ${active ? "border-[#f2b84b]/20 bg-[#f2b84b]/[.10] text-[#ffd27a]" : "border-transparent text-white/55 hover:border-white/[.06] hover:bg-white/[.045] hover:text-white"}`}>
                  <Icon size={17} className={active ? "text-[#e7bd69]" : "text-white/40 group-hover:text-white/75"}/>
                  <span className="flex-1">{label}</span>
                  {label === "Notifications" && unreadCount > 0 && <span className="min-w-5 rounded-full bg-[#f2b84b] px-1.5 py-0.5 text-center text-[10px] font-bold text-[#15120b]">{unreadCount > 99 ? "99+" : unreadCount}</span>}
                  {active && <ChevronRight size={14} className="text-[#f2b84b]/70"/>}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto shrink-0 border-t border-white/[.07] bg-[#111318] p-4">
          <div className="mb-3 rounded-xl border border-[#f2b84b]/15 bg-[#f2b84b]/[.055] p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#ffd27a]"><Shield size={15}/> Owner privileges</div>
            <p className="mt-2 text-[10px] leading-5 text-white/40">Platform-wide access is audited. Tenant data remains protected by role-based controls.</p>
          </div>
          <form action={signOutFounder}>
            <button type="submit" className="group flex w-full items-center gap-3 rounded-xl border border-white/[.09] px-3 py-3 text-left text-[13px] font-medium text-white/65 transition hover:border-red-400/25 hover:bg-red-400/[.07] hover:text-red-200">
              <LogOut size={17} className="text-white/40 transition group-hover:text-red-300"/> Sign out
            </button>
          </form>
          <p className="mt-3 px-1 text-[9px] text-white/25">SparkFix · Platform owner</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d0f12] text-[#f5f3ee] lg:flex">
      <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 border-r border-white/[.08] bg-[#121418] lg:flex">
        {renderSidebar()}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="presentation">
          <button type="button" aria-label="Close navigation overlay" onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-black/70 backdrop-blur-sm"/>
          <aside role="dialog" aria-modal="true" aria-label="Founder navigation" className="absolute inset-y-0 left-0 flex w-[min(88vw,320px)] flex-col border-r border-white/10 bg-[#121418] shadow-2xl shadow-black/60">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex h-[72px] items-center justify-between border-b border-white/[.08] bg-[#0d0f12]/90 px-4 backdrop-blur-2xl sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open navigation" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[.035] text-white/70 hover:border-[#f2b84b]/30 hover:text-[#ffd27a] lg:hidden"><Menu size={19}/></button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-wide">Founder Control Centre</p>
              <p className="mt-1 hidden text-[10px] text-white/35 sm:block">Private platform operations</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link href="/founder/notifications" aria-label={`Notifications, ${unreadCount} unread`} className="relative rounded-xl border border-white/10 bg-white/[.025] p-2.5 text-white/60 transition hover:border-[#f2b84b]/30 hover:text-[#ffd27a]">
              <Bell size={17}/>
              {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#f2b84b] px-1 text-[9px] font-bold text-black">{unreadCount > 99 ? "99+" : unreadCount}</span>}
            </Link>
            <div className="hidden text-right sm:block"><p className="max-w-40 truncate text-xs font-medium">{userName}</p><p className="mt-1 text-[10px] text-[#f2b84b]">Platform owner</p></div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#f2b84b]/30 bg-[#f2b84b]/10 text-xs font-semibold text-[#ffd27a]">{initials}</div>
          </div>
        </header>
        <div className="mx-auto max-w-[1600px] p-4 sm:p-7">{children}</div>
      </main>
    </div>
  );
}
