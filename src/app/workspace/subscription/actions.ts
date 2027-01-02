"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {getWorkspaceIdentity} from "@/lib/firebase/workspace-identity";
import {reconcileXdigitexPayment} from "@/lib/payments/xdigitex";

export async function startSubscriptionCheckout(formData:FormData){
 const db=await createClient(); const {tenantId,role}=await getWorkspaceIdentity(db);
 if(!["owner","admin"].includes(role)) throw new Error("Business owner access required.");
 const versionId=String(formData.get("plan_version_id")??""); const interval=String(formData.get("billing_interval")??"month");
 if(!/^[0-9a-f-]{36}$/i.test(versionId)||!["month","year"].includes(interval)) throw new Error("Select a valid package and billing interval.");
 const {data,error}=await db.rpc("create_xdigitex_subscription_checkout",{p_tenant_id:tenantId,p_plan_version_id:versionId,p_billing_interval:interval});
 if(error) throw new Error(error.message); if(!(data as {invoice_id?:string}|null)?.invoice_id) throw new Error("The subscription invoice could not be created.");
 revalidatePath("/workspace/subscription"); redirect("/workspace/subscription?invoice=created");
}

export async function submitXdigitexReference(formData:FormData){
 const db=await createClient(); const {tenantId,role}=await getWorkspaceIdentity(db);
 if(!["owner","admin"].includes(role)) throw new Error("Business owner access required.");
 const invoiceId=String(formData.get("invoice_id")??""); const reference=String(formData.get("provider_reference")??"").trim();
 if(!/^[0-9a-f-]{36}$/i.test(invoiceId)||!reference||reference.length>120) throw new Error("Enter the invoice and Xdigitex transaction reference.");
 const {error}=await db.rpc("tenant_submit_xdigitex_reference",{p_tenant_id:tenantId,p_invoice_id:invoiceId,p_provider_reference:reference});
 if(error) throw new Error(error.message);

 // The customer-submitted reference only links the transaction to the invoice.
 // Payment/activation still requires an independent server-to-server Xdigitex lookup.
 try { await reconcileXdigitexPayment(reference); } catch { /* Keep the reference saved; webhook or a later retry can verify it. */ }
 revalidatePath("/workspace/subscription");
 redirect("/workspace/subscription?reference=1");
}

export async function startAddonCheckout(formData:FormData){
 const db=await createClient(); const {tenantId,role}=await getWorkspaceIdentity(db);
 if(!["owner","admin"].includes(role)) throw new Error("Business owner access required.");
 const priceId=String(formData.get("addon_price_id")??"");
 const quantity=Number(formData.get("quantity")??1);
 if(!/^[0-9a-f-]{36}$/i.test(priceId)||!Number.isInteger(quantity)||quantity<1||quantity>20) throw new Error("Select a valid add-on and quantity.");
 const {data,error}=await db.rpc("create_xdigitex_addon_checkout",{p_tenant_id:tenantId,p_addon_price_id:priceId,p_quantity:quantity});
 if(error) throw new Error(error.message);
 if(!(data as {invoice_id?:string}|null)?.invoice_id) throw new Error("The add-on invoice could not be created.");
 revalidatePath("/workspace/subscription");
 redirect("/workspace/subscription?invoice=created");
}
