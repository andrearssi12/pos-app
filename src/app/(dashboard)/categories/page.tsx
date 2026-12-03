import { hasPermission } from "@/server/permissions"
import { requireSessionPermission } from "@/server/auth-guard"
import { getCategories } from "@/features/categories/actions"
import { CategoriesClient } from "@/features/categories/components/categories-client"

export default async function CategoriesPage() {
  const session = await requireSessionPermission("viewCategories")

  const { items } = await getCategories({ includeInactive: true, pageSize: 100 })
  const canManage = hasPermission(session.user.role, "manageCategories")

  return <CategoriesClient initialItems={items} canManage={canManage} />
}
