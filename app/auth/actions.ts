'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { headers } from 'next/headers'

export async function login(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const supabase = createClient()

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    // To keep the URL clean, we're not passing the error as a query param anymore.
    // The login page will just show a generic error message.
    // A more advanced implementation could use `useFormState` to show specific errors.
    return redirect('/login?error=true')
  }

  // The middleware will handle redirecting to the intended page.
  // Redirecting to /dashboard is a safe default.
  return redirect('/dashboard')
}

export async function logout() {
  const supabase = createClient()
  await supabase.auth.signOut()
  return redirect('/login')
}
