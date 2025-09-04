"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { createServiceRoleClient } from "@/lib/supabase/service-role"

export async function login(formData: FormData) {
  const supabase = await createClient()

  // Safely extract form data with proper validation
  const emailValue = formData.get("email")
  const passwordValue = formData.get("password")

  // Validate email
  if (!emailValue || typeof emailValue !== "string") {
    return { success: false, error: "Email is required" }
  }

  const email = emailValue.trim()
  if (!email) {
    return { success: false, error: "Email cannot be empty" }
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { success: false, error: "Please enter a valid email address" }
  }

  // Validate password
  if (!passwordValue || typeof passwordValue !== "string") {
    return { success: false, error: "Password is required" }
  }

  const password = passwordValue.trim()
  if (!password) {
    return { success: false, error: "Password cannot be empty" }
  }

  const normalizedEmail = email.toLowerCase()

  const { error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password: password,
  })

  if (error) {
    return { success: false, error: error.message }
  }

  // Get user profile
  const serviceClient = createServiceRoleClient()
  const { data: profile, error: profileError } = await serviceClient
    .from("user_profiles")
    .select("*")
    .eq("email", normalizedEmail)
    .eq("is_active", true)
    .single()

  if (profileError || !profile) {
    return { success: false, error: "User profile not found or inactive" }
  }

  revalidatePath("/", "layout")
  return { success: true, user: profile }
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  // Safely extract form data with proper validation
  const emailValue = formData.get("email")
  const passwordValue = formData.get("password")

  // Validate email
  if (!emailValue || typeof emailValue !== "string") {
    redirect("/error?message=Email is required")
  }

  const email = emailValue.trim()
  if (!email) {
    redirect("/error?message=Email cannot be empty")
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    redirect("/error?message=Please enter a valid email address")
  }

  // Validate password
  if (!passwordValue || typeof passwordValue !== "string") {
    redirect("/error?message=Password is required")
  }

  const password = passwordValue.trim()
  if (!password) {
    redirect("/error?message=Password cannot be empty")
  }

  const normalizedEmail = email.toLowerCase()

  const { error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password: password,
  })

  if (error) {
    redirect("/error?message=" + encodeURIComponent(error.message))
  }

  revalidatePath("/", "layout")
  redirect("/")
}

export async function signout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath("/", "layout")
  redirect("/login")
}
