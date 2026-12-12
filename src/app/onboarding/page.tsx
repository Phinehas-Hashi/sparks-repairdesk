import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";
import OnboardingForm from "./onboarding-form";

export default async function OnboardingPage() {
  const user = await getVerifiedFirebaseUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const { data: appUserId, error } = await supabase.rpc("provision_firebase_identity", {
    p_display_name: user.name ?? null,
  });
  if (error || !appUserId) redirect("/login?error=identity");
  const { data: memberships } = await supabase
    .from("tenant_members").select("tenant_id").eq("user_id", appUserId).eq("status", "active").limit(1);
  if (memberships?.length) redirect("/workspace");
  return <OnboardingForm email={user.email ?? ""} />;
}
