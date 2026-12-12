import { createClient } from "@/lib/supabase/server";
import AuditExplorer from "./audit-explorer";
type AuditEvent = { id:string; actor_email:string|null; action_key:string; entity_type:string; entity_id:string|null; summary:string; before_state:Record<string,unknown>|null; after_state:Record<string,unknown>|null; created_at:string };
export default async function FounderActivity(){
 const db=await createClient();
 const {data, error}=await db.rpc("platform_founder_audit_events",{p_limit:100,p_search:null});
 return <div className="space-y-6"><header><p className="text-xs text-white/35">Governance and accountability</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Audit & activity</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Review privileged platform changes, who performed them and the recorded before-and-after state.</p></header>
 {error?<div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/[.05] p-4 text-sm text-amber-200">The audit ledger is not available yet. Apply the founder governance migration in this pull request to the review database before testing this view.</div>:<AuditExplorer events={(data??[]) as AuditEvent[]}/>}
 <p className="text-[10px] text-white/25">The ledger is append-only from the application. Access is restricted to the platform owner; no audit records are editable from this console.</p></div>;
}
