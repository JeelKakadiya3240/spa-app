import { createClient } from './supabase'
import { User } from '@supabase/supabase-js'

export interface UserProfile {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'manager' | 'staff' | 'therapist'
  location_id?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface AuthResult {
  success: boolean
  user?: User
  profile?: UserProfile
  error?: string
}

// Sign in with email and password
export async function signIn(email: string, password: string): Promise<AuthResult> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password
    })
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    if (!data.user) {
      return {
        success: false,
        error: 'No user returned from authentication'
      }
    }
    
    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', data.user.id)
      .single()
    
    if (profileError) {
      return {
        success: false,
        error: 'User profile not found. Please contact an administrator.'
      }
    }
    
    if (!profile.is_active) {
      await supabase.auth.signOut()
      return {
        success: false,
        error: 'Your account has been deactivated. Please contact an administrator.'
      }
    }
    
    return {
      success: true,
      user: data.user,
      profile
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    }
  }
}

// Sign out
export async function signOut(): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase.auth.signOut()
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    }
  }
}

// Get current user
export async function getCurrentUser(): Promise<{
  success: boolean
  user?: User
  profile?: UserProfile
  error?: string
}> {
  try {
    const supabase = createClient()
    
    const { data: { user }, error } = await supabase.auth.getUser()
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    if (!user) {
      return {
        success: true,
        user: undefined,
        profile: undefined
      }
    }
    
    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    
    if (profileError) {
      return {
        success: false,
        error: 'User profile not found'
      }
    }
    
    return {
      success: true,
      user,
      profile
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    }
  }
}

// Check if user is authenticated
export async function isAuthenticated(): Promise<boolean> {
  try {
    const supabase = createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    
    return !!user
  } catch (error) {
    return false
  }
}

// Get user session
export async function getSession() {
  try {
    const supabase = createClient()
    
    const { data: { session }, error } = await supabase.auth.getSession()
    
    if (error) {
      return null
    }
    
    return session
  } catch (error) {
    return null
  }
}

// Refresh session
export async function refreshSession() {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase.auth.refreshSession()
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }
    
    return {
      success: true,
      session: data.session
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred'
    }
  }
}

// Check user permissions
export function hasPermission(userRole: string, requiredRole: string): boolean {
  const roleHierarchy = {
    'admin': 4,
    'manager': 3,
    'staff': 2,
    'therapist': 1
  }
  
  const userLevel = roleHierarchy[userRole as keyof typeof roleHierarchy] || 0
  const requiredLevel = roleHierarchy[requiredRole as keyof typeof roleHierarchy] || 0
  
  return userLevel >= requiredLevel
}

// Check if user can access location
export function canAccessLocation(userProfile: UserProfile, locationId: string): boolean {
  // Admins can access all locations
  if (userProfile.role === 'admin') {
    return true
  }
  
  // Other users can only access their assigned location
  return userProfile.location_id === locationId
}
