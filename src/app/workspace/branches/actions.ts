"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { hasWorkspaceCapability } from "@/lib/firebase/workspace-permissions";

export async function createBranch(formData: FormData) {
  const supabase = await createClient();
  const { tenantId, role } = await getWorkspaceIdentity(supabase);
  if (!hasWorkspaceCapability(role, "branch.manage")) redirect("/workspace/branches?error=access");
  const name = String(formData.get("name") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  if (!name || !code) throw new Error("Branch name and code are required.");
  const { error } = await supabase.rpc("create_tenant_branch", {
    p_tenant_id: tenantId, p_name: name, p_code: code, p_phone: phone || null, p_email: email || null, p_address: address || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/workspace/branches");
  redirect("/workspace/branches?created=1");
}
