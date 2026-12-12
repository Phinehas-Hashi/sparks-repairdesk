import { createClient } from "@/lib/supabase/server";
import BusinessDirectory from "./business-directory";

type Business = {
  id: string;
  name: string;
  slug: string;
  status: string;
  plan_code: string | null;
  created_at: string;
  member_count: number;
  branch_count: number;
};

export default async function FounderBusinesses({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim() ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("platform_founder_businesses", { p_limit: 100, p_search: q || null });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs text-white/35">Tenant administration</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Businesses</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Inspect registered RepairDesk workspaces, their operating footprint and account status. Select a workspace to open its detail drawer.</p>
      </header>
      {error && <p role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">Business directory could not load. Check the founder business access function and database permissions.</p>}
      <BusinessDirectory businesses={(data ?? []) as Business[]} initialQuery={q}/>
      <p className="text-[10px] text-white/25">Workspace inspection is read-only. Tenant suspension and billing changes remain disabled until their audit and support controls are implemented.</p>
    </div>
  );
}
