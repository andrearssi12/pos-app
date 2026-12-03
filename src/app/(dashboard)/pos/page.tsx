import { db } from "@/server/db"
import { requireSessionPermission } from "@/server/auth-guard"
import { getStoreSettings } from "@/features/settings/actions"
import { PosClient } from "@/features/pos/components/pos-client"

export default async function PosPage() {
  await requireSessionPermission("processSales")

  const [products, categories, storeSettings] = await Promise.all([
    db.product.findMany({
      where: { isActive: true },
      select: {
        id: true,
        sku: true,
        barcode: true,
        name: true,
        categoryId: true,
        category: { select: { id: true, name: true } },
        sellingPrice: true,
        stock: true,
        unit: true,
        isActive: true,
      },
      orderBy: { name: "asc" },
    }),
    db.category.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    getStoreSettings(),
  ])

  return (
    <PosClient
      initialProducts={products.map((p) => ({
        ...p,
        sellingPrice: Number(p.sellingPrice),
      }))}
      categories={categories}
      storeSettings={storeSettings}
    />
  )
}
