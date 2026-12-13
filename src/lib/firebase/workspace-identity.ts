import "server-only";

import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getWorkspaceContext } from "@/lib/firebase/workspace-context";

/** Resolve the Firebase identity and the currently selected, active tenant membership. */
export async function getWorkspaceIdentity(supabase: SupabaseClient, anyModules?: string[]) {
  const workspace = await getWorkspaceContext(supabase);
  if (anyModules?.length) {
    const checks = await Promise.all(anyModules.map((moduleCode) =>
      supabase.rpc("tenant_has_module", {
        p_tenant_id: workspace.tenantId,
        p_module_code: moduleCode,
      })
    ));
    if (checks.some((result) => result.error)) {
      throw new Error("Unable to verify workspace module access.");
    }
    if (!checks.some((result) => result.data === true)) {
      redirect("/workspace?error=module");
    }
  }
  return workspace;
}

/** Enforce an additional module for operations that require more than one module. */
export async function assertWorkspaceModule(
  supabase: SupabaseClient,
  tenantId: string,
  moduleCode: string,
) {
  const { data, error } = await supabase.rpc("tenant_has_module", {
    p_tenant_id: tenantId,
    p_module_code: moduleCode,
  });
  if (error) throw new Error("Unable to verify workspace module access.");
  if (data !== true) redirect("/workspace?error=module");
}
