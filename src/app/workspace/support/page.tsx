import { redirect } from "next/navigation";
import { LifeBuoy, Plus, Clock3, CheckCircle2, MessageSquareText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import WorkspaceSectionShell from "../workspace-section-shell";
import Drawer from "@/components/drawer";
import { createBusinessSupportRequest } from "./actions";

type SupportCase = {
  case_id: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
};

const statusLabels: Record<string, string> = {
  open: "Submitted",
  in_progress: "Being handled",
  waiting_customer: "Waiting for your response",
  resolved: "Resolved",
  closed: "Closed",
};

export default async function BusinessSupportPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { userId } = await getWorkspaceIdentity(supabase);
  const { data: membership } = await supabase
    .from("tenant_members")
    .select("tenant_id")
    .eq("user_id", userId)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();
  if (!membership) redirect("/onboarding");

  const { data: caseData, error } = await supabase.rpc("tenant_support_case_history");
  const cases = (caseData ?? []) as SupportCase[];
  const openCount = cases.filter((item) => !["resolved", "closed"].includes(item.status)).length;

  return (
    <WorkspaceSectionShell>
      <main className="min-h-screen bg-[#101113] px-4 py-7 text-[#f5f3ee] sm:px-7">
        <div className="mx-auto max-w-[1250px] space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[#d8ad58]"><LifeBuoy size={17}/><span className="text-[10px] font-semibold uppercase tracking-[.18em]">Business help desk</span></div>
              <h1 className="mt-2 text-2xl font-semibold">Support</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Contact the Spark RepairDesk team about your account, billing or technical issues. Your requests are private to your business workspace.</p>
            </div>
            <Drawer title="Create a support request" description="Describe the issue clearly. The support team will review it and update its status here." size="lg" trigger={<button type="button" className="inline-flex items-center gap-2 rounded-lg bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-[#171717]"><Plus size={15}/> New support request</button>}>
              <form action={createBusinessSupportRequest} className="space-y-4">
                <label className="block text-xs text-white/60">Subject<input name="subject" required minLength={3} maxLength={180} placeholder="Briefly describe what you need help with" className="mt-2 w-full rounded-lg border border-white/10 bg-[#101113] px-3 py-3 text-sm text-white"/></label>
                <label className="block text-xs text-white/60">Category<select name="category" defaultValue="general" className="mt-2 w-full rounded-lg border border-white/10 bg-[#101113] px-3 py-3 text-sm text-white"><option value="general">General question</option><option value="technical">Technical problem</option><option value="account_access">Account or login access</option><option value="billing">Packages and billing</option><option value="data">Data or records</option><option value="security">Security concern</option></select></label>
                <label className="block text-xs text-white/60">Description<textarea name="description" required minLength={5} maxLength={5000} rows={7} placeholder="Explain what happened, which page you were using and what you expected to happen." className="mt-2 w-full rounded-lg border border-white/10 bg-[#101113] px-3 py-3 text-sm text-white"/></label>
                <button type="submit" className="w-full rounded-lg bg-[#d8ad58] px-4 py-3 text-sm font-semibold text-[#171717]">Submit support request</button>
              </form>
            </Drawer>
          </header>

          {params.created === "1" && <p role="status" className="rounded-lg border border-emerald-400/20 bg-emerald-400/[.06] px-4 py-3 text-xs text-emerald-200">Your support request has been submitted.</p>}
          {params.error && <p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/[.06] px-4 py-3 text-xs text-rose-200">{params.error === "validation" ? "Check the subject and description. Please provide enough detail." : "The request could not be submitted. Refresh and try again."}</p>}

          <section className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Requests in this view</p><p className="mt-2 text-2xl font-semibold">{cases.length}</p></div>
            <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Awaiting completion</p><p className="mt-2 text-2xl font-semibold">{openCount}</p></div>
            <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Resolved</p><p className="mt-2 text-2xl font-semibold">{cases.filter((item) => ["resolved", "closed"].includes(item.status)).length}</p></div>
          </section>

          <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]">
            <div className="border-b border-white/[.07] p-5"><h2 className="text-sm font-semibold">Your support requests</h2><p className="mt-1 text-xs text-white/40">Status updates from the platform support team appear here.</p></div>
            {error ? <p role="alert" className="p-6 text-sm text-rose-200">Support history could not be loaded. Refresh the page or contact the platform team.</p> : cases.length === 0 ? <div className="p-10 text-center"><MessageSquareText size={25} className="mx-auto text-[#d8ad58]"/><p className="mt-3 text-sm font-medium">No support requests yet</p><p className="mt-2 text-xs text-white/40">Use New support request when you need help from the RepairDesk team.</p></div> : <div className="divide-y divide-white/[.06]">{cases.map((item) => <article key={item.case_id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-sm font-semibold">{item.subject}</h3><p className="mt-1 text-[10px] capitalize text-white/35">{item.category.replaceAll("_", " ")} · {new Date(item.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" })}</p></div><span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[10px] text-white/65">{["resolved", "closed"].includes(item.status) ? <CheckCircle2 size={12}/> : <Clock3 size={12}/>} {statusLabels[item.status] ?? item.status}</span></div><p className="mt-3 whitespace-pre-wrap text-xs leading-5 text-white/55">{item.description}</p><p className="mt-3 text-[10px] text-white/30">Last updated {new Date(item.updated_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" })}</p></article>)}</div>}
          </section>
          <p className="text-[10px] leading-5 text-white/30">This area is for contacting the platform team. It is separate from customer repair tickets created by your business.</p>
        </div>
      </main>
    </WorkspaceSectionShell>
  );
}
