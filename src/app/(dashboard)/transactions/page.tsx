import { auth } from "@/auth"
import { hasPermission, requirePermission } from "@/server/permissions"
import { getTransactions } from "@/features/transactions/actions"
import { getStoreSettings } from "@/features/settings/actions"
import { TransactionsClient } from "@/features/transactions/components/transactions-client"

export default async function TransactionsPage() {
  const session = await auth()
  requirePermission(session?.user?.role, "viewOwnTransactions")

  const [{ items }, settings] = await Promise.all([
    getTransactions({ pageSize: 100 }),
    getStoreSettings(),
  ])

  const canExport = hasPermission(session?.user?.role, "viewAllTransactions")

  return (
    <TransactionsClient
      initialItems={items}
      canExport={canExport}
      currency={settings.currency}
    />
  )
}
