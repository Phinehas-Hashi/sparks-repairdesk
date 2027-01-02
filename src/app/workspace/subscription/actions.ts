"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { initiateXdigitexInvoicePayment } from "@/lib/payments/xdigitex-mobile";
import { reconcileXdigitexPayment } from "@/lib/payments/xdigitex";

function readPhone(formData: FormData) {
  const phone = String(formData.get("phone") ?? "").trim();
  if (!phone) throw new Error("Enter the M-Pesa phone number to receive the payment prompt.");
  return phone;
}

export async function startSubscriptionCheckout(formData: FormData) {
  const db = await createClient();
  const { tenantId, role } = await getWorkspaceIdentity(db);
  if (!["owner", "admin"].includes(role)) throw new Error("Business owner access required.");
  const versionId = String(formData.get("plan_version_id") ?? "");
  const interval = String(formData.get("billing_interval") ?? "month");
  const phone = readPhone(formData);
  if (!/^[0-9a-f-]{36}$/i.test(versionId) || !["month", "year"].includes(interval)) throw new Error("Select a valid package and billing interval.");
  const { data, error } = await db.rpc("create_xdigitex_subscription_checkout", { p_tenant_id: tenantId, p_plan_version_id: versionId, p_billing_interval: interval });
  if (error) throw new Error(error.message);
  const invoiceId = (data as { invoice_id?: string } | null)?.invoice_id;
  if (!invoiceId) throw new Error("The subscription invoice could not be created.");
  const result = await initiateXdigitexInvoicePayment({ invoiceId, tenantId, phone });
  try { await reconcileXdigitexPayment(result.reference); } catch { /* The webhook or a later retry will reconcile it. */ }
  revalidatePath("/workspace/subscription");
  redirect(`/workspace/subscription?payment=prompt&invoiceId=${invoiceId}`);
}

export async function startAddonCheckout(formData: FormData) {
  const db = await createClient();
  const { tenantId, role } = await getWorkspaceIdentity(db);
  if (!["owner", "admin"].includes(role)) throw new Error("Business owner access required.");
  const priceId = String(formData.get("addon_price_id") ?? "");
  const quantity = Number(formData.get("quantity") ?? 1);
  const phone = readPhone(formData);
  if (!/^[0-9a-f-]{36}$/i.test(priceId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new Error("Select a valid add-on and quantity.");
  const { data, error } = await db.rpc("create_xdigitex_addon_checkout", { p_tenant_id: tenantId, p_addon_price_id: priceId, p_quantity: quantity });
  if (error) throw new Error(error.message);
  const invoiceId = (data as { invoice_id?: string } | null)?.invoice_id;
  if (!invoiceId) throw new Error("The add-on invoice could not be created.");
  const result = await initiateXdigitexInvoicePayment({ invoiceId, tenantId, phone });
  try { await reconcileXdigitexPayment(result.reference); } catch { /* The webhook or a later retry will reconcile it. */ }
  revalidatePath("/workspace/subscription");
  redirect(`/workspace/subscription?payment=prompt&invoiceId=${invoiceId}`);
}

export async function startInvoicePayment(formData: FormData) {
  const db = await createClient();
  const { tenantId, role } = await getWorkspaceIdentity(db);
  if (!["owner", "admin"].includes(role)) throw new Error("Business owner access required.");
  const invoiceId = String(formData.get("invoice_id") ?? "");
  const phone = readPhone(formData);
  if (!/^[0-9a-f-]{36}$/i.test(invoiceId)) throw new Error("Select a valid invoice.");
  const result = await initiateXdigitexInvoicePayment({ invoiceId, tenantId, phone });
  try { await reconcileXdigitexPayment(result.reference); } catch { /* The webhook or a later retry will reconcile it. */ }
  revalidatePath("/workspace/subscription");
  redirect(`/workspace/subscription?payment=prompt&invoiceId=${invoiceId}`);
}
