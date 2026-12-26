"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { hasWorkspaceCapability } from "@/lib/firebase/workspace-permissions";

export type InvitationActionState = { error: string | null; inviteUrl: string | null };
export async function createTeamInvitation(_previous: InvitationActionState, formData: FormData): Promise<InvitationActionState> {
  const firebaseUser = await getVerifiedFirebaseUser();
  if (!firebaseUser) return { error: "Sign in before inviting a team member.", inviteUrl: null };
  const supabase = await createClient();
  const { tenantId, role: workspaceRole } = await getWorkspaceIdentity(supabase);
  if (!hasWorkspaceCapability(workspaceRole, "team.invite")) return { error: "Only owners and administrators can invite team members.", inviteUrl: null };
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "");
  const branchIds = formData.getAll("branch_ids").map(String).filter(Boolean);
  const { data, error } = await supabase.rpc("create_tenant_invitation", {
    p_tenant_id: tenantId, p_email: email, p_role: role, p_branch_ids: branchIds,
  });
  if (error) return { error: error.message, inviteUrl: null };
  const invitation = Array.isArray(data) ? data[0] : data;
  if (!invitation?.invite_token) return { error: "The invitation could not be created.", inviteUrl: null };
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://sparks-repairdesk.vercel.app";
  revalidatePath("/workspace/team");
  return { error: null, inviteUrl: `${baseUrl.replace(/\/$/, "")}/invite/${invitation.invite_token}` };
}
