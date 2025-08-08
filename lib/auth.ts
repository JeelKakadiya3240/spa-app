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

    // Use API route for authentication to ensure proper cookie handling
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email.toLowerCase().trim(),
        password: password
      }),
      credentials: 'include' // Important: include cookies
    })

    const data = await response.json()

    if (!response.ok || !data.success) {
      console.error('❌ Login API error:', data.error)
      return {
        success: false,
        error: data.error || 'Login failed',
        step: data.step || 'api_call',
        details: data
      }
    }

    console.log('✅ Login API successful:', { 
      userId: data.user.id, 
      email: data.user.email, 
      role: data.user.role
    })

    return {
      success: true,
      user: data.user,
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
    console.log('🚪 Starting sign out process...')
    
    // Use API route for sign out to ensure proper cookie clearing
    const response = await fetch('/api/auth/signout', {
      method: 'POST',
      credentials: 'include' // Important: include cookies
    })

    const data = await response.json()

    if (!response.ok || !data.success) {
      console.error('❌ Sign out API error:', data.error)
      return {
        success: false,
        error: data.error || 'Sign out failed'
      }
    }

    console.log('✅ Sign out successful')
    
    return {
      success: true
    }
  } catch (error) {
    console.error('❌ Sign out error:', error)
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
