"use client"

import { useCallback, useMemo, useState } from "react"
import { toast } from "sonner"
import { calculateCartTotals } from "@/lib/money"
import type { CartItem, PosProduct } from "@/features/pos/types"

interface UsePosCartOptions {
  taxEnabled: boolean
  taxRate: number
}

/** Manage POS cart items, stock bounds, order discount, and totals. */
export function usePosCart({ taxEnabled, taxRate }: UsePosCartOptions) {
  const [cart, setCart] = useState<CartItem[]>([])
  const [orderDiscount, setOrderDiscount] = useState(0)

  const totals = useMemo(() => {
    return calculateCartTotals({
      items: cart.map((c) => ({
        unitPrice: c.product.sellingPrice,
        quantity: c.quantity,
      })),
      orderDiscount,
      taxEnabled,
      taxRate,
    })
  }, [cart, orderDiscount, taxEnabled, taxRate])

  const totalItemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart])

  const addToCart = useCallback((product: PosProduct) => {
    if (!product.isActive) {
      toast.error(`"${product.name}" is inactive and cannot be sold`)
      return
    }
    if (product.stock <= 0) {
      toast.error(`"${product.name}" is out of stock`)
      return
    }

    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id)
      if (existing) {
        if (existing.quantity + 1 > product.stock) {
          toast.error(`Only ${product.stock} ${product.unit} available in stock`)
          return prev
        }
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, quantity: c.quantity + 1 } : c
        )
      }
      return [...prev, { product, quantity: 1 }]
    })
    toast.success(`Added ${product.name}`)
  }, [])

  const updateQuantity = useCallback((productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.product.id !== productId) return c
          const nextQty = c.quantity + delta
          if (nextQty <= 0) return null
          if (nextQty > c.product.stock) {
            toast.error(`Maximum available stock is ${c.product.stock}`)
            return c
          }
          return { ...c, quantity: nextQty }
        })
        .filter((c): c is CartItem => c !== null)
    )
  }, [])

  const clearCart = useCallback(() => {
    setCart([])
    setOrderDiscount(0)
  }, [])

  return {
    cart,
    orderDiscount,
    setOrderDiscount,
    totals,
    totalItemCount,
    addToCart,
    updateQuantity,
    clearCart,
  }
}
