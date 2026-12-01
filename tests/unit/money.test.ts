import { describe, it, expect } from "vitest"
import {
  calculateLineSubtotal,
  calculateCartTotals,
  calculateChange,
} from "@/lib/money"

describe("money calculations", () => {
  it("calculates line subtotal without floating-point drift", () => {
    expect(calculateLineSubtotal(19.99, 3)).toBe(59.97)
    expect(calculateLineSubtotal(0.1, 3)).toBe(0.3)
    expect(calculateLineSubtotal(25000, 2, 5000)).toBe(45000)
    expect(calculateLineSubtotal(1000, 1, 5000)).toBe(0)
  })

  it("calculates cart totals with discount and tax", () => {
    const res = calculateCartTotals({
      items: [
        { unitPrice: 25000, quantity: 2 },
        { unitPrice: 3500, quantity: 4 },
      ],
      orderDiscount: 4000,
      taxEnabled: true,
      taxRate: 10,
    })

    // Subtotal = 50000 + 14000 = 64000
    // Taxable = 64000 - 4000 = 60000
    // Tax = 10% of 60000 = 6000
    // Total = 66000
    expect(res.subtotal).toBe(64000)
    expect(res.discountAmount).toBe(4000)
    expect(res.taxAmount).toBe(6000)
    expect(res.totalAmount).toBe(66000)
  })

  it("caps order discount at subtotal", () => {
    const res = calculateCartTotals({
      items: [{ unitPrice: 10000, quantity: 1 }],
      orderDiscount: 50000,
      taxEnabled: false,
    })

    expect(res.subtotal).toBe(10000)
    expect(res.discountAmount).toBe(10000)
    expect(res.totalAmount).toBe(0)
  })

  it("calculates change accurately", () => {
    expect(calculateChange(100000, 66000)).toBe(34000)
    expect(calculateChange(50000, 50000)).toBe(0)
    expect(calculateChange(40000, 50000)).toBe(0)
  })
})
