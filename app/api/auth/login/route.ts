import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServerClient } from '@/lib/supabase/server'
import { createServiceRoleClient } from '@/lib/supabase/service-role'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json({ success: false, error: 'Email and password are required.' }, { status: 400 })
    }

    const normalizedEmail = email.toLowerCase().trim()
    
    // Use the server client to handle auth and cookie setting
    const supabase = createServerClient()
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: String(password),
    })

    if (authError) {
      return NextResponse.json({ success: false, error: authError.message }, { status: 401 })
    }

    // Now, use the service role client to get the full user profile without RLS
    const serviceRoleClient = createServiceRoleClient()
    const { data: profile, error: profileError } = await serviceRoleClient
      .from('user_profiles')
      .select('*')
      .eq('email', normalizedEmail)
      .eq('is_active', true)
      .maybeSingle()

    if (profileError || !profile) {
      await supabase.auth.signOut() // Clean up the session if profile is invalid
      return NextResponse.json({ success: false, error: 'User profile not found or is inactive.' }, { status: 404 })
    }

    // Return the user profile in the response
    return NextResponse.json({ success: true, user: profile })

  } catch (error) {
    console.error('❌ Unhandled Login Error:', error)
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred'
    return NextResponse.json({ success: false, error: 'An internal server error occurred.', details: errorMessage }, { status: 500 })
  }
}
