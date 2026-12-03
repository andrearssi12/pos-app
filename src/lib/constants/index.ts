export const ROLES = {
  OWNER: "OWNER",
  ADMIN: "ADMIN",
  SUPERVISOR: "SUPERVISOR",
  CASHIER: "CASHIER",
} as const

export type RoleName = (typeof ROLES)[keyof typeof ROLES]

export const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "DEBIT_CARD", label: "Debit Card" },
  { value: "CREDIT_CARD", label: "Credit Card" },
  { value: "QRIS", label: "QRIS" },
] as const

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"]

export const TRANSACTION_STATUSES = [
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REFUNDED", label: "Refunded" },
] as const

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number]["value"]

export const MOVEMENT_TYPES = [
  { value: "INITIAL_STOCK", label: "Initial Stock" },
  { value: "STOCK_IN", label: "Stock In" },
  { value: "SALE", label: "Sale" },
  { value: "ADJUSTMENT", label: "Adjustment" },
  { value: "RETURN", label: "Return" },
  { value: "CANCELLATION_REVERSAL", label: "Cancellation Reversal" },
] as const

export type MovementType = (typeof MOVEMENT_TYPES)[number]["value"]

export const LOW_STOCK_THRESHOLD = 10
