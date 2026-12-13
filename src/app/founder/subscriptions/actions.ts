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


export async function saveCommercialAddon(formData: FormData) {
  const firebaseUser = await getVerifiedFirebaseUser();
  if (!firebaseUser) throw new Error("Sign in required.");
  const db = await createClient();
  const { data: role, error: roleError } = await db.rpc("current_platform_operator_role");
  if (roleError || role !== "owner") throw new Error("Founder access required.");

  const code = String(formData.get("code") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const billingType = String(formData.get("billing_type") ?? "recurring");
  const unitPrice = Number(formData.get("unit_price"));
  const unitLabel = String(formData.get("unit_label") ?? "unit").trim();
  const billingInterval = String(formData.get("billing_interval") ?? "month");
  const publish = formData.get("publish") === "true";

  if (!/^[a-z][a-z0-9_]{1,39}$/.test(code)) throw new Error("Use a lowercase add-on code.");
  if (!name || name.length > 80) throw new Error("Enter an add-on name of up to 80 characters.");
  if (!["recurring", "usage", "one_time"].includes(billingType)) throw new Error("Select a valid billing type.");
  if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new Error("Enter a valid non-negative price.");
  if (!unitLabel || unitLabel.length > 40) throw new Error("Enter a billing unit of up to 40 characters.");
  if (!["month", "year", "one_time", "usage"].includes(billingInterval)) throw new Error("Select a valid billing interval.");

  const { error } = await db.rpc("platform_founder_save_addon", {
    p_code: code, p_name: name, p_description: description || null,
    p_billing_type: billingType, p_unit_price: unitPrice, p_unit_label: unitLabel,
    p_billing_interval: billingInterval, p_publish: publish,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/founder/subscriptions");
  revalidatePath("/workspace/subscription");
}


export async function saveTrialAllowances(formData: FormData) {
  const firebaseUser = await getVerifiedFirebaseUser();
  if (!firebaseUser) throw new Error("Sign in required.");
  const db = await createClient();
  const { data: role, error: roleError } = await db.rpc("current_platform_operator_role");
  if (roleError || role !== "owner") throw new Error("Founder access required.");
  const maxBranches = Number(formData.get("max_branches"));
  const maxTeamMembers = Number(formData.get("max_team_members"));
  if (!Number.isInteger(maxBranches) || maxBranches < 1 || !Number.isInteger(maxTeamMembers) || maxTeamMembers < 1) {
    throw new Error("Trial allowances must be whole numbers greater than zero.");
  }
  const { error } = await db.rpc("platform_founder_set_trial_allowances", {
    p_max_branches: maxBranches, p_max_team_members: maxTeamMembers,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/founder/subscriptions");
}


export async function reviewSubscriptionRequest(formData: FormData) {
  const firebaseUser = await getVerifiedFirebaseUser();
  if (!firebaseUser) throw new Error("Sign in required.");
  const db = await createClient();
  const { data: role, error: roleError } = await db.rpc("current_platform_operator_role");
  if (roleError || role !== "owner") throw new Error("Founder access required.");
  const requestId = String(formData.get("request_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const notes = String(formData.get("founder_notes") ?? "").trim();
  if (!requestId || !["approved","declined"].includes(decision)) throw new Error("Invalid subscription request decision.");
  const { error } = await db.rpc("platform_founder_review_subscription_request", {
    p_request_id: requestId, p_decision: decision, p_notes: notes || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/founder/subscriptions");
  revalidatePath("/workspace/subscription");
}

export async function reconcileXdigitexPayment(formData: FormData) {
 const user=await getVerifiedFirebaseUser(); if(!user) throw new Error("Sign in required.");
 const db=await createClient(); const {data:role,error:roleError}=await db.rpc("current_platform_operator_role");
 if(roleError||role!=="owner") throw new Error("Founder access required.");
 const invoiceId=String(formData.get("invoice_id")??""); const reference=String(formData.get("provider_reference")??"").trim();
 const amount=Number(formData.get("confirmed_amount")); const note=String(formData.get("founder_note")??"").trim();
 if(!/^[0-9a-f-]{36}$/i.test(invoiceId)||!reference||reference.length>120||!Number.isFinite(amount)||amount<=0) throw new Error("Enter the invoice, verified transaction reference and exact amount.");
 const {error}=await db.rpc("platform_founder_reconcile_xdigitex_payment",{p_invoice_id:invoiceId,p_provider_reference:reference,p_confirmed_amount:amount,p_founder_note:note||null});
 if(error) throw new Error(error.message);
 revalidatePath("/founder/subscriptions"); revalidatePath("/workspace/subscription");
}