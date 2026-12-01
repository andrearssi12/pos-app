import { auth } from "@/auth"
import { requirePermission } from "@/server/permissions"
import { getSalesReportData } from "@/features/reports/actions"
import { getStoreSettings } from "@/features/settings/actions"
import { ReportsClient } from "@/features/reports/components/reports-client"

export default async function ReportsPage() {
  const session = await auth()
  requirePermission(session?.user?.role, "viewReports")

  const [report, settings] = await Promise.all([
    getSalesReportData({ preset: "7d" }),
    getStoreSettings(),
  ])

  return <ReportsClient initialReport={report} currency={settings.currency} />
}
