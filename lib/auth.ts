import { createClient, createServiceRoleClient } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

export interface UserProfile {
  id: string
  email: string
  role: 'admin' | 'manager' | 'staff' | 'aesthetician' | 'consultant'
  first_name: string | null
  last_name: string | null
  full_name: string | null
  created_at: string
  updated_at: string
  current_location_id: string | null
  view_all_locations: boolean
  is_active: boolean
  primary_location_id: string | null
  phone: string | null
  location_ids: string[] | null
  deactivated_at: string | null
  deactivated_by: string | null
  reactivated_at: string | null
  reactivated_by: string | null
}

export interface AuthResponse {
  success: boolean
  user?: UserProfile
  error?: string
  step?: string
  details?: any
  suggestion?: string
}

// Sign in with email and password
export async function signIn(email: string, password: string): Promise<AuthResponse> {
  try {
    console.log('🔐 Starting authentication for:', email.toLowerCase().trim())

    // Step 1: Check if user profile exists using service role client (bypasses RLS)
    const serviceClient = createServiceRoleClient()
    
    console.log('📋 Step 1: Checking user profile with service role...')
    const { data: profile, error: profileError } = await serviceClient
      .from('user_profiles')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .eq('is_active', true)
      .maybeSingle()

    if (profileError) {
      console.error('❌ Profile check error:', profileError)
      return {
        success: false,
        error: 'Database error during profile check',
        step: 'profile_check',
        details: profileError
      }
    }

    if (!profile) {
      console.log('❌ No user profile found for:', email)
      
      // Get all available emails for debugging
      const { data: allProfiles } = await serviceClient
        .from('user_profiles')
        .select('email, is_active, role')
        .limit(10)

      console.log('Available profiles:', allProfiles)

      return {
        success: false,
        error: 'User profile not found or inactive',
        step: 'profile_check',
        details: {
          searchedEmail: email.toLowerCase().trim(),
          availableEmails: allProfiles?.map(p => p.email) || [],
          allProfiles: allProfiles || []
        },
        suggestion: 'Check if email matches exactly or if user exists and is active in user_profiles table'
      }
    }

    console.log('✅ Profile found:', { 
      id: profile.id, 
      email: profile.email, 
      role: profile.role,
      is_active: profile.is_active 
    })

    // Step 2: Authenticate with Supabase Auth
    const authClient = createClient()
    
    console.log('🔑 Step 2: Authenticating with Supabase Auth...')
    const { data: authData, error: authError } = await authClient.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password: password
    })

    if (authError) {
      console.error('❌ Auth error:', authError)
      return {
        success: false,
        error: authError.message,
        step: 'supabase_auth',
        details: authError,
        suggestion: 'Check if user exists in Supabase Auth or if password is correct'
      }
    }

    if (!authData.user) {
      console.log('❌ No auth user returned')
      return {
        success: false,
        error: 'Authentication failed - no user returned',
        step: 'supabase_auth'
      }
    }

    console.log('✅ Authentication successful:', { 
      authUserId: authData.user.id, 
      authEmail: authData.user.email,
      profileId: profile.id 
    })

    // Step 3: Update last login timestamp
    try {
      await serviceClient
        .from('user_profiles')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', profile.id)
    } catch (updateError) {
      console.warn('Could not update last login timestamp:', updateError)
      // Don't fail the login if we can't update the timestamp
    }

    return {
      success: true,
      user: profile,
      step: 'complete'
    }

  } catch (error) {
    console.error('❌ Authentication error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown authentication error',
      step: 'unknown',
      details: error
    }
  }
}

// Sign out
export async function signOut(): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase.auth.signOut()
    
    if (error) {
      console.error('Sign out error:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    console.error('Sign out error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}

// Get current user
export async function getCurrentUser(): Promise<UserProfile | null> {
  try {
    const supabase = createClient()
    
    // Get current auth user
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !authUser) {
      console.error('Auth user error:', authError)
      return null
    }
    
    // Get user profile using service role to bypass RLS
    const serviceClient = createServiceRoleClient()
    const { data: profile, error: profileError } = await serviceClient
      .from('user_profiles')
      .select('*')
      .eq('email', authUser.email?.toLowerCase())
      .eq('is_active', true)
      .maybeSingle()

    if (profileError) {
      console.error('Profile fetch error:', profileError)
      return null
    }

    if (!profile) {
      console.error('No active profile found for email:', authUser.email?.toLowerCase())
      return null
    }
    
    return profile
  } catch (error) {
    console.error('Get current user error:', error)
    return null
  }
}

