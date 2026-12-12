"use server";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
import {getVerifiedFirebaseUser} from "@/lib/firebase/session";
export async function markAdminNotificationRead(id:string,category:string){
 const user=await getVerifiedFirebaseUser();if(!user)throw new Error("Unauthenticated");
 const db=await createClient();const {data:role,error:roleError}=await db.rpc("current_platform_operator_role");
 if(roleError||!["support","billing"].includes(role??""))throw new Error("Administrator access required");
 const assigned=role==="support"?"support":"billing";if(category!==assigned)throw new Error("Notification outside assigned function");
 const {data,error}=await db.rpc("platform_mark_notification_read",{p_notification_id:id});
 if(error||data!==true)throw new Error("Notification could not be updated");
 revalidatePath("/admin");revalidatePath("/admin/notifications");
}