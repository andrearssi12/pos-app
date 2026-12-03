import { cache } from "react"
import { auth } from "@/auth"
import { requirePermission, type Permission } from "@/server/permissions"
import type { Session } from "next-auth"

export interface AuthenticatedSession extends Session {
  user: NonNullable<Session["user"]> & {
    id: string
    role: string
  }
}

/** Memoize auth() per server request so layout, pages, and actions share one lookup. */
export const getRequestSession = cache(async () => auth())

/** Ensure an authenticated user session exists, throwing Unauthorized otherwise. */
export async function requireAuthSession(): Promise<AuthenticatedSession> {
  const session = await getRequestSession()
  if (!session?.user?.id) {
    throw new Error("Unauthorized")
  }
  return session as AuthenticatedSession
}

/** Ensure the current user session exists and grants the requested permission. */
export async function requireSessionPermission(
  permission: Permission
): Promise<AuthenticatedSession> {
  const session = await getRequestSession()
  requirePermission(session?.user?.role, permission)
  if (!session?.user?.id) {
    throw new Error("Unauthorized")
  }
  return session as AuthenticatedSession
}
