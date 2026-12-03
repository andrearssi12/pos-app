import { redirect } from "next/navigation"
import { getRequestSession } from "@/server/auth-guard"
import { getDashboardData } from "@/features/reports/actions"
import { getStoreSettings } from "@/features/settings/actions"
import { DashboardClient } from "@/features/dashboard/components/dashboard-client"

export default async function DashboardPage() {
  const session = await getRequestSession()
  if (!session?.user) redirect("/login")

  const [data, settings] = await Promise.all([getDashboardData(), getStoreSettings()])

  return (
    <DashboardClient
      data={data}
      currency={settings.currency}
      userName={session.user.name ?? "User"}
    />
  )
}
