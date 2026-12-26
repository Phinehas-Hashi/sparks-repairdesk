"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { hasWorkspaceCapability } from "@/lib/firebase/workspace-permissions";

/** Accept common Kenyan mobile formats without rewriting existing customer identifiers. */
function isValidKenyanMobile(value: string) {
  const trimmed = value.trim();
  if (!/^[+0-9\s().-]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  return /^(?:0[17]\d{8}|254[17]\d{8})$/.test(digits);
}

export async function createRepairTicket(formData: FormData) {
  const supabase = await createClient();
  const { userId, tenantId } = await getWorkspaceIdentity(supabase, ["repairs"]);

  const branchId = String(formData.get("branch_id") ?? "");
  let customerName = String(formData.get("customer_name") ?? "").trim();
  let customerPhone = String(formData.get("customer_phone") ?? "").trim();
  const customerId = String(formData.get("customer_id") ?? "").trim();
  if (customerId) {
    const { data: selectedCustomer, error: customerError } = await supabase.from("customers")
      .select("id,full_name,phone").eq("id", customerId).eq("tenant_id", tenantId).maybeSingle();
    if (customerError || !selectedCustomer) redirect("/workspace/repairs?error=customer");
    customerName = selectedCustomer.full_name;
    customerPhone = selectedCustomer.phone;
  }
  const deviceType = String(formData.get("device_type") ?? "").trim();
  const brand = String(formData.get("brand") ?? "").trim();
  const model = String(formData.get("model") ?? "").trim();
  const serial = String(formData.get("serial_or_imei") ?? "").trim();
  const fault = String(formData.get("reported_fault") ?? "").trim();
  const condition = String(formData.get("device_condition") ?? "").trim();
  const accessories = String(formData.get("accessories") ?? "").trim();

  if (!branchId || customerName.length < 2 || !isValidKenyanMobile(customerPhone) || deviceType.length < 2 || fault.length < 3) {
    redirect("/workspace/repairs?error=validation");
  }

  const { error } = await supabase.rpc("create_repair_ticket", {
    p_tenant_id: tenantId,
    p_branch_id: branchId,
    p_customer_name: customerName,
    p_customer_phone: customerPhone,
    p_device_type: deviceType,
    p_brand: brand,
    p_model: model,
    p_serial_or_imei: serial,
    p_reported_fault: fault,
    p_device_condition: condition,
    p_accessories: accessories,
  });

  if (error) {
    console.error("[repairs] create ticket failed", { code: error.code, message: error.message, details: error.details, hint: error.hint });
    const message = error.message.toLowerCase();
    const reason = error.code === "42501" ? "access" : message.includes("customer") ? "customer" : message.includes("branch") ? "branch" : message.includes("device") || message.includes("fault") ? "validation" : "save";
    redirect(`/workspace/repairs?error=${reason}`);
  }

  revalidatePath("/workspace/repairs");
  revalidatePath("/workspace");
  redirect("/workspace/repairs?created=1");
}


export async function updateRepairTicket(formData: FormData) {
  const supabase = await createClient();
  const { userId, tenantId, role } = await getWorkspaceIdentity(supabase, ["repairs"]);

  const ticketId = String(formData.get("ticket_id") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(ticketId)) redirect("/workspace/repairs?error=access");

  // Server actions are callable without rendering the detail page. Re-check the
  // ticket's branch and the caller's membership before accepting any mutation.
  const { data: currentTicket, error: ticketError } = await supabase.from("repair_tickets")
    .select("id,branch_id,assigned_to,status").eq("id", ticketId).eq("tenant_id", tenantId).maybeSingle();
  if (ticketError || !currentTicket) redirect("/workspace/repairs?error=access");

  if (!["owner", "admin"].includes(role)) {
    const { data: membership, error: membershipError } = await supabase.from("branch_memberships")
      .select("user_id").eq("tenant_id", tenantId).eq("branch_id", currentTicket.branch_id)
      .eq("user_id", userId).maybeSingle();
    if (membershipError || !membership) redirect(`/workspace/repairs/${ticketId}?error=access`);
  }

  const isAssignedTechnician = role === "technician" && currentTicket.assigned_to === userId;
  const actionCapability: Record<string, boolean> = {
    assign: hasWorkspaceCapability(role, "repair.assign"),
    begin_diagnosis: hasWorkspaceCapability(role, "repair.work"),
    save_diagnosis: isAssignedTechnician,
    submit_estimate: hasWorkspaceCapability(role, "repair.customer_approval"),
    approve_start: hasWorkspaceCapability(role, "repair.customer_approval"),
    decline: hasWorkspaceCapability(role, "repair.customer_approval"),
    parts_received: hasWorkspaceCapability(role, "repair.work"),
    submit_qc: hasWorkspaceCapability(role, "repair.work"),
    qc_pass: hasWorkspaceCapability(role, "repair.work"),
    qc_fail: hasWorkspaceCapability(role, "repair.work"),
    collect: hasWorkspaceCapability(role, "repair.collect"),
    cancel: hasWorkspaceCapability(role, "repair.close"),
    unrepairable: hasWorkspaceCapability(role, "repair.assign"),
    set_warranty: hasWorkspaceCapability(role, "repair.assign"),
  };
  if (!actionCapability[action] || (["begin_diagnosis", "parts_received", "submit_qc", "qc_pass", "qc_fail"].includes(action) && role === "technician" && !isAssignedTechnician)) {
    redirect(`/workspace/repairs/${ticketId}?error=access`);
  }

  const patch: Record<string, string | number | boolean | null> = {};
  const diagnosis = String(formData.get("diagnosis") ?? "").trim();
  const estimateRaw = String(formData.get("estimate_amount") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();

  switch (action) {
    case "assign":
      patch.assigned_to = String(formData.get("assigned_to") ?? "") || null;
      break;
    case "begin_diagnosis":
      patch.status = "diagnosing";
      break;
    case "save_diagnosis":
      if (!diagnosis) redirect(`/workspace/repairs/${ticketId}?error=diagnosis`);
      patch.diagnosis = diagnosis;
      break;
    case "submit_estimate": {
      const estimate = Number(estimateRaw);
      if (!Number.isFinite(estimate) || estimate < 0) redirect(`/workspace/repairs/${ticketId}?error=estimate`);
      if (!diagnosis) redirect(`/workspace/repairs/${ticketId}?error=diagnosis`);
      patch.diagnosis = diagnosis;
      patch.estimate_amount = estimate;
      patch.status = "awaiting_approval";
      break;
    }
    case "approve_start": {
      const method = String(formData.get("approval_method") ?? "");
      if (!["in_person","phone","whatsapp","sms","written"].includes(method)) redirect(`/workspace/repairs/${ticketId}?error=approval-method`);
      patch.approved_at = new Date().toISOString();
      patch.approved_by = userId;
      patch.approval_method = method;
      patch.approval_note = String(formData.get("approval_note") ?? "").trim();
      patch.status = formData.get("requires_parts") === "yes" ? "awaiting_parts" : "in_repair";
      break;
    }
    case "decline":
      patch.status = "declined";
      break;
    case "parts_received":
      patch.status = "in_repair";
      break;
    case "submit_qc":
      patch.status = "quality_check";
      break;
    case "qc_pass":
      if (!note) redirect(`/workspace/repairs/${ticketId}?error=qc-notes`);
      patch.quality_check_passed = true;
      patch.quality_check_notes = note;
      patch.status = "ready";
      break;
    case "qc_fail":
      if (!note) redirect(`/workspace/repairs/${ticketId}?error=qc-notes`);
      patch.quality_check_passed = false;
      patch.quality_check_notes = note;
      patch.status = "in_repair";
      break;
    case "collect":
      patch.status = "collected";
      break;
    case "cancel":
      patch.status = "cancelled";
      break;
    case "unrepairable":
      patch.status = "unrepairable";
      break;
    case "set_warranty": {
      const days = Number(formData.get("warranty_days"));
      if (!Number.isInteger(days) || days < 0 || days > 3650) redirect(`/workspace/repairs/${ticketId}?error=warranty`);
      patch.warranty_days = days;
      break;
    }
    default:
      redirect(`/workspace/repairs/${ticketId}?error=action`);
  }

  const { error } = await supabase.from("repair_tickets").update(patch as never)
    .eq("id", ticketId).eq("tenant_id", tenantId).select("id").single();
  if (error) redirect(`/workspace/repairs/${ticketId}?error=${error.code === "42501" ? "access" : "transition"}`);

  revalidatePath("/workspace/repairs");
  revalidatePath(`/workspace/repairs/${ticketId}`);
  if (action === "collect") redirect(`/workspace/repairs/${ticketId}/receipt`);
  redirect(`/workspace/repairs/${ticketId}?updated=1`);
}
