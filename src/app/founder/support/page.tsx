import { createClient } from "@/lib/supabase/server";
import NotificationInbox from "@/app/founder/notifications/notification-inbox";
type SupportEvent = { id:string; category:string; severity:string; title:string; message:string; action_url:string|null; metadata:Record<string,unknown>|null; created_at:string; read_at:string|null };
export default async function FounderSupport(){
 const db=await createClient();
 const {data,error}=await db.from("platform_notifications").select("id,category,severity,title,message,action_url,metadata,created_at,read_at").eq("category","support").is("archived_at",null).order("created_at",{ascending:false}).limit(100);
 return <div className="space-y-6"><header><p className="text-xs text-white/35">Customer operations</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Support centre</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">A dedicated inbox for support escalations and service events delivered to the platform team.</p></header>
 {error?<div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/[.05] p-4 text-sm text-amber-200">Support events could not be loaded. Check founder notification access.</div>:<NotificationInbox notifications={(data??[]) as SupportEvent[]}/>}
 <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><h2 className="text-sm font-semibold">Support case management</h2><p className="mt-2 text-xs leading-5 text-white/45">This inbox currently shows platform support alerts. A tenant-facing ticket submission, case assignment, private notes and SLA workflow are not enabled yet; those controls will be added only with tenant-scoped permissions and an audited case record.</p></div>
 </div>;
}
