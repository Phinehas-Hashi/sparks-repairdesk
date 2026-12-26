import { createClient } from "@/lib/supabase/server";
import { escalateSupportCase, changeBusinessAccountStatus } from "./actions";
import { AlertTriangle, Building2, LifeBuoy } from "lucide-react";

type CaseRow={case_id:string;subject:string;description?:string;tenant_name?:string;priority:string;status:string;category?:string;escalation_level?:number;created_at:string};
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
  <header><p className="text-xs text-white/35">Milestone 07  -  Operational administration</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Operations centre</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Founder oversight for escalated customer suppo¶»§q«^