"use server"

import { db } from "@/server/db"
import { hasPermission } from "@/server/permissions"
import { requireSessionPermission } from "@/server/auth-guard"
import { formatEnumLabel } from "@/lib/utils"
import { resolveReportDateRange, type DatePreset } from "@/features/reports/lib/date-range"
import { startOfDay, endOfDay, subDays, format } from "date-fns"

export type { DatePreset }

export async function getDashboardData() {
  const session = await requireSessionPermission("viewDashboard")

  const canViewAll = hasPermission(session.user.role, "viewAllTransactions")
  const todayStart = startOfDay(new Date())
  const todayEnd = endOfDay(new Date())
  const sevenDaysAgo = startOfDay(subDays(new Date(), 6))

  const txFilter = canViewAll ? {} : { cashierId: session.user.id }

  const [
    todayAgg,
    todayItemsAgg,
    weekTransactions,
    activeProductCount,
    lowStockProducts,
    lowStockCountRows,
    recentTransactions,
    recentMovements,
  ] = await Promise.all([
    db.transaction.aggregate({
      where: {
        ...txFilter,
        status: "COMPLETED",
        createdAt: { gte: todayStart, lte: todayEnd },
      },
      _sum: { totalAmount: true },
      _count: { _all: true },
    }),
    db.transactionItem.aggregate({
      where: {
        transaction: {
          ...txFilter,
          status: "COMPLETED",
          createdAt: { gte: todayStart, lte: todayEnd },
        },
      },
      _sum: { quantity: true },
    }),
    db.transaction.findMany({
      where: {
        ...txFilter,
        status: "COMPLETED",
        createdAt: { gte: sevenDaysAgo, lte: todayEnd },
      },
      select: { createdAt: true, totalAmount: true, paymentMethod: true },
    }),
    db.product.count({ where: { isActive: true } }),
    db.$queryRaw<
      Array<{ id: string; name: string; sku: string; stock: number; minimumStock: number; unit: string }>
    >`
      SELECT id, name, sku, stock, "minimumStock", unit
      FROM "Product"
      WHERE "isActive" = true AND stock <= "minimumStock"
      ORDER BY stock ASC
      LIMIT 6
    `,
    db.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM "Product"
      WHERE "isActive" = true AND stock <= "minimumStock"
    `,
    db.transaction.findMany({
      where: txFilter,
      select: {
        id: true,
        transactionNumber: true,
        totalAmount: true,
        paymentMethod: true,
        status: true,
        createdAt: true,
        cashier: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    canViewAll
      ? db.inventoryMovement.findMany({
          select: {
            id: true,
            movementType: true,
            quantityDelta: true,
            createdAt: true,
            product: { select: { name: true } },
            user: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 6,
        })
      : Promise.resolve([]),
  ])

  const revenueToday = Number(todayAgg._sum.totalAmount ?? 0)
  const transactionsToday = todayAgg._count._all
  const itemsSoldToday = Number(todayItemsAgg._sum.quantity ?? 0)
  const lowStockCount = Number(lowStockCountRows[0]?.count ?? 0)

  // Daily revenue series for last 7 days
  const dailyMap = new Map<string, { date: string; revenue: number; count: number }>()
  for (let i = 6; i >= 0; i--) {
    const d = format(subDays(new Date(), i), "MMM dd")
    dailyMap.set(d, { date: d, revenue: 0, count: 0 })
  }
  for (const t of weekTransactions) {
    const d = format(t.createdAt, "MMM dd")
    const entry = dailyMap.get(d)
    if (entry) {
      entry.revenue += Number(t.totalAmount)
      entry.count += 1
    }
  }

  // Payment breakdown
  const paymentMap = new Map<string, number>()
  for (const t of weekTransactions) {
    paymentMap.set(t.paymentMethod, (paymentMap.get(t.paymentMethod) ?? 0) + Number(t.totalAmount))
  }

  return {
    summary: {
      revenueToday,
      transactionsToday,
      itemsSoldToday,
      activeProductCount,
      lowStockCount,
    },
    revenueSeries: Array.from(dailyMap.values()),
    paymentBreakdown: Array.from(paymentMap.entries()).map(([method, amount]) => ({
      method: formatEnumLabel(method),
      amount,
    })),
    lowStockProducts,
    recentTransactions: recentTransactions.map((t) => ({
      id: t.id,
      transactionNumber: t.transactionNumber,
      cashierName: t.cashier.name,
      totalAmount: Number(t.totalAmount),
      paymentMethod: t.paymentMethod,
      status: t.status,
      createdAt: t.createdAt,
    })),
    recentMovements: recentMovements.map((m) => ({
      id: m.id,
      productName: m.product.name,
      userName: m.user.name,
      movementType: m.movementType,
      quantityDelta: m.quantityDelta,
      createdAt: m.createdAt,
    })),
  }
}

export async function getSalesReportData(params?: {
  preset?: DatePreset
  from?: string
  to?: string
}) {
  await requireSessionPermission("viewReports")

  const preset = params?.preset ?? "7d"
  const { from, to } = resolveReportDateRange(preset, params?.from, params?.to)

  const transactions = await db.transaction.findMany({
    where: {
      status: "COMPLETED",
      createdAt: { gte: from, lte: to },
    },
    select: {
      createdAt: true,
      totalAmount: true,
      paymentMethod: true,
      items: {
        select: {
          productId: true,
          productNameSnapshot: true,
          skuSnapshot: true,
          quantity: true,
          lineSubtotal: true,
          purchasePriceSnapshot: true,
          product: {
            select: {
              category: { select: { name: true } },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  })

  let totalRevenue = 0
  let totalItemsSold = 0
  let estimatedGrossProfit = 0

  const dailyMap = new Map<string, { date: string; revenue: number; transactions: number }>()
  const productMap = new Map<
    string,
    { productId: string; name: string; sku: string; quantity: number; revenue: number; profit: number }
  >()
  const categoryMap = new Map<string, { name: string; quantity: number; revenue: number }>()
  const paymentMap = new Map<string, { method: string; count: number; amount: number }>()

  for (const tx of transactions) {
    const txTotal = Number(tx.totalAmount)
    totalRevenue += txTotal

    const dayKey = format(tx.createdAt, "dd MMM")
    const dayEntry = dailyMap.get(dayKey) ?? { date: dayKey, revenue: 0, transactions: 0 }
    dayEntry.revenue += txTotal
    dayEntry.transactions += 1
    dailyMap.set(dayKey, dayEntry)

    const pmEntry = paymentMap.get(tx.paymentMethod) ?? {
      method: formatEnumLabel(tx.paymentMethod),
      count: 0,
      amount: 0,
    }
    pmEntry.count += 1
    pmEntry.amount += txTotal
    paymentMap.set(tx.paymentMethod, pmEntry)

    for (const item of tx.items) {
      totalItemsSold += item.quantity
      const lineRev = Number(item.lineSubtotal)
      const lineCost = Number(item.purchasePriceSnapshot) * item.quantity
      const lineProfit = lineRev - lineCost
      estimatedGrossProfit += lineProfit

      const pEntry = productMap.get(item.productId) ?? {
        productId: item.productId,
        name: item.productNameSnapshot,
        sku: item.skuSnapshot,
        quantity: 0,
        revenue: 0,
        profit: 0,
      }
      pEntry.quantity += item.quantity
      pEntry.revenue += lineRev
      pEntry.profit += lineProfit
      productMap.set(item.productId, pEntry)

      const catName = item.product?.category?.name ?? "Uncategorized"
      const cEntry = categoryMap.get(catName) ?? { name: catName, quantity: 0, revenue: 0 }
      cEntry.quantity += item.quantity
      cEntry.revenue += lineRev
      categoryMap.set(catName, cEntry)
    }
  }

  return {
    range: { from: from.toISOString(), to: to.toISOString(), preset },
    summary: {
      totalRevenue,
      transactionCount: transactions.length,
      totalItemsSold,
      estimatedGrossProfit,
    },
    dailySeries: Array.from(dailyMap.values()),
    bestSellingProducts: Array.from(productMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 15),
    salesByCategory: Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue),
    paymentBreakdown: Array.from(paymentMap.values()).sort((a, b) => b.amount - a.amount),
  }
}
