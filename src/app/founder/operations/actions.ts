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
 if(!tenantId || !["active","restricted","suspended","cancelled"].includes(status) || reason.length<8) throw new Error("Pro¶»§q«^