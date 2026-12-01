import NextAuth from "next-auth"
import type { NextRequest } from "next/server"
import { authConfig } from "@/auth.config"

const { auth } = NextAuth(authConfig)

export function proxy(request: NextRequest) {
  return (auth as unknown as (req: NextRequest) => Response | Promise<Response>)(request)
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|images|icons).*)"],
}
