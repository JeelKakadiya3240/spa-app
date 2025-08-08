import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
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
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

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
    return response
  }

  const isPublicRoute = publicRoutes.some(
    route => pathname === route || (route !== '/' && pathname.startsWith(route))
  )
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))

  const fetchSite = request.headers.get('sec-fetch-site') // 'same-origin' | 'same-site' | 'cross-site' | null
  const isCrossSite = fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'same-site'

  console.log('🔍 Middleware check:', { pathname, isProtectedRoute, isPublicRoute, fetchSite, isCrossSite })

  // Dev-only: if running cross-site (iframe preview) and on a protected route,
  // bypass optimistic cookie checks to unblock preview navigation.
  // This does NOT weaken production because NODE_ENV !== 'production'.
  if (process.env.NODE_ENV !== 'production' && isProtectedRoute && isCrossSite) {
    console.log('🟣 Dev preview bypass: allowing protected route without cookies (secure checks remain server-side)')
    return response
  }

  if (isPublicRoute && !isProtectedRoute) {
    console.log('🟢 Public route access:', pathname)
    return response
  }

  try {
    if (isProtectedRoute) {
      console.log('🔍 Checking auth for protected route:', pathname)

      const allCookies = request.cookies.getAll()
      console.log('🍪 All cookies received:', allCookies.map(c => ({
        name: c.name,
        valueLen: c.value?.length || 0,
      })))

      // Prefer custom cookies
      const customAuthCookie = request.cookies.get('spa-auth-verified')?.value
      const userIdCookie = request.cookies.get('spa-user-id')?.value
      const userRoleCookie = request.cookies.get('spa-user-role')?.value

      console.log('🔍 Custom cookies check:', {
        hasAuthCookie: !!customAuthCookie,
        hasUserIdCookie: !!userIdCookie,
        hasRoleCookie: !!userRoleCookie,
      })

      if (customAuthCookie === 'true' && userIdCookie) {
        console.log('✅ Authenticated via custom cookies:', { userId: userIdCookie, role: userRoleCookie })
        return response
      }

      // Fallback to Supabase session
      const { data: { user }, error } = await supabase.auth.getUser()
      console.log('🔍 Supabase auth check:', { hasUser: !!user, userEmail: user?.email, error: error?.message })

      if (user && !error) {
        console.log('✅ Authenticated via Supabase session:', user.email)
        return response
      }

      console.log('🚫 No valid authentication found, redirecting to login')
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }

    console.log('🟡 Unknown route, allowing access:', pathname)
    return response
  } catch (middlewareError) {
    console.error('❌ Middleware error:', middlewareError)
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
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
