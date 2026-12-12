"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";
async function requireFounder(){const user=await getVerifiedFirebaseUser();if(!user)throw new Error("Unauthenticated");const supabase=await createClient();const {data:role}=await supabase.rpc("current_platform_operator_role");if(role!=="owner")throw new Error("Founder access required");return supabase;}
export async function markNotificationRead(id:string){const supabase=await requireFounder();const {error}=await supabase.rpc("platform_mark_notification_read",{p_notification_id:id});if(error)throw new Error("Could not update notification.");revalidatePath("/founder");revalidatePath("/founder/notifications");}
export async function markAllNotificationsRead(){const supabase=await requireFounder();const {error}=await supabase.rpc("platform_mark_all_notifications_read");if(error)throw new Error("Could not update notifications.");revalidatePath("/founder");revalidatePath("/founder/notifications");}

export async function setPlatformOperator(formData: FormData) {
  const firebaseUid = String(formData.get("firebase_uid") ?? "").trim();
  const operatorRole = String(formData.get("operator_role") ?? "");
  if (!firebaseUid || firebaseUid.length > 128) throw new Error("Enter a valid Firebase UID.");
  if (!["support", "billing"].includes(operatorRole)) throw new Error("Select a permitted administrator role.");
  const supabase = await requireFounder();
  const { error } = await supabase.rpc("platform_founder_set_operator", {
    p_firebase_uid: firebaseUid,
    p_operator_role: operatorRole,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/founder/team");
  revalidatePath("/founder/activity");
  revalidatePath("/founder/notifications");
}

export async function revokePlatformOperator(formData: FormData) {
  const firebaseUid = String(formData.get("firebase_uid") ?? "").trim();
  if (!firebaseUid || firebaseUid.length > 128) throw new Error("Invalid operator identity.");
  const supabase = await requireFounder();
  const { error } = await supabase.rpc("platform_founder_revoke_operator", {
    p_firebase_uid: firebaseUid,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/founder/team");
  revalidatePath("/founder/activity");
  revalidatePath("/founder/notifications");
}
