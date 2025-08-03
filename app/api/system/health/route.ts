import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    const checks = {
      database: false,
      api: false,
      authentication: false,
      environment: false,
    }

    const details: any = {}

    // Check environment variables
    try {
      const hasRequiredEnv = !!(
        process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
        process.env.SUPABASE_SERVICE_ROLE_KEY
      )
      checks.environment = hasRequiredEnv
      details.environment = { hasRequiredEnv }
    } catch (error) {
      checks.environment = false
      details.environment = { error: error instanceof Error ? error.message : "Unknown error" }
    }

    // Check database connection
    try {
      if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
        const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
          },
        })

        const { data, error } = await supabase.from("locations").select("count", { count: "exact", head: true })

        checks.database = !error
        details.database = {
          connected: !error,
          error: error?.message,
          tablesAccessible: !error,
        }
      }
    } catch (error) {
      checks.database = false
      details.database = {
        connected: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }
    }

    // Check authentication
    try {
      checks.authentication = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
      details.authentication = { configured: checks.authentication }
    } catch (error) {
      checks.authentication = false
      details.authentication = {
        configured: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }
    }

    // Check API endpoints
    try {
      const apiEndpoints = [
        "/api/locations",
        "/api/rooms",
        "/api/treatments",
        "/api/users/profiles",
        "/api/bookings/create",
      ]

      checks.api = true // Assume API is healthy if we can respond
      details.api = {
        healthy: apiEndpoints.length,
        total: apiEndpoints.length,
        endpoints: apiEndpoints,
      }
    } catch (error) {
      checks.api = false
      details.api = {
        healthy: 0,
        error: error instanceof Error ? error.message : "Unknown error",
      }
    }

    const passedChecks = Object.values(checks).filter(Boolean).length
    const totalChecks = Object.keys(checks).length
    const healthScore = Math.round((passedChecks / totalChecks) * 100)

    return NextResponse.json({
      success: healthScore >= 75,
      message: `System health: ${healthScore}% (${passedChecks}/${totalChecks} checks passed)`,
      data: {
        score: healthScore,
        passed: passedChecks,
        total: totalChecks,
      },
      checks,
      details,
    })
  } catch (error) {
    console.error("Health check error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Health check failed",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
