"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/firebase/workspace-context";

export async function clockIn(formData: FormData) {
  const supabase = await createClient(); const { tenantId } = await getWorkspaceContext(supabase);
  const { error } = await supabase.rpc("staff_clock_in", { p_tenant_id: tenantId, p_branch_id: String(formData.get("branch_id") ?? ""), p_note: String(formData.get("note") ?? "") || null });
  if (error) throw new Error(error.message); revalidatePath("/workspace/staff");
}
export async function clockOut(formData: FormData) {
  const supabase = await createClient(); const { tenantId } = await getWorkspaceContext(supabase);
  const { error } = await supabase.rpc("staff_clock_out", { p_tenant_id: tenantId, p_attendance_id: String(formData.get("attendance_id") ?? ""), p_note: String(formData.get("note") ?? "") || null });
  if (error) throw new Error(error.message); revalidatePath("/workspace/staff");
}
export async function createTask(formData: FormData) {
  const supabase = await createClient(); const { tenantId } = await getWorkspaceContext(supabase);
  const dueRaw = String(formData.get("due_at") ?? "");
  const dueAt = dueRaw ? new Date(dueRaw + (dueRaw.length === 16 ? ":00+03:00" : "")).toISOString() : null;
  const { error } = await supabase.rpc("create_staff_task", {
    p_tenant_id: tenantId, p_branch_id: String(formData.get("branch_id") ?? ""),
    p_assigned_to: String(formData.get("assigned_to") ?? ""), p_title: String(formData.get("title") ?? ""),
    p_description: String(formData.get("description") ?? "") || null, p_priority: String(formData.get("priority") ?? "normal"),
    p_due_at: dueAt,
  });
  if (error) throw new Error(error.message); revalidatePath("/workspace/staff");
}
export async function updateTaskStatus(formData: FormData) {
  const supabase = await createClient(); const { tenantId } = await getWorkspaceContext(supabase);
  const { error } = await supabase.rpc("update_staff_task_status", { p_tenant_id: tenantId, p_task_id: String(formData.get("task_id") ?? ""), p_status: String(formData.get("status") ?? "") });
  if (error) throw new Error(error.message); revalidatePath("/workspace/staff");
}

export async function updateStaffAccess(formData: FormData) {
  const supabase = await createClient(); const { tenantId } = await getWorkspaceContext(supabase);
  const { error } = await supabase.rpc("update_staff_member_access", {
    p_tenant_id: tenantId,
    p_user_id: String(formData.get("user_id") ?? ""),
    p_role: String(formData.get("role") ?? ""),
    p_branch_ids: formData.getAll("branch_ids").map(String),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/workspace/staff");
  revalidatePath("/workspace/team");
}
