import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  console.log(`🔍 [MIDDLEWARE] Processing: ${pathname}`)
  
  // Get auth token from cookies
  const authToken = request.cookies.get('auth-token')?.value
  console.log(`🔍 [MIDDLEWARE] Auth token: ${authToken || 'none'}`)
  
  const isAuthenticated = authToken === 'authenticated'
  console.log(`🔍 [MIDDLEWARE] Is authenticated: ${isAuthenticated}`)
  
  // Define route types
  const publicRoutes = ['/login', '/api', '/_next', '/favicon.ico']
  const protectedRoutes = ['/dashboard', '/admin', '/users', '/clients', '/treatments', '/packages', '/appointments', '/reports', '/settings', '/booking', '/locations', '/staff-scheduling', '/test-', '/enhanced-booking', '/integrated-booking', '/my-account']
  
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route))
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))
  
  // Handle root route
  if (pathname === '/') {
    if (isAuthenticated) {
      console.log(`✅ [MIDDLEWARE] Authenticated user at root, redirecting to dashboard`)
      return NextResponse.redirect(new URL('/dashboard', request.url))
    } else {
      console.log(`✅ [MIDDLEWARE] Unauthenticated user at root, allowing access to landing page`)
      return NextResponse.next()
    }
  }
  
  // Handle login route
  if (pathname === '/login') {
    if (isAuthenticated) {
      console.log(`✅ [MIDDLEWARE] Authenticated user accessing login, redirecting to dashboard`)
      return NextResponse.redirect(new URL('/dashboard', request.url))
    } else {
      console.log(`✅ [MIDDLEWARE] Unauthenticated user accessing login, allowing`)
      return NextResponse.next()
    }
  }
  
  // Handle protected routes
  if (isProtectedRoute) {
    if (!isAuthenticated) {
      console.log(`❌ [MIDDLEWARE] Unauthenticated user accessing protected route, redirecting to login`)
      return NextResponse.redirect(new URL('/login', request.url))
    } else {
      console.log(`✅ [MIDDLEWARE] Authenticated user accessing protected route, allowing`)
      return NextResponse.next()
    }
  }
  
  // Handle public routes and everything else
  console.log(`✅ [MIDDLEWARE] Request allowed to continue`)
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
