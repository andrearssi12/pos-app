"use server"

import { z } from "zod"
import { revalidatePath, unstable_cache, updateTag } from "next/cache"
import { db } from "@/server/db"
import { requireAuthSession, requireSessionPermission } from "@/server/auth-guard"
import { createAuditLog } from "@/server/audit"

const settingsSchema = z.object({
  storeName: z.string().min(1, "Store name is required").max(120),
  storeAddress: z.string().max(300).optional().nullable(),
  storePhone: z.string().max(40).optional().nullable(),
  currency: z.string().min(3).max(10).default("IDR"),
  taxEnabled: z.boolean().default(false),
  taxRate: z.coerce.number().min(0).max(100),
  receiptFooter: z.string().max(500).optional().nullable(),
  receiptPaperWidth: z.enum(["58mm", "80mm"]).default("80mm"),
})

export type StoreSettingsInput = z.infer<typeof settingsSchema>

const STORE_SETTINGS_TAG = "store-settings"

const DEFAULT_STORE_SETTINGS = {
  id: "default",
  storeName: "Modern POS Store",
  storeAddress: "",
  storePhone: "",
  currency: "IDR",
  taxEnabled: false,
  taxRate: 0,
  receiptFooter: "Thank you for shopping with us!",
  receiptPaperWidth: "80mm" as const,
}

const getCachedStoreSettingsRow = unstable_cache(
  async () => {
    const setting = await db.storeSetting.findFirst()
    if (!setting) return DEFAULT_STORE_SETTINGS

    return {
      ...setting,
      taxRate: Number(setting.taxRate),
      receiptPaperWidth: (setting.receiptPaperWidth === "58mm" ? "58mm" : "80mm") as "58mm" | "80mm",
    }
  },
  [STORE_SETTINGS_TAG],
  { tags: [STORE_SETTINGS_TAG], revalidate: 300 }
)

export async function getStoreSettings() {
  await requireAuthSession()
  return getCachedStoreSettingsRow()
}

export async function updateStoreSettings(input: StoreSettingsInput) {
  const session = await requireSessionPermission("manageSettings")

  const parsed = settingsSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid settings" }
  }

  const data = parsed.data
  const existing = await db.storeSetting.findFirst()
  const payload = {
    storeName: data.storeName,
    storeAddress: data.storeAddress ?? null,
    storePhone: data.storePhone ?? null,
    currency: data.currency,
    taxEnabled: data.taxEnabled,
    taxRate: data.taxRate,
    receiptFooter: data.receiptFooter ?? null,
    receiptPaperWidth: data.receiptPaperWidth,
  }

  const updated = await db.storeSetting.upsert({
    where: { id: existing?.id ?? "default" },
    update: payload,
    create: { id: "default", ...payload },
  })

  await createAuditLog({
    userId: session.user.id,
    action: "UPDATE_STORE_SETTINGS",
    entityType: "StoreSetting",
    entityId: updated.id,
    metadata: {
      storeName: updated.storeName,
      taxEnabled: updated.taxEnabled,
      taxRate: Number(updated.taxRate),
    },
  })

  updateTag(STORE_SETTINGS_TAG)
  revalidatePath("/settings")
  revalidatePath("/pos")
  revalidatePath("/", "layout")
  return { data: { ...updated, taxRate: Number(updated.taxRate) } }
}
