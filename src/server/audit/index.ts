import { db } from "@/server/db"
import type { Prisma } from "@prisma/client"

export async function createAuditLog(params: {
  userId?: string | null
  action: string
  entityType: string
  entityId?: string | null
  metadata?: Prisma.InputJsonValue
}) {
  try {
    await db.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadata: params.metadata,
      },
    })
  } catch (err) {
    console.error("Failed to write audit log:", err)
  }
}
