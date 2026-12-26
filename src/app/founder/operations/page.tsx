import { createClient } from "@/lib/supabase/server";
import { escalateSupportCase, changeBusinessAccountStatus } from "./actions";
import { AlertTriangle, Building2, LifeBuoy } from "lucide-react";

type CaseRow={case_id:string;subject:string;description?:string;tenant_name?:string;priority:string;status:string;category?:string;escalation_level?:number;escalation_reason?:string;escalated_at?:string;assigned_to_email?:string;created_at:string};
type BusinessRow={id:string;name:string;status:string;plan_code?:string};
const card="rounded-2xl border border-white/[.08] bg-[#15181d] p-5";
const input="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none focus:border-[#d8ad58]/60";
const button="rounded-xl bg-[#d8ad58] px-4 py-2 text-xs font-semibold text-black";
export default async function FounderOperations(){
 const db=await createClient();
 const [{data:cases,error:caseError},{data:businesses,error:businessError}]=await Promise.all([
  db.rpc("platform_founder_support_queue",{p_limit:30}),
  db.rpc("platform_founder_businesses",{p_limit:30,p_search:null})
 ]);
 const queue=(Array.isArray(cases)?cases:[]) as CaseRow[];
 const accounts=(Array.isArray(businesses)?businesses:[]) as BusinessRow[];
 return <div className="space-y-7">
  <header><p className="text-xs text-white/35">Milestone 07  -  Operational administration</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Operations centre</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Founder oversight for escalated customer support and business account exceptions. Every privileged change is recorded in the platform audit ledger.</p></header>
  <section className="grid gap-3 sm:grid-cols-3">
   <div className={card}><LifeBuoy className="text-[#d8ad58]" size={18}/><p className="mt-3 text-xs text-white/40">Cases in queue</p><p className="mt-1 text-2xl font-semibold">{queue.length}</p></div>
   <div className={card}><AlertTriangle className="text-amber-300" size={18}/><p className="mt-3 text-xs text-white/40">Escalated cases</p><p className="mt-1 text-2xl font-semibold">{queue.filter(x=>(x.escalation_level??0)>0).length}</p></div>
   <div className={card}><Building2 className="text-[#d8ad58]" size={18}/><p className="mt-3 text-xs text-white/40">Businesses returned</p><p className="mt-1 text-2xl font-semibold">{accounts.length}</p></div>
  </section>
  <section className="space-y-3"><div><h2 className="text-lg font-semibold">Support escalation</h2><p className="text-xs text-white/40">Level 1: team lead  -  Level 2: senior operations  -  Level 3: founder / urgent incident.</p></div>
   {caseError?<p className="text-sm text-rose-300">Support queue could not be loaded: {caseError.message}</p>:queue.length===0?<div className={card}><p className="text-sm text-white/50">No open support cases in the queue.</p></div>:queue.map(c=><article key={c.case_id} className={card}>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium">{c.subject}</p><p className="mt-1 text-xs text-white/40">{c.tenant_name??"Business account"}  -  {c.category??"General"}  -  {c.status}  -  Assigned: {c.assigned_to_email??"Unassigned"}</p></div><div className="text-right text-xs text-white/45"><p>{c.priority} priority</p><p>Level {c.escalation_level??0}</p></div></div>
    <form action={escalateSupportCase} className="mt-4 grid gap-2 sm:grid-cols-[120px_1fr_auto]"><input type="hidden" name="case_id" value={c.case_id}/><select name="level" className={input} defaultValue={String(Math.max(1,(c.escalation_level??0)+1))}><option value="1">Level 1</option><option value="2">Level 2</option><option value="3">Level 3</option></select><input name="reason" minLength={8} required placeholder="Reason for escalation" className={input}/><button className={button}>Escalate</button></form>
   </article>)}
  </section>
  <section className="space-y-3"><div><h2 className="text-lg font-semibold">Business account controls</h2><p className="text-xs text-white/40">Restrict, suspend or restore access with a mandatory reason. These changes are audited.</p></div>
   {businessError?<p className="text-sm text-rose-300">Business directory could not be loaded: {businessError.message}</p>:accounts.map(b=><article key={b.id} className={card}><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">{b.name}</p><p className="text-xs text-white/40">{b.plan_code??"Plan"}  -  {b.status}</p></div><form action={changeBusinessAccountStatus} className="grid flex-1 gap-2 sm:max-w-2xl sm:grid-cols-[150px_1fr_auto]"><input type="hidden" name="tenant_id" value={b.id}/><select name="status" defaultValue={(["active","restricted","suspended","cancelled"].includes(b.status)?b.status:"active")} className={input}><option value="active">Active</option><option value="restricted">Restricted</option><option value="suspended">Suspended</option><option value="cancelled">Cancelled</option></select><input name="reason" minLength={8} required placeholder="Reason (required for audit)" className={input}/><button className={button}>Apply</button></form></div></article>)}
  </section>
 </div>;
}
