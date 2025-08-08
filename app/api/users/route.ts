import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { createServiceRoleClient } from '@/lib/supabase'

// Helper function to create server-side Supabase client for API routes
function createServerSupabaseClient(request: NextRequest) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set() {
          // No-op for GET requests
        },
        remove() {
          // No-op for GET requests
        },
      },
    }
  )
}

// Helper function to check admin access
async function checkAdminAccess(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient(request)
    
    // Get current user from session
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      console.error('❌ [API] User verification failed:', userError?.message)
      return { success: false, error: 'Authentication required' }
    }

    // Use service role client for admin operations
    const serviceSupabase = createServiceRoleClient()
    
    // Get user profile to check admin status
    const { data: profile, error: profileError } = await serviceSupabase
      .from('user_profiles')
      .select('id, email, role, is_active')
      .eq('id', user.id)
      .eq('is_active', true)
      .single()

    if (profileError || !profile) {
      console.error('❌ [API] Profile fetch failed:', profileError?.message)
      return { success: false, error: 'User profile not found' }
    }

    if (profile.role !== 'admin') {
      console.error('❌ [API] Access denied - not admin:', profile.role)
      return { success: false, error: 'Admin access required' }
    }

    console.log('✅ [API] Admin access verified:', { 
      userId: profile.id, 
      email: profile.email, 
      role: profile.role 
    })

    return { success: true, user: profile, supabase: serviceSupabase }

  } catch (error) {
    console.error('❌ [API] Access verification error:', error)
    return { success: false, error: 'Access verification failed' }
  }
}

export async function GET(request: NextRequest) {
  try {
    console.log('📋 [API] Users list request')

    const accessCheck = await checkAdminAccess(request)
    if (!accessCheck.success) {
      return NextResponse.json(
        { success: false, error: accessCheck.error },
        { status: 401 }
      )
    }

    const { supabase } = accessCheck

    // Get all users with their location assignments
    const { data: users, error: usersError } = await supabase
      .from('user_profiles')
      .select(`
        *,
        user_location_assignments (
          location_id,
          locations (
            id,
            name,
            slug
          )
        )
      `)
      .order('created_at', { ascending: false })

    if (usersError) {
      console.error('❌ [API] Users fetch error:', usersError)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch users' },
        { status: 500 }
      )
    }

    console.log(`✅ [API] Found ${users?.length || 0} users`)

    return NextResponse.json({
      success: true,
      users: users || []
    })

  } catch (error) {
    console.error('❌ [API] Users GET error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('👤 [API] Create user request')

    const accessCheck = await checkAdminAccess(request)
    if (!accessCheck.success) {
      return NextResponse.json(
        { success: false, error: accessCheck.error },
        { status: 401 }
      )
    }

    const { supabase } = accessCheck
    const body = await request.json()

    const {
      email,
      password,
      first_name,
      last_name,
      role = 'staff',
      phone,
      current_location_id,
      view_all_locations = false,
      location_ids = []
    } = body

    // Validate required fields
    if (!email || !password || !first_name || !last_name) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Create auth user first
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
      email: email.toLowerCase().trim(),
      password,
      email_confirm: true
    })

    if (authError) {
      console.error('❌ [API] Auth user creation error:', authError)
      return NextResponse.json(
        { success: false, error: authError.message },
        { status: 400 }
      )
    }

    // Create user profile
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .insert({
        id: authUser.user.id,
        email: email.toLowerCase().trim(),
        first_name,
        last_name,
        role,
        phone,
        current_location_id,
        view_all_locations,
        is_active: true
      })
      .select()
      .single()

    if (profileError) {
      console.error('❌ [API] Profile creation error:', profileError)
      
      // Clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authUser.user.id)
      
      return NextResponse.json(
        { success: false, error: 'Failed to create user profile' },
        { status: 500 }
      )
    }

    // Assign user to locations if specified
    if (location_ids && location_ids.length > 0) {
      const locationAssignments = location_ids.map((locationId: string) => ({
        user_id: profile.id,
        location_id: locationId
      }))

      const { error: assignmentError } = await supabase
        .from('user_location_assignments')
        .insert(locationAssignments)

      if (assignmentError) {
        console.error('❌ [API] Location assignment error:', assignmentError)
        // Don't fail the entire operation for this
      }
    }

    console.log('✅ [API] User created successfully:', { 
      id: profile.id, 
      email: profile.email 
    })

    return NextResponse.json({
      success: true,
      user: profile
    })

  } catch (error) {
    console.error('❌ [API] Users POST error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
