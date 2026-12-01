import type { Prisma } from "@prisma/client"

type NumericLike = Prisma.Decimal | number

/** Convert a product record's Prisma Decimal prices into plain JS numbers. */
export function serializeProduct<
  T extends { purchasePrice: NumericLike; sellingPrice: NumericLike },
>(product: T) {
  return {
    ...product,
    purchasePrice: Number(product.purchasePrice),
    sellingPrice: Number(product.sellingPrice),
  }
}

/** Convert a transaction item's Prisma Decimal fields into plain JS numbers. */
export function serializeTransactionItem<
  T extends {
    purchasePriceSnapshot: NumericLike
    sellingPriceSnapshot: NumericLike
    discountAmount: NumericLike
    lineSubtotal: NumericLike
  },
>(item: T) {
  return {
    ...item,
    purchasePriceSnapshot: Number(item.purchasePriceSnapshot),
    sellingPriceSnapshot: Number(item.sellingPriceSnapshot),
    discountAmount: Number(item.discountAmount),
    lineSubtotal: Number(item.lineSubtotal),
  }
}

/** Convert a transaction record's Prisma Decimal fields into plain JS numbers. */
export function serializeTransaction<
  T extends {
    subtotal: NumericLike
    discountAmount: NumericLike
    taxAmount: NumericLike
    totalAmount: NumericLike
    amountPaid: NumericLike
    changeAmount: NumericLike
  },
>(tx: T) {
  return {
    ...tx,
    subtotal: Number(tx.subtotal),
    discountAmount: Number(tx.discountAmount),
    taxAmount: Number(tx.taxAmount),
    totalAmount: Number(tx.totalAmount),
    amountPaid: Number(tx.amountPaid),
    changeAmount: Number(tx.changeAmount),
  }
}
