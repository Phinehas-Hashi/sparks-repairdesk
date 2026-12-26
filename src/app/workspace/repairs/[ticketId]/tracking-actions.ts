"use server";

import "server-only";
import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";

export async function issueRepairTrackingToken(ticketId: string, customerConsent: boolean) {
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || customerConsent !== true) {
    return { ok: false as const, error: "A valid ticket and customer consent are required." };
  }

  try {
    const supabase = await createClient();
    const { tenantId } = await getWorkspaceIdentity(supabase, ["repairs"]);
    const rawToken = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(rawToken, "utf8").digest("hex");
    const verificationPin = `${randomInt(100000, 1000000)}`;
    const verificationPinHash = createHmac("sha256", rawToken).update(verificationPin, "utf8").digest("hex");

    const { data, error } = await supabase.rpc("issue_repair_tracking_token", {
      p_tenant_id: tenantId,
      p_ticket_id: ticketId,
      p_token_hash: tokenHash,
      p_verification_pin_hash: verificationPinHash,
      p_customer_consent: customerConsent,
    });

    if (error || !data?.[0]?.token_id || !data?.[0]?.expires_at) {
      return {
        ok: false as const,
        error: error?.code === "42501"
          ? "Your role or branch access does not permit issuing a tracking link."
          : "Unable to issue a tracking link. Please try again.",
      };
    }

    // The raw bearer token exists only in this response and the customer's link fragment.
    // URL fragments are not sent in HTTP requests or Referer headers.
    return {
      ok: true as const,
      token: rawToken,
      verificationPin,
      expiresAt: data[0].expires_at as string,
    };
  } catch {
    return { ok: false as const, error: "Unable to issue a tracking link. Please try again." };
  }
}


export async function revokeRepairTrackingToken(ticketId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(ticketId)) {
    return { ok: false as const, error: "A valid ticket is required." };
  }

  try {
    const supabase = await createClient();
    const { tenantId } = await getWorkspaceIdentity(supabase, ["repairs"]);
    const { data, error } = await supabase.rpc("revoke_repair_tracking_token", {
      p_tenant_id: tenantId,
      p_ticket_id: ticketId,
    });

    if (error) {
      return {
        ok: false as const,
        error: error.code === "42501"
          ? "Your role or branch access does not permit revoking this tracking link."
          : "Unable to revoke the tracking link. Please try again.",
      };
    }

    return data === true
      ? { ok: true as const }
      : { ok: false as const, error: "There is no active tracking link to revoke." };
  } catch {
    return { ok: false as const, error: "Unable to revoke the tracking link. Please try again." };
  }
}
