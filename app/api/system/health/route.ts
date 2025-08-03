import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    const startTime = Date.now()

    // Check environment variables
    const requiredEnvVars = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]

    const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar])

    if (missingEnvVars.length > 0) {
      return NextResponse.json({
        success: false,
        message: `Missing environment variables: ${missingEnvVars.join(", ")}`,
        checks: {
          environment: false,
          database: false,
          api: false,
        },
        responseTime: Date.now() - startTime,
      })
    }

    // Check database connection
    let databaseHealthy = false
    try {
      const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

      const { data, error } = await supabase.from("locations").select("id").limit(1)

      databaseHealthy = !error
    } catch (error) {
      console.error("Database health check failed:", error)
      databaseHealthy = false
    }

    // Check API endpoints
    const apiEndpoints = [
      "/api/locations",
      "/api/clients",
      "/api/treatments",
      "/api/rooms",
      "/api/room-types",
      "/api/equipment",
    ]

    let healthyEndpoints = 0
    for (const endpoint of apiEndpoints) {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}${endpoint}`)
        if (response.ok || response.status === 404) {
          // 404 is acceptable for some endpoints
          healthyEndpoints++
        }
      } catch (error) {
        // Endpoint not reachable
      }
    }

    const allHealthy = missingEnvVars.length === 0 && databaseHealthy && healthyEndpoints === apiEndpoints.length

    return NextResponse.json({
      success: allHealthy,
      message: allHealthy ? "All systems healthy" : "Some systems need attention",
      checks: {
        environment: missingEnvVars.length === 0,
        database: databaseHealthy,
        api: healthyEndpoints === apiEndpoints.length,
      },
      details: {
        environmentVariables: {
          required: requiredEnvVars.length,
          present: requiredEnvVars.length - missingEnvVars.length,
          missing: missingEnvVars,
        },
        database: {
          connected: databaseHealthy,
        },
        api: {
          total: apiEndpoints.length,
          healthy: healthyEndpoints,
          endpoints: apiEndpoints,
        },
      },
      responseTime: Date.now() - startTime,
    })
  } catch (error) {
    console.error("Health check error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Health check failed",
        error: error instanceof Error ? error.message : "Unknown error",
        responseTime: Date.now() - Date.now(),
      },
      { status: 500 },
    )
  }
}
