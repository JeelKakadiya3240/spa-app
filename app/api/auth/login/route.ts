import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { createServiceRoleClient } from '@/lib/supabase'

// Helper to set our custom cookie with safe defaults for production.
// Omit "domain" so the cookie is host-only and always first-party for the current host.
function setAuthCookies(res: NextResponse, profile: any) {
  const base: CookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // HTTPS in prod
    sameSite: 'lax', // good default for first-party auth flows
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  }

  res.cookies.set('spa-auth-verified', 'true', base)
  res.cookies.set('spa-user-id', profile.id, base)
  res.cookies.set('spa-user-role', profile.role, base)
}

export async function POST(request: NextRequest) {
  try {
    // Accept both application/json and form submissions
    let email = ''
    let password = ''
    const contentType = request.headers.get('content-type') || ''

    if (contentType.includes('application/json')) {
      const body = await request.json()
      email = String(body.email || '')
      password = String(body.password || '')
    } else {
      const formData = await request.formData()
      email = String(formData.get('email') || '')
      password = String(formData.get('password') || '')
    }

    const redirectParam = new URL(request.url).searchParams.get('redirect') || '/dashboard'

    if (!email || !password) {
      const url = new URL('/login', request.url)
      url.searchParams.set('error', 'Email and password are required')
      if (redirectParam) url.searchParams.set('redirect', redirectParam)
      return NextResponse.redirect(url)
    }

    const normalizedEmail = email.toLowerCase().trim()
    console.log('🔐 Login attempt for:', normalizedEmail)

    // Use a temp response to collect cookies created by Supabase
    let tempResponse = NextResponse.next()

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value
          },
          set(name: string, value: string, options: CookieOptions) {
            tempResponse.cookies.set({ name, value, ...options })
          },
          remove(name: string, options: CookieOptions) {
            tempResponse.cookies.set({ name, value: '', ...options })
          },
        },
      }
    )

    // 1) Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: password,
    })

    if (authError || !authData.user) {
      const url = new URL('/login', request.url)
      url.searchParams.set('error', authError?.message || 'Invalid credentials')
      if (redirectParam) url.searchParams.set('redirect', redirectParam)
      // Return redirect with any cookies Supabase might have set
      const redirectRes = NextResponse.redirect(url)
      for (const c of tempResponse.cookies.getAll()) {
        redirectRes.cookies.set(c)
      }
      return redirectRes
    }

    console.log('✅ Auth successful:', {
      authUserId: authData.user.id,
      authEmail: authData.user.email,
    })

    // 2) Real profile from DB using server-only client (no mock data)
    const service = createServiceRoleClient()
    const { data: profile, error: profileError } = await service
      .from('user_profiles')
      .select('*')
      .eq('email', normalizedEmail)
      .eq('is_active', true)
      .maybeSingle()

    if (profileError || !profile) {
      const url = new URL('/login', request.url)
      url.searchParams.set('error', 'User profile not found or inactive')
      if (redirectParam) url.searchParams.set('redirect', redirectParam)
      const redirectRes = NextResponse.redirect(url)
      for (const c of tempResponse.cookies.getAll()) {
        redirectRes.cookies.set(c)
      }
      return redirectRes
    }

    console.log('✅ Profile found:', {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      is_active: profile.is_active,
    })

    // 3) Set our own auth cookies that middleware can read
    const finalRes = NextResponse.redirect(new URL(redirectParam, request.url))
    for (const c of tempResponse.cookies.getAll()) {
      finalRes.cookies.set(c)
    }
    setAuthCookies(finalRes, profile)
    console.log('✅ Cookies set and redirecting to:', redirectParam)
    return finalRes
  } catch (err) {
    console.error('❌ Login route error:', err)
    const url = new URL('/login', request.url)
    url.searchParams.set('error', 'Unexpected error, please try again')
    return NextResponse.redirect(url)
  }
}
