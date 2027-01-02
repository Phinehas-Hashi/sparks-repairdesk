import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/firebase/workspace-context";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const [operatorResult, workspaceContext] = await Promise.all([
    supabase.rpc("current_platform_operator_role"),
    getWorkspaceContext(supabase),
  ]);
  const operatorRole = operatorResult.data;
  if (operatorRole === "owner") redirect("/founder");
  if (operatorRole === "support" || operatorRole === "billing") redirect("/admin");
  if (!workspaceContext.tenantId) redirect("/onboarding");
  return children;
}
