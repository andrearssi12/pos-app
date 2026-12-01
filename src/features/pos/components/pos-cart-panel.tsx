"use client"

import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { formatCurrency } from "@/lib/utils"
import { calculateLineSubtotal } from "@/lib/money"
import type { CartItem } from "@/features/pos/types"

interface PosCartTotals {
  subtotal: number
  discountAmount: number
  taxAmount: number
  totalAmount: number
}

interface PosCartPanelProps {
  cart: CartItem[]
  totalItemCount: number
  totals: PosCartTotals
  orderDiscount: number
  currency: string
  taxEnabled: boolean
  taxRate: number
  onOrderDiscountChange: (discount: number) => void
  onUpdateQuantity: (productId: string, delta: number) => void
  onClearCart: () => void
  onCheckout: () => void
}

export function PosCartPanel({
  cart,
  totalItemCount,
  totals,
  orderDiscount,
  currency,
  taxEnabled,
  taxRate,
  onOrderDiscountChange,
  onUpdateQuantity,
  onClearCart,
  onCheckout,
}: PosCartPanelProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5 text-primary" />
          <h2 className="font-semibold text-base">Current Cart</h2>
          <Badge variant="secondary">{totalItemCount}</Badge>
        </div>
        {cart.length > 0 && (
          <Button variant="ghost" size="sm" className="text-destructive h-8" onClick={onClearCart}>
            Clear
          </Button>
        )}
      </div>

      <Separator />

      <div className="flex-1 overflow-y-auto py-3 space-y-2 min-h-[200px]">
        {cart.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground py-12">
            <ShoppingCart className="h-10 w-10 mb-2 opacity-25" />
            <p className="text-sm font-medium">Cart is empty</p>
            <p className="text-xs">Scan a barcode or tap a product to add</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {cart.map((item) => (
              <motion.div
                key={item.product.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.15 }}
                className="flex items-center justify-between gap-2 rounded-lg border bg-card p-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{item.product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatCurrency(item.product.sellingPrice, currency)} / {item.product.unit}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon-xs"
                    onClick={() => onUpdateQuantity(item.product.id, -1)}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                  <Button
                    variant="outline"
                    size="icon-xs"
                    onClick={() => onUpdateQuantity(item.product.id, 1)}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="text-destructive ml-1"
                    onClick={() => onUpdateQuantity(item.product.id, -item.quantity)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="text-right text-sm font-semibold min-w-[72px]">
                  {formatCurrency(
                    calculateLineSubtotal(item.product.sellingPrice, item.quantity),
                    currency
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      <Separator />

      <div className="pt-3 space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="order-discount" className="text-muted-foreground">
            Discount
          </Label>
          <Input
            id="order-discount"
            type="number"
            min="0"
            value={orderDiscount || ""}
            placeholder="0"
            onChange={(e) => onOrderDiscountChange(Math.max(0, Number(e.target.value) || 0))}
            className="w-32 h-8 text-right"
          />
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatCurrency(totals.subtotal, currency)}</span>
        </div>
        {totals.discountAmount > 0 && (
          <div className="flex justify-between text-emerald-600">
            <span>Discount</span>
            <span>-{formatCurrency(totals.discountAmount, currency)}</span>
          </div>
        )}
        {taxEnabled && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax ({taxRate}%)</span>
            <span>{formatCurrency(totals.taxAmount, currency)}</span>
          </div>
        )}
        <div className="flex justify-between text-lg font-bold pt-1 border-t">
          <span>Total</span>
          <span>{formatCurrency(totals.totalAmount, currency)}</span>
        </div>

        <Button
          size="lg"
          className="w-full mt-2"
          disabled={cart.length === 0}
          onClick={onCheckout}
        >
          Checkout ({formatCurrency(totals.totalAmount, currency)})
        </Button>
      </div>
    </div>
  )
}
