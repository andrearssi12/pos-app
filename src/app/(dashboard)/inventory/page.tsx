import { hasPermission } from "@/server/permissions"
import { requireSessionPermission } from "@/server/auth-guard"
import { getInventoryOverview } from "@/features/inventory/actions"
import { InventoryClient } from "@/features/inventory/components/inventory-client"

export default async function InventoryPage() {
  const session = await requireSessionPermission("viewInventory")

  const { products, movements } = await getInventoryOverview()
  const canAdjust = hasPermission(session.user.role, "adjustInventory")

  return <InventoryClient products={products} movements={movements} canAdjust={canAdjust} />
}
