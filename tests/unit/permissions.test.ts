import { describe, it, expect } from "vitest"
import { hasPermission, requirePermission } from "@/server/permissions"
import { ROLES } from "@/lib/constants"

describe("role permissions", () => {
  it("allows OWNER and ADMIN to manage products and users", () => {
    expect(hasPermission(ROLES.OWNER, "manageProducts")).toBe(true)
    expect(hasPermission(ROLES.ADMIN, "manageProducts")).toBe(true)
    expect(hasPermission(ROLES.OWNER, "manageUsers")).toBe(true)
    expect(hasPermission(ROLES.ADMIN, "manageUsers")).toBe(true)
  })

  it("restricts CASHIER from management and inventory adjustment", () => {
    expect(hasPermission(ROLES.CASHIER, "processSales")).toBe(true)
    expect(hasPermission(ROLES.CASHIER, "viewOwnTransactions")).toBe(true)
    expect(hasPermission(ROLES.CASHIER, "manageProducts")).toBe(false)
    expect(hasPermission(ROLES.CASHIER, "adjustInventory")).toBe(false)
    expect(hasPermission(ROLES.CASHIER, "viewReports")).toBe(false)
    expect(hasPermission(ROLES.CASHIER, "manageUsers")).toBe(false)
  })

  it("throws on unauthorized requirePermission", () => {
    expect(() => requirePermission(ROLES.CASHIER, "manageProducts")).toThrow("Unauthorized")
    expect(() => requirePermission(undefined, "processSales")).toThrow("Unauthorized")
  })
})
