"use server"

import { revalidatePath } from "next/cache"
import { requireSessionPermission } from "@/server/auth-guard"
import { executeCheckout, type CheckoutInput } from "@/server/services/checkout"

export async function processCheckoutAction(input: CheckoutInput) {
  const session = await requireSessionPermission("processSales")

  const res = await executeCheckout(session.user.id, input)
  if (!res.error) {
    revalidatePath("/pos")
    revalidatePath("/products")
    revalidatePath("/inventory")
    revalidatePath("/transactions")
    revalidatePath("/dashboard")
    revalidatePath("/reports")
  }
  return res
}
