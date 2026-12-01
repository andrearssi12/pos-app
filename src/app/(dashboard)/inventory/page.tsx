import { auth } from "@/auth"
import { hasPermission, requirePermission } from "@/server/permissions"
import { getInventoryOverview } from "@/features/inventory/actions"
import { InventoryClient } from "@/features/inventory/components/inventory-client"

export default async function InventoryPage() {
  const session = await auth()
  requirePermission(session?.user?.role, "viewInventory")

  const { products, movements } = await getInventoryOverview()
  const canAdjust = hasPermission(session?.user?.role, "adjustInventory")

  return <InventoryClient products={products} movements={movements} canAdjust={canAdjust} />
}
