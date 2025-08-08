import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/middleware'

// Simple development mode detection for middleware
function isDevelopmentMode(request: NextRequest): boolean {
  const hostname = request.nextUrl.hostname
  return hostname.includes('v0.dev') || 
         hostname.includes('localhost') ||
         process.env.NODE_ENV === 'development'
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isAuthRoute = pathname === '/login'
  const isPublicRoute = pathname === '/' || pathname.startsWith('/first-visit') || pathname.startsWith('/session-tester')

  // In development mode, allow all routes (mock auth handles session on client side)
  if (isDevelopmentMode(request)) {
    console.log('🔧 Middleware bypassed in development mode for:', pathname)
    return NextResponse.next()
  }

  // Production middleware with Supabase
  const { supabase, response } = createClient(request)
  const { data: { session } } = await supabase.auth.getSession()

  // If user is logged in and tries to access login, redirect to dashboard
  if (session && isAuthRoute) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // If user is not logged in and tries to access protected route, redirect to login
  if (!session && !isAuthRoute && !isPublicRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  return response
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
