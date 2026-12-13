import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Plus, Wrench } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { createRepairTicket } from "./actions";
import Drawer from "@/components/drawer";

type SearchParams = Promise<{ created?: string; error?: string }>;
type CustomerOption = { id: string; full_name: string; phone: string };
type TicketRow = {
  id: string;
  ticket_number: string;
  device_type: string;
  brand: string | null;
  model: string | null;
  reported_fault: string;
  status: string;
  created_at: string;
  customers: { full_name: string; phone: string } | null;
  branches: { name: string } | null;
};

const statusLabel: Record<string, string> = {
  received: "Received", diagnosing: "Diagnosing", awaiting_approval: "Awaiting approval",
  awaiting_parts: "Awaiting parts", in_repair: "In repair", quality_check: "Quality check",
  ready: "Ready", collected: "Collected", declined: "Declined", cancelled: "Cancelled",
  unrepairable: "Unrepairable",
};

const statusStyle: Record<string, string> = {
  received: "text-slate-300 bg-slate-400/10", diagnosing: "text-blue-300 bg-blue-400/10",
  awaiting_approval: "text-amber-200 bg-amber-400/10", awaiting_parts: "text-orange-200 bg-orange-400/10",
  in_repair: "text-violet-200 bg-violet-400/10", quality_check: "text-cyan-200 bg-cyan-400/10",
  ready: "text-emerald-200 bg-emerald-400/10", collected: "text-white/50 bg-white/5",
  declined: "text-rose-200 bg-rose-400/10", cancelled: "text-white/50 bg-white/5",
  unrepairable: "text-rose-200 bg-rose-400/10",
};

