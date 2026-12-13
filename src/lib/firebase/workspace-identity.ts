import "server-only";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";

/**
 * Resolve the authenticated Firebase identity to the internal RepairDesk user UUID.
 * The server Supabase client uses Firebase accessToken and must not call supabase.auth.getUser().
 */
export async function getWorkspaceIdentity(supabase: SupabaseClient) {
  const firebaseUser = await getVerifiedFirebaseUser();
  if (!firebaseUser) redirect("/login");

  const { data: userId, error } = await supabase.rpc("provision_firebase_identity", {
    p_display_name: firebaseUser.name ?? null,
  });

  if (error || !userId) redirect("/login?error=identity");

  return { firebaseUser, userId };
}
