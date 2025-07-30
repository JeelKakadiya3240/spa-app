import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: any) {
          response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: any) {
          response.cookies.set({
            name,
            value: "",
            ...options,
          })
        },
      },
    },
  )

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

  // Get all cookies for debugging
  const allCookies = request.cookies.getAll()
  const supabaseCookies = allCookies.filter(
    (cookie) => cookie.name.startsWith("sb-") || cookie.name.includes("supabase") || cookie.name.includes("auth"),
  )

  console.log(`🔍 [MIDDLEWARE] Cookies found:`, {
    total: allCookies.length,
    supabase: supabaseCookies.length,
    names: supabaseCookies.map((c) => c.name),
  })

  // Get session
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  console.log(`🔍 [MIDDLEWARE] Session check:`, {
    path: pathname,
    hasSession: !!session,
    userId: session?.user?.id,
    error: error?.message,
  })

  // Public routes that don't require authentication
  const publicRoutes = ["/", "/login", "/client-login", "/auth/callback"]
  const isPublicRoute = publicRoutes.includes(pathname) || pathname.startsWith("/first-visit")
  const isAuthRoute = pathname === "/login"

  // If no session and trying to access protected route
  if (!session && !isPublicRoute) {
    console.log(`🔍 [MIDDLEWARE] Redirecting to login: ${pathname}`)
    return NextResponse.redirect(new URL("/login", request.url))
  }

  // If has session and trying to access login page
  if (session && isAuthRoute) {
    console.log(`🔍 [MIDDLEWARE] Redirecting to dashboard: ${pathname}`)
    return NextResponse.redirect(new URL("/dashboard", request.url))
  }

  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
}