function moneyDate(value: string) {
  return new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default async function RepairsPage({ searchParams }: { searchParams: SearchParams }) {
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

  const [{ data: branches }, { data: ticketData, error: ticketError }, { data: customerData }] = await Promise.all([
    supabase.from("branches").select("id,name,is_main").eq("tenant_id", membership.tenant_id).eq("is_active", true).order("is_main", { ascending: false }),
    supabase.from("repair_tickets")
      .select("id,ticket_number,device_type,brand,model,reported_fault,status,created_at,customers(full_name,phone),branches(name)")
      .eq("tenant_id", membership.tenant_id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("customers").select("id,full_name,phone").eq("tenant_id", membership.tenant_id).order("full_name").limit(500),
  ]);

  const tickets = (ticketData ?? []) as unknown as TicketRow[];
  const customers = (customerData ?? []) as CustomerOption[];
  const activeCount = tickets.filter((ticket) => !["collected", "declined", "cancelled", "unrepairable"].includes(ticket.status)).length;

  return <main className="min-h-screen bg-[#101113] text-[#f5f3ee]">
    <header className="sticky top-0 z-20 border-b border-white/[.08] bg-[#101113]/95 px-4 py-4 backdrop-blur sm:px-7">
      <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/workspace" className="rounded-lg border border-white/10 p-2 text-white/60 hover:text-white"><ArrowLeft size={17}/></Link>
          <div><p className="text-sm font-semibold">Repair management</p><p className="mt-1 text-[10px] text-white/35">Live workspace · persistent repair records</p></div>
        </div>
        <Drawer title="Register a repair" description="Capture the customer's details and device condition. The ticket and customer profile are saved together." trigger={<button type="button" className="inline-flex items-center gap-2 rounded-lg bg-[#d8ad58] px-3 py-2.5 text-xs font-semibold text-[#171717]"><Plus size={15}/> New ticket</button>} size="lg">
        <div className="mb-5"><h2 className="text-base font-semibold">Register a repair</h2><p className="mt-1 text-xs text-white/40">Customer and ticket are saved together in one database transaction.</p></div>
        {!branches?.length ? <p className="rounded-lg border border-amber-300/20 bg-amber-300/[.06] p-4 text-xs text-amber-100/80">No active branch is available to this account. Ask the business owner to configure branch access before receiving devices.</p> : <form action={createRepairTicket} className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs text-white/55">Branch<select name="branch_id" required className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white">{branches.map((branch)=><option key={branch.id} value={branch.id}>{branch.name}{branch.is_main ? " · Main" : ""}</option>)}</select></label>
          <label className="text-xs text-white/55 sm:col-span-2">Select an existing customer (optional)<select name="customer_id" defaultValue="" className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white"><option value="">New customer — enter details below</option>{customers.map((customer)=><option key={customer.id} value={customer.id}>{customer.full_name} · {customer.phone}</option>)}</select><span className="mt-1 block text-[10px] text-white/35">Choose a saved profile, or leave this blank to create a customer from the details below.</span></label>
          <label className="text-xs text-white/55">Customer name<input name="customer_name" maxLength={120} placeholder="Customer full name" className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white placeholder:text-white/25"/></label>
          <label className="text-xs text-white/55">Customer phone<input name="customer_phone" maxLength={24} type="tel" placeholder="07xx xxx xxx" className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white placeholder:text-white/25"/></label>
          <label className="text-xs text-white/55">Device type<input name="device_type" required minLength={2} maxLength={80} placeholder="Smartphone" className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white placeholder:text-white/25"/></label>
          <label className="text-xs text-white/55">Brand<input name="brand" maxLength={80} placeholder="Samsung, Tecno, Apple..." className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white placeholder:text-white/25"/></label>
          <label className="text-xs text-white/55">Model<input name="model" maxLength={100} placeholder="Galaxy A14" className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white placeholder:text-white/25"/></label>
          <label className="text-xs text-white/55">IMEI / serial (optional)<input name="serial_or_imei" maxLength={80} placeholder="Record only when required" className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white placeholder:text-white/25"/></label>
          <label className="text-xs text-white/55">Accessories received<input name="accessories" maxLength={500} placeholder="Phone only, charger, cover..." className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white placeholder:text-white/25"/></label>
          <label className="text-xs text-white/55 sm:col-span-2">Reported fault<textarea name="reported_fault" required minLength={3} maxLength={2000} rows={3} placeholder="Describe the problem reported by the customer..." className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white placeholder:text-white/25"/></label>
          <label className="text-xs text-white/55 sm:col-span-2">Device condition at intake<textarea name="device_condition" maxLength={1000} rows={2} placeholder="Visible scratches, cracks, existing damage..." className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white placeholder:text-white/25"/></label>
          <div className="sm:col-span-2"><button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-[#d8ad58] px-5 py-3 text-sm font-semibold text-[#171717] hover:bg-[#f0cb7b]"><Plus size={16}/> Save repair ticket</button></div>
        </form>}

      </Drawer>
      </div>
    </header>

    <div className="mx-auto max-w-[1500px] p-4 sm:p-7">
      {params.created === "1" && <p role="status" className="mb-5 rounded-lg border border-emerald-400/20 bg-emerald-400/[.07] px-4 py-3 text-xs text-emerald-200">Repair ticket saved successfully.</p>}
      {params.error && <p role="alert" className="mb-5 rounded-lg border border-rose-400/20 bg-rose-400/[.07] px-4 py-3 text-xs text-rose-200">{params.error === "validation" ? "Check the required customer, phone, device and fault fields." : params.error === "access" ? "Your account does not have permission to create tickets for that branch." : params.error === "customer" ? "The selected customer could not be matched. Choose another customer or enter the customer details manually." : params.error === "branch" ? "The selected branch is unavailable or your account is not assigned to it." : "The ticket could not be saved. Review the details and try again. If it persists, contact support with the time of the attempt."}</p>}

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Active repairs (latest 100)</p><p className="mt-3 text-2xl font-semibold">{activeCount}</p></div>
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Tickets in this view</p><p className="mt-3 text-2xl font-semibold">{tickets.length}</p></div>
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Branches available to your account</p><p className="mt-3 text-2xl font-semibold">{branches?.length ?? 0}</p></div>
      </div>

      <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]">
        <div className="flex flex-col justify-between gap-3 border-b border-white/[.07] p-5 sm:flex-row sm:items-center">
          <div><h1 className="text-lg font-semibold">Workshop queue</h1><p className="mt-1 text-xs text-white/40">Live records from your RepairDesk database.</p></div>
          <div className="flex items-center gap-2 text-xs text-white/45"><Wrench size={14} className="text-[#d8ad58]"/> {tickets.length} latest tickets</div>
        </div>
        {ticketError ? <p className="p-6 text-sm text-rose-200">Could not load repair tickets. Refresh the page or check database access.</p> : tickets.length === 0 ? <div className="p-10 text-center"><Wrench size={24} className="mx-auto text-[#d8ad58]"/><h2 className="mt-4 text-sm font-semibold">No repair tickets yet</h2><p className="mt-2 text-xs text-white/40">Create the first real ticket using the intake form below.</p></div> : <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead className="bg-white/[.025] text-[10px] uppercase tracking-wider text-white/30"><tr>{["Ticket / Customer","Device","Reported fault","Branch","Received","Status"].map((label)=><th key={label} className="px-5 py-3 font-medium">{label}</th>)}</tr></thead>
            <tbody>{tickets.map((ticket)=><tr key={ticket.id} className="border-t border-white/[.05] text-xs">
              <td className="px-5 py-4"><Link href={`/workspace/repairs/${ticket.id}`} className="font-medium hover:text-[#e8c77f]">{ticket.customers?.full_name ?? "Customer"}</Link><Link href={`/workspace/repairs/${ticket.id}`} className="mt-1 block text-[10px] text-white/35 hover:text-[#e8c77f]">{ticket.ticket_number} · View ticket</Link></td>
              <td className="px-5 py-4"><p>{[ticket.brand,ticket.model,ticket.device_type].filter(Boolean).join(" ")}</p></td>
              <td className="max-w-[260px] px-5 py-4 text-white/55"><span className="line-clamp-2">{ticket.reported_fault}</span></td>
              <td className="px-5 py-4 text-white/55">{ticket.branches?.name ?? "—"}</td>
              <td className="px-5 py-4 text-white/45">{moneyDate(ticket.created_at)}</td>
              <td className="px-5 py-4"><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] ${statusStyle[ticket.status] ?? "bg-white/5 text-white/60"}`}>{statusLabel[ticket.status] ?? ticket.status}</span></td>
            </tr>)}</tbody>
          </table>
        </div>}
      </section>


    </div>
  </main>;
}
