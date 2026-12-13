"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";

export async function saveCommercialPlan(formData: FormData) {
  const firebaseUser = await getVerifiedFirebaseUser();
  if (!firebaseUser) throw new Error("Sign in required.");
  const db = await createClient();
  const { data: role, error: roleError } = await db.rpc("current_platform_operator_role");
  if (roleError || role !== "owner") throw new Error("Founder access required.");

  const code = String(formData.get("code") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const monthlyPrice = Number(formData.get("monthly_price"));
  const annualPrice = Number(formData.get("annual_price"));
  const maxBranches = Number(formData.get("max_branches"));
  const maxTeamMembers = Number(formData.get("max_team_members"));
  const features = String(formData.get("features") ?? "")
    .split("\n").map((item) => item.trim()).filter(Boolean);
  const publish = formData.get("publish") === "true";

  if (!/^[a-z][a-z0-9_]{1,39}$/.test(code)) throw new Error("Use a lowercase plan code, such as starter.");
  if (!name || name.length > 80) throw new Error("Enter a plan name of up to 80 characters.");
  if (!Number.isFinite(monthlyPrice) || monthlyPrice < 0 || !Number.isFinite(annualPrice) || annualPrice < 0) throw new Error("Enter valid non-negative prices.");
  if (!Number.isInteger(maxBranches) || maxBranches < 1 || !Number.isInteger(maxTeamMembers) || maxTeamMembers < 1) throw new Error("Branch and team allowances must be whole numbers greater than zero.");
  if (features.length > 30 || features.some((item) => item.length > 120)) throw new Error("Use up to 30 feature lines, each no longer than 120 characters.");

  const { error } = await db.rpc("platform_founder_save_plan", {
    p_code: code,
    p_name: name,
    p_description: description || null,
    p_monthly_price: monthlyPrice,
    p_annual_price: annualPrice,
    p_max_branches: maxBranches,
    p_max_team_members: maxTeamMembers,
    p_features: features,
    p_publish: publish,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/founder/subscriptions");
  revalidatePath("/workspace/subscription");
}
