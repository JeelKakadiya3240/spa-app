'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createServiceRoleClient } from '@/lib/supabase/service-role'

export async function login(email: string, password: string) {
  const supabase = createClient()

  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: email.toLowerCase().trim(),
    password: password
  })

  if (authError || !authData.user) {
    return {
      success: false,
      error: authError?.message || 'Invalid credentials'
    }
  }

  // Get user profile
  const serviceClient = createServiceRoleClient()
  const { data: profile, error: profileError } = await serviceClient
    .from('user_profiles')
    .select('*')
    .eq('id', authData.user.id)
    .eq('is_active', true)
    .single()

  if (profileError || !profile) {
    return {
      success: false,
      error: 'User profile not found or inactive'
    }
  }

  return {
    success: true,
    user: profile
  }
}

export async function logout() {
  const supabase = createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
