import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type WorkspaceBranch = { id: string; name: string; is_main: boolean };

/** Returns only active branches the selected tenant member is allowed to use. */
export async function getWorkspaceBranches(
  supabase: SupabaseClient,
  tenantId: string,
  userId: string,
  role: string,
): Promise<WorkspaceBranch[]> {
  const branchRequest = supabase
    .from("branches")
    .select("id,name,is_main")
    .eq("tenant_id", tenantId)
    .eq("is_active", true)
    .order("is_main", { ascending: false })
    .order("name");

  if (role === "owner" || role === "admin") {
    const { data: branches, error } = await branchRequest;
    if (error) throw new Error("Unable to load active business branches.");
    return branches ?? [];
  }

  // Branch assignments and the active branch list are independent reads.
  const [branchResult, membershipResult] = await Promise.all([
    branchRequest,
    supabase.from("branch_memberships")
      .select("branch_id")
      .eq("tenant_id", tenantId)
      .eq("user_id", userId),
  ]);
  if (branchResult.error) throw new Error("Unable to load active business branches.");
  if (membershipResult.error) throw new Error("Unable to verify assigned business branches.");

  const assigned = new Set((membershipResult.data ?? []).map((membership) => membership.branch_id));
  return (branchResult.data ?? []).filter((branch) => assigned.has(branch.id));
}
