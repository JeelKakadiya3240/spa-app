'use client'

// This is the type for the user profile data we expect from the session API
export interface UserProfile {
  id: string
  full_name: string | null
  email: string
  role: string
  is_active: boolean
  // Add other fields from your user_profiles table as needed
}

// This is the return type for our auth functions
interface AuthResponse {
  success: boolean
  error?: string
  user?: UserProfile
}

// Sign-in function
export async function signIn(email: string, password: string): Promise<AuthResponse> {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    const data = await response.json()

    if (!response.ok || !data.success) {
      return { success: false, error: data.error || 'Login failed due to an unknown server issue.' }
    }

    return { success: true, user: data.user }
  } catch (error) {
    console.error('signIn fetch error:', error)
    // This catch block handles network errors or if the response is not valid JSON
    return { success: false, error: 'A network or server error occurred. Please try again.' }
  }
}

// Sign-out function
export async function signOut(): Promise<void> {
  try {
    await fetch('/api/auth/signout', { method: 'POST' })
  } catch (error) {
    console.error('signOut error:', error)
  }
  // Regardless of API success, redirect to login to ensure user is logged out on the client
  window.location.href = '/login'
}

// Get current user session from the server
export async function getCurrentUser(): Promise<AuthResponse> {
  try {
    const response = await fetch('/api/auth/session')
    
    if (!response.ok) {
      return { success: false, error: `Server responded with ${response.status}` }
    }

    const data = await response.json()

    if (!data.success) {
      return { success: false, error: data.error || 'Not authenticated' }
    }

    return { success: true, user: data.user }
  } catch (error) {
    console.error('getCurrentUser error:', error)
    return { success: false, error: 'Failed to fetch session due to a network error.' }
  }
}

// Helper functions for role checks
export function hasRole(user: UserProfile | null, roles: string[]): boolean {
  if (!user) return false
  return roles.includes(user.role)
}

export function isAdmin(user: UserProfile | null): boolean {
  return hasRole(user, ['admin'])
}

export function isManagerOrAdmin(user: UserProfile | null): boolean {
  return hasRole(user, ['admin', 'manager'])
}
