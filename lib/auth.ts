import { createClient } from '@/lib/supabase'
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

// Client-side sign in with email and password
export async function signIn(email: string, password: string): Promise<AuthResponse> {
  try {
    console.log('🔐 Starting client-side authentication for:', email.toLowerCase().trim())

    // Step 1: Authenticate with Supabase Auth (client-side)
    const supabase = createClient()
    
    console.log('🔑 Step 1: Authenticating with Supabase Auth...')
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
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
      authEmail: authData.user.email
    })

    // Step 2: Get user profile (client-side with RLS)
    console.log('📋 Step 2: Fetching user profile...')
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .eq('is_active', true)
      .maybeSingle()

    if (profileError) {
      console.error('❌ Profile fetch error:', profileError)
      return {
        success: false,
        error: 'Failed to fetch user profile',
        step: 'profile_fetch',
        details: profileError
      }
    }

    if (!profile) {
      console.log('❌ No user profile found for:', email)
      return {
        success: false,
        error: 'User profile not found or inactive',
        step: 'profile_fetch',
        suggestion: 'Check if user profile exists and is active'
      }
    }

    console.log('✅ Profile found:', { 
      id: profile.id, 
      email: profile.email, 
      role: profile.role,
      is_active: profile.is_active 
    })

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

// Get current user (client-side)
export async function getCurrentUser(): Promise<UserProfile | null> {
  try {
    const supabase = createClient()
    
    // Get current auth user
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !authUser) {
      console.error('Auth user error:', authError)
      return null
    }
    
    // Get user profile with RLS
    const { data: profile, error: profileError } = await supabase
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
