/**
 * Pure integer-based money calculation helpers.
 * Converts decimal values to integer minor units (cents/rupiah) to avoid
 * JavaScript floating-point precision issues.
 */

export function toMinorUnits(amount: number): number {
  return Math.round(amount * 100)
}

export function fromMinorUnits(minor: number): number {
  return Math.round(minor) / 100
}

export function calculateLineSubtotal(unitPrice: number, quantity: number, itemDiscount = 0): number {
  const unitMinor = toMinorUnits(unitPrice)
  const discountMinor = toMinorUnits(itemDiscount)
  const raw = unitMinor * quantity - discountMinor
  return fromMinorUnits(Math.max(0, raw))
}

export interface CartTotalsInput {
  items: Array<{
    unitPrice: number
    quantity: number
    discountAmount?: number
  }>
  orderDiscount?: number
  taxEnabled?: boolean
  taxRate?: number
}

export interface CartTotalsResult {
  subtotal: number
  discountAmount: number
  taxAmount: number
  totalAmount: number
}

export function calculateCartTotals(input: CartTotalsInput): CartTotalsResult {
  const subtotalMinor = input.items.reduce((sum, item) => {
    const line = calculateLineSubtotal(item.unitPrice, item.quantity, item.discountAmount ?? 0)
    return sum + toMinorUnits(line)
  }, 0)

  const requestedDiscountMinor = toMinorUnits(Math.max(0, input.orderDiscount ?? 0))
  const discountMinor = Math.min(subtotalMinor, requestedDiscountMinor)
  const taxableMinor = Math.max(0, subtotalMinor - discountMinor)

  const taxMinor =
    input.taxEnabled && (input.taxRate ?? 0) > 0
      ? Math.round((taxableMinor * (input.taxRate ?? 0)) / 100)
      : 0

  const totalMinor = taxableMinor + taxMinor

  return {
    subtotal: fromMinorUnits(subtotalMinor),
    discountAmount: fromMinorUnits(discountMinor),
    taxAmount: fromMinorUnits(taxMinor),
    totalAmount: fromMinorUnits(totalMinor),
  }
}

export function calculateChange(amountPaid: number, totalAmount: number): number {
  const diff = toMinorUnits(amountPaid) - toMinorUnits(totalAmount)
  return fromMinorUnits(Math.max(0, diff))
}
