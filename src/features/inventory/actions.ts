"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/server/db"
import { requireSessionPermission } from "@/server/auth-guard"
import { executeStockAdjustment, type StockAdjustmentInput } from "@/server/services/inventory"

export async function getInventoryOverview() {
  await requireSessionPermission("viewInventory")

  const [products, movements] = await Promise.all([
    db.product.findMany({
      include: { category: { select: { name: true } } },
      orderBy: [{ stock: "asc" }, { name: "asc" }],
    }),
    db.inventoryMovement.findMany({
      include: {
        product: { select: { id: true, name: true, sku: true, unit: true } },
        user: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ])

  return {
    products: products.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      categoryName: p.category.name,
      stock: p.stock,
      minimumStock: p.minimumStock,
      unit: p.unit,
      isActive: p.isActive,
    })),
    movements,
  }
}

export async function adjustStockAction(input: StockAdjustmentInput) {
  const session = await requireSessionPermission("adjustInventory")

  const res = await executeStockAdjustment(session.user.id, input)
  if (!res.error) {
    revalidatePath("/inventory")
    revalidatePath("/products")
    revalidatePath("/pos")
    revalidatePath("/dashboard")
  }
  return res
}
