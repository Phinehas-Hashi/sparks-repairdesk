"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { hasWorkspaceCapability } from "@/lib/firebase/workspace-permissions";

async function context(allowTechnician = false, requiredModules = ["retail", "electronics"]) {
  const supabase = await createClient();
  const { userId, tenantId, role } = await getWorkspaceIdentity(supabase, requiredModules);
  const capability = allowTechnician ? "inventory.allocate" : "inventory.manage";
  if (!hasWorkspaceCapability(role, capability)) redirect("/workspace/inventory?error=access");
  return { supabase, userId, tenantId };
}

export async function createInventoryProduct(formData: FormData) {
  const { supabase, userId, tenantId } = await context();
  const sku=String(formData.get("sku")??"").trim().toUpperCase();
  const name=String(formData.get("name")??"").trim();
  const cost=Number(formData.get("cost_price")??0), price=Number(formData.get("selling_price")??0), reorder=Number(formData.get("reorder_level")??0);
  if (!sku || name.length<2 || ![cost,price,reorder].every(Number.isFinite) || Math.min(cost,price,reorder)<0) redirect("/workspace/inventory?error=product");
  const { error }=await supabase.from("inventory_products").insert({
    tenant_id:tenantId,created_by:userId,sku,name,
    category:String(formData.get("category")??"").trim()||null,
    unit:String(formData.get("unit")??"piece"),cost_price:cost,selling_price:price,reorder_level:reorder,
    barcode:String(formData.get("barcode")??"").trim()||null,
  } as never);
  if(error) redirect("/workspace/inventory?error=product");
  revalidatePath("/workspace/inventory"); redirect("/workspace/inventory?created=product");
}

export async function createInventorySupplier(formData: FormData) {
  const { supabase, tenantId }=await context();
  const name=String(formData.get("name")??"").trim();
  if(name.length<2) redirect("/workspace/inventory?error=supplier");
  const {error}=await supabase.from("inventory_suppliers").insert({
    tenant_id:tenantId,name,phone:String(formData.get("phone")??"").trim()||null,
    email:String(formData.get("email")??"").trim()||null,
    notes:String(formData.get("notes")??"").trim()||null,
  } as never);
  if(error) redirect("/workspace/inventory?error=supplier");
  revalidatePath("/workspace/inventory"); redirect("/workspace/inventory?created=supplier");
}

export async function recordStockMovement(formData: FormData) {
  const {supabase,tenantId}=await context();
  const branchId=String(formData.get("branch_id")??""),productId=String(formData.get("product_id")??"");
  const type=String(formData.get("movement_type")??"purchase_receipt");
  const quantity=Number(formData.get("quantity")),costRaw=String(formData.get("unit_cost")??"").trim();
  if(!branchId||!productId||!Number.isFinite(quantity)||quantity<=0) redirect("/workspace/inventory?error=movement");
  const {error}=await supabase.rpc("record_stock_movement",{
    p_tenant_id:tenantId,p_branch_id:branchId,p_product_id:productId,p_movement_type:type,
    p_quantity:quantity,p_unit_cost:costRaw?Number(costRaw):null,
    p_reference:String(formData.get("reference")??"").trim()||null,
    p_notes:String(formData.get("notes")??"").trim()||null,
  });
  if(error) redirect("/workspace/inventory?error=stock");
  revalidatePath("/workspace/inventory"); redirect("/workspace/inventory?created=movement");
}

export async function transferBranchStock(formData: FormData) {
  const {supabase,tenantId}=await context();
  const quantity=Number(formData.get("quantity"));
  const {error}=await supabase.rpc("transfer_branch_stock",{
    p_tenant_id:tenantId,p_from_branch_id:String(formData.get("from_branch_id")??""),
    p_to_branch_id:String(formData.get("to_branch_id")??""),p_product_id:String(formData.get("product_id")??""),
    p_quantity:quantity,p_notes:String(formData.get("notes")??"").trim()||null,
  });
  if(error) redirect("/workspace/inventory?error=transfer");
  revalidatePath("/workspace/inventory"); redirect("/workspace/inventory?created=transfer");
}

