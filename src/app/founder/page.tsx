import Link from "next/link";
import { Activity, ArrowUpRight, Bell, Building2, CreditCard, ShieldCheck, Users, Wallet, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

const ksh = (value: number) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(value);

export default async function FounderOverview() {
  const supabase = await createClient();
  const [{ data: stats, error }, { data: businesses }, { data: notifications }] = await Promise.all([
    supabase.rpc("platform_founder_overview"),
    supabase.rpc("platform_founder_businesses", { p_limit: 6, p_search: null }),
    supabase.from("platform_notifications").select("id,category,severity,title,message,action_url,created_at,read_at").is("archived_at", null).order("created_at", { ascending: false }).limit(5),
  ]);
  const metrics = (stats ?? {}) as Record<string, number>;
  const cards = [
    { label: "Registered businesses", value: String(metrics.businesses_total ?? 0), hint: `${metrics.businesses_active ?? 0} active workspaces`, icon: Building2 },
    { label: "Active subscriptions", value: String(metrics.subscriptions_active ?? 0), hint: `${metrics.subscriptions_past_due ?? 0} need billing attention`, icon: CreditCard },
    { label: "Monthly recurring revenue", value: ksh(Number(metrics.monthly_recurring_revenue ?? 0)), hint: "Active monthly subscriptions only", icon: Wallet },
    { label: "Trial businesses", value: String(metrics.businesses_trialing ?? 0), hint: `${metrics.businesses_suspended ?? 0} suspended / restricted`, icon: Users },
  ];

  return <div className="space-y-7">
    <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div><p className="text-xs text-white/35">Platform intelligence · Founder view</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Good day, Founder.</h1><p className="mt-2 max-w-xl text-sm leading-6 text-white/45">A live view of RepairDesk business activity, subscriptions and platform alerts.</p></div>
      <div className="inline-flex items-center gap-2 self-start rounded-xl border border-[#d8ad58]/20 bg-[#d8ad58]/[.06] px-3 py-2 text-xs text-[#e8c77e] md:self-auto"><ShieldCheck size={15}/> Owner access verified</div>
    </section>

    {error && <div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">Live platform metrics could not be loaded. Check the founder overview function and operator permissions.</div>}
    <section className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">{cards.map(({ label, value, hint, icon: Icon }) => <div key={label} className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><div className="flex items-center justify-between"><p className="text-xs text-white/45">{label}</p><span className="rounded-xl border border-[#d8ad58]/15 bg-[#d8ad58]/[.07] p-2 text-[#d8ad58]"><Icon size={18}/></span></div><p className="mt-5 break-words text-2xl font-semibold tracking-tight">{value}</p><p className="mt-2 text-[11px] text-white/35">{hint}</p></div>)}</section>

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Link href="/founder/businesses" className="group rounded-2xl border border-white/[.08] bg-[#15181d] p-4 transition hover:border-[#d8ad58]/30"><Building2 size={18} className="text-[#d8ad58]"/><p className="mt-3 text-sm font-medium">Review businesses</p><p className="mt-1 text-[11px] text-white/35">Inspect tenant workspaces and status</p><ArrowUpRight size={14} className="mt-3 text-white/30 group-hover:text-[#e8c77e]"/></Link>
      <Link href="/founder/subscriptions" className="group rounded-2xl border border-white/[.08] bg-[#15181d] p-4 transition hover:border-[#d8ad58]/30"><CreditCard size={18} className="text-[#d8ad58]"/><p className="mt-3 text-sm font-medium">Billing operations</p><p className="mt-1 text-[11px] text-white/35">Monitor trials, renewals and exceptions</p><ArrowUpRight size={14} className="mt-3 text-white/30 group-hover:text-[#e8c77e]"/></Link>
      <Link href="/founder/team" className="group rounded-2xl border border-white/[.08] bg-[#15181d] p-4 transition hover:border-[#d8ad58]/30"><ShieldCheck size={18} className="text-[#d8ad58]"/><p className="mt-3 text-sm font-medium">Platform access</p><p className="mt-1 text-[11px] text-white/35">Review privileged operator controls</p><ArrowUpRight size={14} className="mt-3 text-white/30 group-hover:text-[#e8c77e]"/></Link>
      <Link href="/founder/activity" className="group rounded-2xl border border-white/[.08] bg-[#15181d] p-4 transition hover:border-[#d8ad58]/30"><Activity size={18} className="text-[#d8ad58]"/><p className="mt-3 text-sm font-medium">Audit & governance</p><p className="mt-1 text-[11px] text-white/35">Review platform actions and events</p><ArrowUpRight size={14} className="mt-3 text-white/30 group-hover:text-[#e8c77e]"/></Link>
    </section>

    <section className="grid gap-5 xl:grid-cols-[1.35fr_.85fr]">
      <div className="rounded-2xl border border-white/[.08] bg-[#15181d]">
        <div className="flex items-center justify-between border-b border-white/[.07] px-5 py-4"><div><h2 className="text-sm font-semibold">Recently onboarded businesses</h2><p className="mt-1 text-[11px] text-white/35">Newest tenant workspaces</p></div><Link href="/founder/businesses" className="flex items-center gap-1 text-xs text-[#e8c77e]">All businesses <ArrowUpRight size={14}/></Link></div>
        <div className="divide-y divide-white/[.06]">{(businesses ?? []).map((business: { id: string; name: string; slug: string; status: string; member_count: number; branch_count: number }) => <Link key={business.id} href="/founder/businesses" className="flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-white/[.025]"><div className="min-w-0"><p className="truncate text-sm font-medium">{business.name}</p><p className="mt-1 text-[10px] text-white/35">{business.slug} · {business.member_count} members · {business.branch_count} branches</p></div><span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] capitalize text-white/60">{business.status}</span></Link>)}{!businesses?.length && <p className="px-5 py-8 text-center text-xs text-white/35">No business workspaces have been registered yet.</p>}</div>
      </div>
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/[.08] bg-[#15181d]">
          <div className="flex items-center justify-between border-b border-white/[.07] px-5 py-4"><div><h2 className="text-sm font-semibold">Notification feed</h2><p className="mt-1 text-[11px] text-white/35">{metrics.notifications_unread ?? 0} unread alerts</p></div><Link href="/founder/notifications" className="text-xs text-[#e8c77e]">Open inbox</Link></div>
          <div className="divide-y divide-white/[.06]">{(notifications ?? []).map((notification: { id: string; title: string; message: string; severity: string; read_at: string | null; created_at: string; action_url: string | null }) => <Link key={notification.id} href={notification.action_url?.startsWith("/founder/") ? notification.action_url : "/founder/notifications"} className="block px-5 py-4 transition hover:bg-white/[.025]"><div className="flex items-start gap-2"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.read_at ? "bg-white/15" : notification.severity === "critical" ? "bg-red-400" : notification.severity === "warning" ? "bg-amber-400" : "bg-[#d8ad58]"}`}/><div><p className="text-xs font-medium">{notification.title}</p><p className="mt-1 line-clamp-2 text-[11px] leading-5 text-white/40">{notification.message}</p></div></div></Link>)}{!notifications?.length && <p className="px-5 py-8 text-center text-xs text-white/35">No platform alerts yet.</p>}</div>
        </div>
        <div className="rounded-2xl border border-amber-400/15 bg-amber-400/[.035] p-5"><div className="flex items-center gap-2 text-xs font-semibold text-amber-200"><AlertTriangle size={15}/> Financial reporting note</div><h3 className="mt-2 text-base font-semibold">Recurring revenue is not cash collected.</h3><p className="mt-2 text-xs leading-5 text-white/45">The current MRR figure reflects active monthly subscription plan values. It excludes annual plan normalization, failed payments, refunds, fees and cash reconciliation.</p><Link href="/founder/subscriptions" className="mt-4 inline-flex items-center gap-2 text-xs text-[#e8c77e]">Review subscription records <ArrowUpRight size={14}/></Link></div>
      </div>
    </section>
    <p className="text-[10px] text-white/25">Metrics are sourced from the live RepairDesk database. No sample tenant figures are inserted into this view.</p>
  </div>;
}
