import { auth } from "@/auth"
import { hasPermission, requirePermission } from "@/server/permissions"
import { getCategories } from "@/features/categories/actions"
import { CategoriesClient } from "@/features/categories/components/categories-client"

export default async function CategoriesPage() {
  const session = await auth()
  requirePermission(session?.user?.role, "viewCategories")

  const { items } = await getCategories({ includeInactive: true, pageSize: 100 })
  const canManage = hasPermission(session?.user?.role, "manageCategories")

  return <CategoriesClient initialItems={items} canManage={canManage} />
}
