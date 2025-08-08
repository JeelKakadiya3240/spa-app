import { NextResponse, type NextRequest } from 'next/server'

// Middleware should do OPTIMISTIC checks only: read from cookies and redirect if missing.
// Avoid DB or network calls here for performance and to prevent redirect loops. [^1][^2]
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const publicRoutes = [
    '/',
    '/login',
    '/client-login',
    '/first-visit',
    '/debug-login',
    '/system-status',
  ]

  const protectedRoutes = [
    '/dashboard',
    '/admin',
    '/users',
    '/clients',
    '/appointments',
    '/treatments',
    '/packages',
    '/reports',
    '/settings',
    '/staff-scheduling',
  ]

  // Allow API/static
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.includes('.') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next()
  }

  const isPublicRoute =
    publicRoutes.some((route) => pathname === route || (route !== '/' && pathname.startsWith(route)))
  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route))

  if (isPublicRoute && !isProtectedRoute) {
    return NextResponse.next()
  }

  if (isProtectedRoute) {
    // Optimistic cookie checks only
    const cookies = request.cookies
    const customAuth = cookies.get('spa-auth-verified')?.value === 'true'
    const customUserId = cookies.get('spa-user-id')?.value

    // Also allow if a Supabase sb-*-auth-token cookie exists (optimistic)
    const hasSbCookie = cookies.getAll().some((c) => c.name.startsWith('sb-') && c.name.endsWith('-auth-token'))

    const isAuthed = (customAuth && !!customUserId) || hasSbCookie

    if (!isAuthed) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
