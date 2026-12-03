import { redirect } from "next/navigation"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { AppHeader } from "@/components/layout/app-header"
import { getRequestSession } from "@/server/auth-guard"
import { getStoreSettings } from "@/features/settings/actions"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getRequestSession()
  if (!session) redirect("/login")

  const storeSetting = await getStoreSettings().catch(() => null)

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-muted/20 print:bg-white">
        <AppSidebar user={session.user} storeName={storeSetting?.storeName ?? "Modern POS"} />
        <div className="flex-1 flex flex-col min-w-0">
          <AppHeader user={session.user} storeName={storeSetting?.storeName ?? "Modern POS"} />
          <main className="flex-1 p-4 md:p-6 overflow-auto print:p-0 print:overflow-visible">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  )
}
