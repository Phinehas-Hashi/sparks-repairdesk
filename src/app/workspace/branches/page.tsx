import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Building2, MapPin, Phone, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import WorkspaceSectionShell from "../workspace-section-shell";
import { createBranch } from "./actions";
import Drawer from "@/components/drawer";

type Branch = { id: string; name: string; code: string; phone: string | null; email: string | null; address: string | null; is_main: boolean; is_active: boolean; created_at: string };

export default async function BranchesPage() {
  const supabase = await createClient();
  const { userId } = await getWorkspaceIdentity(supabase);
  const { data: membership } = await supabase.from("tenant_members").select("tenant_id,role")
    .eq("user_id", userId).eq("status", "active").limit(1).maybeSingle();
  if (!membership) redirect("/onboarding");
  const [{ data: branches, error }, { count: staffCount }, { data: capacity }] = await Promise.all([
    supabase.from("branches").select("id,name,code,phone,email,address,is_main,is_active,created_at")
      .eq("tenant_id", membership.tenant_id).order("is_main", { ascending: false }).order("name"),
    supabase.from("tenant_members").select("user_id", { count: "exact", head: true })
      .eq("tenant_id", membership.tenant_id).eq("status", "active"),
    supabase.rpc("tenant_capacity_summary"),
  ]);
  const rows = (branches ?? []) as Branch[];
  const limits = capacity?.[0] as {branch_count:number;branch_limit:number;team_count:number;team_limit:number} | undefined;
  return <WorkspaceSectionShell><main className="min-h-screen bg-[#101113] text-[#f5f3ee]">
    <header className="border-b border-white/[.08] px-4 py-4 sm:px-7"><div className="mx-auto flex max-w-[1450px] items-center justify-between">
      <div className="flex items-center gap-3"><Link href="/workspace" className="rounded-lg border border-white/10 p-2 text-white/60"><ArrowLeft size={17}/></Link><div><p className="text-sm font-semibold">Branch management</p><p className="mt-1 text-[10px] text-white/35">Business locations and branch details</p></div></div>
      <span className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-white/45">Owner / admin view</span>
    </div></header>
    <div className="mx-auto max-w-[1450px] space-y-5 p-4 sm:p-7">
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Active branches</p><p className="mt-3 text-2xl font-semibold">{rows.filter((branch) => branch.is_active).length}</p></div>
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Main branch</p><p className="mt-3 text-lg font-semibold">{rows.find((branch) => branch.is_main)?.name ?? "Not set"}</p></div>
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Active team members</p><p className="mt-3 text-2xl font-semibold">{staffCount ?? 0}</p></div>
      </section>
      {["owner","admin"].includes(membership.role) && <Drawer title="Add a branch" description="Create another business location. Available capacity is enforced by your subscription." trigger={<button type="button" className="rounded-lg bg-[#d8ad58] px-4 py-2.5 text-xs font-semibold text-[#171717]">Add branch</button>} size="md">
<div className="mb-4"><h2 className="text-sm font-semibold">Add a branch</h2><p className="mt-1 text-xs text-white/40">Available only to business owners and administrators. {limits ? `Capacity: ${limits.branch_count} of ${limits.branch_limit} branches in use.` : "Capacity is checked on the server against your subscription."}</p></div><form action={createBranch} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><input name="name" required maxLength={100} placeholder="Branch name" className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-xs text-white outline-none"/><input name="code" required maxLength={24} placeholder="Branch code" className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-xs uppercase text-white outline-none"/><input name="phone" type="tel" placeholder="Phone (optional)" className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-xs text-white outline-none"/><input name="email" type="email" placeholder="Email (optional)" className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-xs text-white outline-none"/><button type="submit" disabled={!!limits && limits.branch_count >= limits.branch_limit} className="rounded-xl bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-[#17130a] disabled:cursor-not-allowed disabled:opacity-40">{limits && limits.branch_count >= limits.branch_limit ? "Branch limit reached" : "Create branch"}</button><input name="address" maxLength={300} placeholder="Branch address (optional)" className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-xs text-white outline-none sm:col-span-2 xl:col-span-5"/></form>
</Drawer>
      <section className="rounded-xl border border-white/[.08] bg-[#191b1f]">
        <div className="border-b border-white/[.07] p-5"><div className="flex items-center gap-2"><Building2 size={17} className="text-[#d8ad58]"/><h1 className="text-base font-semibold">Your locations</h1></div><p className="mt-1 text-xs text-white/40">Branch records and contact information registered to this business.</p></div>
        {error ? <p role="alert" className="p-6 text-sm text-rose-200">Branch records could not be loaded.</p> : rows.length === 0 ? <p className="p-8 text-center text-xs text-white/40">No branches are registered yet.</p> : <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">{rows.map((branch) => <article key={branch.id} className="rounded-xl border border-white/[.08] bg-black/10 p-5">
          <div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><span className="rounded-lg bg-[#d8ad58]/10 p-2.5 text-[#d8ad58]"><Store size={18}/></span><div><h2 className="text-sm font-semibold">{branch.name}</h2><p className="mt-1 text-[10px] text-white/35">{branch.code}</p></div></div>{branch.is_main && <span className="rounded-full border border-[#d8ad58]/20 bg-[#d8ad58]/[.08] px-2 py-1 text-[9px] text-[#f0cb7b]">Main</span>}</div>
          <div className="mt-5 space-y-3 text-xs text-white/50">{branch.address && <p className="flex gap-2"><MapPin size={14} className="shrink-0 text-white/30"/>{branch.address}</p>}{branch.phone && <p className="flex gap-2"><Phone size={14} className="shrink-0 text-white/30"/>{branch.phone}</p>}{branch.email && <p className="break-all">{branch.email}</p>}{!branch.address && !branch.phone && !branch.email && <p className="text-white/30">No contact details have been added.</p>}</div>
          <div className="mt-5 flex items-center justify-between border-t border-white/[.07] pt-3"><span className={branch.is_active ? "text-[10px] text-emerald-300" : "text-[10px] text-white/35"}>{branch.is_active ? "Active" : "Inactive"}</span><span className="text-[10px] text-white/25">Created {new Date(branch.created_at).toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi" })}</span></div>
        </article>)}</div>}
      </section>
      <p className="text-[10px] leading-5 text-white/30">Branch creation, editing, deactivation and staff assignment require additional owner-authorised workflows. This view is read-only until those controls are added and validated.</p>
    </div>
  </main></WorkspaceSectionShell>;
}
