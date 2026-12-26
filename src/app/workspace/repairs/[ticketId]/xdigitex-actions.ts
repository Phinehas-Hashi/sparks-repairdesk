"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { hasWorkspaceCapability } from "@/lib/firebase/workspace-permissions";
import { reconcileXdigitexPayment } from "@/lib/payments/xdigitex";

function normalizeKenyanPhone(input: string) {
  const digits = input.replace(/[\\s()-]/g, "");
  if (/^0[17]\\d{8}$/.test(digits)) return `+254${digits.slice(1)}`;
  if (/^254[17]\\d{8}$/.test(digits)) return `+${digits}`;
  if (/^\\+254[17]\\d{8}$/.test(digits)) return digits;
  return null;
}

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Payment integration is not configured.");
  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function appBaseUrl() {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\\/$/, "");
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (host) return `https://${host}`;
  throw new Error("The application URL is not configured.");
}

export async function initiateXdigitexRepairPayment(formData: FormData) {
  const supabase = await createClient();
  const { userId, tenantId, role } = await getWorkspaceIdentity(supabase, ["repairs"]);
  const ticketId = String(formData.get("ticket_id") ?? "");
  const amount = Number(formData.get("amount"));
  const phone = normalizeKenyanPhone(String(formData.get("phone") ?? ""));
  if (!hasWorkspaceCapability(role, "repair.payment.record") || !/^[0-9a-f-]{36}$/i.test(ticketId)) {
    redirect("/workspace/repairs?error=access");
  }
  if (!phone || !Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
    redirect(`/workspace/repairs/${ticketId}?error=xdigitex-input`);
  }

  const [{ data: ticket }, { data: payments }] = await Promise.all([
    supabase.from("repair_tickets").select("id,tenant_id,branch_id,ticket_number,status,estimate_amount")
      .eq("id", ticketId).eq("tenant_id", tenantId).maybeSingle(),
    supabase.from("repair_payments").select("amount").eq("tenant_id", tenantId).eq("repair_ticket_id", ticketId),
  ]);
  if (!ticket || !["ready", "collected"].includes(ticket.status) || ticket.estimate_amount === null) {
    redirect(`/workspace/repairs/${ticketId}?error=xdigitex-ticket`);
  }
  const paid = (payments ?? []).reduce((sum, payment) => sum + Number(payment.amount), 0);
  const balance = Math.max(0, Number(ticket.estimate_amount) - paid);
  if (amount > balance || balance <= 0) redirect(`/workspace/repairs/${ticketId}?error=xdigitex-balance`);

  const admin = adminClient();
  const { data: intent, error: insertError } = await admin.from("repair_payment_intents").insert({
    tenant_id: tenantId, branch_id: ticket.branch_id, repair_ticket_id: ticketId,
    amount, phone, created_by: userId, status: "initiating",
  }).select("id").single();
  if (insertError || !intent) redirect(`/workspace/repairs/${ticketId}?error=xdigitex-initiation`);

  try {
    const key = process.env.XDITIGEX_API_KEY;
    if (!key) throw new Error("Xdigitex API key is missing.");
    const baseUrl = appBaseUrl();
    const response = await fetch("https://pay.xdigitex.space/api/payments/initiate", {
      method: "POST",
      headers: { "X-API-Key": key, "Content-Type": "application/json", Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        amount, currency: "KES", gateway: "mobile", phone,
        description: `Spark Fix repair ${ticket.ticket_number}`,
        callback_url: `${baseUrl}/workspace/repairs/${ticketId}`,
        webhook_url: `${baseUrl}/api/webhooks/xdigitex`,
      }),
    });
    const payload = await response.json() as Record<string, unknown>;
    const data = (payload.data && typeof payload.data === "object" ? payload.data : payload) as Record<string, unknown>;
    const reference = typeof data.reference === "string" ? data.reference : "";
    if (!response.ok || payload.success !== true || !reference || reference.length > 180) {
      await admin.from("repair_payment_intents").update({
        status: "failed", failure_reason: "Provider did not accept the payment request.", updated_at: new Date().toISOString(),
      }).eq("id", intent.id);
      redirect(`/workspace/repairs/${ticketId}?error=xdigitex-initiation`);
    }
    const { error: updateError } = await admin.from("repair_payment_intents").update({
      provider_reference: reference, status: "pending", updated_at: new Date().toISOString(),
    }).eq("id", intent.id);
    if (updateError) throw new Error("Unable to store provider reference.");
  } catch {
    await admin.from("repair_payment_intents").update({
      status: "failed", failure_reason: "Payment initiation could not be completed.", updated_at: new Date().toISOString(),
    }).eq("id", intent.id);
    redirect(`/workspace/repairs/${ticketId}?error=xdigitex-initiation`);
  }
  revalidatePath(`/workspace/repairs/${ticketId}`);
  redirect(`/workspace/repairs/${ticketId}?updated=xdigitex-pending`);
}

export async function refreshXdigitexRepairPayment(formData: FormData) {
  const supabase = await createClient();
  const { tenantId, role } = await getWorkspaceIdentity(supabase, ["repairs"]);
  const ticketId = String(formData.get("ticket_id") ?? "");
  const intentId = String(formData.get("intent_id") ?? "");
  if (!hasWorkspaceCapability(role, "repair.payment.record") ||
      !/^[0-9a-f-]{36}$/i.test(ticketId) || !/^[0-9a-f-]{36}$/i.test(intentId)) {
    redirect("/workspace/repairs?error=access");
  }
  const { data: intent } = await supabase.from("repair_payment_intents")
    .select("provider_reference").eq("id", intentId).eq("tenant_id", tenantId)
    .eq("repair_ticket_id", ticketId).maybeSingle();
  if (!intent?.provider_reference) redirect(`/workspace/repairs/${ticketId}?error=xdigitex-pending`);
  try {
    await reconcileXdigitexPayment(intent.provider_reference);
  } catch {
    redirect(`/workspace/repairs/${ticketId}?error=xdigitex-check`);
  }
  revalidatePath(`/workspace/repairs/${ticketId}`);
  redirect(`/workspace/repairs/${ticketId}?updated=xdigitex-status`);
}
