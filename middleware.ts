import { NextRequest, NextResponse } from 'next/server'

// 1) Public and protected routes
const protectedRoutes = ['/dashboard', '/admin', '/appointments', '/users', '/packages', '/reports']
const publicRoutes = ['/', '/login', '/first-visit']

// Helper: detect any Supabase auth token cookie (sb-*-auth-token)
function hasSupabaseAuthCookie(req: NextRequest) {
  const cookies = req.cookies.getAll()
  return cookies.some((c) => c.name.startsWith('sb-') && c.name.endsWith('-auth-token'))
}

export default function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Only run for app routes (matcher below excludes /api and static)
  const isProtected = protectedRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`))
  const isPublic = publicRoutes.includes(pathname)

  // Read optimistic auth cookies (no DB calls here) [^1][^2]
  const hasCustomAuth = req.cookies.get('spa-auth-verified')?.value === 'true'
  const hasSbAuth = hasSupabaseAuthCookie(req)
  const isAuthed = hasCustomAuth || hasSbAuth

  // Protected route without auth -> redirect to /login
  if (isProtected && !isAuthed) {
    const url = new URL('/login', req.url)
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  // Authenticated user visiting public route -> send to dashboard
  if (isPublic && isAuthed && !pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  return NextResponse.next()
}

// 2) Do not run on api and static assets (per Next.js guidance) [^1][^2]
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|svg|ico|css|js|map)$).*)'],
}
