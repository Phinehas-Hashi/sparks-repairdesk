import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/firebase/workspace-context";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { tenantId } = await getWorkspaceContext(supabase);
  const { data: operatorRole } = await supabase.rpc("current_platform_operator_role");
  if (operatorRole === "owner") redirect("/founder");
  if (operatorRole === "support" || operatorRole === "billing") redirect("/admin");
  if (!tenantId) redirect("/onboarding");
  return children;
}
