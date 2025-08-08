import { createClient } from '@/lib/supabase'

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

// NOTE: This function is for client-side programmatic login.
// The current /login page uses a standard form POST, which is handled by /api/auth/login directly.
export async function signIn(email: string, password: string): Promise<AuthResponse> {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.toLowerCase().trim(), password }),
    })

    if (response.redirected) {
      window.location.href = response.url
      return { success: true }
    }
    
    const data = await response.json()
    if (!response.ok || !data.success) {
      return { success: false, error: data.error || 'Login failed' }
    }
    
    return { success: true, user: data.user }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Unknown auth error' }
  }
}

// Centralized sign out function
export async function signOut(): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch('/api/auth/signout', { method: 'POST' })
    if (!response.ok) {
      throw new Error('Sign out failed')
    }
    window.location.href = '/login' // Hard redirect to clear state
    return { success: true }
  } catch (error) {
    console.error('❌ Sign out error:', error)
    window.location.href = '/login' // Force redirect
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

// Get current user (client-side) - The single source of truth.
export async function getCurrentUser(): Promise<UserProfile | null> {
  try {
    const response = await fetch('/api/auth/session')
    if (!response.ok) return null
    const data = await response.json()
    return data.success && data.user ? data.user : null
  } catch (error) {
    console.error('Get current user error:', error)
    return null
  }
}

// Check if user is authenticated
export async function isAuthenticated(): Promise<boolean> {
  const user = await getCurrentUser()
  return user !== null
}

// Get user session from Supabase client
export async function getSession() {
  const supabase = createClient()
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error) {
    console.error('Get Supabase session error:', error)
    return null
  }
  return session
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
