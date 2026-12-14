import { NextRequest, NextResponse } from "next/server";
import { isAuthorized, readBoundedBody, parseAssistantQuery } from "@/lib/internal-assistant-security.mjs";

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
  return isAuthorized(request.headers);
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
  const rawBody = await readBoundedBody(request);
  if (rawBody === null) return NextResponse.json({ error: "Invalid search request." }, { status: 400 });
  const parsed = parseAssistantQuery(rawBody);
  if (!parsed) return NextResponse.json({ error: "A search query between 2 and 500 characters is required." }, { status: 400 });
  const terms = parsed.query.toLowerCase().split(/[^a-z0-9]+/).filter((term: string) => term.length > 1);
  const results = knowledge
    .map((item) => ({ ...item, score: terms.filter((term: string) => (item.title + " " + item.summary).toLowerCase().includes(term)).length }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(({ title, summary }) => ({ title, summary }));
  return NextResponse.json({ results }, { headers: { "Cache-Control": "no-store" } });
}
