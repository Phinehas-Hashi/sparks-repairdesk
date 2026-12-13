"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";

export async function createCustomer(formData: FormData) {
  const supabase = await createClient();
  const { userId } = await getWorkspaceIdentity(supabase);
  const { data: membership, error: membershipError } = await supabase
    .from("tenant_members").select("tenant_id")
    .eq("user_id", userId).eq("status", "active").limit(1).maybeSingle();
  if (membershipError || !membership) redirect("/onboarding");

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const notes = String(formData.get("notes") ?? "").trim();
  if (fullName.length < 2 || fullName.length > 120 || phone.length < 7 || phone.length > 24 ||
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || notes.length > 1000) {
    redirect("/workspace/customers?error=validation");
  }

  const { data: existing } = await supabase.from("customers").select("id")
    .eq("tenant_id", membership.tenant_id).eq("phone", phone).maybeSingle();
  if (existing) redirect("/workspace/customers?error=duplicate");

  const { error } = await supabase.from("customers").insert({
    tenant_id: membership.tenant_id, full_name: fullName, phone,
    email: email || null, notes: notes || null,
  });
  if (error) redirect("/workspace/customers?error=save");
  revalidatePath("/workspace/customers");
  revalidatePath("/workspace");
  redirect("/workspace/customers?created=1");
}
