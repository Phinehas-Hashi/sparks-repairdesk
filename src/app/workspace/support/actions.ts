"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";

export async function createBusinessSupportRequest(formData: FormData) {
  const subject = String(formData.get("subject") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "general");
  if (subject.length < 3 || subject.length > 180 || description.length < 5 || description.length > 5000) {
    redirect("/workspace/support?error=validation");
  }

  const supabase = await createClient();
  const { tenantId } = await getWorkspaceIdentity(supabase);
  const { error } = await supabase.rpc("tenant_support_case_create", {
    p_tenant_id: tenantId,
    p_subject: subject,
    p_description: description,
    p_category: category,
  });
  if (error) redirect("/workspace/support?error=save");

  revalidatePath("/workspace/support");
  redirect("/workspace/support?created=1");
}
