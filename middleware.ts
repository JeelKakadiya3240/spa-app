import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

/**
 * Session refresher middleware:
 * - Does not redirect.
 * - Ensures Supabase can rotate/refresh cookies on every navigation and hard reload.
 * This avoids redirect loops and lets server layouts/pages be the source of truth. [^3][^4]
 */
export async function middleware(req: NextRequest) {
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

  try {
    // This will refresh cookies if needed and write them to `res`.
    await supabase.auth.getUser()
  } catch {
    // Ignore; server layouts/pages enforce auth.
  }

  return res
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|api|images|fonts|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)).*)",
  ],
}
