"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Plus, Search, Download, Pencil, Archive, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency } from "@/lib/utils"
import { downloadCsvFile } from "@/lib/csv"
import { PageHeader } from "@/components/shared/page-header"
import { toggleProductStatus, exportProductsCsv } from "@/features/products/actions"

interface ProductRow {
  id: string
  sku: string
  barcode: string | null
  name: string
  categoryId: string
  category: { id: string; name: string }
  purchasePrice: number
  sellingPrice: number
  stock: number
  minimumStock: number
  unit: string
  isActive: boolean
}

interface ProductsClientProps {
  initialItems: ProductRow[]
  categories: { id: string; name: string }[]
  canManage: boolean
  currency: string
}

export function ProductsClient({
  initialItems,
  categories,
  canManage,
  currency,
}: ProductsClientProps) {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out">("all")

  const filtered = initialItems.filter((p) => {
    const q = search.toLowerCase()
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.barcode?.toLowerCase().includes(q) ?? false)

    const matchesCategory = categoryFilter === "all" || p.categoryId === categoryFilter
    const matchesStock =
      stockFilter === "all"
        ? true
        : stockFilter === "out"
          ? p.stock <= 0
          : p.stock > 0 && p.stock <= p.minimumStock

    return matchesSearch && matchesCategory && matchesStock
  })

  async function handleToggle(id: string, isActive: boolean) {
    const res = await toggleProductStatus(id)
    if (res.error) toast.error(res.error)
    else {
      toast.success(isActive ? "Product archived" : "Product activated")
      router.refresh()
    }
  }

  async function handleExport() {
    try {
      const csv = await exportProductsCsv()
      downloadCsvFile(csv, `products-${new Date().toISOString().slice(0, 10)}.csv`)
      toast.success("Products exported to CSV")
    } catch {
      toast.error("Failed to export CSV")
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Manage your product catalog, barcodes, and pricing"
        actions={
          <>
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            {canManage && (
              <Button render={<Link href="/products/new" />}>
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Button>
            )}
          </>
        }
      />

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <CardTitle className="text-base">Catalog ({filtered.length})</CardTitle>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Name, SKU, or barcode..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as "all" | "low" | "out")}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="all">All Stock</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU / Barcode</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={canManage ? 8 : 7} className="text-center py-8 text-muted-foreground">
                      No products match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((p) => {
                    const isOut = p.stock <= 0
                    const isLow = p.stock > 0 && p.stock <= p.minimumStock
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <div>{p.sku}</div>
                          {p.barcode && <div className="font-mono">{p.barcode}</div>}
                        </TableCell>
                        <TableCell>{p.category.name}</TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {formatCurrency(p.purchasePrice, currency)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(p.sellingPrice, currency)}
                        </TableCell>
                        <TableCell className="text-right">
                          <span
                            className={
                              isOut
                                ? "text-destructive font-semibold"
                                : isLow
                                  ? "text-amber-600 font-semibold"
                                  : ""
                            }
                          >
                            {p.stock} {p.unit}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1 flex-wrap">
                            <Badge variant={p.isActive ? "default" : "secondary"}>
                              {p.isActive ? "Active" : "Archived"}
                            </Badge>
                            {isOut && <Badge variant="destructive">Out</Badge>}
                            {isLow && (
                              <Badge variant="outline" className="border-amber-500 text-amber-600">
                                Low
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        {canManage && (
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                render={<Link href={`/products/${p.id}`} />}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => handleToggle(p.id, p.isActive)}
                              >
                                {p.isActive ? (
                                  <Archive className="h-4 w-4" />
                                ) : (
                                  <RotateCcw className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
