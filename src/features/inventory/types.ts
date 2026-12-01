export interface ProductStockRow {
  id: string
  sku: string
  name: string
  categoryName: string
  stock: number
  minimumStock: number
  unit: string
  isActive: boolean
}

export interface MovementRow {
  id: string
  movementType: string
  quantityDelta: number
  previousStock: number
  resultingStock: number
  reason: string | null
  createdAt: string | Date
  product: { id: string; name: string; sku: string; unit: string }
  user: { id: string; name: string }
}

export type StockAdjustmentMode = "STOCK_IN" | "ADJUSTMENT_DELTA" | "STOCK_OPNAME"
