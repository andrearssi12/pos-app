"use client"

import { Printer } from "lucide-react"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { formatCurrency, formatEnumLabel } from "@/lib/utils"
import { printReceipt } from "@/features/transactions/lib/print-receipt"
import type { ReceiptData, ReceiptStoreInfo } from "@/features/transactions/types/receipt"

export type { ReceiptData, ReceiptStoreInfo }

interface ReceiptViewProps {
  transaction: ReceiptData
  store: ReceiptStoreInfo
  showPrintButton?: boolean
}

export function ReceiptView({ transaction, store, showPrintButton = true }: ReceiptViewProps) {
  const screenWidthClass = store.receiptPaperWidth === "58mm" ? "max-w-[260px]" : "max-w-[340px]"

  return (
    <div className="space-y-4">
      {showPrintButton && (
        <div className="flex justify-end print:hidden">
          <Button onClick={() => printReceipt(transaction, store)} size="sm">
            <Printer className="h-4 w-4 mr-2" />
            Print Receipt ({store.receiptPaperWidth})
          </Button>
        </div>
      )}

      <div
        data-paper={store.receiptPaperWidth}
        className={`mx-auto ${screenWidthClass} w-full bg-white text-black p-4 rounded-lg border shadow-xs font-mono text-xs tabular-nums leading-snug`}
      >
        {/* Store Header */}
        <div className="text-center space-y-0.5 pb-2.5 border-b border-dashed border-neutral-400">
          <div className="font-bold text-sm uppercase tracking-wide">{store.storeName}</div>
          {store.storeAddress && (
            <div className="text-[11px] text-neutral-700 leading-tight">{store.storeAddress}</div>
          )}
          {store.storePhone && (
            <div className="text-[11px] text-neutral-700">Tel: {store.storePhone}</div>
          )}
        </div>

        {/* Transaction Metadata */}
        <div className="py-2 space-y-1 border-b border-dashed border-neutral-400 text-[11px]">
          <div className="flex justify-between gap-2">
            <span className="text-neutral-600">No</span>
            <span className="font-semibold text-right break-all">{transaction.transactionNumber}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-neutral-600">Date</span>
            <span className="text-right">{format(new Date(transaction.createdAt), "dd/MM/yyyy HH:mm")}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-neutral-600">Cashier</span>
            <span className="text-right truncate">{transaction.cashierName}</span>
          </div>
          {transaction.status !== "COMPLETED" && (
            <div className="flex justify-between font-bold pt-0.5">
              <span>STATUS</span>
              <span>{transaction.status}</span>
            </div>
          )}
        </div>

        {/* Line Items */}
        <div className="py-2 space-y-2 border-b border-dashed border-neutral-400">
          {transaction.items.map((item) => (
            <div key={item.id} className="space-y-0.5">
              <div className="font-medium break-words">{item.productNameSnapshot}</div>
              <div className="flex justify-between gap-2 text-[11px] text-neutral-800">
                <span>
                  {item.quantity} x {formatCurrency(item.sellingPriceSnapshot, store.currency)}
                </span>
                <span className="font-medium shrink-0">
                  {formatCurrency(item.lineSubtotal, store.currency)}
                </span>
              </div>
              {item.discountAmount > 0 && (
                <div className="flex justify-between text-[10px] text-neutral-600">
                  <span>Item disc.</span>
                  <span>-{formatCurrency(item.discountAmount, store.currency)}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="py-2 space-y-1 border-b border-dashed border-neutral-400">
          <div className="flex justify-between text-[11px]">
            <span>Subtotal</span>
            <span>{formatCurrency(transaction.subtotal, store.currency)}</span>
          </div>
          {transaction.discountAmount > 0 && (
            <div className="flex justify-between text-[11px]">
              <span>Discount</span>
              <span>-{formatCurrency(transaction.discountAmount, store.currency)}</span>
            </div>
          )}
          {transaction.taxAmount > 0 && (
            <div className="flex justify-between text-[11px]">
              <span>Tax</span>
              <span>{formatCurrency(transaction.taxAmount, store.currency)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-sm pt-1 border-t border-dotted border-neutral-300">
            <span>TOTAL</span>
            <span>{formatCurrency(transaction.totalAmount, store.currency)}</span>
          </div>
        </div>

        {/* Payment */}
        <div className="py-2 space-y-1 text-[11px]">
          <div className="flex justify-between gap-2">
            <span>{formatEnumLabel(transaction.paymentMethod)}</span>
            <span>{formatCurrency(transaction.amountPaid, store.currency)}</span>
          </div>
          {transaction.changeAmount > 0 && (
            <div className="flex justify-between font-semibold">
              <span>Change</span>
              <span>{formatCurrency(transaction.changeAmount, store.currency)}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        {store.receiptFooter && (
          <div className="pt-2.5 border-t border-dashed border-neutral-400 text-center text-[11px] text-neutral-700 whitespace-pre-line">
            {store.receiptFooter}
          </div>
        )}
      </div>
    </div>
  )
}
