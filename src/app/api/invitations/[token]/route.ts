import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator",
  branch_manager: "Branch manager",
  receptionist: "Reception",
  technician: "Technician",
  cashier: "Cashier",
  storekeeper: "Storekeeper",
  accountant: "Accountant",
};

export async function GET(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return NextResponse.json({ error: "This invitation link is invalid or expired." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const admin = createAdminClient();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const { data: invitation, error } = await admin
      .from("tenant_invitations")
      .select("tenant_id,email,role,branch_ids,status,expires_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (error || !invitation || invitation.status !== "pending" || new Date(invitation.expires_at).getTime() <= Date.now()) {
      return NextResponse.json({ error: "This invitation link is invalid or expired." }, { status: 404, headers: { "Cache-Control": "no-store" } });
    }

    const [{ data: tenant }, { data: branches }] = await Promise.all([
      admin.from("tenants").select("name").eq("id", invitation.tenant_id).maybeSingle(),
      invitation.branch_ids?.length
        ? admin.from("branches").select("name").in("id", invitation.branch_ids)
        : Promise.resolve({ data: [] as { name: string }[] }),
    ]);

    if (!tenant) {
      return NextResponse.json({ error: "This invitation is no longer available." }, { status: 404, headers: { "Cache-Control": "no-store" } });
    }

    return NextResponse.json({
      email: invitation.email,
      businessName: tenant.name,
      role: ROLE_LABELS[invitation.role] ?? invitation.role,
      branches: (branches ?? []).map((branch) => branch.name),
      expiresAt: invitation.expires_at,
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ error: "We could not load this invitation. Please try again." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
