"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";

async function founderDb() {
 const user=await getVerifiedFirebaseUser();
 if(!user) throw new Error("Unauthenticated");
 const db=await createClient();
 const {data:role,error}=await db.rpc("current_platform_operator_role");
 if(error || role!=="owner") throw new Error("Founder access required");
 return db;
}
export async function escalateSupportCase(formData:FormData) {
 const caseId=String(formData.get("case_id")??"");
 const level=Number(formData.get("level"));
 const reason=String(formData.get("reason")??"").trim();
 if(!caseId || ![1,2,3].includes(level) || reason.length<8) throw new Error("Complete the escalation details.");
 const db=await founderDb();
 const {error}=await db.rpc("platform_founder_escalate_support_case",{p_case_id:caseId,p_level:level,p_reason:reason,p_assignee:null});
 if(error) throw new Error(error.message);
 revalidatePath("/founder/operations"); revalidatePath("/founder/support"); revalidatePath("/founder/activity");
}
export async function changeBusinessAccountStatus(formData:FormData) {
 const tenantId=String(formData.get("tenant_id")??"");
 const status=String(formData.get("status")??"");
 const reason=String(formData.get("reason")??"").trim();
 if(!tenantId || !["active","restricted","suspended","cancelled"].includes(status) || reason.length<8) throw new Error("Provide a valid status and reason.");
 const db=await founderDb();
 const {error}=await db.rpc("platform_founder_set_tenant_status",{p_tenant_id:tenantId,p_status:status,p_reason:reason});
 if(error) throw new Error(error.message);
 revalidatePath("/founder/businesses"); revalidatePath("/founder"); revalidatePath("/founder/activity");
}
export async function savePlatformConfiguration(formData:FormData) {
 const key=String(formData.get("key")??"");
 const description=String(formData.get("description")??"").trim();
 const raw=String(formData.get("value")??"");
 let value:unknown=raw;
 if(key==="maintenance_mode") value=raw==="true";
 if(key==="support_escalation_hours" || key==="default_trial_days") value=Number(raw);
 if(key==="incident_banner" || key==="support_contact_email") value=raw;
 if(description.length<4) throw new Error("Add a short description for the change.");
 const db=await founderDb();
 const {error}=await db.rpc("platform_founder_save_configuration",{p_key:key,p_value:value,p_description:description});
 if(error) throw new Error(error.message);
 revalidatePath("/founder/settings"); revalidatePath("/founder");
}
