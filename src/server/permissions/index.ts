import { ROLES, type RoleName } from "@/lib/constants"

const PERMISSIONS = {
  viewDashboard: [ROLES.OWNER, ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.CASHIER] as readonly RoleName[],
  manageDashboard: [ROLES.OWNER, ROLES.ADMIN] as readonly RoleName[],
  manageProducts: [ROLES.OWNER, ROLES.ADMIN] as readonly RoleName[],
  viewProducts: [ROLES.OWNER, ROLES.ADMIN, ROLES.SUPERVISOR] as readonly RoleName[],
  manageCategories: [ROLES.OWNER, ROLES.ADMIN] as readonly RoleName[],
  viewCategories: [ROLES.OWNER, ROLES.ADMIN, ROLES.SUPERVISOR] as readonly RoleName[],
  processSales: [ROLES.OWNER, ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.CASHIER] as readonly RoleName[],
  viewAllTransactions: [ROLES.OWNER, ROLES.ADMIN, ROLES.SUPERVISOR] as readonly RoleName[],
  viewOwnTransactions: [ROLES.OWNER, ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.CASHIER] as readonly RoleName[],
  cancelOrRefundTransaction: [ROLES.OWNER, ROLES.ADMIN, ROLES.SUPERVISOR] as readonly RoleName[],
  adjustInventory: [ROLES.OWNER, ROLES.ADMIN, ROLES.SUPERVISOR] as readonly RoleName[],
  viewInventory: [ROLES.OWNER, ROLES.ADMIN, ROLES.SUPERVISOR] as readonly RoleName[],
  viewReports: [ROLES.OWNER, ROLES.ADMIN, ROLES.SUPERVISOR] as readonly RoleName[],
  manageUsers: [ROLES.OWNER, ROLES.ADMIN] as readonly RoleName[],
  manageSettings: [ROLES.OWNER, ROLES.ADMIN] as readonly RoleName[],
  viewSettings: [ROLES.OWNER, ROLES.ADMIN] as readonly RoleName[],
} as const

export type Permission = keyof typeof PERMISSIONS

export function hasPermission(role: string | undefined | null, permission: Permission): boolean {
  if (!role) return false
  return PERMISSIONS[permission].includes(role as RoleName)
}

export function requirePermission(role: string | undefined | null, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error("Unauthorized")
  }
}
