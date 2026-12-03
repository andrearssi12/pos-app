import { requireSessionPermission } from "@/server/auth-guard"
import { getStoreSettings } from "@/features/settings/actions"
import { SettingsClient } from "@/features/settings/components/settings-client"

export default async function SettingsPage() {
  await requireSessionPermission("viewSettings")

  const settings = await getStoreSettings()

  return <SettingsClient initialSettings={settings} />
}
