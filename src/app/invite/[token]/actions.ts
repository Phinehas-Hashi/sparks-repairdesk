"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";

export async function acceptInvitation(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!token || token.length !== 64) throw new Error("This invitation link is invalid.");
  const user = await getVerifiedFirebaseUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_tenant_invitation", { p_token: token });
  if (error) throw new Error(error.message);
  redirect("/workspace");
}
