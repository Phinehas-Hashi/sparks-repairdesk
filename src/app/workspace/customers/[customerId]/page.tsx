import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, Mail, Wrench, ReceiptText, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import WorkspaceSectionShell from "../../workspace-section-shell";

type Props = { params: Promise<{ customerId: string }> };
const money = (value: number) => "KSh " + value.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const statusLabel: Record<string, string> = {
  received: "Received", diagnosing: "Diagnosing", awaiting_approval: "Awaiting approval",
  awaiting_parts: "Awaiting parts", in_repair: "In repair", quality_check: "Quality check",
  ready: "Ready for collection", collected: "Collected", declined: "Declined",
  cancelled: "Cancelled", unrepairable: "Unrepairable",
};

export default async function CustomerProfilePage({ params }: Props) {
  const { customerId } = await params;
  const supabase = await createClient();
  const { tenantId } = await getWorkspaceIdentity(supabase);
  const { data: customer } = await supabase.from("customers")
    .select("id,full_name,phone,email,notes,created_at")
    .eq("tenant_id", tenantId).eq("id", customerId).maybeSingle();
  if (!customer) notFound();

  const [{ data: repairs }, { data: sales }] = await Promise.all([
    supabase.from("repair_tickets")
      .select("id,ticket_number,device_type,status,created_at")
      .eq("tenant_id", tenantId).eq("customer_id", customerId)
      .order("created_at", { ascending: false }).limit(100),
    supabase.from("sales")
      .select("id,receipt_number,total_amount,amount_paid,payment_status,status,created_at")
      .eq("tenant_id", tenantId).eq("customer_id", customerId)
      .order("created_at", { ascending: false }).limit(100),
  ]);
  const repairRows = repairs ?? [];
  const saleRows = sales ?? [];
  const totalSpend = saleRows.reduce((sum, sale) => sum + Number(sale.total_amount ?? 0), 0);
  const date = (value: string) => new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium", timeZone: "Africa/Nairobi",
  }).format(new Date(value));

  return <WorkspaceSectionShell>
    <main className="min-h-screen bg-[#101113] text-[#f5f3ee]">
      <header className="border-b border-white/[.08] px-4 py-4 sm:px-7">
        <div className="mx-auto flex max-w-[1450px] items-center gap-3">
          <Link href="/workspace/customers" aria-label="Back to customers" className="rounded-lg border border-white/10 p-2 text-white/60"><ArrowLeft size={17}/></Link>
          <div><p className="text-sm font-semibold">Customer profile</p><p className="mt-1 text-[10px] text-white/35">Contact details and business relationship history</p></div>
        </div>
      </header>
      <div className="mx-auto max-w-[1450px] space-y-5 p-4 sm:p-7">
        <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#f2b84b]/25 bg-[#f2b84b]/10 text-[#ffd27a]"><UserRound size={21}/></div>
              <div><h1 className="text-xl font-semibold">{customer.full_name}</h1><p className="mt-1 text-xs text-white/40">Customer since {date(customer.created_at)}</p></div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <a href={"tel:" + customer.phone} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-white/75"><Phone size={14}/> Call</a>
              {customer.email && <a href={"mailto:" + customer.email} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-white/75"><Mail size={14}/> Email</a>}
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-white/[.06] bg-black/10 p-3"><p className="text-[10px] text-white/40">Phone</p><p className="mt-1 text-sm">{customer.phone}</p></div>
            <div className="rounded-lg border border-white/[.06] bg-black/10 p-3"><p className="text-[10px] text-white/40">Email</p><p className="mt-1 break-all text-sm">{customer.email ?? "Not provided"}</p></div>
            <div className="rounded-lg border border-white/[.06] bg-black/10 p-3"><p className="text-[10px] text-white/40">Customer notes</p><p className="mt-1 text-sm">{customer.notes ?? "No notes recorded"}</p></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-4"><p className="text-xs text-white/40">Repair jobs</p><p className="mt-2 text-2xl font-semibold">{repairRows.length}</p></div>
          <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-4"><p className="text-xs text-white/40">Sales</p><p className="mt-2 text-2xl font-semibold">{saleRows.length}</p></div>
          <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-4"><p className="text-xs text-white/40">Recorded POS value</p><p className="mt-2 text-xl font-semibold">{money(totalSpend)}</p></div>
        </section>

        <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <div className="mb-4 flex items-center gap-2"><Wrench size={17} className="text-[#f2b84b]"/><h2 className="text-sm font-semibold">Repair history</h2></div>
          {repairRows.length === 0 ? <p className="py-6 text-center text-xs text-white/40">No repair jobs are linked to this customer yet.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-xs"><thead className="text-[10px] uppercase text-white/35"><tr><th className="py-3">Ticket</th><th>Device</th><th>Status</th><th>Date</th></tr></thead><tbody>{repairRows.map(repair => <tr key={repair.id} className="border-t border-white/[.06]"><td className="py-3"><Link className="text-[#ffd27a]" href={"/workspace/repairs/" + repair.id}>{repair.ticket_number}</Link></td><td>{repair.device_type}</td><td>{statusLabel[repair.status] ?? repair.status}</td><td className="text-white/45">{date(repair.created_at)}</td></tr>)}</tbody></table></div>}
        </section>

        <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <div className="mb-4 flex items-center gap-2"><ReceiptText size={17} className="text-[#f2b84b]"/><h2 className="text-sm font-semibold">Sales history</h2></div>
          {saleRows.length === 0 ? <p className="py-6 text-center text-xs text-white/40">No POS transactions are linked to this customer yet.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead className="text-[10px] uppercase text-white/35"><tr><th className="py-3">Receipt</th><th>Date</th><th>Sale total</th><th>Paid</th><th>Payment status</th></tr></thead><tbody>{saleRows.map(sale => <tr key={sale.id} className="border-t border-white/[.06]"><td className="py-3"><Link className="text-[#ffd27a]" href={"/workspace/sales/" + sale.id}>{sale.receipt_number}</Link></td><td className="text-white/45">{date(sale.created_at)}</td><td>{money(Number(sale.total_amount))}</td><td>{money(Number(sale.amount_paid))}</td><td>{sale.payment_status.replaceAll("_", " ")}</td></tr>)}</tbody></table></div>}
        </section>
      </div>
    </main>
  </WorkspaceSectionShell>;
}
