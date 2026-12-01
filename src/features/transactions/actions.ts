"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/server/db"
import { hasPermission } from "@/server/permissions"
import { requireSessionPermission } from "@/server/auth-guard"
import { serializeTransaction, serializeTransactionItem } from "@/server/serializers"
import { buildCsv } from "@/lib/csv"
import type { MovementType, PaymentMethod, TransactionStatus } from "@prisma/client"

export async function getTransactions(params?: {
  search?: string
  status?: string
  paymentMethod?: string
  page?: number
  pageSize?: number
}) {
  const session = await requireSessionPermission("viewOwnTransactions")

  const canViewAll = hasPermission(session.user.role, "viewAllTransactions")
  const search = params?.search?.trim()
  const page = Math.max(1, params?.page ?? 1)
  const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 25))

  const where = {
    ...(canViewAll ? {} : { cashierId: session.user.id }),
    ...(params?.status && params.status !== "all"
      ? { status: params.status as TransactionStatus }
      : {}),
    ...(params?.paymentMethod && params.paymentMethod !== "all"
      ? { paymentMethod: params.paymentMethod as PaymentMethod }
      : {}),
    ...(search
      ? {
          transactionNumber: { contains: search, mode: "insensitive" as const },
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.transaction.findMany({
      where,
      include: {
        cashier: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.transaction.count({ where }),
  ])

  return {
    items: items.map(serializeTransaction),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  }
}

export async function getTransactionById(id: string) {
  const session = await requireSessionPermission("viewOwnTransactions")

  const tx = await db.transaction.findUnique({
    where: { id },
    include: {
      cashier: { select: { id: true, name: true, email: true } },
      items: true,
    },
  })

  if (!tx) return null

  const canViewAll = hasPermission(session.user.role, "viewAllTransactions")
  if (!canViewAll && tx.cashierId !== session.user.id) {
    throw new Error("Unauthorized")
  }

  return {
    ...serializeTransaction(tx),
    items: tx.items.map(serializeTransactionItem),
  }
}

export async function reverseTransaction(
  id: string,
  action: "CANCELLED" | "REFUNDED",
  reason: string
) {
  const session = await requireSessionPermission("cancelOrRefundTransaction")

  if (!reason.trim()) {
    return { error: "A reason is required to cancel or refund a transaction" }
  }

  try {
    await db.$transaction(async (tx) => {
      const existing = await tx.transaction.findUnique({
        where: { id },
        include: { items: true },
      })

      if (!existing) throw new Error("Transaction not found")
      if (existing.status !== "COMPLETED") {
        throw new Error(`Transaction is already ${existing.status}`)
      }

      await tx.transaction.update({
        where: { id },
        data: {
          status: action,
          notes: existing.notes ? `${existing.notes}\n[${action}] ${reason}` : `[${action}] ${reason}`,
        },
      })

      const movementType: MovementType =
        action === "CANCELLED" ? "CANCELLATION_REVERSAL" : "RETURN"

      for (const item of existing.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } })
        if (!product) continue

        const previousStock = product.stock
        const resultingStock = previousStock + item.quantity

        await tx.product.update({
          where: { id: product.id },
          data: { stock: resultingStock },
        })

        await tx.inventoryMovement.create({
          data: {
            productId: product.id,
            userId: session.user.id,
            movementType,
            quantityDelta: item.quantity,
            previousStock,
            resultingStock,
            reason: `${action}: ${reason}`,
            referenceType: "TRANSACTION",
            referenceId: existing.id,
          },
        })
      }

      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: action === "CANCELLED" ? "CANCEL_TRANSACTION" : "REFUND_TRANSACTION",
          entityType: "Transaction",
          entityId: id,
          metadata: { transactionNumber: existing.transactionNumber, reason },
        },
      })
    })

    revalidatePath("/transactions")
    revalidatePath(`/transactions/${id}`)
    revalidatePath("/products")
    revalidatePath("/inventory")
    revalidatePath("/dashboard")
    revalidatePath("/reports")

    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to reverse transaction" }
  }
}

export async function exportTransactionsCsv() {
  await requireSessionPermission("viewAllTransactions")

  const transactions = await db.transaction.findMany({
    include: { cashier: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 2000,
  })

  return buildCsv(
    [
      "TransactionNumber",
      "Date",
      "Cashier",
      "PaymentMethod",
      "Status",
      "Subtotal",
      "Discount",
      "Tax",
      "Total",
      "AmountPaid",
      "Change",
    ],
    transactions.map((t) => [
      t.transactionNumber,
      t.createdAt.toISOString(),
      t.cashier.name,
      t.paymentMethod,
      t.status,
      Number(t.subtotal),
      Number(t.discountAmount),
      Number(t.taxAmount),
      Number(t.totalAmount),
      Number(t.amountPaid),
      Number(t.changeAmount),
    ])
  )
}
