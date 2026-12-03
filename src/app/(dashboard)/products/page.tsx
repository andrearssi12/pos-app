import { hasPermission } from "@/server/permissions"
import { requireSessionPermission } from "@/server/auth-guard"
import { getProducts } from "@/features/products/actions"
import { getCategories } from "@/features/categories/actions"
import { getStoreSettings } from "@/features/settings/actions"
import { ProductsClient } from "@/features/products/components/products-client"

export default async function ProductsPage() {
  const session = await requireSessionPermission("viewProducts")

  const [{ items }, { items: categories }, settings] = await Promise.all([
    getProducts({ includeInactive: true, pageSize: 100 }),
    getCategories({ includeInactive: false, pageSize: 100 }),
    getStoreSettings(),
  ])

  const canManage = hasPermission(session.user.role, "manageProducts")

  return (
    <ProductsClient
      initialItems={items}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      canManage={canManage}
      currency={settings.currency}
    />
  )
}
