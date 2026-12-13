"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
async function ctx(roles:string[]=["owner","admin","branch_manager","storekeeper"]){
 const supabase=await createClient();const {userId}=await getWorkspaceIdentity(supabase);
 const {data:m}=await supabase.from("tenant_members").select("tenant_id,role").eq("user_id",userId).eq("status","active").limit(1).maybeSingle();
 if(!m)redirect("/onboarding");if(!roles.includes(m.role))redirect("/workspace");
 return {supabase,tenantId:m.tenant_id};
}
export async function createPurchaseOrder(formData:FormData){
 const {supabase,tenantId}=await ctx();
 let items:unknown;try{items=JSON.parse(String(formData.get("items_json")??"[]"));}catch{redirect("/workspace/purchases?error=order");}
 if(!Array.isArray(items)||!items.length)redirect("/workspace/purchases?error=order");
 const {data,error}=await supabase.rpc("create_repairdesk_purchase_order",{p_tenant_id:tenantId,p_branch_id:String(formData.get("branch_id")??""),p_supplier_id:String(formData.get("supplier_id")??""),p_items:items as never,p_supplier_reference:String(formData.get("supplier_reference")??"")||null,p_notes:String(formData.get("notes")??"")||null});
 if(error||!data)redirect("/workspace/purchases?error=order");
 revalidatePath("/workspace/purchases");revalidatePath("/workspace/inventory");redirect("/workspace/purchases?created=order");
}
export async function receivePurchase(formData:FormData){
 const {supabase,tenantId}=await ctx();
 const poId=String(formData.get("purchase_order_id")??"");
 const lineIds=formData.getAll("line_ids").map(String);
 const items=lineIds.map(id=>({purchase_order_item_id:id,quantity_received:Number(formData.get("qty_"+id)??0),unit_cost:Number(formData.get("cost_"+id)??0),discrepancy_note:String(formData.get("note_"+id)??"").trim() })).filter(item=>item.quantity_received>0);
 if(!poId||!items.length||items.some(item=>!Number.isFinite(item.quantity_received)||!Number.isFinite(item.unit_cost)))redirect("/workspace/purchases?error=receive");
 const {data,error}=await supabase.rpc("receive_repairdesk_purchase",{p_tenant_id:tenantId,p_purchase_order_id:poId,p_items:items as never,p_supplier_invoice_reference:String(formData.get("invoice_reference")??"")||null,p_notes:String(formData.get("notes")??"")||null});
 if(error||!data)redirect("/workspace/purchases?error=receive");
 revalidatePath("/workspace/purchases");revalidatePath("/workspace/inventory");redirect("/workspace/purchases?created=receipt");
}
export async function paySupplier(formData:FormData){
 const {supabase,tenantId}=await ctx(["owner","admin","branch_manager","accountant"]);
 const amount=Number(formData.get("amount"));
 if(!Number.isFinite(amount)||amount<=0)redirect("/workspace/purchases?error=payment");
 const {error}=await supabase.rpc("record_repairdesk_supplier_payment",{p_tenant_id:tenantId,p_supplier_id:String(formData.get("supplier_id")??""),p_branch_id:String(formData.get("branch_id")??""),p_amount:amount,p_method:String(formData.get("method")??""),p_reference:String(formData.get("reference")??"")||null,p_notes:String(formData.get("notes")??"")||null});
 if(error)redirect("/workspace/purchases?error=payment");
 revalidatePath("/workspace/purchases");redirect("/workspace/purchases?created=payment");
}
