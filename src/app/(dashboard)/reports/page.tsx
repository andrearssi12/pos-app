import { requireSessionPermission } from "@/server/auth-guard"
import { getSalesReportData } from "@/features/reports/actions"
import { getStoreSettings } from "@/features/settings/actions"
import { ReportsClient } from "@/features/reports/components/reports-client"

export default async function ReportsPage() {
  await requireSessionPermission("viewReports")

  const [report, settings] = await Promise.all([
    getSalesReportData({ preset: "7d" }),
    getStoreSettings(),
  ])

  return <ReportsClient initialReport={report} currency={settings.currency} />
}
