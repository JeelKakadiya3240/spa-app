import { createClient } from './supabase'

export interface UserProfile {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'manager' | 'staff'
  location_id?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export async function getCurrentUser(): Promise<{
  success: boolean
  user?: UserProfile
  error?: string
}> {
  try {
    const supabase = createClient()
    
    // Get the current session
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return {
        success: false,
        error: 'Not authenticated'
      }
    }

    // Get the user profile
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return {
        success: false,
        error: 'User profile not found'
      }
    }

    return {
      success: true,
      user: {
        id: profile.id,
        email: user.email || profile.email,
        full_name: profile.full_name,
        role: profile.role,
        location_id: profile.location_id,
        is_active: profile.is_active,
        created_at: profile.created_at,
        updated_at: profile.updated_at
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function signOut(): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function isAuthenticated(): Promise<boolean> {
  const result = await getCurrentUser()
  return result.success && !!result.user
}

export async function getUserRole(): Promise<string | null> {
  const result = await getCurrentUser()
  return result.success && result.user ? result.user.role : null
}

export async function isAdmin(): Promise<boolean> {
  const role = await getUserRole()
  return role === 'admin'
}

export async function refreshSession(): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase.auth.refreshSession()
    
    if (error) {
      return {
        success: false,
        error: error.message
      }
    }

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}
