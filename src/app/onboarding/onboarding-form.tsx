"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function OnboardingForm({ email }: { email: string }) {
  const [business, setBusiness] = useState("");
  const [slug, setSlug] = useState("");
  const [branch, setBranch] = useState("Main Branch");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  function updateBusiness(value: string) {
    setBusiness(value);
    setSlug(value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc("create_repairdesk_tenant", {
      p_name: business.trim(),
      p_slug: slug.trim(),
      p_main_branch_name: branch.trim() || "Main Branch",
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
        <div className="mb-7 flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d8ad58]/50 bg-[#d8ad58]/10 text-lg font-bold text-[#f0cb7b]">S</div><div><p className="text-sm font-bold tracking-[.16em]">SPARK <span className="text-[#d8ad58]">REPAIRDESK</span></p><p className="mt-1 text-[10px] text-white/40">BUSINESS SETUP</p></div></div>
        <p className="text-xs uppercase tracking-[.18em] text-[#d8ad58]">Step 1 · Business profile</p>
        <h1 className="mt-2 text-2xl font-semibold">Set up your workspace</h1>
        <p className="mt-2 text-sm text-white/45">Create your business workspace and first branch. You will be its owner.</p>
        <label className="mt-7 block text-xs text-white/60">Account email<input readOnly value={email} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm text-white/45"/></label>
        <label className="mt-4 block text-xs text-white/60">Business name<input required minLength={2} maxLength={120} value={business} onChange={e=>updateBusiness(e.target.value)} placeholder="e.g. Lodwar Phone Clinic" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-[#d8ad58]/60"/></label>
        <label className="mt-4 block text-xs text-white/60">Workspace URL<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={60} value={slug} onChange={e=>setSlug(e.target.value.toLowerCase())} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-[#d8ad58]/60"/><span className="mt-1 block text-[10px] text-white/30">Lowercase letters, numbers and hyphens only.</span></label>
        <label className="mt-4 block text-xs text-white/60">First branch name<input required maxLength={100} value={branch} onChange={e=>setBranch(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-[#d8ad58]/60"/></label>
        {error && <p role="alert" className="mt-4 rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">{error}</p>}
        <button disabled={busy} className="mt-6 w-full rounded-lg bg-[#d8ad58] px-4 py-3 text-sm font-semibold text-[#171717] disabled:opacity-50">{busy ? "Creating workspace..." : "Create business workspace"}</button>
      </form>
    </main>
  );
}
