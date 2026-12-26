import { NextResponse, type NextRequest } from "next/server";
import { reconcileXdigitexPayment } from "@/lib/payments/xdigitex";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > 8192) return NextResponse.json({ error: "Invalid webhook." }, { status: 413 });
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 8192) return NextResponse.json({ error: "Invalid webhook." }, { status: 413 });
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid webhook." }, { status: 400 });
  }
  const reference = typeof body.reference === "string" ? body.reference :
    typeof (body.data as Record<string, unknown> | undefined)?.reference === "string"
      ? String((body.data as Record<string, unknown>).reference) : "";
  if (!reference || reference.length > 180) return NextResponse.json({ error: "Missing reference." }, { status: 400 });

  try {
    // Xdigitex's published docs do not specify a verifiable webhook signature.
    // Therefore, never trust the callback status or amount; retrieve status directly.
    const result = await reconcileXdigitexPayment(reference);
    return NextResponse.json({ received: true, status: result.status }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Payment verification unavailable." }, { status: 503 });
  }
}
