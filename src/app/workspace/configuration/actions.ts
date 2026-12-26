"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";

const validTypes = ["repair_shop", "retail_shop", "electronics_shop"];
const validModules = ["repairs", "retail", "electronics"];

export async function configureWorkspace(formData: FormData) {
  const supabase = await createClient();
  const { tenantId, role } = await getWorkspaceIdentity(supabase);
  if (role !== "owner") redirect("/workspace");

  const businessType = String(formData.get("business_type") ?? "");
  const enabledModules = [...new Set(formData.getAll("modules").map(String))];
  if (!validTypes.includes(businessType) || !enabledModules.length
      || enabledModules.some((module) => !validModules.includes(module))) {
    redirect("/workspace/configuration?error=validation");
  }

  const { error } = await supabase.rpc("configure_repairdesk_workspace", {
    p_tenant_id: tenantId,
    p_business_type: businessType,
    p_enabled_modules: enabledModules,
  });
  if (error) redirect("/workspace/configuration?error=save");

  revalidatePath("/workspace");
  revalidatePath("/workspace/configuration");
  redirect("/workspace/configuration?saved=1");
}
