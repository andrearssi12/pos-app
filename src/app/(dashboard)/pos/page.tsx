import { auth } from "@/auth"
import { requirePermission } from "@/server/permissions"
import { db } from "@/server/db"
import { getStoreSettings } from "@/features/settings/actions"
import { PosClient } from "@/features/pos/components/pos-client"

export default async function PosPage() {
  const session = await auth()
  requirePermission(session?.user?.role, "processSales")

  const [products, categories, storeSettings] = await Promise.all([
    db.product.findMany({
      where: { isActive: true },
      include: { category: { select: { id: true, name: true } } },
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
        id: p.id,
        sku: p.sku,
        barcode: p.barcode,
        name: p.name,
        categoryId: p.categoryId,
        category: p.category,
        sellingPrice: Number(p.sellingPrice),
        stock: p.stock,
        unit: p.unit,
        isActive: p.isActive,
      }))}
      categories={categories}
      storeSettings={storeSettings}
    />
  )
}
