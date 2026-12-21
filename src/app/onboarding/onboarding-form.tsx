"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const businessTypes = [
  { value: "repair_shop", label: "Repair shop", primary: "Repairs" },
  { value: "retail_shop", label: "Retail shop", primary: "Retail" },
  { value: "electronics_shop", label: "Electronics shop", primary: "Electronics" },
] as const;

const moduleCodes = ["repairs", "retail", "electronics"] as const;
type ModuleCode = (typeof moduleCodes)[number];

const moduleLabels: Record<ModuleCode, string> = {
  repairs: "Repairs",
  retail: "Retail & point of sale",
  electronics: "Electronics",
};

function primaryModule(businessType: string): ModuleCode {
  if (businessType === "repair_shop") return "repairs";
  if (businessType === "retail_shop") return "retail";
  return "electronics";
}

export default function OnboardingForm({ email }: { email: string }) {
  const [business, setBusiness] = useState("");
  const [slug, setSlug] = useState("");
  const [branch, setBranch] = useState("Main Branch");
  const [businessType, setBusinessType] = useState("electronics_shop");
  const [optionalModules, setOptionalModules] = useState<ModuleCode[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const requiredModule = primaryModule(businessType);
  const enabledModules = [requiredModule, ...optionalModules.filter((module) => module !== requiredModule)];

  function updateBusiness(value: string) {
    setBusiness(value);
    setSlug(value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
  }

  function toggleModule(module: ModuleCode, enabled: boolean) {
    setOptionalModules((current) => enabled
      ? [...new Set([...current, module])]
      : current.filter((item) => item !== module));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc("create_repairdesk_workspace", {
      p_name: business.trim(),
      p_slug: slug.trim(),
      p_main_branch_name: branch.trim() || "Main Branch",
      p_business_type: businessType,
      p_enabled_modules: enabledModules,
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message.includes("tenants_slug_key")
        ? "That business workspace URL is already taken. Change the business name or URL."
        : rpcError.message);
      return;
    }
    router.replace("/workspace");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101113] px-4 py-10 text-[#f5f3ee]">
      <form onSubmit={submit} className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#191b1f] p-7 shadow-2xl">
        <div className="mb-7 flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#f2b84b]/50 bg-[#f2b84b]/10 text-lg font-bold text-[#ffd27a]">S</div><div><p className="text-sm font-bold tracking-[.16em]">SPARK <span className="text-[#f2b84b]">REPAIRDESK</span></p><p className="mt-1 text-[10px] text-white/40">BUSINESS SETUP</p></div></div>
        <p className="text-xs uppercase tracking-[.18em] text-[#f2b84b]">Step 1 · Business profile</p>
        <h1 className="mt-2 text-2xl font-semibold">Set up your workspace</h1>
        <p className="mt-2 text-sm text-white/45">Create your business workspace, choose its primary business type and enable the tools you need.</p>
        <label className="mt-7 block text-xs text-white/60">Account email<input readOnly value={email} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm text-white/45"/></label>
        <label className="mt-4 block text-xs text-white/60">Business name<input required minLength={2} maxLength={120} value={business} onChange={e=>updateBusiness(e.target.value)} placeholder="e.g. Lodwar Phone Clinic" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-[#f2b84b]/60"/></label>
        <label className="mt-4 block text-xs text-white/60">Primary business type<select required value={businessType} onChange={e=>setBusinessType(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white">{businessTypes.map(type=><option key={type.value} value={type.value}>{type.label} · {type.primary} is primary</option>)}</select></label>
        <fieldset className="mt-5 rounded-xl border border-white/10 p-4">
          <legend className="px-2 text-xs text-white/65">Additional modules</legend>
          <p className="mb-3 text-[11px] text-white/35">Your primary module is always enabled. You can add or remove other modules later through workspace configuration.</p>
          <div className="space-y-3">
            {moduleCodes.filter(module=>module!==requiredModule).map(module=><label key={module} className="flex items-center gap-3 text-xs text-white/70"><input type="checkbox" checked={optionalModules.includes(module)} onChange={e=>toggleModule(module,e.target.checked)} className="h-4 w-4 accent-[#f2b84b]"/><span>{moduleLabels[module]}</span></label>)}
          </div>
          <p className="mt-3 text-[10px] text-[#e9c477]">Enabled: {enabledModules.map(moduleLabelsForDisplay=>moduleLabels[moduleLabelsForDisplay]).join(" · ")}</p>
        </fieldset>
        <label className="mt-4 block text-xs text-white/60">Workspace URL<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={60} value={slug} onChange={e=>setSlug(e.target.value.toLowerCase())} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-[#f2b84b]/60"/><span className="mt-1 block text-[10px] text-white/30">Lowercase letters, numbers and hyphens only.</span></label>
        <label className="mt-4 block text-xs text-white/60">First branch name<input required maxLength={100} value={branch} onChange={e=>setBranch(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-[#f2b84b]/60"/></label>
        {error && <p role="alert" className="mt-4 rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">{error}</p>}
        <button disabled={busy} className="mt-6 w-full rounded-lg bg-[#f2b84b] px-4 py-3 text-sm font-semibold text-[#171717] disabled:opacity-50">{busy ? "Creating workspace..." : "Create business workspace"}</button>
      </form>
    </main>
  );
}
