import { LoginForm } from "@/features/auth/components/login-form"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { Store } from "lucide-react"

export default async function LoginPage() {
  const session = await auth()
  if (session) redirect("/dashboard")

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Modern POS</h1>
          <p className="text-sm text-muted-foreground">Sign in to access your store terminal</p>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}
