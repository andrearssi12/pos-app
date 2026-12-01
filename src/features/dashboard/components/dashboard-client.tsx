"use client"

import Link from "next/link"
import { format } from "date-fns"
import {
  DollarSign,
  Receipt,
  PackageCheck,
  Package,
  AlertTriangle,
  ArrowRight,
} from "lucide-react"
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/shared/page-header"
import { formatCurrency, formatEnumLabel } from "@/lib/utils"

interface DashboardClientProps {
  data: {
    summary: {
      revenueToday: number
      transactionsToday: number
      itemsSoldToday: number
      activeProductCount: number
      lowStockCount: number
    }
    revenueSeries: Array<{ date: string; revenue: number; count: number }>
    paymentBreakdown: Array<{ method: string; amount: number }>
    lowStockProducts: Array<{
      id: string
      name: string
      sku: string
      stock: number
      minimumStock: number
      unit: string
    }>
    recentTransactions: Array<{
      id: string
      transactionNumber: string
      cashierName: string
      totalAmount: number
      paymentMethod: string
      status: string
      createdAt: string | Date
    }>
    recentMovements: Array<{
      id: string
      productName: string
      userName: string
      movementType: string
      quantityDelta: number
      createdAt: string | Date
    }>
  }
  currency: string
  userName: string
}

export function DashboardClient({ data, currency, userName }: DashboardClientProps) {
  const cards = [
    {
      title: "Revenue Today",
      value: formatCurrency(data.summary.revenueToday, currency),
      icon: DollarSign,
    },
    {
      title: "Transactions Today",
      value: String(data.summary.transactionsToday),
      icon: Receipt,
    },
    {
      title: "Items Sold Today",
      value: String(data.summary.itemsSoldToday),
      icon: PackageCheck,
    },
    {
      title: "Active Products",
      value: String(data.summary.activeProductCount),
      icon: Package,
    },
    {
      title: "Low-Stock Alerts",
      value: String(data.summary.lowStockCount),
      icon: AlertTriangle,
      highlight: data.summary.lowStockCount > 0,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${userName}`}
        actions={
          <Button render={<Link href="/pos" />}>
            Open POS Terminal
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => (
          <Card key={c.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">{c.title}</CardTitle>
              <c.icon
                className={`h-4 w-4 ${c.highlight ? "text-amber-500" : "text-muted-foreground"}`}
              />
            </CardHeader>
            <CardContent>
              <div className={`text-xl font-bold ${c.highlight ? "text-amber-600" : ""}`}>
                {c.value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Revenue (Last 7 Days)</CardTitle>
            <CardDescription>Completed sales per day</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value ?? 0), currency)}
                />
                <Bar dataKey="revenue" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment Methods (7d)</CardTitle>
            <CardDescription>Revenue share by payment type</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.paymentBreakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No completed transactions in the last 7 days.
              </p>
            ) : (
              data.paymentBreakdown.map((pm) => (
                <div key={pm.method} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{pm.method}</span>
                  <span>{formatCurrency(pm.amount, currency)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Transactions</CardTitle>
            <Button variant="ghost" size="sm" render={<Link href="/transactions" />}>
              View all
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recentTransactions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No transactions yet.</p>
            ) : (
              data.recentTransactions.map((t) => (
                <Link
                  key={t.id}
                  href={`/transactions/${t.id}`}
                  className="flex items-center justify-between text-sm hover:bg-muted/50 p-1.5 rounded-md -mx-1.5"
                >
                  <div>
                    <div className="font-mono font-medium text-xs">{t.transactionNumber}</div>
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(t.createdAt), "dd MMM HH:mm")} · {t.cashierName}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{formatCurrency(t.totalAmount, currency)}</div>
                    <Badge variant="outline" className="text-[10px]">
                      {t.status}
                    </Badge>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Low-Stock Alerts</CardTitle>
            <Button variant="ghost" size="sm" render={<Link href="/inventory" />}>
              Inventory
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.lowStockProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">All products are well stocked.</p>
            ) : (
              data.lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground font-mono">{p.sku}</div>
                  </div>
                  <Badge variant={p.stock <= 0 ? "destructive" : "outline"}>
                    {p.stock} / {p.minimumStock} {p.unit}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Inventory Activity</CardTitle>
            <Button variant="ghost" size="sm" render={<Link href="/inventory" />}>
              History
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recentMovements.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent inventory movements.</p>
            ) : (
              data.recentMovements.map((m) => (
                <div key={m.id} className="flex items-center justify-between text-sm">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{m.productName}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatEnumLabel(m.movementType)} · {m.userName}
                    </div>
                  </div>
                  <span
                    className={`font-semibold ${
                      m.quantityDelta > 0 ? "text-emerald-600" : "text-destructive"
                    }`}
                  >
                    {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
