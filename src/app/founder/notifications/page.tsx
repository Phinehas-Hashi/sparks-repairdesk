import { createClient } from "@/lib/supabase/server";
import NotificationInbox from "./notification-inbox";

type Notification = {
  id: string;
  category: string;
  severity: string;
  title: string;
  message: string;
  action_url: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  read_at: string | null;
};

export default async function FounderNotifications() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("platform_notifications")
    .select("id,category,severity,title,message,action_url,metadata,created_at,read_at")
    .is("archived_at", null)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-xs text-white/35">Platform communications</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Notifications</h1>
        <p className="mt-2 text-sm text-white/45">Security, billing, business and system events. Select an alert to open its detail drawer.</p>
      </header>
      {error && <div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">Notifications could not be loaded. Check the founder notification policies and database permissions.</div>}
      <NotificationInbox notifications={(data ?? []) as Notification[]}/>
    </div>
  );
}
