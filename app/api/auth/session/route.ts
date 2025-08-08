import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { createServiceRoleClient } from '@/lib/supabase'

export const dynamic = 'force-dynamic' // Ensure this route is not cached

export async function GET(request: NextRequest) {
  try {
    const response = new NextResponse()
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
            response.cookies.set({ name, value, ...options })
          },
          remove(name: string, options: CookieOptions) {
            request.cookies.set({ name, value: '', ...options })
            response.cookies.set({ name, value: '', ...options })
          },
        },
      }
    )

    // 1. Get the Supabase auth user from the session
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()

    if (authError || !authUser) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 })
    }

    // 2. Use the service role client to get the full user profile
    const serviceClient = createServiceRoleClient()
    const { data: profile, error: profileError } = await serviceClient
      .from('user_profiles')
      .select('*')
      .eq('id', authUser.id)
      .eq('is_active', true)
      .single()

    if (profileError || !profile) {
      console.error('Session Error: User profile not found or inactive.', { authUserId: authUser.id, profileError })
      await supabase.auth.signOut()
      return NextResponse.json({ success: false, error: 'User profile not found or inactive.' }, { status: 404 })
    }

    // 3. Return the full user profile
    return NextResponse.json({ success: true, user: profile })

  } catch (error) {
    console.error('❌ Session API Error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'An internal server error occurred.' },
      { status: 500 }
    )
  }
}
