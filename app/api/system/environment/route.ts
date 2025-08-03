import { NextResponse } from "next/server"

export async function GET() {
  try {
    const environmentChecks = {
      supabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      supabaseAnonKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      supabaseServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      postgresUrl: !!process.env.POSTGRES_URL,
      nodeEnv: !!process.env.NODE_ENV,
    }

    const requiredVars = [
      { name: "NEXT_PUBLIC_SUPABASE_URL", value: process.env.NEXT_PUBLIC_SUPABASE_URL },
      { name: "NEXT_PUBLIC_SUPABASE_ANON_KEY", value: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
      { name: "SUPABASE_SERVICE_ROLE_KEY", value: process.env.SUPABASE_SERVICE_ROLE_KEY },
      { name: "POSTGRES_URL", value: process.env.POSTGRES_URL },
    ]

    const missingVars = requiredVars.filter((v) => !v.value)
    const passedChecks = Object.values(environmentChecks).filter(Boolean).length
    const totalChecks = Object.keys(environmentChecks).length

    return NextResponse.json({
      success: missingVars.length === 0,
      message:
        missingVars.length === 0
          ? "All environment variables configured correctly"
          : `Missing ${missingVars.length} required environment variables`,
      data: {
        checks: environmentChecks,
        missing: missingVars.map((v) => v.name),
        passed: passedChecks,
        total: totalChecks,
        score: Math.round((passedChecks / totalChecks) * 100),
      },
    })
  } catch (error) {
    console.error("Environment check error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Environment check failed",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
