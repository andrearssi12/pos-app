"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { Download, Loader2 } from "lucide-react"
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PageHeader } from "@/components/shared/page-header"
import { buildCsv, downloadCsvFile } from "@/lib/csv"
import { formatCurrency } from "@/lib/utils"
import { getSalesReportData, type DatePreset } from "@/features/reports/actions"
import { ReportKpiCards } from "@/features/reports/components/report-kpi-cards"
import { ReportBreakdownTables } from "@/features/reports/components/report-breakdown-tables"

type ReportData = Awaited<ReturnType<typeof getSalesReportData>>

interface ReportsClientProps {
  initialReport: ReportData
  currency: string
}

const PRESETS: Array<{ value: DatePreset; label: string }> = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "month", label: "This Month" },
  { value: "custom", label: "Custom" },
]

export function ReportsClient({ initialReport, currency }: ReportsClientProps) {
  const [report, setReport] = useState<ReportData>(initialReport)
  const [preset, setPreset] = useState<DatePreset>(initialReport.range.preset)
  const [customFrom, setCustomFrom] = useState("")
  const [customTo, setCustomTo] = useState("")
  const [isPending, startTransition] = useTransition()

  function loadReport(nextPreset: DatePreset, from?: string, to?: string) {
    setPreset(nextPreset)
    startTransition(async () => {
      const data = await getSalesReportData({ preset: nextPreset, from, to })
      setReport(data)
    })
  }

  function handleExportCsv() {
    const csv = buildCsv(
      ["Product", "SKU", "QuantitySold", "Revenue", "EstimatedProfit"],
      report.bestSellingProducts.map((p) => [p.name, p.sku, p.quantity, p.revenue, p.profit])
    )
    downloadCsvFile(csv, `sales-report-${preset}.csv`)
    toast.success("Sales report exported to CSV")
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Reports"
        description="Persisted revenue, product performance, and gross profit analytics"
        actions={
          <Button variant="outline" onClick={handleExportCsv}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => (
          <Button
            key={p.value}
            size="sm"
            variant={preset === p.value ? "default" : "outline"}
            disabled={isPending}
            onClick={() => {
              if (p.value === "custom") setPreset("custom")
              else loadReport(p.value)
            }}
          >
            {p.label}
          </Button>
        ))}

        {preset === "custom" && (
          <div className="flex items-center gap-2 ml-2">
            <Input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="h-8 w-36"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="h-8 w-36"
            />
            <Button
              size="sm"
              disabled={isPending || !customFrom || !customTo}
              onClick={() => loadReport("custom", customFrom, customTo)}
            >
              Apply
            </Button>
          </div>
        )}

        {isPending && (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground ml-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Memuat laporan...
          </span>
        )}
      </div>

      <div className={isPending ? "space-y-6 opacity-60 transition-opacity" : "space-y-6 transition-opacity"}>
        <ReportKpiCards summary={report.summary} currency={currency} />

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue Over Time</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => formatCurrency(Number(value ?? 0), currency)} />
                <Bar dataKey="revenue" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <ReportBreakdownTables
          bestSellingProducts={report.bestSellingProducts}
          salesByCategory={report.salesByCategory}
          paymentBreakdown={report.paymentBreakdown}
          currency={currency}
        />
      </div>
    </div>
  )
}
