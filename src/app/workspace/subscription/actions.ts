"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";

export async function requestSubscriptionChange(formData: FormData) {
  const supabase = await createClient();
  const { tenantId } = await getWorkspaceIdentity(supabase);
  const versionId = String(formData.get("plan_version_id") ?? "");
  const interval = String(formData.get("billing_interval") ?? "month");
  if (!versionId || !["month","year"].includes(interval)) throw new Error("Select a valid package and billing interval.");
  const { error } = await supabase.rpc("request_tenant_subscription_change", {
    p_tenant_id: tenantId, p_plan_version_id: versionId, p_billing_interval: interval,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/workspace/subscription");
  redirect("/workspace/subscription?requested=1");
}
