import { NextResponse } from "next/server"

export async function GET() {
  try {
    const requiredEnvVars = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]

    const missingVars: string[] = []
    const presentVars: string[] = []

    for (const envVar of requiredEnvVars) {
      if (process.env[envVar]) {
        presentVars.push(envVar)
      } else {
        missingVars.push(envVar)
      }
    }

    const isValid = missingVars.length === 0

    return NextResponse.json({
      success: isValid,
      message: isValid
        ? "All required environment variables are set"
        : `Missing environment variables: ${missingVars.join(", ")}`,
      data: {
        required: requiredEnvVars,
        present: presentVars,
        missing: missingVars,
        total: requiredEnvVars.length,
        valid: presentVars.length,
      },
    })
  } catch (error) {
    console.error("Environment check error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to check environment variables",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
