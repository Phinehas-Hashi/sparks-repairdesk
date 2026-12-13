"use server";

import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const categories = new Set(["general", "account_access", "technical", "billing", "data", "security"]);
const priorities = new Set(["low", "normal", "high", "urgent"]);
const statuses = new Set(["open", "in_progress", "waiting_customer", "resolved", "closed"]);

function requiredUuid(value: FormDataEntryValue | null, label: string) {
  const candidate = String(value ?? "").trim();
  if (!uuidPattern.test(candidate)) throw new Error(`Invalid ${label}.`);
  return candidate;
}

async function supportClient() {
  const db = await createClient();
  const {data: role, error} = await db.rpc("current_platform_operator_role");
  if (error || role !== "support") throw new Error("Support administrator access required");
  return db;
}

export async function createSupportCase(form: FormData) {
  const subject = String(form.get("subject") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const category = String(form.get("category") ?? "general");
  const priority = String(form.get("priority") ?? "normal");
  const tenant = String(form.get("tenant_id") ?? "").trim();

  if (subject.length < 3 || subject.length > 180) throw new Error("Subject must be between 3 and 180 characters.");
  if (description.length < 5 || description.length > 5000) throw new Error("Description must be between 5 and 5,000 characters.");
  if (!categories.has(category)) throw new Error("Invalid support category.");
  if (!priorities.has(priority)) throw new Error("Invalid support priority.");
  if (tenant && !uuidPattern.test(tenant)) throw new Error("Tenant ID must be a valid UUID.");

  const db = await supportClient();
  const {error} = await db.rpc("platform_support_case_create", {
    p_subject: subject,
    p_description: description,
    p_category: category,
    p_priority: priority,
    p_tenant_id: tenant || null,
  });
  if (error) throw new Error("Could not create support case.");
  revalidatePath("/admin/support");
}

export async function updateSupportCase(form: FormData) {
  const caseId = requiredUuid(form.get("case_id"), "case ID");
  const status = String(form.get("status") ?? "open");
  const priority = String(form.get("priority") ?? "normal");
  if (!statuses.has(status)) throw new Error("Invalid support status.");
  if (!priorities.has(priority)) throw new Error("Invalid support priority.");

  const db = await supportClient();
  const {error} = await db.rpc("platform_support_case_update", {
    p_case_id: caseId,
    p_status: status,
    p_priority: priority,
    p_assign_to_self: form.get("assign_to_self") === "on",
  });
  if (error) throw new Error("Could not update support case.");
  revalidatePath("/admin/support");
}

export async function addSupportNote(form: FormData) {
  const caseId = requiredUuid(form.get("case_id"), "case ID");
  const note = String(form.get("note") ?? "").trim();
  if (note.length < 1 || note.length > 3000) throw new Error("Internal notes must be between 1 and 3,000 characters.");

  const db = await supportClient();
  const {error} = await db.rpc("platform_support_case_add_note", {
    p_case_id: caseId,
    p_note: note,
  });
  if (error) throw new Error("Could not add internal note.");
  revalidatePath("/admin/support");
}
