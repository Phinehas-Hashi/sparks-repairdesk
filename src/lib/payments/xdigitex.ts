import "server-only";
import { createClient } from "@supabase/supabase-js";

const API_BASE = "https://pay.xdigitex.space/api";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Payment verification is not configured.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function apiKey() {
  const key = process.env.XDITIGEX_API_KEY;
  if (!key) throw new Error("Xdigitex payment integration is not configured.");
  return key;
}

export async function reconcileXdigitexPayment(reference: string) {
  if (!reference || reference.length > 180) throw new Error("Invalid payment reference.");
  const response = await fetch(`${API_BASE}/payments/${encodeURIComponent(reference)}/status`, {
    method: "GET",
    headers: { "X-API-Key": apiKey(), Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Xdigitex status check failed (${response.status}).`);
  const payload = await response.json() as Record<string, unknown>;
  const data = (payload.data && typeof payload.data === "object" ? payload.data : payload) as Record<string, unknown>;
  const providerReference = String(data.reference ?? "");
  const status = String(data.status ?? "").toLowerCase();
  const amount = Number(data.amount);
  const currency = String(data.currency ?? "").toUpperCase();

  if (providerReference !== reference) throw new Error("Provider reference mismatch.");
  const supabase = adminClient();
  if (status === "completed" || status === "failed" || status === "cancelled" || status === "expired") {
    const { data: paymentId, error } = await supabase.rpc("finalize_xdigitex_repair_payment", {
      p_reference: reference,
      p_status: status,
      p_amount: Number.isFinite(amount) ? amount : null,
      p_currency: currency,
    });
    if (error) throw new Error("Verified payment could not be finalized.");
    return { status, paymentId: paymentId as string | null };
  }

  if (!["pending", "processing"].includes(status)) throw new Error("Unrecognized provider payment status.");
  const { error } = await supabase.from("repair_payment_intents")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("provider", "xdigitex").eq("provider_reference", reference)
    .in("status", ["initiating", "pending", "processing"]);
  if (error) throw new Error("Unable to update payment status.");
  return { status, paymentId: null };
}
