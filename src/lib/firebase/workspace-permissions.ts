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
  | "finance.cash.close"
  | "customer.create"
  | "purchase.manage"
  | "purchase.pay"
  | "sales.create"
  | "sales.return"
  | "sales.payment"
  | "sales.discount"
  | "branch.manage"
  | "team.invite"
  | "staff.accounts.manage"
  | "staff.tasks.assign"
  | "staff.tasks.update"
  | "staff.attendance.manage"
  | "retail.analytics.view";

const capabilitiesByRole: Record<string, readonly WorkspaceCapability[]> = {
  owner: ["repair.assign","repair.work","repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit","repair.warranty.review","inventory.manage","inventory.allocate","finance.expense.record","finance.cash.open","finance.cash.close","customer.create","purchase.manage","purchase.pay","sales.create","sales.return","sales.payment","sales.discount","branch.manage","team.invite","staff.accounts.manage","staff.tasks.assign","staff.tasks.update","staff.attendance.manage","retail.analytics.view"],
  admin: ["repair.assign","repair.work","repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit","repair.warranty.review","inventory.manage","inventory.allocate","finance.expense.record","finance.cash.open","finance.cash.close","customer.create","purchase.manage","purchase.pay","sales.create","sales.return","sales.payment","sales.discount","branch.manage","team.invite","staff.accounts.manage","staff.tasks.assign","staff.tasks.update","staff.attendance.manage","retail.analytics.view"],
  branch_manager: ["repair.assign","repair.work","repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit","repair.warranty.review","inventory.manage","inventory.allocate","finance.expense.record","finance.cash.open","finance.cash.close","customer.create","purchase.manage","purchase.pay","sales.create","sales.return","sales.payment","sales.discount","staff.tasks.assign","staff.tasks.update","staff.attendance.manage","retail.analytics.view"],
  receptionist: ["repair.customer_approval","repair.collect","repair.close","repair.payment.record","repair.warranty.submit","customer.create","sales.create","sales.payment","staff.tasks.update"],
  cashier: ["repair.collect","repair.payment.record","finance.cash.open","finance.cash.close","sales.create","sales.return","sales.payment","staff.tasks.update"],
  accountant: ["repair.payment.record","finance.expense.record","finance.cash.close","purchase.pay","retail.analytics.view","staff.tasks.update"],
  technician: ["repair.work","inventory.allocate","staff.tasks.update"],
  storekeeper: ["inventory.manage","inventory.allocate","purchase.manage","staff.tasks.update"],
};

export function hasWorkspaceCapability(role: string, capability: WorkspaceCapability): boolean {
  return capabilitiesByRole[role]?.includes(capability) ?? false;
}
