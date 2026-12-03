"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { db } from "@/server/db"
import { requireSessionPermission } from "@/server/auth-guard"
import { createAuditLog } from "@/server/audit"
import { serializeProduct } from "@/server/serializers"
import { buildCsv } from "@/lib/csv"

const productSchema = z.object({
  sku: z.string().min(1, "SKU is required").max(64),
  barcode: z.string().max(64).optional().nullable(),
  name: z.string().min(1, "Product name is required").max(150),
  description: z.string().max(1000).optional().nullable(),
  categoryId: z.string().min(1, "Category is required"),
  purchasePrice: z.coerce.number().min(0, "Purchase price must be >= 0"),
  sellingPrice: z.coerce.number().min(0, "Selling price must be >= 0"),
  stock: z.coerce.number().int().min(0, "Stock must be >= 0"),
  minimumStock: z.coerce.number().int().min(0, "Minimum stock must be >= 0"),
  unit: z.string().min(1, "Unit is required").max(30),
  imageUrl: z.string().max(500).optional().nullable(),
  isActive: z.boolean().default(true),
})

export type ProductFormInput = z.infer<typeof productSchema>

function normalizeProductFields(data: Omit<ProductFormInput, "stock">) {
  return {
    sku: data.sku.trim(),
    barcode: data.barcode?.trim() || null,
    name: data.name.trim(),
    description: data.description?.trim() || null,
    categoryId: data.categoryId,
    purchasePrice: data.purchasePrice,
    sellingPrice: data.sellingPrice,
    minimumStock: data.minimumStock,
    unit: data.unit.trim(),
    imageUrl: data.imageUrl?.trim() || null,
    isActive: data.isActive,
  }
}

export async function getProducts(params?: {
  search?: string
  categoryId?: string
  stockStatus?: "all" | "low" | "out" | "in"
  includeInactive?: boolean
  page?: number
  pageSize?: number
}) {
  await requireSessionPermission("viewProducts")

  const search = params?.search?.trim()
  const page = Math.max(1, params?.page ?? 1)
  const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 20))

  const where: Record<string, unknown> = {
    ...(params?.includeInactive ? {} : { isActive: true }),
    ...(params?.categoryId && params.categoryId !== "all"
      ? { categoryId: params.categoryId }
      : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { sku: { contains: search, mode: "insensitive" } },
            { barcode: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  }

  if (params?.stockStatus === "out") {
    where.stock = { lte: 0 }
  }

  const requiresStockRatioFilter = params?.stockStatus === "low" || params?.stockStatus === "in"

  if (!requiresStockRatioFilter) {
    const [rows, total] = await Promise.all([
      db.product.findMany({
        where,
        include: { category: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.product.count({ where }),
    ])

    return {
      items: rows.map(serializeProduct),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    }
  }

  const allMatching = await db.product.findMany({
    where,
    include: { category: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  })

  const filtered =
    params?.stockStatus === "low"
      ? allMatching.filter((p) => p.stock > 0 && p.stock <= p.minimumStock)
      : allMatching.filter((p) => p.stock > p.minimumStock)

  const total = filtered.length
  const items = filtered.slice((page - 1) * pageSize, page * pageSize).map(serializeProduct)

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  }
}

export async function getProductById(id: string) {
  await requireSessionPermission("viewProducts")

  const product = await db.product.findUnique({
    where: { id },
    include: { category: true },
  })
  return product ? serializeProduct(product) : null
}

export async function createProduct(input: ProductFormInput) {
  const session = await requireSessionPermission("manageProducts")

  const parsed = productSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid product data" }
  }

  const fields = normalizeProductFields(parsed.data)

  const skuExists = await db.product.findUnique({ where: { sku: fields.sku } })
  if (skuExists) return { error: "SKU already exists" }

  if (fields.barcode) {
    const barcodeExists = await db.product.findUnique({ where: { barcode: fields.barcode } })
    if (barcodeExists) return { error: "Barcode already assigned to another product" }
  }

  const product = await db.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        ...fields,
        stock: parsed.data.stock,
      },
    })

    if (parsed.data.stock > 0) {
      await tx.inventoryMovement.create({
        data: {
          productId: created.id,
          userId: session.user.id,
          movementType: "INITIAL_STOCK",
          quantityDelta: parsed.data.stock,
          previousStock: 0,
          resultingStock: parsed.data.stock,
          reason: "Initial product stock",
          referenceType: "PRODUCT",
          referenceId: created.id,
        },
      })
    }

    return created
  })

  await createAuditLog({
    userId: session.user.id,
    action: "CREATE_PRODUCT",
    entityType: "Product",
    entityId: product.id,
    metadata: { sku: product.sku, name: product.name },
  })

  revalidatePath("/products")
  revalidatePath("/inventory")
  revalidatePath("/pos")
  return { data: serializeProduct(product) }
}

