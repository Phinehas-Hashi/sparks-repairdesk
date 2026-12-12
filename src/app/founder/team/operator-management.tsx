"use client";

import { useState } from "react";
import { ShieldCheck, UserPlus, UserRoundCog, UserX, Copy, Info } from "lucide-react";
import { revokePlatformOperator, setPlatformOperator } from "@/app/founder/actions";

type Operator = { firebase_uid: string; email: string | null; operator_role: string; appointed_at: string };
const date = (value: string) => new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(new Date(value));

export default function OperatorManagement({ operators }: { operators: Operator[] }) {
  const [role, setRole] = useState("support");
  const [copied, setCopied] = useState("");
  const [drawer, setDrawer] = useState<Operator | null>(null);
  const owners = operators.filter((operator) => operator.operator_role === "owner");
  const admins = operators.filter((operator) => operator.operator_role !== "owner");

  async function copyUid(uid: string) {
    try { await navigator.clipboard.writeText(uid); setCopied(uid); window.setTimeout(() => setCopied(""), 1600); } catch { setCopied(""); }
  }

  return <div className="space-y-6">
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-4"><p className="text-[11px] text-white/40">Platform owners</p><p className="mt-2 text-2xl font-semibold">{owners.length}</p><p className="mt-1 text-[10px] text-white/30">Protected from this admin workflow</p></div>
      <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-4"><p className="text-[11px] text-white/40">Platform administrators</p><p className="mt-2 text-2xl font-semibold">{admins.length}</p><p className="mt-1 text-[10px] text-white/30">Support and billing roles</p></div>
      <div className="rounded-2xl border border-[#d8ad58]/15 bg-[#d8ad58]/[.04] p-4"><p className="text-[11px] text-[#d8ad58]/70">Access control</p><p className="mt-2 text-sm font-semibold text-[#f0cb7b]">Owner-authorized</p><p className="mt-1 text-[10px] text-white/35">Every change is audited</p></div>
    </div>

    <section className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5 sm:p-6">
      <div className="flex items-start gap-3"><span className="rounded-xl border border-[#d8ad58]/15 bg-[#d8ad58]/[.07] p-2.5 text-[#d8ad58]"><UserPlus size={18}/></span><div><h2 className="text-sm font-semibold">Appoint a platform administrator</h2><p className="mt-1 text-xs leading-5 text-white/40">The person must have signed into RepairDesk at least once. Use their Firebase UID, not their email address.</p></div></div>
      <form action={setPlatformOperator} className="mt-5 grid gap-3 sm:grid-cols-[1fr_180px_auto]">
        <label className="min-w-0"><span className="mb-2 block text-[10px] text-white/45">Firebase UID</span><input name="firebase_uid" required minLength={1} maxLength={128} placeholder="Paste the registered account UID" className="w-full rounded-xl border border-white/10 bg-[#0e1014] px-3 py-3 text-xs text-white outline-none placeholder:text-white/25 focus:border-[#d8ad58]/45"/></label>
        <label><span className="mb-2 block text-[10px] text-white/45">Administrator role</span><select name="operator_role" value={role} onChange={(event) => setRole(event.target.value)} className="w-full rounded-xl border border-white/10 bg-[#0e1014] px-3 py-3 text-xs text-white outline-none focus:border-[#d8ad58]/45"><option value="support">Support admin</option><option value="billing">Billing admin</option></select></label>
        <button type="submit" className="self-end rounded-xl bg-[#d8ad58] px-5 py-3 text-xs font-semibold text-[#17130b] transition hover:bg-[#e8c77e]"><span className="inline-flex items-center gap-2"><UserPlus size={15}/> Grant access</span></button>
      </form>
      <div className="mt-4 flex gap-2 rounded-xl border border-amber-400/15 bg-amber-400/[.035] p-3 text-[10px] leading-5 text-amber-100/70"><Info size={14} className="mt-0.5 shrink-0"/> Only appoint people who are trusted platform staff. Support and billing permissions are distinct from shop-level staff roles. This workflow cannot create or promote another owner.</div>
    </section>

    <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#15181d]">
      <div className="flex items-center justify-between border-b border-white/[.07] px-5 py-4"><div><h2 className="text-sm font-semibold">Privileged access roster</h2><p className="mt-1 text-[11px] text-white/35">Registered platform operators</p></div><span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-white/45">{operators.length} accounts</span></div>
      <div className="divide-y divide-white/[.06]">
        {operators.map((operator) => <div key={operator.firebase_uid} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d8ad58]/15 bg-[#d8ad58]/[.06] text-[#d8ad58]"><UserRoundCog size={18}/></span><div className="min-w-0"><p className="truncate text-sm font-medium text-white/85">{operator.email || "Email not verified / unavailable"}</p><div className="mt-1 flex min-w-0 items-center gap-2"><span className="truncate font-mono text-[9px] text-white/30">{operator.firebase_uid}</span><button type="button" onClick={() => copyUid(operator.firebase_uid)} aria-label="Copy Firebase UID" className="shrink-0 text-white/30 hover:text-[#e8c77e]"><Copy size={12}/></button>{copied === operator.firebase_uid && <span className="text-[9px] text-emerald-300">Copied</span>}</div></div></div>
          <div className="flex items-center justify-between gap-3 sm:justify-end"><div className="text-right"><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] capitalize ${operator.operator_role === "owner" ? "border-[#d8ad58]/25 bg-[#d8ad58]/10 text-[#e8c77e]" : "border-white/10 bg-white/[.035] text-white/65"}`}>{operator.operator_role === "owner" ? "Platform owner" : operator.operator_role === "support" ? "Support admin" : "Billing admin"}</span><p className="mt-1 text-[9px] text-white/30">Added {date(operator.appointed_at)}</p></div>{operator.operator_role !== "owner" && <button type="button" onClick={() => setDrawer(operator)} aria-label="Review administrator access" className="rounded-xl border border-red-400/15 p-2.5 text-red-300/70 hover:bg-red-400/[.07] hover:text-red-200"><UserX size={15}/></button>}</div>
        </div>)}
        {!operators.length && <div className="px-5 py-12 text-center"><ShieldCheck size={24} className="mx-auto text-white/20"/><p className="mt-3 text-sm text-white/50">No platform operators found.</p></div>}
      </div>
    </section>

    {drawer && <div className="fixed inset-0 z-[80]" role="presentation"><button type="button" aria-label="Close access review" onClick={() => setDrawer(null)} className="absolute inset-0 bg-black/70 backdrop-blur-sm"/><aside role="dialog" aria-modal="true" aria-labelledby="revoke-title" className="absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col border-l border-white/10 bg-[#121418] shadow-2xl shadow-black/60">
      <div className="border-b border-white/[.08] px-5 py-4"><p className="text-[10px] uppercase tracking-[.18em] text-red-300">Access review</p><h2 id="revoke-title" className="mt-1 text-base font-semibold">Revoke administrator access?</h2></div>
      <div className="min-h-0 flex-1 p-5"><p className="text-sm text-white/70">{drawer.email || "This account"} will lose its platform-level {drawer.operator_role} role. Its RepairDesk shop membership and business data will not be changed.</p><div className="mt-5 rounded-xl border border-white/[.08] bg-white/[.025] p-4"><p className="text-[10px] text-white/35">Firebase UID</p><p className="mt-2 break-all font-mono text-xs text-white/70">{drawer.firebase_uid}</p><p className="mt-4 text-[10px] text-white/35">Current role</p><p className="mt-1 text-xs capitalize text-white/70">{drawer.operator_role} administrator</p></div><div className="mt-5 rounded-xl border border-red-400/15 bg-red-400/[.04] p-4 text-[11px] leading-5 text-red-100/65">This action is recorded in the platform audit ledger and cannot be undone from this screen.</div></div>
      <div className="flex gap-2 border-t border-white/[.08] p-4"><form action={revokePlatformOperator} onSubmit={() => setDrawer(null)} className="flex-1"><input type="hidden" name="firebase_uid" value={drawer.firebase_uid}/><button type="submit" className="w-full rounded-xl bg-red-500/90 py-3 text-xs font-semibold text-white hover:bg-red-500">Confirm revocation</button></form><button type="button" onClick={() => setDrawer(null)} className="rounded-xl border border-white/10 px-5 py-3 text-xs text-white/65">Cancel</button></div>
    </aside></div>}
  </div>;
}
