"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, ArrowUpDown, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { PageHeader } from "@/components/shared/page-header"
import { StockStatusBadge } from "@/components/shared/status-badges"
import { InventoryMovementsTable } from "@/features/inventory/components/inventory-movements-table"
import { StockAdjustmentDialog } from "@/features/inventory/components/stock-adjustment-dialog"
import type { MovementRow, ProductStockRow } from "@/features/inventory/types"

interface InventoryClientProps {
  products: ProductStockRow[]
  movements: MovementRow[]
  canAdjust: boolean
}

export function InventoryClient({ products, movements, canAdjust }: InventoryClientProps) {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [selectedProduct, setSelectedProduct] = useState<ProductStockRow | null>(null)

  const lowStockCount = products.filter((p) => p.isActive && p.stock <= p.minimumStock).length

  const filteredProducts = products.filter((p) => {
    const q = search.toLowerCase()
    return !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        description="Monitor stock levels, perform stock opname, and audit movements"
        actions={
          lowStockCount > 0 ? (
            <Badge variant="outline" className="border-amber-500 text-amber-600 px-3 py-1.5 w-fit">
              <AlertTriangle className="h-4 w-4 mr-1.5" />
              {lowStockCount} product(s) at or below minimum stock
            </Badge>
          ) : undefined
        }
      />

      <Tabs defaultValue="stock">
        <TabsList>
          <TabsTrigger value="stock">Current Stock</TabsTrigger>
          <TabsTrigger value="movements">Movement History</TabsTrigger>
        </TabsList>

        <TabsContent value="stock" className="mt-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <CardTitle className="text-base">Stock Levels ({filteredProducts.length})</CardTitle>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search product or SKU..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Current Stock</TableHead>
                    <TableHead className="text-right">Min Stock</TableHead>
                    <TableHead>Status</TableHead>
                    {canAdjust && <TableHead className="text-right">Action</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{p.sku}</TableCell>
                      <TableCell>{p.categoryName}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {p.stock} {p.unit}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {p.minimumStock} {p.unit}
                      </TableCell>
                      <TableCell>
                        <StockStatusBadge stock={p.stock} minimumStock={p.minimumStock} />
                      </TableCell>
                      {canAdjust && (
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => setSelectedProduct(p)}>
                            <ArrowUpDown className="h-3.5 w-3.5 mr-1.5" />
                            Adjust
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="movements" className="mt-4">
          <InventoryMovementsTable movements={movements} />
        </TabsContent>
      </Tabs>

      <StockAdjustmentDialog
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onSuccess={() => router.refresh()}
      />
    </div>
  )
}
