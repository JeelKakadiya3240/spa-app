import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { createServiceRoleClient } from '@/lib/supabase'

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
      // @ts-expect-error Partitioned is supported by Next.js cookie serializer in modern runtimes.
      partitioned: (c as any).partitioned ?? undefined,
      priority: (c as any).priority ?? undefined,
    })
  }
}

function setPartitionedCookie(
  res: NextResponse,
  name: string,
  value: string,
  overrides?: Partial<CookieOptions>
) {
  res.cookies.set(name, value, {
    httpOnly: true,
    secure: true, // required for SameSite=None
    sameSite: 'none',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    // CHIPS: Partitioned third-party cookie (for iframe contexts)
    // @ts-expect-error Partitioned is supported in serializer
    partitioned: true,
    ...overrides,
  } as CookieOptions & { partitioned?: boolean })
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()
    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required' },
        { status: 400 }
      )
    }

    const normalizedEmail = String(email).toLowerCase().trim()
    console.log('🔐 Login attempt for:', normalizedEmail)

    // Collect cookies throughout the flow
    const tempResponse = NextResponse.next()

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value
          },
          set(name: string, value: string, options: CookieOptions) {
            console.log('🍪 Setting Supabase cookie:', name, 'with options:', options)
            tempResponse.cookies.set({ name, value, ...options })
          },
          remove(name: string, options: CookieOptions) {
            console.log('🗑️ Removing cookie:', name)
            tempResponse.cookies.set({ name, value: '', ...options })
          },
        },
      }
    )

    // Step 1: Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: String(password),
    })

    if (authError) {
      console.error('❌ Auth error:', authError)
      const finalError = NextResponse.json(
        { success: false, error: authError.message, step: 'supabase_auth' },
        { status: 401 }
      )
      copyCookies(tempResponse, finalError)
      return finalError
    }

    if (!authData.user) {
      const finalError = NextResponse.json(
        { success: false, error: 'Authentication failed - no user returned', step: 'supabase_auth' },
        { status: 401 }
      )
      copyCookies(tempResponse, finalError)
      return finalError
    }

    console.log('✅ Auth successful:', {
      authUserId: authData.user.id,
      authEmail: authData.user.email,
    })

    // Step 2: Fetch real profile
    let profile: any = null
    try {
      // Server-only in real deployments
      const service = createServiceRoleClient()
      const { data, error } = await service
        .from('user_profiles')
        .select('*')
        .eq('email', normalizedEmail)
        .eq('is_active', true)
        .maybeSingle()
      if (error) throw error
      profile = data
    } catch (e) {
      console.warn('⚠️ Service role not available here, falling back to SSR client:', (e as Error)?.message)
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('email', normalizedEmail)
        .eq('is_active', true)
        .maybeSingle()
      if (error) {
        console.error('❌ Profile fetch error (SSR):', error)
        const finalError = NextResponse.json(
          { success: false, error: 'Failed to fetch user profile', step: 'profile_fetch' },
          { status: 500 }
        )
        copyCookies(tempResponse, finalError)
        return finalError
      }
      profile = data
    }

    if (!profile) {
      console.log('❌ No active user profile found for:', normalizedEmail)
      const finalError = NextResponse.json(
        { success: false, error: 'User profile not found or inactive', step: 'profile_fetch' },
        { status: 404 }
      )
      copyCookies(tempResponse, finalError)
      return finalError
    }

    console.log('✅ Profile found:', {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      is_active: profile.is_active,
    })

    // Step 3: Set custom partitioned cookies (to work in iframe contexts)
    setPartitionedCookie(tempResponse, 'spa-auth-verified', 'true')
    setPartitionedCookie(tempResponse, 'spa-user-id', profile.id)
    setPartitionedCookie(tempResponse, 'spa-user-role', profile.role)
    setPartitionedCookie(
      tempResponse,
      'spa-session',
      JSON.stringify({
        userId: profile.id,
        email: profile.email,
        role: profile.role,
        ts: Date.now(),
      })
    )

    console.log('✅ Login successful, custom partitioned cookies set')

    const finalResponse = NextResponse.json({
      success: true,
      user: profile,
      step: 'complete',
    })
    copyCookies(tempResponse, finalResponse)
    return finalResponse
  } catch (error) {
    console.error('❌ Login error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown authentication error',
        step: 'unknown',
      },
      { status: 500 }
    )
  }
}
