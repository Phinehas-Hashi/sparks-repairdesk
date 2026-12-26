import { createClient } from "@/lib/supabase/server";
import { savePlatformConfiguration } from "../operations/actions";
import { Activity, Database, ShieldCheck, SlidersHorizontal } from "lucide-react";
type Config={key:string;value:unknown;description:string;updated_at:string};
const card="rounded-2xl border border-white/[.08] bg-[#15181d] p-5";
const input="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none focus:border-[#d8ad58]/60";
const button="rounded-xl bg-[#d8ad58] px-4 py-2 text-xs font-semibold text-black";
export default async function FounderSystem(){
 const db=await createClient();
 const [{data:snapshot,error},{data:configurations},{data:history}]=await Promise.all([
  db.rpc("platform_founder_system_snapshot"),
  db.from("platform_configuration").select("key,value,description,updated_at").order("key"),
  db.from("platform_health_snapshots").select("status,created_at").order("created_at",{ascending:false}).limit(8)
 ]);
 const metrics=(snapshot??{}) as Record<string,unknown>;
 const configs=(configurations??[]) as Config[];
 const value=(key:string,fallback:string)=>String(configs.find(x=>x.key===key)?.value??fallback).replace(/^"|"$/g,"");
 const settings=[
  {key:"maintenance_mode",label:"Maintenance mode",type:"boolean",initial:value("maintenance_mode","false"),description:"Stores the maintenance-mode flag for founder operations; this setting does not independently block customer traffic."},
  {key:"support_escalation_hours",label:"Support escalation window (hours)",type:"number",initial:value("support_escalation_hours","24"),description:"Manual escalation target in hours; automatic escalation scheduling is not enabled by this setting."},
  {key:"default_trial_days",label:"Default trial length (days)",type:"number",initial:value("default_trial_days","7"),description:"Default trial policy value for future provisioning integration; existing trials are unchanged."},
  {key:"incident_banner",label:"Incident banner",type:"text",initial:value("incident_banner",""),description:"Founder-managed incident notice text. Empty means no notice."},
  {key:"support_contact_email",label:"Support contact email",type:"email",initial:value("support_contact_email",""),description:"Published support contact address."}
 ];
 return <div className="space-y-7">
  <header><p className="text-xs text-white/35">Milestone 08  -  Private founder control centre</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">System monitoring</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Operational snapshots, service exception counts and tightly controlled platform configuration. Secrets and provider credentials are never displayed here.</p></header>
  {error?<p className="text-sm text-rose-300">System snapshot unavailable: {error.message}</p>:<section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
   {([["Businesses",metrics.businesses_total],["Active businesses",metrics.businesses_active],["Open support cases",metrics.support_open],["Escalated cases",metrics.support_escalated],["Urgent cases",metrics.support_urgent],["Past-due subscriptions",metrics.subscriptions_past_due],["Restricted accounts",metrics.businesses_restricted],["Suspended accounts",metrics.businesses_suspended]] as [string,unknown][]).map(([label,n])=><div key={label} className={card}><p className="text-xs text-white/40">{label}</p><p className="mt-2 text-2xl font-semibold">{String(n??0)}</p></div>)}
  </section>}
  <section className="grid gap-3 lg:grid-cols-2"><div className={card}><div className="flex items-center gap-2 text-[#d8ad58]"><Activity size={17}/><h2 className="font-semibold text-white">Platform health snapshot</h2></div><p className="mt-3 text-sm text-white/50">Database-backed operational checks for business status, support pressure and subscription exceptions.</p><p className="mt-4 text-xs text-white/35">Latest check: {String(metrics.captured_at??"Not available")}</p></div><div className={card}><div className="flex items-center gap-2 text-[#d8ad58]"><ShieldCheck size={17}/><h2 className="font-semibold text-white">Security posture</h2></div><p className="mt-3 text-sm text-white/50">Founder access is enforced server-side and again inside privileged database functions. Configuration changes and account actions are audit logged.</p><p className="mt-4 text-xs text-white/35">Use Audit & activity for the governance event ledger.</p></div></section>
  <section className="space-y-3"><div className="flex items-center gap-2"><SlidersHorizontal className="text-[#d8ad58]" size={18}/><h2 className="text-lg font-semibold">Platform configuration</h2></div><p className="text-xs text-white/40">Every saved setting records the previous and new values, actor and timestamp.</p>
   {settings.map(s=><form key={s.key} action={savePlatformConfiguration} className={card}><input type="hidden" name="key" value={s.key}/><div className="grid gap-3 md:grid-cols-[1fr_1fr] md:items-end"><div><p className="text-sm font-medium">{s.label}</p><p className="mt-1 text-xs leading-5 text-white/40">{s.description}</p></div><div className="flex gap-2">{s.type==="boolean"?<select name="value" defaultValue={s.initial} className={input}><option value="false">Disabled</option><option value="true">Enabled</option></select>:<input name="value" type={s.type} defaultValue={s.initial} className={input}/>}<button className={button}>Save</button></div></div><input name="description" required minLength={4} placeholder="Reason for this configuration change" className={input+" mt-3"}/></form>)}
  </section>
  <section className={card}><div className="flex items-center gap-2"><Database className="text-[#d8ad58]" size={17}/><h2 className="font-semibold">Recent monitoring snapshots</h2></div><div className="mt-4 space-y-2">{(history??[]).map((h,i)=><div key={i} className="flex justify-between border-t border-white/[.06] pt-2 text-xs"><span className="capitalize text-white/65">{h.status}</span><span className="text-white/35">{new Date(h.created_at).toLocaleString("en-KE")}</span></div>)}{(!history||history.length===0)&&<p className="text-xs text-white/40">No previous snapshots are available.</p>}</div></section>
 </div>;
}
