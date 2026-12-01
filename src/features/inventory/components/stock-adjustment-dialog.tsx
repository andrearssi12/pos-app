"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { adjustStockAction } from "@/features/inventory/actions"
import type { ProductStockRow, StockAdjustmentMode } from "@/features/inventory/types"

interface StockAdjustmentDialogProps {
  product: ProductStockRow | null
  onClose: () => void
  onSuccess: () => void
}

export function StockAdjustmentDialog({
  product,
  onClose,
  onSuccess,
}: StockAdjustmentDialogProps) {
  const [mode, setMode] = useState<StockAdjustmentMode>("STOCK_IN")
  const [quantity, setQuantity] = useState("")
  const [reason, setReason] = useState("")
  const [submitting, setSubmitting] = useState(false)

  function handleOpenChange(open: boolean) {
    if (!open) {
      setMode("STOCK_IN")
      setQuantity("")
      setReason("")
      onClose()
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!product) return
    setSubmitting(true)
    try {
      const res = await adjustStockAction({
        productId: product.id,
        mode,
        quantity: Number(quantity),
        reason,
      })
      if (res.error) {
        toast.error(res.error)
      } else {
        toast.success("Stock updated successfully")
        setMode("STOCK_IN")
        setQuantity("")
        setReason("")
        onClose()
        onSuccess()
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={!!product} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adjust Stock: {product?.name}</DialogTitle>
          <DialogDescription>
            Current stock: {product?.stock} {product?.unit}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="adj-mode">Adjustment Type</Label>
            <select
              id="adj-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as StockAdjustmentMode)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="STOCK_IN">Stock In (Add quantity)</option>
              <option value="ADJUSTMENT_DELTA">Manual Adjustment (+/- delta)</option>
              <option value="STOCK_OPNAME">Stock Opname (Set exact count)</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="adj-qty">
              {mode === "STOCK_IN"
                ? "Quantity to Add"
                : mode === "STOCK_OPNAME"
                  ? "Actual Counted Stock"
                  : "Quantity Delta (e.g. -2 or 5)"}
            </Label>
            <Input
              id="adj-qty"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adj-reason">Reason *</Label>
            <Textarea
              id="adj-reason"
              placeholder="Restock from supplier, damaged item, opname count..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Apply Adjustment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
