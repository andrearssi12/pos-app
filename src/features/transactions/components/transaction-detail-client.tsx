"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { format } from "date-fns"
import { ArrowLeft, Ban, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { TransactionStatusBadge } from "@/components/shared/status-badges"
import { formatEnumLabel } from "@/lib/utils"
import { reverseTransaction } from "@/features/transactions/actions"
import { ReceiptView, type ReceiptStoreInfo } from "@/features/transactions/components/receipt-view"

interface TransactionDetailProps {
  transaction: {
    id: string
    transactionNumber: string
    createdAt: string | Date
    cashier: { id: string; name: string; email: string }
    paymentMethod: string
    status: string
    subtotal: number
    discountAmount: number
    taxAmount: number
    totalAmount: number
    amountPaid: number
    changeAmount: number
    notes: string | null
    items: Array<{
      id: string
      productNameSnapshot: string
      skuSnapshot: string
      barcodeSnapshot: string | null
      quantity: number
      sellingPriceSnapshot: number
      discountAmount: number
      lineSubtotal: number
    }>
  }
  store: ReceiptStoreInfo
  canReverse: boolean
}

export function TransactionDetailClient({
  transaction,
  store,
  canReverse,
}: TransactionDetailProps) {
  const router = useRouter()
  const [reverseAction, setReverseAction] = useState<"CANCELLED" | "REFUNDED" | null>(null)
  const [reason, setReason] = useState("")
  const [submitting, setSubmitting] = useState(false)

  async function handleReverse(e: React.FormEvent) {
    e.preventDefault()
    if (!reverseAction) return
    setSubmitting(true)
    try {
      const res = await reverseTransaction(transaction.id, reverseAction, reason)
      if (res.error) toast.error(res.error)
      else {
        toast.success(`Transaction marked as ${reverseAction} and stock restored`)
        setReverseAction(null)
        setReason("")
        router.refresh()
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" render={<Link href="/transactions" />}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight font-mono">
                {transaction.transactionNumber}
              </h1>
              <TransactionStatusBadge status={transaction.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              {format(new Date(transaction.createdAt), "dd MMM yyyy HH:mm")} · Cashier:{" "}
              {transaction.cashier.name}
            </p>
          </div>
        </div>

        {canReverse && transaction.status === "COMPLETED" && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setReverseAction("REFUNDED")}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Refund
            </Button>
            <Button variant="destructive" onClick={() => setReverseAction("CANCELLED")}>
              <Ban className="h-4 w-4 mr-2" />
              Cancel
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="print:hidden">
          <CardHeader>
            <CardTitle className="text-base">Transaction Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div className="text-muted-foreground">Payment Method</div>
              <div className="font-medium">{formatEnumLabel(transaction.paymentMethod)}</div>
              <div className="text-muted-foreground">Cashier</div>
              <div className="font-medium">{transaction.cashier.name}</div>
              <div className="text-muted-foreground">Status</div>
              <div className="font-medium">{transaction.status}</div>
            </div>
            {transaction.notes && (
              <div className="rounded-md bg-muted p-3 text-xs whitespace-pre-wrap">
                {transaction.notes}
              </div>
            )}
          </CardContent>
        </Card>

        <div>
          <ReceiptView
            transaction={{
              ...transaction,
              cashierName: transaction.cashier.name,
            }}
            store={store}
          />
        </div>
      </div>

      <Dialog open={!!reverseAction} onOpenChange={(open) => !open && setReverseAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reverseAction === "CANCELLED" ? "Cancel Transaction" : "Refund Transaction"}
            </DialogTitle>
            <DialogDescription>
              This will mark the transaction as {reverseAction} and restore item quantities to stock.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReverse} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rev-reason">Reason *</Label>
              <Textarea
                id="rev-reason"
                placeholder="Enter reason for cancellation/refund..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReverseAction(null)}>
                Close
              </Button>
              <Button type="submit" variant="destructive" disabled={submitting}>
                {submitting ? "Processing..." : "Confirm"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
