import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function middleware(request: NextRequest) {
  // This response will carry any Set-Cookie headers Supabase needs to set.
  const response = NextResponse.next()

  // Create a Supabase server client that reads cookies from the request
  // and writes any updates to the response (cookie bridge).
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
        },
      },
    },
  )

  // Avoid redirect loops during prefetches — only enforce on real navigations.
  const isPrefetch =
    request.headers.get("purpose") === "prefetch" ||
    request.headers.get("x-middleware-prefetch") === "1" ||
    request.headers.get("next-router-prefetch") === "1"

  const path = request.nextUrl.pathname
  const isLogin = path === "/login"
  const protectedPrefixes = ["/dashboard"] // add "/admin" etc. if needed
  const isProtected = protectedPrefixes.some((p) => path.startsWith(p))

  // Try to load the current user from Supabase cookies
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // If visiting protected routes without a session, redirect to /login
  if (!isPrefetch && isProtected && !user) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    return NextResponse.redirect(url)
  }

  // If visiting /login with a session, redirect to /dashboard
  if (!isPrefetch && isLogin && user) {
    const url = request.nextUrl.clone()
    url.pathname = "/dashboard"
    return NextResponse.redirect(url)
  }

  // Return the response carrying any updated cookies
  return response
}

export const config = {
  matcher: [
    // Run on all routes except static assets and images.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
