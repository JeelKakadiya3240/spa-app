import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET() {
  try {
    const healthChecks = {
      database: { status: "unknown", responseTime: 0, error: null },
      authentication: { status: "unknown", responseTime: 0, error: null },
      storage: { status: "unknown", responseTime: 0, error: null },
      api: { status: "unknown", responseTime: 0, error: null },
    }

    // Database health check
    const dbStart = Date.now()
    try {
      const { data, error } = await supabaseAdmin.from("locations").select("id").limit(1)

      healthChecks.database = {
        status: error ? "unhealthy" : "healthy",
        responseTime: Date.now() - dbStart,
        error: error?.message || null,
      }
    } catch (error) {
      healthChecks.database = {
        status: "unhealthy",
        responseTime: Date.now() - dbStart,
        error: error instanceof Error ? error.message : "Database connection failed",
      }
    }

    // Authentication health check
    const authStart = Date.now()
    try {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1,
      })

      healthChecks.authentication = {
        status: error ? "unhealthy" : "healthy",
        responseTime: Date.now() - authStart,
        error: error?.message || null,
      }
    } catch (error) {
      healthChecks.authentication = {
        status: "unhealthy",
        responseTime: Date.now() - authStart,
        error: error instanceof Error ? error.message : "Auth service failed",
      }
    }

    // Storage health check
    const storageStart = Date.now()
    try {
      const { data, error } = await supabaseAdmin.storage.listBuckets()

      healthChecks.storage = {
        status: error ? "unhealthy" : "healthy",
        responseTime: Date.now() - storageStart,
        error: error?.message || null,
      }
    } catch (error) {
      healthChecks.storage = {
        status: "unhealthy",
        responseTime: Date.now() - storageStart,
        error: error instanceof Error ? error.message : "Storage service failed",
      }
    }

    // API health check
    const apiStart = Date.now()
    try {
      const { data, error } = await supabaseAdmin.from("treatments").select("id").limit(1)

      healthChecks.api = {
        status: error ? "unhealthy" : "healthy",
        responseTime: Date.now() - apiStart,
        error: error?.message || null,
      }
    } catch (error) {
      healthChecks.api = {
        status: "unhealthy",
        responseTime: Date.now() - apiStart,
        error: error instanceof Error ? error.message : "API service failed",
      }
    }

    const healthyServices = Object.values(healthChecks).filter((check) => check.status === "healthy").length
    const totalServices = Object.keys(healthChecks).length
    const overallScore = Math.round((healthyServices / totalServices) * 100)

    return NextResponse.json({
      success: true,
      data: healthChecks,
      score: overallScore,
      status: overallScore >= 75 ? "healthy" : overallScore >= 50 ? "warning" : "critical",
      summary: {
        healthy: healthyServices,
        total: totalServices,
        avgResponseTime: Math.round(
          Object.values(healthChecks).reduce((sum, check) => sum + check.responseTime, 0) / totalServices,
        ),
      },
    })
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Health check failed",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
