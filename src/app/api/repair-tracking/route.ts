import { createHash, createHmac } from "node:crypto";
import { isIP } from "node:net";
import { NextResponse, type NextRequest } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const responseHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  "Pragma": "no-cache",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
};

function json(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, { status, headers: responseHeaders });
}

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > 2048) return json({ error: "Invalid tracking request." }, 400);

    const rawBody = await request.text();
    if (rawBody.length > 2048) return json({ error: "Invalid tracking request." }, 400);

    let body: { token?: unknown; verificationPin?: unknown };
    try {
      body = JSON.parse(rawBody) as { token?: unknown };
    } catch {
      return json({ error: "Invalid tracking request." }, 400);
    }

    if (typeof body.token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(body.token) ||
        typeof body.verificationPin !== "string" || !/^\d{6}$/.test(body.verificationPin)) {
      return json({ error: "This tracking link is invalid or no longer available." }, 404);
    }

    // Vercel sets x-real-ip at the edge; never accept an address from the request body.
    const clientIp = request.headers.get("x-real-ip")?.trim() ?? "";
    if (!clientIp || !isIP(clientIp)) {
      return json({ error: "Tracking is temporarily unavailable. Please contact the shop." }, 503);
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceRoleKey) {
      return json({ error: "Tracking is temporarily unavailable. Please contact the shop." }, 503);
    }

    const tokenHash = createHash("sha256").update(body.token, "utf8").digest("hex");
    const verificationPinHash = createHmac("sha256", body.token).update(body.verificationPin, "utf8").digest("hex");
    const requestFingerprint = createHash("sha256").update(clientIp, "utf8").digest("hex");
    const supabase = createSupabaseClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const { data, error } = await supabase.rpc("lookup_repair_tracking_token", {
      p_token_hash: tokenHash,
      p_request_fingerprint: requestFingerprint,
      p_verification_pin_hash: verificationPinHash,
    });

    if (error) {
      console.error("[public-repair-tracking] lookup failed", { code: error.code ?? "UNKNOWN" });
      return json({ error: "Tracking is temporarily unavailable. Please contact the shop." }, 503);
    }

    const result = data?.[0] as
      | { result: string; ticket_number: string | null; public_status: string | null; last_updated_at: string | null }
      | undefined;

    if (result?.result === "rate_limited") {
      return json({ error: "Too many attempts. Please wait and try again later." }, 429);
    }

    if (
      result?.result !== "ok" ||
      !result.ticket_number ||
      !result.public_status ||
      !result.last_updated_at
    ) {
      return json({ error: "This tracking link is invalid or no longer available." }, 404);
    }

    return json({
      ticketNumber: result.ticket_number,
      status: result.public_status,
      lastUpdatedAt: result.last_updated_at,
    }, 200);
  } catch {
    // Never log request bodies, bearer tokens, or token-derived values.
    return json({ error: "Tracking is temporarily unavailable. Please contact the shop." }, 503);
  }
}
