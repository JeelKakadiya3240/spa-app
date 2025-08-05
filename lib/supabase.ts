import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import type { NextRequest, NextResponse } from "next/server"

// Get environment variables with fallbacks
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://evsuwyftxavwbbrpjeqv.supabase.co"
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV2c3V3eWZ0eGF2d2JicnBqZXF2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEzMjgwNDAsImV4cCI6MjA2NjkwNDA0MH0.1-VJI4Oobse7qxgV4dDlCngXwGZVG9yOjAH0KgPtdvs"

// Service role key - only available on server
const serviceRoleKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV2c3V3eWZ0eGF2d2JicnBqZXF2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTMyODA0MCwiZXhwIjoyMDY2OTA0MDQwfQ.RgHAeyPuQtGFp4P0IWg7UrCOPMOpQ6-cJCJloAsupN8"

// Validate environment variables
if (!supabaseUrl || supabaseUrl === "undefined") {
  console.error("❌ Missing NEXT_PUBLIC_SUPABASE_URL environment variable")
}

if (!supabaseAnonKey || supabaseAnonKey === "undefined") {
  console.error("❌ Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable")
}

console.log("🔍 [DEBUG] Supabase URL:", supabaseUrl)
console.log("🔍 [DEBUG] Anon Key exists:", !!supabaseAnonKey)

// Named export for createClient (required by other modules) - CLIENT SIDE ONLY
export function createClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase configuration is missing. Please check your environment variables.")
  }

  return createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  })
}

// Alternative client creation function
export function createSupabaseClientInstance() {
  return createSupabaseClient(supabaseUrl, supabaseAnonKey)
}

// Server-side client for API routes (uses service role key) - SERVER SIDE ONLY
export function createServiceRoleClient() {
  if (!serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured")
  }

  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// Server-side client for server components
export async function createServerComponentClient() {
  try {
    // Dynamic import to avoid issues with next/headers in client components
    const { cookies } = await import("next/headers")
    const cookieStore = await cookies()

    return createSupabaseClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          "Cache-Control": "no-cache",
        },
      },
    })
  } catch (error) {
    console.error("Error creating server component client:", error)
    return createSupabaseClient(supabaseUrl, supabaseAnonKey)
  }
}

// Middleware client
export function createMiddlewareClient(request: NextRequest, response: NextResponse) {
  return createSupabaseClient(supabaseUrl, supabaseAnonKey)
}

// Legacy export for compatibility - using the supabase client directly (CLIENT SIDE)
export const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey)

export default supabase
