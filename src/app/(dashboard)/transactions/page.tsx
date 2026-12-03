import { hasPermission } from "@/server/permissions"
import { requireSessionPermission } from "@/server/auth-guard"
import { getTransactions } from "@/features/transactions/actions"
import { getStoreSettings } from "@/features/settings/actions"
import { TransactionsClient } from "@/features/transactions/components/transactions-client"

export default async function TransactionsPage() {
  const session = await requireSessionPermission("viewOwnTransactions")

  const [{ items }, settings] = await Promise.all([
    getTransactions({ pageSize: 100 }),
    getStoreSettings(),
  ])

  const canExport = hasPermission(session.user.role, "viewAllTransactions")

  return (
    <TransactionsClient
      initialItems={items}
      canExport={canExport}
      currency={settings.currency}
    />
  )
}
