import { notFound } from "next/navigation"
import { auth } from "@/auth"
import { requirePermission } from "@/server/permissions"
import { getProductById } from "@/features/products/actions"
import { getCategories } from "@/features/categories/actions"
import { ProductForm } from "@/features/products/components/product-form"

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  requirePermission(session?.user?.role, "manageProducts")

  const { id } = await params
  const [product, { items: categories }] = await Promise.all([
    getProductById(id),
    getCategories({ includeInactive: false, pageSize: 100 }),
  ])

  if (!product) notFound()

  return (
    <ProductForm
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      initialData={product}
    />
  )
}
