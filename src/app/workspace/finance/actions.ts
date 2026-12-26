"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {getWorkspaceIdentity} from "@/lib/firebase/workspace-identity";
import {hasWorkspaceCapability, type WorkspaceCapability} from "@/lib/firebase/workspace-permissions";
async function context(capability:WorkspaceCapability){
 const supabase=await createClient();const {tenantId,role}=await getWorkspaceIdentity(supabase);
 if(!hasWorkspaceCapability(role,capability))redirect("/workspace");return {supabase,tenantId};
}
export async function recordExpense(formData:FormData){
 const {supabase,tenantId}=await context("finance.expense.record");
 const amount=Number(formData.get("amount"));if(!Number.isFinite(amount)||amount<=0)redirect("/workspace/finance?error=expense");
 const {error}=await supabase.rpc("record_repairdesk_expense",{p_tenant_id:tenantId,p_branch_id:String(formData.get("branch_id")??""),p_category:String(formData.get("category")??""),p_description:String(formData.get("description")??""),p_amount:amount,p_method:String(formData.get("method")??""),p_reference:String(formData.get("reference")??"")||null,p_notes:String(formData.get("notes")??"")||null,p_expense_date:new Date().toISOString()});
 if(error)redirect("/workspace/finance?error=expense");revalidatePath("/workspace/finance");redirect("/workspace/finance?saved=expense");
}
export async function openCashSession(formData:FormData){
 const {supabase,tenantId}=await context("finance.cash.open");
 const amount=Number(formData.get("opening_float"));if(!Number.isFinite(amount)||amount<0)redirect("/workspace/finance?error=open");
 const {error}=await supabase.rpc("open_repairdesk_cash_session",{p_tenant_id:tenantId,p_branch_id:String(formData.get("branch_id")??""),p_opening_float:amount});
 if(error)redirect("/workspace/finance?error=open");revalidatePath("/workspace/finance");redirect("/workspace/finance?saved=open");
}
export async function closeCashSession(formData:FormData){
 const {supabase,tenantId}=await context("finance.cash.close");
 const amount=Number(formData.get("counted_cash"));if(!Number.isFinite(amount)||amount<0)redirect("/workspace/finance?error=close");
 const {error}=await supabase.rpc("close_repairdesk_cash_session",{p_tenant_id:tenantId,p_session_id:String(formData.get("session_id")??""),p_counted_cash:amount,p_notes:String(formData.get("notes")??"")||null});
 if(error)redirect("/workspace/finance?error=close");revalidatePath("/workspace/finance");redirect("/workspace/finance?saved=close");
}
