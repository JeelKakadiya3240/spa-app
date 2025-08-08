import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { createServiceRoleClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    // Prefer our custom cookies first (works in iframe if browser accepts partitioned cookies)
    const authVerified = request.cookies.get('spa-auth-verified')?.value
    const userId = request.cookies.get('spa-user-id')?.value

    if (authVerified === 'true' && userId) {
      try {
        const service = createServiceRoleClient()
        const { data: profile, error } = await service
          .from('user_profiles')
          .select('*')
          .eq('id', userId)
          .eq('is_active', true)
          .maybeSingle()
        if (!error && profile) {
          return NextResponse.json({ success: true, user: profile })
        }
      } catch (e) {
        console.warn('⚠️ Service role not available in session route, will try SSR:', (e as Error)?.message)
      }
    }

    // Fallback: SSR Supabase session (requires sb-* cookie)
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
            tempResponse.cookies.set({ name, value, ...options })
          },
          remove(name: string, options: CookieOptions) {
            tempResponse.cookies.set({ name, value: '', ...options })
          },
        },
      }
    )

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'No active session' }, { status: 401 })
    }

    // Fetch profile using service role; fallback to SSR/RLS
    try {
      const service = createServiceRoleClient()
      const { data: profile, error: profileError } = await service
        .from('user_profiles')
        .select('*')
        .eq('email', String(user.email).toLowerCase())
        .eq('is_active', true)
        .maybeSingle()
      if (profileError || !profile) {
        return NextResponse.json({ success: false, error: 'Profile not found or inactive' }, { status: 404 })
      }
      return NextResponse.json({ success: true, user: profile })
    } catch (e) {
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('email', String(user.email).toLowerCase())
        .eq('is_active', true)
        .maybeSingle()
      if (profileError || !profile) {
        return NextResponse.json({ success: false, error: 'Profile not found or inactive' }, { status: 404 })
      }
      return NextResponse.json({ success: true, user: profile })
    }
  } catch (error) {
    console.error('❌ Session API error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}
