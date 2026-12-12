"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";
async function requireFounder(){const user=await getVerifiedFirebaseUser();if(!user)throw new Error("Unauthenticated");const supabase=await createClient();const {data:role}=await supabase.rpc("current_platform_operator_role");if(role!=="owner")throw new Error("Founder access required");return supabase;}
export async function markNotificationRead(id:string){const supabase=await requireFounder();const {error}=await supabase.rpc("platform_mark_notification_read",{p_notification_id:id});if(error)throw new Error("Could not update notification.");revalidatePath("/founder");revalidatePath("/founder/notifications");}
export async function markAllNotificationsRead(){const supabase=await requireFounder();const {error}=await supabase.rpc("platform_mark_all_notifications_read");if(error)throw new Error("Could not update notifications.");revalidatePath("/founder");revalidatePath("/founder/notifications");}