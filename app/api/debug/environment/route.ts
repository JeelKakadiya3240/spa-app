import { type NextRequest, NextResponse } from "next/server"
import {
  validateEnvironment,
  testDatabaseConnection,
  isValidSupabaseKey,
  isValidSupabaseUrl,
} from "@/lib/supabase/health"

export async function GET(_request: NextRequest) {
  // Always initialize safe defaults to avoid "Cannot read properties of undefined"
  const envValidation = validateEnvironment()
  const checks = [
    {
      key: "NEXT_PUBLIC_SUPABASE_URL",
      present: !!envValidation.values.url,
      valid: isValidSupabaseUrl(envValidation.values.url),
      value: envValidation.values.url,
      error: !envValidation.values.url
        ? "Environment variable not set"
        : !isValidSupabaseUrl(envValidation.values.url)
          ? "Invalid Supabase URL format"
          : undefined,
    },
    {
      key: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      present: !!envValidation.values.anonKey,
      valid: isValidSupabaseKey(envValidation.values.anonKey),
      value: maskKey(envValidation.values.anonKey),
      error: !envValidation.values.anonKey
        ? "Environment variable not set"
        : !isValidSupabaseKey(envValidation.values.anonKey)
          ? "Invalid key format (too short)"
          : undefined,
    },
    {
      key: "SUPABASE_SERVICE_ROLE_KEY",
      present: !!envValidation.values.serviceRoleKey,
      valid: !envValidation.values.serviceRoleKey || isValidSupabaseKey(envValidation.values.serviceRoleKey),
      value: maskKey(envValidation.values.serviceRoleKey),
      error:
        envValidation.values.serviceRoleKey && !isValidSupabaseKey(envValidation.values.serviceRoleKey)
          ? "Invalid key format (too short)"
          : undefined,
    },
  ]

  try {
    // If env is valid, run connection test; otherwise, skip to recommendations
    let testResults: Awaited<ReturnType<typeof testDatabaseConnection>> | null = null
    if (envValidation.isValid) {
      testResults = await testDatabaseConnection()
    }

    return NextResponse.json({
      success: true,
      checks,
      envValidation,
      testResults,
      recommendations: generateEnvironmentRecommendations(checks, testResults),
    })
  } catch (error) {
    // Never return undefined structures
    const message = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json(
      {
        success: false,
        error: message,
        checks,
        envValidation,
        testResults: null,
        recommendations: generateEnvironmentRecommendations(checks, null),
      },
      { status: 500 },
    )
  }
}

function maskKey(value?: string) {
  if (!value) return value
  if (value.length <= 12) return "•••"
  return `${value.slice(0, 6)}•••${value.slice(-4)}`
}

function generateEnvironmentRecommendations(
  checks: any[],
  testResults: Awaited<ReturnType<typeof testDatabaseConnection>> | null,
): string[] {
  const recs: string[] = []

  const get = (k: string) => checks.find((c) => c.key === k)

  const url = get("NEXT_PUBLIC_SUPABASE_URL")
  const anon = get("NEXT_PUBLIC_SUPABASE_ANON_KEY")
  const srv = get("SUPABASE_SERVICE_ROLE_KEY")

  if (!url?.present) recs.push("Add NEXT_PUBLIC_SUPABASE_URL to your environment.")
  else if (!url?.valid) recs.push("Fix NEXT_PUBLIC_SUPABASE_URL format (https://your-project.supabase.co).")

  if (!anon?.present) recs.push("Add NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment.")
  else if (!anon?.valid) recs.push("Check NEXT_PUBLIC_SUPABASE_ANON_KEY; it appears invalid.")

  if (!srv?.present) recs.push("Add SUPABASE_SERVICE_ROLE_KEY for full diagnostics (recommended).")
  else if (!srv?.valid) recs.push("Check SUPABASE_SERVICE_ROLE_KEY; it appears invalid.")

  if (testResults && !testResults.success) {
    switch (testResults.details.type) {
      case "TABLE_MISSING":
        recs.push("user_profiles table not found. Run your setup scripts and migrations.")
        break
      case "AUTH_ERROR":
        recs.push("Service role/anon key rejected. Regenerate keys from the Supabase dashboard.")
        break
      case "CONNECTION_ERROR":
        recs.push("Connection error. Verify project is active and network allows outbound HTTPS.")
        break
      default:
        recs.push("Database check failed. Inspect /api/debug/environment response for details.")
    }
  }

  if (recs.length === 0) {
    recs.push("Environment looks good. If issues persist, verify RLS policies and API routes.")
  }

  return recs
}
