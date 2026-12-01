"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import bcrypt from "bcryptjs"
import { db } from "@/server/db"
import { requireAuthSession, requireSessionPermission } from "@/server/auth-guard"
import { createAuditLog } from "@/server/audit"

const createUserSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  roleId: z.string().min(1, "Role is required"),
})

const updateUserSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  roleId: z.string().min(1, "Role is required"),
  isActive: z.boolean(),
})

export async function getUsers() {
  await requireSessionPermission("manageUsers")

  return db.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      roleId: true,
      role: { select: { id: true, name: true } },
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  })
}

export async function getRoles() {
  await requireSessionPermission("manageUsers")
  return db.role.findMany({ orderBy: { name: "asc" } })
}

export async function createUser(input: z.infer<typeof createUserSchema>) {
  const session = await requireSessionPermission("manageUsers")

  const parsed = createUserSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid user data" }
  }

  const existing = await db.user.findUnique({ where: { email: parsed.data.email } })
  if (existing) return { error: "Email is already registered" }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12)
  const user = await db.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      roleId: parsed.data.roleId,
      isActive: true,
    },
  })

  await createAuditLog({
    userId: session.user.id,
    action: "CREATE_USER",
    entityType: "User",
    entityId: user.id,
    metadata: { email: user.email },
  })

  revalidatePath("/users")
  return { data: { id: user.id, name: user.name, email: user.email } }
}

export async function updateUser(id: string, input: z.infer<typeof updateUserSchema>) {
  const session = await requireSessionPermission("manageUsers")

  const parsed = updateUserSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid user data" }
  }

  const conflict = await db.user.findFirst({
    where: { email: parsed.data.email, NOT: { id } },
  })
  if (conflict) return { error: "Email is already used by another user" }

  const user = await db.user.update({
    where: { id },
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      roleId: parsed.data.roleId,
      isActive: parsed.data.isActive,
    },
  })

  await createAuditLog({
    userId: session.user.id,
    action: "UPDATE_USER",
    entityType: "User",
    entityId: user.id,
    metadata: { email: user.email, isActive: user.isActive },
  })

  revalidatePath("/users")
  return { data: { id: user.id } }
}

export async function resetUserPassword(id: string, newPassword: string) {
  const session = await requireSessionPermission("manageUsers")

  if (!newPassword || newPassword.length < 6) {
    return { error: "Password must be at least 6 characters" }
  }

  const passwordHash = await bcrypt.hash(newPassword, 12)
  await db.user.update({ where: { id }, data: { passwordHash } })

  await createAuditLog({
    userId: session.user.id,
    action: "RESET_USER_PASSWORD",
    entityType: "User",
    entityId: id,
  })

  return { success: true }
}

export async function updateOwnProfile(input: { name: string }) {
  const session = await requireAuthSession()

  const name = input.name.trim()
  if (!name) return { error: "Name is required" }

  await db.user.update({ where: { id: session.user.id }, data: { name } })
  revalidatePath("/profile")
  return { success: true }
}

export async function changeOwnPassword(input: { currentPassword: string; newPassword: string }) {
  const session = await requireAuthSession()

  if (input.newPassword.length < 6) {
    return { error: "New password must be at least 6 characters" }
  }

  const user = await db.user.findUnique({ where: { id: session.user.id } })
  if (!user?.passwordHash) return { error: "Account has no password configured" }

  const valid = await bcrypt.compare(input.currentPassword, user.passwordHash)
  if (!valid) return { error: "Current password is incorrect" }

  const passwordHash = await bcrypt.hash(input.newPassword, 12)
  await db.user.update({ where: { id: session.user.id }, data: { passwordHash } })

  await createAuditLog({
    userId: session.user.id,
    action: "CHANGE_OWN_PASSWORD",
    entityType: "User",
    entityId: session.user.id,
  })

  return { success: true }
}
