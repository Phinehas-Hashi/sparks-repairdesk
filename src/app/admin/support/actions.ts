"use server";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";

async function supportClient(){
 const db=await createClient();
 const {data:role,error}=await db.rpc("current_platform_operator_role");
 if(error||role!=="support")throw new Error("Support administrator access required");
 return db;
}
export async function createSupportCase(form:FormData){
 const db=await supportClient();
 const subject=String(form.get("subject")??"").trim();
 const description=String(form.get("description")??"").trim();
 const category=String(form.get("category")??"general");
 const priority=String(form.get("priority")??"normal");
 const tenant=String(form.get("tenant_id")??"").trim();
 const {error}=await db.rpc("platform_support_case_create",{p_subject:subject,p_description:description,p_category:category,p_priority:priority,p_tenant_id:tenant||null});
 if(error)throw new Error("Could not create support case.");
 revalidatePath("/admin/support");
}
export async function updateSupportCase(form:FormData){
 const db=await supportClient();
 const {error}=await db.rpc("platform_support_case_update",{
  p_case_id:String(form.get("case_id")??""),
  p_status:String(form.get("status")??"open"),
  p_priority:String(form.get("priority")??"normal"),
  p_assign_to_self:form.get("assign_to_self")==="on"
 });
 if(error)throw new Error("Could not update support case.");
 revalidatePath("/admin/support");
}
export async function addSupportNote(form:FormData){
 const db=await supportClient();
 const {error}=await db.rpc("platform_support_case_add_note",{p_case_id:String(form.get("case_id")??""),p_note:String(form.get("note")??"").trim()});
 if(error)throw new Error("Could not add internal note.");
 revalidatePath("/admin/support");
}
