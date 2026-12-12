"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createRepairTicket(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership, error: membershipError } = await supabase
    .from("tenant_members")
    .select("tenant_id")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (membershipError || !membership) {
    redirect("/onboarding");
  }

  const branchId = String(formData.get("branch_id") ?? "");
  const customerName = String(formData.get("customer_name") ?? "").trim();
  const customerPhone = String(formData.get("customer_phone") ?? "").trim();
  const deviceType = String(formData.get("device_type") ?? "").trim();
  const brand = String(formData.get("brand") ?? "").trim();
  const model = String(formData.get("model") ?? "").trim();
  const serial = String(formData.get("serial_or_imei") ?? "").trim();
  const fault = String(formData.get("reported_fault") ?? "").trim();
  const condition = String(formData.get("device_condition") ?? "").trim();
  const accessories = String(formData.get("accessories") ?? "").trim();

  if (!branchId || customerName.length < 2 || customerPhone.length < 7 || deviceType.length < 2 || fault.length < 3) {
    redirect("/workspace/repairs?error=validation");
  }

  const { error } = await supabase.rpc("create_repair_ticket", {
    p_tenant_id: membership.tenant_id,
    p_branch_id: branchId,
    p_customer_name: customerName,
    p_customer_phone: customerPhone,
    p_device_type: deviceType,
    p_brand: brand || null,
    p_model: model || null,
    p_serial_or_imei: serial || null,
    p_reported_fault: fault,
    p_device_condition: condition || null,
    p_accessories: accessories || null,
  });

  if (error) {
    const reason = error.code === "42501" ? "access" : "save";
    redirect(`/workspace/repairs?error=${reason}`);
  }

  revalidatePath("/workspace/repairs");
  revalidatePath("/workspace");
  redirect("/workspace/repairs?created=1");
}
