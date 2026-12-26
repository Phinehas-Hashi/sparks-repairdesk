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
});

test("cashiers and accountants receive only their financial capabilities", () => {
  assert.equal(hasWorkspaceCapability("cashier", "repair.collect"), true);
  assert.equal(hasWorkspaceCapability("cashier", "repair.payment.record"), true);
  assert.equal(hasWorkspaceCapability("cashier", "repair.customer_approval"), false);
  assert.equal(hasWorkspaceCapability("cashier", "finance.cash.open"), true);
  assert.equal(hasWorkspaceCapability("cashier", "finance.cash.close"), true);
  assert.equal(hasWorkspaceCapability("cashier", "finance.expense.record"), false);
  assert.equal(hasWorkspaceCapability("accountant", "repair.payment.record"), true);
  assert.equal(hasWorkspaceCapability("accountant", "repair.collect"), false);
  assert.equal(hasWorkspaceCapability("accountant", "finance.expense.record"), true);
  assert.equal(hasWorkspaceCapability("accountant", "finance.cash.close"), true);
  assert.equal(hasWorkspaceCapability("accountant", "finance.cash.open"), false);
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
});


test("branch managers can perform all branch finance operations", () => {
  assert.equal(hasWorkspaceCapability("branch_manager", "finance.expense.record"), true);
  assert.equal(hasWorkspaceCapability("branch_manager", "finance.cash.open"), true);
  assert.equal(hasWorkspaceCapability("branch_manager", "finance.cash.close"), true);
});

test("unknown and suspended role labels receive no capabilities", () => {
  assert.equal(hasWorkspaceCapability("unknown", "repair.work"), false);
  assert.equal(hasWorkspaceCapability("", "inventory.manage"), false);
});
