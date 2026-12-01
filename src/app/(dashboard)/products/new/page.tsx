import { auth } from "@/auth"
import { requirePermission } from "@/server/permissions"
import { getCategories } from "@/features/categories/actions"
import { ProductForm } from "@/features/products/components/product-form"

export default async function NewProductPage() {
  const session = await auth()
  requirePermission(session?.user?.role, "manageProducts")

  const { items: categories } = await getCategories({ includeInactive: false, pageSize: 100 })

  return (
    <ProductForm
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
    />
  )
}
