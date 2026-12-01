import { auth } from "@/auth"
import { requirePermission } from "@/server/permissions"
import { getRoles, getUsers } from "@/features/users/actions"
import { UsersClient } from "@/features/users/components/users-client"

export default async function UsersPage() {
  const session = await auth()
  requirePermission(session?.user?.role, "manageUsers")

  const [users, roles] = await Promise.all([getUsers(), getRoles()])

  return <UsersClient initialUsers={users} roles={roles} />
}
