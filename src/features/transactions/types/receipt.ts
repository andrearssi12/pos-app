export interface ReceiptLineItem {
  id: string
  productNameSnapshot: string
  quantity: number
  sellingPriceSnapshot: number
  discountAmount: number
  lineSubtotal: number
}

export interface ReceiptData {
  id: string
  transactionNumber: string
  createdAt: string | Date
  cashierName: string
  paymentMethod: string
  status: string
  subtotal: number
  discountAmount: number
  taxAmount: number
  totalAmount: number
  amountPaid: number
  changeAmount: number
  items: ReceiptLineItem[]
}

export interface ReceiptStoreInfo {
  storeName: string
  storeAddress?: string | null
  storePhone?: string | null
  currency: string
  receiptFooter?: string | null
  receiptPaperWidth: "58mm" | "80mm"
}
