"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { db } from "@/server/db"
import { requireSessionPermission } from "@/server/auth-guard"
import { createAuditLog } from "@/server/audit"

const categorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(100),
  description: z.string().max(500).optional().nullable(),
})

export async function getCategories(params?: {
  search?: string
  includeInactive?: boolean
  page?: number
  pageSize?: number
}) {
  await requireSessionPermission("viewCategories")

  const search = params?.search?.trim()
  const page = Math.max(1, params?.page ?? 1)
  const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 20))

  const where = {
    ...(params?.includeInactive ? {} : { isActive: true }),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { description: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.category.findMany({
      where,
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.category.count({ where }),
  ])

  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) }
}

export async function createCategory(input: z.infer<typeof categorySchema>) {
  const session = await requireSessionPermission("manageCategories")

  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  const existing = await db.category.findUnique({ where: { name: parsed.data.name } })
  if (existing) {
    return { error: "A category with this name already exists" }
  }

  const category = await db.category.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description ?? null,
    },
  })

  await createAuditLog({
    userId: session.user.id,
    action: "CREATE_CATEGORY",
    entityType: "Category",
    entityId: category.id,
    metadata: { name: category.name },
  })

  revalidatePath("/categories")
  revalidatePath("/products")
  return { data: category }
}

export async function updateCategory(id: string, input: z.infer<typeof categorySchema>) {
  const session = await requireSessionPermission("manageCategories")

  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" }
  }

  const conflict = await db.category.findFirst({
    where: { name: parsed.data.name, NOT: { id } },
  })
  if (conflict) {
    return { error: "Another category with this name already exists" }
  }

  const category = await db.category.update({
    where: { id },
    data: {
      name: parsed.data.name,
      description: parsed.data.description ?? null,
    },
  })

  await createAuditLog({
    userId: session.user.id,
    action: "UPDATE_CATEGORY",
    entityType: "Category",
    entityId: category.id,
    metadata: { name: category.name },
  })

  revalidatePath("/categories")
  revalidatePath("/products")
  return { data: category }
}

export async function toggleCategoryStatus(id: string) {
  const session = await requireSessionPermission("manageCategories")

  const existing = await db.category.findUnique({ where: { id } })
  if (!existing) return { error: "Category not found" }

  const updated = await db.category.update({
    where: { id },
    data: { isActive: !existing.isActive },
  })

  await createAuditLog({
    userId: session.user.id,
    action: updated.isActive ? "ACTIVATE_CATEGORY" : "ARCHIVE_CATEGORY",
    entityType: "Category",
    entityId: id,
  })

  revalidatePath("/categories")
  return { data: updated }
}

export async function deleteCategory(id: string) {
  const session = await requireSessionPermission("manageCategories")

  const productCount = await db.product.count({ where: { categoryId: id } })
  if (productCount > 0) {
    return { error: "Cannot delete category that still has products. Archive it instead." }
  }

  await db.category.delete({ where: { id } })
  await createAuditLog({
    userId: session.user.id,
    action: "DELETE_CATEGORY",
    entityType: "Category",
    entityId: id,
  })

  revalidatePath("/categories")
  return { success: true }
}
