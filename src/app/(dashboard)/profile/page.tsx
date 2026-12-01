import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { ProfileClient } from "@/features/users/components/profile-client"

export default async function ProfilePage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  return (
    <ProfileClient
      user={{
        name: session.user.name ?? "",
        email: session.user.email ?? "",
        role: session.user.role ?? "CASHIER",
      }}
    />
  )
}
