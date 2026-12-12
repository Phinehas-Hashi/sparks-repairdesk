import { redirect } from "next/navigation";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";
import { createClient } from "@/lib/supabase/server";
import FounderShell from "@/app/founder/founder-shell";
import FounderNotificationSync from "@/app/founder/notification-sync";

export default async function FounderLayout({ children }: { children: React.ReactNode }) {
  const user = await getVerifiedFirebaseUser();
  if (!user) redirect("/founder-access");

  const supabase = await createClient();
  const { data: identity, error: identityError } = await supabase.rpc("provision_firebase_identity", {
    p_display_name: user.name ?? null,
  });
  if (identityError || !identity) redirect("/founder-access?error=identity");

  const { data: role, error: roleError } = await supabase.rpc("current_platform_operator_role");
  if (roleError || role !== "owner") redirect("/workspace");

  const { count } = await supabase
    .from("platform_notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null)
    .is("archived_at", null);

  return (
    <>
      <FounderNotificationSync />
      <FounderShell userName={user.name ?? "Founder"} unreadCount={count ?? 0}>
        {children}
      </FounderShell>
    </>
  );
}
