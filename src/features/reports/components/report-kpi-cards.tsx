"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"

interface ReportKpiCardsProps {
  summary: {
    totalRevenue: number
    transactionCount: number
    totalItemsSold: number
    estimatedGrossProfit: number
  }
  currency: string
}

export function ReportKpiCards({ summary, currency }: ReportKpiCardsProps) {
  const kpis = [
    { label: "Total Revenue", value: formatCurrency(summary.totalRevenue, currency) },
    { label: "Completed Transactions", value: String(summary.transactionCount) },
    { label: "Items Sold", value: String(summary.totalItemsSold) },
    {
      label: "Estimated Gross Profit",
      value: formatCurrency(summary.estimatedGrossProfit, currency),
      highlightClass: "text-emerald-600",
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi) => (
        <Card key={kpi.label}>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">{kpi.label}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${kpi.highlightClass ?? ""}`}>{kpi.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
