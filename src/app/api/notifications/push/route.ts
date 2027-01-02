import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getWorkspaceContext } from "@/lib/firebase/workspace-context";

export const runtime = "nodejs";

function validToken(value: unknown): value is string {
  return typeof value === "string" && value.length >= 100 && value.length <= 4096
    && /^[\\x21-\\x7E]+$/.test(value);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { token?: unknown };
    if (!validToken(body.token)) {
      return NextResponse.json({ error: "A valid push token is required." }, { status: 400 });
    }
    const supabase = await createClient();
    const { userId } = await getWorkspaceContext(supabase);
    const admin = createAdminClient();
    const { error } = await admin.from("business_notification_push_tokens").upsert({
      user_id: userId,
      fcm_token: body.token,
      updated_at: new Date().toISOString(),
    }, { onConflict: "fcm_token" });
    if (error) {
      console.error("[notifications] push token registration failed", { code: error.code });
      return NextResponse.json({ error: "Could not enable notifications on this device." }, { status: 503 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Sign in to enable device notifications." }, { status: 401 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json() as { token?: unknown };
    if (!validToken(body.token)) {
      return NextResponse.json({ error: "A valid push token is required." }, { status: 400 });
    }
    const supabase = await createClient();
    const { userId } = await getWorkspaceContext(supabase);
    const admin = createAdminClient();
    const { error } = await admin.from("business_notification_push_tokens")
      .delete().eq("user_id", userId).eq("fcm_token", body.token);
    if (error) return NextResponse.json({ error: "Could not disable device notifications." }, { status: 503 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Sign in to manage device notifications." }, { status: 401 });
  }
}
