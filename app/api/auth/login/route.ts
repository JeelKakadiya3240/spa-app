import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required' },
        { status: 400 }
      )
    }

    console.log('🔐 Login attempt for:', email.toLowerCase().trim())

    const supabase = createClient()

    // Step 1: Authenticate with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password: password
    })

    if (authError) {
      console.error('❌ Auth error:', authError)
      return NextResponse.json(
        { 
          success: false, 
          error: authError.message,
          step: 'supabase_auth'
        },
        { status: 401 }
      )
    }

    if (!authData.user) {
      return NextResponse.json(
        { success: false, error: 'Authentication failed - no user returned' },
        { status: 401 }
      )
    }

    console.log('✅ Auth successful:', { 
      authUserId: authData.user.id, 
      authEmail: authData.user.email
    })

    // Step 2: Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .eq('is_active', true)
      .maybeSingle()

    if (profileError) {
      console.error('❌ Profile fetch error:', profileError)
      return NextResponse.json(
        { 
          success: false, 
          error: 'Failed to fetch user profile',
          step: 'profile_fetch'
        },
        { status: 500 }
      )
    }

    if (!profile) {
      console.log('❌ No user profile found for:', email)
      return NextResponse.json(
        { 
          success: false, 
          error: 'User profile not found or inactive',
          step: 'profile_fetch'
        },
        { status: 404 }
      )
    }

    console.log('✅ Profile found:', { 
      id: profile.id, 
      email: profile.email, 
      role: profile.role,
      is_active: profile.is_active 
    })

    return NextResponse.json({
      success: true,
      user: profile,
      step: 'complete'
    })

  } catch (error) {
    console.error('❌ Login error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown authentication error',
        step: 'unknown'
      },
      { status: 500 }
    )
  }
}
