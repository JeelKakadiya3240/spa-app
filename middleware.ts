import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

// Protect these prefixes. Adjust as needed.
const PROTECTED_PREFIXES = ["/dashboard", "/admin"]

// Routes that should not be accessed if already authenticated.
const AUTH_ROUTES = ["/login", "/client-login"]

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()

  // Bridge Supabase cookies: read from the request, write to the same response.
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

  // Avoid redirect logic on prefetch so we don't cause white screens/loops.
  if (req.headers.get("x-middleware-prefetch") === "1") {
    return res
  }

  const { data } = await supabase.auth.getSession()
  const session = data?.session ?? null

  const url = req.nextUrl
  const pathname = url.pathname

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))
  const isAuthRoute = AUTH_ROUTES.some((p) => pathname.startsWith(p))

  // If not logged in and hitting protected route -> go to login.
  if (isProtected && !session) {
    const to = new URL("/login", url)
    to.searchParams.set("redirect", pathname + url.search)
    return NextResponse.redirect(to)
  }

  // If logged in and on login page -> send to dashboard.
  if (isAuthRoute && session) {
    return NextResponse.redirect(new URL("/dashboard", url))
  }

  return res
}

// Exclude next internals, assets and public files from middleware.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|api|images|fonts|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)).*)",
  ],
}
