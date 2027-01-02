import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/firebase/workspace-context";
import WorkspaceSectionShellClient from "./workspace-section-shell-client";

export default async function WorkspaceSectionShell({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { tenantId, userId, role } = await getWorkspaceContext(supabase);
  const codes = ["repairs", "retail", "electronics"] as const;
  const [checks, notificationResult] = await Promise.all([
    Promise.all(codes.map((moduleCode) =>
      supabase.rpc("tenant_has_module", { p_tenant_id: tenantId, p_module_code: moduleCode })
    )),
    supabase.from("business_notifications").select("id", { count: "exact", head: true })
      .eq("tenant_id", tenantId).eq("recipient_user_id", userId)
      .is("read_at", null).is("archived_at", null),
  ]);
  if (checks.some((result) => result.error) || notificationResult.error) {
    throw new Error("Unable to load workspace navigation and notification state.");
  }
  const enabledModules = codes.filter((_, index) => checks[index].data === true);
  const unreadCount = notificationResult.count ?? 0;
  return <WorkspaceSectionShellClient enabledModules={enabledModules} unreadCount={unreadCount ?? 0} canConfigure={role === "owner"}>{children}</WorkspaceSectionShellClient>;
}
