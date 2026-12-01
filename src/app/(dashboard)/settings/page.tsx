import { auth } from "@/auth"
import { requirePermission } from "@/server/permissions"
import { getStoreSettings } from "@/features/settings/actions"
import { SettingsClient } from "@/features/settings/components/settings-client"

export default async function SettingsPage() {
  const session = await auth()
  requirePermission(session?.user?.role, "viewSettings")

  const settings = await getStoreSettings()

  return <SettingsClient initialSettings={settings} />
}
