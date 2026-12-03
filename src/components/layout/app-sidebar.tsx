"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Tag,
  Warehouse,
  Receipt,
  BarChart3,
  Users,
  Settings,
  Store,
  Loader2,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { Badge } from "@/components/ui/badge"

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["OWNER", "ADMIN", "SUPERVISOR", "CASHIER"] },
  { href: "/pos", label: "Point of Sale", icon: ShoppingCart, roles: ["OWNER", "ADMIN", "SUPERVISOR", "CASHIER"] },
  { href: "/products", label: "Products", icon: Package, roles: ["OWNER", "ADMIN", "SUPERVISOR"] },
  { href: "/categories", label: "Categories", icon: Tag, roles: ["OWNER", "ADMIN", "SUPERVISOR"] },
  { href: "/inventory", label: "Inventory", icon: Warehouse, roles: ["OWNER", "ADMIN", "SUPERVISOR"] },
  { href: "/transactions", label: "Transactions", icon: Receipt, roles: ["OWNER", "ADMIN", "SUPERVISOR", "CASHIER"] },
  { href: "/reports", label: "Reports", icon: BarChart3, roles: ["OWNER", "ADMIN", "SUPERVISOR"] },
  { href: "/users", label: "Users", icon: Users, roles: ["OWNER", "ADMIN"] },
  { href: "/settings", label: "Settings", icon: Settings, roles: ["OWNER", "ADMIN"] },
]

interface AppSidebarProps {
  user: {
    name?: string | null
    email?: string | null
    role?: string
  }
  storeName?: string
}

export function AppSidebar({ user, storeName = "Modern POS" }: AppSidebarProps) {
  const pathname = usePathname()
  const [pendingHref, setPendingHref] = useState<string | null>(null)
  const userRole = user.role || "CASHIER"

  useEffect(() => {
    setPendingHref(null)
  }, [pathname])

  const allowedItems = navItems.filter((item) => item.roles.includes(userRole))

  return (
    <Sidebar className="print:hidden">
      <SidebarHeader className="p-4 border-b">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Store className="h-4 w-4" />
          </div>
          <span className="font-bold text-base truncate">{storeName}</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {allowedItems.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
                const isNavigating = pendingHref === item.href && !isActive
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isActive}
                      render={
                        <Link
                          href={item.href}
                          onClick={() => {
                            if (pathname !== item.href) setPendingHref(item.href)
                          }}
                        />
                      }
                    >
                      {isNavigating ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <item.icon className="h-4 w-4" />
                      )}
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4 border-t">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-medium truncate">{user.name}</div>
            <div className="text-xs text-muted-foreground truncate">{user.email}</div>
          </div>
          <Badge variant="secondary" className="shrink-0 text-[10px]">
            {userRole}
          </Badge>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
