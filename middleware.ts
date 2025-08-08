import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  // This creates a client and a response object that will be updated with cookies.
  const { supabase, response } = createClient(request)

  // This refreshes the session and updates the cookies in the `response` object.
  const { data: { session } } = await supabase.auth.getSession()

  const { pathname } = request.nextUrl

  const isAuthRoute = pathname === '/login'

  // If the user is logged in and tries to access an auth route like /login, redirect them to the dashboard.
  if (session && isAuthRoute) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // If the user is not logged in and is trying to access any route other than an auth route, redirect them to login.
  if (!session && !isAuthRoute) {
    // Allow access to the root page if it's a public landing page.
    // And other public pages like first-visit.
    if (pathname === '/' || pathname.startsWith('/first-visit')) {
        return response;
    }
    
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  // If we are not redirecting, we must return the `response` object
  // from our `createClient` helper. This is because it has been
  // updated with the latest session cookie.
  return response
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
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
