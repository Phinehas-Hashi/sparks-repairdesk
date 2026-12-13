import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {LifeBuoy,Plus,Clock3,CheckCircle2,AlertTriangle,MessageSquareText} from "lucide-react";
import Drawer from "@/components/drawer";
import {createSupportCase,updateSupportCase,addSupportNote} from "./actions";
type SupportCase={case_id:string;tenant_id:string|null;tenant_name:string|null;subject:string;description:string;category:string;priority:string;status:string;opened_by_email:string|null;assigned_to_email:string|null;created_at:string;updated_at:string;resolved_at:string|null;note_count:number|string};
const date=(v:string)=>new Date(v).toLocaleString("en-KE",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Nairobi"});
const priorities=["low","normal","high","urgent"];
const statuses=["open","in_progress","waiting_customer","resolved","closed"];
export default async function AdminSupport(){
 const db=await createClient();
 const {data:role}=await db.rpc("current_platform_operator_role");
 if(role!=="support")redirect("/admin");
 const [{data,error},{count:unread}]=await Promise.all([
  db.rpc("platform_support_case_queue",{p_limit:200}),
  db.from("platform_notifications").select("id",{count:"exact",head:true}).eq("category","support").is("read_at",null).is("archived_at",null)
 ]);
 const rows=(data??[]) as SupportCase[];
 const active=rows.filter(x=>!["resolved","closed"].includes(x.status));
 const urgent=rows.filter(x=>x.priority==="urgent"&&!["resolved","closed"].includes(x.status));
 const resolved=rows.filter(x=>["resolved","closed"].includes(x.status));
 return <div className="space-y-6">
  <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs text-white/35">Support administrator workspace</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Support operations</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Track platform support cases, assign ownership, manage priority and status, and keep internal case notes.</p></div>
   <Drawer title="Open support case" description="Record a support issue received by the platform team. Internal notes are visible only to authorised support operators." trigger={<button type="button" className="inline-flex items-center gap-2 rounded-xl bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-[#171717]"><Plus size={15}/> New case</button>} size="lg">
    <form action={createSupportCase} className="grid gap-4">
     <label className="text-xs text-white/55">Subject<input name="subject" required minLength={3} maxLength={180} placeholder="Short issue summary" className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white"/></label>
     <label className="text-xs text-white/55">Description<textarea name="description" required minLength={5} maxLength={5000} rows={5} placeholder="Describe the reported issue and relevant steps..." className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white"/></label>
     <label className="text-xs text-white/55">Tenant ID (optional)<input name="tenant_id" placeholder="Business tenant UUID, if applicable" className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white"/></label>
     <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs text-white/55">Category<select name="category" className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white">{["general","account_access","technical","billing","data","security"].map(x=><option key={x} value={x}>{x.replaceAll("_"," ")}</option>)}</select></label><label className="text-xs text-white/55">Priority<select name="priority" className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white">{priorities.map(x=><option key={x}>{x}</option>)}</select></label></div>
     <button className="w-fit rounded-lg bg-[#d8ad58] px-5 py-3 text-xs font-semibold text-[#171717]">Create case</button>
    </form>
   </Drawer>
  </header>
  {error?<div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[.05] p-4 text-sm text-rose-200">The support queue could not be loaded. Confirm your support operator access and retry.</div>:<>
   <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><LifeBuoy size={18} className="text-[#d8ad58]"/><p className="mt-4 text-2xl font-semibold tabular-nums">{rows.length}</p><p className="mt-1 text-[11px] text-white/40">Cases in latest 200 records</p></div>
    <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><Clock3 size={18} className="text-amber-200"/><p className="mt-4 text-2xl font-semibold tabular-nums">{active.length}</p><p className="mt-1 text-[11px] text-white/40">Active cases</p></div>
    <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><AlertTriangle size={18} className="text-rose-200"/><p className="mt-4 text-2xl font-semibold tabular-nums">{urgent.length}</p><p className="mt-1 text-[11px] text-white/40">Urgent unresolved cases</p></div>
    <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><CheckCircle2 size={18} className="text-emerald-300"/><p className="mt-4 text-2xl font-semibold tabular-nums">{resolved.length}</p><p className="mt-1 text-[11px] text-white/40">Resolved or closed</p></div>
   </section>
   <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#15181d]">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.07] px-5 py-4"><div><h2 className="text-sm font-semibold">Case queue</h2><p className="mt-1 text-[11px] text-white/35">Priority and status ordered · {unread??0} unread support alerts</p></div><span className="rounded-full border border-white/10 px-3 py-1 text-[10px] text-white/45">{active.length} active</span></div>
    {rows.length===0?<div className="p-10 text-center"><LifeBuoy size={22} className="mx-auto text-white/20"/><p className="mt-3 text-sm text-white/55">No support cases have been opened.</p><p className="mt-1 text-xs text-white/30">Use New case to record a customer or platform issue.</p></div>:<div className="divide-y divide-white/[.06]">
     {rows.map(item=><article key={item.case_id} className="flex flex-col gap-4 px-5 py-5 xl:flex-row xl:items-center xl:justify-between">
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-white/85">{item.subject}</h3><span className={"rounded-full border px-2.5 py-1 text-[9px] capitalize "+(item.priority==="urgent"?"border-rose-300/20 bg-rose-300/[.06] text-rose-200":item.priority==="high"?"border-amber-300/20 text-amber-100":"border-white/10 text-white/45")}>{item.priority}</span><span className="rounded-full border border-white/10 px-2.5 py-1 text-[9px] capitalize text-white/45">{item.status.replaceAll("_"," ")}</span></div>
       <p className="mt-2 line-clamp-2 text-xs leading-5 text-white/45">{item.description}</p>
       <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-white/30"><span>{item.tenant_name??"Platform-level case"}</span><span>{item.category.replaceAll("_"," ")}</span><span>Opened {date(item.created_at)}</span><span>Assigned: {item.assigned_to_email??"Unassigned"}</span><span>{item.note_count} internal notes</span></div>
      </div>
      <Drawer title={item.subject} description="Update case ownership, priority and status. Add internal notes for the support team." trigger={<button type="button" className="w-fit rounded-lg border border-[#d8ad58]/25 px-4 py-2.5 text-xs font-medium text-[#e8c77e]">Manage case</button>} size="lg">
       <div className="space-y-5"><div className="rounded-xl border border-white/[.08] bg-black/10 p-4"><p className="text-[10px] uppercase tracking-wide text-white/35">Case details</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-white/75">{item.description}</p><p className="mt-3 text-[10px] text-white/35">Opened by {item.opened_by_email??"Unknown"} · {item.tenant_name??"Platform-level case"}</p></div>
        <form action={updateSupportCase} className="grid gap-3 sm:grid-cols-2"><input type="hidden" name="case_id" value={item.case_id}/><label className="text-xs text-white/55">Status<select name="status" defaultValue={item.status} className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white">{statuses.map(x=><option key={x} value={x}>{x.replaceAll("_"," ")}</option>)}</select></label><label className="text-xs text-white/55">Priority<select name="priority" defaultValue={item.priority} className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white">{priorities.map(x=><option key={x}>{x}</option>)}</select></label><label className="flex items-center gap-2 text-xs text-white/60 sm:col-span-2"><input type="checkbox" name="assign_to_self" className="accent-[#d8ad58]"/> Assign this case to me</label><button className="w-fit rounded-lg bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-[#171717]">Save case updates</button></form>
        <div className="border-t border-white/[.08] pt-5"><h3 className="flex items-center gap-2 text-sm font-semibold"><MessageSquareText size={16} className="text-[#d8ad58]"/> Internal notes <span className="text-[10px] font-normal text-white/35">({item.note_count})</span></h3><form action={addSupportNote} className="mt-3 grid gap-3"><input type="hidden" name="case_id" value={item.case_id}/><textarea name="note" required minLength={1} maxLength={3000} rows={3} placeholder="Add an internal update for the support team..." className="w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white"/><button className="w-fit rounded-lg border border-[#d8ad58]/25 px-4 py-2.5 text-xs font-medium text-[#e8c77e]">Add internal note</button></form><p className="mt-2 text-[10px] text-white/30">Notes are private to authorised support operators and are recorded in the case audit trail.</p></div>
       </div>
      </Drawer>
     </article>)}
    </div>}
   </section>
   <p className="text-[10px] leading-5 text-white/30">Support case access is restricted to the support operator role. Internal notes and case changes are audited. Billing records, founder controls and tenant operational records are not exposed by this workspace.</p>
  </>}
 </div>;
}
