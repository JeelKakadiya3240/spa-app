import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow public routes and API routes
  const publicRoutes = ["/login", "/"]
  const isPublicRoute = publicRoutes.includes(pathname)
  const isApiRoute = pathname.startsWith("/api")
  const isStaticFile = pathname.startsWith("/_next") || pathname.includes(".")

  // Skip middleware for static files and API routes
  if (isStaticFile || isApiRoute) {
    return NextResponse.next()
  }

  // Always allow access to public routes (including login)
  // Let the login page handle its own redirect logic
  if (isPublicRoute) {
    return NextResponse.next()
  }

  // Check for auth cookies
  const hasAuthCookie = request.cookies.has("jso-auth")
  const hasUserIdCookie = request.cookies.has("jso-user-id")

  // Protected routes that require authentication
  const protectedRoutes = [
    "/dashboard",
    "/users",
    "/appointments",
    "/clients",
    "/treatments",
    "/reports",
    "/settings",
    "/locations",
    "/first-visit",
  ]

  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route))

  // Only redirect to login if accessing protected route without auth
  if (isProtectedRoute && (!hasAuthCookie || !hasUserIdCookie)) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
}
