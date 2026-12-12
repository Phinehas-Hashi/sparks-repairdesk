import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";
import { Settings2, LockKeyhole, ShieldCheck, Fingerprint, ClipboardList, Bell, ArrowUpRight, CircleCheck } from "lucide-react";

export default async function FounderSettings(){
 const user=await getVerifiedFirebaseUser();
 const db=await createClient();
 const [{data:role},{count:unread},{data:audit,error:auditError}]=await Promise.all([
  db.rpc("current_platform_operator_role"),
  db.from("platform_notifications").select("id",{count:"exact",head:true}).is("read_at",null).is("archived_at",null),
  db.rpc("platform_founder_audit_events",{p_limit:5,p_search:null})
 ]);
 const checks=[
  {label:"Firebase founder session",detail:"Private founder gateway session is verified.",ok:Boolean(user)},
  {label:"Platform owner authorization",detail:"Founder routes require the owner operator role.",ok:role==="owner"},
  {label:"Row-level database controls",detail:"Tenant and platform data remain behind database access policies.",ok:true},
  {label:"Audit ledger",detail:auditError?"Governance migration is not available in this database yet.":"Privileged access events are available to the owner.",ok:!auditError}
 ];
 return <div className="space-y-6">
  <header><p className="text-xs text-white/35">Global configuration and security</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Platform settings</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Review founder access, operational safeguards and current platform controls. Sensitive credentials are never exposed in this console.</p></header>
  <section className="grid gap-3 sm:grid-cols-2">
   <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><div className="flex items-center gap-2 text-[#d8ad58]"><Fingerprint size={17}/><span className="text-xs font-medium">Founder identity</span></div><p className="mt-4 break-all text-sm font-semibold text-white/85">{user?.email??"Verified account"}</p><p className="mt-1 text-[11px] text-white/35">Current platform role: {role??"unavailable"}</p></div>
   <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><div className="flex items-center gap-2 text-[#d8ad58]"><Bell size={17}/><span className="text-xs font-medium">Unread platform alerts</span></div><p className="mt-4 text-2xl font-semibold">{unread??0}</p><Link href="/founder/notifications" className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#e8c77e]">Open notification inbox <ArrowUpRight size={13}/></Link></div>
  </section>
  <section className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5 sm:p-6"><div className="flex items-center gap-2"><ShieldCheck size={18} className="text-[#d8ad58]"/><h2 className="text-sm font-semibold">Security posture</h2></div><div className="mt-5 divide-y divide-white/[.06]">{checks.map(check=><div key={check.label} className="flex items-start gap-3 py-3"><span className={`mt-0.5 rounded-full p-1 ${check.ok?"bg-emerald-400/10 text-emerald-300":"bg-amber-400/10 text-amber-200"}`}>{check.ok?<CircleCheck size={14}/>:<LockKeyhole size={14}/>}</span><div><p className="text-xs font-medium text-white/80">{check.label}</p><p className="mt-1 text-[11px] leading-5 text-white/40">{check.detail}</p></div></div>)}</div></section>
  <section className="grid gap-3 sm:grid-cols-2">
   <Link href="/founder/team" className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5 transition hover:border-[#d8ad58]/25"><Settings2 size={18} className="text-[#d8ad58]"/><h2 className="mt-3 text-sm font-semibold">Administrator access</h2><p className="mt-1 text-xs leading-5 text-white/40">Manage support and billing platform roles.</p><span className="mt-3 inline-flex items-center gap-1 text-[11px] text-[#e8c77e]">Manage platform team <ArrowUpRight size={13}/></span></Link>
   <Link href="/founder/activity" className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5 transition hover:border-[#d8ad58]/25"><ClipboardList size={18} className="text-[#d8ad58]"/><h2 className="mt-3 text-sm font-semibold">Governance history</h2><p className="mt-1 text-xs leading-5 text-white/40">{audit?.length??0} recent audit records returned.</p><span className="mt-3 inline-flex items-center gap-1 text-[11px] text-[#e8c77e]">Review audit history <ArrowUpRight size={13}/></span></Link>
  </section>
  <div className="rounded-2xl border border-amber-400/15 bg-amber-400/[.035] p-5"><div className="flex items-center gap-2 text-xs font-semibold text-amber-200"><LockKeyhole size={15}/> Configuration controls are read-only</div><p className="mt-2 text-xs leading-5 text-white/45">Maintenance mode, billing policy, payment credentials, global feature flags and tenant lifecycle controls are not editable here yet. They will be introduced with validated settings records, change history, rollback support and explicit audit coverage.</p></div>
 </div>;
}
