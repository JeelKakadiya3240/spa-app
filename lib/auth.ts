import { createClient } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

export interface UserProfile {
  id: string
  email: string
  full_name: string
  first_name?: string
  last_name?: string
  role: 'admin' | 'manager' | 'staff' | 'client'
  is_active: boolean
  created_at: string
  updated_at: string
  last_login?: string
  current_location_id?: string
  primary_location_id?: string
  view_all_locations?: boolean
  phone?: string
  location_ids?: string[]
  deactivated_at?: string
  deactivated_by?: string
  reactivated_at?: string
  reactivated_by?: string
}

export interface AuthResponse {
  success: boolean
  user?: UserProfile
  error?: string
}

// Sign in with email and password
export async function signIn(email: string, password: string): Promise<AuthResponse> {
  try {
    const supabase = createClient()
    
    console.log('🔍 Starting authentication for:', email.toLowerCase().trim())
    
    // First, let's check if the user profile exists
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle()

    if (profileError) {
      console.error('Profile fetch error:', profileError)
      return {
        success: false,
        error: `Profile fetch error: ${profileError.message}`
      }
    }

    if (!profile) {
      console.error('No profile found for email:', email.toLowerCase().trim())
      
      // Debug: Let's see what profiles exist
      const { data: allProfiles } = await supabase
        .from('user_profiles')
        .select('email, is_active, role')
        .limit(10)
      
      console.log('Available profiles:', allProfiles)
      
      return {
        success: false,
        error: 'User profile not found. Please check if your account exists and is active.'
      }
    }

    console.log('✅ Profile found:', {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      is_active: profile.is_active,
      full_name: profile.full_name
    })

    if (!profile.is_active) {
      console.warn('User account is inactive:', profile.email)
      return {
        success: false,
        error: 'User account is inactive. Please contact an administrator.'
      }
    }
    
    // Now authenticate with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password
    })
    
    if (authError) {
      console.error('Authentication error:', authError)
      return {
        success: false,
        error: authError.message
      }
    }
    
    if (!authData.user) {
      return {
        success: false,
        error: 'No user data returned from authentication'
      }
    }

    console.log('✅ Authentication successful for:', authData.user.email)
    
    // Update last login - handle the case where last_login column might not exist
    try {
      await supabase
        .from('user_profiles')
        .update({ 
          updated_at: new Date().toISOString()
        })
        .eq('id', profile.id)
    } catch (updateError) {
      console.warn('Could not update last login:', updateError)
      // Don't fail the login if we can't update the timestamp
    }
    
    return {
      success: true,
      user: profile
    }
  } catch (error) {
    console.error('Sign in error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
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
    
    // Get user profile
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
  return hasRole(user, ['admin', 'manager', 'staff'])
}

// Create user profile (for registration)
export async function createUserProfile(userData: {
  email: string
  full_name: string
  first_name?: string
  last_name?: string
  role?: 'admin' | 'manager' | 'staff' | 'client'
}): Promise<AuthResponse> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('user_profiles')
      .insert([{
        email: userData.email.toLowerCase().trim(),
        full_name: userData.full_name.trim(),
        first_name: userData.first_name?.trim(),
        last_name: userData.last_name?.trim(),
        role: userData.role || 'client',
        is_active: true,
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
    const supabase = createClient()
    
    const { data, error } = await supabase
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
export async function deactivateUser(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('user_profiles')
      .update({
        is_active: false,
        deactivated_at: new Date().toISOString(),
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
    const supabase = createClient()
    
    const { error } = await supabase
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
