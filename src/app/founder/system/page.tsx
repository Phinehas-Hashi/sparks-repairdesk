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
  {key:"maintenance_mode",label:"Maintenance mode",type:"boolean",initial:value("maintenance_mode","false"),description:"Controls the platform maintenance flag. Does not expose or modify credentials."},
  {key:"support_escalation_hours",label:"Support escalation ¶»§q«^