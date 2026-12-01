"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency } from "@/lib/utils"

interface ReportBreakdownTablesProps {
  bestSellingProducts: Array<{
    productId: string
    name: string
    sku: string
    quantity: number
    revenue: number
    profit: number
  }>
  salesByCategory: Array<{
    name: string
    quantity: number
    revenue: number
  }>
  paymentBreakdown: Array<{
    method: string
    count: number
    amount: number
  }>
  currency: string
}

export function ReportBreakdownTables({
  bestSellingProducts,
  salesByCategory,
  paymentBreakdown,
  currency,
}: ReportBreakdownTablesProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Best-Selling Products</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Est. Profit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bestSellingProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">
                    No sales data for this period.
                  </TableCell>
                </TableRow>
              ) : (
                bestSellingProducts.map((p) => (
                  <TableRow key={p.productId}>
                    <TableCell>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-muted-foreground font-mono">{p.sku}</div>
                    </TableCell>
                    <TableCell className="text-right">{p.quantity}</TableCell>
                    <TableCell className="text-right">{formatCurrency(p.revenue, currency)}</TableCell>
                    <TableCell className="text-right text-emerald-600 font-medium">
                      {formatCurrency(p.profit, currency)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sales by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salesByCategory.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-6 text-muted-foreground">
                      No category sales data.
                    </TableCell>
                  </TableRow>
                ) : (
                  salesByCategory.map((c) => (
                    <TableRow key={c.name}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell className="text-right">{c.quantity}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(c.revenue, currency)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment Method Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Tx Count</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paymentBreakdown.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-6 text-muted-foreground">
                      No payment data.
                    </TableCell>
                  </TableRow>
                ) : (
                  paymentBreakdown.map((pm) => (
                    <TableRow key={pm.method}>
                      <TableCell className="font-medium">{pm.method}</TableCell>
                      <TableCell className="text-right">{pm.count}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(pm.amount, currency)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
