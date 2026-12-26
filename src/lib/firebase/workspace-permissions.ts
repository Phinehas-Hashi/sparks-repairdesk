import "server-only";

/** Central role-to-capability policy for business workspace mutations.
 * Database RPC/RLS authorization remains the final enforcement boundary.
 */
export type WorkspaceCapability =
  | "repair.assign"
  | "repair.work"
  | "repair.customer_approval"
  | "repair.collect"
  | "repair.close"
  | "repair.payment.record"
  | "repair.warranty.submit"
  | "repair.warranty.review"
  | "inventory.manage"
  | "inventory.allocate";

const capabilitiesByRole: Record<string, readonly WorkspaceCapability[]> = {
  owner: ["repair.assign","repair.work","repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit","repair.warranty.review","inventory.manage","inventory.allocate"],
  admin: ["repair.assign","repair.work","repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit","repair.warranty.review","inventory.manage","inventory.allocate"],
  branch_manager: ["repair.assign","repair.work","repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit","repair.warranty.review","inventory.manage","inventory.allocate"],
  receptionist: ["repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit"],
  cashier: ["repair.collect","repair.payment.record"],
  accountant: ["repair.payment.record"],
  technician: ["repair.work","inventory.allocate"],
  storekeeper: ["inventory.manage","inventory.allocate"],
};

export function hasWorkspaceCapability(role: string, capability: WorkspaceCapability): boolean {
  return capabilitiesByRole[role]?.includes(capability) ?? false;
}