export async function allocateRepairPart(formData: FormData) {
  const {supabase,tenantId}=await context(true, ["repairs"]);
  const {error}=await supabase.rpc("allocate_repair_part",{
    p_tenant_id:tenantId,p_branch_id:String(formData.get("branch_id")??""),
    p_ticket_id:String(formData.get("ticket_id")??""),p_product_id:String(formData.get("product_id")??""),
    p_quantity:Number(formData.get("quantity")),
  });
  if(error) redirect("/workspace/inventory?error=allocation");
  revalidatePath("/workspace/inventory"); revalidatePath("/workspace/repairs");
  revalidatePath(`/workspace/repairs/${String(formData.get("ticket_id")??"")}`);
  redirect("/workspace/inventory?created=allocation");
}


export async function reverseRepairPart(formData: FormData) {
  const { supabase, tenantId } = await context(true, ["repairs"]);
  const ticketId = String(formData.get("ticket_id") ?? "");
  const partId = String(formData.get("part_id") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || !/^[0-9a-f-]{36}$/i.test(partId) || note.length < 3 || note.length > 1000) {
    redirect(`/workspace/repairs/${ticketId}?error=part-reversal`);
  }
  const { error } = await supabase.rpc("reverse_repair_part", {
    p_tenant_id: tenantId,
    p_part_id: partId,
    p_note: note,
  });
  if (error) redirect(`/workspace/repairs/${ticketId}?error=part-reversal`);
  revalidatePath("/workspace/inventory");
  revalidatePath("/workspace/repairs");
  revalidatePath(`/workspace/repairs/${ticketId}`);
  redirect(`/workspace/repairs/${ticketId}?updated=part-reversal`);
}


export async function reserveRepairPart(formData: FormData) {
  const { supabase, tenantId } = await context(true, ["repairs"]);
  const ticketId = String(formData.get("ticket_id") ?? "");
  const branchId = String(formData.get("branch_id") ?? "");
  const productId = String(formData.get("product_id") ?? "");
  const quantity = Number(formData.get("quantity"));
  const expiryHours = Number(formData.get("expires_in_hours") ?? 48);
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || !/^[0-9a-f-]{36}$/i.test(branchId)
      || !/^[0-9a-f-]{36}$/i.test(productId) || !Number.isFinite(quantity)
      || quantity <= 0 || !Number.isInteger(expiryHours) || expiryHours < 1 || expiryHours > 168) {
    redirect(`/workspace/repairs/${ticketId}?error=part-reservation`);
  }
  const { error } = await supabase.rpc("reserve_repair_part", {
    p_tenant_id: tenantId, p_branch_id: branchId, p_ticket_id: ticketId,
    p_product_id: productId, p_quantity: quantity, p_expires_in_hours: expiryHours,
  });
  if (error) redirect(`/workspace/repairs/${ticketId}?error=part-reservation`);
  revalidatePath("/workspace/inventory");
  revalidatePath(`/workspace/repairs/${ticketId}`);
  redirect(`/workspace/repairs/${ticketId}?updated=part-reserved`);
}

export async function issueRepairPartReservation(formData: FormData) {
  const { supabase, tenantId } = await context(true, ["repairs"]);
  const ticketId = String(formData.get("ticket_id") ?? "");
  const reservationId = String(formData.get("reservation_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || !/^[0-9a-f-]{36}$/i.test(reservationId)) {
    redirect(`/workspace/repairs/${ticketId}?error=part-issue`);
  }
  const { error } = await supabase.rpc("issue_repair_part_reservation", {
    p_tenant_id: tenantId, p_reservation_id: reservationId,
  });
  if (error) redirect(`/workspace/repairs/${ticketId}?error=part-issue`);
  revalidatePath("/workspace/inventory");
  revalidatePath(`/workspace/repairs/${ticketId}`);
  redirect(`/workspace/repairs/${ticketId}?updated=part-issued`);
}

export async function cancelRepairPartReservation(formData: FormData) {
  const { supabase, tenantId } = await context(true, ["repairs"]);
  const ticketId = String(formData.get("ticket_id") ?? "");
  const reservationId = String(formData.get("reservation_id") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(ticketId) || !/^[0-9a-f-]{36}$/i.test(reservationId)
      || note.length < 3 || note.length > 1000) {
    redirect(`/workspace/repairs/${ticketId}?error=part-cancel`);
  }
  const { error } = await supabase.rpc("cancel_repair_part_reservation", {
    p_tenant_id: tenantId, p_reservation_id: reservationId, p_note: note,
  });
  if (error) redirect(`/workspace/repairs/${ticketId}?error=part-cancel`);
  revalidatePath("/workspace/inventory");
  revalidatePath(`/workspace/repairs/${ticketId}`);
  redirect(`/workspace/repairs/${ticketId}?updated=part-cancelled`);
}
