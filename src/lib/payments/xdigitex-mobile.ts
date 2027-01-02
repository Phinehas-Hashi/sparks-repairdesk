import "server-only";
import { createClient } from "@supabase/supabase-js";

const API_BASE = "https://pay.xdigitex.space/api";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Payment service is not configured.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

function normalizePhone(value: string) {
  const digits = value.trim().replace(/[\\s()-]/g, "");
  if (/^0[17]\\d{8}$/.test(digits)) return `+254${digits.slice(1)}`;
  if (/^254[17]\\d{8}$/.test(digits)) return `+${digits}`;
  if (/^\\+254[17]\\d{8}$/.test(digits)) return digits;
  throw new Error("Enter a valid Kenyan M-Pesa number, e.g. 0712345678 or +254712345678.");
}

function appUrl() {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\\/$/, "");
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel}`;
  if (process.env.NODE_ENV === "development") return "http://localhost:3000";
  throw new Error("The application URL is not configured for payment callbacks.");
}

/**
 * Creates a fresh Xdigitex mobile-money STK request for an existing platform invoice.
 * The local payment attempt is linked to the provider reference before returning to
 * the browser. Provider callbacks are only hints; reconciliation re-reads provider status.
 */
export async function initiateXdigitexInvoicePayment(input: {
  invoiceId: string;
  tenantId: string;
  phone: string;
}) {
  const supabase = adminClient();
  const phone = normalizePhone(input.phone);
  const { data: invoice, error: invoiceError } = await supabase
    .from("platform_invoices")
    .select("id,tenant_id,invoice_number,total_amount,currency,status")
    .eq("id", input.invoiceId)
    .eq("tenant_id", input.tenantId)
    .maybeSingle();
  if (invoiceError || !invoice) throw new Error("Invoice not found.");
  if (!["issued", "partially_paid", "overdue"].includes(invoice.status)) throw new Error("This invoice is not open for payment.");
  const amount = Number(invoice.total_amount);
  const currency = String(invoice.currency ?? "").trim().toUpperCase();
  if (!Number.isFinite(amount) || amount < 10 || currency !== "KES") {
    throw new Error("Xdigitex mobile money requires a KES payment of at least KSh 10.");
  }

  const { data: attempts, error: attemptsError } = await supabase
    .from("platform_payment_attempts")
    .select("id,provider_reference,status,amount,currency")
    .eq("invoice_id", input.invoiceId)
    .eq("provider", "xdigitex_paylink")
    .in("status", ["created", "pending", "processing"])
    .order("created_at", { ascending: false })
    .limit(1);
  if (attemptsError) throw new Error("Unable to prepare the payment attempt.");
  let attempt = attempts?.[0];
  if (!attempt || attempt.provider_reference) {
    const { data: created, error: createError } = await supabase
      .from("platform_payment_attempts")
      .insert({
        invoice_id: input.invoiceId,
        provider: "xdigitex_paylink",
        idempotency_key: `xdigitex-mobile:${input.invoiceId}:${crypto.randomUUID()}`,
        amount,
        currency,
        status: "created",
      })
      .select("id,provider_reference,status,amount,currency")
      .single();
    if (createError || !created) throw new Error("Unable to create a new payment attempt.");
    attempt = created;
  }
  if (Number(attempt.amount) !== amount || String(attempt.currency).trim().toUpperCase() !== currency) {
    throw new Error("Payment attempt does not match the invoice.");
  }

  const key = process.env.XDITIGEX_API_KEY;
  if (!key) throw new Error("Xdigitex payment integration is not configured.");
  const response = await fetch(`${API_BASE}/payments/initiate`, {
    method: "POST",
    headers: {
      "X-API-Key": key,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      amount,
      currency: "KES",
      gateway: "mobile",
      phone,
      description: `Spark Fix invoice ${invoice.invoice_number}`,
      callback_url: `${appUrl()}/workspace/subscription?payment=return`,
      webhook_url: `${appUrl()}/api/webhooks/xdigitex`,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!response.ok || payload?.success !== true || typeof payload.reference !== "string" || !payload.reference) {
    const message = typeof payload?.message === "string" ? payload.message : "Xdigitex could not initiate the M-Pesa prompt.";
    throw new Error(message);
  }

  const reference = payload.reference;
  const { error: updateError } = await supabase
    .from("platform_payment_attempts")
    .update({ provider_reference: reference, status: "pending", updated_at: new Date().toISOString() })
    .eq("id", attempt.id)
    .is("provider_reference", null);
  if (updateError) throw new Error("The payment was initiated but could not be linked. Contact Spark Fix support with your Xdigitex receipt.");
  return { reference, message: typeof payload.message === "string" ? payload.message : "Check your phone for the M-Pesa payment prompt." };
}
