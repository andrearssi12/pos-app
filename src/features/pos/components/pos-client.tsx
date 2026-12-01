"use client"

import { useCallback, useMemo, useState } from "react"
import { toast } from "sonner"
import { CheckCircle2, ShoppingCart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatCurrency, generateIdempotencyKey } from "@/lib/utils"
import { processCheckoutAction } from "@/features/pos/actions"
import { usePosCart } from "@/features/pos/hooks/use-pos-cart"
import { PosProductGrid } from "@/features/pos/components/pos-product-grid"
import { PosCartPanel } from "@/features/pos/components/pos-cart-panel"
import { PosCheckoutDialog } from "@/features/pos/components/pos-checkout-dialog"
import { BarcodeScannerDialog } from "@/features/pos/components/barcode-scanner-dialog"
import { ReceiptView, type ReceiptData } from "@/features/transactions/components/receipt-view"
import type { PosPaymentMethod, PosProduct, PosStoreSettings } from "@/features/pos/types"

export type { PosProduct }

interface PosClientProps {
  initialProducts: PosProduct[]
  categories: { id: string; name: string }[]
  storeSettings: PosStoreSettings
}

export function PosClient({ initialProducts, categories, storeSettings }: PosClientProps) {
  const [products, setProducts] = useState<PosProduct[]>(initialProducts)
  const [search, setSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")

  const [scannerOpen, setScannerOpen] = useState(false)
  const [mobileCartOpen, setMobileCartOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const [paymentMethod, setPaymentMethod] = useState<PosPaymentMethod>("CASH")
  const [amountPaid, setAmountPaid] = useState<string>("")
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey())
  const [checkingOut, setCheckingOut] = useState(false)
  const [completedReceipt, setCompletedReceipt] = useState<ReceiptData | null>(null)

  const {
    cart,
    orderDiscount,
    setOrderDiscount,
    totals,
    totalItemCount,
    addToCart,
    updateQuantity,
    clearCart,
  } = usePosCart({
    taxEnabled: storeSettings.taxEnabled,
    taxRate: storeSettings.taxRate,
  })

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter((p) => {
      const matchCat = selectedCategory === "all" || p.categoryId === selectedCategory
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode?.toLowerCase().includes(q) ?? false)
      return matchCat && matchQuery
    })
  }, [products, search, selectedCategory])

  const handleBarcodeLookup = useCallback(
    async (code: string) => {
      const trimmed = code.trim()
      if (!trimmed) return

      const localMatch = products.find(
        (p) => p.barcode === trimmed || p.sku.toLowerCase() === trimmed.toLowerCase()
      )
      if (localMatch) {
        addToCart(localMatch)
        return
      }

      try {
        const res = await fetch(`/api/products/lookup?barcode=${encodeURIComponent(trimmed)}`)
        const data = await res.json()
        if (!res.ok) {
          toast.error(data.error || `Barcode "${trimmed}" not found`)
          return
        }
        addToCart(data.product)
      } catch {
        toast.error("Failed to look up barcode")
      }
    },
    [products, addToCart]
  )

  function openCheckout() {
    if (cart.length === 0) return
    setIdempotencyKey(generateIdempotencyKey())
    setPaymentMethod("CASH")
    setAmountPaid(String(totals.totalAmount))
    setCheckoutOpen(true)
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (cart.length === 0) return

    const paidNum = paymentMethod === "CASH" ? Number(amountPaid || 0) : totals.totalAmount
    if (paidNum < totals.totalAmount) {
      toast.error("Amount paid must cover the total amount")
      return
    }

    setCheckingOut(true)
    try {
      const res = await processCheckoutAction({
        items: cart.map((c) => ({
          productId: c.product.id,
          quantity: c.quantity,
          discountAmount: 0,
        })),
        paymentMethod,
        amountPaid: paidNum,
        discountAmount: orderDiscount,
        idempotencyKey,
      })

      if (!("data" in res) || !res.data) {
        toast.error(("error" in res && res.error) || "Checkout failed")
        return
      }

      setProducts((prev) =>
        prev.map((p) => {
          const sold = cart.find((c) => c.product.id === p.id)
          return sold ? { ...p, stock: Math.max(0, p.stock - sold.quantity) } : p
        })
      )

      setCompletedReceipt({
        id: res.data.id,
        transactionNumber: res.data.transactionNumber,
        createdAt: res.data.createdAt,
        cashierName: res.data.cashier.name,
        paymentMethod: res.data.paymentMethod,
        status: res.data.status,
        subtotal: res.data.subtotal,
        discountAmount: res.data.discountAmount,
        taxAmount: res.data.taxAmount,
        totalAmount: res.data.totalAmount,
        amountPaid: res.data.amountPaid,
        changeAmount: res.data.changeAmount,
        items: res.data.items,
      })

      clearCart()
      setCheckoutOpen(false)
      setMobileCartOpen(false)
      toast.success(`Sale ${res.data.transactionNumber} completed!`)
    } finally {
      setCheckingOut(false)
    }
  }

  const cartPanel = (
    <PosCartPanel
      cart={cart}
      totalItemCount={totalItemCount}
      totals={totals}
      orderDiscount={orderDiscount}
      currency={storeSettings.currency}
      taxEnabled={storeSettings.taxEnabled}
      taxRate={storeSettings.taxRate}
      onOrderDiscountChange={setOrderDiscount}
      onUpdateQuantity={updateQuantity}
      onClearCart={clearCart}
      onCheckout={openCheckout}
    />
  )

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-7rem)] print:hidden">
      <PosProductGrid
        products={filteredProducts}
        categories={categories}
        currency={storeSettings.currency}
        search={search}
        onSearchChange={setSearch}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        onSelectProduct={addToCart}
        onBarcodeSubmit={handleBarcodeLookup}
        onOpenScanner={() => setScannerOpen(true)}
      />

      {/* Desktop Right Cart Panel */}
      <Card className="hidden lg:flex w-96 shrink-0 flex-col p-4 overflow-hidden">{cartPanel}</Card>

      {/* Mobile Sticky Cart Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-20 border-t bg-background p-3 flex items-center justify-between gap-3 shadow-lg">
        <div>
          <div className="text-xs text-muted-foreground">{totalItemCount} item(s)</div>
          <div className="font-bold text-base">
            {formatCurrency(totals.totalAmount, storeSettings.currency)}
          </div>
        </div>
        <Button onClick={() => setMobileCartOpen(true)} size="lg">
          <ShoppingCart className="h-4 w-4 mr-2" />
          View Cart
        </Button>
      </div>

      {/* Mobile Cart Sheet */}
      <Sheet open={mobileCartOpen} onOpenChange={setMobileCartOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-4">
          <SheetHeader className="sr-only">
            <SheetTitle>Cart</SheetTitle>
          </SheetHeader>
          {cartPanel}
        </SheetContent>
      </Sheet>

      <BarcodeScannerDialog
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        onScan={handleBarcodeLookup}
      />

      <PosCheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        totalAmount={totals.totalAmount}
        currency={storeSettings.currency}
        paymentMethod={paymentMethod}
        onPaymentMethodChange={setPaymentMethod}
        amountPaid={amountPaid}
        onAmountPaidChange={setAmountPaid}
        checkingOut={checkingOut}
        onSubmit={handleCheckoutSubmit}
      />

      {/* Receipt Success Dialog */}
      <Dialog
        open={!!completedReceipt}
        onOpenChange={(open) => {
          if (!open) setCompletedReceipt(null)
        }}
      >
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
              Transaction Completed
            </DialogTitle>
            <DialogDescription>
              Receipt is ready for preview or thermal printing.
            </DialogDescription>
          </DialogHeader>
          {completedReceipt && (
            <ReceiptView transaction={completedReceipt} store={storeSettings} />
          )}
          <DialogFooter>
            <Button onClick={() => setCompletedReceipt(null)}>New Sale</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
