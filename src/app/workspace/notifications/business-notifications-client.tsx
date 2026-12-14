"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Clock3, Package, Wrench, CreditCard, ShoppingCart, LifeBuoy } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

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
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "repairs", label: "Repairs" },
  { value: "sales", label: "Sales" },
  { value: "inventory", label: "Inventory" },
  { value: "billing", label: "Billing" },
  { value: "support", label: "Support" },
  { value: "team", label: "Team" },
  { value: "system", label: "System" },
];

function CategoryIcon({ category }: { category: string }) {
  const Icon = category === "repairs" ? Wrench : category === "sales" ? ShoppingCart :
    category === "inventory" ? Package : category === "billing" ? CreditCard : category === "support" ? LifeBuoy : Bell;
  return <Icon size={17}/>;
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function BusinessNotificationsClient({ notifications, tenantId }: {
  notifications: Notification[];
  tenantId: string;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const unreadCount = notifications.filter((item) => !item.read_at).length;
  const visible = useMemo(() => notifications.filter((item) =>
    filter === "all" ? true : filter === "unread" ? !item.read_at : item.category === filter
  ), [notifications, filter]);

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

  return <main className="mx-auto max-w-[1100px] space-y-6 p-4 text-[#f5f3ee] sm:p-7">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="text-[10px] uppercase tracking-[.2em] text-[#d8ad58]">Workspace centre</p><h1 className="mt-2 text-2xl font-semibold">Notifications</h1><p className="mt-2 text-sm text-white/45">Operational updates for your business and accessible branches.</p></div>
      <div className="flex items-center gap-3"><span className="text-xs text-white/45">{unreadCount} unread</span><button type="button" disabled={unreadCount === 0 || busy === "all"} onClick={() => void markAllRead()} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2.5 text-xs text-white/70 hover:border-[#d8ad58]/30 hover:text-[#f0cb7b] disabled:opacity-40"><CheckCheck size={15}/>Mark all read</button></div>
    </header>
    {actionError && <p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/[.06] p-3 text-xs text-rose-200">{actionError}</p>}
    <div className="flex flex-wrap gap-2" aria-label="Notification filters">
      {categories.map((item) => <button key={item.value} type="button" onClick={() => setFilter(item.value)} className={`rounded-full border px-3 py-2 text-[11px] transition ${filter === item.value ? "border-[#d8ad58]/35 bg-[#d8ad58]/10 text-[#f0cb7b]" : "border-white/10 text-white/50 hover:text-white"}`}>{item.label}{item.value === "unread" ? ` (${unreadCount})` : ""}</button>)}
    </div>
    <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]">
      {visible.length === 0 ? <div className="px-6 py-16 text-center"><Bell className="mx-auto text-white/25" size={28}/><p className="mt-4 text-sm font-medium">{filter === "unread" ? "You're all caught up" : "No notifications here"}</p><p className="mt-2 text-xs text-white/40">New operational updates will appear here when activity is recorded.</p></div> :
        <div className="divide-y divide-white/[.06]">{visible.map((item) => <article key={item.id} className={`flex gap-3 p-4 sm:p-5 ${item.read_at ? "opacity-65" : "bg-[#d8ad58]/[.025]"}`}>
          <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.severity === "critical" || item.severity === "warning" ? "bg-amber-400/10 text-amber-200" : "bg-[#d8ad58]/10 text-[#d8ad58]"}`}><CategoryIcon category={item.category}/></div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-medium">{item.title}</h2>{!item.read_at && <span className="h-1.5 w-1.5 rounded-full bg-[#d8ad58]" aria-label="Unread"/>}<span className="rounded-full bg-white/[.05] px-2 py-0.5 text-[9px] capitalize text-white/45">{item.category}</span></div>
            <p className="mt-1.5 text-xs leading-5 text-white/55">{item.message}</p>
            <p className="mt-2 flex items-center gap-1.5 text-[10px] text-white/30"><Clock3 size={11}/>{dateLabel(item.created_at)}</p>
            <div className="mt-3 flex flex-wrap gap-3">{item.action_url && <Link href={item.action_url} className="text-[11px] font-medium text-[#d8ad58] hover:text-[#f0cb7b]">Open related page</Link>}{!item.read_at && <button type="button" disabled={busy === item.id} onClick={() => void markRead(item.id)} className="text-[11px] text-white/45 hover:text-white disabled:opacity-40">Mark as read</button>}</div>
          </div>
        </article>)}</div>}
    </section>
  </main>;
}
