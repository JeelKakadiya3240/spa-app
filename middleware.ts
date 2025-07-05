import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow public routes
  const publicRoutes = ["/login", "/"]
  if (publicRoutes.includes(pathname)) {
    return NextResponse.next()
  }

  // Check for auth cookies
  const hasAuthCookie = request.cookies.has("jso-auth")

  // Protect authenticated routes
  if (
    (pathname.startsWith("/dashboard") ||
      pathname.startsWith("/users") ||
      pathname.startsWith("/appointments") ||
      pathname.startsWith("/clients") ||
      pathname.startsWith("/treatments") ||
      pathname.startsWith("/reports") ||
      pathname.startsWith("/settings")) &&
    !hasAuthCookie
  ) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
