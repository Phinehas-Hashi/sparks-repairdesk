import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/firebase/workspace-context";
import WorkspaceSectionShellClient from "./workspace-section-shell-client";

export default async function WorkspaceSectionShell({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { tenantId } = await getWorkspaceContext(supabase);
  const codes = ["repairs", "retail", "electronics"] as const;
  const checks = await Promise.all(codes.map((moduleCode) =>
    supabase.rpc("tenant_has_module", { p_tenant_id: tenantId, p_module_code: moduleCode })
  ));
  if (checks.some((result) => result.error)) {
    throw new Error("Unable to load workspace module navigation.");
  }
  const enabledModules = codes.filter((_, index) => checks[index].data === true);
  return <WorkspaceSectionShellClient enabledModules={enabledModules}>{children}</WorkspaceSectionShellClient>;
}
