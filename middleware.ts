import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

// Only handle "logged-in users shouldn't see /login" here.
// Authoritative protection happens in layout/page server code.
const AUTH_ROUTES = ["/login", "/client-login"]

export async function middleware(req: NextRequest) {
  // This response will carry any Set-Cookie headers from Supabase.
  const res = NextResponse.next()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (cookies) => {
          for (const { name, value, options } of cookies) {
            res.cookies.set(name, value, options)
          }
        },
      },
    },
  )

  // Skip redirect logic on prefetch to avoid loops/white screens.
  const isPrefetch =
    req.headers.get("purpose") === "prefetch" ||
    req.headers.get("x-middleware-prefetch") === "1" ||
    req.headers.get("next-router-prefetch") === "1"

  if (isPrefetch) return res

  // Use getUser() which will refresh if needed and set cookies on `res`.
  const { data } = await supabase.auth.getUser()
  const user = data?.user ?? null

  const url = req.nextUrl
  const pathname = url.pathname
  const isAuthRoute = AUTH_ROUTES.some((p) => pathname.startsWith(p))

  // If logged in and on an auth route (e.g., /login), send to /dashboard.
  if (user && isAuthRoute) {
    const redirectUrl = new URL("/dashboard", url)
    const redirectRes = NextResponse.redirect(redirectUrl)

    // Important: copy any cookies Supabase set on `res` to the redirect response.
    for (const cookie of res.cookies.getAll()) {
      redirectRes.cookies.set(cookie)
    }

    return redirectRes
  }

  // Otherwise, pass through. Server components (layout/page) enforce protection.
  return res
}

export const config = {
  matcher: [
    // Run on app routes, skip static assets and APIs.
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|api|images|fonts|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)).*)",
  ],
}
