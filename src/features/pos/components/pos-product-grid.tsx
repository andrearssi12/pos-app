"use client"

import { useRef, useState } from "react"
import { Barcode, Camera, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"
import type { PosProduct } from "@/features/pos/types"

interface PosProductGridProps {
  products: PosProduct[]
  categories: { id: string; name: string }[]
  currency: string
  search: string
  onSearchChange: (value: string) => void
  selectedCategory: string
  onCategoryChange: (categoryId: string) => void
  onSelectProduct: (product: PosProduct) => void
  onBarcodeSubmit: (code: string) => void
  onOpenScanner: () => void
}

export function PosProductGrid({
  products,
  categories,
  currency,
  search,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onSelectProduct,
  onBarcodeSubmit,
  onOpenScanner,
}: PosProductGridProps) {
  const barcodeInputRef = useRef<HTMLInputElement | null>(null)
  const [barcodeInput, setBarcodeInput] = useState("")

  return (
    <div className="flex-1 flex flex-col min-w-0 space-y-4 overflow-hidden">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onBarcodeSubmit(barcodeInput)
            setBarcodeInput("")
          }}
          className="flex gap-2 flex-1"
        >
          <div className="relative flex-1">
            <Barcode className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              ref={barcodeInputRef}
              placeholder="Scan USB / type barcode & press Enter..."
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="pl-8"
            />
          </div>
          <Button type="submit" variant="secondary">
            Add
          </Button>
        </form>

        <Button onClick={onOpenScanner} className="shrink-0">
          <Camera className="h-4 w-4 mr-2" />
          Camera Scan
        </Button>
      </div>

      {/* Search + Category Filter */}
      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products by name, SKU, or barcode..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <Button
            size="sm"
            variant={selectedCategory === "all" ? "default" : "outline"}
            onClick={() => onCategoryChange("all")}
          >
            All
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat.id}
              size="sm"
              variant={selectedCategory === cat.id ? "default" : "outline"}
              onClick={() => onCategoryChange(cat.id)}
              className="shrink-0"
            >
              {cat.name}
            </Button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      <div className="flex-1 overflow-y-auto pb-20 lg:pb-2">
        {products.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            No matching active products found.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {products.map((p) => {
              const outOfStock = p.stock <= 0
              return (
                <Card
                  key={p.id}
                  onClick={() => !outOfStock && onSelectProduct(p)}
                  className={`cursor-pointer transition-all hover:border-primary/60 active:scale-[0.99] ${
                    outOfStock ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  <CardContent className="p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-1">
                      <Badge variant="outline" className="text-[10px]">
                        {p.category.name}
                      </Badge>
                      <Badge variant={outOfStock ? "destructive" : "secondary"} className="text-[10px]">
                        {p.stock} {p.unit}
                      </Badge>
                    </div>
                    <div>
                      <h3 className="font-medium text-sm line-clamp-2 leading-snug">{p.name}</h3>
                      <p className="text-[11px] text-muted-foreground font-mono mt-0.5">{p.sku}</p>
                    </div>
                    <div className="font-bold text-primary text-sm">
                      {formatCurrency(p.sellingPrice, currency)}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
