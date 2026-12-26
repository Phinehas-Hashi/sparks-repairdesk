import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import WorkspaceSectionShell from "../workspace-section-shell";
import { configureWorkspace } from "./actions";

type Params = Promise<{ saved?: string; error?: string }>;
const modules = [
  { code: "repairs", label: "Repairs", description: "Repair intake, technician workflows, warranty and customer tracking." },
  { code: "retail", label: "Retail & point of sale", description: "Inventory, sales, purchasing, supplier and finance workflows." },
  { code: "electronics", label: "Electronics", description: "Electronics-focused stock and point-of-sale operations." },
] as const;

export default async function WorkspaceConfigurationPage({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { tenantId, role } = await getWorkspaceIdentity(supabase);
  if (role !== "owner") redirect("/workspace");

  const [{ data: tenant, error: tenantError }, { data: moduleRows, error: moduleError }] = await Promise.all([
    supabase.from("tenants").select("name,business_type,workspace_configuration_status").eq("id", tenantId).maybeSingle(),
    supabase.from("tenant_modules").select("module_code,is_enabled").eq("tenant_id", tenantId),
  ]);
  if (tenantError || moduleError || !tenant) throw new Error("Unable to load workspace configuration.");

  const legacy = tenant.workspace_configuration_status === "legacy_pending";
  const selectedModules = new Set(
    legacy
      ? ["repairs", "retail"]
      : (moduleRows ?? []).filter((row) => row.is_enabled).map((row) => row.module_code)
  );
  const businessType = tenant.business_type ?? "repair_shop";

  return <WorkspaceSectionShell>
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-7">
      <header>
        <p className="text-[10px] uppercase tracking-[.18em] text-[#d8ad58]">Owner controls</p>
        <h1 className="mt-2 text-2xl font-semibold">Workspace configuration</h1>
        <p className="mt-2 text-sm text-white/45">Manage the business classification and the modules available to this workspace.</p>
      </header>
      {params.saved === "1" && <p role="status" className="rounded-lg border border-emerald-400/20 bg-emerald-400/[.07] p-3 text-xs text-emerald-200">Workspace configuration saved. Module access has been updated.</p>}
      {params.error && <p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/[.07] p-3 text-xs text-rose-200">{params.error === "validation" ? "Choose a valid business type and at least one module, including the primary module." : "Configuration could not be saved. The primary module must remain enabled."}</p>}
      <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-sm font-semibold">{tenant.name}</h2><p className="mt-1 text-xs text-white/40">{legacy ? "Legacy workspace · owner classification required" : "Configured workspace"}</p></div>
          <span className="rounded-full bg-[#f2b84b]/10 px-3 py-1.5 text-[10px] text-[#ffd27a]">Business owner</span>
        </div>
        {legacy && <p className="mt-4 rounded-lg border border-amber-300/15 bg-amber-300/[.05] p-3 text-xs leading-5 text-amber-100/75">This workspace was created before business classification was introduced. Its existing Repairs and Retail access is preserved until you save a new configuration.</p>}
        <form action={configureWorkspace} className="mt-6 space-y-5">
          <label className="block text-xs text-white/60">Primary business type
            <select name="business_type" required defaultValue={businessType} className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white">
              <option value="repair_shop">Repair shop</option>
              <option value="retail_shop">Retail shop</option>
              <option value="electronics_shop">Electronics shop</option>
            </select>
            <span className="mt-1 block text-[10px] text-white/35">The corresponding primary module must also be enabled below.</span>
          </label>
          <fieldset className="space-y-3 rounded-xl border border-white/10 p-4">
            <legend className="px-2 text-xs text-white/65">Enabled modules</legend>
            {modules.map((module) => <label key={module.code} className="flex items-start gap-3 rounded-lg border border-white/[.06] bg-black/10 p-3">
              <input type="checkbox" name="modules" value={module.code} defaultChecked={selectedModules.has(module.code)} className="mt-0.5 h-4 w-4 accent-[#f2b84b]"/>
              <span><span className="block text-xs font-medium text-white/80">{module.label}</span><span className="mt-1 block text-[10px] leading-4 text-white/40">{module.description}</span></span>
            </label>)}
          </fieldset>
          <p className="text-[10px] leading-5 text-white/35">Changes take effect immediately. Disabling a module blocks its workspace routes and database operations; it does not delete the module&apos;s historical records.</p>
          <button type="submit" className="rounded-lg bg-[#f2b84b] px-5 py-3 text-xs font-semibold text-[#171717]">Save workspace configuration</button>
        </form>
      </section>
    </main>
  </WorkspaceSectionShell>;
}
