import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/firebase/workspace-context";
import BusinessNotificationsClient from "./business-notifications-client";

export default async function BusinessNotificationsPage() {
  const supabase = await createClient();
  const { tenantId, userId } = await getWorkspaceContext(supabase);
  const { data, error } = await supabase
    .from("business_notifications")
    .select("id,category,severity,title,message,action_url,metadata,created_at,read_at,branch_id")
    .eq("tenant_id", tenantId)
    .eq("recipient_user_id", userId)
    .is("archived_at", null)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error("Unable to load workspace notifications.");

  return <BusinessNotificationsClient notifications={data ?? []} tenantId={tenantId} />;
}
