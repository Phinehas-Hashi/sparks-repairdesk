"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock3, ShieldCheck } from "lucide-react";

type TrackingResult = {
  ticketNumber: string;
  status: "received" | "in_progress" | "ready_for_collection" | "completed" | "closed";
  lastUpdatedAt: string;
};

const statusLabels: Record<TrackingResult["status"], string> = {
  received: "Received by the shop",
  in_progress: "Repair in progress",
  ready_for_collection: "Ready for collection",
  completed: "Repair collected and process completed",
  closed: "Repair closed. Contact the shop for details.",
};

export default function RepairTrackingLookup() {
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<TrackingResult | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function lookup() {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const token = params.get("token") ?? "";

      // Remove the bearer token from the visible address bar immediately.
      window.history.replaceState(null, "", window.location.pathname + window.location.search);

      if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
        if (active) {
          setMessage("Open the private tracking link sent to you by the shop. If you need an update, contact the shop using your intake receipt.");
          setLoading(false);
        }
        return;
      }

      try {
        const response = await fetch("/api/repair-tracking", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
          cache: "no-store",
          credentials: "omit",
          referrerPolicy: "no-referrer",
        });
        const payload = await response.json() as TrackingResult & { error?: string };

        if (!active) return;
        if (!response.ok) {
          setMessage(payload.error ?? "This tracking link is invalid or no longer available.");
          return;
        }
        setResult(payload);
      } catch {
        if (active) setMessage("Tracking is temporarily unavailable. Please contact the shop.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void lookup();
    return () => { active = false; };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101113] px-4 py-12 text-[#f5f3ee]">
      <div className="w-full max-w-lg">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-xs text-white/45 hover:text-white">
          <ArrowLeft size={14} /> Spark RepairDesk
        </Link>
        <section className="rounded-2xl border border-white/10 bg-[#191b1f] p-6 sm:p-8">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-[#d8ad58]/30 bg-[#d8ad58]/10 text-[#d8ad58]">
            <ShieldCheck size={22} />
          </div>
          <p className="text-[10px] uppercase tracking-[.2em] text-[#d8ad58]">Private customer tracking</p>
          <h1 className="mt-2 text-2xl font-semibold">Repair status</h1>
          {loading ? (
            <p role="status" className="mt-4 text-sm text-white/55">Checking your private tracking link…</p>
          ) : result ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-white/10 bg-black/20 p-4">
                <p className="text-[10px] uppercase tracking-wider text-white/35">Repair reference</p>
                <p className="mt-1 text-lg font-semibold">{result.ticketNumber}</p>
                <div className="mt-4 flex items-center gap-2 text-sm text-[#e8c77f]">
                  <CheckCircle2 size={16} />
                  <span>{statusLabels[result.status]}</span>
                </div>
                <div className="mt-4 flex items-center gap-2 text-[11px] text-white/45">
                  <Clock3 size={13} />
                  <span>Last updated {new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(result.lastUpdatedAt))}</span>
                </div>
              </div>
              <p className="text-xs leading-5 text-white/45">
                This page shows a limited status summary only. For collection arrangements, questions or further details, contact the shop using your intake receipt.
              </p>
            </div>
          ) : (
            <p role="status" className="mt-4 rounded-lg border border-white/10 bg-black/20 p-4 text-sm leading-6 text-white/60">
              {message || "This tracking link is invalid or no longer available."}
            </p>
          )}
          <div className="mt-6 border-t border-white/[.07] pt-4">
            <p className="text-[11px] leading-5 text-white/35">
              Your link is private and expires after 30 days. If the shop issues a replacement link, the previous link stops working.
            </p>
          </div>
        </section>
        <p className="mt-5 text-center text-[10px] text-white/25">Spark RepairDesk · Spark Stack International Tech Firm</p>
      </div>
    </main>
  );
}
