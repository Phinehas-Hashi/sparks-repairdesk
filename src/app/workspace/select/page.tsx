import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";
import { selectWorkspace } from "./actions";

export default async function WorkspaceSelectPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const firebaseUser = await getVerifiedFirebaseUser();
  if (!firebaseUser) redirect("/login");
  const { data: userId, error: identityError } = await supabase.rpc("provision_firebase_identity", {
    p_display_name: firebaseUser.name ?? null,
  });
  if (identityError || !userId) redirect("/login?error=identity");
  const { data: memberships, error } = await supabase
    .from("tenant_members")
    .select("tenant_id,role,tenants(name,business_type)")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: true });

  if (error) throw new Error("Unable to load your workspaces.");
  const workspaces = memberships ?? [];
  if (workspaces.length === 0) redirect("/onboarding");
  if (workspaces.length === 1) redirect("/workspace");

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101113] px-4 py-10 text-[#f5f3ee]">
      <section className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#191b1f] p-7 shadow-2xl">
        <p className="text-xs uppercase tracking-[.18em] text-[#d8ad58]">Workspace access</p>
        <h1 className="mt-2 text-2xl font-semibold">Choose a business</h1>
        <p className="mt-2 text-sm text-white/50">Select the business workspace you want to open. Your access is checked again on every protected request.</p>
        {params.error && <p role="alert" className="mt-4 rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">That workspace is no longer available to your account. Choose an active workspace.</p>}
        <div className="mt-6 space-y-3">
          {workspaces.map((membership) => {
            const tenant = Array.isArray(membership.tenants) ? membership.tenants[0] : membership.tenants;
            return (
              <form key={membership.tenant_id} action={selectWorkspace}>
                <input type="hidden" name="tenant_id" value={membership.tenant_id} />
                <button className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-black/20 p-4 text-left transition hover:border-[#d8ad58]/60">
                  <span><span className="block text-sm font-semibold">{tenant?.name ?? "Business workspace"}</span><span className="mt-1 block text-xs text-white/40">{tenant?.business_type?.replaceAll("_"," ") ?? "Business"} · {membership.role.replaceAll("_"," ")}</span></span>
                  <span className="text-sm text-[#d8ad58]">Open →</span>
                </button>
              </form>
            );
          })}
        </div>
      </section>
    </main>
  );
}
