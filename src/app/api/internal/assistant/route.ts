import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const knowledge = [
  { title: "Spark RepairDesk overview", summary: "Spark RepairDesk is a business management platform designed for phone repair shops, electronics retailers and service businesses." },
  { title: "Repair tickets and customer tracking", summary: "RepairDesk supports repair ticket workflows and a customer-facing repair tracking experience. Ticket status, repair progress and customer-specific details must be retrieved through the authenticated RepairDesk application." },
  { title: "Inventory and sales", summary: "RepairDesk supports inventory management and sales workflows for retail and repair operations. Stock quantities, product prices and sales records are private business data and are not exposed through public assistant search." },
  { title: "Receipts and payments", summary: "Receipt generation and payment records are handled within the business account. Payment disputes, refunds and transaction verification must be escalated to an authorized human support agent." },
  { title: "Business notifications", summary: "RepairDesk includes business-facing operational notifications. Account-specific notification settings and delivery status require authenticated access." }
];

function authorized(request: NextRequest) {
  const expected = process.env.SPARK_ASSISTANT_INTERNAL_TOKEN ?? "";
  if (expected.length < 32) return false;
  const supplied = request.headers.get("authorization") ?? "";
  const match = /^Bearer ([A-Za-z0-9._~+/-]+=*)$/.exec(supplied);
  if (!expected || !match || match[1].length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(match[1]), Buffer.from(expected));
}

function reject() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return reject();
  return NextResponse.json({ status: "ok", message: "RepairDesk assistant integration is available." }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) return reject();
  let rawBody: string;
  try { rawBody = await request.text(); } catch { return NextResponse.json({ error: "Invalid search request." }, { status: 400 }); }
  if (rawBody.length > 4096) return NextResponse.json({ error: "Invalid search request." }, { status: 400 });
  let body: unknown;
  try { body = JSON.parse(rawBody); } catch { return NextResponse.json({ error: "Invalid search request." }, { status: 400 }); }
  if (!body || typeof body !== "object" || !("query" in body) || typeof body.query !== "string" || body.query.trim().length < 2 || body.query.length > 500) {
    return NextResponse.json({ error: "A search query between 2 and 500 characters is required." }, { status: 400 });
  }
  const terms = body.query.toLowerCase().split(/[^a-z0-9]+/).filter((term: string) => term.length > 1);
  const results = knowledge
    .map((item) => ({ ...item, score: terms.filter((term: string) => (item.title + " " + item.summary).toLowerCase().includes(term)).length }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(({ title, summary }) => ({ title, summary }));
  return NextResponse.json({ results }, { headers: { "Cache-Control": "no-store" } });
}
