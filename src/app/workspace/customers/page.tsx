import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Search, Users, Plus } from "lucide-react";
import Drawer from "@/components/drawer";
import { createCustomer } from "./actions";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { hasWorkspaceCapability } from "@/lib/firebase/workspace-permissions";
import WorkspaceSectionShell from "../workspace-section-shell";

type SearchParams = Promise<{ q?: string; created?: string; error?: string }>;
type Customer = {
  id: string; full_name: string; phone: string; email: string | null; created_at: string;
};

export default async function CustomersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = (params.q ?? "").replace(/[^a-zA-Z0-9@.+ _-]/g, " ").trim().slice(0, 80);
  const supabase = await createClient();
  const { tenantId, role } = await getWorkspaceIdentity(supabase);
  const canCreateCustomer = hasWorkspaceCapability(role, "customer.create");

  let customerQuery = supabase.from("customers")
    .select("id,full_name,phone,email,created_at")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .limit(500);
  if (query) customerQuery = customerQuery.or(`full_name.ilike.%${query}%,phone.ilike.%${query}%,email.ilike.%${query}%`);
  const [{ data: customers, error }, { count: totalCount }, { data: recentTickets }] = await Promise.all([
    customerQuery,
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("tenant_id", tenantId),
    supabase.from("repair_tickets").select("customer_id,ticket_number,status,created_at")
      .eq("tenant_id", tenantId).order("created_at", { ascending: false }).limit(500),
  ]);
  const latestByCustomer = new Map<string, { ticket_number: string; status: string; created_at: string }>();
  for (const ticket of recentTickets ?? []) if (!latestByCustomer.has(ticket.customer_id)) latestByCustomer.set(ticket.customer_id, ticket);
  const rows = (customers ?? []) as Customer[];
  const moneyDate = (value: string) => new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeZone: "Africa/Nairobi" }).format(new Date(value));
  const statuses: Record<string, string> = { received: "Received", diagnosing: "Diagnosing", awaiting_approval: "Awaiting approval", awaiting_parts: "Awaiting parts", in_repair: "In repair", quality_check: "Quality check", ready: "Ready", collected: "Collected", declined: "Declined", cancelled: "Cancelled", unrepairable: "Unrepairable" };

  return <WorkspaceSectionShell><main className="min-h-screen bg-[#101113] text-[#f5f3ee]">
    <header className="border-b border-white/[.08] px-4 py-4 sm:px-7"><div className="mx-auto flex max-w-[1450px] items-center justify-between">
      <div className="flex items-center gap-3"><Link href="/workspace" className="rounded-lg border border-white/10 p-2 text-white/60"><ArrowLeft size={17}/></Link><div><p className="text-sm font-semibold">Customer directory</p><p className="mt-1 text-[10px] text-white/35">Customer profiles · contact details · repair relationship history</p></div></div>
      <div className="flex items-center gap-2"><Link href="/workspace/sales" className="rounded-lg border border-white/10 px-3 py-2.5 text-xs text-white/70">Open POS</Link>{canCreateCustomer && <Drawer title="Add customer" description="Create a customer profile for this business. You can use it for future repairs and sales." trigger={<button type="button" className="inline-flex items-center gap-2 rounded-lg bg-[#f2b84b] px-3 py-2.5 text-xs font-semibold text-[#171717]"><Plus size={14}/> Add customer</button>} size="md"><form action={createCustomer} className="space-y-4"><label className="block text-xs text-white/60">Full name<input name="full_name" required minLength={2} maxLength={120} className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white" placeholder="Customer full name"/></label><label className="block text-xs text-white/60">Phone number<input name="phone" required minLength={7} maxLength={24} type="tel" className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white" placeholder="07xx xxx xxx"/></label><label className="block text-xs text-white/60">Email (optional)<input name="email" type="email" maxLength={254} className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white" placeholder="name@example.com"/></label><label className="block text-xs text-white/60">Notes (optional)<textarea name="notes" maxLength={1000} rows={3} className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white" placeholder="Useful customer details"/></label><button type="submit" className="w-full rounded-lg bg-[#f2b84b] px-4 py-3 text-sm font-semibold text-[#171717]">Save customer</button></form></Drawer>}</div>
    </div></header>
    <div className="mx-auto max-w-[1450px] space-y-5 p-4 sm:p-7">
      {params.created === "1" && <p role="status" className="rounded-lg border border-emerald-400/20 bg-emerald-400/[.07] px-4 py-3 text-xs text-emerald-200">Customer profile saved.</p>}
      {params.error && <p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/[.07] px-4 py-3 text-xs text-rose-200">{params.error === "duplicate" ? "A customer with this phone number already exists in your business." : params.error === "validation" ? "Check the name, phone number and email format." : "Customer could not be saved. Check your access and try again."}</p>}
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Total customers</p><p className="mt-3 text-2xl font-semibold">{totalCount ?? 0}</p></div>
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Matching profiles</p><p className="mt-3 text-2xl font-semibold">{rows.length}</p></div>
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Recent repair records</p><p className="mt-3 text-2xl font-semibold">{recentTickets?.length ?? 0}</p></div>
      </section>
      <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]">
        <div className="flex flex-col justify-between gap-4 border-b border-white/[.07] p-5 sm:flex-row sm:items-center">
          <div><div className="flex items-center gap-2"><Users size={17} className="text-[#f2b84b]"/><h1 className="text-base font-semibold">Customers</h1></div><p className="mt-1 text-xs text-white/40">Your business customer register. Add profiles here, then use them for repairs and point-of-sale transactions.</p></div>
          <form action="/workspace/customers" method="get" className="flex w-full gap-2 sm:max-w-sm"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-white/10 px-3"><Search size={15} className="shrink-0 text-white/35"/><input name="q" defaultValue={query} placeholder="Name, phone or email" className="w-full bg-transparent py-2.5 text-xs outline-none placeholder:text-white/25"/></label><button className="rounded-lg border border-white/10 px-4 text-xs text-white/70">Search</button></form>
        </div>
        {error ? <p role="alert" className="p-6 text-sm text-rose-200">Customer records could not be loaded. Refresh and try again.</p> : rows.length === 0 ? <div className="p-10 text-center"><p className="text-sm font-medium">No customers found</p><p className="mt-2 text-xs text-white/40">{query ? "Try a different name, phone number or email." : "No profiles yet. Use Add customer to register your first customer, or create one during a repair or sale."}</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-white/[.025] text-[10px] uppercase tracking-wider text-white/35"><tr><th className="px-5 py-3">Customer</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Email</th><th className="px-3 py-3">Latest repair</th><th className="px-5 py-3">Customer since</th></tr></thead><tbody>{rows.map((customer) => { const latest = latestByCustomer.get(customer.id); return <tr key={customer.id} className="border-t border-white/[.06]"><td className="px-5 py-4 font-medium"><Link href={"/workspace/customers/"+customer.id} className="transition hover:text-[#ffd27a]">{customer.full_name}</Link></td><td className="px-3 py-4 text-white/65">{customer.phone}</td><td className="px-3 py-4 text-white/45">{customer.email ?? "—"}</td><td className="px-3 py-4">{latest ? <div><p className="font-medium">{latest.ticket_number}</p><p className="mt-1 text-[10px] text-white/40">{statuses[latest.status] ?? latest.status}</p></div> : <span className="text-white/30">No repair history</span>}</td><td className="px-5 py-4 text-white/45">{moneyDate(customer.created_at)}</td></tr>; })}</tbody></table></div>}
        <div className="border-t border-white/[.07] px-5 py-3 text-[10px] text-white/30">Showing up to 500 matching customer records. Search by name, phone or email. Data is scoped to your active business workspace.</div>
      </section>
    </div>
  </main></WorkspaceSectionShell>;
}
