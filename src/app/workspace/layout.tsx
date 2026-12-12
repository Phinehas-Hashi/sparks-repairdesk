import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await getVerifiedFirebaseUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const { data: appUserId, error } = await supabase.rpc("provision_firebase_identity", {
    p_display_name: user.name ?? null,
  });
  if (error || !appUserId) redirect("/login?error=identity");
  const { data: operatorRole } = await supabase.rpc("current_platform_operator_role");
  if (operatorRole === "owner") redirect("/founder");
  if (operatorRole === "support" || operatorRole === "billing") redirect("/admin");
  const { data: memberships } = await supabase
    .from("tenant_members").select("tenant_id").eq("user_id", appUserId).eq("status", "active").limit(1);
  if (!memberships?.length) redirect("/onboarding");
  return children;
}
