import { NextResponse, type NextRequest } from "next/server"

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const pathname = request.nextUrl.pathname

  // Skip middleware for static files and API routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".") ||
    pathname === "/favicon.ico"
  ) {
    return response
  }

  console.log(`🔍 [MIDDLEWARE] Processing: ${pathname}`)

  // Public routes that don't require authentication
  const publicRoutes = ["/", "/login", "/client-login", "/auth/callback"]
  const isPublicRoute = publicRoutes.includes(pathname) || pathname.startsWith("/first-visit")
  const isAuthRoute = pathname === "/login"

  // For v0 viewer, we'll use a simple approach without session checking
  // In production, this would check actual Supabase session

  // If trying to access login page, allow it
  if (isAuthRoute) {
    return response
  }

  // If accessing public route, allow it
  if (isPublicRoute) {
    return response
  }

  // For protected routes, allow access (in v0 viewer)
  // In production, this would redirect to login if no session
  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
}
