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
  const { data: branches, error: branchError } = await supabase
    .from("branches")
    .select("id,name,is_main")
    .eq("tenant_id", tenantId)
    .eq("is_active", true)
    .order("is_main", { ascending: false })
    .order("name");
  if (branchError) throw new Error("Unable to load active business branches.");

  if (role === "owner" || role === "admin") return branches ?? [];

  const { data: memberships, error: membershipError } = await supabase
    .from("branch_memberships")
    .select("branch_id")
    .eq("tenant_id", tenantId)
    .eq("user_id", userId);
  if (membershipError) throw new Error("Unable to verify assigned business branches.");

  const assigned = new Set((memberships ?? []).map((membership) => membership.branch_id));
  return (branches ?? []).filter((branch) => assigned.has(branch.id));
}
