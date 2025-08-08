import { createServiceRoleClient } from '@/lib/supabase'
import type { UserProfile } from './auth'

export interface ServerAuthResponse {
  success: boolean
  user?: UserProfile
  error?: string
}

// Server-side user profile creation (for admin functions)
export async function createUserProfile(userData: {
  email: string
  full_name: string
  first_name?: string
  last_name?: string
  role?: 'admin' | 'manager' | 'staff' | 'aesthetician' | 'consultant'
}): Promise<ServerAuthResponse> {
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

// Server-side user profile update
export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>
): Promise<ServerAuthResponse> {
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

// Server-side user deactivation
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

// Server-side user reactivation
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

// Server-side profile lookup (for debugging)
export async function getUserProfileByEmail(email: string): Promise<UserProfile | null> {
  try {
    const serviceClient = createServiceRoleClient()
    
    const { data: profile, error } = await serviceClient
      .from('user_profiles')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .eq('is_active', true)
      .maybeSingle()

    if (error) {
      console.error('Get user profile error:', error)
      return null
    }

    return profile
  } catch (error) {
    console.error('Get user profile error:', error)
    return null
  }
}
