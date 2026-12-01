import { z } from "zod"
import { db } from "@/server/db"
import type { MovementType } from "@prisma/client"

export const stockAdjustmentSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  mode: z.enum(["STOCK_IN", "ADJUSTMENT_DELTA", "STOCK_OPNAME"]),
  quantity: z.number().int(),
  reason: z.string().min(1, "Reason is required").max(300),
})

export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>

export async function executeStockAdjustment(userId: string, rawInput: StockAdjustmentInput) {
  const parsed = stockAdjustmentSchema.safeParse(rawInput)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid stock adjustment" }
  }

  const { productId, mode, quantity, reason } = parsed.data

  try {
    const result = await db.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string; name: string; stock: number }>>`
        SELECT id, name, stock FROM "Product" WHERE id = ${productId} FOR UPDATE
      `
      const product = rows[0]
      if (!product) throw new Error("Product not found")

      const previousStock = product.stock
      let resultingStock = previousStock
      let movementType: MovementType = "ADJUSTMENT"

      if (mode === "STOCK_IN") {
        if (quantity <= 0) throw new Error("Stock-in quantity must be positive")
        resultingStock = previousStock + quantity
        movementType = "STOCK_IN"
      } else if (mode === "ADJUSTMENT_DELTA") {
        if (quantity === 0) throw new Error("Adjustment delta cannot be 0")
        resultingStock = previousStock + quantity
        movementType = "ADJUSTMENT"
      } else {
        if (quantity < 0) throw new Error("Stock opname count cannot be negative")
        resultingStock = quantity
        movementType = "ADJUSTMENT"
      }

      if (resultingStock < 0) {
        throw new Error(
          `Resulting stock cannot be negative (current: ${previousStock}, delta: ${quantity})`
        )
      }

      const quantityDelta = resultingStock - previousStock

      await tx.product.update({
        where: { id: productId },
        data: { stock: resultingStock },
      })

      const movement = await tx.inventoryMovement.create({
        data: {
          productId,
          userId,
          movementType,
          quantityDelta,
          previousStock,
          resultingStock,
          reason: mode === "STOCK_OPNAME" ? `[Opname] ${reason}` : reason,
          referenceType: "MANUAL",
        },
      })

      await tx.auditLog.create({
        data: {
          userId,
          action: "ADJUST_STOCK",
          entityType: "Product",
          entityId: productId,
          metadata: { mode, previousStock, resultingStock, quantityDelta, reason },
        },
      })

      return movement
    })

    return { data: result }
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to adjust stock" }
  }
}
