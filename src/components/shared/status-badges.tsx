import { Badge } from "@/components/ui/badge"

interface TransactionStatusBadgeProps {
  status: string
  className?: string
}

/** Display a color-coded badge for a transaction lifecycle status. */
export function TransactionStatusBadge({ status, className }: TransactionStatusBadgeProps) {
  const variant =
    status === "COMPLETED"
      ? "default"
      : status === "CANCELLED"
        ? "destructive"
        : "secondary"

  return (
    <Badge variant={variant} className={className}>
      {status}
    </Badge>
  )
}

interface StockStatusBadgeProps {
  stock: number
  minimumStock: number
}

/** Display a stock health badge (Out of Stock, Low Stock, or Healthy). */
export function StockStatusBadge({ stock, minimumStock }: StockStatusBadgeProps) {
  if (stock <= 0) {
    return <Badge variant="destructive">Out of Stock</Badge>
  }
  if (stock <= minimumStock) {
    return (
      <Badge variant="outline" className="border-amber-500 text-amber-600">
        Low Stock
      </Badge>
    )
  }
  return <Badge variant="secondary">Healthy</Badge>
}
