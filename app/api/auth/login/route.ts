import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { createServiceRoleClient } from '@/lib/supabase'

// Copy cookies collected in one response into another response
function copyCookies(from: NextResponse, to: NextResponse) {
  for (const c of from.cookies.getAll()) {
    to.cookies.set({
      name: c.name,
      value: c.value,
      httpOnly: c.httpOnly,
      sameSite: c.sameSite as CookieOptions['sameSite'],
      path: c.path,
      secure: c.secure,
      expires: c.expires,
      maxAge: c.maxAge,
    })
  }
}

// Set app cookies that Middleware can read for optimistic auth checks
function setAppAuthCookies(res: NextResponse, profile: { id: string; role: string }) {
  const base: CookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  }
  res.cookies.set('spa-auth-verified', 'true', base)
  res.cookies.set('spa-user-id', profile.id, base)
  res.cookies.set('spa-user-role', profile.role, base)
}

// Determine auth state using next/headers cookies() in a Route Handler
function isAuthedViaCookieStore() {
  const store = cookies()
  const hasCustom =
    store.get('spa-auth-verified')?.value === 'true' && Boolean(store.get('spa-user-id')?.value)
  const hasSupabase = store.getAll().some((c) => c.name.startsWith('sb-') && c.name.endsWith('-auth-token'))
  return hasCustom || hasSupabase
}

// GET is called when you open /api/auth/login in a browser.
// We return helpful JSON, or redirect if already authenticated and a redirect target is provided.
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const redirect = url.searchParams.get('redirect') ?? undefined

  if (redirect && isAuthedViaCookieStore()) {
    return NextResponse.redirect(new URL(redirect, request.url))
  }

  return NextResponse.json({
    success: true,
    message: 'Use POST /api/auth/login with { email, password } to sign in.',
    example: { email: 'user@example.com', password: '••••••••' },
    method: 'GET',
  })
}

// POST performs Supabase auth, sets cookies, and redirects to the target page (default: /dashboard)
export async function POST(request: NextRequest) {
  try {
    const url = new URL(request.url)
    const redirectParam = url.searchParams.get('redirect') || '/dashboard'

    // Accept JSON or form submissions
    const contentType = request.headers.get('content-type') || ''
    let email = ''
    let password = ''

    if (contentType.includes('application/json')) {
      const body = await request.json()
      email = String(body.email || '')
      password = String(body.password || '')
    } else {
      const form = await request.formData()
      email = String(form.get('email') || '')
      password = String(form.get('password') || '')
    }

    if (!email || !password) {
      const back = new URL('/login', request.url)
      back.searchParams.set('error', 'Email and password are required')
      back.searchParams.set('redirect', redirectParam)
      return NextResponse.redirect(back)
    }

    const normalizedEmail = email.toLowerCase().trim()
    console.log('🔐 Login attempt for:', normalizedEmail)

    // Use a temp response to collect cookies set by Supabase's auth flows
    const temp = new NextResponse(null)
    const cookieStore = cookies()

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get: (name: string) => cookieStore.get(name)?.value,
          set: (name: string, value: string, options: CookieOptions) => {
            temp.cookies.set({ name, value, ...options })
          },
          remove: (name: string, options: CookieOptions) => {
            temp.cookies.set({ name, value: '', ...options })
          },
        },
      }
    )

    // 1) Supabase email/password auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: String(password),
    })

    if (authError || !authData?.user) {
      const back = new URL('/login', request.url)
      back.searchParams.set('error', authError?.message || 'Invalid credentials')
      back.searchParams.set('redirect', redirectParam)
      const res = NextResponse.redirect(back)
      copyCookies(temp, res)
      return res
    }

    console.log('✅ Auth successful:', { authUserId: authData.user.id, authEmail: authData.user.email })

    // 2) Fetch real user profile with server-only service role client (no mock data)
    const service = createServiceRoleClient()
    const { data: profile, error: profileError } = await service
      .from('user_profiles')
      .select('*')
      .eq('email', normalizedEmail)
      .eq('is_active', true)
      .maybeSingle()

    if (profileError || !profile) {
      const back = new URL('/login', request.url)
      back.searchParams.set('error', 'User profile not found or inactive')
      back.searchParams.set('redirect', redirectParam)
      const res = NextResponse.redirect(back)
      copyCookies(temp, res)
      return res
    }

    console.log('✅ Profile found:', {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      is_active: profile.is_active,
    })

    // 3) Set cookies and redirect to the target page so the next request includes cookies
    const finalRes = NextResponse.redirect(new URL(redirectParam, request.url))
    copyCookies(temp, finalRes)
    setAppAuthCookies(finalRes, { id: profile.id, role: profile.role })
    console.log('✅ Cookies set and redirecting to:', redirectParam)
    return finalRes
  } catch (error) {
    console.error('❌ Login route error:', error)
    const back = new URL('/login', request.url)
    back.searchParams.set('error', 'Unexpected error, please try again')
    return NextResponse.redirect(back)
  }
}
