import assert from "node:assert/strict";
import test from "node:test";
import { hasWorkspaceCapability } from "../src/lib/firebase/workspace-permissions.ts";

test("owners and admins have the full operational capability set", () => {
  for (const role of ["owner", "admin"]) {
    for (const capability of [
      "repair.assign", "repair.work", "repair.customer_approval", "repair.collect",
      "repair.close", "repair.payment.record", "repair.warranty.submit",
      "repair.warranty.review", "inventory.manage", "inventory.allocate",
      "finance.expense.record", "finance.cash.open", "finance.cash.close",
      "customer.create", "purchase.manage", "purchase.pay", "sales.create", "sales.return", "sales.payment", "sales.discount", "branch.manage", "team.invite",
    ]) assert.equal(hasWorkspaceCapability(role, capability), true, `${role} has ${capability}`);
  }
});

test("receptionists can handle customer-facing repair operations but not technician or stock management", () => {
  assert.equal(hasWorkspaceCapability("receptionist", "repair.customer_approval"), true);
  assert.equal(hasWorkspaceCapability("receptionist", "repair.collect"), true);
  assert.equal(hasWorkspaceCapability("receptionist", "repair.payment.record"), true);
  assert.equal(hasWorkspaceCapability("receptionist", "repair.warranty.submit"), true);
  assert.equal(hasWorkspaceCapability("receptionist", "repair.assign"), false);
  assert.equal(hasWorkspaceCapability("receptionist", "repair.work"), false);
  assert.equal(hasWorkspaceCapability("receptionist", "inventory.manage"), false);
  assert.equal(hasWorkspaceCapability("receptionist", "customer.create"), true);
  assert.equal(hasWorkspaceCapability("receptionist", "sales.create"), true);
  assert.equal(hasWorkspaceCapability("receptionist", "purchase.manage"), false);
});

test("cashiers and accountants receive only their financial capabilities", () => {
  assert.equal(hasWorkspaceCapability("cashier", "repair.collect"), true);
  assert.equal(hasWorkspaceCapability("cashier", "repair.payment.record"), true);
  assert.equal(hasWorkspaceCapability("cashier", "repair.customer_approval"), false);
  assert.equal(hasWorkspaceCapability("cashier", "finance.cash.open"), true);
  assert.equal(hasWorkspaceCapability("cashier", "finance.cash.close"), true);
  assert.equal(hasWorkspaceCapability("cashier", "finance.expense.record"), false);
  assert.equal(hasWorkspaceCapability("cashier", "sales.create"), true);
  assert.equal(hasWorkspaceCapability("cashier", "sales.return"), true);
  assert.equal(hasWorkspaceCapability("cashier", "customer.create"), false);
  assert.equal(hasWorkspaceCapability("cashier", "sales.discount"), false);
  assert.equal(hasWorkspaceCapability("accountant", "repair.payment.record"), true);
  assert.equal(hasWorkspaceCapability("accountant", "repair.collect"), false);
  assert.equal(hasWorkspaceCapability("accountant", "finance.expense.record"), true);
  assert.equal(hasWorkspaceCapability("accountant", "finance.cash.close"), true);
  assert.equal(hasWorkspaceCapability("accountant", "finance.cash.open"), false);
  assert.equal(hasWorkspaceCapability("accountant", "purchase.pay"), true);
  assert.equal(hasWorkspaceCapability("accountant", "purchase.manage"), false);
});

test("technicians can work only within ticket assignment checks and allocate parts", () => {
  assert.equal(hasWorkspaceCapability("technician", "repair.work"), true);
  assert.equal(hasWorkspaceCapability("technician", "inventory.allocate"), true);
  assert.equal(hasWorkspaceCapability("technician", "repair.assign"), false);
  assert.equal(hasWorkspaceCapability("technician", "repair.payment.record"), false);
  assert.equal(hasWorkspaceCapability("technician", "inventory.manage"), false);
});

test("storekeepers manage stock but cannot approve customer repairs or collect devices", () => {
  assert.equal(hasWorkspaceCapability("storekeeper", "inventory.manage"), true);
  assert.equal(hasWorkspaceCapability("storekeeper", "inventory.allocate"), true);
  assert.equal(hasWorkspaceCapability("storekeeper", "repair.customer_approval"), false);
  assert.equal(hasWorkspaceCapability("storekeeper", "repair.collect"), false);
  assert.equal(hasWorkspaceCapability("storekeeper", "purchase.manage"), true);
  assert.equal(hasWorkspaceCapability("storekeeper", "purchase.pay"), false);
});


test("branch managers can perform all branch finance operations", () => {
  assert.equal(hasWorkspaceCapability("branch_manager", "finance.expense.record"), true);
  assert.equal(hasWorkspaceCapability("branch_manager", "finance.cash.open"), true);
  assert.equal(hasWorkspaceCapability("branch_manager", "finance.cash.close"), true);
  assert.equal(hasWorkspaceCapability("branch_manager", "sales.create"), true);
  assert.equal(hasWorkspaceCapability("branch_manager", "sales.return"), true);
  assert.equal(hasWorkspaceCapability("branch_manager", "sales.discount"), true);
  assert.equal(hasWorkspaceCapability("branch_manager", "branch.manage"), false);
  assert.equal(hasWorkspaceCapability("branch_manager", "team.invite"), false);
});

test("only owners and administrators can manage branches and invite team members", () => {
  for (const role of ["owner", "admin"]) {
    assert.equal(hasWorkspaceCapability(role, "branch.manage"), true);
    assert.equal(hasWorkspaceCapability(role, "team.invite"), true);
  }
  assert.equal(hasWorkspaceCapability("receptionist", "branch.manage"), false);
  assert.equal(hasWorkspaceCapability("technician", "team.invite"), false);
});

test("unknown and suspended role labels receive no capabilities", () => {
  assert.equal(hasWorkspaceCapability("unknown", "repair.work"), false);
  assert.equal(hasWorkspaceCapability("", "inventory.manage"), false);
});

test("staff workspace capabilities follow manager and assigned-staff roles", () => {
  for (const role of ["owner", "admin"]) {
    assert.equal(hasWorkspaceCapability(role, "staff.accounts.manage"), true);
    assert.equal(hasWorkspaceCapability(role, "staff.tasks.assign"), true);
    assert.equal(hasWorkspaceCapability(role, "staff.attendance.manage"), true);
    assert.equal(hasWorkspaceCapability(role, "retail.analytics.view"), true);
  }
  assert.equal(hasWorkspaceCapability("branch_manager", "staff.accounts.manage"), false);
  assert.equal(hasWorkspaceCapability("branch_manager", "staff.tasks.assign"), true);
  assert.equal(hasWorkspaceCapability("branch_manager", "staff.attendance.manage"), true);
  assert.equal(hasWorkspaceCapability("branch_manager", "retail.analytics.view"), true);
  for (const role of ["technician", "receptionist", "cashier", "storekeeper", "accountant"]) {
    assert.equal(hasWorkspaceCapability(role, "staff.tasks.update"), true);
    assert.equal(hasWorkspaceCapability(role, "staff.accounts.manage"), false);
    assert.equal(hasWorkspaceCapability(role, "staff.tasks.assign"), false);
  }
  assert.equal(hasWorkspaceCapability("accountant", "retail.analytics.view"), true);
  assert.equal(hasWorkspaceCapability("technician", "retail.analytics.view"), false);
});
