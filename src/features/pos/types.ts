import type { ReceiptStoreInfo } from "@/features/transactions/types/receipt"

export interface PosProduct {
  id: string
  sku: string
  barcode: string | null
  name: string
  categoryId: string
  category: { id: string; name: string }
  sellingPrice: number
  stock: number
  unit: string
  isActive: boolean
}

export interface CartItem {
  product: PosProduct
  quantity: number
}

export type PosPaymentMethod = "CASH" | "DEBIT_CARD" | "CREDIT_CARD" | "QRIS"

export type PosStoreSettings = ReceiptStoreInfo & {
  taxEnabled: boolean
  taxRate: number
}
