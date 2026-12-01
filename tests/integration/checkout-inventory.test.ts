import { describe, it, expect, beforeAll, afterAll } from "vitest"
import { db } from "@/server/db"
import { executeCheckout } from "@/server/services/checkout"
import { executeStockAdjustment } from "@/server/services/inventory"

describe("checkout and inventory integration", () => {
  let cashierId: string
  let categoryId: string
  let productId: string

  beforeAll(async () => {
    const user = await db.user.findFirst({ where: { isActive: true } })
    if (!user) throw new Error("Seeded user required for integration test")
    cashierId = user.id

    const category = await db.category.create({
      data: { name: `TestCat-${Date.now()}` },
    })
    categoryId = category.id

    const product = await db.product.create({
      data: {
        sku: `TEST-SKU-${Date.now()}`,
        barcode: `999${Date.now().toString().slice(-10)}`,
        name: "Integration Test Item",
        categoryId,
        purchasePrice: 5000,
        sellingPrice: 10000,
        stock: 10,
        minimumStock: 2,
        unit: "pcs",
        isActive: true,
      },
    })
    productId = product.id
  })

  afterAll(async () => {
    // Clean up test records
    await db.inventoryMovement.deleteMany({ where: { productId } })
    const txItems = await db.transactionItem.findMany({
      where: { productId },
      select: { transactionId: true },
    })
    const txIds = txItems.map((i) => i.transactionId)
    if (txIds.length > 0) {
      await db.transactionItem.deleteMany({ where: { transactionId: { in: txIds } } })
      await db.transaction.deleteMany({ where: { id: { in: txIds } } })
    }
    await db.product.delete({ where: { id: productId } }).catch(() => {})
    await db.category.delete({ where: { id: categoryId } }).catch(() => {})
    await db.$disconnect()
  })

  it("executes atomic checkout, deducts stock, and enforces idempotency", async () => {
    const idempotencyKey = `idem-test-${Date.now()}`

    const first = await executeCheckout(cashierId, {
      items: [{ productId, quantity: 3, discountAmount: 0 }],
      paymentMethod: "CASH",
      amountPaid: 50000,
      discountAmount: 0,
      idempotencyKey,
    })

    expect(first.error).toBeUndefined()
    expect(first.data?.totalAmount).toBe(30000)
    expect(first.data?.changeAmount).toBe(20000)

    const afterFirst = await db.product.findUnique({ where: { id: productId } })
    expect(afterFirst?.stock).toBe(7)

    // Replay with same idempotencyKey must not deduct stock again
    const replay = await executeCheckout(cashierId, {
      items: [{ productId, quantity: 3, discountAmount: 0 }],
      paymentMethod: "CASH",
      amountPaid: 50000,
      discountAmount: 0,
      idempotencyKey,
    })

    expect(replay.idempotentReplay).toBe(true)
    expect(replay.data?.id).toBe(first.data?.id)

    const afterReplay = await db.product.findUnique({ where: { id: productId } })
    expect(afterReplay?.stock).toBe(7)
  })

  it("rejects checkout when stock is insufficient without partial writes", async () => {
    const res = await executeCheckout(cashierId, {
      items: [{ productId, quantity: 999, discountAmount: 0 }],
      paymentMethod: "CASH",
      amountPaid: 10000000,
      discountAmount: 0,
      idempotencyKey: `idem-fail-${Date.now()}`,
    })

    expect(res.error).toContain("Insufficient stock")
    const afterFail = await db.product.findUnique({ where: { id: productId } })
    expect(afterFail?.stock).toBe(7)
  })

  it("adjusts stock via inventory service and records movement", async () => {
    const res = await executeStockAdjustment(cashierId, {
      productId,
      mode: "STOCK_IN",
      quantity: 5,
      reason: "Test restock",
    })

    expect(res.error).toBeUndefined()
    expect(res.data?.previousStock).toBe(7)
    expect(res.data?.resultingStock).toBe(12)
  })
})
