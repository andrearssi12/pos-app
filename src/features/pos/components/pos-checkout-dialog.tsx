"use client"

import { Banknote, CreditCard, Loader2, QrCode } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { PAYMENT_METHODS } from "@/lib/constants"
import { calculateChange } from "@/lib/money"
import { formatCurrency } from "@/lib/utils"
import type { PosPaymentMethod } from "@/features/pos/types"

const CASH_PRESETS = [50000, 100000, 200000] as const

interface PosCheckoutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  totalAmount: number
  currency: string
  paymentMethod: PosPaymentMethod
  onPaymentMethodChange: (method: PosPaymentMethod) => void
  amountPaid: string
  onAmountPaidChange: (value: string) => void
  checkingOut: boolean
  onSubmit: (e: React.FormEvent) => void
}

export function PosCheckoutDialog({
  open,
  onOpenChange,
  totalAmount,
  currency,
  paymentMethod,
  onPaymentMethodChange,
  amountPaid,
  onAmountPaidChange,
  checkingOut,
  onSubmit,
}: PosCheckoutDialogProps) {
  const changePreview =
    paymentMethod === "CASH" ? calculateChange(Number(amountPaid || 0), totalAmount) : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Complete Payment</DialogTitle>
          <DialogDescription>
            Total payable: {formatCurrency(totalAmount, currency)}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Payment Method</Label>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map((pm) => {
                const Icon =
                  pm.value === "CASH" ? Banknote : pm.value === "QRIS" ? QrCode : CreditCard
                return (
                  <Button
                    key={pm.value}
                    type="button"
                    variant={paymentMethod === pm.value ? "default" : "outline"}
                    className="justify-start"
                    onClick={() => {
                      onPaymentMethodChange(pm.value)
                      if (pm.value !== "CASH") {
                        onAmountPaidChange(String(totalAmount))
                      }
                    }}
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {pm.label}
                  </Button>
                )
              })}
            </div>
          </div>

          {paymentMethod === "CASH" && (
            <div className="space-y-2">
              <Label htmlFor="amount-paid">Amount Received</Label>
              <Input
                id="amount-paid"
                type="number"
                min={totalAmount}
                value={amountPaid}
                onChange={(e) => onAmountPaidChange(e.target.value)}
                required
              />
              <div className="flex gap-2 flex-wrap">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => onAmountPaidChange(String(totalAmount))}
                >
                  Exact
                </Button>
                {CASH_PRESETS.map((preset) => (
                  <Button
                    key={preset}
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => onAmountPaidChange(String(preset))}
                  >
                    {formatCurrency(preset, currency)}
                  </Button>
                ))}
              </div>
              <div className="flex justify-between rounded-lg bg-muted p-3 text-sm font-semibold">
                <span>Change</span>
                <span>{formatCurrency(changePreview, currency)}</span>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={checkingOut}>
              {checkingOut && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {checkingOut ? "Processing..." : "Confirm Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
