import { auth } from "@/auth"
import { requirePermission, type Permission } from "@/server/permissions"
import type { Session } from "next-auth"

export interface AuthenticatedSession extends Session {
  user: NonNullable<Session["user"]> & {
    id: string
    role: string
  }
}

/** Ensure an authenticated user session exists, throwing Unauthorized otherwise. */
export async function requireAuthSession(): Promise<AuthenticatedSession> {
  const session = await auth()
  if (!session?.user?.id) {
    throw new Error("Unauthorized")
  }
  return session as AuthenticatedSession
}

/** Ensure the current user session exists and grants the requested permission. */
export async function requireSessionPermission(
  permission: Permission
): Promise<AuthenticatedSession> {
  const session = await auth()
  requirePermission(session?.user?.role, permission)
  if (!session?.user?.id) {
    throw new Error("Unauthorized")
  }
  return session as AuthenticatedSession
}
