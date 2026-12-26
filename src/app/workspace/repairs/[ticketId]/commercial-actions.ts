"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { hasWorkspaceCapability } from "@/lib/firebase/workspace-permissions";

export async function recordRepairPayment(formData: FormData) {
  const supabase = await createClient();
  const { tenantId, role } = await getWorkspaceIdentity(supabase, ["repairs"]);
  if (!hasWorkspaceCapability(role, "repair.payment.record")) {
    redirect("/workspace/repairs?error=access");
  }
  const ticketId = String(formData.get("ticket_id") ?? "");
  const amount = Number(formData.get("amount"));
  const method = String(formData.get("method") ?? "");
  const reference = String(formData.get("reference") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || !Number.isFinite(amount) || amount <= 0 ||
    !["cash","mpesa","card","bank_transfer"].includes(method) || reference.length > 120 || notes.length > 1000) {
    redirect(`/workspace/repairs/${ticketId}?error=payment`);
  }
  const { error } = await supabase.rpc("record_repair_payment", {
    p_tenant_id: tenantId, p_ticket_id: ticketId, p_amount: amount,
    p_method: method, p_reference: reference || null, p_notes: notes || null,
  });
  if (error) redirect(`/workspace/repairs/${ticketId}?error=payment`);
  revalidatePath(`/workspace/repairs/${ticketId}`);
  revalidatePath(`/workspace/repairs/${ticketId}/receipt`);
  redirect(`/workspace/repairs/${ticketId}?updated=payment`);
}

export async function submitWarrantyClaim(formData: FormData) {
  const supabase = await createClient();
  const { tenantId, role } = await getWorkspaceIdentity(supabase, ["repairs"]);
  if (!hasWorkspaceCapability(role, "repair.warranty.submit")) {
    redirect("/workspace/repairs?error=access");
  }
  const ticketId = String(formData.get("ticket_id") ?? "");
  const description = String(formData.get("description") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || description.length < 5 || description.length > 2000) {
    redirect(`/workspace/repairs/${ticketId}?error=warranty-claim`);
  }
  const { error } = await supabase.rpc("submit_repair_warranty_claim", {
    p_tenant_id: tenantId, p_ticket_id: ticketId, p_description: description,
  });
  if (error) redirect(`/workspace/repairs/${ticketId}?error=warranty-claim`);
  revalidatePath(`/workspace/repairs/${ticketId}`);
  redirect(`/workspace/repairs/${ticketId}?updated=warranty-claim`);
}

export async function updateWarrantyClaim(formData: FormData) {
  const supabase = await createClient();
  const { tenantId, role } = await getWorkspaceIdentity(supabase, ["repairs"]);
  if (!hasWorkspaceCapability(role, "repair.warranty.review")) {
    redirect("/workspace/repairs?error=access");
  }
  const ticketId = String(formData.get("ticket_id") ?? "");
  const claimId = String(formData.get("claim_id") ?? "");
  const action = String(formData.get("action") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const resolutionType = String(formData.get("resolution_type") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || !/^[0-9a-f-]{36}$/i.test(claimId) ||
    !["approve","reject","start","resolve"].includes(action) || note.length > 1000 ||
    (action === "resolve" && !["repair","replacement","refund","no_fault_found","other"].includes(resolutionType)) ||
    (action !== "resolve" && resolutionType !== "")) {
    redirect(`/workspace/repairs/${ticketId}?error=warranty-claim`);
  }
  const { error } = await supabase.rpc("update_repair_warranty_claim", {
    p_tenant_id: tenantId, p_claim_id: claimId, p_action: action, p_note: note || null,
    p_resolution_type: action === "resolve" ? resolutionType : null,
  });
  if (error) redirect(`/workspace/repairs/${ticketId}?error=warranty-claim`);
  revalidatePath(`/workspace/repairs/${ticketId}`);
  redirect(`/workspace/repairs/${ticketId}?updated=warranty-claim`);
}