export async function updateProduct(id: string, input: Omit<ProductFormInput, "stock">) {
  const session = await requireSessionPermission("manageProducts")

  const updateSchema = productSchema.omit({ stock: true })
  const parsed = updateSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid product data" }
  }

  const fields = normalizeProductFields(parsed.data)

  const skuConflict = await db.product.findFirst({
    where: { sku: fields.sku, NOT: { id } },
  })
  if (skuConflict) return { error: "SKU already exists on another product" }

  if (fields.barcode) {
    const barcodeConflict = await db.product.findFirst({
      where: { barcode: fields.barcode, NOT: { id } },
    })
    if (barcodeConflict) return { error: "Barcode already exists on another product" }
  }

  const updated = await db.product.update({
    where: { id },
    data: fields,
  })

  await createAuditLog({
    userId: session.user.id,
    action: "UPDATE_PRODUCT",
    entityType: "Product",
    entityId: updated.id,
    metadata: { sku: updated.sku, name: updated.name },
  })

  revalidatePath("/products")
  revalidatePath(`/products/${id}`)
  revalidatePath("/pos")
  return { data: serializeProduct(updated) }
}

export async function toggleProductStatus(id: string) {
  const session = await requireSessionPermission("manageProducts")

  const existing = await db.product.findUnique({ where: { id } })
  if (!existing) return { error: "Product not found" }

  const updated = await db.product.update({
    where: { id },
    data: { isActive: !existing.isActive },
  })

  await createAuditLog({
    userId: session.user.id,
    action: updated.isActive ? "ACTIVATE_PRODUCT" : "ARCHIVE_PRODUCT",
    entityType: "Product",
    entityId: id,
  })

  revalidatePath("/products")
  revalidatePath("/pos")
  return { data: { isActive: updated.isActive } }
}

export async function deleteOrArchiveProduct(id: string) {
  const session = await requireSessionPermission("manageProducts")

  const txItemCount = await db.transactionItem.count({ where: { productId: id } })
  if (txItemCount > 0) {
    await db.product.update({ where: { id }, data: { isActive: false } })
    await createAuditLog({
      userId: session.user.id,
      action: "ARCHIVE_PRODUCT",
      entityType: "Product",
      entityId: id,
      metadata: { reason: "Referenced in transaction history" },
    })
    revalidatePath("/products")
    return { archived: true, message: "Product has transaction history and was archived instead of deleted." }
  }

  await db.$transaction(async (tx) => {
    await tx.inventoryMovement.deleteMany({ where: { productId: id } })
    await tx.product.delete({ where: { id } })
  })

  await createAuditLog({
    userId: session.user.id,
    action: "DELETE_PRODUCT",
    entityType: "Product",
    entityId: id,
  })

  revalidatePath("/products")
  return { deleted: true }
}

export async function exportProductsCsv() {
  await requireSessionPermission("viewProducts")

  const products = await db.product.findMany({
    include: { category: true },
    orderBy: { sku: "asc" },
  })

  return buildCsv(
    ["SKU", "Barcode", "Name", "Category", "PurchasePrice", "SellingPrice", "Stock", "MinimumStock", "Unit", "Status"],
    products.map((p) => [
      p.sku,
      p.barcode ?? "",
      p.name,
      p.category.name,
      Number(p.purchasePrice),
      Number(p.sellingPrice),
      p.stock,
      p.minimumStock,
      p.unit,
      p.isActive ? "Active" : "Inactive",
    ])
  )
}
