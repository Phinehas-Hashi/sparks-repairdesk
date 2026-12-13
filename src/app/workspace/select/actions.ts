"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ACTIVE_WORKSPACE_COOKIE } from "@/lib/firebase/workspace-context";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";

export async function selectWorkspace(formData: FormData) {
  const tenantId = String(formData.get("tenant_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(tenantId)) redirect("/workspace/select?error=invalid");

  const supabase = await createClient();
  const { userId } = await getWorkspaceIdentity(supabase);
  const { data: membership, error } = await supabase
    .from("tenant_members")
    .select("tenant_id")
    .eq("tenant_id", tenantId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();

  if (error || !membership) redirect("/workspace/select?error=unavailable");

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_WORKSPACE_COOKIE, tenantId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/workspace");
}
