"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";
import { ACTIVE_WORKSPACE_COOKIE } from "@/lib/firebase/workspace-context";

export async function acceptInvitation(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!/^[a-f0-9]{64}$/.test(token)) throw new Error("This invitation link is invalid.");

  const user = await getVerifiedFirebaseUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);

  const supabase = await createClient();
  const { data: appUserId, error: identityError } = await supabase.rpc("provision_firebase_identity", {
    p_display_name: user.name ?? null,
  });
  if (identityError || !appUserId) throw new Error("Your account could not be verified. Please sign in again.");

  // Invitation acceptance is the first workspace membership for many invitees.
  // Do not call getWorkspaceIdentity here: it redirects zero-membership users
  // to onboarding before the invitation can create their membership.
  const { data: tenantId, error } = await supabase.rpc("accept_tenant_invitation", { p_token: token });
  if (error || typeof tenantId !== "string") throw new Error(error?.message ?? "Invitation could not be accepted.");

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_WORKSPACE_COOKIE, tenantId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  redirect("/workspace");
}
