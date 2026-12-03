import { notFound } from "next/navigation"
import { hasPermission } from "@/server/permissions"
import { getRequestSession } from "@/server/auth-guard"
import { getTransactionById } from "@/features/transactions/actions"
import { getStoreSettings } from "@/features/settings/actions"
import { TransactionDetailClient } from "@/features/transactions/components/transaction-detail-client"

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await getRequestSession()
  const { id } = await params

  const [transaction, store] = await Promise.all([
    getTransactionById(id),
    getStoreSettings(),
  ])

  if (!transaction) notFound()

  const canReverse = hasPermission(session?.user?.role, "cancelOrRefundTransaction")

  return (
    <TransactionDetailClient
      transaction={transaction}
      store={store}
      canReverse={canReverse}
    />
  )
}
