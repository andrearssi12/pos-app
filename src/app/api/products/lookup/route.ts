import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@/server/db"
import { serializeProduct } from "@/server/serializers"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const barcode = searchParams.get("barcode")?.trim()
  const q = searchParams.get("q")?.trim()
  const categoryId = searchParams.get("categoryId")?.trim()

  if (barcode) {
    const product = await db.product.findFirst({
      where: {
        OR: [{ barcode }, { sku: barcode }],
      },
      include: { category: { select: { id: true, name: true } } },
    })

    if (!product) {
      return NextResponse.json({ error: "Product not found for this barcode", code: "NOT_FOUND" }, { status: 404 })
    }
    if (!product.isActive) {
      return NextResponse.json({ error: `Product "${product.name}" is inactive and cannot be sold`, code: "INACTIVE" }, { status: 400 })
    }

    return NextResponse.json({ product: serializeProduct(product) })
  }

  const products = await db.product.findMany({
    where: {
      isActive: true,
      ...(categoryId && categoryId !== "all" ? { categoryId } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
              { barcode: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { category: { select: { id: true, name: true } } },
    orderBy: { name: "asc" },
    take: 50,
  })

  return NextResponse.json({ products: products.map(serializeProduct) })
}
