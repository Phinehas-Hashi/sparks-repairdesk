import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";

export const ACTIVE_WORKSPACE_COOKIE = "repairdesk_workspace_id";

export async function getWorkspaceContext(supabase: SupabaseClient) {
  const firebaseUser = await getVerifiedFirebaseUser();
  if (!firebaseUser) redirect("/login");

  const { data: userId, error: identityError } = await supabase.rpc("provision_firebase_identity", {
    p_display_name: firebaseUser.name ?? null,
  });
  if (identityError || !userId) redirect("/login?error=identity");

  const { data: memberships, error } = await supabase
    .from("tenant_members")
    .select("tenant_id,role,tenants(id,name,business_type,workspace_configuration_status)")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: true });

  if (error) throw new Error("Unable to load your business workspaces.");
  const active = memberships ?? [];
  if (active.length === 0) redirect("/onboarding");

  const cookieStore = await cookies();
  const savedId = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value;
  const selected = active.find((membership) => membership.tenant_id === savedId);

  if (selected) {
    return { firebaseUser, userId, tenantId: selected.tenant_id as string, role: selected.role as string, tenant: selected.tenants };
  }

  if (active.length === 1) {
    const only = active[0];
    return { firebaseUser, userId, tenantId: only.tenant_id as string, role: only.role as string, tenant: only.tenants };
  }

  redirect("/workspace/select");
}
