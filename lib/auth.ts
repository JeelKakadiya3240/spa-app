'use client'

import { isDevelopmentMode, mockUsers } from './dev-mode'

// This is the type for the user profile data we expect from the session API
export interface UserProfile {
  id: string
  email: string
  full_name: string | null
  role: string
  is_active: boolean
  created_at: string
  user_metadata?: any
}

// This is the return type for our auth functions
export interface AuthResult {
  success: boolean
  user?: UserProfile
  error?: string
}

// Mock authentication for development
function mockSignIn(email: string, password: string): AuthResult {
  const user = mockUsers.find(u => u.email === email && u.password === password)
  
  if (!user) {
    return { success: false, error: 'Invalid email or password' }
  }

  if (!user.is_active) {
    return { success: false, error: 'Account is deactivated' }
  }

  // Store in localStorage for persistence
  if (typeof window !== 'undefined') {
    localStorage.setItem('mock_auth_user', JSON.stringify(user))
  }

  return { 
    success: true, 
    user: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      is_active: user.is_active,
      created_at: user.created_at,
      user_metadata: { full_name: user.full_name }
    }
  }
}

function mockGetCurrentUser(): AuthResult {
  if (typeof window === 'undefined') {
    return { success: false, error: 'No session found' }
  }

  const storedUser = localStorage.getItem('mock_auth_user')
  if (!storedUser) {
    return { success: false, error: 'No session found' }
  }

  try {
    const user = JSON.parse(storedUser)
    return { 
      success: true, 
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        is_active: user.is_active,
        created_at: user.created_at,
        user_metadata: { full_name: user.full_name }
      }
    }
  } catch {
    return { success: false, error: 'Invalid session data' }
  }
}

function mockSignOut(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('mock_auth_user')
  }
}

// Production authentication (placeholder)
async function productionSignIn(email: string, password: string): Promise<AuthResult> {
  // TODO: Implement real Supabase authentication
  return { success: false, error: 'Production auth not implemented yet' }
}

async function productionGetCurrentUser(): Promise<AuthResult> {
  // TODO: Implement real Supabase user fetching
  return { success: false, error: 'Production auth not implemented yet' }
}

async function productionSignOut(): Promise<void> {
  // TODO: Implement real Supabase sign out
}

// Sign-in function with development mode support
export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (isDevelopmentMode()) {
    return mockSignIn(email, password)
  } else {
    return await productionSignIn(email, password)
  }
}

// Sign-out function with development mode support
export async function signOut(): Promise<void> {
  if (isDevelopmentMode()) {
    mockSignOut()
  } else {
    await productionSignOut()
  }
  
  // Redirect to login page
  if (typeof window !== 'undefined') {
    window.location.href = '/login'
  }
}

// Get current user session with development mode support
export async function getCurrentUser(): Promise<AuthResult> {
  if (isDevelopmentMode()) {
    return mockGetCurrentUser()
  } else {
    return await productionGetCurrentUser()
  }
}

// Check if user is authenticated
export async function isAuthenticated(): Promise<boolean> {
  const result = await getCurrentUser()
  return result.success
}

// Check if user has specific role
export async function hasRole(requiredRole: string): Promise<boolean> {
  const result = await getCurrentUser()
  if (!result.success || !result.user) return false
  
  const roleHierarchy = ['client', 'staff', 'manager', 'admin']
  const userRoleIndex = roleHierarchy.indexOf(result.user.role)
  const requiredRoleIndex = roleHierarchy.indexOf(requiredRole)
  
  return userRoleIndex >= requiredRoleIndex
}
