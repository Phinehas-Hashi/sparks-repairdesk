"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell, CheckCheck, Clock3, Package, Wrench, CreditCard, ShoppingCart,
  LifeBuoy, Users, Search, ArrowUpRight, CircleAlert, CheckCircle2,
  Info, AlertTriangle, Inbox, RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PushNotificationControl from "./push-notification-control";

type Notification = {
  id: string;
  category: string;
  severity: string;
  title: string;
  message: string;
  action_url: string | null;
  created_at: string;
  read_at: string | null;
};

const categories = [
  { value: "all", label: "All activity", icon: Inbox },
  { value: "unread", label: "Unread", icon: Bell },
  { value: "repairs", label: "Repairs", icon: Wrench },
  { value: "sales", label: "Sales", icon: ShoppingCart },
  { value: "inventory", label: "Inventory", icon: Package },
  { value: "billing", label: "Billing", icon: CreditCard },
  { value: "support", label: "Support", icon: LifeBuoy },
  { value: "team", label: "Team", icon: Users },
  { value: "system", label: "System", icon: Info },
];

function CategoryIcon({ category }: { category: string }) {
  const Icon = category === "repairs" ? Wrench
    : category === "sales" ? ShoppingCart
    : category === "inventory" ? Package
    : category === "billing" ? CreditCard
    : category === "support" ? LifeBuoy
    : category === "team" ? Users : Bell;
  return <Icon size={17}/>;
}

function SeverityIcon({ severity }: { severity: string }) {
  if (severity === "critical") return <CircleAlert size={13}/>;
  if (severity === "warning") return <AlertTriangle size={13}/>;
  if (severity === "success") return <CheckCircle2 size={13}/>;
  return <Info size={13}/>;
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function groupLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (sameDay(date, today)) return "Today";
  if (sameDay(date, yesterday)) return "Yesterday";
  return new Intl.DateTimeFormat("en-KE", { dateStyle: "full" }).format(date);
}

