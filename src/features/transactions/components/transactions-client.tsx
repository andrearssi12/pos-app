"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { format } from "date-fns"
import { Search, Download, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { PageHeader } from "@/components/shared/page-header"
import { TransactionStatusBadge } from "@/components/shared/status-badges"
import { formatCurrency, formatEnumLabel } from "@/lib/utils"
import { downloadCsvFile } from "@/lib/csv"
import { PAYMENT_METHODS, TRANSACTION_STATUSES } from "@/lib/constants"
import { exportTransactionsCsv } from "@/features/transactions/actions"

interface TransactionRow {
  id: string
  transactionNumber: string
  createdAt: string | Date
  cashier: { id: string; name: string }
  paymentMethod: string
  status: string
  totalAmount: number
  _count: { items: number }
}

interface TransactionsClientProps {
  initialItems: TransactionRow[]
  canExport: boolean
  currency: string
}

export function TransactionsClient({
  initialItems,
  canExport,
  currency,
}: TransactionsClientProps) {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [methodFilter, setMethodFilter] = useState("all")

  const filtered = initialItems.filter((t) => {
    const q = search.trim().toLowerCase()
    const matchSearch =
      !q ||
      t.transactionNumber.toLowerCase().includes(q) ||
      t.cashier.name.toLowerCase().includes(q)
    const matchStatus = statusFilter === "all" || t.status === statusFilter
    const matchMethod = methodFilter === "all" || t.paymentMethod === methodFilter
    return matchSearch && matchStatus && matchMethod
  })

  async function handleExport() {
    try {
      const csv = await exportTransactionsCsv()
      downloadCsvFile(csv, `transactions-${new Date().toISOString().slice(0, 10)}.csv`)
      toast.success("Transactions exported")
    } catch {
      toast.error("Failed to export transactions")
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="View sales history, receipts, and refunds"
        actions={
          canExport ? (
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <CardTitle className="text-base">History ({filtered.length})</CardTitle>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Transaction # or cashier..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8"
                />
              </div>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="all">All Methods</option>
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.value} value={pm.value}>
                    {pm.label}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="all">All Statuses</option>
                {TRANSACTION_STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction #</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Cashier</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No transactions found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-mono font-medium">{t.transactionNumber}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(t.createdAt), "dd MMM yyyy HH:mm")}
                      </TableCell>
                      <TableCell>{t.cashier.name}</TableCell>
                      <TableCell>{formatEnumLabel(t.paymentMethod)}</TableCell>
                      <TableCell className="text-right">{t._count.items}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(t.totalAmount, currency)}
                      </TableCell>
                      <TableCell>
                        <TransactionStatusBadge status={t.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          render={<Link href={`/transactions/${t.id}`} />}
                        >
                          <Eye className="h-4 w-4 mr-1.5" />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
