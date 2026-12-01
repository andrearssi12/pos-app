import { z } from "zod"
import { db } from "@/server/db"
import { calculateCartTotals, calculateChange, calculateLineSubtotal } from "@/lib/money"
import { generateTransactionNumber } from "@/lib/utils"
import { serializeTransaction, serializeTransactionItem } from "@/server/serializers"
import type { PaymentMethod, Prisma } from "@prisma/client"

export const checkoutInputSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive("Quantity must be at least 1"),
        discountAmount: z.number().min(0).optional().default(0),
      })
    )
    .min(1, "Cart cannot be empty"),
  paymentMethod: z.enum(["CASH", "DEBIT_CARD", "CREDIT_CARD", "QRIS"]),
  amountPaid: z.number().min(0),
  discountAmount: z.number().min(0).optional().default(0),
  idempotencyKey: z.string().min(8, "Idempotency key is required"),
  notes: z.string().max(500).optional(),
})

export type CheckoutInput = z.infer<typeof checkoutInputSchema>

interface LockedProductRow {
  id: string
  sku: string
  barcode: string | null
  name: string
  purchasePrice: Prisma.Decimal
  sellingPrice: Prisma.Decimal
  stock: number
  isActive: boolean
}

export async function executeCheckout(cashierId: string, rawInput: CheckoutInput) {
  const parsed = checkoutInputSchema.safeParse(rawInput)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid checkout payload" }
  }

  const input = parsed.data

  // Idempotency check before entering heavy transaction
  const existingTx = await db.transaction.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    include: {
      items: true,
      cashier: { select: { id: true, name: true } },
    },
  })

  if (existingTx) {
    return {
      data: {
        ...serializeTransaction(existingTx),
        items: existingTx.items.map(serializeTransactionItem),
      },
      idempotentReplay: true,
    }
  }

  // Merge duplicate productIds in cart if any
  const mergedMap = new Map<string, { productId: string; quantity: number; discountAmount: number }>()
  for (const item of input.items) {
    const prev = mergedMap.get(item.productId)
    if (prev) {
      prev.quantity += item.quantity
      prev.discountAmount += item.discountAmount ?? 0
    } else {
      mergedMap.set(item.productId, {
        productId: item.productId,
        quantity: item.quantity,
        discountAmount: item.discountAmount ?? 0,
      })
    }
  }
  const cartItems = Array.from(mergedMap.values())

  try {
    const result = await db.$transaction(async (tx) => {
      const storeSetting = await tx.storeSetting.findFirst()
      const taxEnabled = storeSetting?.taxEnabled ?? false
      const taxRate = storeSetting ? Number(storeSetting.taxRate) : 0

      // Sort product IDs deterministically to prevent deadlocks
      const productIds = cartItems.map((i) => i.productId).sort()

      // Row-level lock on all involved products
      const lockedProducts = await tx.$queryRaw<LockedProductRow[]>`
        SELECT id, sku, barcode, name, "purchasePrice", "sellingPrice", stock, "isActive"
        FROM "Product"
        WHERE id = ANY(${productIds}::text[])
        FOR UPDATE
      `

      const productMap = new Map(lockedProducts.map((p) => [p.id, p]))

      const lineItemsToCreate: Array<{
        productId: string
        productNameSnapshot: string
        barcodeSnapshot: string | null
        skuSnapshot: string
        quantity: number
        purchasePriceSnapshot: number
        sellingPriceSnapshot: number
        discountAmount: number
        lineSubtotal: number
        previousStock: number
        resultingStock: number
      }> = []

      for (const item of cartItems) {
        const product = productMap.get(item.productId)
        if (!product) {
          throw new Error(`Product not found (${item.productId})`)
        }
        if (!product.isActive) {
          throw new Error(`Product "${product.name}" is inactive and cannot be sold`)
        }
        if (product.stock < item.quantity) {
          throw new Error(
            `Insufficient stock for "${product.name}" (available: ${product.stock}, requested: ${item.quantity})`
          )
        }

        const sellingPrice = Number(product.sellingPrice)
        const purchasePrice = Number(product.purchasePrice)
        const lineSubtotal = calculateLineSubtotal(sellingPrice, item.quantity, item.discountAmount)

        lineItemsToCreate.push({
          productId: product.id,
          productNameSnapshot: product.name,
          barcodeSnapshot: product.barcode,
          skuSnapshot: product.sku,
          quantity: item.quantity,
          purchasePriceSnapshot: purchasePrice,
          sellingPriceSnapshot: sellingPrice,
          discountAmount: item.discountAmount,
          lineSubtotal,
          previousStock: product.stock,
          resultingStock: product.stock - item.quantity,
        })
      }

      const totals = calculateCartTotals({
        items: lineItemsToCreate.map((l) => ({
          unitPrice: l.sellingPriceSnapshot,
          quantity: l.quantity,
          discountAmount: l.discountAmount,
        })),
        orderDiscount: input.discountAmount,
        taxEnabled,
        taxRate,
      })

      if (input.amountPaid < totals.totalAmount) {
        throw new Error(
          `Amount paid (${input.amountPaid}) is less than total (${totals.totalAmount})`
        )
      }

      const changeAmount =
        input.paymentMethod === "CASH"
          ? calculateChange(input.amountPaid, totals.totalAmount)
          : 0

      const transactionNumber = generateTransactionNumber()

      const createdTx = await tx.transaction.create({
        data: {
          transactionNumber,
          cashierId,
          subtotal: totals.subtotal,
          discountAmount: totals.discountAmount,
          taxAmount: totals.taxAmount,
          totalAmount: totals.totalAmount,
          amountPaid: input.amountPaid,
          changeAmount,
          paymentMethod: input.paymentMethod as PaymentMethod,
          status: "COMPLETED",
          idempotencyKey: input.idempotencyKey,
          notes: input.notes ?? null,
          items: {
            create: lineItemsToCreate.map((l) => ({
              productId: l.productId,
              productNameSnapshot: l.productNameSnapshot,
              barcodeSnapshot: l.barcodeSnapshot,
              skuSnapshot: l.skuSnapshot,
              quantity: l.quantity,
              purchasePriceSnapshot: l.purchasePriceSnapshot,
              sellingPriceSnapshot: l.sellingPriceSnapshot,
              discountAmount: l.discountAmount,
              lineSubtotal: l.lineSubtotal,
            })),
          },
        },
        include: {
          items: true,
          cashier: { select: { id: true, name: true } },
        },
      })

      for (const l of lineItemsToCreate) {
        await tx.product.update({
          where: { id: l.productId },
          data: { stock: l.resultingStock },
        })

        await tx.inventoryMovement.create({
          data: {
            productId: l.productId,
            userId: cashierId,
            movementType: "SALE",
            quantityDelta: -l.quantity,
            previousStock: l.previousStock,
            resultingStock: l.resultingStock,
            reason: `Sale ${transactionNumber}`,
            referenceType: "TRANSACTION",
            referenceId: createdTx.id,
          },
        })
      }

      await tx.auditLog.create({
        data: {
          userId: cashierId,
          action: "COMPLETE_SALE",
          entityType: "Transaction",
          entityId: createdTx.id,
          metadata: {
            transactionNumber,
            totalAmount: totals.totalAmount,
            paymentMethod: input.paymentMethod,
            itemCount: lineItemsToCreate.length,
          },
        },
      })

      return createdTx
    })

    return {
      data: {
        ...serializeTransaction(result),
        items: result.items.map(serializeTransactionItem),
      },
    }
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Checkout failed" }
  }
}
