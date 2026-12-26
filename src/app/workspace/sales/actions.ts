"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { hasWorkspaceCapability, type WorkspaceCapability } from "@/lib/firebase/workspace-permissions";
async function context(capability:WorkspaceCapability){
 const supabase=await createClient(); const {tenantId,role}=await getWorkspaceIdentity(supabase, ["retail", "electronics"]);
 if(!hasWorkspaceCapability(role,capability))redirect("/workspace");
 return {supabase,tenantId};
}
export async function createSale(formData:FormData){
 const {supabase,tenantId}=await context("sales.create");
 let items:unknown,payments:unknown;try{items=JSON.parse(String(formData.get("items_json")??"[]"));payments=JSON.parse(String(formData.get("payments_json")??"[]"));}catch{redirect("/workspace/sales?error=invalid");}
 const branchId=String(formData.get("branch_id")??"");const customerId=String(formData.get("customer_id")??"")||null;const discount=Number(formData.get("discount")??0);
 if(!branchId||!Array.isArray(items)||!Array.isArray(payments)||!Number.isFinite(discount)||discount<0)redirect("/workspace/sales?error=invalid");
 const {data,error}=await supabase.rpc("create_repairdesk_sale",{p_tenant_id:tenantId,p_branch_id:branchId,p_customer_id:customerId,p_items:items as never,p_payments:payments as never,p_discount:discount});
 if(error||!data){console.error("[sales] checkout failed",{code:error?.code,message:error?.message,details:error?.details,hint:error?.hint});const message=(error?.message??"").toLowerCase();const reason=error?.code==="42501"?"access":message.includes("insufficient stock")?"stock":message.includes("product unavailable")?"product":message.includes("payment")?"payment":message.includes("branch")?"branch":"checkout";redirect("/workspace/sales?error="+reason);}
 const exchangeReturnId=String(formData.get("exchange_return_id")??"");
 if(exchangeReturnId){
  const {error:exchangeError}=await supabase.rpc("link_sale_return_exchange",{p_tenant_id:tenantId,p_return_id:exchangeReturnId,p_exchange_sale_id:data});
  if(exchangeError){console.error("[sales] exchange link failed",{code:exchangeError.code,message:exchangeError.message});redirect("/workspace/sales/"+data+"?exchange_link=error");}
 }
 revalidatePath("/workspace/sales");redirect("/workspace/sales/"+data+(exchangeReturnId?"?exchange_link=success":""));
}
export async function recordSaleReturn(formData:FormData){
 const {supabase,tenantId}=await context("sales.return");
 const saleId=String(formData.get("sale_id")??"");const saleItemId=String(formData.get("sale_item_id")??"");const quantity=Number(formData.get("quantity"));const refundAmount=Number(formData.get("refund_amount")??0);const reason=String(formData.get("reason")??"").trim();
 if(!saleId||!saleItemId||!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(refundAmount)||refundAmount<0)redirect("/workspace/sales/"+saleId+"?error=return");
 const {data,error}=await supabase.rpc("record_repairdesk_sale_return",{p_tenant_id:tenantId,p_sale_id:saleId,p_items:[{sale_item_id:saleItemId,quantity}] as never,p_reason:reason,p_refund_amount:refundAmount,p_refund_method:refundAmount>0?String(formData.get("refund_method")??""):null,p_refund_reference:String(formData.get("refund_reference")??"")||null,p_restock:formData.get("restock")==="on"});
 if(error||!data)redirect("/workspace/sales/"+saleId+"?error=return");
 revalidatePath("/workspace/sales");redirect("/workspace/sales/"+saleId+"?returned=1");
}

export async function recordSalePayment(formData:FormData){
 const {supabase,tenantId}=await context("sales.payment");
 const saleId=String(formData.get("sale_id")??"");const amount=Number(formData.get("amount"));
 if(!saleId||!Number.isFinite(amount)||amount<=0)redirect("/workspace/sales/"+saleId+"?error=payment");
 const {data,error}=await supabase.rpc("record_repairdesk_sale_payment",{p_tenant_id:tenantId,p_sale_id:saleId,p_method:String(formData.get("method")??""),p_amount:amount,p_reference:String(formData.get("reference")??"")||null});
 if(error||!data)redirect("/workspace/sales/"+saleId+"?error=payment");
 revalidatePath("/workspace/sales");redirect("/workspace/sales/"+saleId+"?payment=1");
}
