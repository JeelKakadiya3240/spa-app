import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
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
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value,
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value: '',
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value: '',
            ...options,
          })
        },
      },
    }
  )

  const { pathname } = request.nextUrl

  // Define protected routes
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
    '/staff-scheduling'
  ]

  // Define public routes that don't require authentication
  const publicRoutes = [
    '/',
    '/login',
    '/client-login',
    '/first-visit',
    '/locations',
    '/debug-login',
    '/system-status'
  ]

  // Allow API routes and static files to pass through without auth check
  if (pathname.startsWith('/api/') || 
      pathname.startsWith('/_next/') || 
      pathname.includes('.') ||
      pathname === '/favicon.ico') {
    return response
  }

  // Check if the current path is protected
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))
  const isPublicRoute = publicRoutes.some(route => pathname === route || pathname.startsWith(route))

  // If it's a public route, allow access without auth check
  if (isPublicRoute) {
    console.log('🟢 Public route access:', pathname)
    return response
  }

  try {
    // Only check authentication for protected routes
    if (isProtectedRoute) {
      console.log('🔍 Checking auth for protected route:', pathname)
      
      const { data: { user }, error } = await supabase.auth.getUser()

      console.log('🔍 Middleware auth check:', {
        pathname,
        hasUser: !!user,
        userEmail: user?.email,
        error: error?.message
      })

      // If it's a protected route and user is not authenticated, redirect to login
      if (!user || error) {
        console.log('🚫 Redirecting to login - protected route without auth')
        const loginUrl = new URL('/login', request.url)
        loginUrl.searchParams.set('redirect', pathname)
        return NextResponse.redirect(loginUrl)
      }

      // If user is authenticated and trying to access login page, redirect to dashboard
      if (user && !error && pathname === '/login') {
        console.log('✅ Redirecting to dashboard - already authenticated')
        return NextResponse.redirect(new URL('/dashboard', request.url))
      }
    }

    return response

  } catch (middlewareError) {
    console.error('❌ Middleware error:', middlewareError)
    
    // If there's an error in middleware and it's a protected route, redirect to login
    if (isProtectedRoute) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
    
    return response
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
