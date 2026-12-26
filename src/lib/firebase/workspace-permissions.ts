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
  | "inventory.allocate"
  | "finance.expense.record"
  | "finance.cash.open"
  | "finance.cash.close";

const capabilitiesByRole: Record<string, readonly WorkspaceCapability[]> = {
  owner: ["repair.assign","repair.work","repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit","repair.warranty.review","inventory.manage","inventory.allocate","finance.expense.record","finance.cash.open","finance.cash.close"],
  admin: ["repair.assign","repair.work","repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit","repair.warranty.review","inventory.manage","inventory.allocate","finance.expense.record","finance.cash.open","finance.cash.close"],
  branch_manager: ["repair.assign","repair.work","repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit","repair.warranty.review","inventory.manage","inventory.allocate","finance.expense.record","finance.cash.open","finance.cash.close"],
  receptionist: ["repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit"],
  cashier: ["repair.collect","repair.payment.record","finance.cash.open","finance.cash.close"],
  accountant: ["repair.payment.record","finance.expense.record","finance.cash.close"],
  technician: ["repair.work","inventory.allocate"],
  storekeeper: ["inventory.manage","inventory.allocate"],
};

export function hasWorkspaceCapability(role: string, capability: WorkspaceCapability): boolean {
  return capabilitiesByRole[role]?.includes(capability) ?? false;
}