// Check if user is authenticated
export async function isAuthenticated(): Promise<boolean> {
  try {
    const user = await getCurrentUser()
    return user !== null
  } catch (error) {
    console.error('Authentication check error:', error)
    return false
  }
}

// Get user session
export async function getSession() {
  try {
    const supabase = createClient()
    
    const { data: { session }, error } = await supabase.auth.getSession()
    
    if (error) {
      console.error('Session error:', error)
      return null
    }
    
    return session
  } catch (error) {
    console.error('Get session error:', error)
    return null
  }
}

// Refresh session
export async function refreshSession() {
  try {
    const supabase = createClient()
    
    const { data: { session }, error } = await supabase.auth.refreshSession()
    
    if (error) {
      console.error('Refresh session error:', error)
      return null
    }
    
    return session
  } catch (error) {
    console.error('Refresh session error:', error)
    return null
  }
}

// Check user role
export function hasRole(user: UserProfile | null, roles: string[]): boolean {
  if (!user) return false
  return roles.includes(user.role)
}

// Check if user is admin
export function isAdmin(user: UserProfile | null): boolean {
  return hasRole(user, ['admin'])
}

// Check if user is manager or admin
export function isManagerOrAdmin(user: UserProfile | null): boolean {
  return hasRole(user, ['admin', 'manager'])
}

// Check if user is staff, manager, or admin
export function isStaffOrAbove(user: UserProfile | null): boolean {
  return hasRole(user, ['admin', 'manager', 'staff', 'aesthetician', 'consultant'])
}

// Create user profile (for registration)
export async function createUserProfile(userData: {
  email: string
  full_name: string
  first_name?: string
  last_name?: string
  role?: 'admin' | 'manager' | 'staff' | 'aesthetician' | 'consultant'
}): Promise<AuthResponse> {
  try {
    const serviceClient = createServiceRoleClient()
    
    const { data, error } = await serviceClient
      .from('user_profiles')
      .insert([{
        email: userData.email.toLowerCase().trim(),
        full_name: userData.full_name.trim(),
        first_name: userData.first_name?.trim(),
        last_name: userData.last_name?.trim(),
        role: userData.role || 'staff',
        is_active: true,
        view_all_locations: userData.role === 'admin',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) {
      console.error('Create user profile error:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      user: data
    }
  } catch (error) {
    console.error('Create user profile error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}

// Update user profile
export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>
): Promise<AuthResponse> {
  try {
    const serviceClient = createServiceRoleClient()
    
    const { data, error } = await serviceClient
      .from('user_profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single()
    
    if (error) {
      console.error('Update user profile error:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      user: data
    }
  } catch (error) {
    console.error('Update user profile error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}

// Deactivate user (soft delete)
export async function deactivateUser(userId: string, deactivatedBy?: string): Promise<{ success: boolean; error?: string }> {
  try {
    const serviceClient = createServiceRoleClient()
    
    const { error } = await serviceClient
      .from('user_profiles')
      .update({
        is_active: false,
        deactivated_at: new Date().toISOString(),
        deactivated_by: deactivatedBy,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
    
    if (error) {
      console.error('Deactivate user error:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    console.error('Deactivate user error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}

// Reactivate user
export async function reactivateUser(userId: string, reactivatedBy?: string): Promise<{ success: boolean; error?: string }> {
  try {
    const serviceClient = createServiceRoleClient()
    
    const { error } = await serviceClient
      .from('user_profiles')
      .update({
        is_active: true,
        reactivated_at: new Date().toISOString(),
        reactivated_by: reactivatedBy,
        deactivated_at: null,
        deactivated_by: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
    
    if (error) {
      console.error('Reactivate user error:', error)
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    console.error('Reactivate user error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}
