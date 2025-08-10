import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

/**
 * Session refresher middleware:
 * - No redirects here. Let server layouts/pages enforce authorization.
 * - Ensures Supabase can rotate/refresh cookies on navigation and hard reloads.
 */
export async function middleware(req: NextRequest) {
  // Response that will carry any Set-Cookie updates from Supabase SSR.
  const res = NextResponse.next()

  // Bridge cookies between request and response for Supabase.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll()
        },
        setAll(cookies) {
          for (const { name, value, options } of cookies) {
            res.cookies.set(name, value, options)
          }
        },
      },
    },
  )

  // Skip any redirect logic; just ensure cookies are up to date.
  // This will refresh the session if needed and write Set-Cookie on `res`.
  try {
    await supabase.auth.getUser()
  } catch {
    // Swallow; the server layout will handle unauthorized redirects.
  }

  return res
}

/**
 * Run on app routes and pages; skip static assets and APIs.
 */
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|api|images|fonts|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)).*)",
  ],
}