export default function BusinessNotificationsClient({ notifications, tenantId }: {
  notifications: Notification[];
  tenantId: string;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const unreadCount = notifications.filter((item) => !item.read_at).length;
  const criticalCount = notifications.filter((item) => !item.read_at && item.severity === "critical").length;

  const visible = useMemo(() => notifications.filter((item) => {
    const matchesFilter = filter === "all" ? true
      : filter === "unread" ? !item.read_at : item.category === filter;
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || [item.title, item.message, item.category].some((value) => value.toLowerCase().includes(term));
    return matchesFilter && matchesSearch;
  }), [notifications, filter, search]);

  const grouped = useMemo(() => {
    const groups: { label: string; items: Notification[] }[] = [];
    for (const item of visible) {
      const label = groupLabel(item.created_at);
      const last = groups[groups.length - 1];
      if (last?.label === label) last.items.push(item);
      else groups.push({ label, items: [item] });
    }
    return groups;
  }, [visible]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel("business-workspace-notifications")
      .on("postgres_changes", { event: "*", schema: "public", table: "business_notifications", filter: `tenant_id=eq.${tenantId}` }, () => router.refresh())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [router, tenantId]);

  async function markRead(id: string) {
    setBusy(id);
    setActionError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("business_mark_notification_read", { p_notification_id: id });
    setBusy(null);
    if (error) { setActionError("Unable to update this notification. Refresh and try again."); return; }
    router.refresh();
  }

  async function markAllRead() {
    setBusy("all");
    setActionError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("business_mark_all_notifications_read", { p_tenant_id: tenantId });
    setBusy(null);
    if (error) { setActionError("Unable to mark notifications as read. Refresh and try again."); return; }
    router.refresh();
  }

  return <main className="mx-auto max-w-[1180px] space-y-6 p-4 text-[#f5f3ee] sm:p-7 lg:p-8">
    <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#d8ad58]">Your business activity</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Notifications</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-white/45">Important updates from your workspace, organised so you can focus on what needs attention.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-white/10 bg-white/[.03] px-3 py-2 text-xs text-white/65">{unreadCount} unread</span>
        <button type="button" disabled={unreadCount === 0 || busy === "all"} onClick={() => void markAllRead()} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2.5 text-xs text-white/70 transition hover:border-[#d8ad58]/30 hover:text-[#f0cb7b] disabled:opacity-40"><CheckCheck size={15}/>{busy === "all" ? "Updating…" : "Mark all read"}</button>
      </div>
    </header>

    <section className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-white/[.08] bg-[#191b1f] p-4">
        <div className="flex items-center justify-between"><span className="text-[11px] text-white/45">Total updates</span><Inbox size={16} className="text-white/35"/></div>
        <p className="mt-3 text-2xl font-semibold tabular-nums">{notifications.length}</p>
        <p className="mt-1 text-[10px] text-white/30">Latest 100 notifications</p>
      </div>
      <div className="rounded-2xl border border-[#d8ad58]/20 bg-[#d8ad58]/[.055] p-4">
        <div className="flex items-center justify-between"><span className="text-[11px] text-white/50">Awaiting your attention</span><Bell size={16} className="text-[#d8ad58]"/></div>
        <p className="mt-3 text-2xl font-semibold tabular-nums text-[#f0cb7b]">{unreadCount}</p>
        <p className="mt-1 text-[10px] text-white/35">Unread updates</p>
      </div>
      <div className="rounded-2xl border border-rose-400/15 bg-rose-400/[.035] p-4">
        <div className="flex items-center justify-between"><span className="text-[11px] text-white/45">Critical alerts</span><CircleAlert size={16} className="text-rose-300"/></div>
        <p className="mt-3 text-2xl font-semibold tabular-nums">{criticalCount}</p>
        <p className="mt-1 text-[10px] text-white/30">Unread critical notifications</p>
      </div>
    </section>

    <PushNotificationControl/>

    {actionError && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[.06] p-3 text-xs text-rose-200">{actionError}</p>}

    <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#15171a]">
      <div className="border-b border-white/[.07] p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div><h2 className="text-sm font-semibold">Activity inbox</h2><p className="mt-1 text-[11px] text-white/35">Browse updates and jump directly to the relevant workspace area.</p></div>
          <label className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-black/15 px-3 py-2.5 lg:max-w-[280px]">
            <Search size={15} className="shrink-0 text-white/35"/>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search notifications…" className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-white/30"/>
          </label>
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" aria-label="Notification filters">
          {categories.map((item) => {
            const Icon = item.icon;
            const active = filter === item.value;
            return <button key={item.value} type="button" onClick={() => setFilter(item.value)} aria-pressed={active} className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-[11px] transition ${active ? "border-[#d8ad58]/35 bg-[#d8ad58]/10 text-[#f0cb7b]" : "border-white/[.08] text-white/45 hover:border-white/20 hover:text-white/80"}`}>
              <Icon size={13}/>{item.label}{item.value === "unread" && unreadCount > 0 ? <span className="rounded-full bg-[#d8ad58]/15 px-1.5 py-0.5 text-[9px] text-[#f0cb7b]">{unreadCount}</span> : null}
            </button>;
          })}
        </div>
      </div>

      {visible.length === 0 ? <div className="px-6 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[.08] bg-white/[.025] text-white/30"><Bell size={23}/></div>
        <p className="mt-4 text-sm font-semibold">{search ? "No matching notifications" : filter === "unread" ? "You're all caught up" : "Nothing to show yet"}</p>
        <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-white/40">{search ? "Try another keyword or clear your search." : "New operational updates will appear here as activity happens in your business."}</p>
        {(search || filter !== "all") && <button type="button" onClick={() => { setSearch(""); setFilter("all"); }} className="mt-4 text-xs font-medium text-[#d8ad58] hover:text-[#f0cb7b]">Clear filters</button>}
      </div> : <div className="p-4 sm:p-5">
        {grouped.map((group) => <div key={group.label} className="mb-6 last:mb-0">
          <div className="mb-3 flex items-center gap-3"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-white/35">{group.label}</p><div className="h-px flex-1 bg-white/[.06]"/></div>
          <div className="space-y-2">
            {group.items.map((item) => {
              const unread = !item.read_at;
              const severityClass = item.severity === "critical" ? "border-rose-400/20 bg-rose-400/[.07] text-rose-200"
                : item.severity === "warning" ? "border-amber-300/20 bg-amber-300/[.07] text-amber-100"
                : item.severity === "success" ? "border-emerald-300/15 bg-emerald-300/[.06] text-emerald-200"
                : "border-sky-300/15 bg-sky-300/[.05] text-sky-200";
              return <article key={item.id} className={`group relative flex gap-3 rounded-xl border p-3.5 transition sm:gap-4 sm:p-4 ${unread ? "border-[#d8ad58]/15 bg-[#d8ad58]/[.035]" : "border-white/[.055] bg-white/[.012] opacity-75 hover:opacity-100"}`}>
                {unread && <span className="absolute bottom-3 left-0 top-3 w-[2px] rounded-r bg-[#d8ad58]" aria-hidden="true"/>}
                <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.severity === "critical" ? "bg-rose-400/10 text-rose-200" : item.severity === "warning" ? "bg-amber-300/10 text-amber-100" : item.severity === "success" ? "bg-emerald-300/10 text-emerald-200" : "bg-[#d8ad58]/10 text-[#d8ad58]"}`}><CategoryIcon category={item.category}/></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className={`text-sm ${unread ? "font-semibold text-white" : "font-medium text-white/75"}`}>{item.title}</h3>
                    {unread && <span className="h-1.5 w-1.5 rounded-full bg-[#d8ad58]" aria-label="Unread"/>}
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] capitalize ${severityClass}`}><SeverityIcon severity={item.severity}/>{item.severity}</span>
                    <span className="rounded-full bg-white/[.05] px-2 py-0.5 text-[9px] capitalize text-white/40">{item.category}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-white/55">{item.message}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] text-white/30"><Clock3 size={11}/>{dateLabel(item.created_at)}</span>
                    {item.action_url?.startsWith("/workspace/") && <Link href={item.action_url} className="inline-flex items-center gap-1 text-[11px] font-medium text-[#d8ad58] hover:text-[#f0cb7b]">View details <ArrowUpRight size={12}/></Link>}
                    {unread && <button type="button" disabled={busy === item.id} onClick={() => void markRead(item.id)} className="text-[10px] text-white/40 transition hover:text-white disabled:opacity-40">{busy === item.id ? "Saving…" : "Mark as read"}</button>}
                  </div>
                </div>
              </article>;
            })}
          </div>
        </div>)}
      </div>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[.06] px-4 py-3 text-[10px] text-white/30 sm:px-5">
        <span>Updates are scoped to your role and branch access.</span>
        <button type="button" onClick={() => router.refresh()} className="inline-flex items-center gap-1.5 text-white/45 hover:text-white/80"><RefreshCw size={11}/>Refresh inbox</button>
      </div>
    </section>
  </main>;
}
