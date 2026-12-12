"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck, CircleAlert, ExternalLink, ShieldAlert, X, Filter } from "lucide-react";
import { markAllNotificationsRead, markNotificationRead } from "@/app/founder/actions";

type Notification = {
  id: string;
  category: string;
  severity: string;
  title: string;
  message: string;
  action_url: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  read_at: string | null;
};

const tone = (severity: string) => severity === "critical" ? "bg-red-400/10 text-red-300" : severity === "warning" ? "bg-amber-400/10 text-amber-200" : severity === "success" ? "bg-emerald-400/10 text-emerald-300" : "bg-[#d8ad58]/10 text-[#d8ad58]";

export default function NotificationInbox({ notifications }: { notifications: Notification[] }) {
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<Notification | null>(null);
  const [pending, startTransition] = useTransition();
  const unread = notifications.filter((item) => !item.read_at).length;
  const filtered = useMemo(() => notifications.filter((item) => filter === "all" || (filter === "unread" ? !item.read_at : item.category === filter)), [notifications, filter]);
  const categories = [...new Set(notifications.map((item) => item.category))].sort();

  const markRead = (item: Notification) => {
    startTransition(async () => {
      await markNotificationRead(item.id);
      setSelected((current) => current?.id === item.id ? { ...current, read_at: new Date().toISOString() } : current);
    });
  };

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs text-white/40"><Bell size={14}/>{unread} unread · {notifications.length} total</div>
        {unread > 0 && <button type="button" disabled={pending} onClick={() => startTransition(() => markAllNotificationsRead())} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-xs text-white/70 transition hover:border-[#d8ad58]/35 hover:text-[#e8c77e] disabled:opacity-40"><CheckCheck size={15}/> Mark all as read</button>}
      </div>
      <div className="flex items-center gap-2 overflow-x-auto pb-1"><Filter size={14} className="shrink-0 text-white/30"/>{["all","unread",...categories].map((value) => <button type="button" key={value} onClick={() => setFilter(value)} className={`shrink-0 rounded-full border px-3 py-1.5 text-[10px] capitalize transition ${filter === value ? "border-[#d8ad58]/35 bg-[#d8ad58]/10 text-[#e8c77e]" : "border-white/10 text-white/40 hover:text-white/70"}`}>{value === "all" ? "All alerts" : value}</button>)}</div>
      <div className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#15181d]">
        {filtered.map((item) => <button type="button" key={item.id} onClick={() => { setSelected(item); if (!item.read_at) markRead(item); }} className={`flex w-full gap-3 border-b border-white/[.06] p-4 text-left transition hover:bg-white/[.035] sm:gap-4 sm:p-5 ${item.read_at ? "opacity-65" : "bg-white/[.015]"}`}>
          <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone(item.severity)}`}>{item.severity === "critical" ? <ShieldAlert size={17}/> : <CircleAlert size={17}/>}</span>
          <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-white/85">{item.title}</span><span className="rounded-full border border-white/10 px-2 py-0.5 text-[9px] uppercase tracking-wide text-white/40">{item.category}</span>{!item.read_at && <span className="h-1.5 w-1.5 rounded-full bg-[#d8ad58]"/>}</span><span className="mt-1.5 block line-clamp-2 text-xs leading-5 text-white/50">{item.message}</span><span className="mt-2 block text-[10px] text-white/30">{new Date(item.created_at).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short"})}</span></span>
          <span className="self-center text-[10px] text-[#e8c77e]">Details</span>
        </button>)}
        {!filtered.length && <div className="px-6 py-16 text-center"><Bell size={25} className="mx-auto text-white/20"/><p className="mt-3 text-sm text-white/55">No notifications in this view</p><p className="mt-1 text-xs text-white/30">Try another filter. New platform events appear here automatically.</p></div>}
      </div>
      {selected && <div className="fixed inset-0 z-[80]" role="presentation">
        <button type="button" aria-label="Close notification details" onClick={() => setSelected(null)} className="absolute inset-0 bg-black/70 backdrop-blur-sm"/>
        <aside role="dialog" aria-modal="true" aria-labelledby="notification-drawer-title" className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col border-l border-white/10 bg-[#121418] shadow-2xl shadow-black/60">
          <div className="flex items-center justify-between border-b border-white/[.08] px-5 py-4"><div><p className="text-[10px] uppercase tracking-[.18em] text-[#d8ad58]">Platform alert</p><h2 id="notification-drawer-title" className="mt-1 text-base font-semibold">Notification details</h2></div><button type="button" onClick={() => setSelected(null)} aria-label="Close drawer" className="rounded-xl border border-white/10 p-2 text-white/55 hover:bg-white/5"><X size={18}/></button></div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5"><div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone(selected.severity)}`}>{selected.severity === "critical" ? <ShieldAlert size={20}/> : <CircleAlert size={20}/>}</div><div className="mt-5 flex flex-wrap gap-2"><span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase text-white/45">{selected.category}</span><span className={`rounded-full px-2.5 py-1 text-[10px] capitalize ${tone(selected.severity)}`}>{selected.severity}</span><span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-white/45">{selected.read_at ? "Read" : "Unread"}</span></div><h3 className="mt-5 text-lg font-semibold leading-7">{selected.title}</h3><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-white/55">{selected.message}</p><p className="mt-5 text-[10px] text-white/30">{new Date(selected.created_at).toLocaleString("en-KE",{dateStyle:"full",timeStyle:"short"})}</p>{selected.action_url && selected.action_url.startsWith("/founder/") && <Link href={selected.action_url} onClick={() => setSelected(null)} className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[#d8ad58]/25 bg-[#d8ad58]/[.07] px-4 py-3 text-xs font-medium text-[#e8c77e]">Open related area <ExternalLink size={14}/></Link>}</div>
          <div className="flex gap-2 border-t border-white/[.08] p-4">{!selected.read_at && <button type="button" disabled={pending} onClick={() => markRead(selected)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#d8ad58] py-3 text-xs font-semibold text-[#17130b] disabled:opacity-40"><Check size={15}/> Mark as read</button>}<button type="button" onClick={() => setSelected(null)} className="flex-1 rounded-xl border border-white/10 py-3 text-xs text-white/65 hover:bg-white/[.04]">Close</button></div>
        </aside>
      </div>}
    </>
  );
}
