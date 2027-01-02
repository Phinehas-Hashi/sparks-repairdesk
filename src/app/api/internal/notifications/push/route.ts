import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getFirebaseAdminMessaging } from "@/lib/firebase/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function authorised(request: NextRequest) {
  const expected = process.env.SPARKFIX_NOTIFICATION_WEBHOOK_SECRET;
  const supplied = request.headers.get("x-sparkfix-notification-secret") ?? "";
  if (!expected || !supplied) return false;
  const left = Buffer.from(expected);
  const right = Buffer.from(supplied);
  return left.length === right.length && timingSafeEqual(left, right);
}

type WebhookPayload = {
  type?: string;
  table?: string;
  schema?: string;
  record?: { id?: string };
};

export async function POST(request: NextRequest) {
  if (!authorised(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const payload = await request.json() as WebhookPayload;
    const notificationId = payload.record?.id;
    if (payload.type !== "INSERT" || payload.table !== "business_notifications"
      || payload.schema !== "public" || !notificationId
      || !/^[0-9a-f-]{36}$/i.test(notificationId)) {
      return NextResponse.json({ error: "Unsupported notification event." }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data: notification, error } = await supabase.from("business_notifications")
      .select("id,recipient_user_id,title,message,action_url,category,severity")
      .eq("id", notificationId).maybeSingle();
    if (error || !notification) return NextResponse.json({ error: "Notification not found." }, { status: 404 });

    const { data: devices, error: deviceError } = await supabase.from("business_notification_push_tokens")
      .select("id,fcm_token").eq("user_id", notification.recipient_user_id);
    if (deviceError) throw new Error("Could not load registered notification devices.");
    if (!devices?.length) return NextResponse.json({ ok: true, sent: 0 });

    const messaging = getFirebaseAdminMessaging();
    const result = await messaging.sendEachForMulticast({
      tokens: devices.map((device) => device.fcm_token),
      data: {
        notificationId: notification.id,
        title: notification.title,
        body: notification.message,
        category: notification.category,
        severity: notification.severity,
        url: notification.action_url?.startsWith("/workspace/") ? notification.action_url : "/workspace/notifications",
      },
      webpush: { fcmOptions: { link: new URL(
        notification.action_url?.startsWith("/workspace/") ? notification.action_url : "/workspace/notifications",
        process.env.NEXT_PUBLIC_APP_URL || "https://sparkfix.dpdns.org",
      ).toString() } },
    });

    const invalidTokens = result.responses.flatMap((response, index) =>
      !response.success && ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"].includes(response.error?.code ?? "")
        ? [devices[index].id] : []);
    if (invalidTokens.length) {
      await supabase.from("business_notification_push_tokens").delete().in("id", invalidTokens);
    }
    return NextResponse.json({ ok: true, sent: result.successCount, failed: result.failureCount });
  } catch (error) {
    console.error("[notifications] push delivery failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Push delivery failed." }, { status: 500 });
  }
}
